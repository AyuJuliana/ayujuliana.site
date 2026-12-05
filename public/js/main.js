/* =========================================================
   Portofolio — interaksi halaman publik (multi-bahasa + role)
   ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u = '') => { const v = String(u).trim(); return v && (/^(https?:|mailto:|tel:)/i.test(v) || !/^[a-z][\w+.-]*:/i.test(v)) ? v : ''; };
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PALETTES = [
    ['#5b21b6', '#8b5cf6', '#b4f461'],
    ['#14532d', '#3ddc84', '#8b5cf6'],
    ['#2e1065', '#7c3aed', '#3ddc84'],
    ['#1a2e05', '#84cc16', '#c9b8ff'],
    ['#3b0764', '#a855f7', '#b4f461']
  ];
  const FONT_URL = {
    'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@500;600;700;800',
    'Syne': 'Syne:wght@500;600;700;800',
    'Unbounded': 'Unbounded:wght@500;600;700;800',
    'Space Grotesk': 'Space+Grotesk:wght@500;600;700',
    'Bricolage Grotesque': 'Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800',
    'Playfair Display': 'Playfair+Display:wght@500;600;700;800',
    'Archivo': 'Archivo:wght@500;600;700;800;900'
  };

  /* ---------- State ---------- */
  let data = null;
  let lang = 'en';
  let role = null;            // null = semua bidang (general)
  let firstRender = true;
  let projects = [];          // proyek sesuai urutan tampil
  let activeFilter = '';
  const expanded = {};        // bagian yang "tampilkan lainnya" sedang terbuka

  const tr = v => {
    if (v == null) return '';
    if (typeof v !== 'object') return String(v);
    const def = data.settings?.defaultLang;
    return v[lang] || v[def] || v.en || Object.values(v).find(Boolean) || '';
  };
  const ui = key => {
    const d = data.ui || {};
    return d[lang]?.[key] || d[data.settings?.defaultLang]?.[key] || d.en?.[key] || '';
  };
  const fmtMonth = v => {
    const m = /^(\d{4})-(\d{2})$/.exec(v || '');
    if (!m) return v || '';
    try { return new Intl.DateTimeFormat(lang, { month: 'short', year: 'numeric' }).format(new Date(+m[1], +m[2] - 1, 1)); }
    catch { return v; }
  };

  /* Item relevan untuk role aktif? (tanpa tag = relevan untuk semua) */
  const fits = item => !role || !item.roles?.length || item.roles.includes(role.id);
  /* Pisah: relevan dulu, lainnya disembunyikan. Kalau tak ada yang relevan, tampilkan semua. */
  function split(list) {
    if (!role) return { main: list, rest: [] };
    const main = list.filter(fits), rest = list.filter(x => !fits(x));
    return main.length ? { main, rest } : { main: list, rest: [] };
  }

  /* Ikon garis sederhana (hero & keahlian) */
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>',
    ai: svg('<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9.5 10.5h5v3h-5zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'),
    code: svg('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'),
    qa: svg('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12.2 2.2 2.2 4.4-4.6"/>'),
    design: svg('<path d="M4 20l4.2-1.1L19.5 7.6a2.1 2.1 0 0 0-3-3L5.1 15.8 4 20Z"/><path d="m14.5 6.5 3 3"/>'),
    lang: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    spark: svg('<path d="M12 3c.8 5 3.9 8.1 9 9-5.1.9-8.2 4-9 9-.8-5-3.9-8.1-9-9 5.1-.9 8.2-4 9-9Z"/>')
  };
  const iconKey = label => /git\s*hub/i.test(label) ? 'github' : /linked\s*in/i.test(label) ? 'linkedin' : '';
  const skillIcon = g => /data|ai|machine|ml/i.test(g) ? 'ai' : /software|engineer|program|develop/i.test(g) ? 'code'
    : /quality|qa|test/i.test(g) ? 'qa' : /design|tool/i.test(g) ? 'design' : /lang|bahasa/i.test(g) ? 'lang' : 'spark';

  /* Halaman detail proyek: /project/<id>?lang=..&role=.. */
  const projectHref = pr => {
    const q = new URLSearchParams();
    if (lang) q.set('lang', lang);
    if (role) q.set('role', role.slug || role.id);
    q.set('id', pr.id);
    return `project.html?${q}`;
  };
  const coverOf = item => item.image || (item.images || [])[0] || '';
  const media = (item, i) => {
    const src = coverOf(item);
    if (src) return `<img src="${esc(src)}" alt="${esc(item.title || '')}" loading="lazy">`;
    const [c1, c2, c3] = PALETTES[i % PALETTES.length];
    const initial = esc((item.title || '?').trim().charAt(0).toUpperCase());
    return `<div class="ph" style="--c1:${c1};--c2:${c2};--c3:${c3}"><b>${initial}</b></div>`;
  };

  /* ---------- Loader (penuh hanya pada kunjungan pertama per sesi) ---------- */
  let seen = false;
  try { seen = sessionStorage.getItem('pf_seen') === '1'; sessionStorage.setItem('pf_seen', '1'); } catch {}
  let progress = 0, target = 30;
  const countEl = $('#loaderCount'), barEl = $('#loaderBar');
  const tick = setInterval(() => {
    progress += Math.max(seen ? 8 : 2, (target - progress) * (seen ? 0.4 : 0.18));
    if (progress > target) progress = target;
    countEl.textContent = Math.round(progress);
    barEl.style.width = progress + '%';
    if (progress >= 100) {
      clearInterval(tick);
      setTimeout(() => { document.body.classList.replace('is-loading', 'is-loaded'); startRoles(); }, seen ? 0 : 180);
    }
  }, 24);
  if (seen) document.body.classList.add('is-quick');

  /* Nama file saja ("1.png") → folder foto proyek: images/projects/<id>/1.png */
  const withPhotos = d => {
    const at = (dir, f) => f && !f.includes('/') ? `${dir}/${f}` : f;
    (d.projects || []).forEach(p => {
      const dir = `images/projects/${String(p.id).replace(/^p-/, '')}`;
      p.image = at(dir, p.image);
      p.images = (p.images || []).map(f => at(dir, f));
    });
    const withEntryPhotos = (list, folder, prefix) => (list || []).forEach(o => {
      const dir = `images/${folder}/${String(o.id).replace(prefix, '')}`;
      o.photos = (o.images || []).map(x => typeof x === 'string' ? { src: at(dir, x) } : { src: at(dir, x.file), caption: x.caption });
      o.images = o.photos.map(x => x.src);
      o.logo = at(dir, o.logo);
    });
    withEntryPhotos(d.organizations, 'organizations', /^o-/);
    withEntryPhotos(d.experiences, 'experiences', /^e-/);
    withEntryPhotos(d.education, 'education', /^ed-/);
    const pr = d.profile || {};
    pr.avatar = at('images', pr.avatar);
    pr.aboutPhoto = at('images', pr.aboutPhoto);
    pr.cutout = at('images', pr.cutout);
    pr.icon = at('images', pr.icon);
    pr.icon2 = at('images', pr.icon2);
    pr.heroPhoto = at('images', pr.heroPhoto);
    if (window.navIcon) window.navIcon(pr.icon, pr.icon2);
    return d;
  };

  fetch('data/portfolio.json', { cache: 'no-cache' }).then(r => r.json()).then(json => {
    data = withPhotos(json);
    applyTheme(data.settings || {});
    lang = pickLang();
    role = pickRole();
    target = 70;
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    return fonts.then(() => { render(); target = 100; });
  }).catch(err => { console.error(err); target = 100; });

  function pickLang() {
    const codes = (data.settings?.languages || []).map(l => l.code);
    const fromUrl = new URLSearchParams(location.search).get('lang');
    let saved = null;
    try { saved = localStorage.getItem('pf_lang'); } catch {}
    return [fromUrl, saved, data.settings?.defaultLang, codes[0], 'en'].find(c => c && (codes.includes(c) || !codes.length));
  }
  function pickRole() {
    const q = new URLSearchParams(location.search).get('role');
    return (data.roles || []).find(r => q && (r.slug === q || r.id === q)) || null;
  }

  function setUrlParam(k, v) {
    const url = new URL(location.href);
    if (v) url.searchParams.set(k, v); else url.searchParams.delete(k);
    history.replaceState(null, '', url);
  }

  function setLang(code) {
    if (code === lang) return;
    lang = code;
    try { localStorage.setItem('pf_lang', code); } catch {}
    setUrlParam('lang', code);
    render();
  }

  function setRole(id) {
    const next = (data.roles || []).find(r => r.id === id) || null;
    if ((next && next.id) === (role && role.id)) return;
    role = next;
    Object.keys(expanded).forEach(k => delete expanded[k]);
    activeFilter = '';
    setUrlParam('role', role ? (role.slug || role.id) : '');
    document.body.classList.add('is-switching');
    setTimeout(() => {
      render();
      document.body.classList.remove('is-switching');
      showToast(`${role ? role.icon + ' ' + tr(role.name) : ui('role_general')}`);
    }, reduceMotion ? 0 : 160);
  }

  /* ---------- Tema (warna & font dari admin) ---------- */
  function applyTheme(s) {
    const t = s.theme || {};
    const root = document.documentElement.style;
    if (t.purple) root.setProperty('--purple', t.purple);
    if (t.purpleDeep) root.setProperty('--purple-deep', t.purpleDeep);
    if (t.green) root.setProperty('--green', t.green);
    if (t.bg) { root.setProperty('--bg', t.bg); $('meta[name=theme-color]').content = t.bg; }
    /* font dikunci: hanya Instrument Serif + DM Sans (pengaturan font admin diabaikan) */
  }

  /* ---------- Render semua (dipanggil ulang saat ganti bahasa / role) ---------- */
  function render() {
    const p = data.profile || {};
    const sec = data.settings?.sections || {};
    document.documentElement.lang = lang;

    const shown = k => sec[k] !== false;
    $('#marqueeWrap').hidden = !shown('marquee');
    ['about', 'work', 'certifications', 'skills', 'contact'].forEach(k => {
      const el = document.getElementById(k);
      if (el) el.hidden = !shown(k);
    });
    $$('[data-section]').forEach(a => { a.hidden = !shown(a.dataset.section); });

    $$('[data-i18n]').forEach(el => { el.textContent = ui(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = ui(el.dataset.i18nPh); });
    $('#scrollText').textContent = ui('hero_scroll');

    const headline = role ? (tr(role.headline) || tr(role.name)) : tr(p.role);
    const display = { name: p.name, heroName: p.heroName || p.name, role: headline, tagline: tr(p.tagline), location: tr(p.location) };
    $$('[data-bind]').forEach(el => { el.textContent = display[el.dataset.bind] || ''; });
    document.title = `${display.tabName || 'Ayu Juliana'} — ${headline || ui('hero_portfolio')}`;
    $('#year').textContent = $('#footYear').textContent = new Date().getFullYear();

    const status = $('#navStatus');
    status.classList.toggle('is-off', !p.available);
    $('span', status).textContent = ui(p.available ? 'status_available' : 'status_busy');

    renderLangSwitch();
    renderRoleSwitch();
    renderHero(p);
    renderAbout(p);
    renderProjects(data.projects || []);
    renderExperience(shown);
    renderCerts(data.certifications || []);
    renderSkills(data.skills || []);
    renderContact(p);
    startClock(p.timezone);

    if (firstRender) {
      initReveal();
      firstRender = false;
    } else {
      $$('.reveal').forEach(el => el.classList.add('is-in'));
      fitHero();
    }
    updateAboutWords();
    updateSpy();
  }

  function renderLangSwitch() {
    const langs = data.settings?.languages || [];
    $$('[data-lang-switch]').forEach(box => {
      box.hidden = langs.length < 2;
      box.innerHTML = langs.map(l =>
        `<button type="button" class="${l.code === lang ? 'is-active' : ''}" data-lang="${esc(l.code)}" title="${esc(l.label)}" aria-pressed="${l.code === lang}">${esc(l.code)}</button>`).join('');
    });
  }

  function renderRoleSwitch() {
    const roles = data.roles || [];
    const opts = [{ id: '', icon: '•', label: ui('role_general') }, ...roles.map(r => ({ id: r.id, icon: r.icon || '•', label: tr(r.name) }))];
    $$('[data-role-switch]').forEach(box => {
      box.innerHTML = opts.map(o => {
        const on = (role ? role.id : '') === o.id;
        return `<button type="button" class="${on ? 'is-active' : ''}" data-role="${esc(o.id)}" aria-pressed="${on}"><i aria-hidden="true">${esc(o.icon)}</i><span>${esc(o.label)}</span></button>`;
      }).join('');
    });
    $('#rolebar').hidden = !roles.length;
    $('#dock').hidden = !roles.length;
    document.body.classList.toggle('has-role', Boolean(role));
  }

  document.addEventListener('click', e => {
    const l = e.target.closest('[data-lang]');
    if (l) setLang(l.dataset.lang);
    const r = e.target.closest('[data-role]');
    if (r) setRole(r.dataset.role);
  });

  /* ---------- Hero ---------- */
  function renderHero(p) {
    const full = (p.heroName || p.name || 'Portfolio').trim();
    const parts = full.split(/\s+/);
    const cut = Math.ceil(parts.length / 2);
    const first = parts.length > 1 ? parts.slice(0, cut).join(' ') : parts[0];
    const last = parts.length > 1 ? parts.slice(cut).join(' ') : '';
    const title = $('#heroTitle');
    title.setAttribute('aria-label', full);
    const lines = $$('.hero__line', title);
    if (title.dataset.name !== full) {
      title.dataset.name = full;
      [first, last].forEach((text, li) => {
        lines[li].innerHTML = [...text].map((ch, i) =>
          `<span class="char" style="transition-delay:${(0.3 + li * 0.1 + i * 0.03).toFixed(3)}s">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`
        ).join('');
        lines[li].setAttribute('aria-hidden', 'true');
      });
      addEventListener('resize', fitHero);
      if (document.fonts) document.fonts.ready.then(fitHero);
    }

    // Foto di hero
    const hp = $('#heroPhoto');
    if (hp) hp.hidden = !p.heroPhoto;
    if (p.heroPhoto && !hp.firstElementChild) hp.innerHTML = `<img src="${esc(p.heroPhoto)}" alt="${esc(p.name || '')}"><span class="hero__sticker" aria-hidden="true">✦</span>`;

    // LinkedIn & GitHub sebagai tombol ikon di samping tombol CV
    $('#heroSocials').innerHTML = (p.socials || []).filter(x => safeUrl(x.url) && ICONS[iconKey(x.label)]).map(x =>
      `<a class="hero__social" href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${esc(x.label)}" title="${esc(x.label)}" data-cursor>${ICONS[iconKey(x.label)]}</a>`).join('');
    fitHero();

    const cv = cvUrl();
    $('#heroCv').href = cv;

    $$('.hero__intro, .hero__info, .hero__scroll, .hero__meta, .rolebar').forEach((el, i) => {
      el.classList.add('fade-up');
      el.style.transitionDelay = (0.75 + i * 0.08) + 's';
    });
  }

  /* CV: file/link khusus role → link CV umum → CV otomatis */
  function cvUrl() {
    const auto = `cv.html?lang=${encodeURIComponent(lang)}${role ? `&role=${encodeURIComponent(role.slug || role.id)}` : ''}`;
    if (role) return safeUrl(role.cv) || auto;
    return safeUrl(data.profile?.resume) || auto;
  }

  let roleIndex = 0, roleTimer = null;
  function startRoles() {
    if (roleTimer || reduceMotion) return;
    roleTimer = setInterval(() => {
      const items = $$('#rolesBox .role');
      if (items.length < 2) return;
      const cur = items[roleIndex % items.length];
      roleIndex = (roleIndex + 1) % items.length;
      const next = items[roleIndex];
      cur.classList.remove('is-on'); cur.classList.add('is-out');
      next.classList.remove('is-out'); next.classList.add('is-on');
      setTimeout(() => cur.classList.remove('is-out'), 700);
    }, 2400);
  }

  function fitHero() {
    const title = $('#heroTitle');
    const lines = $$('.hero__line', title);
    title.style.fontSize = '100px';
    const avail = title.clientWidth;
    let widest = 0;
    lines.forEach(l => {
      if (!l.children.length) return;
      const pad = parseFloat(getComputedStyle(l).paddingLeft) || 0;
      const w = [...l.children].reduce((s, c) => s + c.getBoundingClientRect().width, 0) + pad;
      widest = Math.max(widest, w);
    });
    if (!widest) return;
    const maxByHeight = innerHeight * (innerWidth < 640 ? 0.12 : 0.16);
    const maxPx = innerWidth < 640 ? 96 : 168;
    title.style.fontSize = Math.min((avail / widest) * 100 * 0.98, maxByHeight, maxPx) + 'px';
    placeBuddy();
  }

  /* Foto kecil yang menggantung di samping nama besar — bisa ditarik kiri-kanan */
  function placeBuddy() {
    const title = $('#heroTitle');
    const src = data?.profile?.icon2;
    const first = $('.hero__line', title);
    const last = first && first.lastElementChild;
    let b = $('#heroBuddy');
    if (!src || !last) { if (b) b.hidden = true; return; }
    if (!b) {
      b = document.createElement('i');
      b.id = 'heroBuddy'; b.className = 'hero__buddy'; b.setAttribute('aria-hidden', 'true');
      b.innerHTML = `<img src="${esc(src)}" alt="" draggable="false"><span class="hero__snack">🍿</span>`;
      title.appendChild(b);
      if (window.swingify) window.swingify(b);
    }
    b.hidden = false;
    const fs = parseFloat(getComputedStyle(title).fontSize) || 80;
    const tr_ = title.getBoundingClientRect();
    const right = el => el.getBoundingClientRect().right - tr_.left;
    const lines = [...title.querySelectorAll('.hero__line')].map(l => l.lastElementChild).filter(Boolean);
    const nameRight = Math.max(...lines.map(right));       // sisi kanan seluruh nama
    const roleEl = document.querySelector('.hero__meta > span:last-child');
    const rr = roleEl ? roleEl.getBoundingClientRect() : null;
    // selalu menggantung tepat di tengah tulisan peran
    const cx = rr ? (rr.left + rr.right) / 2 - tr_.left : title.clientWidth / 2;
    const roleBottom = rr ? rr.bottom - tr_.top : -fs;      // relatif terhadap atas judul
    let size = Math.min(fs * 1.5, 300), top, str;
    const sideRoom = cx - nameRight - fs * 0.3;            // ruang di kiri tengah-foto sampai nama
    if (sideRoom >= size / 2) {
      // layar lebar: foto di kanan nama, sejajar tengah judul
      top = Math.max(fs * 0.2, (tr_.height - size) / 2);
      str = Math.max(34, top - roleBottom - 10);
    } else {
      // layar sempit: foto menggantung di ruang antara tulisan peran dan nama
      const gap = -roleBottom;                              // jarak vertikal peran → atas judul
      str = Math.min(70, Math.max(30, gap * 0.28));
      size = Math.max(48, Math.min(size, gap - str - 24, title.clientWidth * 0.4));
      top = roleBottom + str + 10;
    }
    b.style.setProperty('--s', size.toFixed(1) + 'px');
    b.style.setProperty('--str', str.toFixed(1) + 'px');
    b.style.left = (cx - size / 2).toFixed(1) + 'px';
    b.style.top = top.toFixed(1) + 'px';
  }

  /* ---------- Tentang ---------- */
  // Memoji beranimasi: berkedip + senyum memperlihatkan gigi. Koordinat SVG = piksel foto (665×821).
  // Bentuk mulut/gigi: tepi atas mengikuti garis bibir; tepi bawah = tepi atas (tertutup) → turun (terbuka).
  const MOUTH_TOP = '250 360 C268 380 300 394 335 395 C358 396 375 391 385 384';
  const MOUTH_SHUT = '375 391 358 396 335 395 C300 394 268 380 250 360 Z';
  const MOUTH_OPEN = '377 398 358 409 335 409 C300 409 268 388 250 360 Z';
  const TEETH_TOP = '270 377 C284 389 308 395 335 396 C354 397 367 394 374 390';
  const TEETH_SHUT = '367 394 354 397 335 396 C308 395 284 389 270 377 Z';
  const TEETH_OPEN = '369 400 354 406 335 406 C306 406 280 393 270 377 Z';
  const smile = (top, shut, open) => {
    const d = b => `M${top} C${b}`;
    return `d="${d(shut)}"><animate attributeName="d" dur="7s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.30;.38;.78;.86;1"
      keySplines=".4 0 .2 1;.4 0 .2 1;0 0 1 1;.4 0 .2 1;0 0 1 1" values="${[shut, shut, open, open, shut, shut].map(d).join(';')}"/>`;
  };
  const MEMOJI_SVG = `<svg class="memoji__fx" viewBox="0 0 665 821" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="mjTeeth" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d9cdc4"/><stop offset=".3" stop-color="#fffdf9"/><stop offset="1" stop-color="#f0e8de"/>
      </linearGradient>
      <linearGradient id="mjMouth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f2224"/><stop offset="1" stop-color="#7a3a37"/></linearGradient>
      <filter id="mjSoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.8"/></filter>
      <clipPath id="mjClip"><path ${smile(TEETH_TOP, TEETH_SHUT, TEETH_OPEN)}</path></clipPath>
    </defs>
    <g transform="rotate(19 260 269)"><g class="mj-eye">
      <ellipse class="mj-lid" cx="260" cy="268" rx="47" ry="26" filter="url(#mjSoft)"/>
      <path class="mj-lash" d="M222 270 Q260 290 298 270"/>
    </g></g>
    <g transform="rotate(5 406 300)"><g class="mj-eye">
      <ellipse class="mj-lid" cx="406" cy="299" rx="44" ry="27" filter="url(#mjSoft)"/>
      <path class="mj-lash" d="M368 300 Q406 320 444 300"/>
    </g></g>
    <path fill="url(#mjMouth)" ${smile(MOUTH_TOP, MOUTH_SHUT, MOUTH_OPEN)}</path>
    <path fill="url(#mjTeeth)" ${smile(TEETH_TOP, TEETH_SHUT, TEETH_OPEN)}</path>
    <g class="mj-gaps" clip-path="url(#mjClip)"><path d="M293 372 L297 412 M314 380 L316 412 M335 384 L335 412 M356 384 L354 412"/></g>
  </svg>`;
  // warna kelopak = warna kulit di atas tiap mata (diambil dari foto), supaya menyatu
  function tintLids(av) {
    const img = av.querySelector('img');
    const paint = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = img.naturalWidth; cv.height = img.naturalHeight;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        const k = img.naturalWidth / 665;
        const lids = av.querySelectorAll('.mj-lid');
        [[257, 233], [407, 268]].forEach(([x, y], i) => {
          const d = ctx.getImageData(Math.round(x * k) - 2, Math.round(y * k) - 2, 5, 5).data;
          let r = 0, g = 0, b = 0;
          for (let j = 0; j < d.length; j += 4) { r += d[j]; g += d[j + 1]; b += d[j + 2]; }
          const n = d.length / 4;
          lids[i].style.fill = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
        });
      } catch { /* biarkan warna bawaan CSS */ }
    };
    if (img.complete && img.naturalWidth) paint(); else img.addEventListener('load', paint, { once: true });
  }

  function renderAbout(p) {
    // Ringkasan role (kalau diisi) menggantikan "Tentang saya"
    const text = (role && tr(role.summary)) || tr(p.about);
    let inHl = false;
    $('#aboutText').innerHTML = text.split(/\s+/).filter(Boolean).map(w => {
      const starts = w.startsWith('*'), ends = /\*[.,!?;:)]*$/.test(w);
      if (starts) inHl = true;
      const hl = inHl;
      if (ends) inHl = false;
      return `<span class="w${hl ? ' is-hl' : ''}">${esc(w.replace(/\*/g, ''))}</span>`;
    }).join(' ');

    const aboutImg = p.aboutPhoto || p.cutout || p.avatar;
    const av = $('#avatar');
    const memoji = Boolean(p.aboutPhoto && p.aboutAnimate === 'memoji');
    av.classList.toggle('is-cutout', !p.aboutPhoto && Boolean(p.cutout));
    av.classList.toggle('is-memoji', memoji);
    ['is-flippable', 'is-flipped', 'is-mosaic', 'has-flipped'].forEach(c => av.classList.remove(c));
    ['role', 'tabindex', 'aria-label'].forEach(a => av.removeAttribute(a));
    av.innerHTML = aboutImg
      ? `<img src="${esc(aboutImg)}" alt="${esc(p.name || '')}" loading="lazy">${memoji ? MEMOJI_SVG : ''}`
      : `<span class="ph-initial">${esc((p.heroName || p.name || 'P').charAt(0))}</span>`;
    if (memoji) tintLids(av);

    // stiker kecil di atas foto supaya sisi kanan tidak kosong
    if (aboutImg) {
      const open = lang === 'id' ? 'Terbuka untuk peluang' : 'Open to opportunities';
      const tags = [tr(p.location) && ['📍', tr(p.location)], ['📊', (p.roles || [])[1]], ['✨', (p.roles || [])[0]]].filter(t => t && t[1]);
      $('#avatar').insertAdjacentHTML('beforeend', tags.map((t, i) => `<span class="about__tag about__tag--${i + 1}"><i>${t[0]}</i>${esc(t[1])}</span>`).join(''));
    }

    $('#stats').innerHTML = (p.stats || []).map(s =>
      `<div class="stat reveal"><b>${esc(s.value)}</b><span>${esc(tr(s.label))}</span></div>`).join('');

    $('#resumeBtn').hidden = false;
    $('#resumeBtn').href = cvUrl();
  }

  /* ---------- Tombol "Tampilkan N lainnya" ---------- */
  function moreButton(key, restCount) {
    const btn = $(`[data-more="${key}"]`);
    if (!btn) return;
    btn.hidden = !restCount;
    btn.setAttribute('aria-expanded', Boolean(expanded[key]));
    btn.innerHTML = expanded[key]
      ? `<span>${esc(ui('show_less'))}</span> <i>↑</i>`
      : `<span>${esc(ui('show_more').replace('{n}', restCount))}</span> <i>↓</i>`;
  }
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-more]');
    if (!btn) return;
    const k = btn.dataset.more;
    expanded[k] = !expanded[k];
    const top = btn.getBoundingClientRect().top;
    ({ projects: () => renderProjects(data.projects || []), experiences: () => renderExperience(k2 => data.settings?.sections?.[k2] !== false),
       certs: () => renderCerts(data.certifications || []), skills: () => renderSkills(data.skills || []) })[k]?.();
    $$(`#${k === 'certs' ? 'certs' : k === 'skills' ? 'skillsGrid' : k} .reveal`).forEach(el => el.classList.add('is-in'));
    if (!expanded[k]) scrollBy({ top: btn.getBoundingClientRect().top - top });
  });

  /* ---------- Proyek ---------- */
  const FIRST_PROJECTS = 6;
  const metricOf = pr => String(tr(pr.impact) || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
  const preview = (pr, i) => window.mockup(pr, i, { metric: metricOf(pr) });

  function renderProjects(all) {
    const ordered = [...split(all).main, ...split(all).rest];
    const main = ordered.slice(0, FIRST_PROJECTS), rest = ordered.slice(FIRST_PROJECTS);
    const list = expanded.projects ? ordered : main;
    projects = list;
    $('#projectCount').textContent = String(ordered.length).padStart(2, '0');
    const ul = $('#projects');
    moreButton('projects', rest.length);
    if (!list.length) { ul.innerHTML = `<li class="empty">${esc(ui('projects_empty'))}</li>`; $('#filters').hidden = true; return; }

    ul.innerHTML = list.map((pr, i) => {
      const cat = tr(pr.category);
      const sub = [cat, pr.year].filter(Boolean).join(' · ');
      return `
      <li class="project reveal" data-cat="${esc(cat)}" data-collab="${pr.collaboration ? 1 : 0}">
        <a class="pcard" href="${esc(projectHref(pr))}" data-cursor="${esc(ui('view'))}">
          <span class="pcard__media">${preview(pr, i)}</span>
          <span class="pcard__body">
            <span class="pcard__text">
              <span class="pcard__title">${esc(pr.title)}</span>
              <small>${esc(sub)}${pr.org ? ` — ${esc(pr.org)}` : ''}</small>
            </span>
            <span class="pcard__arrow" aria-hidden="true">↗</span>
          </span>
        </a>
      </li>`;
    }).join('');

    const cats = [...new Set(list.map(p => tr(p.category)).filter(Boolean))];
    const hasCollab = list.some(p => p.collaboration);
    const filters = $('#filters');
    const opts = [{ v: '', l: ui('filter_all') }];
    if (hasCollab) opts.push({ v: '__collab', l: ui('filter_collab') });
    cats.forEach(c => opts.push({ v: c, l: c }));
    if (!opts.some(o => o.v === activeFilter)) activeFilter = '';
    filters.innerHTML = opts.map(o =>
      `<button class="filter${o.v === activeFilter ? ' is-active' : ''}" role="tab" aria-selected="${o.v === activeFilter}" data-cat="${esc(o.v)}">${esc(o.l)}</button>`).join('');
    filters.hidden = opts.length < 3;
    applyFilter();
  }

  function applyFilter() {
    $$('#projects .project').forEach(li => {
      const hide = activeFilter === '__collab' ? li.dataset.collab !== '1'
        : activeFilter && li.dataset.cat !== activeFilter;
      li.classList.toggle('is-hidden', Boolean(hide));
    });
  }

  $('#filters').addEventListener('click', e => {
    const btn = e.target.closest('.filter');
    if (!btn) return;
    activeFilter = btn.dataset.cat;
    $$('.filter').forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', b === btn); });
    applyFilter();
  });

  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Pengalaman, organisasi, pendidikan ---------- */
  function renderExperience(shown) {
    const present = `<span class="now">${esc(ui('present'))}</span>`;
    const all = shown('experience') ? (data.experiences || []) : [];
    const { main, rest } = split(all);
    const exps = expanded.experiences ? [...main, ...rest] : main;
    $('#experience').hidden = !all.length;
    $('#experiences').hidden = !exps.length;
    $('#expCount').textContent = String(all.length).padStart(2, '0');
    moreButton('experiences', rest.length);
    expList = exps;
    renderTimeline($('#experiences'), exps, e => ({
      when: `${esc(fmtMonth(e.start))} — ${e.current ? present : esc(fmtMonth(e.end))}${entryLogo(e)}`,
      title: tr(e.role), sub: [e.company, e.location].filter(Boolean).join(' · '), desc: tr(e.description),
      media: orgPhotos(e) + expMedia(e)
    }), main.length);
    makeClickable('#experiences', 'exp');
    const orgs = shown('organizations') ? (data.organizations || []) : [];
    $('#orgSection').hidden = !orgs.length;
    $('#orgCount').textContent = String(orgs.length).padStart(2, '0');
    // Organisasi: baris seperti pengalaman, dengan foto kecil di bawah nama organisasi
    orgList = orgs;
    renderTimeline($('#organizations'), orgs, o => ({
      when: `${esc(fmtMonth(o.start))} — ${o.end ? esc(fmtMonth(o.end)) : present}${orgLogo(o)}`,
      title: tr(o.role), sub: o.company, desc: tr(o.description), media: orgPhotos(o)
    }));
    // seluruh baris bisa diklik → detail mengambang
    makeClickable('#organizations', 'org');
    const edu = shown('education') ? (data.education || []) : [];
    $('#eduSection').hidden = !edu.length;
    $('#eduCount').textContent = String(edu.length).padStart(2, '0');
    renderTimeline($('#education'), edu, e => ({
      when: `${esc(fmtMonth(e.start))} — ${e.end ? esc(fmtMonth(e.end)) : present}${orgLogo({ ...e, company: e.school })}`,
      title: tr(e.degree), sub: e.school, desc: tr(e.description), extra: e.gpa ? `<span class="exp__gpa">GPA ${esc(e.gpa)}</span>` : ''
    }));
  }

  // Seluruh baris bisa diklik → detail mengambang (dipakai Experience & Organisasi)
  function makeClickable(sel, key) {
    $$(`${sel} .exp__item`).forEach((li, i) => {
      li.classList.add('is-clickable');
      li.dataset[key] = i;
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.setAttribute('aria-haspopup', 'dialog');
      li.children[1].insertAdjacentHTML('beforeend', `<span class="org__more">${esc(ui('org_details') || 'Details')} →</span>`);
    });
  }

  // Foto organisasi: deretan foto kecil, klik untuk melihat ukuran penuh
  function orgPhotos(o) {
    const photos = (o.images || []).filter(Boolean);
    if (!photos.length) return '';
    return `<div class="org__photos">${photos.map(src =>
      `<span><img src="${esc(src)}" alt="${esc(o.company || '')}" loading="lazy"></span>`).join('')}</div>`;
  }

  // Logo organisasi (atau singkatannya kalau belum ada file logo)
  const entryLogo = o => orgLogo(o);
  function orgLogo(o) {
    if (o.logo) return `<span class="org__logo"><img src="${esc(o.logo)}" alt="${esc(o.company || '')}" loading="lazy"></span>`;
    const name = String(o.company || '').split('—')[0];
    const abbr = o.short || name.split(/\s+/).filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join('').slice(0, 4);
    return abbr ? `<span class="org__logo org__logo--text">${esc(abbr)}</span>` : '';
  }

  /* ---------- Detail organisasi (dialog mengambang) ---------- */
  let orgList = [], expList = [];
  const orgModal = $('#orgModal');
  function openOrg(i, list = orgList) {
    const o = list[i];
    if (!o) return;
    const projs = projectsOf(o);
    const sub = [o.company, o.location].filter(Boolean).join(' · ');
    const present = esc(ui('present'));
    const photos = (o.photos || []).filter(x => x.src);
    const points = String(tr(o.description) || '').split('\n').map(x => x.trim()).filter(Boolean);
    const details = String(tr(o.details) || '').split('\n').map(x => x.trim()).filter(Boolean);
    $('#orgModalBody').innerHTML = `
      ${photos.length ? `<div class="omodal__slider">
        <div class="omodal__media">${photos.map((x, k) =>
          `<figure><img src="${esc(x.src)}" alt="${esc(tr(x.caption) || `${o.company || ''} ${k + 1}`)}">${tr(x.caption) ? `<figcaption>${esc(tr(x.caption))}</figcaption>` : ''}</figure>`).join('')}</div>
        ${photos.length > 1 ? `
        <button class="omodal__nav omodal__nav--prev" type="button" data-step="-1" aria-label="Previous photo">‹</button>
        <button class="omodal__nav omodal__nav--next" type="button" data-step="1" aria-label="Next photo">›</button>
        <div class="omodal__dots">${photos.map((_, k) => `<button type="button" data-go="${k}" aria-label="${k + 1} / ${photos.length}"${k ? '' : ' class="is-on"'}></button>`).join('')}<span class="mono">1 / ${photos.length}</span></div>` : ''}
      </div>` : ''}
      <div class="omodal__text">
        <div class="omodal__head">
          ${orgLogo(o)}
          <div>
            <div class="omodal__when mono">${esc(fmtMonth(o.start))} — ${o.end ? esc(fmtMonth(o.end)) : present}</div>
            <h3 class="omodal__title" id="orgModalTitle">${esc(tr(o.role))}</h3>
            ${sub ? `<div class="omodal__org">${esc(sub)}</div>` : ''}
          </div>
        </div>
        ${details.map(p => `<p>${esc(p)}</p>`).join('')}
        ${points.length ? `<h4>${esc(ui('org_did') || 'What I did')}</h4><ul class="omodal__list">${points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${projs.length ? `<h4>${esc(ui('exp_projects') || 'Related projects')}</h4><ul class="omodal__list omodal__projects">${projs.map(pr =>
          `<li><a href="${esc(projectHref(pr))}">${esc(pr.title)} ↗</a></li>`).join('')}</ul>` : ''}
      </div>`;
    document.body.classList.add('modal-open');
    orgModal.showModal();
    $('.omodal__media', orgModal)?.scrollTo(0, 0);
  }
  // Geser foto: tombol ‹ ›, titik, dan penanda "1 / 2" mengikuti posisi geser
  orgModal.addEventListener('click', e => {
    const track = $('.omodal__media', orgModal);
    const btn = e.target.closest('[data-step], [data-go]');
    if (!track || !btn) return;
    const w = track.clientWidth, cur = Math.round(track.scrollLeft / w), n = track.children.length;
    const next = btn.dataset.go != null ? +btn.dataset.go : (cur + +btn.dataset.step + n) % n;
    track.scrollTo({ left: next * w, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  orgModal.addEventListener('scroll', e => {
    const track = e.target;
    if (!track.classList?.contains('omodal__media')) return;
    const i = Math.round(track.scrollLeft / track.clientWidth);
    $$('.omodal__dots button', orgModal).forEach((b, k) => b.classList.toggle('is-on', k === i));
    const label = $('.omodal__dots span', orgModal);
    if (label) label.textContent = `${i + 1} / ${track.children.length}`;
  }, true);
  function closeOrg() { orgModal.close(); }
  orgModal.addEventListener('close', () => document.body.classList.remove('modal-open'));
  $('#orgModalClose').addEventListener('click', closeOrg);
  orgModal.addEventListener('click', e => { if (e.target === orgModal) closeOrg(); });   // klik di luar panel
  [['#organizations', 'org', () => orgList], ['#experiences', 'exp', () => expList]].forEach(([sel, key, getList]) => {
    $(sel).addEventListener('click', e => {
      if (e.target.closest('a')) return;                       // link proyek tetap jalan biasa
      const li = e.target.closest(`[data-${key}]`);
      if (li) openOrg(+li.dataset[key], getList());
    });
    $(sel).addEventListener('keydown', e => {
      const li = e.target.closest(`[data-${key}]`);
      if (li && li === e.target && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openOrg(+li.dataset[key], getList()); }
    });
  });

  // Pengalaman → preview proyek terkait (field "project" di data)
  // Satu pengalaman boleh punya banyak proyek: "projects": ["p-a", "p-b"] (atau "project": "p-a")
  function projectsOf(e) {
    const ids = [].concat(e.projects || [], e.project || []).filter(Boolean);
    return [...new Set(ids)].map(id => (data.projects || []).find(p => p.id === id)).filter(Boolean);
  }
  function expMedia(e) {
    const all = data.projects || [];
    const items = projectsOf(e).map(pr => `<a class="exp__media" href="${esc(projectHref(pr))}" data-cursor="${esc(ui('view'))}">${preview(pr, all.indexOf(pr))}<span>${esc(pr.title)} ↗</span></a>`);
    return items.length ? `<div class="exp__projects">${items.join('')}</div>` : '';
  }

  function renderTimeline(el, list, map, mainCount = Infinity) {
    el.innerHTML = list.map((item, i) => {
      const m = map(item);
      const bullets = String(m.desc || '').split('\n').map(s => s.trim()).filter(Boolean);
      const desc = bullets.length > 1
        ? `<ul class="exp__desc exp__bullets">${bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`
        : `<p class="exp__desc">${esc(bullets[0] || '')}</p>`;
      return `<li class="exp__item reveal${i >= mainCount ? ' is-other' : ''}">
        <div class="exp__when">${m.when}</div>
        <div><h3 class="exp__role">${esc(m.title)}</h3>${m.sub ? `<div class="exp__company">${esc(m.sub)}</div>` : ''}${m.extra || ''}${m.media || ''}</div>
        ${desc}
      </li>`;
    }).join('');
  }

  /* ---------- Sertifikasi ---------- */
  function renderCerts(all) {
    const sec = data.settings?.sections || {};
    $('#certifications').hidden = sec.certifications === false || !all.length;
    const { main, rest } = split(all);
    const list = expanded.certs ? [...main, ...rest] : main;
    moreButton('certs', rest.length);
    $('#certs').innerHTML = list.map((c, i) => {
      const award = c.kind === 'award';
      const url = safeUrl(c.url);
      return `<article class="cert${award ? ' cert--award' : ''} reveal${i >= main.length ? ' is-other' : ''}">
        <div class="cert__top"><span class="cert__kind">${esc(ui(award ? 'cert_kind_award' : 'cert_kind_cert'))}</span><span class="cert__icon" aria-hidden="true">${award ? '🏆' : '📜'}</span></div>
        ${c.image ? `<div class="cert__img"><img src="${esc(c.image)}" alt="" loading="lazy"></div>` : ''}
        <h3>${esc(tr(c.name))}</h3>
        <div class="cert__meta">${esc([c.issuer, fmtMonth(c.date)].filter(Boolean).join(' · '))}</div>
        ${url ? `<a class="cert__link" href="${esc(url)}" target="_blank" rel="noopener">${esc(ui('cert_view'))} ↗</a>` : ''}
      </article>`;
    }).join('');
  }

  /* ---------- Keahlian + marquee ---------- */
  function renderSkills(all) {
    const { main, rest } = split(all);
    const list = expanded.skills ? [...main, ...rest] : main;
    moreButton('skills', rest.length);
    const groups = new Map();
    list.forEach(s => {
      const g = tr(s.group) || '—';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(s);
    });
    // grup paling relevan tampil lebih dulu
    const score = items => role ? items.filter(s => (s.roles || []).includes(role.id)).length / items.length + items.filter(fits).length / items.length / 10 : 0;
    const ordered = [...groups.entries()].sort((a, b) => score(b[1]) - score(a[1]));
    $('#skillsGrid').innerHTML = ordered.map(([g, items]) => {
      const allOther = role && items.every(s => !fits(s));
      return `
      <div class="skill-group reveal${allOther ? ' is-other' : ''}">
        <span class="skill-group__icon" aria-hidden="true">${ICONS[skillIcon(g)]}</span>
        <h3>${esc(g)}<span>${String(items.length).padStart(2, '0')}</span></h3>
        <div class="chips">${items.map((s, ci) => `<span class="chip${role && !fits(s) ? ' chip--dim' : ''}" style="--i:${ci}"><span class="chip__logo">${s.icon ? `<img class="chip__ico" src="https://cdn.simpleicons.org/${esc(s.icon)}/dccffd" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${esc(s.name).charAt(0)}'))">` : esc(s.name).charAt(0)}</span><span class="chip__name">${esc(s.name)}</span></span>`).join('')}</div>
      </div>`;
    }).join('');
    if (!all.length) $('#skills').hidden = true;

    const base = role ? [tr(role.headline) || tr(role.name)] : (data.profile?.roles || []);
    const words = base.concat(main.slice(0, 10).map(s => s.name));
    const row = (words.length ? words : ['Data', 'Code', 'Design']).map(w => `<span>${esc(w)}</span>`).join('');
    $('#marquee').innerHTML = row + row;
  }

  /* ---------- Kontak ---------- */
  function renderContact(p) {
    const email = $('#emailLink');
    $('.contact__emailrow').hidden = !p.email;
    if (p.email) { email.textContent = p.email; email.href = `mailto:${p.email}`; }
    const ph = $('#phoneLine');
    ph.hidden = !p.phone;
    if (p.phone) ph.innerHTML = `<a href="https://wa.me/${esc(p.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp · ${esc(p.phone)} ↗</a>`;

    const socials = (p.socials || []).filter(s => safeUrl(s.url));
    const links = socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} <span>↗</span></a>`);
    $('#socials').innerHTML = links.map(l => `<li>${l}</li>`).join('');
    $('#menuSocials').innerHTML = links.join('');
  }

  $('#copyEmail').addEventListener('click', async () => {
    const email = data?.profile?.email;
    if (!email) return;
    try { await navigator.clipboard.writeText(email); }
    catch {
      const t = document.createElement('textarea');
      t.value = email; document.body.append(t); t.select();
      try { document.execCommand('copy'); } catch {}
      t.remove();
    }
    const b = $('#copyEmail span');
    b.textContent = ui('copied');
    $('#copyEmail').classList.add('is-done');
    setTimeout(() => { b.textContent = ui('copy'); $('#copyEmail').classList.remove('is-done'); }, 1800);
  });

  $('#contactForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target, note = $('#formNote'), btn = $('button[type=submit]', form);
    const body = Object.fromEntries(new FormData(form));
    note.classList.remove('is-err');
    if (!body.name.trim() || !/^\S+@\S+\.\S+$/.test(body.email) || !body.message.trim()) {
      note.textContent = ui('form_err');
      note.classList.add('is-err');
      $$('input[required], textarea[required]', form).forEach(el => {
        const bad = el.name === 'email' ? !/^\S+@\S+\.\S+$/.test(el.value) : !el.value.trim();
        el.classList.toggle('is-invalid', bad);
      });
      $('.is-invalid', form)?.focus();
      return;
    }
    if (body.website) return;   // kolom jebakan untuk bot: manusia tidak mengisinya
    const subject = `Portfolio — ${body.name.trim()}`;
    const key = data.settings?.contactFormKey;
    if (!key) {
      // Tanpa key: buka aplikasi email pengunjung dengan pesan yang sudah terisi
      const text = `${body.message.trim()}\n\n${body.name.trim()} · ${body.email.trim()}`;
      location.href = `mailto:${data.profile?.email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      return;
    }
    // Web3Forms: pesan langsung dikirim ke email pemilik situs
    btn.disabled = true; note.textContent = ui('form_sending');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: key, subject, from_name: 'Portfolio website',
          name: body.name.trim(), email: body.email.trim(), replyto: body.email.trim(), message: body.message.trim()
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || '');
      form.reset();
      note.textContent = ui('form_ok');
    } catch {
      note.innerHTML = `${esc(lang === 'id' ? 'Pesan belum terkirim. Coba lagi, atau email langsung ke' : 'The message could not be sent. Please try again, or email')} <a href="mailto:${esc(data.profile?.email || '')}">${esc(data.profile?.email || '')}</a>`;
      note.classList.add('is-err');
    } finally { btn.disabled = false; }
  });
  $('#contactForm').addEventListener('input', e => e.target.classList.remove('is-invalid'));

  /* ---------- Toast kecil ---------- */
  let toastTimer = null;
  function showToast(text) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 1600);
  }

  /* ---------- Jam lokal ---------- */
  let clockTimer = null;
  function startClock(tz) {
    const el = $('#clock');
    const fmt = () => {
      try { el.textContent = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', timeZone: tz || undefined, timeZoneName: 'short' }).format(new Date()); }
      catch { el.textContent = new Date().toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }); }
    };
    fmt();
    clearInterval(clockTimer);
    clockTimer = setInterval(fmt, 15000);
  }

  /* ---------- Animasi muncul saat scroll ---------- */
  function initReveal() {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    $$('.reveal').forEach((el, i) => {
      el.style.transitionDelay = ((i % 4) * 0.05) + 's';
      io.observe(el);
    });
  }

  function updateAboutWords() {
    const words = $$('#aboutText .w');
    if (!words.length) return;
    if (reduceMotion) { words.forEach(w => w.classList.add('is-on')); return; }
    const r = $('#aboutText').getBoundingClientRect();
    const vh = innerHeight;
    const prog = Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (r.height + vh * 0.25)));
    const n = Math.round(prog * words.length);
    words.forEach((w, i) => w.classList.toggle('is-on', i < n));
  }

  /* ---------- Navigasi: sembunyi saat turun, progress, menu aktif, dock ---------- */
  const nav = $('.nav'), bar = $('#progressBar'), dock = $('#dock');
  let lastY = 0, ticking = false, dockY = 0;
  function onScroll() {
    const y = scrollY;
    const goingUp = y < lastY;
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > lastY && y > 400 && !document.body.classList.contains('menu-open'));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    const heroBottom = $('#top').offsetHeight - 80;
    const nearEnd = y > max - 180;
    // di HP dock hanya muncul saat menggulir ke atas agar tidak menutupi konten
    if (Math.abs(y - dockY) > 12 || y < heroBottom) {
      dock.classList.toggle('is-on', y > heroBottom && !nearEnd && (innerWidth > 640 || goingUp));
      dockY = y;
    }
    updateAboutWords();
    updateSpy();
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  function updateSpy() {
    const ids = ['about', 'work', 'experience', 'orgSection', 'eduSection', 'certifications', 'contact'];
    let cur = '';
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && !el.hidden && el.getBoundingClientRect().top < innerHeight * 0.4) cur = id;
    }
    if (cur === 'orgSection' || cur === 'eduSection') cur = 'experience';
    $$('.nav__links a').forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + cur));
  }

  const burger = $('#burger'), menu = $('#menu');
  function closeMenu() {
    document.body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
  }
  burger.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
  });
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
})();
