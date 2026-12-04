CREATE TABLE IF NOT EXISTS designer_store_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES designer_profiles(user_id) ON DELETE CASCADE,
    mall_key VARCHAR(80) NOT NULL,
    mall_name VARCHAR(180) NOT NULL,
    address VARCHAR(1000) NOT NULL,
    city VARCHAR(160) NOT NULL,
    fashion_stores INTEGER NOT NULL DEFAULT 0 CHECK (fashion_stores >= 0),
    store_name VARCHAR(180),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_designer_store_locations_user_mall UNIQUE (user_id, mall_key)
);

CREATE INDEX IF NOT EXISTS idx_designer_store_locations_user
    ON designer_store_locations(user_id, created_at);
