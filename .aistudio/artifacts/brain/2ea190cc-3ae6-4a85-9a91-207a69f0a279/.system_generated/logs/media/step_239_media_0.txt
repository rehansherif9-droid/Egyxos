-- Egyxos Tourism Database
-- MySQL 8.0+ | UTF-8
-- Run this file in MySQL Workbench or phpMyAdmin.
-- This creates the database structure and seeds the 27 Egyptian governorates.
-- It does NOT invent a full list of attractions, photos, ticket prices, or opening hours.

CREATE DATABASE IF NOT EXISTS egyxos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE egyxos;

CREATE TABLE IF NOT EXISTS governorates (
    governorate_id INT AUTO_INCREMENT PRIMARY KEY,
    name_ar VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attraction_categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    name_ar VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attractions (
    attraction_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    governorate_id INT NOT NULL,
    category_id INT NOT NULL,
    name_ar VARCHAR(255) NOT NULL,
    name_en VARCHAR(255),
    short_description TEXT,
    full_description LONGTEXT,
    historical_period VARCHAR(150),
    address TEXT,
    latitude DECIMAL(10,7),
    longitude DECIMAL(10,7),
    google_maps_url TEXT,
    official_website TEXT,
    accessibility_info TEXT,
    visitor_status ENUM('open','temporarily_closed','restricted','unknown') NOT NULL DEFAULT 'unknown',
    verified_at DATE,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_attraction_governorate
      FOREIGN KEY (governorate_id) REFERENCES governorates(governorate_id),
    CONSTRAINT fk_attraction_category
      FOREIGN KEY (category_id) REFERENCES attraction_categories(category_id),
    INDEX idx_attractions_governorate (governorate_id),
    INDEX idx_attractions_category (category_id),
    INDEX idx_attractions_published (is_published),
    INDEX idx_attractions_name_ar (name_ar)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attraction_images (
    image_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attraction_id BIGINT NOT NULL,
    image_url TEXT NOT NULL,
    alt_text VARCHAR(255),
    caption TEXT,
    photographer_or_owner VARCHAR(255),
    license_name VARCHAR(150),
    source_url TEXT,
    is_cover BOOLEAN NOT NULL DEFAULT FALSE,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_image_attraction
      FOREIGN KEY (attraction_id) REFERENCES attractions(attraction_id)
      ON DELETE CASCADE,
    INDEX idx_images_attraction (attraction_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS opening_hours (
    hours_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attraction_id BIGINT NOT NULL,
    day_of_week TINYINT NOT NULL COMMENT '1=Monday ... 7=Sunday',
    opens_at TIME,
    closes_at TIME,
    is_closed BOOLEAN NOT NULL DEFAULT FALSE,
    seasonal_note TEXT,
    source_id BIGINT NULL,
    verified_at DATE,
    CONSTRAINT fk_hours_attraction
      FOREIGN KEY (attraction_id) REFERENCES attractions(attraction_id)
      ON DELETE CASCADE,
    INDEX idx_hours_attraction_day (attraction_id, day_of_week)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ticket_prices (
    price_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attraction_id BIGINT NOT NULL,
    visitor_type ENUM('egyptian_adult','egyptian_student','foreign_adult','foreign_student','child','other') NOT NULL,
    amount DECIMAL(10,2),
    currency CHAR(3) NOT NULL DEFAULT 'EGP',
    valid_from DATE,
    valid_until DATE,
    price_note TEXT,
    source_id BIGINT NULL,
    verified_at DATE,
    CONSTRAINT fk_price_attraction
      FOREIGN KEY (attraction_id) REFERENCES attractions(attraction_id)
      ON DELETE CASCADE,
    INDEX idx_prices_attraction (attraction_id),
    INDEX idx_prices_validity (valid_from, valid_until)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS information_sources (
    source_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    source_name VARCHAR(255) NOT NULL,
    source_url TEXT NOT NULL,
    source_type ENUM('government','museum','heritage_project','academic','other') NOT NULL DEFAULT 'other',
    accessed_at DATE,
    notes TEXT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attraction_sources (
    attraction_id BIGINT NOT NULL,
    source_id BIGINT NOT NULL,
    information_type VARCHAR(100),
    PRIMARY KEY (attraction_id, source_id),
    CONSTRAINT fk_as_attraction FOREIGN KEY (attraction_id)
      REFERENCES attractions(attraction_id) ON DELETE CASCADE,
    CONSTRAINT fk_as_source FOREIGN KEY (source_id)
      REFERENCES information_sources(source_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS visitor_notes (
    note_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attraction_id BIGINT NOT NULL,
    note_ar TEXT NOT NULL,
    note_en TEXT,
    note_type ENUM('dress_code','accessibility','photography','safety','booking','general') NOT NULL DEFAULT 'general',
    source_id BIGINT NULL,
    verified_at DATE,
    CONSTRAINT fk_note_attraction FOREIGN KEY (attraction_id)
      REFERENCES attractions(attraction_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS heritage_facts (
    fact_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attraction_id BIGINT NOT NULL,
    fact_ar TEXT NOT NULL,
    fact_en TEXT,
    source_id BIGINT NULL,
    CONSTRAINT fk_fact_attraction FOREIGN KEY (attraction_id)
      REFERENCES attractions(attraction_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS arabic_phrases (
    phrase_id INT AUTO_INCREMENT PRIMARY KEY,
    phrase_ar VARCHAR(255) NOT NULL,
    transliteration VARCHAR(255),
    meaning_en VARCHAR(255) NOT NULL,
    usage_example_en TEXT,
    audio_url TEXT,
    category VARCHAR(100)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS visitor_feedback (
    feedback_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    attraction_id BIGINT NOT NULL,
    display_name VARCHAR(100),
    rating TINYINT,
    comment TEXT,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    moderation_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    CONSTRAINT fk_feedback_attraction FOREIGN KEY (attraction_id)
      REFERENCES attractions(attraction_id) ON DELETE CASCADE,
    CONSTRAINT chk_feedback_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
    INDEX idx_feedback_attraction_status (attraction_id, moderation_status)
) ENGINE=InnoDB;

-- Official / institutional reference records.
INSERT INTO information_sources (source_name, source_url, source_type, notes)
SELECT 'Egyptian Archaeological Map - CULTNAT',
       'https://archmap.cultnat.org/AllSites.aspx',
       'heritage_project',
       'Searchable archaeological site map; project documentation states coverage of 1,180 sites in 27 governorates.'
WHERE NOT EXISTS (
    SELECT 1 FROM information_sources
    WHERE source_url = 'https://archmap.cultnat.org/AllSites.aspx'
);

INSERT INTO information_sources (source_name, source_url, source_type, notes)
SELECT 'Ministry of Tourism and Antiquities - Archaeological Sites',
       'https://egymonuments.gov.eg/archaeological-sites',
       'government',
       'Official archaeological sites portal.'
WHERE NOT EXISTS (
    SELECT 1 FROM information_sources
    WHERE source_url = 'https://egymonuments.gov.eg/archaeological-sites'
);

INSERT INTO information_sources (source_name, source_url, source_type, notes)
SELECT 'CULTNAT - Egyptian Governorates Atlases',
       'https://www.cultnat.org/ProjectDetails/90/',
       'heritage_project',
       'Project page describing governorate archaeological atlases.'
WHERE NOT EXISTS (
    SELECT 1 FROM information_sources
    WHERE source_url = 'https://www.cultnat.org/ProjectDetails/90/'
);

INSERT INTO attraction_categories (name_ar, name_en, slug) VALUES
('أثري','Archaeological','archaeological'),
('متحف','Museum','museum'),
('ديني','Religious','religious'),
('تاريخي','Historical','historical'),
('طبيعي / محمية','Nature / Reserve','nature'),
('شاطئ / ساحلي','Beach / Coastal','beach'),
('تراثي / ثقافي','Heritage / Cultural','heritage'),
('ترفيهي','Recreational','recreational')
ON DUPLICATE KEY UPDATE
  name_ar = VALUES(name_ar), name_en = VALUES(name_en);

INSERT INTO governorates (name_ar, name_en, slug) VALUES
('القاهرة','Cairo','cairo'),
('الإسكندرية','Alexandria','alexandria'),
('الجيزة','Giza','giza'),
('القليوبية','Qalyubia','qalyubia'),
('الشرقية','Sharqia','sharqia'),
('الدقهلية','Dakahlia','dakahlia'),
('البحيرة','Beheira','beheira'),
('كفر الشيخ','Kafr El-Sheikh','kafr-el-sheikh'),
('الغربية','Gharbia','gharbia'),
('المنوفية','Menoufia','menoufia'),
('دمياط','Damietta','damietta'),
('بورسعيد','Port Said','port-said'),
('الإسماعيلية','Ismailia','ismailia'),
('السويس','Suez','suez'),
('شمال سيناء','North Sinai','north-sinai'),
('جنوب سيناء','South Sinai','south-sinai'),
('البحر الأحمر','Red Sea','red-sea'),
('مطروح','Matrouh','matrouh'),
('الفيوم','Faiyum','faiyum'),
('بني سويف','Beni Suef','beni-suef'),
('المنيا','Minya','minya'),
('أسيوط','Asyut','asyut'),
('سوهاج','Sohag','sohag'),
('قنا','Qena','qena'),
('الأقصر','Luxor','luxor'),
('أسوان','Aswan','aswan'),
('الوادي الجديد','New Valley','new-valley')
ON DUPLICATE KEY UPDATE
  name_ar = VALUES(name_ar), name_en = VALUES(name_en);

-- Example: insert a landmark after confirming its details from a reliable source.
-- Replace the values; do not use this sample as a factual attraction record.
--
-- INSERT INTO attractions
-- (governorate_id, category_id, name_ar, name_en, short_description,
--  full_description, address, google_maps_url, official_website, is_published)
-- VALUES
-- ((SELECT governorate_id FROM governorates WHERE slug='alexandria'),
--  (SELECT category_id FROM attraction_categories WHERE slug='archaeological'),
--  'اسم المعلم', 'Attraction name', 'وصف مختصر موثق',
--  'الوصف الكامل الموثق', 'العنوان', 'رابط خرائط Google',
--  'رابط رسمي', FALSE);

-- Example: add an image URL only after checking the image, source and reuse license.
--
-- INSERT INTO attraction_images
-- (attraction_id, image_url, alt_text, caption, photographer_or_owner,
--  license_name, source_url, is_cover, verified)
-- VALUES
-- (1, 'https://example.org/verified-image.jpg', 'وصف الصورة',
--  'تعليق الصورة', 'اسم المصور/الجهة', 'اسم الترخيص',
--  'https://example.org/source-page', TRUE, TRUE);
