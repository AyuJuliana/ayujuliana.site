/* =========================================================
   Mockup preview — mengubah screenshot proyek menjadi preview
   yang "diedit": latar gradien + glow, bingkai perangkat
   (browser / iPad / iPhone), dan chip angka dampak.
   Proyek tanpa foto mendapat preview UI buatan sesuai kategorinya.
   Dipakai di beranda (kartu proyek & pengalaman) dan halaman proyek.
   ========================================================= */
(() => {
  const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PALETTES = [
    ['#5b21b6', '#8b5cf6', '#b4f461'],
    ['#14532d', '#3ddc84', '#8b5cf6'],
    ['#2e1065', '#7c3aed', '#3ddc84'],
    ['#1a2e05', '#84cc16', '#c9b8ff'],
    ['#3b0764', '#a855f7', '#b4f461']
  ];

  // kategori (teks Inggris) → jenis preview
  const kindOf = pr => {
    const c = String(pr.category?.en || pr.category || '').toLowerCase();
    if (c.includes('ios')) return 'ios';
    if (c.includes('vision') || c.includes('machine')) return 'vision';
    if (c.includes('llm') || c.includes('nlp')) return 'chat';
    if (c.includes('data') || c.includes('hackathon')) return 'dash';
    return 'web';
  };

  const browser = (inner, cls = '') =>
    `<div class="mf mf--browser ${cls}"><i class="mf__bar"><b></b><b></b><b></b><span></span></i><div class="mf__screen">${inner}</div></div>`;
  const tablet = (inner, cls = '') => `<div class="mf mf--tablet ${cls}"><div class="mf__screen">${inner}</div></div>`;
  const phone = (inner, cls = '') => `<div class="mf mf--phone ${cls}"><i class="mf__island"></i><div class="mf__screen">${inner}</div></div>`;
  // HP Android: bezel tipis + kamera punch-hole
  const android = (inner, cls = '', st = '') => `<div class="mf mf--phone mf--android ${cls}"${st ? ` style="${st}"` : ''}><i class="mf__punch"></i><div class="mf__screen">${inner}</div></div>`;
  const img = src => `<img src="${esc(src)}" alt="" loading="lazy">`;

  // Semua foto tampil di kartu: 1–3 foto pakai tata letak khusus, lebih dari itu dikipas (HP) / dijadikan kisi (web)
  const POS3 = n => n === 1 ? ['mf--a-solo'] : n === 2 ? ['mf--a-left mf--a-pair', 'mf--a-right mf--a-pair'] : ['mf--a-center', 'mf--a-left', 'mf--a-right'];
  const fan = (n, k) => {
    const w = n > 4 ? 21 : 24, step = (84 - w) / (n - 1), mid = (n - 1) / 2, d = Math.abs(k - mid);
    return `width:${w}%;left:${(8 + k * step).toFixed(1)}%;top:${(11 + d * 3).toFixed(1)}%;rotate:${((k - mid) * 5).toFixed(1)}deg;z-index:${20 - Math.round(d * 2)}`;
  };
  const tiles = (frame, photos) =>
    `<div class="mock__tiles mock__tiles--${photos.length > 4 ? 3 : 2}">${photos.map(src => frame(img(src), 'mf--tile')).join('')}</div>`;

  // ---- preview UI buatan (untuk proyek tanpa screenshot) ----
  const bars = [42, 68, 55, 82, 60, 94, 72, 88];
  const sk = {
    ios: (pr, alt) => `<div class="sk sk--app${alt ? ' sk--alt' : ''}">
        <i class="sk__line sk__line--sm"></i>
        <b class="sk__title">${esc(alt ? (pr.tags || [])[0] || '' : pr.title)}</b>
        <span class="sk__hero">${alt ? '<i class="sk__ring"></i>' : `<b>${esc(pr.title.charAt(0))}</b>`}</span>
        <i class="sk__row"></i><i class="sk__row"></i><i class="sk__row sk__row--short"></i>
        <span class="sk__tab"><i></i><i></i><i></i></span>
      </div>`,
    vision: pr => {
      const labels = (pr.tags || []).slice(0, 3);
      const boxes = [[14, 18, 34, 38], [56, 30, 30, 34], [30, 62, 26, 26]];
      return `<div class="sk sk--vision">${boxes.map(([l, t, w, h], k) =>
        `<span class="sk__box" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"><em>${esc(labels[k] || 'object')} ${(0.97 - k * 0.04).toFixed(2)}</em></span>`).join('')}</div>`;
    },
    dash: () => `<div class="sk sk--dash">
        <span class="sk__kpis"><i></i><i></i><i></i></span>
        <span class="sk__bars">${bars.map(h => `<i style="height:${h}%"></i>`).join('')}</span>
        <svg class="sk__spark" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="0,24 14,18 28,21 42,12 56,15 70,7 84,10 100,3"/></svg>
      </div>`,
    chat: pr => `<div class="sk sk--chat">
        <span class="sk__msg sk__msg--me">${esc(pr.title)}?</span>
        <span class="sk__msg"><i></i><i></i><i class="short"></i></span>
        <span class="sk__msg sk__msg--me"><i class="short"></i></span>
        <span class="sk__msg"><i></i><i class="short"></i></span>
      </div>`,
    web: pr => `<div class="sk sk--web">
        <span class="sk__nav"><b>${esc(pr.title.split(/\s+/).slice(0, 2).join(' '))}</b><i></i><i></i><i></i></span>
        <i class="sk__line sk__line--lg"></i><i class="sk__line"></i>
        <span class="sk__cards"><i></i><i></i><i></i></span>
      </div>`
  };

  /**
   * mockup(project, index, { metric }) → HTML string
   * images: daftar path foto yang sudah lengkap (images/projects/...)
   */
  window.mockup = (pr, i = 0, opts = {}) => {
    const [c1, c2, c3] = PALETTES[i % PALETTES.length];
    const kind = kindOf(pr);
    const photos = [...new Set([pr.image, ...(pr.images || [])].filter(Boolean))];
    let stage;
    if (photos.length && (pr.device === 'ios' || pr.device === 'android')) {
      const framed = pr.device === 'ios';   // ios: screenshot sudah berbingkai → tampil utuh tanpa bingkai tambahan
      const n = photos.length, many = n > 3;
      const one = (src, k) => {
        const cls = many ? '' : POS3(n)[k], st = many ? fan(n, k) : '';
        return framed
          ? `<div class="mf mf--shot ${cls}"${st ? ` style="${st}"` : ''}>${img(src)}</div>`
          : android(img(src), cls, st);
      };
      stage = photos.map(one).reverse().join('');
    } else if (photos.length) {
      const frame = kind === 'ios' ? tablet : browser;
      stage = photos.length > 2
        ? tiles(frame, photos)
        : photos[1]
          ? frame(img(photos[1]), 'mf--back') + frame(img(photos[0]), 'mf--front')
          : frame(img(photos[0]), 'mf--solo');
    } else if (kind === 'ios') {
      stage = phone(sk.ios(pr, true), 'mf--back') + phone(sk.ios(pr, false), 'mf--front');
    } else {
      stage = browser(sk[kind](pr), 'mf--solo');
    }
    const metric = String(opts.metric || '').replace(/\*/g, '').trim();
    const chip = metric ? `<span class="mock__chip"><i></i>${esc(metric.length > 38 ? metric.slice(0, 36).trim() + '…' : metric)}</span>` : '';
    return `<div class="mock mock--${kind}${photos.length ? ' has-photo' : ''}" style="--c1:${c1};--c2:${c2};--c3:${c3}">
      <span class="mock__glow"></span><span class="mock__grid"></span>
      <div class="mock__stage">${stage}</div>${chip}
    </div>`;
  };

  // Foto kecil di logo navigasi (+ favicon) — dipakai beranda & halaman proyek.
  // src = ikon berkedip di kiri, buddy = foto di samping nama yang bisa ditarik kiri-kanan.
  window.navIcon = () => {};   // favicon kini file tetap: images/favicon.png

  window.swingify = el => swing(el);

  // Tarik ke kanan/kiri → memantul balik seperti pegas (fisika sederhana)
  function swing(el) {
    let x = 0, v = 0, drag = false, off = 0, last = 0, moved = false, raf = 0;
    // menggantung di tali: berayun (rotasi) mengelilingi titik gantung, searah dengan kursor
    const apply = () => {
      const str = parseFloat(getComputedStyle(el).getPropertyValue('--str')) || 0;
      const L = Math.max(60, str + el.offsetHeight / 2);
      const a = -Math.asin(Math.max(-0.95, Math.min(0.95, x / L))) * 180 / Math.PI;
      el.style.transform = str ? `rotate(${a.toFixed(2)}deg)` : `translateX(${x.toFixed(2)}px)`;
    };
    const loop = () => {
      if (!drag) {
        v = (v - 0.14 * x) * 0.9; x += v;
        if (Math.abs(x) < 0.05 && Math.abs(v) < 0.05) { x = v = 0; apply(); raf = 0; return; }
      }
      apply();
      raf = requestAnimationFrame(loop);
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(loop); };
    el.addEventListener('pointerdown', e => {
      drag = true; moved = false; off = e.clientX - x; last = x;
      el.setPointerCapture(e.pointerId); el.classList.add('is-drag'); run(); e.preventDefault();
    });
    el.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - off;
      if (Math.abs(dx) > 3) moved = true;
      x = 80 * Math.tanh(dx / 80);   // makin jauh makin berat
      v = x - last; last = x;
    });
    const up = () => { if (!drag) return; drag = false; el.classList.remove('is-drag'); if (!moved) v = 12; run(); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerenter', () => { if (!drag && !raf) { v = 5; run(); } });
    el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  }
})();
