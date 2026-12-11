ALTER TABLE fashion_hubs
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE fashion_hubs
    ADD CONSTRAINT fashion_hubs_latitude_range
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    ADD CONSTRAINT fashion_hubs_longitude_range
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180);
