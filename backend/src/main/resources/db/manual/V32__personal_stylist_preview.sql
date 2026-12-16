-- Read-only preflight for V32. Run before scheduling the migration.
WITH expected_tables(legacy_name, canonical_name) AS (
    VALUES
        ('designer_profiles', 'personal_stylist_profiles'),
        ('designer_applications', 'personal_stylist_applications'),
        ('designer_application_reviews', 'personal_stylist_application_reviews'),
        ('designer_application_account_links', 'personal_stylist_application_account_links'),
        ('designer_store_locations', 'personal_stylist_store_locations'),
        ('designer_services', 'personal_stylist_services'),
        ('designer_portfolio_items', 'personal_stylist_portfolio_items'),
        ('designer_availability_settings', 'personal_stylist_availability_settings'),
        ('designer_weekly_availability', 'personal_stylist_weekly_availability'),
        ('designer_availability_exceptions', 'personal_stylist_availability_exceptions'),
        ('designer_payouts', 'personal_stylist_payouts')
)
SELECT legacy_name, canonical_name,
       to_regclass(format('public.%I', legacy_name)) IS NOT NULL AS legacy_exists,
       to_regclass(format('public.%I', canonical_name)) IS NOT NULL AS canonical_exists
FROM expected_tables
ORDER BY legacy_name;

SELECT table_name, column_name, data_type, character_maximum_length, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
      (table_name = 'app_users' AND column_name = 'designer_code')
      OR (table_name IN ('designer_services', 'designer_portfolio_items',
                         'designer_availability_settings', 'designer_weekly_availability',
                         'designer_availability_exceptions', 'bookings', 'booking_reviews',
                         'booking_refunds', 'designer_payouts')
          AND column_name LIKE 'designer_%')
      OR (table_name IN ('bookings', 'booking_reviews', 'booking_refunds')
          AND column_name IN ('designer_name', 'designer_code', 'designer_note',
                              'designer_response', 'designer_compensation'))
  )
ORDER BY table_name, ordinal_position;

SELECT table_name, constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_schema = 'public'
  AND (table_name LIKE '%designer%' OR constraint_name LIKE '%designer%')
ORDER BY table_name, constraint_name;

SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname LIKE '%designer%'
ORDER BY tablename, indexname;

SELECT schemaname, sequencename, start_value, min_value, max_value, increment_by, cycle, last_value
FROM pg_sequences
WHERE schemaname = 'public'
  AND sequencename LIKE '%designer%'
ORDER BY sequencename;

SELECT role, count(*) AS rows
FROM app_user_roles
WHERE role IN ('DESIGNER', 'DESIGNER_APPLICANT',
               'PERSONAL_STYLIST', 'PERSONAL_STYLIST_APPLICANT')
GROUP BY role
ORDER BY role;

SELECT item_type, count(*) AS rows
FROM customer_wishlist_items
WHERE item_type IN ('DESIGNER', 'PERSONAL_STYLIST')
GROUP BY item_type
ORDER BY item_type;

SELECT title, count(*) AS rows
FROM designer_profiles
WHERE title IN ('Fashion Designer', 'Designer', 'Personal Fashion Stylist', 'Personal Stylist')
GROUP BY title
ORDER BY title;

SELECT 'designer_profiles' AS table_name, count(*) AS rows FROM designer_profiles
UNION ALL SELECT 'designer_application_reviews', count(*) FROM designer_application_reviews
UNION ALL SELECT 'designer_application_account_links', count(*) FROM designer_application_account_links
UNION ALL SELECT 'designer_store_locations', count(*) FROM designer_store_locations
UNION ALL SELECT 'designer_services', count(*) FROM designer_services
UNION ALL SELECT 'designer_portfolio_items', count(*) FROM designer_portfolio_items
UNION ALL SELECT 'designer_availability_settings', count(*) FROM designer_availability_settings
UNION ALL SELECT 'designer_weekly_availability', count(*) FROM designer_weekly_availability
UNION ALL SELECT 'designer_availability_exceptions', count(*) FROM designer_availability_exceptions
UNION ALL SELECT 'bookings', count(*) FROM bookings
UNION ALL SELECT 'booking_reviews', count(*) FROM booking_reviews
UNION ALL SELECT 'booking_refunds', count(*) FROM booking_refunds
UNION ALL SELECT 'designer_payouts', count(*) FROM designer_payouts;

SELECT actor_role, count(*) AS rows
FROM booking_history
WHERE actor_role = 'DESIGNER'
GROUP BY actor_role;

SELECT cancelled_by_role, count(*) AS rows
FROM bookings
WHERE cancelled_by_role = 'DESIGNER'
GROUP BY cancelled_by_role;

SELECT
    (SELECT count(*) FROM app_user_roles legacy
     JOIN app_user_roles canonical ON canonical.user_id = legacy.user_id
     WHERE (legacy.role = 'DESIGNER' AND canonical.role = 'PERSONAL_STYLIST')
        OR (legacy.role = 'DESIGNER_APPLICANT' AND canonical.role = 'PERSONAL_STYLIST_APPLICANT'))
        AS duplicate_role_pairs,
    (SELECT count(*) FROM customer_wishlist_items legacy
     JOIN customer_wishlist_items canonical
       ON canonical.customer_id = legacy.customer_id
      AND canonical.item_id = legacy.item_id
      AND canonical.item_type = 'PERSONAL_STYLIST'
     WHERE legacy.item_type = 'DESIGNER')
        AS duplicate_wishlist_pairs;
