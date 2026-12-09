ALTER TABLE app_users ADD COLUMN IF NOT EXISTS username VARCHAR(40);

WITH role_flags AS (
    SELECT user_id, BOOL_OR(role = 'ADMIN') AS is_admin
    FROM app_user_roles
    GROUP BY user_id
), username_bases AS (
    SELECT users.id,
           users.created_at,
           COALESCE(role_flags.is_admin, FALSE) AS is_admin,
           CASE
               WHEN COALESCE(role_flags.is_admin, FALSE) THEN 'admin'
               WHEN LEFT(REGEXP_REPLACE(SPLIT_PART(LOWER(users.email), '@', 1), '[^a-z0-9._-]', '', 'g'), 5) = 'admin' THEN 'useradmin'
               ELSE COALESCE(NULLIF(LEFT(REGEXP_REPLACE(SPLIT_PART(LOWER(users.email), '@', 1), '[^a-z0-9._-]', '', 'g'), 5), ''), 'user')
           END AS base_username
    FROM app_users AS users
    LEFT JOIN role_flags ON role_flags.user_id = users.id
    WHERE users.username IS NULL
), ranked_usernames AS (
    SELECT id,
           base_username,
           ROW_NUMBER() OVER (PARTITION BY base_username ORDER BY is_admin DESC, created_at, id) AS name_number
    FROM username_bases
)
UPDATE app_users AS users
SET username = CASE
    WHEN ranked_usernames.name_number = 1 THEN ranked_usernames.base_username
    ELSE ranked_usernames.base_username || ranked_usernames.name_number::TEXT
END
FROM ranked_usernames
WHERE ranked_usernames.id = users.id;

UPDATE app_users
SET username = 'user' || LEFT(REPLACE(id::TEXT, '-', ''), 8)
WHERE username IS NULL;

ALTER TABLE app_users ALTER COLUMN username SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_app_users_username ON app_users(username);
