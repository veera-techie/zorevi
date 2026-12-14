CREATE TABLE IF NOT EXISTS profile_images (
    user_id UUID PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
    image_data BYTEA NOT NULL,
    content_type VARCHAR(32) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    file_size INTEGER NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_profile_images_content_type CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
    CONSTRAINT ck_profile_images_file_size CHECK (file_size BETWEEN 1 AND 5242880),
    CONSTRAINT ck_profile_images_data_size CHECK (octet_length(image_data) = file_size)
);
