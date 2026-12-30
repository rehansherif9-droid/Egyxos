import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  ArabicCategory,
  ArabicPhrase,
  AttractionCategory,
  DataConfidence,
  EditRequest,
  EditRequestStatus,
  EditRequestType,
  FeedbackEntry,
  FeedbackType,
  Governorate,
  HeritageFact,
  HieroglyphRole,
  HieroglyphSign,
  ImageCandidate,
  InformationSource,
  Landmark,
  LandmarkMotif,
  SourceType,
  StructuredOpeningHour,
  StructuredTicketPrice,
  VerificationStatus,
  VisitorNote,
  VisitorStatus,
} from '../types/egyxos';

const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'egyxos.db');
const SCHEMA_SQL_PATH = path.resolve(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'egyxos_database_2b0425ba.sql'
);
const DRAFT_SQL_PATH = path.resolve(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'egyxos_populated_draft_71f56b4a.sql'
);

// Align MySQL governorate slugs from egyxos_populated_draft_71f56b4a.sql to existing DB IDs
const DRAFT_GOV_SLUG_MAP: Readonly<Record<string, string>> = {
  menoufia: 'monufia',
  matrouh: 'matruh',
  faiyum: 'fayoum',
};

// Map overlapping draft attractions onto existing landmark IDs to enrich without duplicating
const DRAFT_EXISTING_LANDMARK_ALIAS: Readonly<Record<string, string>> = {
  'giza|أهرامات الجيزة وأبو الهول': 'giza-pyramids',
  'giza|هرم زوسر المدرج': 'saqqara-step-pyramid',
  'alexandria|قلعة قايتباي': 'qaitbay-citadel',
  'alexandria|مقابر كوم الشقافة': 'kom-el-shoqafa',
  'alexandria|عمود السواري': 'pompeys-pillar',
  'luxor|معبد الكرنك': 'karnak-temple',
  'luxor|وادي الملوك': 'valley-of-the-kings',
  'luxor|معبد الأقصر': 'luxor-temple',
  'aswan|معبد أبو سمبل': 'abu-simbel',
  'aswan|معبد فيلة': 'philae-temple',
  'qena|معبد دندرة': 'dendera-temple',
  'sohag|أبيدوس': 'abydos-seti-i',
  'south-sinai|دير سانت كاترين': 'saint-catherine',
  'matruh|معبد الوحي (آمون) بسيوة': 'siwa-oracle-temple',
  'fayoum|وادي الحيتان': 'wadi-el-hitan',
  'minya|بني حسن': 'beni-hasan-tombs',
  'beni-suef|هرم ميدوم': 'meidum-pyramid',
  'sharqia|صان الحجر (تانيس)': 'tanis-san-el-hagar',
  'new-valley|معبد هيبس': 'hibis-temple',
};

function inferMotif(categorySlug: string, nameEn: string): LandmarkMotif {
  const lower = nameEn.toLowerCase();
  if (categorySlug === 'museum' || lower.includes('museum') || lower.includes('bibliotheca')) {
    return 'museum';
  }
  if (categorySlug === 'religious' || lower.includes('mosque') || lower.includes('monastery')) {
    return 'mosque';
  }
  if (categorySlug === 'beach') return 'coast';
  if (lower.includes('pyramid')) return 'pyramid';
  if (lower.includes('citadel') || lower.includes('fortress') || lower.includes('castle')) {
    return 'citadel';
  }
  if (lower.includes('obelisk') || lower.includes('pillar') || lower.includes('column') || lower.includes('lighthouse')) {
    return 'obelisk';
  }
  if (lower.includes('colossi') || lower.includes('statue') || lower.includes('pedestal')) {
    return 'statue';
  }
  if (lower.includes('tomb') || lower.includes('necropolis') || lower.includes('catacomb')) {
    return 'tomb';
  }
  if (lower.includes('oasis') || lower.includes('siwa') || lower.includes('desert') || lower.includes('salt lake')) {
    return 'oasis';
  }
  if (categorySlug === 'nature' || lower.includes('mount') || lower.includes('cave') || lower.includes('wadi') || lower.includes('lake')) {
    return 'mountain';
  }
  return 'temple';
}

function unescapeSqlString(raw: string): string {
  return raw.replace(/''/g, "'");
}

function slugifyId(govId: string, nameEn: string): string {
  const base = nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${govId}-${base || 'site'}`;
}

// Exact 8 bilingual attraction categories from public/assets/aistudio/egyxos_database_2__be54b543.sql
const SEED_CATEGORIES: ReadonlyArray<{
  slug: string;
  name_ar: string;
  name_en: string;
}> = [
  { slug: 'archaeological', name_ar: 'أثري', name_en: 'Archaeological' },
  { slug: 'museum', name_ar: 'متحف', name_en: 'Museum' },
  { slug: 'religious', name_ar: 'ديني', name_en: 'Religious' },
  { slug: 'historical', name_ar: 'تاريخي', name_en: 'Historical' },
  { slug: 'nature', name_ar: 'طبيعي / محمية', name_en: 'Nature / Reserve' },
  { slug: 'beach', name_ar: 'شاطئ / ساحلي', name_en: 'Beach / Coastal' },
  { slug: 'heritage', name_ar: 'تراثي / ثقافي', name_en: 'Heritage / Cultural' },
  { slug: 'recreational', name_ar: 'ترفيهي', name_en: 'Recreational' },
];

// Exact 3 official / institutional sources from public/assets/aistudio/egyxos_database_2__be54b543.sql
const SEED_SOURCES: ReadonlyArray<{
  source_name: string;
  source_url: string;
  source_type: SourceType;
  notes: string;
}> = [
  {
    source_name: 'Egyptian Archaeological Map - CULTNAT',
    source_url: 'https://archmap.cultnat.org/AllSites.aspx',
    source_type: 'heritage_project',
    notes:
      'Searchable archaeological site map; project documentation states coverage of 1,180 sites in 27 governorates.',
  },
  {
    source_name: 'Ministry of Tourism and Antiquities - Archaeological Sites',
    source_url: 'https://egymonuments.gov.eg/archaeological-sites',
    source_type: 'government',
    notes: 'Official archaeological sites portal.',
  },
  {
    source_name: 'CULTNAT - Egyptian Governorates Atlases',
    source_url: 'https://www.cultnat.org/ProjectDetails/90/',
    source_type: 'heritage_project',
    notes: 'Project page describing governorate archaeological atlases.',
  },
];

// Accurate Arabic names & category mappings for the 25 existing landmarks.
// visitor_status intentionally remains 'unknown' until verified against official sources.
const SEED_LANDMARK_META: Readonly<
  Record<
    string,
    {
      name_ar: string;
      category_slug: string;
      info_type: string;
      source_urls: string[];
    }
  >
> = {
  'cairo-tower': {
    name_ar: 'برج القاهرة',
    category_slug: 'heritage',
    info_type: 'general_reference',
    source_urls: ['https://www.cultnat.org/ProjectDetails/90/'],
  },
  'cairo-museum-hall': {
    name_ar: 'المتحف المصري للتراث',
    category_slug: 'museum',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://www.cultnat.org/ProjectDetails/90/',
    ],
  },
  'mohamed-ali-mosque': {
    name_ar: 'مسجد محمد علي بالقلعة',
    category_slug: 'religious',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'giza-pyramids': {
    name_ar: 'هضبة أهرامات الجيزة',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'saqqara-step-pyramid': {
    name_ar: 'هرم سقارة المدرج',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'dahshur-pyramids': {
    name_ar: 'أهرامات دهشور (المنحني والأحمر)',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'qaitbay-citadel': {
    name_ar: 'قلعة قايتباي',
    category_slug: 'historical',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'kom-el-shoqafa': {
    name_ar: 'مقابر كوم الشقافة',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'pompeys-pillar': {
    name_ar: 'عمود السواري والسيرابيوم',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'karnak-temple': {
    name_ar: 'مجمع معابد الكرنك',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'valley-of-the-kings': {
    name_ar: 'وادي الملوك',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'luxor-temple': {
    name_ar: 'معبد الأقصر',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'abu-simbel': {
    name_ar: 'معبدا أبو سمبل',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'philae-temple': {
    name_ar: 'مجمع معبد فيلة',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'unfinished-obelisk': {
    name_ar: 'المسلة الناقصة',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'dendera-temple': {
    name_ar: 'معبد حتحور بدندرة',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'abydos-seti-i': {
    name_ar: 'معبد سيتي الأول بأبيدوس',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'saint-catherine': {
    name_ar: 'دير سانت كاترين',
    category_slug: 'religious',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'siwa-oracle-temple': {
    name_ar: 'معبد الوحي بواحة سيوة',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'wadi-el-hitan': {
    name_ar: 'وادي الحيتان',
    category_slug: 'nature',
    info_type: 'heritage_atlas',
    source_urls: [
      'https://archmap.cultnat.org/AllSites.aspx',
      'https://www.cultnat.org/ProjectDetails/90/',
    ],
  },
  'beni-hasan-tombs': {
    name_ar: 'مقابر بني حسن الصخرية',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'meidum-pyramid': {
    name_ar: 'هرم ميدوم',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'tanis-san-el-hagar': {
    name_ar: 'آثار تانيس (صان الحجر)',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'hibis-temple': {
    name_ar: 'معبد هيبس بالخارجة',
    category_slug: 'archaeological',
    info_type: 'official_portal',
    source_urls: [
      'https://egymonuments.gov.eg/archaeological-sites',
      'https://archmap.cultnat.org/AllSites.aspx',
    ],
  },
  'mons-claudianus': {
    name_ar: 'محجر مونس كلوديانوس الروماني',
    category_slug: 'historical',
    info_type: 'heritage_atlas',
    source_urls: [
      'https://archmap.cultnat.org/AllSites.aspx',
      'https://www.cultnat.org/ProjectDetails/90/',
    ],
  },
};

let dbInstance: DatabaseSync | null = null;

function resolveDbPath(): string {
  const override = process.env.EGYXOS_DB_PATH?.trim();
  if (!override) return DEFAULT_DB_PATH;
  return path.resolve(process.cwd(), override);
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dbPath = resolveDbPath();
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  initializeDatabase(db);
  dbInstance = db;
  return db;
}

function initializeDatabase(db: DatabaseSync): void {
  const sqlContent = fs.readFileSync(SCHEMA_SQL_PATH, 'utf8');

  const hasGovernorates = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'governorates'"
    )
    .get();

  let needsSeed = !hasGovernorates;
  if (hasGovernorates) {
    const row = db
      .prepare('SELECT COUNT(*) AS count FROM governorates')
      .get() as { count: number } | undefined;
    needsSeed = !row || row.count === 0;
  }

  if (needsSeed) {
    db.exec('BEGIN');
    try {
      db.exec(sqlContent);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // App persistence tables + normalized relational tables from
  // public/assets/aistudio/egyxos_database_2__be54b543.sql (adapted for SQLite).
  db.exec(`
    CREATE TABLE IF NOT EXISTS feedback_entries (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      site_name TEXT NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 0,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_landmarks (
      landmark_id TEXT PRIMARY KEY REFERENCES landmarks(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attraction_categories (
      category_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS information_sources (
      source_id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL UNIQUE,
      source_type TEXT NOT NULL DEFAULT 'other'
        CHECK (source_type IN ('government','museum','heritage_project','academic','other')),
      accessed_at TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS landmark_details (
      landmark_id TEXT PRIMARY KEY REFERENCES landmarks(id) ON DELETE CASCADE,
      category_id INTEGER REFERENCES attraction_categories(category_id),
      name_ar TEXT,
      official_website TEXT,
      google_maps_url TEXT,
      latitude REAL,
      longitude REAL,
      visitor_status TEXT NOT NULL DEFAULT 'unknown'
        CHECK (visitor_status IN ('open','temporarily_closed','restricted','unknown')),
      verified_at TEXT,
      is_published INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attraction_sources (
      landmark_id TEXT NOT NULL REFERENCES landmarks(id) ON DELETE CASCADE,
      source_id INTEGER NOT NULL REFERENCES information_sources(source_id) ON DELETE CASCADE,
      information_type TEXT,
      PRIMARY KEY (landmark_id, source_id)
    );

    CREATE TABLE IF NOT EXISTS attraction_images (
      image_id INTEGER PRIMARY KEY AUTOINCREMENT,
      landmark_id TEXT NOT NULL REFERENCES landmarks(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      alt_text TEXT,
      caption TEXT,
      photographer_or_owner TEXT,
      license_name TEXT,
      source_url TEXT,
      is_cover INTEGER NOT NULL DEFAULT 0,
      verified INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS opening_hours (
      hours_id INTEGER PRIMARY KEY AUTOINCREMENT,
      landmark_id TEXT NOT NULL REFERENCES landmarks(id) ON DELETE CASCADE,
      day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
      opens_at TEXT,
      closes_at TEXT,
      is_closed INTEGER NOT NULL DEFAULT 0,
      seasonal_note TEXT,
      source_id INTEGER REFERENCES information_sources(source_id) ON DELETE SET NULL,
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS ticket_prices (
      price_id INTEGER PRIMARY KEY AUTOINCREMENT,
      landmark_id TEXT NOT NULL REFERENCES landmarks(id) ON DELETE CASCADE,
      visitor_type TEXT NOT NULL
        CHECK (visitor_type IN ('egyptian_adult','egyptian_student','foreign_adult','foreign_student','child','other')),
      amount REAL,
      currency TEXT NOT NULL DEFAULT 'EGP',
      valid_from TEXT,
      valid_until TEXT,
      price_note TEXT,
      source_id INTEGER REFERENCES information_sources(source_id) ON DELETE SET NULL,
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS visitor_notes (
      note_id INTEGER PRIMARY KEY AUTOINCREMENT,
      landmark_id TEXT NOT NULL REFERENCES landmarks(id) ON DELETE CASCADE,
      note_ar TEXT NOT NULL,
      note_en TEXT,
      note_type TEXT NOT NULL DEFAULT 'general'
        CHECK (note_type IN ('dress_code','accessibility','photography','safety','booking','general')),
      source_id INTEGER REFERENCES information_sources(source_id) ON DELETE SET NULL,
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS heritage_facts (
      fact_id INTEGER PRIMARY KEY AUTOINCREMENT,
      landmark_id TEXT NOT NULL REFERENCES landmarks(id) ON DELETE CASCADE,
      fact_ar TEXT NOT NULL,
      fact_en TEXT,
      source_id INTEGER REFERENCES information_sources(source_id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS attraction_image_candidates (
      candidate_id INTEGER PRIMARY KEY AUTOINCREMENT,
      landmark_id TEXT NOT NULL REFERENCES landmarks(id) ON DELETE CASCADE,
      search_url TEXT NOT NULL,
      platform TEXT NOT NULL DEFAULT 'Wikimedia Commons',
      note TEXT NOT NULL DEFAULT 'Search link only; not a verified direct image URL.'
    );

    CREATE INDEX IF NOT EXISTS idx_opening_hours_landmark_day
      ON opening_hours (landmark_id, day_of_week);
    CREATE INDEX IF NOT EXISTS idx_ticket_prices_landmark
      ON ticket_prices (landmark_id);
    CREATE INDEX IF NOT EXISTS idx_attraction_images_landmark
      ON attraction_images (landmark_id);
    CREATE INDEX IF NOT EXISTS idx_image_candidates_landmark
      ON attraction_image_candidates (landmark_id);
    CREATE INDEX IF NOT EXISTS idx_landmark_details_category
      ON landmark_details (category_id);

    CREATE TABLE IF NOT EXISTS content_translations (
      cache_key TEXT NOT NULL,
      target_lang TEXT NOT NULL,
      source_hash TEXT NOT NULL,
      translated_text TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (cache_key, target_lang)
    );

    CREATE TABLE IF NOT EXISTS owner_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS edit_requests (
      id TEXT PRIMARY KEY,
      request_type TEXT NOT NULL CHECK (request_type IN ('update', 'create')),
      landmark_id TEXT,
      landmark_name TEXT NOT NULL,
      governorate_id TEXT NOT NULL,
      submitted_by TEXT NOT NULL DEFAULT 'Visitor',
      submitter_email TEXT,
      change_note TEXT,
      proposed_json TEXT NOT NULL,
      previous_json TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
      reviewer_note TEXT,
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_edit_requests_status_created
      ON edit_requests (status, created_at DESC);
  `);

  ensureLandmarkDetailsColumns(db);
  seedExtendedSchema(db);
  seedDraftDataset(db);
  applyImageManifest(db);
  applyVerifiedVisitorData(db);
  applyCompleteLandmarkData(db);
}

interface VerifiedEntry {
  openingHours?: string;
  tickets?: {
    egyptians?: string;
    foreigners?: string;
    students?: string;
    studentEligibility?: string;
  };
  address?: string;
  officialWebsite?: string;
  visitorStatus?: VisitorStatus;
  guidelines?: {
    dressCode?: string;
    photography?: string;
    religiousEtiquette?: string;
    accessibility?: string;
    otherInstructions?: string;
  };
  lastUpdatedNote?: string;
}

function applyVerifiedVisitorData(db: DatabaseSync): void {
  const dataPath = path.resolve(
    process.cwd(),
    'data',
    'verified-visitor-data.json'
  );
  if (!fs.existsSync(dataPath)) return;
  try {
    const entries = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as Record<
      string,
      VerifiedEntry
    >;
    const now = new Date().toISOString();

    const checkExists = db.prepare('SELECT id FROM landmarks WHERE id = ?');
    const updateLandmark = db.prepare(`
      UPDATE landmarks
      SET opening_hours = COALESCE(?, opening_hours),
          address = COALESCE(?, address),
          is_verified = 1,
          last_updated_note = COALESCE(?, last_updated_note)
      WHERE id = ?
    `);
    const updateTickets = db.prepare(`
      UPDATE ticket_info
      SET egyptians = COALESCE(?, egyptians),
          foreigners = COALESCE(?, foreigners),
          students = COALESCE(?, students),
          student_eligibility = COALESCE(?, student_eligibility)
      WHERE landmark_id = ?
    `);
    const updateGuidelines = db.prepare(`
      UPDATE visitor_guidelines
      SET dress_code = COALESCE(?, dress_code),
          photography = COALESCE(?, photography),
          religious_etiquette = COALESCE(?, religious_etiquette),
          accessibility = COALESCE(?, accessibility),
          other_instructions = COALESCE(?, other_instructions)
      WHERE landmark_id = ?
    `);
    const updateMeta = db.prepare(`
      UPDATE landmark_details
      SET official_website = COALESCE(?, official_website),
          visitor_status = COALESCE(?, visitor_status),
          verification_status = 'verified',
          data_confidence = 'high',
          verified_at = COALESCE(verified_at, ?),
          updated_at = ?
      WHERE landmark_id = ?
    `);

    db.exec('BEGIN');
    try {
      for (const [id, v] of Object.entries(entries)) {
        if (!checkExists.get(id)) continue;
        updateLandmark.run(
          v.openingHours ?? null,
          v.address ?? null,
          v.lastUpdatedNote ?? null,
          id
        );
        if (v.tickets) {
          updateTickets.run(
            v.tickets.egyptians ?? null,
            v.tickets.foreigners ?? null,
            v.tickets.students ?? null,
            v.tickets.studentEligibility ?? null,
            id
          );
        }
        if (v.guidelines) {
          updateGuidelines.run(
            v.guidelines.dressCode ?? null,
            v.guidelines.photography ?? null,
            v.guidelines.religiousEtiquette ?? null,
            v.guidelines.accessibility ?? null,
            v.guidelines.otherInstructions ?? null,
            id
          );
        }
        updateMeta.run(
          v.officialWebsite ?? null,
          v.visitorStatus ?? 'open',
          now,
          now,
          id
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch {
    // Non-fatal: continue startup if verified dataset file cannot be parsed
  }
}

function applyImageManifest(db: DatabaseSync): void {
  const updateImg = db.prepare(
    "UPDATE landmarks SET image = ? WHERE id = ? AND (image IS NULL OR TRIM(image) = '')"
  );
  const manifestPath = path.resolve(process.cwd(), 'data', 'landmark-images.json');
  const landmarksDir = path.resolve(process.cwd(), 'public', 'assets', 'landmarks');

  db.exec('BEGIN');
  try {
    if (fs.existsSync(manifestPath)) {
      const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<
        string,
        { image?: string }
      >;
      for (const [id, entry] of Object.entries(raw)) {
        const imgPath = entry?.image;
        if (!imgPath || !imgPath.startsWith('/assets/')) continue;
        const diskPath = path.resolve(
          process.cwd(),
          'public',
          imgPath.replace(/^\//, '')
        );
        if (!fs.existsSync(diskPath)) continue;
        updateImg.run(imgPath, id);
      }
    }

    // Fallback auto-discovery so local photos in public/assets/landmarks/ are always linked
    if (fs.existsSync(landmarksDir)) {
      for (const file of fs.readdirSync(landmarksDir)) {
        if (!/\.(jpg|jpeg|png|webp)$/i.test(file)) continue;
        const id = file.replace(/\.(jpg|jpeg|png|webp)$/i, '');
        updateImg.run(`/assets/landmarks/${file}`, id);
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

interface CompletePatchEntry {
  era?: string;
  shortDescription?: string;
  shortDescriptionAr?: string;
  historicalBackground?: string;
  significance?: string;
  openingHours?: string;
  address?: string;
  officialWebsite?: string;
  visitorStatus?: string;
  isVerified?: boolean;
  lastUpdatedNote?: string;
  tickets?: {
    egyptians?: string;
    foreigners?: string;
    students?: string;
    studentEligibility?: string;
  };
  guidelines?: {
    dressCode?: string;
    photography?: string;
    religiousEtiquette?: string;
    accessibility?: string;
    otherInstructions?: string;
  };
}

function isPlaceholderValue(v: string | null | undefined): boolean {
  if (!v || !v.trim()) return true;
  const s = v.trim();
  return (
    /\[?\s*(placeholder|draft)\b/i.test(s) ||
    /^pending verification$/i.test(s) ||
    /^add a little bit of body text$/i.test(s) ||
    /not published online/i.test(s) ||
    /تحقق من|يلزم التحقق|يحتاج توثيق|مسودة/.test(s)
  );
}

function hasArabicWithoutEnglish(v: string | null | undefined): boolean {
  if (!v || !v.trim()) return false;
  return /[\u0600-\u06FF]/.test(v) && !/[A-Za-z]{4,}/.test(v);
}

function applyCompleteLandmarkData(db: DatabaseSync): void {
  const dataPath = path.resolve(
    process.cwd(),
    'data',
    'complete-landmark-data.json'
  );
  if (!fs.existsSync(dataPath)) return;
  try {
    const entries = JSON.parse(fs.readFileSync(dataPath, 'utf8')) as Record<
      string,
      CompletePatchEntry
    >;
    const now = new Date().toISOString();

    const getLandmark = db.prepare(
      'SELECT id, era, short_description, historical_background, significance, opening_hours, address, is_verified, last_updated_note FROM landmarks WHERE id = ?'
    );
    const getDetail = db.prepare(
      'SELECT short_description_ar FROM landmark_details WHERE landmark_id = ?'
    );
    const getTickets = db.prepare(
      'SELECT egyptians, foreigners, students, student_eligibility FROM ticket_info WHERE landmark_id = ?'
    );
    const getGuides = db.prepare(
      'SELECT dress_code, photography, religious_etiquette, accessibility, other_instructions FROM visitor_guidelines WHERE landmark_id = ?'
    );
    const updateLandmark = db.prepare(`
      UPDATE landmarks
      SET era = ?,
          short_description = ?,
          historical_background = ?,
          significance = ?,
          opening_hours = ?,
          address = ?,
          is_verified = ?,
          last_updated_note = ?
      WHERE id = ?
    `);
    const updateTickets = db.prepare(`
      UPDATE ticket_info
      SET egyptians = ?,
          foreigners = ?,
          students = ?,
          student_eligibility = ?
      WHERE landmark_id = ?
    `);
    const updateGuides = db.prepare(`
      UPDATE visitor_guidelines
      SET dress_code = ?,
          photography = ?,
          religious_etiquette = ?,
          accessibility = ?,
          other_instructions = ?
      WHERE landmark_id = ?
    `);
    const updateMeta = db.prepare(`
      UPDATE landmark_details
      SET short_description_ar = ?,
          official_website = COALESCE(official_website, ?),
          visitor_status = CASE WHEN visitor_status IS NULL OR visitor_status = 'unknown' THEN COALESCE(?, visitor_status) ELSE visitor_status END,
          verification_status = CASE WHEN ? = 1 THEN 'verified' ELSE verification_status END,
          data_confidence = CASE WHEN ? = 1 THEN 'high' ELSE data_confidence END,
          verified_at = CASE WHEN ? = 1 THEN COALESCE(verified_at, ?) ELSE verified_at END,
          updated_at = ?
      WHERE landmark_id = ?
    `);

    db.exec('BEGIN');
    try {
      for (const [id, p] of Object.entries(entries)) {
        const cur = getLandmark.get(id) as
          | {
              id: string;
              era: string | null;
              short_description: string | null;
              historical_background: string | null;
              significance: string | null;
              opening_hours: string | null;
              address: string | null;
              is_verified: number;
              last_updated_note: string | null;
            }
          | undefined;
        if (!cur) continue;

        const nextEra = isPlaceholderValue(cur.era) && p.era ? p.era : cur.era;
        const nextShort =
          (isPlaceholderValue(cur.short_description) || hasArabicWithoutEnglish(cur.short_description)) &&
          p.shortDescription
            ? p.shortDescription
            : cur.short_description;
        const nextHist =
          isPlaceholderValue(cur.historical_background) && p.historicalBackground
            ? p.historicalBackground
            : cur.historical_background;
        const nextSig =
          isPlaceholderValue(cur.significance) && p.significance
            ? p.significance
            : cur.significance;
        const nextHours =
          (isPlaceholderValue(cur.opening_hours) || /confirm current official opening hours|confirm seasonal protectorate schedule|confirm current operating hours/i.test(cur.opening_hours || '')) && p.openingHours
            ? p.openingHours
            : cur.opening_hours;
        const nextAddr =
          isPlaceholderValue(cur.address) && p.address ? p.address : cur.address;
        const markVerified = cur.is_verified === 1 || Boolean(p.isVerified) ? 1 : 0;
        const nextNote =
          p.isVerified ||
          isPlaceholderValue(cur.opening_hours) ||
          isPlaceholderValue(cur.last_updated_note) ||
          (p.lastUpdatedNote && /confirm live hours|historical info complete/i.test(cur.last_updated_note || ''))
            ? p.lastUpdatedNote ?? cur.last_updated_note
            : cur.last_updated_note;

        updateLandmark.run(
          nextEra,
          nextShort,
          nextHist,
          nextSig,
          nextHours,
          nextAddr,
          markVerified,
          nextNote,
          id
        );

        if (p.tickets) {
          const curTk = getTickets.get(id) as
            | {
                egyptians: string | null;
                foreigners: string | null;
                students: string | null;
                student_eligibility: string | null;
              }
            | undefined;
          if (curTk) {
            updateTickets.run(
              isPlaceholderValue(curTk.egyptians) && p.tickets.egyptians
                ? p.tickets.egyptians
                : curTk.egyptians,
              isPlaceholderValue(curTk.foreigners) && p.tickets.foreigners
                ? p.tickets.foreigners
                : curTk.foreigners,
              isPlaceholderValue(curTk.students) && p.tickets.students
                ? p.tickets.students
                : curTk.students,
              isPlaceholderValue(curTk.student_eligibility) && p.tickets.studentEligibility
                ? p.tickets.studentEligibility
                : curTk.student_eligibility,
              id
            );
          }
        }

        if (p.guidelines) {
          const curG = getGuides.get(id) as
            | {
                dress_code: string | null;
                photography: string | null;
                religious_etiquette: string | null;
                accessibility: string | null;
                other_instructions: string | null;
              }
            | undefined;
          if (curG) {
            updateGuides.run(
              isPlaceholderValue(curG.dress_code) && p.guidelines.dressCode
                ? p.guidelines.dressCode
                : curG.dress_code,
              isPlaceholderValue(curG.photography) && p.guidelines.photography
                ? p.guidelines.photography
                : curG.photography,
              isPlaceholderValue(curG.religious_etiquette) && p.guidelines.religiousEtiquette
                ? p.guidelines.religiousEtiquette
                : curG.religious_etiquette,
              isPlaceholderValue(curG.accessibility) && p.guidelines.accessibility
                ? p.guidelines.accessibility
                : curG.accessibility,
              isPlaceholderValue(curG.other_instructions) && p.guidelines.otherInstructions
                ? p.guidelines.otherInstructions
                : curG.other_instructions,
              id
            );
          }
        }

        const curDet = getDetail.get(id) as { short_description_ar: string | null } | undefined;
        const nextShortAr =
          curDet && isPlaceholderValue(curDet.short_description_ar) && p.shortDescriptionAr
            ? p.shortDescriptionAr
            : curDet?.short_description_ar ?? p.shortDescriptionAr ?? null;

        updateMeta.run(
          nextShortAr,
          p.officialWebsite ?? null,
          p.visitorStatus ?? null,
          p.isVerified ? 1 : 0,
          p.isVerified ? 1 : 0,
          p.isVerified ? 1 : 0,
          now,
          now,
          id
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    console.error('EGYXOS applyCompleteLandmarkData error:', err);
  }
}

function ensureLandmarkDetailsColumns(db: DatabaseSync): void {
  const cols = new Set(
    (
      db.prepare('PRAGMA table_info(landmark_details)').all() as unknown as {
        name: string;
      }[]
    ).map((c) => c.name)
  );
  if (!cols.has('verification_status')) {
    db.exec(
      "ALTER TABLE landmark_details ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'needs_review'"
    );
  }
  if (!cols.has('data_confidence')) {
    db.exec(
      "ALTER TABLE landmark_details ADD COLUMN data_confidence TEXT NOT NULL DEFAULT 'low'"
    );
  }
  if (!cols.has('short_description_ar')) {
    db.exec('ALTER TABLE landmark_details ADD COLUMN short_description_ar TEXT');
  }
}

function seedExtendedSchema(db: DatabaseSync): void {
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    const upsertCat = db.prepare(`
      INSERT INTO attraction_categories (slug, name_ar, name_en)
      VALUES (?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        name_ar = excluded.name_ar,
        name_en = excluded.name_en
    `);
    for (const c of SEED_CATEGORIES) {
      upsertCat.run(c.slug, c.name_ar, c.name_en);
    }

    const insertSource = db.prepare(`
      INSERT OR IGNORE INTO information_sources (source_name, source_url, source_type, notes)
      VALUES (?, ?, ?, ?)
    `);
    for (const s of SEED_SOURCES) {
      insertSource.run(s.source_name, s.source_url, s.source_type, s.notes);
    }

    const catMap = new Map<string, number>();
    for (const r of db
      .prepare('SELECT category_id, slug FROM attraction_categories')
      .all() as unknown as { category_id: number; slug: string }[]) {
      catMap.set(r.slug, r.category_id);
    }

    const sourceMap = new Map<string, number>();
    for (const r of db
      .prepare('SELECT source_id, source_url FROM information_sources')
      .all() as unknown as { source_id: number; source_url: string }[]) {
      sourceMap.set(r.source_url, r.source_id);
    }

    const existingLandmarks = db
      .prepare('SELECT id, maps_query FROM landmarks')
      .all() as unknown as { id: string; maps_query: string }[];

    const insertDetail = db.prepare(`
      INSERT OR IGNORE INTO landmark_details (
        landmark_id, category_id, name_ar, google_maps_url, visitor_status, is_published, updated_at
      ) VALUES (?, ?, ?, ?, 'unknown', 1, ?)
    `);

    const insertLink = db.prepare(`
      INSERT OR IGNORE INTO attraction_sources (landmark_id, source_id, information_type)
      VALUES (?, ?, ?)
    `);

    for (const lm of existingLandmarks) {
      const meta = SEED_LANDMARK_META[lm.id];
      const categoryId = meta ? (catMap.get(meta.category_slug) ?? null) : null;
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        lm.maps_query || lm.id
      )}`;
      insertDetail.run(lm.id, categoryId, meta?.name_ar ?? null, mapsUrl, now);

      const sourceUrls =
        meta?.source_urls ?? ['https://egymonuments.gov.eg/archaeological-sites'];
      for (const url of sourceUrls) {
        const sourceId = sourceMap.get(url);
        if (sourceId) {
          insertLink.run(
            lm.id,
            sourceId,
            meta?.info_type ?? 'official_reference'
          );
        }
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function seedDraftDataset(db: DatabaseSync): void {
  if (!fs.existsSync(DRAFT_SQL_PATH)) return;

  const sql = fs.readFileSync(DRAFT_SQL_PATH, 'utf8');
  const now = new Date().toISOString();

  const attrRegex =
    /SELECT g\.governorate_id, c\.category_id, '((?:[^']|'')*)', '((?:[^']|'')*)', '((?:[^']|'')*)', 0, '([^']+)', '([^']+)'\s+FROM governorates g JOIN attraction_categories c ON c\.slug='([^']+)'\s+WHERE g\.slug='([^']+)'/g;

  const imgRegex =
    /SELECT a\.attraction_id, '((?:[^']|'')*)', '((?:[^']|'')*)',\s+'((?:[^']|'')*)'\s+FROM attractions a JOIN governorates g ON g\.governorate_id=a\.governorate_id\s+WHERE g\.slug='([^']+)' AND a\.name_ar='((?:[^']|'')*)'/g;

  const catMap = new Map<string, number>();
  for (const r of db
    .prepare('SELECT category_id, slug FROM attraction_categories')
    .all() as unknown as { category_id: number; slug: string }[]) {
    catMap.set(r.slug, r.category_id);
  }

  const govIds = new Set(
    (
      db.prepare('SELECT id FROM governorates').all() as unknown as {
        id: string;
      }[]
    ).map((r) => r.id)
  );

  const portalSource = db
    .prepare('SELECT source_id FROM information_sources WHERE source_url = ?')
    .get('https://egymonuments.gov.eg/archaeological-sites') as
    | { source_id: number }
    | undefined;
  const cultnatSource = db
    .prepare('SELECT source_id FROM information_sources WHERE source_url = ?')
    .get('https://archmap.cultnat.org/AllSites.aspx') as
    | { source_id: number }
    | undefined;

  // Map (govId|nameAr) -> landmark_id for image candidate insertion
  const landmarkKeyToId = new Map<string, string>();
  for (const r of db
    .prepare(
      `SELECT l.id, l.governorate_id, d.name_ar
       FROM landmarks l
       LEFT JOIN landmark_details d ON d.landmark_id = l.id`
    )
    .all() as unknown as {
    id: string;
    governorate_id: string;
    name_ar: string | null;
  }[]) {
    if (r.name_ar) {
      landmarkKeyToId.set(`${r.governorate_id}|${r.name_ar}`, r.id);
    }
  }

  db.exec('BEGIN');
  try {
    const insertLandmark = db.prepare(`
      INSERT OR IGNORE INTO landmarks (
        id, governorate_id, name, short_description, historical_background,
        significance, era, image, motif, opening_hours, address,
        maps_query, is_verified, last_updated_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, 0, ?)
    `);

    const insertTicket = db.prepare(`
      INSERT OR IGNORE INTO ticket_info (
        landmark_id, egyptians, foreigners, students, student_eligibility
      ) VALUES (?, ?, ?, ?, ?)
    `);

    const insertGuide = db.prepare(`
      INSERT OR IGNORE INTO visitor_guidelines (
        landmark_id, dress_code, photography, religious_etiquette, accessibility, other_instructions
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    const upsertDraftMeta = db.prepare(`
      INSERT INTO landmark_details (
        landmark_id, category_id, name_ar, google_maps_url, visitor_status,
        is_published, verification_status, data_confidence, short_description_ar, updated_at
      ) VALUES (?, ?, ?, ?, 'unknown', 0, ?, ?, ?, ?)
      ON CONFLICT(landmark_id) DO UPDATE SET
        category_id = COALESCE(landmark_details.category_id, excluded.category_id),
        name_ar = COALESCE(landmark_details.name_ar, excluded.name_ar),
        verification_status = CASE
          WHEN landmark_details.verification_status = 'verified' THEN 'verified'
          ELSE excluded.verification_status
        END,
        data_confidence = CASE
          WHEN landmark_details.verification_status = 'verified' THEN landmark_details.data_confidence
          ELSE excluded.data_confidence
        END,
        short_description_ar = COALESCE(landmark_details.short_description_ar, excluded.short_description_ar),
        updated_at = excluded.updated_at
    `);

    const insertSourceLink = db.prepare(`
      INSERT OR IGNORE INTO attraction_sources (landmark_id, source_id, information_type)
      VALUES (?, ?, 'draft_reference')
    `);

    for (const m of sql.matchAll(attrRegex)) {
      const nameAr = unescapeSqlString(m[1]).trim();
      const nameEn = unescapeSqlString(m[2]).trim();
      const descAr = unescapeSqlString(m[3]).trim();
      const rawVer = m[4].trim();
      const rawConf = m[5].trim();
      const catSlug = m[6].trim();
      const govId = DRAFT_GOV_SLUG_MAP[m[7].trim()] ?? m[7].trim();

      if (!govIds.has(govId)) continue;

      const verStatus: VerificationStatus =
        rawVer === 'verified' || rawVer === 'disputed' ? rawVer : 'needs_review';
      const conf: DataConfidence =
        rawConf === 'high' || rawConf === 'medium' ? rawConf : 'low';
      const key = `${govId}|${nameAr}`;
      const aliasId = DRAFT_EXISTING_LANDMARK_ALIAS[key];
      const existingId = aliasId || landmarkKeyToId.get(key);
      const landmarkId = existingId || slugifyId(govId, nameEn);
      const categoryId = catMap.get(catSlug) ?? null;
      const mapsQuery = `${nameEn} ${govId} Egypt`;
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        mapsQuery
      )}`;

      if (!existingId) {
        const motif = inferMotif(catSlug, nameEn);
        insertLandmark.run(
          landmarkId,
          govId,
          nameEn,
          descAr,
          '[Draft — Pending verified historical background from official sources]',
          '[Draft — Pending verified historical & cultural significance]',
          'Pending Verification',
          motif,
          '[Placeholder — Verify official opening & closing hours]',
          '[Placeholder — Verify official street address / gate]',
          mapsQuery,
          'Draft record (needs review) imported from starter dataset; unverified prices and hours omitted.'
        );

        insertTicket.run(
          landmarkId,
          '[Placeholder — Verify official EGP ticket price]',
          '[Placeholder — Verify official foreign visitor ticket price]',
          '[Placeholder — Verify official student rate]',
          '[Placeholder — Confirm eligible student ID requirements]'
        );

        insertGuide.run(
          landmarkId,
          '[Placeholder — Confirm dress code guidelines]',
          '[Placeholder — Confirm camera, flash, and tripod rules]',
          '[Placeholder — Confirm religious-site etiquette if applicable]',
          '[Placeholder — Confirm wheelchair/accessibility details]',
          '[Placeholder — Confirm official permits or booking requirements]'
        );
      }

      upsertDraftMeta.run(
        landmarkId,
        categoryId,
        nameAr,
        mapsUrl,
        verStatus,
        conf,
        descAr,
        now
      );

      if (portalSource) {
        insertSourceLink.run(landmarkId, portalSource.source_id);
      }
      if (cultnatSource) {
        insertSourceLink.run(landmarkId, cultnatSource.source_id);
      }

      landmarkKeyToId.set(key, landmarkId);
    }

    const checkCandidate = db.prepare(
      'SELECT candidate_id FROM attraction_image_candidates WHERE landmark_id = ? AND search_url = ?'
    );
    const insertCandidate = db.prepare(`
      INSERT INTO attraction_image_candidates (landmark_id, search_url, platform, note)
      VALUES (?, ?, ?, ?)
    `);

    for (const m of sql.matchAll(imgRegex)) {
      const searchUrl = unescapeSqlString(m[1]).trim();
      const platform = unescapeSqlString(m[2]).trim() || 'Wikimedia Commons';
      const note =
        unescapeSqlString(m[3]).trim() ||
        'Search results only; check license before use.';
      const govId = DRAFT_GOV_SLUG_MAP[m[4].trim()] ?? m[4].trim();
      const nameAr = unescapeSqlString(m[5]).trim();
      const key = `${govId}|${nameAr}`;
      const landmarkId =
        DRAFT_EXISTING_LANDMARK_ALIAS[key] || landmarkKeyToId.get(key);

      if (!landmarkId || !searchUrl.startsWith('https://')) continue;
      if (!checkCandidate.get(landmarkId, searchUrl)) {
        insertCandidate.run(landmarkId, searchUrl, platform, note);
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

interface GovernorateRow {
  id: string;
  name: string;
  arabic_name: string;
  region_group: string;
  region_label: string;
  summary: string;
}

export function getGovernorates(): Governorate[] {
  const rows = getDb()
    .prepare(
      `SELECT id, name, arabic_name, region_group, region_label, summary
       FROM governorates
       ORDER BY rowid ASC`
    )
    .all() as unknown as GovernorateRow[];

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    arabicName: r.arabic_name,
    regionGroup: r.region_group === 'lower' ? 'lower' : 'canal-upper',
    regionLabel: r.region_label,
    summary: r.summary,
  }));
}

export function governorateExists(id: string): boolean {
  const row = getDb()
    .prepare('SELECT id FROM governorates WHERE id = ?')
    .get(id) as { id: string } | undefined;
  return Boolean(row);
}

export function getAttractionCategories(): AttractionCategory[] {
  const rows = getDb()
    .prepare(
      `SELECT slug, name_en, name_ar
       FROM attraction_categories
       ORDER BY category_id ASC`
    )
    .all() as unknown as { slug: string; name_en: string; name_ar: string }[];

  return rows.map((r) => ({
    slug: r.slug,
    nameEn: r.name_en,
    nameAr: r.name_ar,
  }));
}

export function categoryExists(slug: string): boolean {
  const row = getDb()
    .prepare('SELECT category_id FROM attraction_categories WHERE slug = ?')
    .get(slug) as { category_id: number } | undefined;
  return Boolean(row);
}

export function getInformationSources(): InformationSource[] {
  const rows = getDb()
    .prepare(
      `SELECT source_id, source_name, source_url, source_type, notes
       FROM information_sources
       ORDER BY source_id ASC`
    )
    .all() as unknown as {
    source_id: number;
    source_name: string;
    source_url: string;
    source_type: SourceType;
    notes: string | null;
  }[];

  return rows.map((r) => ({
    id: r.source_id,
    name: r.source_name,
    url: r.source_url,
    type: r.source_type,
    ...(r.notes ? { notes: r.notes } : {}),
  }));
}

interface LandmarkJoinedRow {
  id: string;
  governorate_id: string;
  name: string;
  name_ar: string | null;
  category_slug: string | null;
  category_name_en: string | null;
  category_name_ar: string | null;
  visitor_status: string | null;
  verification_status: string | null;
  data_confidence: string | null;
  is_published: number | null;
  short_description_ar: string | null;
  official_website: string | null;
  verified_at: string | null;
  short_description: string;
  historical_background: string;
  significance: string;
  era: string;
  image: string | null;
  motif: string;
  opening_hours: string;
  address: string;
  maps_query: string;
  is_verified: number;
  last_updated_note: string;
  egyptians: string | null;
  foreigners: string | null;
  students: string | null;
  student_eligibility: string | null;
  dress_code: string | null;
  photography: string | null;
  religious_etiquette: string | null;
  accessibility: string | null;
  other_instructions: string | null;
}

const LANDMARK_SELECT_SQL = `
  SELECT
    l.id, l.governorate_id, l.name,
    d.name_ar,
    c.slug AS category_slug,
    c.name_en AS category_name_en,
    c.name_ar AS category_name_ar,
    d.visitor_status,
    d.verification_status,
    d.data_confidence,
    d.is_published,
    d.short_description_ar,
    d.official_website,
    d.verified_at,
    l.short_description, l.historical_background,
    l.significance, l.era, l.image, l.motif, l.opening_hours, l.address,
    l.maps_query, l.is_verified, l.last_updated_note,
    t.egyptians, t.foreigners, t.students, t.student_eligibility,
    v.dress_code, v.photography, v.religious_etiquette, v.accessibility, v.other_instructions
  FROM landmarks l
  LEFT JOIN ticket_info t ON t.landmark_id = l.id
  LEFT JOIN visitor_guidelines v ON v.landmark_id = l.id
  LEFT JOIN landmark_details d ON d.landmark_id = l.id
  LEFT JOIN attraction_categories c ON c.category_id = d.category_id
`;

function loadRelatedMaps(db: DatabaseSync, landmarkId?: string) {
  const whereClause = landmarkId ? ' WHERE landmark_id = ?' : '';
  const whereJoin = landmarkId ? ' WHERE a.landmark_id = ?' : '';
  const args = landmarkId ? [landmarkId] : [];

  const sourcesByLandmark = new Map<string, InformationSource[]>();
  const sourceRows = db
    .prepare(
      `SELECT a.landmark_id, s.source_id, s.source_name, s.source_url, s.source_type, s.notes, a.information_type
       FROM attraction_sources a
       JOIN information_sources s ON s.source_id = a.source_id
       ${whereJoin}
       ORDER BY s.source_id ASC`
    )
    .all(...args) as unknown as {
    landmark_id: string;
    source_id: number;
    source_name: string;
    source_url: string;
    source_type: SourceType;
    notes: string | null;
    information_type: string | null;
  }[];
  for (const r of sourceRows) {
    const list = sourcesByLandmark.get(r.landmark_id) ?? [];
    list.push({
      id: r.source_id,
      name: r.source_name,
      url: r.source_url,
      type: r.source_type,
      ...(r.notes ? { notes: r.notes } : {}),
      ...(r.information_type ? { informationType: r.information_type } : {}),
    });
    sourcesByLandmark.set(r.landmark_id, list);
  }

  const factsByLandmark = new Map<string, HeritageFact[]>();
  const factRows = db
    .prepare(
      `SELECT fact_id, landmark_id, fact_ar, fact_en
       FROM heritage_facts
       ${whereClause}
       ORDER BY fact_id ASC`
    )
    .all(...args) as unknown as {
    fact_id: number;
    landmark_id: string;
    fact_ar: string;
    fact_en: string | null;
  }[];
  for (const r of factRows) {
    const list = factsByLandmark.get(r.landmark_id) ?? [];
    list.push({
      id: r.fact_id,
      factAr: r.fact_ar,
      ...(r.fact_en ? { factEn: r.fact_en } : {}),
    });
    factsByLandmark.set(r.landmark_id, list);
  }

  const notesByLandmark = new Map<string, VisitorNote[]>();
  const noteRows = db
    .prepare(
      `SELECT note_id, landmark_id, note_ar, note_en, note_type, verified_at
       FROM visitor_notes
       ${whereClause}
       ORDER BY note_id ASC`
    )
    .all(...args) as unknown as {
    note_id: number;
    landmark_id: string;
    note_ar: string;
    note_en: string | null;
    note_type: VisitorNote['noteType'];
    verified_at: string | null;
  }[];
  for (const r of noteRows) {
    const list = notesByLandmark.get(r.landmark_id) ?? [];
    list.push({
      id: r.note_id,
      noteAr: r.note_ar,
      ...(r.note_en ? { noteEn: r.note_en } : {}),
      noteType: r.note_type,
      ...(r.verified_at ? { verifiedAt: r.verified_at } : {}),
    });
    notesByLandmark.set(r.landmark_id, list);
  }

  const hoursByLandmark = new Map<string, StructuredOpeningHour[]>();
  const hourRows = db
    .prepare(
      `SELECT hours_id, landmark_id, day_of_week, opens_at, closes_at, is_closed, seasonal_note, verified_at
       FROM opening_hours
       ${whereClause}
       ORDER BY day_of_week ASC, hours_id ASC`
    )
    .all(...args) as unknown as {
    hours_id: number;
    landmark_id: string;
    day_of_week: number;
    opens_at: string | null;
    closes_at: string | null;
    is_closed: number;
    seasonal_note: string | null;
    verified_at: string | null;
  }[];
  for (const r of hourRows) {
    const list = hoursByLandmark.get(r.landmark_id) ?? [];
    list.push({
      id: r.hours_id,
      dayOfWeek: r.day_of_week,
      ...(r.opens_at ? { opensAt: r.opens_at } : {}),
      ...(r.closes_at ? { closesAt: r.closes_at } : {}),
      isClosed: r.is_closed === 1,
      ...(r.seasonal_note ? { seasonalNote: r.seasonal_note } : {}),
      ...(r.verified_at ? { verifiedAt: r.verified_at } : {}),
    });
    hoursByLandmark.set(r.landmark_id, list);
  }

  const pricesByLandmark = new Map<string, StructuredTicketPrice[]>();
  const priceRows = db
    .prepare(
      `SELECT price_id, landmark_id, visitor_type, amount, currency, valid_from, valid_until, price_note, verified_at
       FROM ticket_prices
       ${whereClause}
       ORDER BY price_id ASC`
    )
    .all(...args) as unknown as {
    price_id: number;
    landmark_id: string;
    visitor_type: StructuredTicketPrice['visitorType'];
    amount: number | null;
    currency: string;
    valid_from: string | null;
    valid_until: string | null;
    price_note: string | null;
    verified_at: string | null;
  }[];
  for (const r of priceRows) {
    const list = pricesByLandmark.get(r.landmark_id) ?? [];
    list.push({
      id: r.price_id,
      visitorType: r.visitor_type,
      ...(r.amount !== null ? { amount: r.amount } : {}),
      currency: r.currency,
      ...(r.valid_from ? { validFrom: r.valid_from } : {}),
      ...(r.valid_until ? { validUntil: r.valid_until } : {}),
      ...(r.price_note ? { priceNote: r.price_note } : {}),
      ...(r.verified_at ? { verifiedAt: r.verified_at } : {}),
    });
    pricesByLandmark.set(r.landmark_id, list);
  }

  const candidatesByLandmark = new Map<string, ImageCandidate[]>();
  const candRows = db
    .prepare(
      `SELECT candidate_id, landmark_id, search_url, platform, note
       FROM attraction_image_candidates
       ${whereClause}
       ORDER BY candidate_id ASC`
    )
    .all(...args) as unknown as {
    candidate_id: number;
    landmark_id: string;
    search_url: string;
    platform: string;
    note: string;
  }[];
  for (const r of candRows) {
    const list = candidatesByLandmark.get(r.landmark_id) ?? [];
    list.push({
      id: r.candidate_id,
      searchUrl: r.search_url,
      platform: r.platform,
      note: r.note,
    });
    candidatesByLandmark.set(r.landmark_id, list);
  }

  return {
    sourcesByLandmark,
    candidatesByLandmark,
    factsByLandmark,
    notesByLandmark,
    hoursByLandmark,
    pricesByLandmark,
  };
}

function mapLandmarkRow(
  r: LandmarkJoinedRow,
  related: ReturnType<typeof loadRelatedMaps>
): Landmark {
  const validStatus: VisitorStatus =
    r.visitor_status === 'open' ||
    r.visitor_status === 'temporarily_closed' ||
    r.visitor_status === 'restricted'
      ? r.visitor_status
      : 'unknown';

  const verStatus: VerificationStatus =
    r.verification_status === 'verified' || r.verification_status === 'disputed'
      ? r.verification_status
      : 'needs_review';

  const conf: DataConfidence =
    r.data_confidence === 'high' || r.data_confidence === 'medium'
      ? r.data_confidence
      : 'low';

  return {
    id: r.id,
    governorateId: r.governorate_id,
    name: r.name,
    ...(r.name_ar ? { nameAr: r.name_ar } : {}),
    ...(r.category_slug ? { categorySlug: r.category_slug } : {}),
    ...(r.category_name_en ? { categoryNameEn: r.category_name_en } : {}),
    ...(r.category_name_ar ? { categoryNameAr: r.category_name_ar } : {}),
    visitorStatus: validStatus,
    verificationStatus: verStatus,
    dataConfidence: conf,
    isPublished: r.is_published === 1,
    ...(r.official_website ? { officialWebsite: r.official_website } : {}),
    ...(r.verified_at ? { verifiedAt: r.verified_at } : {}),
    shortDescription: r.short_description,
    ...(r.short_description_ar
      ? { shortDescriptionAr: r.short_description_ar }
      : {}),
    historicalBackground: r.historical_background,
    significance: r.significance,
    era: r.era,
    ...(r.image ? { image: r.image } : {}),
    motif: r.motif as LandmarkMotif,
    openingHours: r.opening_hours,
    tickets: {
      egyptians: r.egyptians ?? '[Placeholder]',
      foreigners: r.foreigners ?? '[Placeholder]',
      students: r.students ?? '[Placeholder]',
      studentEligibility: r.student_eligibility ?? '[Placeholder]',
    },
    address: r.address,
    mapsQuery: r.maps_query,
    guidelines: {
      dressCode: r.dress_code ?? '[Placeholder]',
      photography: r.photography ?? '[Placeholder]',
      religiousEtiquette: r.religious_etiquette ?? '[Placeholder]',
      accessibility: r.accessibility ?? '[Placeholder]',
      otherInstructions: r.other_instructions ?? '[Placeholder]',
    },
    isVerified: r.is_verified === 1,
    lastUpdatedNote: r.last_updated_note,
    sources: related.sourcesByLandmark.get(r.id) ?? [],
    imageCandidates: related.candidatesByLandmark.get(r.id) ?? [],
    heritageFacts: related.factsByLandmark.get(r.id) ?? [],
    visitorNotes: related.notesByLandmark.get(r.id) ?? [],
    structuredHours: related.hoursByLandmark.get(r.id) ?? [],
    structuredPrices: related.pricesByLandmark.get(r.id) ?? [],
  };
}

export function getLandmarks(): Landmark[] {
  const db = getDb();
  const rows = db
    .prepare(`${LANDMARK_SELECT_SQL} ORDER BY l.rowid ASC`)
    .all() as unknown as LandmarkJoinedRow[];
  const related = loadRelatedMaps(db);
  return rows.map((r) => mapLandmarkRow(r, related));
}

export function getLandmarkById(id: string): Landmark | null {
  const db = getDb();
  const row = db
    .prepare(`${LANDMARK_SELECT_SQL} WHERE l.id = ?`)
    .get(id) as unknown as LandmarkJoinedRow | undefined;
  if (!row) return null;
  const related = loadRelatedMaps(db, id);
  return mapLandmarkRow(row, related);
}

export function upsertLandmark(landmark: Landmark): Landmark {
  const db = getDb();
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT OR REPLACE INTO landmarks (
        id, governorate_id, name, short_description, historical_background,
        significance, era, image, motif, opening_hours, address,
        maps_query, is_verified, last_updated_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      landmark.id,
      landmark.governorateId,
      landmark.name,
      landmark.shortDescription,
      landmark.historicalBackground,
      landmark.significance,
      landmark.era,
      landmark.image ?? null,
      landmark.motif,
      landmark.openingHours,
      landmark.address,
      landmark.mapsQuery,
      landmark.isVerified ? 1 : 0,
      landmark.lastUpdatedNote
    );

    db.prepare(
      `INSERT OR REPLACE INTO ticket_info (
        landmark_id, egyptians, foreigners, students, student_eligibility
      ) VALUES (?, ?, ?, ?, ?)`
    ).run(
      landmark.id,
      landmark.tickets.egyptians,
      landmark.tickets.foreigners,
      landmark.tickets.students,
      landmark.tickets.studentEligibility
    );

    db.prepare(
      `INSERT OR REPLACE INTO visitor_guidelines (
        landmark_id, dress_code, photography, religious_etiquette, accessibility, other_instructions
      ) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      landmark.id,
      landmark.guidelines.dressCode,
      landmark.guidelines.photography,
      landmark.guidelines.religiousEtiquette,
      landmark.guidelines.accessibility,
      landmark.guidelines.otherInstructions
    );

    let categoryId: number | null = null;
    if (landmark.categorySlug) {
      const cat = db
        .prepare('SELECT category_id FROM attraction_categories WHERE slug = ?')
        .get(landmark.categorySlug) as { category_id: number } | undefined;
      categoryId = cat?.category_id ?? null;
    }

    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      landmark.mapsQuery || `${landmark.name} Egypt`
    )}`;
    const visitorStatus: VisitorStatus =
      landmark.visitorStatus === 'open' ||
      landmark.visitorStatus === 'temporarily_closed' ||
      landmark.visitorStatus === 'restricted'
        ? landmark.visitorStatus
        : 'unknown';

    const verificationStatus: VerificationStatus = landmark.isVerified
      ? 'verified'
      : landmark.verificationStatus === 'disputed'
        ? 'disputed'
        : 'needs_review';
    const dataConfidence: DataConfidence =
      landmark.dataConfidence === 'high' || landmark.dataConfidence === 'medium'
        ? landmark.dataConfidence
        : landmark.isVerified
          ? 'high'
          : 'low';

    db.prepare(
      `INSERT INTO landmark_details (
        landmark_id, category_id, name_ar, official_website, google_maps_url,
        visitor_status, verified_at, is_published, verification_status,
        data_confidence, short_description_ar, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(landmark_id) DO UPDATE SET
        category_id = COALESCE(excluded.category_id, landmark_details.category_id),
        name_ar = COALESCE(excluded.name_ar, landmark_details.name_ar),
        official_website = excluded.official_website,
        google_maps_url = excluded.google_maps_url,
        visitor_status = excluded.visitor_status,
        verified_at = excluded.verified_at,
        is_published = excluded.is_published,
        verification_status = excluded.verification_status,
        data_confidence = excluded.data_confidence,
        short_description_ar = COALESCE(excluded.short_description_ar, landmark_details.short_description_ar),
        updated_at = excluded.updated_at`
    ).run(
      landmark.id,
      categoryId,
      landmark.nameAr ?? null,
      landmark.officialWebsite ?? null,
      mapsUrl,
      visitorStatus,
      landmark.verifiedAt ?? (landmark.isVerified ? now.slice(0, 10) : null),
      landmark.isPublished ? 1 : 0,
      verificationStatus,
      dataConfidence,
      landmark.shortDescriptionAr ?? null,
      now
    );

    // Ensure every new landmark links to the official Ministry portal reference by default
    const hasSources = db
      .prepare('SELECT COUNT(*) AS count FROM attraction_sources WHERE landmark_id = ?')
      .get(landmark.id) as { count: number } | undefined;
    if (!hasSources || hasSources.count === 0) {
      const portal = db
        .prepare(
          'SELECT source_id FROM information_sources WHERE source_url = ?'
        )
        .get('https://egymonuments.gov.eg/archaeological-sites') as
        | { source_id: number }
        | undefined;
      if (portal) {
        db.prepare(
          `INSERT OR IGNORE INTO attraction_sources (landmark_id, source_id, information_type)
           VALUES (?, ?, 'official_reference')`
        ).run(landmark.id, portal.source_id);
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getLandmarkById(landmark.id) ?? landmark;
}

interface ArabicPhraseRow {
  id: string;
  category: string;
  arabic: string;
  transliteration: string;
  pronunciation_guide: string;
  english: string;
  context_note: string;
}

export function getArabicPhrases(): ArabicPhrase[] {
  const rows = getDb()
    .prepare(
      `SELECT id, category, arabic, transliteration, pronunciation_guide, english, context_note
       FROM arabic_phrases
       ORDER BY rowid ASC`
    )
    .all() as unknown as ArabicPhraseRow[];

  return rows.map((r) => ({
    id: r.id,
    category: r.category as ArabicCategory,
    arabic: r.arabic,
    transliteration: r.transliteration,
    pronunciationGuide: r.pronunciation_guide,
    english: r.english,
    contextNote: r.context_note,
  }));
}

interface HieroglyphRow {
  id: string;
  name: string;
  gardiner_code: string;
  role: string;
  subtype: string;
  sound_or_class: string;
  meaning_and_use: string;
  fun_fact: string;
  svg_key: string;
}

export function getHieroglyphSigns(): HieroglyphSign[] {
  const rows = getDb()
    .prepare(
      `SELECT id, name, gardiner_code, role, subtype, sound_or_class, meaning_and_use, fun_fact, svg_key
       FROM hieroglyph_signs
       ORDER BY rowid ASC`
    )
    .all() as unknown as HieroglyphRow[];

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    gardinerCode: r.gardiner_code,
    role: r.role as HieroglyphRole,
    subtype: r.subtype,
    soundOrClass: r.sound_or_class,
    meaningAndUse: r.meaning_and_use,
    funFact: r.fun_fact,
    svgKey: r.svg_key as HieroglyphSign['svgKey'],
  }));
}

interface FeedbackRow {
  id: string;
  type: string;
  site_name: string;
  author_name: string;
  rating: number;
  message: string;
  created_at: string;
}

export function getFeedbackEntries(): FeedbackEntry[] {
  const rows = getDb()
    .prepare(
      `SELECT id, type, site_name, author_name, rating, message, created_at
       FROM feedback_entries
       ORDER BY rowid DESC`
    )
    .all() as unknown as FeedbackRow[];

  return rows.map((r) => ({
    id: r.id,
    type: r.type as FeedbackType,
    siteName: r.site_name,
    authorName: r.author_name,
    rating: r.rating,
    message: r.message,
    createdAt: r.created_at,
  }));
}

export function addFeedbackEntry(entry: FeedbackEntry): FeedbackEntry {
  getDb()
    .prepare(
      `INSERT INTO feedback_entries (id, type, site_name, author_name, rating, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      entry.id,
      entry.type,
      entry.siteName,
      entry.authorName,
      entry.rating,
      entry.message,
      entry.createdAt
    );
  return entry;
}

export function deleteFeedbackEntry(id: string): boolean {
  const result = getDb()
    .prepare('DELETE FROM feedback_entries WHERE id = ?')
    .run(id);
  return Number(result.changes) > 0;
}

export function getSavedLandmarkIds(): string[] {
  const rows = getDb()
    .prepare('SELECT landmark_id FROM saved_landmarks ORDER BY rowid ASC')
    .all() as unknown as { landmark_id: string }[];
  return rows.map((r) => r.landmark_id);
}

export function toggleSavedLandmark(landmarkId: string): string[] {
  const db = getDb();
  const existing = db
    .prepare('SELECT landmark_id FROM saved_landmarks WHERE landmark_id = ?')
    .get(landmarkId) as { landmark_id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM saved_landmarks WHERE landmark_id = ?').run(landmarkId);
  } else {
    db.prepare(
      'INSERT INTO saved_landmarks (landmark_id, created_at) VALUES (?, ?)'
    ).run(landmarkId, new Date().toISOString());
  }

  return getSavedLandmarkIds();
}

export function getDatabaseCounts() {
  const db = getDb();
  const count = (table: string) => {
    const row = db
      .prepare(`SELECT COUNT(*) AS count FROM ${table}`)
      .get() as { count: number } | undefined;
    return row?.count ?? 0;
  };
  const coveredRow = db
    .prepare('SELECT COUNT(DISTINCT governorate_id) AS count FROM landmarks')
    .get() as { count: number } | undefined;
  const draftRow = db
    .prepare(
      "SELECT COUNT(*) AS count FROM landmark_details WHERE verification_status = 'needs_review'"
    )
    .get() as { count: number } | undefined;

  return {
    governorates: count('governorates'),
    governoratesWithLandmarks: coveredRow?.count ?? 0,
    attractionCategories: count('attraction_categories'),
    informationSources: count('information_sources'),
    landmarks: count('landmarks'),
    landmarkDetails: count('landmark_details'),
    draftRecordsNeedsReview: draftRow?.count ?? 0,
    attractionSources: count('attraction_sources'),
    imageCandidates: count('attraction_image_candidates'),
    ticketInfo: count('ticket_info'),
    visitorGuidelines: count('visitor_guidelines'),
    heritageFacts: count('heritage_facts'),
    visitorNotes: count('visitor_notes'),
    openingHours: count('opening_hours'),
    ticketPrices: count('ticket_prices'),
    arabicPhrases: count('arabic_phrases'),
    hieroglyphSigns: count('hieroglyph_signs'),
    feedbackEntries: count('feedback_entries'),
    savedLandmarks: count('saved_landmarks'),
  };
}

export function getCachedTranslations(
  targetLang: string,
  entries: Array<{ key: string; sourceHash: string }>
): Map<string, string> {
  const result = new Map<string, string>();
  if (entries.length === 0) return result;
  const db = getDb();
  const stmt = db.prepare(
    'SELECT source_hash, translated_text FROM content_translations WHERE cache_key = ? AND target_lang = ?'
  );
  for (const e of entries) {
    const row = stmt.get(e.key, targetLang) as
      | { source_hash: string; translated_text: string }
      | undefined;
    if (row && row.source_hash === e.sourceHash && row.translated_text) {
      result.set(e.key, row.translated_text);
    }
  }
  return result;
}

export function saveCachedTranslations(
  targetLang: string,
  entries: Array<{ key: string; sourceHash: string; translatedText: string }>
): void {
  if (entries.length === 0) return;
  const db = getDb();
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO content_translations (cache_key, target_lang, source_hash, translated_text, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(cache_key, target_lang) DO UPDATE SET
      source_hash = excluded.source_hash,
      translated_text = excluded.translated_text,
      updated_at = excluded.updated_at
  `);
  db.exec('BEGIN');
  try {
    for (const e of entries) {
      stmt.run(e.key, targetLang, e.sourceHash, e.translatedText, now);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getOwnerPasswordHash(): string | null {
  const row = getDb()
    .prepare("SELECT value FROM owner_settings WHERE key = 'password_hash'")
    .get() as { value: string } | undefined;
  return row?.value || null;
}

export function claimOwnerPasswordHash(passwordHash: string): boolean {
  const db = getDb();
  const now = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db
      .prepare("SELECT value FROM owner_settings WHERE key = 'password_hash'")
      .get() as { value: string } | undefined;
    if (existing?.value) {
      db.exec('ROLLBACK');
      return false;
    }
    db.prepare(
      `INSERT INTO owner_settings (key, value, updated_at)
       VALUES ('password_hash', ?, ?)`
    ).run(passwordHash, now);
    db.prepare(
      `INSERT OR REPLACE INTO owner_settings (key, value, updated_at)
       VALUES ('owner_claimed_at', ?, ?)`
    ).run(now, now);
    db.exec('COMMIT');
    return true;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

interface EditRequestRow {
  id: string;
  request_type: string;
  landmark_id: string | null;
  landmark_name: string;
  governorate_id: string;
  submitted_by: string;
  submitter_email: string | null;
  change_note: string | null;
  proposed_json: string;
  previous_json: string | null;
  status: string;
  reviewer_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

function mapEditRequestRow(row: EditRequestRow): EditRequest | null {
  try {
    const proposed = JSON.parse(row.proposed_json) as Landmark;
    const previous = row.previous_json
      ? (JSON.parse(row.previous_json) as Landmark)
      : null;
    const requestType: EditRequestType =
      row.request_type === 'create' ? 'create' : 'update';
    const status: EditRequestStatus =
      row.status === 'verified' || row.status === 'rejected'
        ? row.status
        : 'pending';
    return {
      id: row.id,
      requestType,
      ...(row.landmark_id ? { landmarkId: row.landmark_id } : {}),
      landmarkName: row.landmark_name,
      governorateId: row.governorate_id,
      submittedBy: row.submitted_by,
      ...(row.submitter_email ? { submitterEmail: row.submitter_email } : {}),
      ...(row.change_note ? { changeNote: row.change_note } : {}),
      proposed,
      previous,
      status,
      ...(row.reviewer_note ? { reviewerNote: row.reviewer_note } : {}),
      createdAt: row.created_at,
      ...(row.reviewed_at ? { reviewedAt: row.reviewed_at } : {}),
    };
  } catch {
    return null;
  }
}

export function createEditRequest(input: {
  id: string;
  requestType: EditRequestType;
  landmarkId?: string;
  landmarkName: string;
  governorateId: string;
  submittedBy: string;
  submitterEmail?: string;
  changeNote?: string;
  proposed: Landmark;
  previous?: Landmark | null;
  createdAt: string;
}): EditRequest {
  getDb()
    .prepare(
      `INSERT INTO edit_requests (
        id, request_type, landmark_id, landmark_name, governorate_id,
        submitted_by, submitter_email, change_note, proposed_json,
        previous_json, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .run(
      input.id,
      input.requestType,
      input.landmarkId ?? input.proposed.id,
      input.landmarkName,
      input.governorateId,
      input.submittedBy,
      input.submitterEmail ?? null,
      input.changeNote ?? null,
      JSON.stringify(input.proposed),
      input.previous ? JSON.stringify(input.previous) : null,
      input.createdAt
    );

  return {
    id: input.id,
    requestType: input.requestType,
    landmarkId: input.landmarkId ?? input.proposed.id,
    landmarkName: input.landmarkName,
    governorateId: input.governorateId,
    submittedBy: input.submittedBy,
    ...(input.submitterEmail ? { submitterEmail: input.submitterEmail } : {}),
    ...(input.changeNote ? { changeNote: input.changeNote } : {}),
    proposed: input.proposed,
    previous: input.previous ?? null,
    status: 'pending',
    createdAt: input.createdAt,
  };
}

export function getEditRequests(status?: EditRequestStatus): EditRequest[] {
  const db = getDb();
  const rows = status
    ? (db
        .prepare(
          `SELECT id, request_type, landmark_id, landmark_name, governorate_id,
                  submitted_by, submitter_email, change_note, proposed_json,
                  previous_json, status, reviewer_note, created_at, reviewed_at
           FROM edit_requests
           WHERE status = ?
           ORDER BY created_at DESC`
        )
        .all(status) as unknown as EditRequestRow[])
    : (db
        .prepare(
          `SELECT id, request_type, landmark_id, landmark_name, governorate_id,
                  submitted_by, submitter_email, change_note, proposed_json,
                  previous_json, status, reviewer_note, created_at, reviewed_at
           FROM edit_requests
           ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'verified' THEN 1 ELSE 2 END,
                    created_at DESC`
        )
        .all() as unknown as EditRequestRow[]);

  return rows
    .map(mapEditRequestRow)
    .filter((r): r is EditRequest => r !== null);
}

export function getEditRequestById(id: string): EditRequest | null {
  const row = getDb()
    .prepare(
      `SELECT id, request_type, landmark_id, landmark_name, governorate_id,
              submitted_by, submitter_email, change_note, proposed_json,
              previous_json, status, reviewer_note, created_at, reviewed_at
       FROM edit_requests
       WHERE id = ?`
    )
    .get(id) as unknown as EditRequestRow | undefined;
  return row ? mapEditRequestRow(row) : null;
}

export function getPendingEditRequestCount(): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM edit_requests WHERE status = 'pending'")
    .get() as { count: number } | undefined;
  return row?.count ?? 0;
}

export function resolveEditRequestStatus(
  id: string,
  nextStatus: 'verified' | 'rejected',
  reviewerNote?: string
): EditRequest | null {
  const db = getDb();
  const reviewedAt = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE edit_requests
       SET status = ?, reviewer_note = ?, reviewed_at = ?
       WHERE id = ? AND status = 'pending'`
    )
    .run(nextStatus, reviewerNote ?? null, reviewedAt, id);
  if (Number(result.changes) === 0) return null;
  return getEditRequestById(id);
}

export function deleteEditRequest(id: string): boolean {
  const result = getDb()
    .prepare('DELETE FROM edit_requests WHERE id = ?')
    .run(id);
  return Number(result.changes) > 0;
}


