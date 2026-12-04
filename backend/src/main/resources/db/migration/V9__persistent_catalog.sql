CREATE TABLE IF NOT EXISTS fashion_categories (
    id VARCHAR(80) PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(1000),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO fashion_categories (id, name, slug, active, sort_order, created_at, updated_at) VALUES
 ('mens', 'Men''s Styling', 'mens', TRUE, 1, now(), now()), ('womens', 'Women''s Styling', 'womens', TRUE, 2, now(), now()),
 ('kids', 'Kids'' Styling', 'kids', TRUE, 3, now(), now()), ('couple', 'Couple Styling', 'couple', TRUE, 4, now(), now()),
 ('family', 'Family Styling', 'family', TRUE, 5, now(), now()), ('bridal', 'Bridal & Groom', 'bridal', TRUE, 6, now(), now()),
 ('festive', 'Festive & Occasion', 'festive', TRUE, 7, now(), now()), ('personal-styling', 'Personal Styling', 'personal-styling', TRUE, 8, now(), now()),
 ('wardrobe', 'Wardrobe Consultation', 'wardrobe', TRUE, 9, now(), now()), ('tailoring', 'Custom Tailoring', 'tailoring', TRUE, 10, now(), now())
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS fashion_hubs (
    id VARCHAR(80) PRIMARY KEY,
    name VARCHAR(180) NOT NULL,
    city VARCHAR(160) NOT NULL,
    address VARCHAR(1000) NOT NULL,
    image_path VARCHAR(1000),
    description VARCHAR(2000),
    opening_hours VARCHAR(160),
    rating NUMERIC(3,2) NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    fashion_store_count INTEGER NOT NULL DEFAULT 0,
    total_store_count INTEGER NOT NULL DEFAULT 0,
    amenities_json TEXT NOT NULL DEFAULT '[]',
    stores_json TEXT NOT NULL DEFAULT '[]',
    meeting_points_json TEXT NOT NULL DEFAULT '[]',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO fashion_hubs (id, name, city, address, image_path, description, opening_hours, rating, review_count, fashion_store_count, total_store_count, amenities_json, stores_json, meeting_points_json, active, created_at, updated_at) VALUES
 ('mall-001','Lakeside Fashion Mall','Hyderabad','Kukatpally, Hyderabad - 500072','/images/mall-lakeside.jpg','Premium fashion destination with top designer brands and exclusive collections.','10:00 AM - 10:00 PM',4.8,2612,42,120,'["Parking","Food Court","WiFi","Kids Zone","ATM"]','[{"floor":"Ground Floor","stores":["Zara","H&M","Mango"]},{"floor":"First Floor","stores":["FabIndia","W","Biba"]},{"floor":"Second Floor","stores":["Louis Vuitton","Gucci","Prada"]}]','["Main Entrance","Fashion Lounge - Ground Floor","Central Fountain - First Floor"]',TRUE,now(),now()),
 ('mall-002','Forum Square Mall','Hyderabad','Madhapur, Hyderabad - 500081','/images/mall-forum.jpg','Popular shopping and entertainment destination in HITEC City.','10:00 AM - 10:00 PM',4.6,3997,36,95,'["Parking","Food Court","Cinema","WiFi"]','[]','[]',TRUE,now(),now()),
 ('mall-003','Inorbit Mall','Hyderabad','Madhapur, Hyderabad - 500081','/images/mall-inorbit.jpg',NULL,'10:30 AM - 9:30 PM',4.5,4102,30,110,'["Parking","Food Court","WiFi","ATM"]','[]','[]',TRUE,now(),now()),
 ('mall-004','Nexus Central Mall','Hyderabad','Gachibowli, Hyderabad - 500032','/images/mall-nexus.jpg',NULL,'10:00 AM - 9:00 PM',4.4,2100,28,85,'["Parking","Food Court"]','[]','[]',TRUE,now(),now()),
 ('mall-005','Galleria Mall','Hyderabad','Banjara Hills, Hyderabad - 500034','/images/mall-galleria.jpg',NULL,'10:00 AM - 9:00 PM',4.3,1536,25,70,'["Parking","WiFi"]','[]','[]',TRUE,now(),now()),
 ('mall-006','Sarath City Capital Mall','Hyderabad','Kondapur, Hyderabad - 500084','/images/mall-sarath.jpg',NULL,'10:00 AM - 10:00 PM',4.7,3200,55,150,'["Parking","Food Court","Cinema","WiFi","Kids Zone","ATM","Salon"]','[]','[]',TRUE,now(),now())
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_fashion_hubs_city_active ON fashion_hubs(city, active);

CREATE TABLE IF NOT EXISTS designer_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    designer_id UUID NOT NULL REFERENCES designer_profiles(user_id) ON DELETE CASCADE,
    name VARCHAR(180) NOT NULL,
    category_id VARCHAR(80) REFERENCES fashion_categories(id) ON DELETE SET NULL,
    category_name VARCHAR(160) NOT NULL,
    description VARCHAR(2000),
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_designer_services_active ON designer_services(designer_id, active);

CREATE TABLE IF NOT EXISTS designer_portfolio_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    designer_id UUID NOT NULL REFERENCES designer_profiles(user_id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    category_id VARCHAR(80) REFERENCES fashion_categories(id) ON DELETE SET NULL,
    category_name VARCHAR(160) NOT NULL,
    description VARCHAR(2000),
    storage_key VARCHAR(500) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL CHECK (file_size > 0),
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_designer_portfolio_items_owner ON designer_portfolio_items(designer_id, display_order, created_at);
