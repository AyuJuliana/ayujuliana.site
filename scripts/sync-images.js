/* Sinkronkan foto proyek: semua gambar di public/images/projects/<id>/ otomatis masuk ke
   "images" proyek itu di public/data/portfolio.json (urut angka: 1, 2, 3, ... 10).
   Dijalankan otomatis oleh `npm run dev` / `npm start`, atau manual: `npm run sync-images`. */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'public');
const file = path.join(root, 'data', 'portfolio.json');
const IMG = /\.(jpe?g|png|webp|gif|avif)$/i;
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

const raw = fs.readFileSync(file, 'utf8');
const data = JSON.parse(raw);
let changed = 0;

for (const p of data.projects || []) {
  const dir = path.join(root, 'images', 'projects', String(p.id).replace(/^p-/, ''));
  if (!fs.existsSync(dir)) continue;
  const files = fs.readdirSync(dir).filter(f => IMG.test(f)).sort(natural);
  const external = (p.images || []).filter(f => f.includes('/'));   // path/URL lengkap dibiarkan
  const next = [...external, ...files];
  if (JSON.stringify(next) !== JSON.stringify(p.images || [])) {
    console.log(`📷 ${p.title}: ${(p.images || []).length} → ${next.length} foto`);
    p.images = next;
    changed++;
  }
}

if (changed) {
  const indent = /\n( +)"/.exec(raw)?.[1].length || 2;
  fs.writeFileSync(file, JSON.stringify(data, null, indent) + (raw.endsWith('\n') ? '\n' : ''));
}
