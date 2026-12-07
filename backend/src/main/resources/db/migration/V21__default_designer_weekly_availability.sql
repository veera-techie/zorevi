INSERT INTO designer_weekly_availability (
    designer_id,
    day_of_week,
    enabled,
    start_time,
    end_time,
    updated_at
)
SELECT
    profile.user_id,
    day.day_of_week,
    TRUE,
    TIME '10:00',
    TIME '19:00',
    now()
FROM designer_profiles AS profile
CROSS JOIN generate_series(1, 7) AS day(day_of_week)
WHERE NOT EXISTS (
    SELECT 1
    FROM designer_weekly_availability AS existing
    WHERE existing.designer_id = profile.user_id
)
ON CONFLICT (designer_id, day_of_week) DO NOTHING;
