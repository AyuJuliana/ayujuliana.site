/* =========================================================
   Animasi tambahan — tilt kartu, sorotan kursor, tombol magnet,
   angka berhitung, parallax ringan. Semua mati bila pengguna
   memilih "reduce motion".
   ========================================================= */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);

  /* ---------- Kartu: tilt 3D + sorotan mengikuti kursor ---------- */
  if (fine) {
    const SPOT = '.pcard, .cert, .about__photo';
    let active = null;
    const reset = el => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el.classList.remove('is-tilt'); };

    document.addEventListener('pointermove', e => {
      const el = e.target.closest?.(SPOT);
      if (active && active !== el) reset(active);
      active = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (el.classList.contains('about__photo')) {
        el.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
      } else if (el.classList.contains('pcard')) {
        el.classList.add('is-tilt');
        el.style.setProperty('--rx', ((0.5 - y) * 8).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg');
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => active && reset(active));

    /* ---------- Tombol magnet ---------- */
    const MAG = '.btn, .filter, .copybtn';
    let magEl = null;
    document.addEventListener('pointermove', e => {
      const el = e.target.closest?.(MAG);
      if (magEl && magEl !== el) { magEl.style.translate = ''; magEl.classList.remove('is-mag'); }
      magEl = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      el.classList.add('is-mag');
      el.style.translate = `${(dx * 0.25).toFixed(1)}px ${(dy * 0.35).toFixed(1)}px`;
    }, { passive: true });

    /* ---------- Cahaya hero mengikuti kursor ---------- */
    const hero = $('#top'), ga = $('.hero__glow--a'), gb = $('.hero__glow--b');
    if (hero && ga && gb) {
      hero.addEventListener('pointermove', e => {
        const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
        ga.style.translate = `${(x * -60).toFixed(1)}px ${(y * -40).toFixed(1)}px`;
        gb.style.translate = `${(x * 50).toFixed(1)}px ${(y * 40).toFixed(1)}px`;
      }, { passive: true });
    }
  }

  /* ---------- Angka statistik berhitung naik ---------- */
  function countUp(b) {
    if (b.dataset.counted) return;
    b.dataset.counted = '1';
    const raw = b.textContent.trim();
    const m = raw.match(/^(\D*)(\d+(?:[.,]\d+)?)(.*)$/);
    if (!m) return;
    const [, pre, num, post] = m;
    const sep = num.includes(',') ? ',' : '.';
    const dec = (num.split(sep)[1] || '').length;
    const target = parseFloat(num.replace(',', '.'));
    const t0 = performance.now(), dur = 1400;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      const v = target * (1 - Math.pow(1 - p, 4));
      b.textContent = pre + v.toFixed(dec).replace('.', sep) + post;
      if (p < 1) requestAnimationFrame(step); else b.textContent = raw;
    };
    requestAnimationFrame(step);
  }
  const stats = $('#stats');
  if (stats) {
    const io = new IntersectionObserver(en => {
      if (!en[0].isIntersecting) return;
      stats.querySelectorAll('.stat b').forEach((b, i) => setTimeout(() => countUp(b), i * 120));
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(stats);
  }

  /* ---------- Parallax ringan saat scroll ---------- */
  const photo = $('#avatar');
  const contactGlow = $('.contact__glow');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const vh = innerHeight;
    if (photo) {
      const r = photo.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        photo.style.setProperty('--py', (p * -40).toFixed(1) + 'px');
      }
    }
    if (contactGlow) {
      const r = contactGlow.parentElement.getBoundingClientRect();
      if (r.top < vh) contactGlow.style.translate = `0 ${((r.top - vh) * -0.15).toFixed(1)}px`;
    }
  }
  // section masuk layar → garis pembuka menggambar diri
  const secIO = new IntersectionObserver(en => en.forEach(e => e.isIntersecting && e.target.classList.add('in-view')), { threshold: 0.08 });
  document.querySelectorAll('.section').forEach(s => secIO.observe(s));

  const titles = [...document.querySelectorAll('.section__title')];
  const lists = [...document.querySelectorAll('.exp__list')];
  function extras() {
    const vh = innerHeight;
    titles.forEach(t => {
      const r = t.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      t.style.setProperty('--tx', (((r.top + r.height / 2) / vh - 0.5) * -60).toFixed(1) + 'px');
    });
    lists.forEach(l => {
      const r = l.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.7 - r.top) / Math.max(1, r.height)));
      l.style.setProperty('--p', p.toFixed(3));
    });
  }
  addEventListener('scroll', extras, { passive: true });
  addEventListener('resize', extras);
  extras();

  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();

/* ---------- Logo organisasi: logo berlatar penuh (tidak transparan)
   dibuat memenuhi lingkaran supaya tidak terlihat kotak ---------- */
(() => {
  function fitLogo(img) {
    if (!img.naturalWidth || img.dataset.fit) return;
    img.dataset.fit = '1';
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, 8, 8);
      const px = g.getImageData(0, 0, 8, 8).data;
      const corners = [0, 7, 56, 63].map(i => px[i * 4 + 3]);
      if (corners.every(a => a > 240)) img.parentElement.classList.add('org__logo--full');
    } catch {}
  }
  document.addEventListener('load', e => {
    if (e.target.matches?.('.org__logo img')) fitLogo(e.target);
  }, true);
  const scan = () => document.querySelectorAll('.org__logo img').forEach(img => img.complete && fitLogo(img));
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
})();
