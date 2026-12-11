CREATE TABLE IF NOT EXISTS booking_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES app_users(id),
    message TEXT NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 4000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_booking_chat_messages_booking_created
    ON booking_chat_messages(booking_id, created_at, id);
