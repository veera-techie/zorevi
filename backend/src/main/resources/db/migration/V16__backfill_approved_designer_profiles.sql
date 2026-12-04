INSERT INTO designer_profiles (
    user_id,
    application_id,
    display_name,
    title,
    phone,
    address,
    city,
    experience,
    skills_json,
    specializations_json,
    starting_price,
    portfolio_link,
    social_accounts_json,
    active,
    created_at,
    updated_at
)
SELECT
    users.id,
    application.application_id,
    application.full_name,
    'Fashion Designer',
    application.phone,
    application.address,
    application.city,
    application.experience,
    COALESCE(NULLIF(application.skills_json, ''), '[]'),
    COALESCE(NULLIF(application.skills_json, ''), '[]'),
    application.starting_price,
    application.portfolio_link,
    '{}',
    TRUE,
    now(),
    now()
FROM designer_applications AS application
JOIN designer_application_account_links AS account_link
    ON account_link.application_id = application.application_id
JOIN app_users AS users
    ON users.id = account_link.user_id
JOIN app_user_roles AS roles
    ON roles.user_id = users.id
   AND roles.role = 'DESIGNER'
WHERE upper(trim(application.status)) = 'APPROVED'
  AND NOT EXISTS (
      SELECT 1
      FROM designer_profiles AS profile
      WHERE profile.user_id = users.id
         OR profile.application_id = application.application_id
  )
ON CONFLICT (user_id) DO NOTHING;
