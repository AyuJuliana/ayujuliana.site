/**
 * Server portofolio
 * - Halaman publik  : http://localhost:3000
 * - Panel admin     : http://localhost:3000/admin
 * Data disimpan di data/db.json, gambar di public/uploads.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');

/* ---------- Konfigurasi (.env sederhana, tanpa library) ---------- */
loadEnv(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_DAYS = 7;
const DB_VERSION = 3;

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SEED_FILE = path.join(DATA_DIR, 'seed.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* Data versi sangat lama dicadangkan lalu diganti seed; versi 2 dimigrasi tanpa kehilangan isi */
if (fs.existsSync(DB_FILE)) {
  try {
    const old = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (!old.version || old.version < 2) {
      const backup = path.join(DATA_DIR, `db.backup-${Date.now()}.json`);
      fs.renameSync(DB_FILE, backup);
      console.log(`ℹ️  Data lama dicadangkan ke ${path.basename(backup)}`);
    }
  } catch { /* file rusak → dibuat ulang di bawah */ }
}
if (!fs.existsSync(DB_FILE)) fs.copyFileSync(SEED_FILE, DB_FILE);

if (!process.env.ADMIN_PASSWORD) {
  console.warn('\n⚠️  ADMIN_PASSWORD belum diatur. Memakai password bawaan "admin123".');
  console.warn('   Salin .env.example menjadi .env lalu ganti password-nya.\n');
}

/* ---------- Database JSON ---------- */
let db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
migrate();

/* Tambahkan fitur baru ke data lama tanpa menimpa isian kamu */
function migrate() {
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  let changed = false;
  if (db.version === 2) {
    const backup = path.join(DATA_DIR, `db.backup-v2-${Date.now()}.json`);
    fs.writeFileSync(backup, JSON.stringify(db, null, 2));
    db.roles ||= seed.roles;
    for (const col of ['projects', 'experiences', 'organizations', 'education', 'certifications', 'skills']) {
      for (const item of db[col] || []) {
        if (Array.isArray(item.roles)) continue;
        item.roles = (seed[col] || []).find(x => x.id === item.id)?.roles || [];
      }
    }
    db.version = 3;
    changed = true;
    console.log(`ℹ️  Data diperbarui ke versi 3 (cadangan: ${path.basename(backup)})`);
  }
  /* Teks antarmuka baru: isi kunci yang belum ada saja */
  db.ui ||= {};
  for (const [lang, dict] of Object.entries(seed.ui || {})) {
    db.ui[lang] ||= {};
    for (const [k, v] of Object.entries(dict)) {
      if (db.ui[lang][k] === undefined || db.ui[lang][k] === '') { if (db.ui[lang][k] !== v) { db.ui[lang][k] = v; changed = true; } }
    }
  }
  db.roles ||= [];
  if (changed) saveDb();
}

function saveDb() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

const id = () => crypto.randomBytes(6).toString('hex');
const LANG_RE = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/;
const langCodes = () => (db.settings?.languages || []).map(l => l.code);
const defaultLang = () => db.settings?.defaultLang || langCodes()[0] || 'en';

/* Skema field. Tipe "i18n" = teks per bahasa, mis. { id: "...", en: "..." } */
const SCHEMAS = {
  roles: {
    slug: 'slug', icon: 'string', name: 'i18n', headline: 'i18n', summary: 'i18n', cv: 'string'
  },
  projects: {
    roles: 'array', title: 'string', category: 'i18n', year: 'string', org: 'string', description: 'i18n',
    team: 'i18n', image: 'string', images: 'array', url: 'string', repo: 'string', tags: 'array',
    featured: 'boolean', collaboration: 'boolean'
  },
  experiences: {
    roles: 'array', role: 'string', company: 'string', location: 'string', start: 'string',
    end: 'string', current: 'boolean', description: 'i18n'
  },
  organizations: {
    roles: 'array', role: 'i18n', company: 'string', start: 'string', end: 'string', description: 'i18n'
  },
  education: {
    roles: 'array', degree: 'i18n', school: 'string', gpa: 'string', start: 'string', end: 'string', description: 'i18n'
  },
  certifications: {
    roles: 'array', kind: 'string', name: 'i18n', issuer: 'string', date: 'string', url: 'string', image: 'string'
  },
  skills: { roles: 'array', name: 'string', group: 'i18n' }
};

const PROFILE_SCHEMA = {
  name: 'string', heroName: 'string', role: 'i18n', roles: 'array', tagline: 'i18n', about: 'i18n',
  location: 'i18n', timezone: 'string', email: 'string', phone: 'string', avatar: 'string',
  aboutPhoto: 'string', heroPhoto: 'boolean',
  resume: 'string', available: 'boolean', socials: 'socials', stats: 'stats'
};

const FONTS = ['Syne', 'Unbounded', 'Space Grotesk', 'Bricolage Grotesque', 'Playfair Display', 'Archivo'];
const SECTIONS = ['marquee', 'about', 'work', 'experience', 'organizations', 'education', 'certifications', 'skills', 'contact'];

function cleanI18n(v) {
  if (typeof v === 'string') return { [defaultLang()]: v.trim().slice(0, 5000) };
  const out = {};
  if (v && typeof v === 'object') {
    for (const [k, val] of Object.entries(v)) {
      if (LANG_RE.test(k)) out[k] = String(val ?? '').trim().slice(0, 5000);
    }
  }
  return out;
}

function clean(input, schema) {
  const out = {};
  for (const [key, type] of Object.entries(schema)) {
    if (!(key in input)) continue;
    const v = input[key];
    if (type === 'string') out[key] = String(v ?? '').trim().slice(0, 5000);
    else if (type === 'boolean') out[key] = Boolean(v);
    else if (type === 'slug') out[key] = String(v ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    else if (type === 'i18n') out[key] = cleanI18n(v);
    else if (type === 'array') {
      const arr = Array.isArray(v) ? v : String(v || '').split(',');
      out[key] = arr.map(s => String(s).trim()).filter(Boolean).slice(0, 30);
    } else if (type === 'socials') {
      out[key] = (Array.isArray(v) ? v : [])
        .map(s => ({ label: String(s.label || '').trim(), url: String(s.url || '').trim() }))
        .filter(s => s.label && s.url).slice(0, 12);
    } else if (type === 'stats') {
      out[key] = (Array.isArray(v) ? v : [])
        .map(s => ({ value: String(s.value || '').trim(), label: cleanI18n(s.label) }))
        .filter(s => s.value).slice(0, 6);
    }
  }
  return out;
}

const isColor = c => /^#[0-9a-f]{6}$/i.test(String(c || ''));

function cleanSettings(input) {
  const cur = db.settings || {};
  const out = { ...cur };
  if (Array.isArray(input.languages)) {
    const seen = new Set();
    const langs = input.languages
      .map(l => ({ code: String(l.code || '').trim(), label: String(l.label || '').trim().slice(0, 40) }))
      .filter(l => LANG_RE.test(l.code) && l.label && !seen.has(l.code) && seen.add(l.code))
      .slice(0, 10);
    if (langs.length) out.languages = langs;
  }
  if (input.defaultLang && (out.languages || []).some(l => l.code === input.defaultLang)) out.defaultLang = input.defaultLang;
  if (!(out.languages || []).some(l => l.code === out.defaultLang)) out.defaultLang = out.languages[0].code;
  if (input.theme && typeof input.theme === 'object') {
    out.theme = { ...(cur.theme || {}) };
    for (const k of ['purple', 'purpleDeep', 'green', 'bg']) if (isColor(input.theme[k])) out.theme[k] = input.theme[k];
  }
  if (FONTS.includes(input.font)) out.font = input.font;
  if (input.sections && typeof input.sections === 'object') {
    out.sections = {};
    for (const s of SECTIONS) out.sections[s] = input.sections[s] !== false;
  }
  return out;
}

/* ---------- Autentikasi admin (cookie bertanda tangan HMAC) ---------- */
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    return payload.exp > Date.now() ? payload : null;
  } catch { return null; }
}

function getCookie(req, name) {
  const raw = req.headers.cookie || '';
  const match = raw.split(';').map(c => c.trim()).find(c => c.startsWith(name + '='));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

function requireAdmin(req, res, next) {
  if (verify(getCookie(req, 'pf_admin'))) return next();
  res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
}

function samePassword(input) {
  const a = crypto.createHash('sha256').update(String(input)).digest();
  const b = crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

/* Batas percobaan login: 5 gagal / 15 menit per IP */
const attempts = new Map();
function tooManyAttempts(ip) {
  const rec = attempts.get(ip);
  if (!rec) return false;
  if (Date.now() - rec.first > 15 * 60 * 1000) { attempts.delete(ip); return false; }
  return rec.count >= 5;
}
function recordFail(ip) {
  const rec = attempts.get(ip) || { count: 0, first: Date.now() };
  rec.count++;
  attempts.set(ip, rec);
}

/* ---------- Upload gambar ---------- */
const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${id()}${ALLOWED[file.mimetype]}`)
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, Boolean(ALLOWED[file.mimetype]))
});

/* ---------- Aplikasi ---------- */
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

/* API publik */
app.get('/api/portfolio', (req, res) => {
  const { messages, ...publicData } = db;
  res.json(publicData);
});

app.post('/api/contact', (req, res) => {
  if (req.body.website) return res.json({ ok: true }); // jebakan bot spam
  const name = String(req.body.name || '').trim().slice(0, 120);
  const email = String(req.body.email || '').trim().slice(0, 200);
  const message = String(req.body.message || '').trim().slice(0, 3000);
  if (!name || !message || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Nama, email yang valid, dan pesan wajib diisi.' });
  }
  db.messages = db.messages || [];
  db.messages.unshift({ id: id(), name, email, message, read: false, date: new Date().toISOString() });
  db.messages = db.messages.slice(0, 500);
  saveDb();
  res.json({ ok: true });
});

/* Login / logout */
app.post('/api/login', (req, res) => {
  const ip = req.ip;
  if (tooManyAttempts(ip)) return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' });
  if (!samePassword(req.body.password || '')) {
    recordFail(ip);
    return res.status(401).json({ error: 'Password salah.' });
  }
  attempts.delete(ip);
  const token = sign({ role: 'admin', exp: Date.now() + SESSION_DAYS * 864e5 });
  res.setHeader('Set-Cookie',
    `pf_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}`);
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'pf_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => res.json({ admin: Boolean(verify(getCookie(req, 'pf_admin'))) }));

/* API admin */
const admin = express.Router();
admin.use(requireAdmin);

admin.get('/data', (req, res) => res.json({ ...db, meta: { fonts: FONTS, sections: SECTIONS } }));

admin.put('/profile', (req, res) => {
  db.profile = { ...db.profile, ...clean(req.body, PROFILE_SCHEMA) };
  saveDb();
  res.json(db.profile);
});

admin.put('/settings', (req, res) => {
  db.settings = cleanSettings(req.body || {});
  saveDb();
  res.json(db.settings);
});

/* Teks antarmuka: { id: { key: "teks" }, en: { ... } } */
admin.put('/ui', (req, res) => {
  const out = {};
  for (const [lang, dict] of Object.entries(req.body || {})) {
    if (!LANG_RE.test(lang) || typeof dict !== 'object') continue;
    out[lang] = {};
    for (const [k, v] of Object.entries(dict)) {
      if (/^[a-z0-9_]{1,40}$/.test(k)) out[lang][k] = String(v ?? '').slice(0, 300);
    }
  }
  db.ui = out;
  saveDb();
  res.json(db.ui);
});

/* Upload dokumen (PDF CV) */
const uploadDoc = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${id()}.pdf`)
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype === 'application/pdf')
});
admin.post('/upload-doc', uploadDoc.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File harus berupa PDF, maks. 10 MB.' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

admin.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File harus berupa gambar (JPG, PNG, WEBP, GIF, AVIF) maks. 10 MB.' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

admin.get('/messages', (req, res) => res.json(db.messages || []));
admin.patch('/messages/:id', (req, res) => {
  const msg = (db.messages || []).find(m => m.id === req.params.id);
  if (!msg) return res.status(404).json({ error: 'Pesan tidak ditemukan.' });
  msg.read = Boolean(req.body.read);
  saveDb();
  res.json(msg);
});
admin.delete('/messages/:id', (req, res) => {
  db.messages = (db.messages || []).filter(m => m.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

function collection(req, res, next) {
  if (!SCHEMAS[req.params.col]) return res.status(404).json({ error: 'Koleksi tidak dikenal.' });
  db[req.params.col] = db[req.params.col] || [];
  next();
}

admin.post('/:col', collection, (req, res) => {
  const item = { id: id(), ...clean(req.body, SCHEMAS[req.params.col]) };
  if (req.query.position === 'end') db[req.params.col].push(item);
  else db[req.params.col].unshift(item);
  saveDb();
  res.status(201).json(item);
});

admin.put('/:col/reorder', collection, (req, res) => {
  const order = Array.isArray(req.body.ids) ? req.body.ids : [];
  const list = db[req.params.col];
  list.sort((a, b) => {
    const ia = order.indexOf(a.id), ib = order.indexOf(b.id);
    return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
  });
  saveDb();
  res.json(list);
});

admin.put('/:col/:id', collection, (req, res) => {
  const list = db[req.params.col];
  const i = list.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Data tidak ditemukan.' });
  list[i] = { ...list[i], ...clean(req.body, SCHEMAS[req.params.col]) };
  saveDb();
  res.json(list[i]);
});

admin.delete('/:col/:id', collection, (req, res) => {
  db[req.params.col] = db[req.params.col].filter(x => x.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

app.use('/api/admin', admin);

/* File statis */
app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));
app.get('/cv', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'cv.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin', 'index.html')));

app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
app.use((err, req, res, next) => {
  console.error(err);
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 10 MB.' : 'Terjadi kesalahan di server.';
  res.status(err.code === 'LIMIT_FILE_SIZE' ? 400 : 500).json({ error: msg });
});

app.listen(PORT, () => {
  console.log(`\n✨ Portofolio berjalan`);
  console.log(`   Publik : http://localhost:${PORT}`);
  console.log(`   Admin  : http://localhost:${PORT}/admin\n`);
});

/* ---------- Util ---------- */
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}
