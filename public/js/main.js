/* =========================================================
   Portofolio — interaksi halaman publik (multi-bahasa + role)
   ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u = '') => /^(https?:|mailto:|tel:|\/)/i.test(String(u).trim()) ? String(u).trim() : '';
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

  const coverOf = item => item.image || (item.images || [])[0] || '';
  const photosOf = item => [...new Set([item.image, ...(item.images || [])].filter(Boolean))];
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

  fetch('/api/portfolio').then(r => r.json()).then(json => {
    data = json;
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
      showToast(`${role ? role.icon + ' ' + tr(role.name) : '✦ ' + ui('role_general')}`);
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
    if (s.font && FONT_URL[s.font]) {
      if (s.font !== 'Syne') {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${FONT_URL[s.font]}&display=swap`;
        document.head.append(link);
      }
      root.setProperty('--font-display', `'${s.font}'`);
    }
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
    const expOn = shown('experience') || shown('organizations') || shown('education');
    $('#experience').hidden = !expOn;
    $$('[data-section]').forEach(a => {
      const k = a.dataset.section;
      a.hidden = k === 'experience' ? !expOn : !shown(k);
    });

    $$('[data-i18n]').forEach(el => { el.textContent = ui(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = ui(el.dataset.i18nPh); });
    $('#scrollText').textContent = ui('hero_scroll');

    const headline = role ? (tr(role.headline) || tr(role.name)) : tr(p.role);
    const display = { name: p.name, heroName: p.heroName || p.name, role: headline, tagline: tr(p.tagline), location: tr(p.location) };
    $$('[data-bind]').forEach(el => { el.textContent = display[el.dataset.bind] || ''; });
    document.title = `${display.heroName || 'Portfolio'} — ${headline || ui('hero_portfolio')}`;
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
    const opts = [{ id: '', icon: '✦', label: ui('role_general') }, ...roles.map(r => ({ id: r.id, icon: r.icon || '•', label: tr(r.name) }))];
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

    const photo = p.heroPhoto !== false ? p.avatar : '';
    $('#heroPhoto').hidden = !photo;
    if (photo) { $('#heroPhotoImg').src = photo; $('#heroPhotoImg').alt = p.name || ''; }
    fitHero();

    // Peran: berganti-ganti (semua bidang) atau tetap (role dipilih)
    const roles = role ? [tr(role.headline) || tr(role.name)] : (p.roles || []).filter(Boolean);
    $('#heroRoles').hidden = !roles.length;
    $('#rolesBox').innerHTML = roles.map((r, i) => `<span class="role${i === 0 ? ' is-on' : ''}">${esc(r)}</span>`).join('');
    roleIndex = 0;

    const cv = cvUrl();
    $('#heroCv').href = cv;

    $$('.hero__intro, .hero__info, .hero__scroll, .hero__meta, .rolebar').forEach((el, i) => {
      el.classList.add('fade-up');
      el.style.transitionDelay = (0.75 + i * 0.08) + 's';
    });
  }

  /* CV: file/link khusus role → link CV umum → CV otomatis */
  function cvUrl() {
    const auto = `/cv?lang=${encodeURIComponent(lang)}${role ? `&role=${encodeURIComponent(role.slug || role.id)}` : ''}`;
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
    const maxPx = innerWidth < 640 ? 80 : 132;
    title.style.fontSize = Math.min((avail / widest) * 100 * 0.98, maxByHeight, maxPx) + 'px';
  }

  /* ---------- Tentang ---------- */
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

    const aboutImg = p.aboutPhoto || p.avatar;
    $('#avatar').innerHTML = aboutImg
      ? `<img src="${esc(aboutImg)}" alt="${esc(p.name || '')}" loading="lazy">`
      : `<span class="ph-initial">${esc((p.heroName || p.name || 'P').charAt(0))}</span>`;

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
  function renderProjects(all) {
    const { main, rest } = split(all);
    const list = expanded.projects ? [...main, ...rest] : main;
    projects = list;
    $('#projectCount').textContent = String(main.length).padStart(2, '0');
    const ul = $('#projects');
    moreButton('projects', rest.length);
    if (!list.length) { ul.innerHTML = `<li class="empty">${esc(ui('projects_empty'))}</li>`; $('#filters').hidden = true; return; }

    ul.innerHTML = list.map((pr, i) => {
      const cat = tr(pr.category);
      const sub = [pr.org, (pr.tags || []).slice(0, 4).join(' · ')].filter(Boolean).join(' — ');
      const other = i >= main.length;
      return `
      <li class="project reveal${other ? ' is-other' : ''}" data-cat="${esc(cat)}" data-collab="${pr.collaboration ? 1 : 0}">
        <button class="project__btn" data-index="${i}" data-cursor="${esc(ui('view'))}">
          <span class="project__thumb">${media(pr, i)}</span>
          <span class="project__idx">${String(i + 1).padStart(2, '0')}</span>
          <span class="project__title">${esc(pr.title)}${pr.featured ? `<span class="badge-star" title="${esc(ui('featured'))}">✦</span>` : ''}${pr.collaboration ? `<span class="badge-collab">${esc(ui('collab_badge'))}</span>` : ''}
            ${sub ? `<small>${esc(sub)}</small>` : ''}
          </span>
          <span class="project__row">
            <span class="project__cat">${esc(cat)}</span>
            <span class="project__year">${esc(pr.year || '')}</span>
          </span>
          <span class="project__arrow" aria-hidden="true">→</span>
        </button>
      </li>`;
    }).join('');

    const cats = [...new Set(list.map(p => tr(p.category)).filter(Boolean))];
    const hasCollab = list.some(p => p.collaboration);
    const filters = $('#filters');
    const opts = [{ v: '', l: ui('filter_all') }];
    if (hasCollab) opts.push({ v: '__collab', l: '✦ ' + ui('filter_collab') });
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
  const visibleProjects = () => $$('#projects .project:not(.is-hidden) .project__btn').map(b => +b.dataset.index);

  $('#filters').addEventListener('click', e => {
    const btn = e.target.closest('.filter');
    if (!btn) return;
    activeFilter = btn.dataset.cat;
    $$('.filter').forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', b === btn); });
    applyFilter();
  });
  $('#projects').addEventListener('click', e => {
    const btn = e.target.closest('.project__btn');
    if (btn) openModal(+btn.dataset.index);
  });

  if (finePointer) {
    const ul = $('#projects'), preview = $('#preview'), inner = $('.work__preview-inner', preview);
    let x = 0, y = 0, cx = 0, cy = 0, raf = null, current = -1;
    const loop = () => {
      cx += (x - cx) * 0.16; cy += (y - cy) * 0.16;
      preview.style.translate = `${cx - preview.offsetWidth / 2}px ${cy - preview.offsetHeight / 2}px`;
      raf = requestAnimationFrame(loop);
    };
    ul.addEventListener('mousemove', e => { x = e.clientX + 40; y = e.clientY; });
    ul.addEventListener('mouseover', e => {
      const btn = e.target.closest('.project__btn');
      if (!btn) return;
      const i = +btn.dataset.index;
      if (i !== current || !inner.innerHTML) { inner.innerHTML = media(projects[i], i); current = i; }
      if (!raf) { cx = x; cy = y; loop(); }
      preview.classList.add('is-on');
    });
    ul.addEventListener('mouseleave', () => {
      preview.classList.remove('is-on');
      cancelAnimationFrame(raf); raf = null;
      current = -1; inner.innerHTML = '';
    });
  }

  /* ---------- Modal detail proyek ---------- */
  const modal = $('#modal');
  let lastFocus = null, modalIndex = -1;
  function openModal(i) {
    const pr = projects[i];
    if (!pr) return;
    if (!modal.classList.contains('is-open')) lastFocus = document.activeElement;
    modalIndex = i;
    renderGallery(pr, i);
    $('#modalMeta').innerHTML = [tr(pr.category), pr.org, pr.year].filter(Boolean).map(esc).join('<span>/</span>');
    $('#modalTitle').textContent = pr.title;
    const team = tr(pr.team);
    $('#modalTeam').textContent = pr.collaboration || team ? [pr.collaboration ? '✦ ' + ui('collab_badge') : '', team].filter(Boolean).join(' — ') : '';
    $('#modalDesc').textContent = tr(pr.description);
    $('#modalTags').innerHTML = (pr.tags || []).map(t => `<span class="chip">${esc(t)}</span>`).join('');
    const actions = [];
    if (safeUrl(pr.url)) actions.push(`<a class="btn btn--green btn--sm" href="${esc(pr.url)}" target="_blank" rel="noopener">${esc(ui('project_live'))} <span>↗</span></a>`);
    if (safeUrl(pr.repo)) actions.push(`<a class="btn btn--ghost btn--sm" href="${esc(pr.repo)}" target="_blank" rel="noopener">${esc(ui('project_code'))} <span>↗</span></a>`);
    $('#modalActions').innerHTML = actions.join('');
    $('#modalActions').hidden = !actions.length;
    const vis = visibleProjects(), pos = vis.indexOf(i);
    $('#modalCount').textContent = vis.length > 1 ? `${pos + 1} / ${vis.length}` : '';
    $$('.pager', modal).forEach(b => { b.hidden = vis.length < 2; });
    $('.modal__panel', modal).scrollTop = 0;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    $('.modal__close', modal).focus({ preventScroll: true });
  }
  modal.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (!step) return;
    const vis = visibleProjects(), pos = vis.indexOf(modalIndex);
    openModal(vis[(pos + +step.dataset.step + vis.length) % vis.length]);
  });

  /* Galeri foto proyek (geser / tombol / titik) */
  const track = $('#galleryTrack'), gal = $('#modalMedia');
  function renderGallery(pr, i) {
    const photos = photosOf(pr);
    track.innerHTML = photos.length
      ? photos.map((src, n) => `<div class="gallery__slide"><img src="${esc(src)}" alt="${esc(pr.title)} — ${n + 1}" ${n ? 'loading="lazy"' : ''}></div>`).join('')
      : `<div class="gallery__slide gallery__slide--cover">${media(pr, i)}</div>`;
    $('#galleryDots').innerHTML = photos.map((_, n) => `<button type="button" data-dot="${n}" aria-label="${n + 1}"></button>`).join('');
    gal.classList.toggle('is-single', photos.length < 2);
    track.scrollLeft = 0;
    updateGallery();
  }
  function galIndex() { return Math.round(track.scrollLeft / (track.clientWidth || 1)); }
  function updateGallery() {
    const n = track.children.length, idx = galIndex();
    $$('#galleryDots button').forEach((d, k) => d.classList.toggle('is-active', k === idx));
    $('[data-gal="-1"]', gal).disabled = idx <= 0;
    $('[data-gal="1"]', gal).disabled = idx >= n - 1;
  }
  const goTo = k => track.scrollTo({ left: k * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
  track.addEventListener('scroll', () => requestAnimationFrame(updateGallery), { passive: true });
  gal.addEventListener('click', e => {
    const nav = e.target.closest('[data-gal]'), dot = e.target.closest('[data-dot]');
    if (nav) goTo(galIndex() + +nav.dataset.gal);
    if (dot) goTo(+dot.dataset.dot);
  });

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (modal.classList.contains('is-open')) closeModal(); else closeMenu(); }
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'ArrowRight') goTo(galIndex() + 1);
    if (e.key === 'ArrowLeft') goTo(galIndex() - 1);
  });

  /* ---------- Pengalaman, organisasi, pendidikan ---------- */
  function renderExperience(shown) {
    const present = `<span class="now">${esc(ui('present'))}</span>`;
    const all = shown('experience') ? (data.experiences || []) : [];
    const { main, rest } = split(all);
    const exps = expanded.experiences ? [...main, ...rest] : main;
    $('#experiences').hidden = !exps.length;
    moreButton('experiences', rest.length);
    renderTimeline($('#experiences'), exps, e => ({
      when: `${esc(fmtMonth(e.start))} — ${e.current ? present : esc(fmtMonth(e.end))}`,
      title: e.role, sub: [e.company, e.location].filter(Boolean).join(' · '), desc: tr(e.description)
    }), main.length);
    const orgs = shown('organizations') ? (data.organizations || []) : [];
    $('#orgWrap').hidden = !orgs.length;
    renderTimeline($('#organizations'), orgs, o => ({
      when: `${esc(fmtMonth(o.start))} — ${o.end ? esc(fmtMonth(o.end)) : present}`,
      title: tr(o.role), sub: o.company, desc: tr(o.description)
    }));
    const edu = shown('education') ? (data.education || []) : [];
    $('#eduWrap').hidden = !edu.length;
    renderTimeline($('#education'), edu, e => ({
      when: `${esc(fmtMonth(e.start))} — ${e.end ? esc(fmtMonth(e.end)) : present}`,
      title: tr(e.degree), sub: e.school, desc: tr(e.description), extra: e.gpa ? `<span class="exp__gpa">GPA ${esc(e.gpa)}</span>` : ''
    }));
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
        <div><h3 class="exp__role">${esc(m.title)}</h3>${m.sub ? `<div class="exp__company">${esc(m.sub)}</div>` : ''}${m.extra || ''}</div>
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
        <h3>${esc(g)}<span>${String(items.length).padStart(2, '0')}</span></h3>
        <div class="chips">${items.map(s => `<span class="chip${role && !fits(s) ? ' chip--dim' : ''}">${esc(s.name)}</span>`).join('')}</div>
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
    btn.disabled = true; note.textContent = ui('form_sending');
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      form.reset();
      note.textContent = ui('form_ok');
    } catch (err) {
      note.textContent = err.message || ui('form_err');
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
    const ids = ['about', 'work', 'experience', 'certifications', 'contact'];
    let cur = '';
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && !el.hidden && el.getBoundingClientRect().top < innerHeight * 0.4) cur = id;
    }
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

  /* ---------- Kursor kustom: titik kecil + cincin tipis ---------- */
  if (finePointer && !reduceMotion) {
    document.body.classList.add('has-cursor');
    const cursor = $('.cursor'), label = $('.cursor__label');
    let mx = -100, my = -100, cx = mx, cy = my;
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; cursor.classList.remove('is-gone'); }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.add('is-gone'));
    (function loop() {
      cx += (mx - cx) * 0.35; cy += (my - cy) * 0.35;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseover', e => {
      if (e.target.closest('input, textarea, select')) { cursor.classList.add('is-gone'); return; }
      cursor.classList.remove('is-gone');
      const t = e.target.closest('[data-cursor], a, button, label');
      const text = t && t.dataset.cursor;
      cursor.classList.toggle('is-hover', Boolean(t) && !text);
      cursor.classList.toggle('has-label', Boolean(text));
      label.textContent = text || '';
    });
    addEventListener('mousedown', () => cursor.classList.add('is-down'));
    addEventListener('mouseup', () => cursor.classList.remove('is-down'));
  }
})();
