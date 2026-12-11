CREATE TABLE IF NOT EXISTS platform_admin_settings (
    setting_key VARCHAR(80) PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
