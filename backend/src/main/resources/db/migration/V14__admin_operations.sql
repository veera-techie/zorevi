CREATE TABLE IF NOT EXISTS admin_action_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES app_users(id) ON DELETE SET NULL,
    actor_email VARCHAR(320) NOT NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_reference VARCHAR(160),
    details_json TEXT NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_action_audit_created ON admin_action_audit(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_action_audit_entity ON admin_action_audit(entity_type, entity_reference, created_at DESC);

CREATE TABLE IF NOT EXISTS booking_refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id),
    booking_reference VARCHAR(64) NOT NULL REFERENCES bookings(booking_reference),
    customer_id UUID NOT NULL REFERENCES app_users(id),
    designer_id UUID NOT NULL REFERENCES app_users(id),
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    reason VARCHAR(1000) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'REQUESTED'
        CHECK (status IN ('REQUESTED', 'APPROVED', 'REJECTED', 'PAID')),
    created_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    decided_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    provider_reference VARCHAR(180),
    paid_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_booking_refund_paid_reference CHECK (status <> 'PAID' OR (provider_reference IS NOT NULL AND paid_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_booking_refunds_status_created ON booking_refunds(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_booking_refunds_booking ON booking_refunds(booking_id, status);

CREATE TABLE IF NOT EXISTS designer_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id),
    booking_reference VARCHAR(64) NOT NULL REFERENCES bookings(booking_reference),
    designer_id UUID NOT NULL REFERENCES app_users(id),
    gross_amount NUMERIC(12,2) NOT NULL CHECK (gross_amount > 0),
    commission_amount NUMERIC(12,2) NOT NULL CHECK (commission_amount >= 0),
    net_amount NUMERIC(12,2) NOT NULL CHECK (net_amount > 0),
    status VARCHAR(24) NOT NULL DEFAULT 'REQUESTED'
        CHECK (status IN ('REQUESTED', 'APPROVED', 'REJECTED', 'PAID')),
    created_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    decided_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    provider_reference VARCHAR(180),
    paid_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_designer_payout_booking UNIQUE (booking_id),
    CONSTRAINT ck_designer_payout_paid_reference CHECK (status <> 'PAID' OR (provider_reference IS NOT NULL AND paid_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_designer_payouts_status_created ON designer_payouts(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_designer_payouts_designer ON designer_payouts(designer_id, created_at DESC);
