ALTER TABLE customer_profiles
    ADD COLUMN IF NOT EXISTS city VARCHAR(160),
    ADD COLUMN IF NOT EXISTS style_preferences_json TEXT;

UPDATE customer_profiles
SET style_preferences_json = '[]'
WHERE style_preferences_json IS NULL;

ALTER TABLE customer_profiles
    ALTER COLUMN style_preferences_json SET DEFAULT '[]',
    ALTER COLUMN style_preferences_json SET NOT NULL;

INSERT INTO customer_profiles (user_id, created_at, updated_at, style_preferences_json)
SELECT users.id, now(), now(), '[]'
FROM app_users AS users
JOIN app_user_roles AS roles ON roles.user_id = users.id AND roles.role = 'CUSTOMER'
ON CONFLICT (user_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS customer_profile_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES customer_profiles(user_id) ON DELETE CASCADE,
    label VARCHAR(80) NOT NULL,
    street_address VARCHAR(1000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_customer_profile_addresses_user_created
    ON customer_profile_addresses(user_id, created_at);

CREATE TABLE IF NOT EXISTS designer_profiles (
    user_id UUID PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
    application_id VARCHAR(64) UNIQUE,
    display_name VARCHAR(160) NOT NULL,
    title VARCHAR(160) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    address VARCHAR(2000) NOT NULL,
    city VARCHAR(160) NOT NULL,
    service_radius VARCHAR(80),
    experience VARCHAR(255) NOT NULL,
    bio VARCHAR(4000),
    skills_json TEXT NOT NULL DEFAULT '[]',
    specializations_json TEXT NOT NULL DEFAULT '[]',
    starting_price NUMERIC(12,2) NOT NULL CHECK (starting_price >= 0),
    portfolio_link VARCHAR(2000),
    social_accounts_json TEXT NOT NULL DEFAULT '{}',
    profile_image_path VARCHAR(1000),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_designer_profiles_city_active
    ON designer_profiles(city, active);
