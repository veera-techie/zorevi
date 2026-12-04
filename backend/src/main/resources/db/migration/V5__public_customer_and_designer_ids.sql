ALTER TABLE app_users ADD COLUMN IF NOT EXISTS customer_code VARCHAR(64);
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS designer_code VARCHAR(64);

UPDATE app_users AS users
SET customer_code = 'ZCU-' || EXTRACT(YEAR FROM users.created_at)::INTEGER::TEXT || '-' || UPPER(users.id::TEXT)
WHERE customer_code IS NULL
  AND EXISTS (SELECT 1 FROM app_user_roles AS roles WHERE roles.user_id = users.id AND roles.role = 'CUSTOMER');

UPDATE app_users AS users
SET designer_code = 'ZFD-' || EXTRACT(YEAR FROM users.created_at)::INTEGER::TEXT || '-' || UPPER(users.id::TEXT)
WHERE designer_code IS NULL
  AND EXISTS (SELECT 1 FROM app_user_roles AS roles WHERE roles.user_id = users.id AND roles.role = 'DESIGNER');

CREATE UNIQUE INDEX IF NOT EXISTS uq_app_users_customer_code ON app_users(customer_code) WHERE customer_code IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_app_users_designer_code ON app_users(designer_code) WHERE designer_code IS NOT NULL;
