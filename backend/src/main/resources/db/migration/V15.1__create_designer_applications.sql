-- V16 backfills approved applications into designer_profiles, so the legacy
-- application table must exist before that backfill can run on a fresh database.
CREATE TABLE IF NOT EXISTS designer_applications (
    application_id VARCHAR(64) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    address VARCHAR(2000) NOT NULL,
    city VARCHAR(255) NOT NULL,
    skills_json VARCHAR(20000) NOT NULL,
    experience VARCHAR(255) NOT NULL,
    starting_price NUMERIC(12,2) NOT NULL,
    portfolio_link VARCHAR(2000),
    attachments_json VARCHAR(30000) NOT NULL,
    status VARCHAR(255) NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL
);
