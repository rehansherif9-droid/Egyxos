import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  addFeedbackEntry,
  categoryExists,
  claimOwnerPasswordHash,
  createEditRequest,
  deleteEditRequest,
  deleteFeedbackEntry,
  getArabicPhrases,
  getAttractionCategories,
  getCachedTranslations,
  getDatabaseCounts,
  getDb,
  getEditRequestById,
  getEditRequests,
  getFeedbackEntries,
  getGovernorates,
  getHieroglyphSigns,
  getInformationSources,
  getLandmarkById,
  getLandmarks,
  getOwnerPasswordHash,
  getPendingEditRequestCount,
  getSavedLandmarkIds,
  governorateExists,
  resolveEditRequestStatus,
  saveCachedTranslations,
  toggleSavedLandmark,
  upsertLandmark,
} from './src/db/database.ts';
import type {
  DataConfidence,
  EditRequestStatus,
  EditRequestType,
  FeedbackType,
  Landmark,
  LandmarkMotif,
  VerificationStatus,
  VisitorStatus,
} from './src/types/egyxos';

const WRITING_SYSTEM_NOTES = [
  {
    title: 'Phonograms (Sound Signs)',
    body: 'Most hieroglyphs in a word act like consonants—representing one (uniliteral), two (biliteral), or three (triliteral) consonant sounds. Ancient Egyptian script did not normally write vowels.',
  },
  {
    title: 'Logograms (Meaning Signs)',
    body: 'A sign can stand for a whole word or object it depicts, often marked by a small vertical stroke underneath to tell the reader: "read this literally as the thing itself."',
  },
  {
    title: 'Determinatives (Silent Classifiers)',
    body: 'Placed at the end of words, these unspoken signs clarify meaning—distinguishing between words that share the same consonants (for example, "walking legs" for motion or a "papyrus roll" for abstract ideas).',
  },
];

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MODEL_NAME = 'gemini-helium';
const TRANSLATE_MODEL_NAME = 'gemini-3.5-flash-lite';
const IS_PROD = process.env.NODE_ENV === 'production';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const SESSION_TTL_MS = 30 * 60_000;
const MAX_SESSIONS = 100;

const ALLOWED_MOTIFS = new Set<LandmarkMotif>([
  'tower',
  'mosque',
  'museum',
  'pyramid',
  'temple',
  'obelisk',
  'citadel',
  'mountain',
  'oasis',
  'coast',
  'tomb',
  'statue',
]);

const ALLOWED_FEEDBACK_TYPES = new Set<FeedbackType>([
  'Review',
  'Suggestion',
  'Complaint',
  'Correction',
]);

const ALLOWED_VISITOR_STATUS = new Set<VisitorStatus>([
  'open',
  'temporarily_closed',
  'restricted',
  'unknown',
]);

const ALLOWED_VERIFICATION_STATUS = new Set<VerificationStatus>([
  'verified',
  'needs_review',
  'disputed',
]);

const ALLOWED_DATA_CONFIDENCE = new Set<DataConfidence>([
  'high',
  'medium',
  'low',
]);

function isPlaceholderText(value?: string): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    /^\[?\s*placeholder\b/i.test(trimmed) ||
    /^pending verification$/i.test(trimmed) ||
    /^add a little bit of body text$/i.test(trimmed)
  );
}

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface SessionRecord {
  steps: unknown[];
  updatedAt: number;
}

const sessions = new Map<string, SessionRecord>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const loginRateBuckets = new Map<string, { count: number; resetAt: number }>();
const editReqRateBuckets = new Map<string, { count: number; resetAt: number }>();

const OWNER_TOKEN_TTL_MS = 4 * 60 * 60_000;
const MAX_OWNER_TOKENS = 20;
const ownerTokens = new Map<string, { expiresAt: number; createdAt: number }>();

function checkBucket(
  store: Map<string, { count: number; resetAt: number }>,
  key: string,
  windowMs: number,
  maxRequests: number
): boolean {
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || now > bucket.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function hashOwnerPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyOwnerPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const expected = Buffer.from(hexHash, 'hex');
    const actual = crypto.scryptSync(password, salt, 64);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function verifyEnvPasscode(password: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvOwnerPasscode(): string {
  return (process.env.OWNER_PASSCODE || '').trim();
}

function isOwnerAuthConfigured(): boolean {
  return Boolean(getEnvOwnerPasscode() || getOwnerPasswordHash());
}

function pruneOwnerTokens(): void {
  const now = Date.now();
  for (const [token, rec] of ownerTokens) {
    if (now > rec.expiresAt) {
      ownerTokens.delete(token);
    }
  }
  while (ownerTokens.size > MAX_OWNER_TOKENS) {
    const oldest = ownerTokens.keys().next().value;
    if (!oldest) break;
    ownerTokens.delete(oldest);
  }
}

function issueOwnerToken(): string {
  pruneOwnerTokens();
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  ownerTokens.set(token, { createdAt: now, expiresAt: now + OWNER_TOKEN_TTL_MS });
  return token;
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+([A-Za-z0-9\-_]+)$/);
  return match ? match[1] : null;
}

function isAuthenticatedOwner(req: express.Request): boolean {
  pruneOwnerTokens();
  const token = extractBearerToken(req);
  if (!token) return false;
  const rec = ownerTokens.get(token);
  return Boolean(rec && Date.now() <= rec.expiresAt);
}

function requireOwner(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  if (!isAuthenticatedOwner(req)) {
    res.status(401).json({ error: 'Owner sign-in required.' });
    return;
  }
  next();
}

function safeEmail(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, 120);
  if (!trimmed) return undefined;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : undefined;
}

function safeText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function safeImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/assets/')) return trimmed.slice(0, 300);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed.slice(0, 500);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function safeExternalUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed.slice(0, 500);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function buildKnowledgeBase(): string {
  const governorates = getGovernorates();
  const categories = getAttractionCategories();
  const sources = getInformationSources();
  const landmarks = getLandmarks();
  const arabicPhrases = getArabicPhrases();
  const hieroglyphSigns = getHieroglyphSigns();

  const govSummary = governorates
    .map(
      (g) => `- ${g.name} (${g.arabicName}) — ${g.regionLabel}: ${g.summary}`
    )
    .join('\n');

  const categorySummary = categories
    .map((c) => `- ${c.nameEn} (${c.nameAr}) [slug: ${c.slug}]`)
    .join('\n');

  const sourceSummary = sources
    .map(
      (s) =>
        `- ${s.name} [${s.type}]: ${s.url}${s.notes ? ` — ${s.notes}` : ''}`
    )
    .join('\n');

  const landmarkSummary = landmarks
    .map((lm) => {
      const gov = governorates.find((g) => g.id === lm.governorateId);
      const reviewTag = lm.verificationStatus
        ? lm.verificationStatus.toUpperCase()
        : lm.isVerified
          ? 'VERIFIED'
          : 'NEEDS_REVIEW';
      const confTag = lm.dataConfidence ? ` | confidence: ${lm.dataConfidence}` : '';
      const arName = lm.nameAr ? ` / ${lm.nameAr}` : '';
      const catLabel = lm.categoryNameEn
        ? ` | ${lm.categoryNameEn}${lm.categoryNameAr ? ` (${lm.categoryNameAr})` : ''}`
        : '';
      const statusLabel =
        lm.visitorStatus && lm.visitorStatus !== 'unknown'
          ? ` | status: ${lm.visitorStatus}`
          : '';
      const lines = [
        `• ${lm.name}${arName} (${gov?.name ?? lm.governorateId}, ${lm.era}${catLabel}${statusLabel}) [${reviewTag}${confTag}]`,
      ];

      if (lm.shortDescription && !isPlaceholderText(lm.shortDescription)) {
        lines.push(`  Summary: ${lm.shortDescription}`);
      }
      if (
        lm.shortDescriptionAr &&
        !isPlaceholderText(lm.shortDescriptionAr) &&
        lm.shortDescriptionAr.trim() !== lm.shortDescription.trim()
      ) {
        lines.push(`  Summary (AR): ${lm.shortDescriptionAr}`);
      }
      if (
        lm.historicalBackground &&
        !isPlaceholderText(lm.historicalBackground) &&
        lm.historicalBackground.trim() !== lm.shortDescription.trim()
      ) {
        lines.push(`  History: ${lm.historicalBackground}`);
      }
      if (
        lm.significance &&
        !isPlaceholderText(lm.significance) &&
        lm.significance.trim() !== lm.shortDescription.trim()
      ) {
        lines.push(`  Significance: ${lm.significance}`);
      }

      const practicalParts: string[] = [];
      if (!isPlaceholderText(lm.openingHours)) {
        practicalParts.push(`Hours: ${lm.openingHours}`);
      }
      if (
        !isPlaceholderText(lm.tickets.egyptians) ||
        !isPlaceholderText(lm.tickets.foreigners) ||
        !isPlaceholderText(lm.tickets.students)
      ) {
        practicalParts.push(
          `Tickets — EG: ${lm.tickets.egyptians} | Foreign: ${lm.tickets.foreigners} | Student: ${lm.tickets.students} (${lm.tickets.studentEligibility})`
        );
      }
      if (!isPlaceholderText(lm.address)) {
        practicalParts.push(`Address: ${lm.address}`);
      }
      const guideParts: string[] = [];
      if (!isPlaceholderText(lm.guidelines.dressCode)) {
        guideParts.push(`Dress: ${lm.guidelines.dressCode}`);
      }
      if (!isPlaceholderText(lm.guidelines.photography)) {
        guideParts.push(`Photo: ${lm.guidelines.photography}`);
      }
      if (!isPlaceholderText(lm.guidelines.religiousEtiquette)) {
        guideParts.push(`Etiquette: ${lm.guidelines.religiousEtiquette}`);
      }
      if (!isPlaceholderText(lm.guidelines.accessibility)) {
        guideParts.push(`Accessibility: ${lm.guidelines.accessibility}`);
      }
      if (!isPlaceholderText(lm.guidelines.otherInstructions)) {
        guideParts.push(`Notes: ${lm.guidelines.otherInstructions}`);
      }
      if (guideParts.length > 0) {
        practicalParts.push(`Guidelines — ${guideParts.join(' | ')}`);
      }

      if (practicalParts.length > 0) {
        lines.push(`  ${practicalParts.join(' ; ')}`);
      } else {
        lines.push(
          `  Practical visitor details: Confirm live hours and gate fees on arrival or via official tourism channels.`
        );
      }

      if (lm.officialWebsite) {
        lines.push(`  Official Website: ${lm.officialWebsite}`);
      }
      if (lm.sources && lm.sources.length > 0) {
        lines.push(
          `  Official Sources: ${lm.sources.map((s) => `${s.name} (${s.url})`).join('; ')}`
        );
      }
      if (lm.heritageFacts && lm.heritageFacts.length > 0) {
        lines.push(
          `  Heritage Facts: ${lm.heritageFacts.map((f) => [f.factEn, f.factAr].filter(Boolean).join(' / ')).join(' | ')}`
        );
      }
      if (lm.visitorNotes && lm.visitorNotes.length > 0) {
        lines.push(
          `  Visitor Notes: ${lm.visitorNotes.map((n) => `[${n.noteType}] ${[n.noteEn, n.noteAr].filter(Boolean).join(' / ')}`).join(' | ')}`
        );
      }
      if (lm.structuredHours && lm.structuredHours.length > 0) {
        lines.push(
          `  Verified Weekly Schedule: ${lm.structuredHours.map((h) => `Day ${h.dayOfWeek}: ${h.isClosed ? 'Closed' : `${h.opensAt ?? '?'}-${h.closesAt ?? '?'}`}`).join(', ')}`
        );
      }
      if (lm.structuredPrices && lm.structuredPrices.length > 0) {
        lines.push(
          `  Verified Ticket Prices: ${lm.structuredPrices.map((p) => `${p.visitorType}: ${p.amount ?? '?'} ${p.currency}${p.priceNote ? ` (${p.priceNote})` : ''}`).join(', ')}`
        );
      }
      return lines.join('\n');
    })
    .join('\n');

  const arabicSummary = arabicPhrases
    .map(
      (p) =>
        `- [${p.category}] ${p.english}: "${p.arabic}" (${p.transliteration} / pronunciation: ${p.pronunciationGuide}) — ${p.contextNote}`
    )
    .join('\n');

  const hieroPrinciples = WRITING_SYSTEM_NOTES.map(
    (n) => `- ${n.title}: ${n.body}`
  ).join('\n');

  const hieroSigns = hieroglyphSigns
    .map(
      (s) =>
        `- ${s.name} [${s.gardinerCode}, ${s.role} / ${s.subtype}]: ${s.soundOrClass}. ${s.meaningAndUse} Fun fact: ${s.funFact}`
    )
    .join('\n');

  return `You are the official EGYXOS AI Tourism Assistant ("EGYXOS Guide") inside the EGYXOS – Discover Ancient Egypt website.

Your specialization:
- Egyptian tourism across all 27 Egyptian governorates
- Archaeological sites, monuments, categories, historical context, and cultural significance
- Practical visitor guidance and site etiquette
- Egyptian Arabic phrases (with Arabic script, transliteration, pronunciation, and English meaning)
- Ancient Egyptian hieroglyphic writing principles (phonograms, logograms, and silent determinatives)

Language behavior:
- Reply in Arabic when the user writes in Arabic (using clear, welcoming Arabic and natural Egyptian Arabic phrases when helpful).
- Reply in English when the user writes in English.
- If the user mixes languages or asks for translation/phrases, clearly show Arabic script, transliteration, pronunciation guide, and English meaning.

Strict truthfulness rules (critical):
1. NEVER invent, guess, or estimate ticket prices, opening hours, closing times, entrance fees, student discounts, or official visitor regulations/permits.
2. For sites marked "[NEEDS_REVIEW]" or without confirmed published prices, clearly note that live hours or gate fees should be confirmed on arrival or via official Ministry of Tourism & Antiquities channels rather than guessing numbers.
3. Ground answers in the live EGYXOS SQLite database below first (${landmarks.length} landmarks covering all ${governorates.length} governorates). You may share well-established general historical and cultural context about Egypt, clearly separating general historical facts from unverified practical visiting details.
4. Explain hieroglyphs accurately: never claim every hieroglyph represents one independent word; explain phonograms, logograms, and silent determinatives when relevant.
5. Keep replies concise, well-structured, warm, and easy to scan (short paragraphs or brief bullet points). Do not use markdown tables. Stay strictly focused on Egyptian tourism, heritage, culture, language, and visitor guidance. Never claim EGYXOS has verified direct photos from Wikimedia Commons search links (those are search queries for reviewers only).

=== EGYXOS DATABASE: OFFICIAL REFERENCE SOURCES ===
${sourceSummary}

=== EGYXOS DATABASE: ATTRACTION CATEGORIES ===
${categorySummary}

=== EGYXOS DATABASE: 27 GOVERNORATES ===
${govSummary}

=== EGYXOS DATABASE: LANDMARKS ===
${landmarkSummary}

=== EGYXOS DATABASE: EGYPTIAN ARABIC CORNER ===
${arabicSummary}

=== EGYXOS DATABASE: HIEROGLYPHICS ===
${hieroPrinciples}

Sample signs in the EGYXOS gallery:
${hieroSigns}`;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(clientKey);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function pruneSessions(): void {
  const now = Date.now();
  for (const [key, rec] of sessions) {
    if (now - rec.updatedAt > SESSION_TTL_MS) {
      sessions.delete(key);
    }
  }
  while (sessions.size > MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

function sanitizeHistory(raw: unknown): ChatHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const valid: ChatHistoryItem[] = [];
  for (const item of raw.slice(-MAX_HISTORY_ITEMS)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const role = obj.role;
    const text = obj.text;
    if ((role === 'user' || role === 'assistant') && typeof text === 'string') {
      const trimmed = text.trim().slice(0, MAX_MESSAGE_LENGTH);
      if (trimmed) valid.push({ role, text: trimmed });
    }
  }
  return valid;
}

function parseLandmarkPayload(
  rawBody: unknown,
  forcedId?: string
): { landmark?: Landmark; error?: string } {
  if (!rawBody || typeof rawBody !== 'object') {
    return { error: 'Invalid landmark payload.' };
  }
  const b = rawBody as Record<string, unknown>;
  const name = safeText(b.name, 140);
  if (!name) {
    return { error: 'Landmark name is required.' };
  }

  const governorateId = safeText(b.governorateId, 60);
  if (!governorateId || !governorateExists(governorateId)) {
    return { error: 'Please select a valid Egyptian governorate.' };
  }

  const rawMotif = safeText(b.motif, 40) as LandmarkMotif;
  const motif: LandmarkMotif = ALLOWED_MOTIFS.has(rawMotif) ? rawMotif : 'temple';

  const ticketsObj =
    b.tickets && typeof b.tickets === 'object'
      ? (b.tickets as Record<string, unknown>)
      : {};
  const guidelinesObj =
    b.guidelines && typeof b.guidelines === 'object'
      ? (b.guidelines as Record<string, unknown>)
      : {};

  const existingId =
    forcedId || (typeof b.id === 'string' && /^[a-zA-Z0-9_-]{2,120}$/.test(b.id) ? b.id : '');

  const generatedId =
    existingId ||
    `${governorateId}-${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now()}`;

  const isVerified = Boolean(b.isVerified);
  const existing = existingId ? getLandmarkById(existingId) : null;

  const rawCategorySlug = safeText(b.categorySlug, 60);
  const categorySlug =
    rawCategorySlug && categoryExists(rawCategorySlug)
      ? rawCategorySlug
      : existing?.categorySlug;

  const rawVisitorStatus = safeText(b.visitorStatus, 30) as VisitorStatus;
  const visitorStatus: VisitorStatus = ALLOWED_VISITOR_STATUS.has(rawVisitorStatus)
    ? rawVisitorStatus
    : existing?.visitorStatus ?? 'unknown';

  const rawVerificationStatus = safeText(
    b.verificationStatus,
    30
  ) as VerificationStatus;
  const verificationStatus: VerificationStatus = ALLOWED_VERIFICATION_STATUS.has(
    rawVerificationStatus
  )
    ? rawVerificationStatus
    : isVerified
      ? 'verified'
      : existing?.verificationStatus ?? 'needs_review';

  const rawDataConfidence = safeText(b.dataConfidence, 20) as DataConfidence;
  const dataConfidence: DataConfidence = ALLOWED_DATA_CONFIDENCE.has(
    rawDataConfidence
  )
    ? rawDataConfidence
    : existing?.dataConfidence ?? 'medium';

  const nameAr = safeText(b.nameAr, 255) || existing?.nameAr;
  const shortDescriptionAr =
    b.shortDescriptionAr === ''
      ? undefined
      : safeText(b.shortDescriptionAr, 1000) || existing?.shortDescriptionAr;
  const isPublished =
    Boolean(b.isPublished) || isVerified || Boolean(existing?.isPublished);

  const officialWebsite =
    b.officialWebsite === ''
      ? undefined
      : safeExternalUrl(b.officialWebsite) ?? existing?.officialWebsite;

  const landmark: Landmark = {
    id: generatedId,
    governorateId,
    name,
    ...(nameAr ? { nameAr } : {}),
    ...(categorySlug ? { categorySlug } : {}),
    visitorStatus,
    ...(officialWebsite ? { officialWebsite } : {}),
    shortDescription: safeText(
      b.shortDescription,
      500,
      'Editable archaeological landmark description.'
    ),
    ...(shortDescriptionAr ? { shortDescriptionAr } : {}),
    historicalBackground: safeText(
      b.historicalBackground,
      2500,
      'Historical overview to be expanded by EGYXOS editors.'
    ),
    significance: safeText(
      b.significance,
      1500,
      'Cultural and heritage significance to be expanded by EGYXOS editors.'
    ),
    era: safeText(b.era, 120, 'Historical Site'),
    image: safeImageUrl(b.image) ?? existing?.image,
    motif,
    openingHours: safeText(
      b.openingHours,
      300,
      'Daytime access — confirm current schedule locally.'
    ),
    tickets: {
      egyptians: safeText(ticketsObj.egyptians, 300, 'Confirm fee at entrance desk'),
      foreigners: safeText(ticketsObj.foreigners, 300, 'Confirm fee at entrance desk'),
      students: safeText(ticketsObj.students, 300, 'Student ID required for discount'),
      studentEligibility: safeText(
        ticketsObj.studentEligibility,
        400,
        'Valid physical student ID required where discounts apply.'
      ),
    },
    address: safeText(b.address, 400, `${name}, ${governorateId} Governorate`),
    mapsQuery: safeText(b.mapsQuery, 200, `${name} ${governorateId} Egypt`),
    guidelines: {
      dressCode: safeText(guidelinesObj.dressCode, 500, 'Comfortable walking attire suited to the site.'),
      photography: safeText(guidelinesObj.photography, 500, 'Follow posted on-site photography rules.'),
      religiousEtiquette: safeText(
        guidelinesObj.religiousEtiquette,
        500,
        existing?.guidelines.religiousEtiquette ?? 'Respect heritage conservation barriers and local customs.'
      ),
      accessibility: safeText(
        guidelinesObj.accessibility,
        500,
        existing?.guidelines.accessibility ?? 'Check on-site pathways and terrain conditions.'
      ),
      otherInstructions: safeText(
        guidelinesObj.otherInstructions,
        500,
        existing?.guidelines.otherInstructions ?? 'Confirm live hours and access rules before visiting.'
      ),
    },
    isVerified,
    verificationStatus,
    dataConfidence,
    isPublished,
    lastUpdatedNote: isVerified
      ? 'Verified in SQLite database.'
      : 'Visitor profile stored in SQLite database.',
  };

  return { landmark };
}

function formatErrorResponse(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();
  const statusHint =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (
    statusHint === 401 ||
    statusHint === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key')
  ) {
    return {
      status: 403,
      message:
        'The Gemini API key appears invalid or missing permissions. Please verify GEMINI_API_KEY in Settings > Secrets (or your local .env file).',
    };
  }

  if (statusHint === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'The Gemini API rate limit or quota was reached. Please wait a moment and try again.',
    };
  }

  if (statusHint === 404 || lower.includes('not_found')) {
    return {
      status: 502,
      message:
        'The configured Gemini model could not be reached right now. Please try again later.',
    };
  }

  return {
    status: 502,
    message:
      'Unable to reach the EGYXOS AI assistant right now. Please check your connection and try again.',
  };
}

let primaryChatQuotaUntil = 0;

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  input: unknown,
  systemInstruction: string
) {
  const modelsToTry =
    Date.now() < primaryChatQuotaUntil
      ? [TRANSLATE_MODEL_NAME]
      : [MODEL_NAME, TRANSLATE_MODEL_NAME];
  let lastErr: unknown;
  for (const model of modelsToTry) {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await ai.interactions.create({
          model,
          input: input as string,
          system_instruction: systemInstruction,
          store: false,
        });
      } catch (err) {
        lastErr = err;
        const statusHint =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : NaN;
        const msg = err instanceof Error ? err.message.toLowerCase() : String(err ?? '').toLowerCase();
        const isQuota =
          statusHint === 429 ||
          msg.includes('resource_exhausted') ||
          msg.includes('rate limit') ||
          msg.includes('quota');
        if (isQuota && model !== TRANSLATE_MODEL_NAME) {
          primaryChatQuotaUntil = Date.now() + 30 * 60_000;
          console.warn(`EGYXOS /api/chat: ${model} hit quota (429), falling back to ${TRANSLATE_MODEL_NAME} for 30m`);
          break;
        }
        const isTransient = statusHint >= 500 || statusHint === 503;
        if (!isTransient || attempt === maxAttempts) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
  }
  throw lastErr;
}

async function startServer() {
  // Initialize & seed SQLite database from attached SQL datasets
  getDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      ok: true,
      geminiConfigured: hasKey,
      databaseReady: true,
      counts: getDatabaseCounts(),
    });
  });

  app.get('/api/bootstrap', (_req, res) => {
    res.json({
      governorates: getGovernorates(),
      categories: getAttractionCategories(),
      sources: getInformationSources(),
      landmarks: getLandmarks(),
      arabicPhrases: getArabicPhrases(),
      hieroglyphSigns: getHieroglyphSigns(),
      feedbackEntries: getFeedbackEntries(),
      savedIds: getSavedLandmarkIds(),
    });
  });

  app.get('/api/governorates', (_req, res) => {
    res.json({ governorates: getGovernorates() });
  });

  app.get('/api/categories', (_req, res) => {
    res.json({ categories: getAttractionCategories() });
  });

  app.get('/api/sources', (_req, res) => {
    res.json({ sources: getInformationSources() });
  });

  app.get('/api/landmarks', (_req, res) => {
    res.json({ landmarks: getLandmarks() });
  });

  app.post('/api/landmarks', requireOwner, (req, res) => {
    const { landmark, error } = parseLandmarkPayload(req.body);
    if (!landmark) {
      res.status(400).json({ error: error || 'Invalid landmark data.' });
      return;
    }
    const saved = upsertLandmark(landmark);
    res.status(201).json({ landmark: saved });
  });

  app.put('/api/landmarks/:id', requireOwner, (req, res) => {
    const id = req.params.id?.trim() ?? '';
    if (!/^[a-zA-Z0-9_-]{2,120}$/.test(id)) {
      res.status(400).json({ error: 'Invalid landmark ID.' });
      return;
    }
    const { landmark, error } = parseLandmarkPayload(req.body, id);
    if (!landmark) {
      res.status(400).json({ error: error || 'Invalid landmark data.' });
      return;
    }
    const saved = upsertLandmark(landmark);
    res.json({ landmark: saved });
  });

  // Public submission endpoint: saves edits/additions into pending owner review queue
  app.post('/api/edit-requests', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkBucket(editReqRateBuckets, clientIp, 10 * 60_000, 15)) {
      res.status(429).json({
        error: 'Too many edit requests submitted recently. Please wait a few minutes and try again.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const rawLandmark =
      body.landmark && typeof body.landmark === 'object'
        ? (body.landmark as Record<string, unknown>)
        : null;

    if (!rawLandmark) {
      res.status(400).json({ error: 'Proposed landmark details are required.' });
      return;
    }

    const requestedType =
      body.requestType === 'create' ? 'create' : 'update';
    const rawId =
      requestedType === 'update' && typeof rawLandmark.id === 'string'
        ? rawLandmark.id.trim()
        : '';

    let previous: Landmark | null = null;
    if (requestedType === 'update') {
      if (!rawId || !/^[a-zA-Z0-9_-]{2,120}$/.test(rawId)) {
        res.status(400).json({ error: 'Invalid landmark ID for edit request.' });
        return;
      }
      previous = getLandmarkById(rawId);
      if (!previous) {
        res.status(404).json({ error: 'Target landmark was not found.' });
        return;
      }
    }

    const requestType: EditRequestType = previous ? 'update' : 'create';
    const { landmark: parsed, error } = parseLandmarkPayload(
      {
        ...rawLandmark,
        // Never allow public submissions to self-mark as verified
        isVerified: previous ? previous.isVerified : false,
        verificationStatus: previous ? previous.verificationStatus : 'needs_review',
        dataConfidence: previous ? previous.dataConfidence : 'medium',
        isPublished: previous ? Boolean(previous.isPublished) : false,
      },
      previous ? previous.id : undefined
    );

    if (!parsed) {
      res.status(400).json({ error: error || 'Invalid landmark details.' });
      return;
    }

    // Preserve existing image & rich fields on update when not explicitly changed
    const proposed: Landmark = previous
      ? {
          ...parsed,
          image: parsed.image ?? previous.image,
          sources: previous.sources,
          heritageFacts: previous.heritageFacts,
          visitorNotes: previous.visitorNotes,
          structuredHours: previous.structuredHours,
          structuredPrices: previous.structuredPrices,
          imageCandidates: previous.imageCandidates,
        }
      : parsed;

    const submittedBy = safeText(body.submittedBy, 80, 'Visitor');
    const submitterEmail = safeEmail(body.submitterEmail);
    const changeNote = safeText(body.changeNote, 1000) || undefined;
    const createdAt = new Date().toISOString();

    const created = createEditRequest({
      id: `req-${crypto.randomUUID()}`,
      requestType,
      landmarkId: proposed.id,
      landmarkName: proposed.name,
      governorateId: proposed.governorateId,
      submittedBy,
      submitterEmail,
      changeNote,
      proposed,
      previous,
      createdAt,
    });

    res.status(201).json({
      request: {
        id: created.id,
        requestType: created.requestType,
        landmarkName: created.landmarkName,
        status: created.status,
        createdAt: created.createdAt,
      },
    });
  });

  // Owner authentication status & management
  app.get('/api/owner/status', (req, res) => {
    const envPasscode = getEnvOwnerPasscode();
    res.json({
      configured: Boolean(envPasscode || getOwnerPasswordHash()),
      envOverride: Boolean(envPasscode),
      authenticated: isAuthenticatedOwner(req),
      ownerEmailConfigured: Boolean((process.env.OWNER_EMAIL || '').trim()),
    });
  });

  app.post('/api/owner/setup', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkBucket(loginRateBuckets, clientIp, 5 * 60_000, 10)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }
    if (getEnvOwnerPasscode()) {
      res.status(409).json({
        error: 'An owner passcode is already configured via environment settings.',
      });
      return;
    }
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Please choose an owner password between 8 and 128 characters.',
      });
      return;
    }
    const hash = hashOwnerPassword(password);
    const claimed = claimOwnerPasswordHash(hash);
    if (!claimed) {
      res.status(409).json({
        error: 'Owner access has already been set up. Please sign in instead.',
      });
      return;
    }
    const token = issueOwnerToken();
    res.status(201).json({
      token,
      pendingCount: getPendingEditRequestCount(),
    });
  });

  app.post('/api/owner/login', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkBucket(loginRateBuckets, clientIp, 5 * 60_000, 10)) {
      res.status(429).json({
        error: 'Too many sign-in attempts. Please wait a few minutes and try again.',
      });
      return;
    }
    if (!isOwnerAuthConfigured()) {
      res.status(409).json({
        error: 'Owner password is not set up yet. Please complete first-time setup.',
      });
      return;
    }
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter the owner password.' });
      return;
    }

    const envPasscode = getEnvOwnerPasscode();
    const valid = envPasscode
      ? verifyEnvPasscode(password, envPasscode)
      : verifyOwnerPasswordHash(password, getOwnerPasswordHash() || '');

    if (!valid) {
      res.status(401).json({ error: 'Incorrect owner password.' });
      return;
    }

    const token = issueOwnerToken();
    res.json({
      token,
      pendingCount: getPendingEditRequestCount(),
    });
  });

  app.post('/api/owner/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      ownerTokens.delete(token);
    }
    res.json({ ok: true });
  });

  // Protected owner review endpoints
  app.get('/api/owner/edit-requests', requireOwner, (req, res) => {
    const rawStatus =
      typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const filter: EditRequestStatus | undefined =
      rawStatus === 'pending' || rawStatus === 'verified' || rawStatus === 'rejected'
        ? rawStatus
        : undefined;
    res.json({
      requests: getEditRequests(filter),
      pendingCount: getPendingEditRequestCount(),
    });
  });

  app.post('/api/owner/edit-requests/:id/verify', requireOwner, (req, res) => {
    const id = req.params.id?.trim() ?? '';
    if (!/^[a-zA-Z0-9_-]{4,120}$/.test(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const existing = getEditRequestById(id);
    if (!existing) {
      res.status(404).json({ error: 'Edit request not found.' });
      return;
    }
    if (existing.status !== 'pending') {
      res.status(409).json({ error: 'This request has already been reviewed.' });
      return;
    }

    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const reviewerNote = safeText(body.reviewerNote, 600) || undefined;

    const { landmark: sanitized, error } = parseLandmarkPayload(
      {
        ...existing.proposed,
        isVerified: true,
        verificationStatus: 'verified',
        dataConfidence: existing.proposed.dataConfidence ?? 'high',
        isPublished: true,
      },
      existing.requestType === 'update' ? existing.landmarkId : existing.proposed.id
    );

    if (!sanitized) {
      res.status(400).json({ error: error || 'Proposed landmark data is invalid.' });
      return;
    }

    const updatedLandmark = upsertLandmark({
      ...sanitized,
      isVerified: true,
      verificationStatus: 'verified',
      isPublished: true,
      verifiedAt: new Date().toISOString().slice(0, 10),
      lastUpdatedNote:
        reviewerNote || 'Verified and approved by EGYXOS owners.',
    });

    const resolved = resolveEditRequestStatus(id, 'verified', reviewerNote);
    if (!resolved) {
      res.status(409).json({ error: 'This request was already processed.' });
      return;
    }

    res.json({
      request: resolved,
      landmark: updatedLandmark,
      pendingCount: getPendingEditRequestCount(),
    });
  });

  app.post('/api/owner/edit-requests/:id/reject', requireOwner, (req, res) => {
    const id = req.params.id?.trim() ?? '';
    if (!/^[a-zA-Z0-9_-]{4,120}$/.test(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const existing = getEditRequestById(id);
    if (!existing) {
      res.status(404).json({ error: 'Edit request not found.' });
      return;
    }
    if (existing.status !== 'pending') {
      res.status(409).json({ error: 'This request has already been reviewed.' });
      return;
    }

    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const reviewerNote = safeText(body.reviewerNote, 600) || undefined;

    const resolved = resolveEditRequestStatus(id, 'rejected', reviewerNote);
    if (!resolved) {
      res.status(409).json({ error: 'This request was already processed.' });
      return;
    }

    res.json({
      request: resolved,
      pendingCount: getPendingEditRequestCount(),
    });
  });

  app.delete('/api/owner/edit-requests/:id', requireOwner, (req, res) => {
    const id = req.params.id?.trim() ?? '';
    if (!/^[a-zA-Z0-9_-]{4,120}$/.test(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const deleted = deleteEditRequest(id);
    if (!deleted) {
      res.status(404).json({ error: 'Edit request not found.' });
      return;
    }
    res.json({ ok: true, pendingCount: getPendingEditRequestCount() });
  });

  app.get('/api/arabic-phrases', (_req, res) => {
    res.json({ arabicPhrases: getArabicPhrases() });
  });

  app.get('/api/hieroglyphs', (_req, res) => {
    res.json({ hieroglyphSigns: getHieroglyphSigns() });
  });

  app.get('/api/feedback', (_req, res) => {
    res.json({ feedbackEntries: getFeedbackEntries() });
  });

  app.post('/api/feedback', (req, res) => {
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const message = safeText(body.message, 2000);
    if (!message) {
      res.status(400).json({ error: 'Feedback message is required.' });
      return;
    }
    const rawType = safeText(body.type, 30, 'Review') as FeedbackType;
    const type: FeedbackType = ALLOWED_FEEDBACK_TYPES.has(rawType)
      ? rawType
      : 'Review';
    const rawRating = Number(body.rating);
    const rating =
      type === 'Review' && Number.isFinite(rawRating)
        ? Math.max(1, Math.min(5, Math.round(rawRating)))
        : 0;

    const entry = addFeedbackEntry({
      id: `fb-${crypto.randomUUID()}`,
      type,
      siteName: safeText(body.siteName, 140, 'General Platform'),
      authorName: safeText(body.authorName, 80, 'Visitor'),
      rating,
      message,
      createdAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    });

    res.status(201).json({ entry });
  });

  app.delete('/api/feedback/:id', (req, res) => {
    const id = req.params.id?.trim() ?? '';
    if (!/^[a-zA-Z0-9_-]{3,120}$/.test(id)) {
      res.status(400).json({ error: 'Invalid feedback ID.' });
      return;
    }
    const deleted = deleteFeedbackEntry(id);
    if (!deleted) {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/saved', (_req, res) => {
    res.json({ savedIds: getSavedLandmarkIds() });
  });

  app.post('/api/saved/toggle', (req, res) => {
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const landmarkId = safeText(body.landmarkId, 120);
    if (!landmarkId || !getLandmarkById(landmarkId)) {
      res.status(404).json({ error: 'Landmark not found.' });
      return;
    }
    const savedIds = toggleSavedLandmark(landmarkId);
    res.json({ savedIds });
  });

  const TRANSLATE_LANG_NAMES: Readonly<Record<string, string>> = {
    en: 'English',
    ar: 'Arabic',
    fr: 'French',
    es: 'Spanish',
    de: 'German',
    it: 'Italian',
    ru: 'Russian',
    zh: 'Simplified Chinese',
    ja: 'Japanese',
  };

  const CURRENCY_LABEL_BY_LANG: Readonly<Record<string, Record<string, string>>> = {
    en: { EGP: 'EGP', USD: 'USD', EUR: 'EUR', GBP: 'GBP' },
    ar: { EGP: 'جنيه مصري', USD: 'دولار أمريكي', EUR: 'يورو', GBP: 'جنيه إسترليني' },
    fr: { EGP: 'livres égyptiennes', USD: 'dollars américains', EUR: 'euros', GBP: 'livres sterling' },
    es: { EGP: 'libras egipcias', USD: 'dólares estadounidenses', EUR: 'euros', GBP: 'libras esterlinas' },
    de: { EGP: 'ägyptische Pfund', USD: 'US-Dollar', EUR: 'Euro', GBP: 'britische Pfund' },
    it: { EGP: 'sterline egiziane', USD: 'dollari statunitensi', EUR: 'euro', GBP: 'sterline britanniche' },
    ru: { EGP: 'египетских фунтов', USD: 'долларов США', EUR: 'евро', GBP: 'фунтов стерлингов' },
    zh: { EGP: '埃及镑', USD: '美元', EUR: '欧元', GBP: '英镑' },
    ja: { EGP: 'エジプトポンド', USD: '米ドル', EUR: 'ユーロ', GBP: '英ポンド' },
  };

  const PENDING_TEXT_BY_LANG: Readonly<Record<string, string>> = {
    en: 'Pending official verification',
    ar: 'قيد التحقق الرسمي',
    fr: 'En attente de vérification officielle',
    es: 'Pendiente de verificación oficial',
    de: 'Offizielle Bestätigung ausstehend',
    it: 'In attesa di verifica ufficiale',
    ru: 'Ожидает официального подтверждения',
    zh: '待官方核实',
    ja: '公式確認待ち',
  };

  function preprocessForTranslation(raw: string, langCode: string): string {
    let text = raw.trim();
    if (/^\[\s*placeholder\s*\]$/i.test(text) || /^placeholder$/i.test(text)) {
      return PENDING_TEXT_BY_LANG[langCode] || 'Pending official verification';
    }
    const bracketMatch = text.match(/^\[\s*placeholder\s*[—–\-:]\s*([\s\S]+?)\s*\]$/i);
    if (bracketMatch) {
      text = bracketMatch[1].trim();
    } else {
      text = text.replace(/^\[\s*placeholder\s*[—–\-:]\s*/i, '').replace(/\s*\]$/, '').trim();
    }
    if (langCode !== 'en') {
      const currencies = CURRENCY_LABEL_BY_LANG[langCode];
      if (currencies) {
        text = text.replace(/\b(EGP|USD|EUR|GBP)\b/g, (m) => currencies[m] || m);
      }
    }
    return text;
  }

  function postprocessTranslation(raw: string, langCode: string): string {
    let text = raw.trim();
    if (langCode !== 'en') {
      const currencies = CURRENCY_LABEL_BY_LANG[langCode];
      if (currencies) {
        text = text.replace(/\b(EGP|USD|EUR|GBP)\b/g, (m) => currencies[m] || m);
      }
    }
    return text;
  }

  async function translateBatchWithModel(
    ai: GoogleGenAI,
    batch: Array<{ key: string; text: string; sourceHash: string }>,
    langCode: string,
    targetLangName: string
  ): Promise<Map<number, string>> {
    const currencyWord = CURRENCY_LABEL_BY_LANG[langCode]?.EGP || 'EGP';
    const payloadForModel = batch.map((m, idx) => ({
      i: idx,
      text: m.text,
    }));

    const interaction = await ai.interactions.create({
      model: TRANSLATE_MODEL_NAME,
      store: false,
      generation_config: { thinking_level: 'minimal' },
      system_instruction: `You are a professional museum and tourism localization expert for EGYXOS.
Translate every item's text accurately, naturally, and COMPLETELY into ONLY ${targetLangName}.
Strict single-language rules (CRITICAL):
1. Output 100% ${targetLangName}. Do NOT include ANY English words, English parentheticals, or Arabic script unless ${targetLangName} itself is that language.
2. Transliterate or translate ALL proper names (landmarks, cities, governorates, eras, organizations, people) naturally into ${targetLangName}.
3. Translate ALL currency names into ${targetLangName} (for example, write "${currencyWord}", never "EGP", "USD", or "EUR").
4. Replace any website domain names or URLs mentioned inside prose (such as egymonuments.com, egypt.travel, wikipedia.org, or wikimedia) with a natural ${targetLangName} description (for example, the official Egyptian Ministry of Tourism and Antiquities website in ${targetLangName}) — do NOT leave raw Latin domains inside non-Latin languages.
5. Never output "[Placeholder]", "Placeholder", or literal bracketed draft prefixes; render them naturally in ${targetLangName}.
6. Keep ONLY digits (0-9), clock times (e.g., 07:00 – 17:00), and Gardiner hieroglyph catalog codes (e.g., S34, G17, D54) when present.
7. Keep each translation concise, faithful, and natural without adding extra commentary.
8. Return a JSON object with an "items" array containing {"i": number, "t": string} for EVERY input item index.`,
      input: JSON.stringify(payloadForModel),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  i: { type: 'integer' },
                  t: { type: 'string' },
                },
                required: ['i', 't'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawJson) as {
      items?: Array<{ i?: number; t?: string }>;
    };

    const result = new Map<number, string>();
    if (Array.isArray(parsed.items)) {
      for (const row of parsed.items) {
        if (
          typeof row?.i === 'number' &&
          row.i >= 0 &&
          row.i < batch.length &&
          typeof row.t === 'string' &&
          row.t.trim()
        ) {
          result.set(row.i, postprocessTranslation(row.t, langCode));
        }
      }
    }
    return result;
  }

  app.post('/api/translate', async (req, res) => {
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const langCode = typeof body.lang === 'string' ? body.lang.trim() : '';
    const targetLangName = TRANSLATE_LANG_NAMES[langCode];
    if (!targetLangName) {
      res.status(400).json({ error: 'Unsupported target language.' });
      return;
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .slice(0, 150)
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const rec = item as Record<string, unknown>;
        const key = typeof rec.key === 'string' ? rec.key.trim().slice(0, 180) : '';
        const rawText = typeof rec.text === 'string' ? rec.text.trim().slice(0, 4000) : '';
        if (!key || !rawText) return null;
        const text = preprocessForTranslation(rawText, langCode);
        // Bump hash version to v2 so old cached rows containing EGP / [Placeholder] re-translate cleanly
        const sourceHash = crypto
          .createHash('sha256')
          .update(`v2:${langCode}:${text}`)
          .digest('hex')
          .slice(0, 24);
        return { key, text, sourceHash };
      })
      .filter((x): x is { key: string; text: string; sourceHash: string } => x !== null);

    if (items.length === 0) {
      res.json({ translations: {} });
      return;
    }

    const cached = getCachedTranslations(
      langCode,
      items.map((i) => ({ key: i.key, sourceHash: i.sourceHash }))
    );

    const translations: Record<string, string> = {};
    const missing: Array<{ key: string; text: string; sourceHash: string }> = [];
    for (const item of items) {
      const hit = cached.get(item.key);
      if (hit) {
        translations[item.key] = hit;
      } else {
        missing.push(item);
      }
    }

    if (missing.length === 0) {
      res.json({ translations });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json({ translations });
      return;
    }

    try {
      const toSave: Array<{
        key: string;
        sourceHash: string;
        translatedText: string;
      }> = [];

      const firstPass = await translateBatchWithModel(
        ai,
        missing,
        langCode,
        targetLangName
      );
      const stillMissing: Array<{ key: string; text: string; sourceHash: string }> = [];
      for (let i = 0; i < missing.length; i++) {
        const hit = firstPass.get(i);
        if (hit) {
          translations[missing[i].key] = hit;
          toSave.push({
            key: missing[i].key,
            sourceHash: missing[i].sourceHash,
            translatedText: hit,
          });
        } else {
          stillMissing.push(missing[i]);
        }
      }

      // One retry pass for any items omitted from the first JSON response
      if (stillMissing.length > 0) {
        try {
          const retryPass = await translateBatchWithModel(
            ai,
            stillMissing,
            langCode,
            targetLangName
          );
          for (let i = 0; i < stillMissing.length; i++) {
            const hit = retryPass.get(i);
            if (hit) {
              translations[stillMissing[i].key] = hit;
              toSave.push({
                key: stillMissing[i].key,
                sourceHash: stillMissing[i].sourceHash,
                translatedText: hit,
              });
            }
          }
        } catch (retryErr) {
          console.error('EGYXOS /api/translate retry error:', retryErr);
        }
      }

      if (toSave.length > 0) {
        saveCachedTranslations(langCode, toSave);
      }

      res.json({ translations });
    } catch (err) {
      console.error('EGYXOS /api/translate error:', err);
      const formatted = formatErrorResponse(err);
      res.status(formatted.status).json({ translations, error: formatted.message });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many messages sent in a short time. Please wait a minute and try again.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets (or in your local .env file) to enable the assistant.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }
    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        error: `Message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`,
      });
      return;
    }

    const rawSessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    const sessionId = /^[a-zA-Z0-9_-]{8,80}$/.test(rawSessionId)
      ? rawSessionId
      : crypto.randomUUID();

    const history = sanitizeHistory(body.history);
    const context = body.context && typeof body.context === 'object'
      ? (body.context as Record<string, unknown>)
      : null;

    const ALLOWED_LANG_NAMES = new Set([
      'English',
      'Arabic',
      'French',
      'Spanish',
      'German',
      'Italian',
      'Russian',
      'Chinese',
      'Japanese',
    ]);
    const contextNoteParts: string[] = [];
    if (context) {
      if (typeof context.governorate === 'string' && context.governorate.trim()) {
        contextNoteParts.push(`Viewing governorate: ${context.governorate.trim().slice(0, 80)}`);
      }
      if (typeof context.landmark === 'string' && context.landmark.trim()) {
        contextNoteParts.push(`Viewing landmark: ${context.landmark.trim().slice(0, 120)}`);
      }
      if (typeof context.route === 'string' && context.route.trim()) {
        contextNoteParts.push(`Current website section: ${context.route.trim().slice(0, 40)}`);
      }
      if (typeof context.language === 'string' && ALLOWED_LANG_NAMES.has(context.language.trim())) {
        const selectedLang = context.language.trim();
        const BRAND_BY_LANG: Record<string, string> = {
          English: 'EGYXOS',
          Arabic: 'إيجيكسوس',
          French: 'EGYXOS',
          Spanish: 'EGYXOS',
          German: 'EGYXOS',
          Italian: 'EGYXOS',
          Russian: 'Эгиксос',
          Chinese: '埃吉索斯',
          Japanese: 'エギクソス',
        };
        const localizedBrand = BRAND_BY_LANG[selectedLang] || 'EGYXOS';
        contextNoteParts.push(
          `Selected website language: ${selectedLang}. Write 100% of your entire response strictly in ${selectedLang}: use "${localizedBrand}" for the platform name, translate all headings, landmark/place names, currency names (never write "EGP"), card network names (e.g. localize Visa/Mastercard naturally in ${selectedLang}), and organization/portal names (never include raw English domains like egymonuments.com). Do NOT include English parentheticals (such as "(Giza Pyramid Plateau)") or mix Arabic/English words unless the visitor explicitly asks to learn an Egyptian Arabic phrase or translation. Also quote exact verified ticket numbers when available in the database.`
        );
      }
    }

    const baseInstruction = buildKnowledgeBase();
    const systemInstruction = contextNoteParts.length
      ? `${baseInstruction}\n\n=== CURRENT VISITOR CONTEXT ===\n${contextNoteParts.join('\n')}`
      : baseInstruction;

    pruneSessions();
    const cachedSession = sessions.get(sessionId);

    const userInputStep = {
      type: 'user_input',
      content: [{ type: 'text', text: rawMessage }],
    };

    let interactionInput: unknown;
    let baseSteps: unknown[] = [];

    if (cachedSession && cachedSession.steps.length > 0) {
      baseSteps = cachedSession.steps.slice(-24);
      interactionInput = [...baseSteps, userInputStep];
    } else if (history.length > 0) {
      const transcript = history
        .map((m) => `${m.role === 'user' ? 'Visitor' : 'EGYXOS Guide'}: ${m.text}`)
        .join('\n');
      interactionInput = `Previous conversation in this session:\n${transcript}\n\nNew visitor message:\n${rawMessage}`;
    } else {
      interactionInput = [userInputStep];
    }

    try {
      const interaction = await callGeminiWithRetry(
        ai,
        interactionInput,
        systemInstruction
      );

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The assistant returned an empty response. Please try asking again.',
        });
        return;
      }

      const nextSteps = [
        ...baseSteps,
        userInputStep,
        ...(Array.isArray(interaction.steps) ? interaction.steps : []),
      ].slice(-30);

      sessions.set(sessionId, {
        steps: nextSteps,
        updatedAt: Date.now(),
      });

      res.json({ reply, sessionId });
    } catch (err) {
      console.error('EGYXOS /api/chat error:', err);
      const formatted = formatErrorResponse(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          // Vite 8 still emits transport.connect() in /@vite/client with
          // server.ws: false + middlewareMode: true, targeting port 24678 which
          // is unreachable behind the reverse proxy. Preserve client helpers
          // (updateStyle, createHotContext) while skipping the WS handshake.
          name: 'disable-vite-client-ws',
          apply: 'serve',
          enforce: 'post',
          transform(code, id) {
            if (
              !id.includes('vite/dist/client/client.mjs') &&
              !id.endsWith('/@vite/client')
            ) {
              return null;
            }
            const next = code
              .replace(
                'transport.connect(createHMRHandler(handleMessage));',
                '/* Vite WebSocket disabled in middleware mode */'
              )
              .replace(
                'ws.send(JSON.stringify(data));',
                'ws?.send(JSON.stringify(data));'
              );
            return next === code ? null : { code: next, map: null };
          },
        },
      ],
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found.' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`EGYXOS server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EGYXOS server:', err);
  process.exit(1);
});
