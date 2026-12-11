-- Additive Neon/PostgreSQL gateway foundation from the supplied ZIP.
-- Existing legacy customer/payment tables are left untouched when present.
CREATE TABLE IF NOT EXISTS customers (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(200),
    email VARCHAR(320),
    mobile_number VARCHAR(40),
    payment_amount DOUBLE PRECISION,
    payment_status VARCHAR(40) DEFAULT 'PENDING'
);

CREATE TABLE IF NOT EXISTS payments (
    id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT,
    booking_reference VARCHAR(64),
    amount NUMERIC(12,2) NOT NULL,
    payment_method VARCHAR(40) NOT NULL,
    payment_status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    transaction_reference VARCHAR(120),
    created_at TIMESTAMP,
    payer_name VARCHAR(200),
    bank_name VARCHAR(150),
    payment_reference VARCHAR(160),
    received_by VARCHAR(200),
    amount_received NUMERIC(12,2),
    instrument_type VARCHAR(20),
    instrument_number VARCHAR(100),
    instrument_date DATE,
    remitter_name VARCHAR(200),
    clearance_status VARCHAR(40),
    cleared_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gateway_orders (
    id BIGSERIAL PRIMARY KEY,
    order_reference VARCHAR(120) NOT NULL UNIQUE,
    application_id VARCHAR(120) NOT NULL,
    merchant_id VARCHAR(120) NOT NULL,
    customer_reference VARCHAR(160),
    payment_reference VARCHAR(160),
    amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
    currency CHAR(3) NOT NULL,
    description VARCHAR(500),
    callback_url TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'CREATED',
    idempotency_key VARCHAR(160),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_gateway_order_idempotency UNIQUE(merchant_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_gateway_orders_merchant_created ON gateway_orders(merchant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gateway_orders_status_created ON gateway_orders(status, created_at DESC);

CREATE TABLE IF NOT EXISTS payment_methods (
    id BIGSERIAL PRIMARY KEY,
    method_code VARCHAR(40) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS refunds (
    id BIGSERIAL PRIMARY KEY,
    refund_reference VARCHAR(120) NOT NULL UNIQUE,
    order_id BIGINT NOT NULL REFERENCES gateway_orders(id),
    amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
    reason VARCHAR(500),
    status VARCHAR(32) NOT NULL DEFAULT 'REFUND_PENDING',
    idempotency_key VARCHAR(160),
    provider_reference VARCHAR(160),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_refund_idempotency UNIQUE(order_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_refunds_order_created ON refunds(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_refunds_status_created ON refunds(status, created_at DESC);

CREATE TABLE IF NOT EXISTS webhook_events (
    id BIGSERIAL PRIMARY KEY,
    provider VARCHAR(80) NOT NULL,
    event_id VARCHAR(180) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    signature_valid BOOLEAN NOT NULL DEFAULT FALSE,
    processing_status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at TIMESTAMPTZ,
    CONSTRAINT uq_webhook_provider_event UNIQUE(provider, event_id)
);
CREATE INDEX IF NOT EXISTS idx_webhook_processing ON webhook_events(processing_status, received_at);

CREATE TABLE IF NOT EXISTS payment_status_history (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES gateway_orders(id),
    previous_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    changed_by VARCHAR(160) NOT NULL,
    reason VARCHAR(500),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payment_status_history_order ON payment_status_history(order_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    admin_reference VARCHAR(160) NOT NULL,
    action VARCHAR(120) NOT NULL,
    entity_type VARCHAR(80) NOT NULL,
    entity_reference VARCHAR(160),
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs(created_at DESC);
