-- Egyxos populated starter dataset (MySQL 8.0+)
-- IMPORTANT:
-- 1) These are reviewable draft records, not a claim of exhaustive national coverage.
-- 2) Records have is_published=0 and verification_status='needs_review' so they won't appear publicly by default.
-- 3) Names/descriptions may contain provisional wording; verify before publishing.
-- 4) No guessed ticket prices, opening hours, coordinates, or direct image files are inserted.
-- 5) Run after the previous egyxos_database.sql schema file.
USE egyxos;

ALTER TABLE attractions
  ADD COLUMN IF NOT EXISTS verification_status ENUM('verified','needs_review','disputed') NOT NULL DEFAULT 'needs_review',
  ADD COLUMN IF NOT EXISTS data_confidence ENUM('high','medium','low') NOT NULL DEFAULT 'low';

CREATE TABLE IF NOT EXISTS attraction_image_candidates (
  candidate_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  attraction_id BIGINT NOT NULL,
  search_url TEXT NOT NULL,
  platform VARCHAR(100) NOT NULL DEFAULT 'Wikimedia Commons',
  note VARCHAR(255) NOT NULL DEFAULT 'Search link only; not a verified direct image URL.',
  CONSTRAINT fk_candidate_attraction FOREIGN KEY (attraction_id)
    REFERENCES attractions(attraction_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Seed categories if they are missing.
INSERT IGNORE INTO attraction_categories (name_ar,name_en,slug) VALUES
('أثري','Archaeological','archaeological'),('متحف','Museum','museum'),
('ديني','Religious','religious'),('تاريخي','Historical','historical'),
('طبيعي / محمية','Nature / Reserve','nature'),('شاطئ / ساحلي','Beach / Coastal','beach'),
('تراثي / ثقافي','Heritage / Cultural','heritage'),('ترفيهي','Recreational','recreational');

INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('القاهرة','Cairo','cairo');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الإسكندرية','Alexandria','alexandria');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الجيزة','Giza','giza');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('القليوبية','Qalyubia','qalyubia');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الشرقية','Sharqia','sharqia');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الدقهلية','Dakahlia','dakahlia');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('البحيرة','Beheira','beheira');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('كفر الشيخ','Kafr El-Sheikh','kafr-el-sheikh');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الغربية','Gharbia','gharbia');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('المنوفية','Menoufia','menoufia');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('دمياط','Damietta','damietta');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('بورسعيد','Port Said','port-said');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الإسماعيلية','Ismailia','ismailia');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('السويس','Suez','suez');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('شمال سيناء','North Sinai','north-sinai');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('جنوب سيناء','South Sinai','south-sinai');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('البحر الأحمر','Red Sea','red-sea');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('مطروح','Matrouh','matrouh');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الفيوم','Faiyum','faiyum');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('بني سويف','Beni Suef','beni-suef');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('المنيا','Minya','minya');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('أسيوط','Asyut','asyut');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('سوهاج','Sohag','sohag');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('قنا','Qena','qena');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الأقصر','Luxor','luxor');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('أسوان','Aswan','aswan');
INSERT IGNORE INTO governorates (name_ar,name_en,slug) VALUES ('الوادي الجديد','New Valley','new-valley');

-- Draft attraction records
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'منطقة سقارة الأثرية', 'Saqqara Necropolis', 'منطقة جبانة واسعة تضم هرم زوسر ومقابر من عصور مختلفة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='منطقة سقارة الأثرية');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'منطقة دهشور الأثرية', 'Dahshur Necropolis', 'منطقة أهرامات تضم الهرم المنحني والهرم الأحمر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='منطقة دهشور الأثرية');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قلعة صلاح الدين الأيوبي', 'Citadel of Saladin', 'قلعة تاريخية تضم منشآت دفاعية ومساجد ومتاحف.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قلعة صلاح الدين الأيوبي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'شارع المعز', 'Al-Muizz Street', 'شارع تاريخي يضم مجموعة من الآثار الإسلامية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='شارع المعز');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مجمع الأديان بمصر القديمة', 'Old Cairo Religious Complex', 'منطقة تضم معالم قبطية ويهودية وإسلامية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مجمع الأديان بمصر القديمة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'المتحف المصري بالتحرير', 'Egyptian Museum', 'متحف يضم مجموعات أثرية من عصور مصر القديمة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='المتحف المصري بالتحرير');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف الفن الإسلامي', 'Museum of Islamic Art', 'متحف يعرض مجموعات من الفنون والحرف الإسلامية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف الفن الإسلامي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قصر البارون إمبان', 'Baron Empain Palace', 'قصر تاريخي مميز في حي مصر الجديدة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قصر البارون إمبان');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قصر المنيل', 'Manial Palace', 'مجموعة قصور وحدائق تاريخية بجزيرة الروضة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='cairo'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قصر المنيل');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'أهرامات الجيزة وأبو الهول', 'Giza Pyramids and Sphinx', 'موقع جنائزي ملكي يضم الأهرامات الثلاثة وتمثال أبو الهول.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='giza'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='أهرامات الجيزة وأبو الهول');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'أهرامات أبو صير', 'Abusir Pyramids', 'مجموعة من الأهرامات والمقابر من عصر الدولة القديمة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='giza'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='أهرامات أبو صير');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'منطقة ميت رهينة ومتحف ميت رهينة', 'Mit Rahina and Memphis Museum', 'بقايا منف القديمة ومتحف مفتوح للقطع الأثرية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='giza'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='منطقة ميت رهينة ومتحف ميت رهينة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'هرم زوسر المدرج', 'Step Pyramid of Djoser', 'هرم مدرج ضمن مجمع سقارة الجنائزي.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='giza'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='هرم زوسر المدرج');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'المتحف المصري الكبير', 'Grand Egyptian Museum', 'متحف أثري كبير بالقرب من هضبة الجيزة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='giza'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='المتحف المصري الكبير');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مقابر كوم الشقافة', 'Catacombs of Kom el-Shoqafa', 'مقابر أثرية تجمع عناصر فنية مصرية ويونانية ورومانية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مقابر كوم الشقافة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'كوم الدكة', 'Kom el-Dikka', 'موقع أثري يضم المسرح الروماني والحمامات وقاعات دراسية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='كوم الدكة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'عمود السواري', 'Pompey''s Pillar / Diocletian''s Column', 'عمود أثري روماني بجوار بقايا السيرابيوم.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='عمود السواري');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قلعة قايتباي', 'Citadel of Qaitbay', 'قلعة دفاعية تاريخية على ساحل البحر المتوسط.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قلعة قايتباي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مكتبة الإسكندرية', 'Bibliotheca Alexandrina', 'مؤسسة ثقافية ومكتبة حديثة ومتاحف متخصصة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مكتبة الإسكندرية');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'المتحف اليوناني الروماني', 'Graeco-Roman Museum', 'متحف متخصص في آثار العصرين اليوناني والروماني.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='المتحف اليوناني الروماني');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف الإسكندرية القومي', 'Alexandria National Museum', 'متحف يعرض تاريخ الإسكندرية ومصر عبر العصور.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف الإسكندرية القومي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسجد المرسي أبو العباس', 'Abu al-Abbas al-Mursi Mosque', 'مسجد بارز في منطقة بحري.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسجد المرسي أبو العباس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قصر المنتزه وحدائقه', 'Montaza Palace and Gardens', 'مجمع قصور وحدائق تاريخية على الساحل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قصر المنتزه وحدائقه');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسرح سيد درويش', 'Sayed Darwish Theatre', 'مبنى ثقافي تاريخي يعرف بدار الأوبرا بالإسكندرية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='alexandria'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسرح سيد درويش');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تل أتريب', 'Tell Atrib', 'بقايا مدينة أثرية قديمة قرب بنها.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='qalyubia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تل أتريب');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قناطر محمد علي', 'Delta Barrages', 'منشآت مائية تاريخية عند تفرع النيل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='qalyubia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قناطر محمد علي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف بنها', 'Banha Museum', 'متحف محلي؛ يلزم التحقق من حالة العرض ومواعيد الزيارة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='qalyubia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف بنها');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تل بسطة', 'Tell Basta', 'موقع مدينة بوباستيس القديمة ومركز عبادة باستت.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='sharqia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تل بسطة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'صان الحجر (تانيس)', 'San el-Hagar (Tanis)', 'موقع أثري يضم معابد ومقابر ملكية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='sharqia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='صان الحجر (تانيس)');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تل الضبعة (أواريس)', 'Tell el-Dab''a (Avaris)', 'موقع يرتبط بمدينة أواريس وعصر الهكسوس.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='sharqia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تل الضبعة (أواريس)');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسجد أبو خليل القباني بالزقازيق', 'Abu Khalil al-Qabbani Mosque', 'مرشح محلي يحتاج مراجعة التسمية والتوثيق.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='sharqia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسجد أبو خليل القباني بالزقازيق');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'دار ابن لقمان', 'Ibn Luqman House', 'منزل تاريخي مرتبط بأحداث الحملة الصليبية السابعة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='dakahlia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='دار ابن لقمان');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف المنصورة القومي', 'Mansoura National Museum', 'متحف في دار ابن لقمان؛ تحقق من حالة التشغيل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='dakahlia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف المنصورة القومي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'بحيرة المنزلة', 'Lake Manzala', 'بحيرة ساحلية وبيئة للأحياء والطيور.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='dakahlia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='بحيرة المنزلة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسجد الموافي بالمنصورة', 'Al-Muwafi Mosque', 'مسجد تاريخي محلي يحتاج توثيق تفاصيله.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='dakahlia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسجد الموافي بالمنصورة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مدينة رشيد التاريخية', 'Historic Rosetta', 'مدينة تضم منازل ومساجد ومنشآت عثمانية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='beheira'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مدينة رشيد التاريخية');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قلعة قايتباي برشيد', 'Qaitbay Citadel in Rosetta', 'منشأة دفاعية تاريخية عند مصب فرع رشيد.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='beheira'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قلعة قايتباي برشيد');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسجد زغلول برشيد', 'Zaghloul Mosque', 'مسجد تاريخي ضمن نسيج رشيد العمراني.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='beheira'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسجد زغلول برشيد');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية جزر نهر النيل (فرع رشيد)', 'Nile Islands (Rosetta Branch)', 'جزر نهرية وموائل طبيعية؛ يلزم تحديد المواقع المفتوحة للزيارة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='beheira'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية جزر نهر النيل (فرع رشيد)');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تل الفراعين (بوتو)', 'Tell el-Fara''in (Buto)', 'موقع مدينة بوتو القديمة ومركز ديني مهم.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='kafr-el-sheikh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تل الفراعين (بوتو)');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية بحيرة البرلس', 'Burullus Lake Protectorate', 'بحيرة ساحلية وممر مهم للطيور المهاجرة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='kafr-el-sheikh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية بحيرة البرلس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف كفر الشيخ', 'Kafr El-Sheikh Museum', 'متحف يعرض آثارًا من مواقع المحافظة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='kafr-el-sheikh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف كفر الشيخ');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسجد السيد البدوي', 'El-Sayed El-Badawi Mosque', 'مسجد وضريح بارز في مدينة طنطا.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='gharbia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسجد السيد البدوي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف آثار طنطا', 'Tanta Museum', 'متحف إقليمي للآثار؛ تحقق من التشغيل والمقتنيات المعروضة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='gharbia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف آثار طنطا');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'سبيل علي بك الكبير', 'Sabil of Ali Bey al-Kabir', 'منشأة مائية تاريخية بطنطا؛ يحتاج توثيقًا تفصيليًا.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='gharbia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='سبيل علي بك الكبير');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قصر أنور السادات بميت أبو الكوم', 'Anwar Sadat House (Mit Abu El-Kom)', 'موقع مرتبط بسيرة الرئيس الراحل؛ يلزم التحقق من الإتاحة للزيارة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='menoufia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قصر أنور السادات بميت أبو الكوم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مدينة دمياط القديمة', 'Historic Damietta', 'نسيج عمراني تاريخي وأسواق ومبانٍ تقليدية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='damietta'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مدينة دمياط القديمة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسجد عمرو بن العاص بدمياط', 'Amr ibn al-As Mosque, Damietta', 'مسجد تاريخي في مدينة دمياط.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='damietta'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسجد عمرو بن العاص بدمياط');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'رأس البر واللسان', 'Ras El-Bar and El-Lisan', 'ملتقى فرع النيل بالبحر المتوسط.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='damietta'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='رأس البر واللسان');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'بحيرة المنزلة (قطاع دمياط)', 'Lake Manzala (Damietta sector)', 'منطقة بحيرية وموائل طبيعية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='damietta'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='بحيرة المنزلة (قطاع دمياط)');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف بورسعيد القومي', 'Port Said National Museum', 'متحف يعرض تاريخ وآثار المنطقة؛ تحقق من حالة التشغيل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='port-said'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف بورسعيد القومي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف النصر للفن الحديث', 'El-Nasr Museum of Modern Art', 'متحف فني مرتبط بتاريخ المدينة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='port-said'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف النصر للفن الحديث');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'فنار بورسعيد القديم', 'Old Port Said Lighthouse', 'منشأة بحرية تاريخية من معالم المدينة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='port-said'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='فنار بورسعيد القديم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قاعدة تمثال ديليسبس', 'De Lesseps Statue Pedestal', 'موقع تذكاري مرتبط بتاريخ قناة السويس؛ تحقق من وضعه الحالي.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='port-said'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قاعدة تمثال ديليسبس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية أشتوم الجميل', 'Ashtum El-Gamil Protectorate', 'محمية ساحلية وبحيرية غرب بورسعيد.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='port-said'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية أشتوم الجميل');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف الإسماعيلية', 'Ismailia Museum', 'متحف آثار إقليمي يضم مجموعات من عصور متعددة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='ismailia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف الإسماعيلية');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مبنى هيئة قناة السويس القديم', 'Old Suez Canal Authority Building', 'مبنى تاريخي مرتبط بتاريخ حفر وإدارة القناة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='ismailia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مبنى هيئة قناة السويس القديم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'بحيرة التمساح', 'Lake Timsah', 'بحيرة ضمن المجرى الملاحي لقناة السويس.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='ismailia'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='بحيرة التمساح');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف السويس القومي', 'Suez National Museum', 'متحف يروي تاريخ السويس وقناة السويس.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='suez'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف السويس القومي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف/نصب النصر بالسويس', 'Suez Victory Memorial', 'معلم تذكاري مرتبط بتاريخ المدينة والحروب الحديثة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='suez'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف/نصب النصر بالسويس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'العين السخنة', 'Ain Sokhna', 'منطقة ساحلية ومنتجعات على خليج السويس.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='suez'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='العين السخنة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تل الفرما (بيلوزيوم)', 'Tell el-Farama (Pelusium)', 'موقع مدينة قديمة عند المدخل الشرقي لمصر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='north-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تل الفرما (بيلوزيوم)');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قلعة العريش', 'Arish Fortress', 'موقع حصين تاريخي؛ تحقق من البقايا والإتاحة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='north-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قلعة العريش');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'بحيرة البردويل', 'Lake Bardawil', 'بحيرة ساحلية ذات أهمية بيئية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='north-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='بحيرة البردويل');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسار العائلة المقدسة بشمال سيناء', 'Holy Family Route (North Sinai)', 'مسار تقليدي/تاريخي يحتاج توثيق نقاطه المحلية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='north-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسار العائلة المقدسة بشمال سيناء');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'دير سانت كاترين', 'Saint Catherine''s Monastery', 'مجمع ديني تاريخي عند سفح جبل موسى.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='south-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='دير سانت كاترين');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية سانت كاترين', 'Saint Catherine Protectorate', 'محمية جبلية ذات تنوع طبيعي وثقافي.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='south-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية سانت كاترين');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية رأس محمد', 'Ras Muhammad National Park', 'محمية بحرية وبرية جنوب سيناء.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='south-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية رأس محمد');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية نبق', 'Nabq Protected Area', 'منطقة محمية تضم بيئات ساحلية وصحراوية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='south-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية نبق');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية أبو جالوم', 'Abu Galum Protected Area', 'محمية ساحلية وجبلية قرب دهب.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='south-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية أبو جالوم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'جبل موسى', 'Mount Sinai', 'جبل ذو أهمية دينية وتاريخية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='south-sinai'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='جبل موسى');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية الجزر الشمالية بالبحر الأحمر', 'Northern Red Sea Islands', 'مجموعة جزر وموائل بحرية؛ يلزم تحديد مواقع الزيارة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='red-sea'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية الجزر الشمالية بالبحر الأحمر');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية وادي الجمال', 'Wadi El Gemal Protectorate', 'محمية صحراوية وبحرية جنوب مرسى علم.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='red-sea'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية وادي الجمال');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية جبل علبة', 'Gebel Elba Protectorate', 'محمية واسعة ذات نظم بيئية جبلية وصحراوية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='red-sea'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية جبل علبة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مناجم الذهب بوادي الحمامات', 'Wadi Hammamat Quarries', 'موقع محاجر ونقوش قديمة على طريق الصحراء الشرقية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='red-sea'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مناجم الذهب بوادي الحمامات');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'ميناء برنيس القديم', 'Ancient Port of Berenice', 'موقع ميناء قديم على ساحل البحر الأحمر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='historical'
WHERE g.slug='red-sea'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='ميناء برنيس القديم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'الجونة', 'El Gouna', 'منطقة سياحية ساحلية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='beach'
WHERE g.slug='red-sea'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='الجونة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد رمسيس الثاني بأم الرخم', 'Temple of Ramesses II at Umm el-Rakham', 'بقايا حصن/معبد من عصر رمسيس الثاني غرب مرسى مطروح.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='matrouh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد رمسيس الثاني بأم الرخم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد الوحي (آمون) بسيوة', 'Temple of the Oracle (Amun)', 'معبد آمون الشهير في واحة سيوة؛ يرتبط بزيارة الإسكندر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='matrouh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد الوحي (آمون) بسيوة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد أم عبيدة', 'Temple of Umm Ubayda', 'بقايا معبد قديم في واحة سيوة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='matrouh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد أم عبيدة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'بحيرات الملح بسيوة', 'Siwa Salt Lakes', 'مناظر طبيعية وبحيرات ملحية في الواحة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='matrouh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='بحيرات الملح بسيوة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية العميد', 'Omayed Biosphere Reserve', 'محمية ساحلية صحراوية غرب الإسكندرية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='matrouh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية العميد');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف مطروح', 'Matrouh Museum', 'متحف محلي داخل مكتبة مصر العامة وفق بيانات الوزارة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='matrouh'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف مطروح');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'هرم هوارة', 'Hawara Pyramid', 'هرم من عصر الدولة الوسطى جنوب الفيوم.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='faiyum'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='هرم هوارة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'هرم اللاهون', 'Lahun Pyramid', 'هرم سنوسرت الثاني قرب اللاهون.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='faiyum'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='هرم اللاهون');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مدينة كرانيس', 'Karanis (Kom Oshim)', 'مدينة يونانية رومانية تضم بقايا منازل ومعابد.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='faiyum'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مدينة كرانيس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف كوم أوشيم', 'Kom Oshim Museum', 'متحف يعرض آثار منطقة الفيوم.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='faiyum'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف كوم أوشيم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'وادي الريان', 'Wadi El Rayan Protectorate', 'محمية تضم بحيرات وشلالات وبيئات صحراوية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='faiyum'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='وادي الريان');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'وادي الحيتان', 'Wadi Al-Hitan', 'موقع حفريات حيتان قديمة مدرج على قائمة التراث العالمي.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='faiyum'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='وادي الحيتان');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'بحيرة قارون', 'Lake Qarun', 'بحيرة طبيعية ذات أهمية بيئية وتاريخية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='faiyum'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='بحيرة قارون');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'هرم ميدوم', 'Meidum Pyramid', 'هرم من أقدم أهرامات مصر قرب مدخل الفيوم.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='beni-suef'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='هرم ميدوم');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مسجد السيدة حورية', 'Sayyida Huriya Mosque', 'مسجد وضريح معروف بمدينة بني سويف.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='beni-suef'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مسجد السيدة حورية');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف بني سويف', 'Beni Suef Museum', 'متحف إقليمي يعرض آثار المحافظة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='beni-suef'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف بني سويف');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'كهف وادي سنور', 'Wadi Sannur Cave Protectorate', 'كهف يضم تكوينات من الألباستر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='beni-suef'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='كهف وادي سنور');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'إهناسيا المدينة', 'Ihnasya el-Medina (Heracleopolis Magna)', 'موقع عاصمة قديمة ومركز ديني.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='beni-suef'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='إهناسيا المدينة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تل العمارنة', 'Tell el-Amarna', 'بقايا عاصمة أخناتون في عصر الدولة الحديثة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='minya'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تل العمارنة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'بني حسن', 'Beni Hasan Tombs', 'مقابر صخرية من عصر الدولة الوسطى.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='minya'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='بني حسن');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تونا الجبل', 'Tuna el-Gebel', 'جبانة وموقع أثري يضم سراديب ومقابر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='minya'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تونا الجبل');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'الأشمونين', 'Hermopolis Magna (El-Ashmunein)', 'بقايا مدينة ومركز عبادة تحوت.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='minya'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='الأشمونين');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'البهنسا', 'Al-Bahnasa (Oxyrhynchus)', 'موقع أثري وجبانات ولقى من عصور متعددة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='minya'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='البهنسا');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'دير السيدة العذراء بجبل الطير', 'Monastery of the Virgin Mary at Gabal al-Tayr', 'موقع ديني على مسار العائلة المقدسة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='minya'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='دير السيدة العذراء بجبل الطير');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف ملوي', 'Mallawi Museum', 'متحف إقليمي؛ تحقق من وضعه الحالي.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='minya'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف ملوي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مير', 'Meir Necropolis', 'مقابر صخرية لحكام الأقاليم في الدولة القديمة والوسطى.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='asyut'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مير');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'الهمامية', 'El-Hammamiya Necropolis', 'مقابر أثرية من عصور مصر القديمة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='asyut'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='الهمامية');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'دير المحرق', 'Monastery of Al-Muharraq', 'دير قبطي تاريخي يرتبط بمسار العائلة المقدسة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='asyut'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='دير المحرق');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'دير درنكة', 'Deir Dronka', 'دير وموقع ديني بجبل أسيوط الغربي.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='asyut'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='دير درنكة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف أسيوط القومي', 'Assiut National Museum', 'متحف إقليمي؛ تحقق من حالة الافتتاح.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='asyut'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف أسيوط القومي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'أبيدوس', 'Abydos', 'موقع ديني وجنائزي يضم معبد سيتي الأول.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='sohag'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='أبيدوس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد رمسيس الثاني بأبيدوس', 'Temple of Ramesses II at Abydos', 'معبد ملكي في منطقة أبيدوس.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='sohag'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد رمسيس الثاني بأبيدوس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'الدير الأبيض', 'White Monastery', 'دير قبطي تاريخي مبني بالحجر الجيري.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='sohag'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='الدير الأبيض');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'الدير الأحمر', 'Red Monastery', 'دير قبطي يضم كنيسة ذات زخارف جدارية مهمة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='sohag'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='الدير الأحمر');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'أتريبس', 'Athribis (Sohag)', 'موقع أثري يضم معابد ومقابر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='sohag'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='أتريبس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف سوهاج القومي', 'Sohag National Museum', 'متحف إقليمي يعرض آثار المحافظة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='sohag'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف سوهاج القومي');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد دندرة', 'Dendera Temple Complex', 'مجمع معابد مكرس لح Hathor ويضم نقوشًا فلكية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='qena'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد دندرة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد قفط', 'Qift Temples', 'بقايا معابد وموقع مدينة قديمة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='qena'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد قفط');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد نقادة', 'Naqada Archaeological Area', 'منطقة آثار مرتبطة بمواقع ما قبل الأسرات.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='qena'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد نقادة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'دير الأنبا بضابا بنقادة', 'Monastery of Anba Beshaba', 'موقع ديني محلي يحتاج توثيق بيانات الزيارة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='religious'
WHERE g.slug='qena'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='دير الأنبا بضابا بنقادة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد الكرنك', 'Karnak Temple Complex', 'مجمع معابد ضخم على الضفة الشرقية للنيل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد الكرنك');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد الأقصر', 'Luxor Temple', 'معبد ملكي وديني في قلب مدينة الأقصر.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد الأقصر');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'وادي الملوك', 'Valley of the Kings', 'جبانة ملكية تضم مقابر ملوك الدولة الحديثة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='وادي الملوك');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'وادي الملكات', 'Valley of the Queens', 'جبانة تضم مقابر ملكات وأمراء.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='وادي الملكات');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد حتشبسوت بالدير البحري', 'Mortuary Temple of Hatshepsut', 'معبد جنائزي مدرج عند سفح الجبل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد حتشبسوت بالدير البحري');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'تمثالا ممنون', 'Colossi of Memnon', 'تمثالان ضخمان من بقايا معبد أمنحتب الثالث.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='تمثالا ممنون');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف الأقصر', 'Luxor Museum', 'متحف يعرض قطعًا أثرية من طيبة ومحيطها.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف الأقصر');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف التحنيط', 'Mummification Museum', 'متحف متخصص في طقوس التحنيط.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='luxor'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف التحنيط');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد فيلة', 'Philae Temple', 'مجمع معابد نُقل إلى جزيرة أجيلكيا بعد بناء السد العالي.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد فيلة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد أبو سمبل', 'Abu Simbel Temples', 'معبدان صخريان لرمسيس الثاني ونفرتاري.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد أبو سمبل');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'جزيرة إلفنتين', 'Elephantine Island', 'موقع مدينة قديمة وبقايا معابد ومقياس النيل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='جزيرة إلفنتين');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مقابر النبلاء بقبة الهواء', 'Qubbet el-Hawa Tombs', 'مقابر صخرية على الضفة الغربية للنيل.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مقابر النبلاء بقبة الهواء');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد كوم أمبو', 'Kom Ombo Temple', 'معبد مزدوج مكرس لسوبك وحورس.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد كوم أمبو');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد إدفو', 'Edfu Temple', 'معبد بطلمي مكرس للإله حورس؛ يقع إداريًا في أسوان.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد إدفو');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف النوبة', 'Nubia Museum', 'متحف يوثق تاريخ وثقافة النوبة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف النوبة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'متحف التمساح', 'Crocodile Museum', 'متحف بجوار معبد كوم أمبو.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='museum'
WHERE g.slug='aswan'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='متحف التمساح');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد هيبس', 'Hibis Temple', 'معبد من العصر الفارسي في واحة الخارجة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد هيبس');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'مقابر البجوات', 'Bagawat Necropolis', 'جبانة مسيحية مبكرة تضم مقابر وقبابًا مزخرفة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='مقابر البجوات');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'معبد الناضورة', 'El-Nadoura Temple', 'موقع أثري على مرتفع قرب مدينة الخارجة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='معبد الناضورة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قصر الزيان', 'Qasr el-Zayyan', 'معبد وموقع أثري في جنوب الواحة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قصر الزيان');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قصر الغويطة', 'Qasr el-Ghueita', 'موقع معبد محصن في واحة الخارجة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قصر الغويطة');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'قصر الدوش', 'Qasr Dush', 'موقع أثري يضم معبدًا وقلعة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='archaeological'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='قصر الدوش');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية الصحراء البيضاء', 'White Desert National Park', 'تكوينات صخرية بيضاء مميزة في الفرافرة.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية الصحراء البيضاء');
INSERT INTO attractions
(governorate_id, category_id, name_ar, name_en, short_description, is_published, verification_status, data_confidence)
SELECT g.governorate_id, c.category_id, 'محمية الصحراء السوداء', 'Black Desert', 'منطقة طبيعية ذات تلال بركانية داكنة؛ تحقق من وضع الحماية.', 0, 'needs_review', 'medium'
FROM governorates g JOIN attraction_categories c ON c.slug='nature'
WHERE g.slug='new-valley'
AND NOT EXISTS (SELECT 1 FROM attractions a WHERE a.governorate_id=g.governorate_id AND a.name_ar='محمية الصحراء السوداء');

-- Image search candidates: these are search-result links, NOT direct photo files or usage permission.
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Saqqara%20Necropolis&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='منطقة سقارة الأثرية'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Dahshur%20Necropolis&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='منطقة دهشور الأثرية'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Citadel%20of%20Saladin&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='قلعة صلاح الدين الأيوبي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Al-Muizz%20Street&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='شارع المعز'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Old%20Cairo%20Religious%20Complex&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='مجمع الأديان بمصر القديمة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Egyptian%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='المتحف المصري بالتحرير'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Museum%20of%20Islamic%20Art&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='متحف الفن الإسلامي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Baron%20Empain%20Palace&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='قصر البارون إمبان'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Manial%20Palace&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='cairo' AND a.name_ar='قصر المنيل'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Giza%20Pyramids%20and%20Sphinx&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='giza' AND a.name_ar='أهرامات الجيزة وأبو الهول'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Abusir%20Pyramids&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='giza' AND a.name_ar='أهرامات أبو صير'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Mit%20Rahina%20and%20Memphis%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='giza' AND a.name_ar='منطقة ميت رهينة ومتحف ميت رهينة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Step%20Pyramid%20of%20Djoser&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='giza' AND a.name_ar='هرم زوسر المدرج'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Grand%20Egyptian%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='giza' AND a.name_ar='المتحف المصري الكبير'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Catacombs%20of%20Kom%20el-Shoqafa&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='مقابر كوم الشقافة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Kom%20el-Dikka&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='كوم الدكة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Pompey%27s%20Pillar%20/%20Diocletian%27s%20Column&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='عمود السواري'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Citadel%20of%20Qaitbay&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='قلعة قايتباي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Bibliotheca%20Alexandrina&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='مكتبة الإسكندرية'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Graeco-Roman%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='المتحف اليوناني الروماني'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Alexandria%20National%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='متحف الإسكندرية القومي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Abu%20al-Abbas%20al-Mursi%20Mosque&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='مسجد المرسي أبو العباس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Montaza%20Palace%20and%20Gardens&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='قصر المنتزه وحدائقه'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Sayed%20Darwish%20Theatre&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='alexandria' AND a.name_ar='مسرح سيد درويش'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tell%20Atrib&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='qalyubia' AND a.name_ar='تل أتريب'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Delta%20Barrages&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='qalyubia' AND a.name_ar='قناطر محمد علي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Banha%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='qalyubia' AND a.name_ar='متحف بنها'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tell%20Basta&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sharqia' AND a.name_ar='تل بسطة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=San%20el-Hagar%20%28Tanis%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sharqia' AND a.name_ar='صان الحجر (تانيس)'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tell%20el-Dab%27a%20%28Avaris%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sharqia' AND a.name_ar='تل الضبعة (أواريس)'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Abu%20Khalil%20al-Qabbani%20Mosque&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sharqia' AND a.name_ar='مسجد أبو خليل القباني بالزقازيق'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ibn%20Luqman%20House&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='dakahlia' AND a.name_ar='دار ابن لقمان'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Mansoura%20National%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='dakahlia' AND a.name_ar='متحف المنصورة القومي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Lake%20Manzala&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='dakahlia' AND a.name_ar='بحيرة المنزلة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Al-Muwafi%20Mosque&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='dakahlia' AND a.name_ar='مسجد الموافي بالمنصورة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Historic%20Rosetta&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beheira' AND a.name_ar='مدينة رشيد التاريخية'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Qaitbay%20Citadel%20in%20Rosetta&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beheira' AND a.name_ar='قلعة قايتباي برشيد'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Zaghloul%20Mosque&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beheira' AND a.name_ar='مسجد زغلول برشيد'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Nile%20Islands%20%28Rosetta%20Branch%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beheira' AND a.name_ar='محمية جزر نهر النيل (فرع رشيد)'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tell%20el-Fara%27in%20%28Buto%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='kafr-el-sheikh' AND a.name_ar='تل الفراعين (بوتو)'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Burullus%20Lake%20Protectorate&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='kafr-el-sheikh' AND a.name_ar='محمية بحيرة البرلس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Kafr%20El-Sheikh%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='kafr-el-sheikh' AND a.name_ar='متحف كفر الشيخ'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=El-Sayed%20El-Badawi%20Mosque&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='gharbia' AND a.name_ar='مسجد السيد البدوي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tanta%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='gharbia' AND a.name_ar='متحف آثار طنطا'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Sabil%20of%20Ali%20Bey%20al-Kabir&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='gharbia' AND a.name_ar='سبيل علي بك الكبير'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Anwar%20Sadat%20House%20%28Mit%20Abu%20El-Kom%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='menoufia' AND a.name_ar='قصر أنور السادات بميت أبو الكوم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Historic%20Damietta&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='damietta' AND a.name_ar='مدينة دمياط القديمة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Amr%20ibn%20al-As%20Mosque%2C%20Damietta&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='damietta' AND a.name_ar='مسجد عمرو بن العاص بدمياط'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ras%20El-Bar%20and%20El-Lisan&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='damietta' AND a.name_ar='رأس البر واللسان'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Lake%20Manzala%20%28Damietta%20sector%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='damietta' AND a.name_ar='بحيرة المنزلة (قطاع دمياط)'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Port%20Said%20National%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='port-said' AND a.name_ar='متحف بورسعيد القومي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=El-Nasr%20Museum%20of%20Modern%20Art&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='port-said' AND a.name_ar='متحف النصر للفن الحديث'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Old%20Port%20Said%20Lighthouse&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='port-said' AND a.name_ar='فنار بورسعيد القديم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=De%20Lesseps%20Statue%20Pedestal&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='port-said' AND a.name_ar='قاعدة تمثال ديليسبس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ashtum%20El-Gamil%20Protectorate&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='port-said' AND a.name_ar='محمية أشتوم الجميل'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ismailia%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='ismailia' AND a.name_ar='متحف الإسماعيلية'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Old%20Suez%20Canal%20Authority%20Building&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='ismailia' AND a.name_ar='مبنى هيئة قناة السويس القديم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Lake%20Timsah&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='ismailia' AND a.name_ar='بحيرة التمساح'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Suez%20National%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='suez' AND a.name_ar='متحف السويس القومي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Suez%20Victory%20Memorial&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='suez' AND a.name_ar='متحف/نصب النصر بالسويس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ain%20Sokhna&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='suez' AND a.name_ar='العين السخنة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tell%20el-Farama%20%28Pelusium%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='north-sinai' AND a.name_ar='تل الفرما (بيلوزيوم)'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Arish%20Fortress&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='north-sinai' AND a.name_ar='قلعة العريش'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Lake%20Bardawil&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='north-sinai' AND a.name_ar='بحيرة البردويل'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Holy%20Family%20Route%20%28North%20Sinai%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='north-sinai' AND a.name_ar='مسار العائلة المقدسة بشمال سيناء'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Saint%20Catherine%27s%20Monastery&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='south-sinai' AND a.name_ar='دير سانت كاترين'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Saint%20Catherine%20Protectorate&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='south-sinai' AND a.name_ar='محمية سانت كاترين'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ras%20Muhammad%20National%20Park&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='south-sinai' AND a.name_ar='محمية رأس محمد'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Nabq%20Protected%20Area&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='south-sinai' AND a.name_ar='محمية نبق'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Abu%20Galum%20Protected%20Area&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='south-sinai' AND a.name_ar='محمية أبو جالوم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Mount%20Sinai&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='south-sinai' AND a.name_ar='جبل موسى'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Northern%20Red%20Sea%20Islands&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='red-sea' AND a.name_ar='محمية الجزر الشمالية بالبحر الأحمر'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Wadi%20El%20Gemal%20Protectorate&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='red-sea' AND a.name_ar='محمية وادي الجمال'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Gebel%20Elba%20Protectorate&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='red-sea' AND a.name_ar='محمية جبل علبة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Wadi%20Hammamat%20Quarries&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='red-sea' AND a.name_ar='مناجم الذهب بوادي الحمامات'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ancient%20Port%20of%20Berenice&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='red-sea' AND a.name_ar='ميناء برنيس القديم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=El%20Gouna&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='red-sea' AND a.name_ar='الجونة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Temple%20of%20Ramesses%20II%20at%20Umm%20el-Rakham&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='matrouh' AND a.name_ar='معبد رمسيس الثاني بأم الرخم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Temple%20of%20the%20Oracle%20%28Amun%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='matrouh' AND a.name_ar='معبد الوحي (آمون) بسيوة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Temple%20of%20Umm%20Ubayda&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='matrouh' AND a.name_ar='معبد أم عبيدة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Siwa%20Salt%20Lakes&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='matrouh' AND a.name_ar='بحيرات الملح بسيوة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Omayed%20Biosphere%20Reserve&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='matrouh' AND a.name_ar='محمية العميد'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Matrouh%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='matrouh' AND a.name_ar='متحف مطروح'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Hawara%20Pyramid&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='faiyum' AND a.name_ar='هرم هوارة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Lahun%20Pyramid&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='faiyum' AND a.name_ar='هرم اللاهون'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Karanis%20%28Kom%20Oshim%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='faiyum' AND a.name_ar='مدينة كرانيس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Kom%20Oshim%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='faiyum' AND a.name_ar='متحف كوم أوشيم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Wadi%20El%20Rayan%20Protectorate&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='faiyum' AND a.name_ar='وادي الريان'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Wadi%20Al-Hitan&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='faiyum' AND a.name_ar='وادي الحيتان'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Lake%20Qarun&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='faiyum' AND a.name_ar='بحيرة قارون'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Meidum%20Pyramid&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beni-suef' AND a.name_ar='هرم ميدوم'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Sayyida%20Huriya%20Mosque&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beni-suef' AND a.name_ar='مسجد السيدة حورية'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Beni%20Suef%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beni-suef' AND a.name_ar='متحف بني سويف'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Wadi%20Sannur%20Cave%20Protectorate&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beni-suef' AND a.name_ar='كهف وادي سنور'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Ihnasya%20el-Medina%20%28Heracleopolis%20Magna%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='beni-suef' AND a.name_ar='إهناسيا المدينة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tell%20el-Amarna&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='minya' AND a.name_ar='تل العمارنة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Beni%20Hasan%20Tombs&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='minya' AND a.name_ar='بني حسن'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Tuna%20el-Gebel&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='minya' AND a.name_ar='تونا الجبل'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Hermopolis%20Magna%20%28El-Ashmunein%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='minya' AND a.name_ar='الأشمونين'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Al-Bahnasa%20%28Oxyrhynchus%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='minya' AND a.name_ar='البهنسا'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Monastery%20of%20the%20Virgin%20Mary%20at%20Gabal%20al-Tayr&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='minya' AND a.name_ar='دير السيدة العذراء بجبل الطير'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Mallawi%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='minya' AND a.name_ar='متحف ملوي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Meir%20Necropolis&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='asyut' AND a.name_ar='مير'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=El-Hammamiya%20Necropolis&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='asyut' AND a.name_ar='الهمامية'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Monastery%20of%20Al-Muharraq&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='asyut' AND a.name_ar='دير المحرق'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Deir%20Dronka&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='asyut' AND a.name_ar='دير درنكة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Assiut%20National%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='asyut' AND a.name_ar='متحف أسيوط القومي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Abydos&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sohag' AND a.name_ar='أبيدوس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Temple%20of%20Ramesses%20II%20at%20Abydos&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sohag' AND a.name_ar='معبد رمسيس الثاني بأبيدوس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=White%20Monastery&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sohag' AND a.name_ar='الدير الأبيض'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Red%20Monastery&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sohag' AND a.name_ar='الدير الأحمر'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Athribis%20%28Sohag%29&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sohag' AND a.name_ar='أتريبس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Sohag%20National%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='sohag' AND a.name_ar='متحف سوهاج القومي'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Dendera%20Temple%20Complex&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='qena' AND a.name_ar='معبد دندرة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Qift%20Temples&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='qena' AND a.name_ar='معبد قفط'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Naqada%20Archaeological%20Area&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='qena' AND a.name_ar='معبد نقادة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Monastery%20of%20Anba%20Beshaba&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='qena' AND a.name_ar='دير الأنبا بضابا بنقادة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Karnak%20Temple%20Complex&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='معبد الكرنك'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Luxor%20Temple&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='معبد الأقصر'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Valley%20of%20the%20Kings&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='وادي الملوك'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Valley%20of%20the%20Queens&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='وادي الملكات'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Mortuary%20Temple%20of%20Hatshepsut&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='معبد حتشبسوت بالدير البحري'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Colossi%20of%20Memnon&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='تمثالا ممنون'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Luxor%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='متحف الأقصر'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Mummification%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='luxor' AND a.name_ar='متحف التحنيط'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Philae%20Temple&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='معبد فيلة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Abu%20Simbel%20Temples&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='معبد أبو سمبل'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Elephantine%20Island&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='جزيرة إلفنتين'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Qubbet%20el-Hawa%20Tombs&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='مقابر النبلاء بقبة الهواء'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Kom%20Ombo%20Temple&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='معبد كوم أمبو'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Edfu%20Temple&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='معبد إدفو'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Nubia%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='متحف النوبة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Crocodile%20Museum&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='aswan' AND a.name_ar='متحف التمساح'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Hibis%20Temple&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='معبد هيبس'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Bagawat%20Necropolis&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='مقابر البجوات'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=El-Nadoura%20Temple&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='معبد الناضورة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Qasr%20el-Zayyan&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='قصر الزيان'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Qasr%20el-Ghueita&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='قصر الغويطة'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Qasr%20Dush&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='قصر الدوش'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=White%20Desert%20National%20Park&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='محمية الصحراء البيضاء'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);
INSERT INTO attraction_image_candidates (attraction_id, search_url, platform, note)
SELECT a.attraction_id, 'https://commons.wikimedia.org/w/index.php?search=Black%20Desert&title=Special:MediaSearch&type=image', 'Wikimedia Commons',
       'Search results only. Select a matching image, check its license, then store the direct file URL and source.'
FROM attractions a JOIN governorates g ON g.governorate_id=a.governorate_id
WHERE g.slug='new-valley' AND a.name_ar='محمية الصحراء السوداء'
AND NOT EXISTS (SELECT 1 FROM attraction_image_candidates x WHERE x.attraction_id=a.attraction_id);

-- Quick review queries
SELECT g.name_ar AS governorate, COUNT(a.attraction_id) AS draft_attractions
FROM governorates g
LEFT JOIN attractions a ON a.governorate_id=g.governorate_id
GROUP BY g.governorate_id, g.name_ar
ORDER BY g.name_ar;

SELECT a.attraction_id, g.name_ar AS governorate, a.name_ar, a.name_en,
       a.verification_status, a.data_confidence
FROM attractions a
JOIN governorates g ON g.governorate_id=a.governorate_id
ORDER BY g.name_ar, a.name_ar;
