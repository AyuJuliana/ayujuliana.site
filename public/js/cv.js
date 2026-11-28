/* =========================================================
   Halaman CV — isinya diambil dari data/cv.json.
   Untuk memperbarui CV cukup edit file itu lalu push.
   ========================================================= */
(() => {
  const $ = s => document.querySelector(s);
  const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = u => /^(https?:|mailto:|tel:)/i.test(u.trim()) ? u.trim() : '';

  /* [Teks](url) → link; [Teks]() tanpa alamat → tidak ditampilkan; **teks** → tebal */
  const rich = (s = '') => esc(s)
    .replace(/\s*\[([^\]]+)\]\(\s*\)/g, '')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
      const href = safeUrl(url.replace(/&amp;/g, '&'));
      return href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${label}</a>` : label;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

  const entry = e => `
    <div class="entry">
      <div class="entry__head">
        <div class="row"><b>${rich(e.title)}</b>${e.place ? `<span>${rich(e.place)}</span>` : ''}</div>
        ${e.date ? `<div class="date">${rich(e.date)}</div>` : ''}
        ${e.sub ? `<div class="date">${rich(e.sub)}</div>` : ''}
      </div>
      ${(e.bullets || []).length ? `<ul>${e.bullets.map(b => `<li>${rich(b)}</li>`).join('')}</ul>` : ''}
    </div>`;

  const section = s => {
    let body = '';
    if (s.text) body += `<p>${rich(s.text)}</p>`;
    if (s.entries) body += s.entries.map(entry).join('');
    if (s.items) body += s.bulleted
      ? `<ul>${s.items.map(i => `<li>${rich(i)}</li>`).join('')}</ul>`
      : `<div class="lines">${s.items.map(i => `<p>${rich(i)}</p>`).join('')}</div>`;
    return `<section><h2>${esc(s.title)}</h2>${body}</section>`;
  };

  fetch('data/cv.json', { cache: 'no-cache' }).then(r => r.json()).then(cv => {
    document.title = `CV — ${cv.name}`;
    $('#cv').innerHTML = `
      <h1>${esc(cv.name)}</h1>
      <div class="contact">${(cv.contact || []).map(c => `<span>${rich(c)}</span>`).join('')}</div>
      ${cv.location ? `<div class="loc">${esc(cv.location)}</div>` : ''}
      ${(cv.sections || []).map(section).join('')}`;
  }).catch(() => { $('#cv').innerHTML = '<p class="empty">CV could not be loaded.</p>'; });

  $('#printBtn').addEventListener('click', () => print());
})();
