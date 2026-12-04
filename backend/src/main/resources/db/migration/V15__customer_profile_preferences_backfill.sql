ALTER TABLE customer_profiles
    ADD COLUMN IF NOT EXISTS style_preferences_json TEXT;

UPDATE customer_profiles
SET style_preferences_json = '[]'
WHERE style_preferences_json IS NULL;

ALTER TABLE customer_profiles
    ALTER COLUMN style_preferences_json SET DEFAULT '[]',
    ALTER COLUMN style_preferences_json SET NOT NULL;
