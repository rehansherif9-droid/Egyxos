import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DB_PATH = path.resolve(process.cwd(), 'data', 'egyxos.db');
const OUT_DIR = path.resolve(process.cwd(), 'public', 'assets', 'landmarks');
const MANIFEST_PATH = path.resolve(process.cwd(), 'data', 'landmark-images.json');
const USER_AGENT = 'EGYXOS-HeritageGuide/1.0 (https://egyxos.local; educational-tourism)';

const BAD_TITLE_RE =
  /\b(map|flag|logo|coat[_\s]of[_\s]arms|icon|seal|locator|location|diagram|plan|blueprint|chart|graph|stamp|coin|banknote|poster|flyer|emblem|symbol|banner|watermark|portrait[_\s]of[_\s]a[_\s]man|stub|disambig|escudo|vector|svg)\b/i;

const BAD_EXT_RE = /\.(svg|pdf|tif|tiff|djvu|gif|ogg|ogv|webm|mp4|mp3|wav)$/i;

const SKIP_EXACT_LOCAL = new Set([
  'cairo-tower',
  'cairo-museum-hall',
  'mohamed-ali-mosque',
]);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function safeFileSlug(id) {
  return id.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
}

function extFromContentType(ct, url) {
  const lower = (ct || '').toLowerCase();
  if (lower.includes('image/jpeg') || lower.includes('image/jpg')) return '.jpg';
  if (lower.includes('image/png')) return '.png';
  if (lower.includes('image/webp')) return '.webp';
  const cleanUrl = (url || '').split('?')[0].toLowerCase();
  if (cleanUrl.endsWith('.jpg') || cleanUrl.endsWith('.jpeg')) return '.jpg';
  if (cleanUrl.endsWith('.png')) return '.png';
  if (cleanUrl.endsWith('.webp')) return '.webp';
  return null;
}

function isGoodCandidateTitle(title) {
  if (!title) return false;
  if (BAD_EXT_RE.test(title)) return false;
  if (BAD_TITLE_RE.test(title)) return false;
  return true;
}

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (res.status === 429) {
      await sleep(1200 * attempt);
      continue;
    }
    if (!res.ok) return null;
    return res.json();
  }
  return null;
}

async function searchWikipediaPageImage(lang, query) {
  if (!query || !query.trim()) return null;
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query.trim())}` +
    `&gsrlimit=5&gsrnamespace=0&prop=pageimages|pageprops&piprop=thumbnail|name&pithumbsize=960&format=json`;
  const data = await fetchJson(url);
  const pages = Object.values(data?.query?.pages || {});
  if (!pages.length) return null;
  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));

  for (const p of pages) {
    if (p.pageprops && 'disambiguation' in p.pageprops) continue;
    const thumb = p.thumbnail;
    if (!thumb?.source) continue;
    const imgName = p.pageimage || thumb.source;
    if (!isGoodCandidateTitle(imgName)) continue;
    if ((thumb.width || 0) < 320 || (thumb.height || 0) < 200) continue;
    return {
      url: thumb.source,
      source: `${lang}.wikipedia:${p.title}`,
      title: imgName,
    };
  }
  return null;
}

async function searchCommonsImage(query) {
  if (!query || !query.trim()) return null;
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrnamespace=6&gsrsearch=${encodeURIComponent(query.trim())}` +
    `&gsrlimit=8&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=960&format=json`;
  const data = await fetchJson(url);
  const pages = Object.values(data?.query?.pages || {});
  if (!pages.length) return null;
  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));

  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    const mime = (info.mime || '').toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) continue;
    if (!isGoodCandidateTitle(p.title)) continue;
    const w = info.thumbwidth || info.width || 0;
    const h = info.thumbheight || info.height || 0;
    if (w < 380 || h < 240) continue;
    // Skip extreme banners/panoramas or tiny vertical slivers
    const ratio = w / Math.max(h, 1);
    if (ratio > 3.2 || ratio < 0.35) continue;
    const src = info.thumburl || info.url;
    if (!src) continue;
    return {
      url: src,
      source: `commons:${p.title}`,
      title: p.title,
    };
  }
  return null;
}

async function downloadImage(url, destBase) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 429) {
      await sleep(1500 * attempt);
      continue;
    }
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    const ext = extFromContentType(ct, url);
    if (!ext) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 4000) return null; // avoid broken/tiny placeholders
    const finalPath = `${destBase}${ext}`;
    fs.writeFileSync(finalPath, buf);
    return { file: path.basename(finalPath), bytes: buf.length };
  }
  return null;
}

function extractSearchQueryFromUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return u.searchParams.get('search') || '';
  } catch {
    return '';
  }
}

async function findPhotoForLandmark(lm, govName, candidateSearch) {
  const cleanEn = (lm.name || '').replace(/\([^)]*\)/g, '').trim();
  const cleanAr = (lm.name_ar || '').replace(/\([^)]*\)/g, '').trim();

  const attempts = [
    () => searchWikipediaPageImage('en', `${cleanEn} Egypt`),
    () => searchWikipediaPageImage('en', `${lm.name}`),
    () => searchWikipediaPageImage('ar', `${cleanAr}`),
    () => searchCommonsImage(candidateSearch),
    () => searchCommonsImage(`${cleanEn} ${govName} Egypt`),
    () => searchCommonsImage(`${cleanEn} Egypt`),
    () => searchCommonsImage(`${cleanAr} مصر`),
  ];

  for (const fn of attempts) {
    try {
      const hit = await fn();
      if (hit) return hit;
    } catch {
      // try next strategy
    }
    await sleep(120);
  }
  return null;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  const govRows = db.prepare('SELECT id, name FROM governorates').all();
  const govMap = new Map(govRows.map((g) => [g.id, g.name]));

  const candRows = db
    .prepare('SELECT landmark_id, search_url FROM attraction_image_candidates ORDER BY candidate_id ASC')
    .all();
  const candMap = new Map();
  for (const c of candRows) {
    if (!candMap.has(c.landmark_id)) candMap.set(c.landmark_id, extractSearchQueryFromUrl(c.search_url));
  }

  const landmarks = db
    .prepare(
      `SELECT l.id, l.governorate_id, l.name, d.name_ar, l.image
       FROM landmarks l
       LEFT JOIN landmark_details d ON d.landmark_id = l.id
       ORDER BY l.rowid ASC`
    )
    .all();

  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : {};

  const updateStmt = db.prepare('UPDATE landmarks SET image = ? WHERE id = ?');

  const alreadyLocal = [];
  const fetched = [];
  const missing = [];

  const limitArg = process.argv.find((a) => a.startsWith('--limit='));
  const maxFetch = limitArg ? Number(limitArg.split('=')[1]) || 45 : 45;
  let fetchedCount = 0;

  // Concurrency pool of 6 for fast batch downloads
  let idx = 0;
  async function worker() {
    while (idx < landmarks.length && fetchedCount < maxFetch) {
      const currentIdx = idx++;
      const lm = landmarks[currentIdx];

      // Preserve existing Cairo hero photos
      if (SKIP_EXACT_LOCAL.has(lm.id) && lm.image && fs.existsSync(path.resolve(process.cwd(), 'public', lm.image.replace(/^\//, '')))) {
        manifest[lm.id] = { image: lm.image, source: 'bundled-hero' };
        alreadyLocal.push(lm.id);
        continue;
      }

      // Skip if already downloaded locally
      if (lm.image && lm.image.startsWith('/assets/landmarks/')) {
        const localFile = path.resolve(process.cwd(), 'public', lm.image.replace(/^\//, ''));
        if (fs.existsSync(localFile) && fs.statSync(localFile).size > 4000) {
          alreadyLocal.push(lm.id);
          continue;
        }
      }

      fetchedCount++;
      const govName = govMap.get(lm.governorate_id) || lm.governorate_id;
      const candSearch = candMap.get(lm.id) || '';
      const hit = await findPhotoForLandmark(lm, govName, candSearch);

      if (!hit) {
        missing.push({ id: lm.id, gov: lm.governorate_id, name: lm.name, nameAr: lm.name_ar, candSearch });
        console.log(`[MISS ${currentIdx + 1}/${landmarks.length}] ${lm.id} (${lm.name} / ${lm.name_ar || ''})`);
        continue;
      }

      const destBase = path.join(OUT_DIR, safeFileSlug(lm.id));
      const dl = await downloadImage(hit.url, destBase);
      if (!dl) {
        const fallbackHit = await searchCommonsImage(`${lm.name} Egypt`).catch(() => null);
        const dl2 = fallbackHit ? await downloadImage(fallbackHit.url, destBase) : null;
        if (!dl2) {
          missing.push({ id: lm.id, gov: lm.governorate_id, name: lm.name, nameAr: lm.name_ar, candSearch, failedUrl: hit.url });
          console.log(`[DL_FAIL ${currentIdx + 1}/${landmarks.length}] ${lm.id} (${hit.source})`);
          continue;
        }
        const localUrl = `/assets/landmarks/${dl2.file}`;
        updateStmt.run(localUrl, lm.id);
        manifest[lm.id] = { image: localUrl, source: fallbackHit.source, bytes: dl2.bytes };
        fetched.push(lm.id);
        console.log(`[OK* ${currentIdx + 1}/${landmarks.length}] ${lm.id} -> ${dl2.file} (${fallbackHit.source})`);
        continue;
      }

      const localUrl = `/assets/landmarks/${dl.file}`;
      updateStmt.run(localUrl, lm.id);
      manifest[lm.id] = { image: localUrl, source: hit.source, bytes: dl.bytes };
      fetched.push(lm.id);
      console.log(`[OK ${currentIdx + 1}/${landmarks.length}] ${lm.id} -> ${dl.file} (${Math.round(dl.bytes / 1024)}KB, ${hit.source})`);
      await sleep(40);
    }
  }

  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log(`Already local: ${alreadyLocal.length}`);
  console.log(`Fetched: ${fetched.length}`);
  console.log(`Missing: ${missing.length}`);
  if (missing.length > 0) {
    fs.writeFileSync(
      path.resolve(process.cwd(), 'data', 'missing-landmark-images.json'),
      JSON.stringify(missing, null, 2)
    );
    console.log('Missing written to data/missing-landmark-images.json');
  }
  db.close();
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
