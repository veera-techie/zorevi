-- V29: Booking 10-min cancellation grace period, group booking recovery,
-- rescheduling, no-show verification, refund idempotency ledger, slot overlap
-- exclusion protection, 5% default commission settings, and chat read/delivery ticks.

ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS booking_group_id UUID,
    ADD COLUMN IF NOT EXISTS advance_paid_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancellation_grace_deadline TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS grace_cancellation_eligible BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancelled_by_role VARCHAR(24),
    ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS cancellation_type VARCHAR(48),
    ADD COLUMN IF NOT EXISTS refund_status VARCHAR(32) NOT NULL DEFAULT 'NONE',
    ADD COLUMN IF NOT EXISTS reschedule_requested_date DATE,
    ADD COLUMN IF NOT EXISTS reschedule_requested_time TIME,
    ADD COLUMN IF NOT EXISTS reschedule_requested_end_time TIME,
    ADD COLUMN IF NOT EXISTS reschedule_note VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS reschedule_status VARCHAR(24) NOT NULL DEFAULT 'NONE',
    ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS no_show_reported_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS no_show_grace_deadline TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS no_show_status VARCHAR(32) NOT NULL DEFAULT 'NONE',
    ADD COLUMN IF NOT EXISTS no_show_report_note VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS reassignment_offered BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS reassigned_from_reference VARCHAR(64),
    ADD COLUMN IF NOT EXISTS reservation_expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_bookings_group_id
    ON bookings(booking_group_id) WHERE booking_group_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_customer_slots
    ON bookings(customer_id, scheduled_date, start_time, end_time) WHERE slot_reserved = TRUE;

CREATE INDEX IF NOT EXISTS idx_bookings_reservation_expiry
    ON bookings(status, reservation_expires_at) WHERE reservation_expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_grace_deadline
    ON bookings(cancellation_grace_deadline) WHERE cancellation_grace_deadline IS NOT NULL;

-- PostgreSQL trigger enforcing overlapping slot protection for both stylists and customers
CREATE OR REPLACE FUNCTION fn_enforce_booking_slot_integrity()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.slot_reserved = TRUE AND NEW.status IN ('PENDING_APPROVAL', 'AWAITING_PAYMENT', 'ALTERNATIVE_PROPOSED', 'CONFIRMED') THEN
        PERFORM pg_advisory_xact_lock(hashtext(NEW.designer_id::text || ':' || NEW.scheduled_date::text));
        PERFORM pg_advisory_xact_lock(hashtext(NEW.customer_id::text || ':' || NEW.scheduled_date::text));

        IF EXISTS (
            SELECT 1 FROM bookings b
            WHERE b.id <> NEW.id
              AND b.designer_id = NEW.designer_id
              AND b.scheduled_date = NEW.scheduled_date
              AND b.slot_reserved = TRUE
              AND b.status IN ('PENDING_APPROVAL', 'AWAITING_PAYMENT', 'ALTERNATIVE_PROPOSED', 'CONFIRMED')
              AND NEW.start_time < b.end_time
              AND NEW.end_time > b.start_time
        ) THEN
            RAISE EXCEPTION 'BOOKING_DESIGNER_SLOT_CONFLICT' USING ERRCODE = '23P01';
        END IF;

        IF EXISTS (
            SELECT 1 FROM bookings b
            WHERE b.id <> NEW.id
              AND b.customer_id = NEW.customer_id
              AND b.scheduled_date = NEW.scheduled_date
              AND b.slot_reserved = TRUE
              AND b.status IN ('AWAITING_PAYMENT', 'CONFIRMED')
              AND (NEW.booking_group_id IS NULL OR b.booking_group_id IS DISTINCT FROM NEW.booking_group_id)
              AND NEW.status IN ('AWAITING_PAYMENT', 'CONFIRMED')
              AND NEW.start_time < b.end_time
              AND NEW.end_time > b.start_time
        ) THEN
            RAISE EXCEPTION 'BOOKING_CUSTOMER_SLOT_CONFLICT' USING ERRCODE = '23P01';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_booking_slot_integrity ON bookings;
CREATE TRIGGER trg_enforce_booking_slot_integrity
    BEFORE INSERT OR UPDATE OF designer_id, customer_id, scheduled_date, start_time, end_time, status, slot_reserved
    ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION fn_enforce_booking_slot_integrity();

-- Optional btree_gist exclusion constraint for designer slots when extension & existing rows permit
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS btree_gist;
    ALTER TABLE bookings DROP CONSTRAINT IF EXISTS excl_bookings_designer_active_slot;
    ALTER TABLE bookings ADD CONSTRAINT excl_bookings_designer_active_slot
        EXCLUDE USING gist (
            designer_id WITH =,
            scheduled_date WITH =,
            int4range(
                (EXTRACT(HOUR FROM start_time)::int * 60 + EXTRACT(MINUTE FROM start_time)::int),
                (EXTRACT(HOUR FROM end_time)::int * 60 + EXTRACT(MINUTE FROM end_time)::int),
                '[)'
            ) WITH &&
        )
        WHERE (slot_reserved = TRUE AND status IN ('PENDING_APPROVAL', 'AWAITING_PAYMENT', 'ALTERNATIVE_PROPOSED', 'CONFIRMED'));
EXCEPTION
    WHEN OTHERS THEN
        -- Fallback to trg_enforce_booking_slot_integrity when extension unavailable or historical data overlaps
        NULL;
END $$;

-- Payment attempt idempotency key
ALTER TABLE booking_payment_attempts
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120);

CREATE UNIQUE INDEX IF NOT EXISTS uq_booking_payment_attempts_idempotency
    ON booking_payment_attempts(booking_id, payment_stage, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

-- Refund ledger enhancements & idempotency
ALTER TABLE booking_refunds
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120),
    ADD COLUMN IF NOT EXISTS source_payment_attempt_id UUID REFERENCES booking_payment_attempts(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS failure_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS refund_percentage NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS grace_period_applied BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS admin_override BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS override_note VARCHAR(1000);

DO $$
DECLARE
    ck_name text;
BEGIN
    FOR ck_name IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'booking_refunds'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%status%'
    LOOP
        EXECUTE format('ALTER TABLE booking_refunds DROP CONSTRAINT %I', ck_name);
    END LOOP;
    ALTER TABLE booking_refunds
        ADD CONSTRAINT ck_booking_refunds_status
        CHECK (status IN ('REQUESTED', 'APPROVED', 'REJECTED', 'PAID', 'FAILED'));
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_booking_refunds_idempotency
    ON booking_refunds(booking_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

-- Real-time chat delivery and read receipts
ALTER TABLE booking_chat_messages
    ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_booking_chat_unread
    ON booking_chat_messages(booking_id, sender_id, read_at);

-- Default approved platform settings (5% commission + configurable policy shell)
INSERT INTO platform_admin_settings (setting_key, value_json, updated_at)
VALUES (
    'commission',
    '{"standardRate":5,"vipRate":5,"introductoryRate":5,"payoutCycle":"WEEKLY_WEDNESDAY","minimumPayoutThreshold":500}',
    now()
)
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO platform_admin_settings (setting_key, value_json, updated_at)
VALUES (
    'cancellation_policy',
    '{"gracePeriodMinutes":10,"normalCancellationHours":24,"noShowGraceMinutes":30,"applyCommissionToNoShow":false,"tiers":[]}',
    now()
)
ON CONFLICT (setting_key) DO NOTHING;
