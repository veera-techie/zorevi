-- Add the optional link from a payment to an existing Zorevi booking.
-- This only adds a nullable column and preserves existing payment rows.
ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS booking_reference VARCHAR(64);
