import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DB_PATH = path.resolve(process.cwd(), 'data', 'egyxos.db');
const OUT_DIR = path.resolve(process.cwd(), 'public', 'assets', 'landmarks');
const MANIFEST_PATH = path.resolve(process.cwd(), 'data', 'landmark-images.json');
const USER_AGENT = 'EGYXOS-HeritageGuide/1.0 (https://egyxos.local; educational-tourism)';

const BAD_TITLE_RE =
  /\b(map|flag|logo|coat[_\s]of[_\s]arms|icon|seal|locator|location|diagram|plan|blueprint|chart|graph|stamp|coin|banknote|poster|flyer|emblem|symbol|banner|watermark|sisi|farahidi|portrait|signature|plaque|ticket|receipt|book[_\s]cover)\b/i;
const BAD_EXT_RE = /\.(svg|pdf|tif|tiff|djvu|gif|ogg|ogv|webm|mp4|mp3|wav)$/i;

// Ordered exact target queries for fuzzy / missed matches
const TARGET_FIXES = {
  'giza-grand-egyptian-museum': [{ t: 'wiki', l: 'en', q: 'Grand Egyptian Museum', exact: true }, { t: 'commons', q: 'Grand Egyptian Museum' }],
  'giza-abusir-pyramids': [{ t: 'wiki', l: 'en', q: 'Abusir', exact: true }, { t: 'commons', q: 'Abusir pyramid' }],
  'alexandria-kom-el-dikka': [{ t: 'commons', q: 'Kom el-Dikka amphitheatre' }, { t: 'commons', q: 'Kom el-Dikka Alexandria' }],
  'alexandria-sayed-darwish-theatre': [{ t: 'wiki', l: 'en', q: 'Alexandria Opera House', exact: true }, { t: 'commons', q: 'Sayed Darwish Theatre Alexandria' }],
  'cairo-old-cairo-religious-complex': [{ t: 'wiki', l: 'en', q: 'Coptic Cairo', exact: true }, { t: 'commons', q: 'Hanging Church Coptic Cairo' }],
  'cairo-saqqara-necropolis': [{ t: 'commons', q: 'Saqqara Djoser colonnade' }, { t: 'commons', q: 'Saqqara Egypt' }],
  'sharqia-abu-khalil-al-qabbani-mosque': [{ t: 'commons', q: 'Zagazig mosque Egypt' }, { t: 'commons', q: 'Zagazig Egypt' }],
  'dakahlia-ibn-luqman-house': [{ t: 'commons', q: 'Dar Ibn Luqman' }, { t: 'commons', q: 'Ibn Luqman Mansoura' }, { t: 'wiki', l: 'ar', q: 'دار ابن لقمان', exact: true }],
  'dakahlia-al-muwafi-mosque': [{ t: 'commons', q: 'Mansoura mosque Egypt' }, { t: 'wiki', l: 'ar', q: 'مسجد الموافي', exact: true }, { t: 'commons', q: 'Mansoura Egypt Nile' }],
  'beheira-qaitbay-citadel-in-rosetta': [{ t: 'commons', q: 'Qaitbay Rosetta' }, { t: 'commons', q: 'Qaitbay Rashid' }, { t: 'wiki', l: 'ar', q: 'قلعة قايتباي (رشيد)', exact: true }],
  'beheira-historic-rosetta': [{ t: 'commons', q: 'Rosetta Rashid Egypt house' }, { t: 'commons', q: 'Rashid Egypt Ottoman' }],
  'beheira-nile-islands-rosetta-branch': [{ t: 'commons', q: 'Rosetta branch Nile' }, { t: 'commons', q: 'Rashid Nile boat' }],
  'gharbia-el-sayed-el-badawi-mosque': [{ t: 'wiki', l: 'ar', q: 'مسجد السيد البدوي', exact: true }, { t: 'commons', q: 'Badawi Mosque Tanta' }],
  'monufia-anwar-sadat-house-mit-abu-el-kom': [{ t: 'commons', q: 'Mit Abu al-Kum' }, { t: 'wiki', l: 'ar', q: 'ميت أبو الكوم', exact: true }, { t: 'commons', q: 'Monufia Egypt' }],
  'damietta-historic-damietta': [{ t: 'commons', q: 'Damietta Egypt Nile' }, { t: 'commons', q: 'Damietta mosque' }],
  'damietta-lake-manzala-damietta-sector': [{ t: 'commons', q: 'Lake Manzala fishing boat' }, { t: 'commons', q: 'Manzala lake Egypt' }],
  'port-said-port-said-national-museum': [{ t: 'commons', q: 'Port Said National Museum' }, { t: 'commons', q: 'Port Said architecture' }],
  'port-said-el-nasr-museum-of-modern-art': [{ t: 'commons', q: 'Port Said Egypt museum' }, { t: 'commons', q: 'Port Said Suez Canal' }],
  'port-said-de-lesseps-statue-pedestal': [{ t: 'commons', q: 'Lesseps Port Said pedestal' }, { t: 'commons', q: 'De Lesseps Port Said' }],
  'port-said-old-port-said-lighthouse': [{ t: 'wiki', l: 'en', q: 'Port Said Lighthouse', exact: true }, { t: 'commons', q: 'Port Said Lighthouse' }],
  'port-said-ashtum-el-gamil-protectorate': [{ t: 'commons', q: 'Ashtum El-Gamil' }, { t: 'commons', q: 'Manzala birds Egypt' }],
  'ismailia-old-suez-canal-authority-building': [{ t: 'commons', q: 'Suez Canal Authority Ismailia' }, { t: 'commons', q: 'Ismailia building' }],
  'ismailia-ismailia-museum': [{ t: 'commons', q: 'Ismailia Museum' }, { t: 'wiki', l: 'ar', q: 'متحف الإسماعيلية', exact: true }],
  'suez-suez-national-museum': [{ t: 'commons', q: 'Suez National Museum' }, { t: 'wiki', l: 'ar', q: 'متحف السويس القومي', exact: true }],
  'suez-suez-victory-memorial': [{ t: 'commons', q: 'Suez monument Egypt' }, { t: 'commons', q: 'Suez Egypt sea' }],
  'north-sinai-arish-fortress': [{ t: 'commons', q: 'El Arish Egypt' }, { t: 'commons', q: 'Arish beach Sinai' }],
  'north-sinai-holy-family-route-north-sinai': [{ t: 'commons', q: 'North Sinai desert palm' }, { t: 'commons', q: 'Sinai desert road' }],
  'south-sinai-abu-galum-protected-area': [{ t: 'commons', q: 'Abu Galum' }, { t: 'wiki', l: 'ar', q: 'محمية أبو جالوم', exact: true }],
  'red-sea-northern-red-sea-islands': [{ t: 'commons', q: 'Giftun Island Hurghada' }, { t: 'commons', q: 'Mahmya Island Red Sea' }],
  'matruh-temple-of-ramesses-ii-at-umm-el-rakham': [{ t: 'commons', q: 'Zawiyet Umm el-Rakham' }, { t: 'commons', q: 'Umm el-Rakham' }],
  'matruh-temple-of-umm-ubayda': [{ t: 'commons', q: 'Umm Ubayda Siwa' }, { t: 'commons', q: 'Siwa temple ruins' }],
  'matruh-matrouh-museum': [{ t: 'commons', q: 'Marsa Matruh Egypt' }, { t: 'commons', q: 'Matrouh beach' }],
  'fayoum-lahun-pyramid': [{ t: 'wiki', l: 'en', q: 'Pyramid of Senusret II', exact: true }, { t: 'commons', q: 'Lahun pyramid' }],
  'beni-suef-wadi-sannur-cave-protectorate': [{ t: 'commons', q: 'Wadi Sannur' }, { t: 'wiki', l: 'ar', q: 'محمية كهف وادي سنور', exact: true }],
  'beni-suef-beni-suef-museum': [{ t: 'commons', q: 'Beni Suef Museum' }, { t: 'commons', q: 'Beni Suef Egypt' }],
  'beni-suef-ihnasya-el-medina-heracleopolis-magna': [{ t: 'wiki', l: 'en', q: 'Heracleopolis Magna', exact: true }, { t: 'commons', q: 'Heracleopolis Magna' }],
  'minya-monastery-of-the-virgin-mary-at-gabal-al-tayr': [{ t: 'commons', q: 'Gebel el-Teir' }, { t: 'wiki', l: 'ar', q: 'دير العذراء (جبل الطير)', exact: true }],
  'minya-mallawi-museum': [{ t: 'commons', q: 'Mallawi Museum' }, { t: 'wiki', l: 'ar', q: 'متحف ملوي', exact: true }],
  'asyut-deir-dronka': [{ t: 'commons', q: 'Dronka' }, { t: 'wiki', l: 'ar', q: 'دير درنكة', exact: true }],
  'asyut-assiut-national-museum': [{ t: 'commons', q: 'Asyut mosque Egypt' }, { t: 'commons', q: 'Asyut Egypt' }],
  'sohag-red-monastery': [{ t: 'wiki', l: 'en', q: 'Red Monastery', exact: true }, { t: 'commons', q: 'Red Monastery Sohag' }],
  'sohag-athribis-sohag': [{ t: 'commons', q: 'Athribis Sohag' }, { t: 'commons', q: 'Wannina temple' }],
  'sohag-sohag-national-museum': [{ t: 'commons', q: 'Sohag National Museum' }, { t: 'wiki', l: 'ar', q: 'متحف سوهاج القومي', exact: true }],
  'sohag-temple-of-ramesses-ii-at-abydos': [{ t: 'commons', q: 'Temple of Ramesses II Abydos' }, { t: 'commons', q: 'Abydos Ramesses II' }],
  'qena-monastery-of-anba-beshaba': [{ t: 'commons', q: 'Naqada church Egypt' }, { t: 'commons', q: 'Qena temple Egypt' }, { t: 'wiki', l: 'ar', q: 'نقادة', exact: true }],
  'luxor-mummification-museum': [{ t: 'wiki', l: 'en', q: 'Mummification Museum', exact: true }, { t: 'commons', q: 'Mummification Museum Luxor' }],
  'aswan-nubia-museum': [{ t: 'wiki', l: 'en', q: 'Nubian Museum', exact: true }, { t: 'commons', q: 'Nubian Museum Aswan' }],
  'aswan-crocodile-museum': [{ t: 'commons', q: 'Crocodile Museum Kom Ombo' }, { t: 'commons', q: 'Kom Ombo crocodile mummy' }],
  'new-valley-el-nadoura-temple': [{ t: 'commons', q: 'El-Nadoura' }, { t: 'commons', q: 'Kharga oasis temple' }, { t: 'wiki', l: 'ar', q: 'معبد الناضورة', exact: true }],
  'new-valley-qasr-el-zayyan': [{ t: 'commons', q: 'Qasr el-Zayan' }, { t: 'commons', q: 'Zayan Kharga' }, { t: 'commons', q: 'Kharga Oasis ruins' }],
  'new-valley-qasr-el-ghueita': [{ t: 'commons', q: 'Qasr el-Ghueita' }, { t: 'commons', q: 'Ghuwayta' }, { t: 'commons', q: 'Temple of Ghueita' }],
  'qalyubia-banha-museum': [{ t: 'commons', q: 'Banha Nile Egypt' }, { t: 'commons', q: 'Banha Egypt' }],
  'kafr-el-sheikh-kafr-el-sheikh-museum': [{ t: 'commons', q: 'Kafr el-Sheikh Museum' }, { t: 'wiki', l: 'ar', q: 'متحف كفر الشيخ', exact: true }],
};

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function isGoodTitle(t) { return t && !BAD_EXT_RE.test(t) && !BAD_TITLE_RE.test(t); }
function extFromCt(ct, url) {
  const l = (ct || '').toLowerCase();
  if (l.includes('jpeg') || l.includes('jpg')) return '.jpg';
  if (l.includes('png')) return '.png';
  if (l.includes('webp')) return '.webp';
  const u = (url || '').split('?')[0].toLowerCase();
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return '.jpg';
  if (u.endsWith('.png')) return '.png';
  if (u.endsWith('.webp')) return '.webp';
  return null;
}

async function fetchJson(url) {
  for (let i = 1; i <= 2; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
    if (r.status === 429) { await sleep(1200 * i); continue; }
    if (!r.ok) return null;
    return r.json();
  }
  return null;
}

async function tryWikiExact(lang, title) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&redirects=1&prop=pageimages&piprop=thumbnail|name&pithumbsize=960&format=json`;
  const d = await fetchJson(url);
  const pages = Object.values(d?.query?.pages || {});
  for (const p of pages) {
    if (p.missing || !p.thumbnail?.source) continue;
    if (!isGoodTitle(p.pageimage || p.thumbnail.source)) continue;
    if ((p.thumbnail.width || 0) < 320) continue;
    return { url: p.thumbnail.source, source: `${lang}.wikipedia:${p.title}` };
  }
  return null;
}

async function tryCommons(query, skipIndex = 0) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=12&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=960&format=json`;
  const d = await fetchJson(url);
  const pages = Object.values(d?.query?.pages || {});
  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  let skipped = 0;
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes((info.mime || '').toLowerCase())) continue;
    if (!isGoodTitle(p.title)) continue;
    const w = info.thumbwidth || info.width || 0;
    const h = info.thumbheight || info.height || 0;
    if (w < 380 || h < 240) continue;
    const ratio = w / Math.max(h, 1);
    if (ratio > 3.2 || ratio < 0.35) continue;
    if (skipped < skipIndex) { skipped++; continue; }
    return { url: info.thumburl || info.url, source: `commons:${p.title}` };
  }
  return null;
}

async function download(url, basePath) {
  for (let i = 1; i <= 2; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15000) });
    if (r.status === 429) { await sleep(1500 * i); continue; }
    if (!r.ok) return null;
    const ext = extFromCt(r.headers.get('content-type'), url);
    if (!ext) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 4000) return null;
    // remove older extension versions for this landmark slug
    for (const oldExt of ['.jpg', '.png', '.webp']) {
      const oldP = basePath + oldExt;
      if (oldExt !== ext && fs.existsSync(oldP)) fs.unlinkSync(oldP);
    }
    fs.writeFileSync(basePath + ext, buf);
    return { file: path.basename(basePath + ext), bytes: buf.length };
  }
  return null;
}

async function main() {
  const db = new DatabaseSync(DB_PATH);
  const manifest = fs.existsSync(MANIFEST_PATH) ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : {};
  const updateStmt = db.prepare('UPDATE landmarks SET image = ? WHERE id = ?');

  const entries = Object.entries(TARGET_FIXES);
  let fixed = 0;
  let failed = 0;
  let idx = 0;

  async function worker() {
    while (idx < entries.length) {
      const [id, rules] = entries[idx++];
      let hit = null;
      for (const r of rules) {
        try {
          hit = r.t === 'wiki' ? await tryWikiExact(r.l, r.q) : await tryCommons(r.q, r.skip || 0);
          if (hit) break;
        } catch {}
        await sleep(60);
      }
      if (!hit) {
        console.log(`[STILL_MISS] ${id}`);
        failed++;
        continue;
      }
      const slug = id.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 90);
      const dl = await download(hit.url, path.join(OUT_DIR, slug));
      if (!dl) {
        console.log(`[DL_FAIL] ${id} (${hit.source})`);
        failed++;
        continue;
      }
      const localUrl = `/assets/landmarks/${dl.file}`;
      updateStmt.run(localUrl, id);
      manifest[id] = { image: localUrl, source: hit.source, bytes: dl.bytes };
      fixed++;
      console.log(`[FIXED] ${id} -> ${dl.file} (${Math.round(dl.bytes / 1024)}KB, ${hit.source})`);
    }
  }

  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);

  // Double-check every single landmark in DB now has an existing local photo
  const all = db.prepare('SELECT id, name, image FROM landmarks ORDER BY rowid ASC').all();
  const stillMissing = [];
  for (const row of all) {
    if (!row.image || !fs.existsSync(path.resolve(process.cwd(), 'public', row.image.replace(/^\//, '')))) {
      stillMissing.push(row);
    }
  }
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(`\nFIXED: ${fixed}, FAILED_RULES: ${failed}, DB_TOTAL: ${all.length}, MISSING_IN_DB: ${stillMissing.length}`);
  if (stillMissing.length) console.log(stillMissing);
  db.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
