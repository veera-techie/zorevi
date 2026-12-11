ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS free_reschedule_used BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS cancellation_policy_percent NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS escrow_status VARCHAR(24) NOT NULL DEFAULT 'NONE';

ALTER TABLE booking_refunds
    ADD COLUMN IF NOT EXISTS refund_method VARCHAR(16),
    ADD COLUMN IF NOT EXISTS policy_reason VARCHAR(80),
    ADD COLUMN IF NOT EXISTS designer_compensation NUMERIC(12,2) NOT NULL DEFAULT 0;

ALTER TABLE designer_payouts
    ADD COLUMN IF NOT EXISTS payout_method VARCHAR(16),
    ADD COLUMN IF NOT EXISTS account_holder_name VARCHAR(160),
    ADD COLUMN IF NOT EXISTS upi_id VARCHAR(180),
    ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(34),
    ADD COLUMN IF NOT EXISTS ifsc_code VARCHAR(16),
    ADD COLUMN IF NOT EXISTS bank_name VARCHAR(160);

CREATE TABLE IF NOT EXISTS zor_wallets (
    user_id UUID PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
    balance NUMERIC(12,2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS zor_wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    booking_reference VARCHAR(64),
    transaction_type VARCHAR(24) NOT NULL
        CHECK (transaction_type IN ('REFUND', 'ESCROW_RELEASE', 'PAYOUT', 'ADJUSTMENT')),
    amount NUMERIC(12,2) NOT NULL,
    balance_after NUMERIC(12,2) NOT NULL,
    description VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zor_wallet_transactions_user_created
    ON zor_wallet_transactions(user_id, created_at DESC);
