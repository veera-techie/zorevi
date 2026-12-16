-- Replace legacy role titles without changing internal role, API, or table identifiers.
UPDATE designer_profiles
SET title = 'Personal Stylist'
WHERE lower(trim(title)) IN ('fashion designer', 'designer', 'personal fashion stylist');
