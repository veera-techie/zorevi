CREATE TABLE IF NOT EXISTS designer_application_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id VARCHAR(64) NOT NULL,
    admin_user_id UUID NOT NULL REFERENCES app_users(id),
    previous_status VARCHAR(40) NOT NULL,
    new_status VARCHAR(40) NOT NULL,
    note VARCHAR(2000),
    reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_designer_reviews_application_time
    ON designer_application_reviews(application_id, reviewed_at DESC);

CREATE TABLE IF NOT EXISTS external_identities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    provider VARCHAR(40) NOT NULL,
    provider_subject VARCHAR(255) NOT NULL,
    provider_email VARCHAR(320) NOT NULL,
    linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_external_identity_subject UNIQUE(provider, provider_subject),
    CONSTRAINT uq_external_identity_user_provider UNIQUE(user_id, provider)
);
