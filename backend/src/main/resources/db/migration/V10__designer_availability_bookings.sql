CREATE TABLE IF NOT EXISTS designer_availability_settings (
    designer_id UUID PRIMARY KEY REFERENCES designer_profiles(user_id) ON DELETE CASCADE,
    vacation_mode BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS designer_weekly_availability (
    designer_id UUID NOT NULL REFERENCES designer_profiles(user_id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    start_time TIME,
    end_time TIME,
    break_start TIME,
    break_end TIME,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (designer_id, day_of_week),
    CONSTRAINT ck_designer_weekly_hours CHECK (
      (enabled = FALSE) OR
      (start_time IS NOT NULL AND end_time IS NOT NULL AND start_time < end_time AND
       ((break_start IS NULL AND break_end IS NULL) OR
        (break_start IS NOT NULL AND break_end IS NOT NULL AND start_time <= break_start AND break_start < break_end AND break_end <= end_time)))
    )
);

CREATE TABLE IF NOT EXISTS designer_availability_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    designer_id UUID NOT NULL REFERENCES designer_profiles(user_id) ON DELETE CASCADE,
    exception_date DATE NOT NULL,
    unavailable BOOLEAN NOT NULL DEFAULT TRUE,
    start_time TIME,
    end_time TIME,
    break_start TIME,
    break_end TIME,
    note VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_designer_availability_exception UNIQUE (designer_id, exception_date),
    CONSTRAINT ck_designer_exception_hours CHECK (
      unavailable OR
      (start_time IS NOT NULL AND end_time IS NOT NULL AND start_time < end_time AND
       ((break_start IS NULL AND break_end IS NULL) OR
        (break_start IS NOT NULL AND break_end IS NOT NULL AND start_time <= break_start AND break_start < break_end AND break_end <= end_time)))
    )
);

CREATE INDEX IF NOT EXISTS idx_designer_availability_exception_date
    ON designer_availability_exceptions(designer_id, exception_date);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference VARCHAR(64) NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES app_users(id),
    designer_id UUID NOT NULL REFERENCES designer_profiles(user_id),
    service_id UUID REFERENCES designer_services(id) ON DELETE SET NULL,
    customer_name VARCHAR(160) NOT NULL,
    customer_email VARCHAR(320) NOT NULL,
    designer_name VARCHAR(160) NOT NULL,
    designer_code VARCHAR(64),
    service_name VARCHAR(180) NOT NULL,
    occasion VARCHAR(160),
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    agreed_amount NUMERIC(12,2) NOT NULL CHECK (agreed_amount >= 0),
    advance_amount NUMERIC(12,2) NOT NULL CHECK (advance_amount >= 0),
    balance_amount NUMERIC(12,2) NOT NULL CHECK (balance_amount >= 0),
    meeting_type VARCHAR(80) NOT NULL,
    hub_key VARCHAR(80),
    meeting_location VARCHAR(500),
    meeting_address VARCHAR(1000),
    meeting_point VARCHAR(300),
    shopping_budget VARCHAR(120),
    notes VARCHAR(2000),
    status VARCHAR(32) NOT NULL,
    payment_status VARCHAR(32) NOT NULL DEFAULT 'UNPAID',
    slot_reserved BOOLEAN NOT NULL DEFAULT TRUE,
    decline_reason VARCHAR(500),
    designer_note VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_booking_time_range CHECK (start_time < end_time),
    CONSTRAINT ck_booking_status CHECK (status IN ('PENDING_APPROVAL','AWAITING_PAYMENT','CONFIRMED','DECLINED','ALTERNATIVE_PROPOSED','CANCELLED','COMPLETED'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_customer_created ON bookings(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_designer_created ON bookings(designer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_designer_slots ON bookings(designer_id, scheduled_date, start_time, end_time) WHERE slot_reserved = TRUE;

CREATE TABLE IF NOT EXISTS booking_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
    actor_role VARCHAR(24) NOT NULL,
    action VARCHAR(40) NOT NULL,
    previous_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason VARCHAR(1000),
    previous_date DATE,
    previous_start_time TIME,
    previous_end_time TIME,
    proposed_date DATE,
    proposed_start_time TIME,
    proposed_end_time TIME,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_booking_history_booking_created ON booking_history(booking_id, created_at);
