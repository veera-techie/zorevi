ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS paid_advance_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS paid_balance_amount NUMERIC(12,2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS booking_payment_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    booking_reference VARCHAR(64) NOT NULL REFERENCES bookings(booking_reference),
    customer_id UUID NOT NULL REFERENCES app_users(id),
    payment_stage VARCHAR(16) NOT NULL CHECK (payment_stage IN ('ADVANCE', 'BALANCE')),
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    provider VARCHAR(40) NOT NULL,
    payment_method VARCHAR(40),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
    transaction_reference VARCHAR(160),
    provider_event_id VARCHAR(180) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    verified_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_booking_payment_attempt_booking
    ON booking_payment_attempts(booking_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_booking_payment_attempt_customer
    ON booking_payment_attempts(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_booking_payment_attempt_pending
    ON booking_payment_attempts(booking_id, payment_stage, status)
    WHERE status = 'PENDING';
