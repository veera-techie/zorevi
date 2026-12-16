-- Run after V32. Compare row counts with the preflight output.
WITH expected_tables(table_name) AS (
    VALUES
        ('personal_stylist_profiles'),
        ('personal_stylist_applications'),
        ('personal_stylist_application_reviews'),
        ('personal_stylist_application_account_links'),
        ('personal_stylist_store_locations'),
        ('personal_stylist_services'),
        ('personal_stylist_portfolio_items'),
        ('personal_stylist_availability_settings'),
        ('personal_stylist_weekly_availability'),
        ('personal_stylist_availability_exceptions'),
        ('personal_stylist_payouts')
)
SELECT table_name, to_regclass(format('public.%I', table_name)) IS NOT NULL AS exists
FROM expected_tables
ORDER BY table_name;

SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
      (table_name = 'app_users' AND column_name = 'personal_stylist_code')
      OR (table_name IN ('personal_stylist_services', 'personal_stylist_portfolio_items',
                         'personal_stylist_availability_settings', 'personal_stylist_weekly_availability',
                         'personal_stylist_availability_exceptions', 'bookings', 'booking_reviews',
                         'booking_refunds', 'personal_stylist_payouts')
          AND column_name LIKE 'personal_stylist_%')
  )
ORDER BY table_name, ordinal_position;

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

SELECT 'personal_stylist_profiles' AS table_name, count(*) AS rows FROM personal_stylist_profiles
UNION ALL SELECT 'personal_stylist_applications', count(*) FROM personal_stylist_applications
UNION ALL SELECT 'personal_stylist_application_reviews', count(*) FROM personal_stylist_application_reviews
UNION ALL SELECT 'personal_stylist_application_account_links', count(*) FROM personal_stylist_application_account_links
UNION ALL SELECT 'personal_stylist_store_locations', count(*) FROM personal_stylist_store_locations
UNION ALL SELECT 'personal_stylist_services', count(*) FROM personal_stylist_services
UNION ALL SELECT 'personal_stylist_portfolio_items', count(*) FROM personal_stylist_portfolio_items
UNION ALL SELECT 'personal_stylist_availability_settings', count(*) FROM personal_stylist_availability_settings
UNION ALL SELECT 'personal_stylist_weekly_availability', count(*) FROM personal_stylist_weekly_availability
UNION ALL SELECT 'personal_stylist_availability_exceptions', count(*) FROM personal_stylist_availability_exceptions
UNION ALL SELECT 'bookings', count(*) FROM bookings
UNION ALL SELECT 'booking_reviews', count(*) FROM booking_reviews
UNION ALL SELECT 'booking_refunds', count(*) FROM booking_refunds
UNION ALL SELECT 'personal_stylist_payouts', count(*) FROM personal_stylist_payouts;

SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname LIKE '%personal_stylist%'
ORDER BY tablename, indexname;

SELECT n.nspname AS schema_name, t.relname AS table_name, c.conname AS constraint_name,
       c.contype AS constraint_type, pg_get_constraintdef(c.oid) AS definition
FROM pg_constraint c
JOIN pg_class t ON t.oid = c.conrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE n.nspname = 'public'
  AND (t.relname LIKE '%personal_stylist%' OR c.conname LIKE '%personal_stylist%')
ORDER BY t.relname, c.conname;

SELECT schemaname, sequencename, start_value, min_value, max_value, increment_by, cycle, last_value
FROM pg_sequences
WHERE schemaname = 'public'
  AND sequencename LIKE '%personal_stylist%'
ORDER BY sequencename;

SELECT pg_get_functiondef('public.fn_enforce_booking_slot_integrity()'::regprocedure)
    AS booking_slot_function_definition;

SELECT tgname, pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'public.bookings'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

SELECT
    (SELECT count(*) FROM app_user_roles
     WHERE role IN ('DESIGNER', 'DESIGNER_APPLICANT')) AS remaining_legacy_roles,
    (SELECT count(*) FROM customer_wishlist_items
     WHERE item_type = 'DESIGNER') AS remaining_legacy_wishlist_items,
    (SELECT count(*) FROM booking_history
     WHERE actor_role = 'DESIGNER') AS remaining_legacy_history_roles,
    (SELECT count(*) FROM bookings
     WHERE cancelled_by_role = 'DESIGNER') AS remaining_legacy_cancellation_roles;
