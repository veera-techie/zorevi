CREATE TABLE IF NOT EXISTS partner_applications (
    application_id VARCHAR(64) PRIMARY KEY,
    business_type VARCHAR(40) NOT NULL
        CHECK (business_type IN ('SHOPPING_MALL', 'FASHION_BRAND', 'RETAIL_STORE')),
    business_name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(160) NOT NULL,
    business_email VARCHAR(320) NOT NULL,
    mobile_number VARCHAR(40) NOT NULL,
    city VARCHAR(160) NOT NULL,
    business_address VARCHAR(1000) NOT NULL,
    website_url VARCHAR(500),
    social_handle VARCHAR(500),
    requirements VARCHAR(3000) NOT NULL,
    proposed_offer_summary VARCHAR(1000),
    stylist_timings VARCHAR(160),
    attachments_json TEXT NOT NULL DEFAULT '[]',
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING_REVIEW'
        CHECK (status IN ('PENDING_REVIEW', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED')),
    review_note VARCHAR(1000),
    reviewed_by UUID REFERENCES app_users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partner_applications_status_submitted
    ON partner_applications(status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_applications_email
    ON partner_applications(lower(business_email));

CREATE TABLE IF NOT EXISTS partner_offers (
    id VARCHAR(80) PRIMARY KEY,
    partner_name VARCHAR(180) NOT NULL,
    partner_type VARCHAR(40) NOT NULL DEFAULT 'FASHION_BRAND'
        CHECK (partner_type IN ('SHOPPING_MALL', 'FASHION_BRAND', 'RETAIL_STORE')),
    hub_id VARCHAR(80) REFERENCES fashion_hubs(id) ON DELETE SET NULL,
    city VARCHAR(160) NOT NULL DEFAULT 'Hyderabad',
    brand_logo_text VARCHAR(80) NOT NULL,
    image_path VARCHAR(1000),
    stylist_available BOOLEAN NOT NULL DEFAULT TRUE,
    stylist_timings VARCHAR(160),
    offer_headline VARCHAR(240) NOT NULL,
    offer_description VARCHAR(2000),
    coupon_code VARCHAR(64),
    discount_label VARCHAR(120),
    free_stylist_session BOOLEAN NOT NULL DEFAULT FALSE,
    applicable_brands_json TEXT NOT NULL DEFAULT '[]',
    valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_until DATE NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_partner_offers_active_city
    ON partner_offers(active, valid_until, city);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL UNIQUE,
    subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enrich existing Hyderabad fashion hubs with coordinates, descriptions, stores, and clean architectural photography
UPDATE fashion_hubs
SET image_path = '/assets/images/mall-dest-1.jpg',
    description = COALESCE(description, 'Iconic lakeside fashion and lifestyle mall in HITEC City featuring international high-street labels and personal stylist lounges.'),
    stores_json = CASE WHEN stores_json = '[]' THEN '[{"floor":"Ground Floor","stores":["H&M","Mango","Aldo","Calvin Klein"]},{"floor":"First Floor","stores":["Forever New","Jack & Jones","Vero Moda","Charles & Keith"]}]' ELSE stores_json END,
    meeting_points_json = CASE WHEN meeting_points_json = '[]' THEN '["Lakeside Entrance Lounge","First Floor High Street Plaza","Main Atrium Concierge"]' ELSE meeting_points_json END,
    latitude = COALESCE(latitude, 17.4347),
    longitude = COALESCE(longitude, 78.3868)
WHERE id = 'mall-003';

UPDATE fashion_hubs
SET name = 'The Forum Sujana Mall',
    image_path = '/assets/images/mall-dest-2.jpg',
    description = COALESCE(description, 'Premier shopping and lifestyle destination in Kukatpally with leading global fashion stores and dedicated personal stylist assistance.'),
    stores_json = CASE WHEN stores_json = '[]' THEN '[{"floor":"Ground Floor","stores":["Zara","Westside","Max Fashion","Biba"]},{"floor":"First Floor","stores":["Rare Rabbit","W for Woman","Pantaloons","Levi''s"]}]' ELSE stores_json END,
    meeting_points_json = CASE WHEN meeting_points_json = '[]' THEN '["Central Atrium Ground Floor","First Floor Fashion Promenade"]' ELSE meeting_points_json END,
    latitude = COALESCE(latitude, 17.4842),
    longitude = COALESCE(longitude, 78.3889)
WHERE id = 'mall-002';

UPDATE fashion_hubs
SET image_path = '/assets/images/mall-dest-3.jpg',
    description = COALESCE(description, 'One of India''s largest fashion hubs featuring 55+ curated apparel, couture, and ethnic designer outlets.'),
    stores_json = CASE WHEN stores_json = '[]' THEN '[{"floor":"Ground Floor","stores":["Zara","H&M","Lifestyle","Shoppers Stop"]},{"floor":"First Floor","stores":["Fabindia","Manyavar","Biba","Marks & Spencer"]}]' ELSE stores_json END,
    meeting_points_json = CASE WHEN meeting_points_json = '[]' THEN '["Ground Floor Central Atrium","First Floor Fashion Corridor","Second Floor Stylist Lounge"]' ELSE meeting_points_json END,
    latitude = COALESCE(latitude, 17.4578),
    longitude = COALESCE(longitude, 78.3643)
WHERE id = 'mall-006';

UPDATE fashion_hubs
SET image_path = '/assets/images/mall-dest-4.jpg',
    latitude = COALESCE(latitude, 17.4912),
    longitude = COALESCE(longitude, 78.3945)
WHERE id = 'mall-001';

UPDATE fashion_hubs
SET image_path = '/assets/images/mall-illustrative-03.jpg',
    description = COALESCE(description, 'Contemporary shopping destination in Gachibowli with popular apparel, footwear, and occasion-wear brands.'),
    stores_json = CASE WHEN stores_json = '[]' THEN '[{"floor":"Ground Floor","stores":["Westside","Trends","Aurelia"]},{"floor":"First Floor","stores":["US Polo Assn","Allen Solly","Van Heusen"]}]' ELSE stores_json END,
    meeting_points_json = CASE WHEN meeting_points_json = '[]' THEN '["Main Entrance Atrium","First Floor Escalator Lobby"]' ELSE meeting_points_json END,
    latitude = COALESCE(latitude, 17.4401),
    longitude = COALESCE(longitude, 78.3489)
WHERE id = 'mall-004';

UPDATE fashion_hubs
SET image_path = '/assets/images/mall-dest-1.jpg',
    description = COALESCE(description, 'Upscale fashion gallery in Banjara Hills curated for designer labels, bespoke tailoring, and boutique shopping.'),
    stores_json = CASE WHEN stores_json = '[]' THEN '[{"floor":"Ground Floor","stores":["Armani Exchange","Tommy Hilfiger","Calvin Klein"]},{"floor":"First Floor","stores":["Canali","Satya Paul","Ritu Kumar"]}]' ELSE stores_json END,
    meeting_points_json = CASE WHEN meeting_points_json = '[]' THEN '["Main Valet Lobby","Central Atrium Lounge"]' ELSE meeting_points_json END,
    latitude = COALESCE(latitude, 17.4191),
    longitude = COALESCE(longitude, 78.4484)
WHERE id = 'mall-005';

INSERT INTO fashion_hubs (id, name, city, address, image_path, description, opening_hours, rating, review_count, fashion_store_count, total_store_count, amenities_json, stores_json, meeting_points_json, latitude, longitude, active, created_at, updated_at)
VALUES
 ('mall-007', 'GVK One Mall', 'Hyderabad', 'Road No. 1, Banjara Hills, Hyderabad - 500034', '/assets/images/mall-dest-3.jpg', 'Upscale Banjara Hills shopping destination featuring luxury international fashion labels, personal stylists, and curated accessory boutiques.', '10:30 AM - 10:00 PM', 4.6, 18420, 48, 100, '["Valet Parking","Stylist Lounge","Trial Suites","WiFi","Coffee Lounges"]', '[{"floor":"Ground Floor","stores":["Shoppers Stop","Tommy Hilfiger","Calvin Klein","Charles & Keith"]},{"floor":"First Floor","stores":["Armani Exchange","Guess","Swarovski","Aldo"]}]', '["Aquarium Central Atrium","Main Valet Porch"]', 17.4191, 78.4484, TRUE, now(), now()),
 ('mall-008', 'Next Galleria', 'Hyderabad', 'Punjagutta & Hitec City Corridor, Hyderabad - 500082', '/assets/images/mall-dest-4.jpg', 'Modern metro-connected retail destination offering contemporary high-street brands, ethnic fashion, and weekend stylist pop-ups.', '10:00 AM - 10:00 PM', 4.5, 11250, 38, 90, '["Metro Connectivity","Parking","Food Court","WiFi","Trial Rooms"]', '[{"floor":"Ground Floor","stores":["Lifestyle","Max","Reliance Trends","Biba"]},{"floor":"First Floor","stores":["Manyavar","W","Louis Philippe","Van Heusen"]}]', '["Metro Link Atrium","Ground Floor Concierge"]', 17.4288, 78.4508, TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Seed active partner promotions for participating brands & shopping destinations
INSERT INTO partner_offers (
    id, partner_name, partner_type, hub_id, city, brand_logo_text, image_path,
    stylist_available, stylist_timings, offer_headline, offer_description,
    coupon_code, discount_label, free_stylist_session, applicable_brands_json,
    valid_from, valid_until, active, created_at, updated_at
) VALUES
(
    'offer-zara-inorbit',
    'ZARA',
    'FASHION_BRAND',
    'mall-003',
    'Hyderabad',
    'ZARA',
    '/assets/images/promo-offer-1.jpg',
    TRUE,
    '11:00 AM – 4:00 PM',
    'Flat 10% OFF with Stylist Session',
    'Book a Zorevi personal fashion stylist session at Inorbit Mall or Sarath City Capital Mall and enjoy an exclusive 10% privilege on curated seasonal ensembles.',
    'ZOREVIZARA10',
    'Flat 10% OFF',
    FALSE,
    '["Zara Woman","Zara Man","Zara Studio"]',
    CURRENT_DATE,
    DATE '2027-12-31',
    TRUE,
    now(),
    now()
),
(
    'offer-hm-forum',
    'H&M',
    'FASHION_BRAND',
    'mall-002',
    'Hyderabad',
    'H&M',
    '/assets/images/promo-offer-2.jpg',
    TRUE,
    '12:00 PM – 6:00 PM',
    'Buy 2 Get 1 Free + Free Styling Session',
    'Refresh your capsule wardrobe with a Zorevi stylist at The Forum Sujana Mall or Inorbit Mall. Includes complimentary 45-minute outfit pairing consultation.',
    'HMSTYLE3X',
    'Buy 2 Get 1 Free',
    TRUE,
    '["H&M Divided","H&M Premium Selection","H&M Move"]',
    CURRENT_DATE,
    DATE '2027-12-31',
    TRUE,
    now(),
    now()
),
(
    'offer-lifestyle-sarath',
    'Lifestyle',
    'RETAIL_STORE',
    'mall-006',
    'Hyderabad',
    'lifestyle',
    '/assets/images/promo-offer-3.jpg',
    TRUE,
    '10:00 AM – 5:00 PM',
    '₹500 OFF on Selected Brands with Stylist Session',
    'Enjoy ₹500 instant privilege on ethnic, festive, and workwear collections at Lifestyle stores when shopping with a verified Zorevi Personal Stylist.',
    'LIFESTYLE500',
    '₹500 OFF',
    FALSE,
    '["Melange","Code","Ginger","Forca","Biba"]',
    CURRENT_DATE,
    DATE '2027-12-31',
    TRUE,
    now(),
    now()
),
(
    'offer-shoppers-stop-gvk',
    'Shoppers Stop',
    'SHOPPING_MALL',
    'mall-007',
    'Hyderabad',
    'SHOPPERS STOP',
    '/assets/images/promo-offer-4.jpg',
    TRUE,
    '11:00 AM – 5:00 PM',
    'Exclusive Coupons + Free Style Consultation',
    'Meet a Zorevi Personal Fashion Stylist at GVK One Mall Shoppers Stop lounge for tailored menswear, bridal trousseaus, and luxury occasion styling.',
    'SSZOREVI',
    'Free Style Consultation',
    TRUE,
    '["Kashish","Stop","Fratini","Tommy Hilfiger","Vero Moda"]',
    CURRENT_DATE,
    DATE '2027-12-31',
    TRUE,
    now(),
    now()
)
ON CONFLICT (id) DO NOTHING;
