/* =========================================================
   CV otomatis (ATS-friendly) — dibuat dari data portofolio
   /cv?role=data-science&lang=en
   ========================================================= */
(() => {
  const $ = s => document.querySelector(s);
  const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = s => String(s || '').replace(/\*/g, '');
  const safeUrl = (u = '') => /^(https?:|mailto:|tel:)/i.test(String(u).trim()) ? String(u).trim() : '';
  const params = new URLSearchParams(location.search);

  let data, lang, role;

  const tr = v => {
    if (v == null) return '';
    if (typeof v !== 'object') return String(v);
    return v[lang] || v[data.settings?.defaultLang] || v.en || Object.values(v).find(Boolean) || '';
  };
  const ui = k => data.ui?.[lang]?.[k] || data.ui?.[data.settings?.defaultLang]?.[k] || data.ui?.en?.[k] || '';
  const month = v => {
    const m = /^(\d{4})-(\d{2})$/.exec(v || '');
    if (!m) return v || '';
    try { return new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(+m[1], +m[2] - 1, 1)); }
    catch { return v; }
  };
  const range = (a, b, cur) => [month(a), cur || !b ? ui('present') : month(b)].filter(Boolean).join(' – ');
  const fits = item => !role || !item.roles?.length || item.roles.includes(role.id);
  const pick = list => role ? list.filter(fits) : list;
  const bullets = text => {
    const lines = plain(text).split('\n').map(s => s.trim()).filter(Boolean);
    return lines.length ? `<ul>${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '';
  };
  const host = u => { try { return new URL(u).host.replace(/^www\./, '') + new URL(u).pathname.replace(/\/$/, ''); } catch { return u; } };

  fetch('data/portfolio.json', { cache: 'no-cache' }).then(r => r.json()).then(json => {
    data = json;
    const codes = (data.settings?.languages || []).map(l => l.code);
    lang = [params.get('lang'), data.settings?.defaultLang, codes[0], 'en'].find(c => c && (codes.includes(c) || !codes.length));
    const q = params.get('role');
    role = (data.roles || []).find(r => q && (r.slug === q || r.id === q)) || null;
    setupBar();
    render();
  }).catch(() => { $('#cv').innerHTML = '<p class="empty">Gagal memuat data.</p>'; });

  function setupBar() {
    $('#roleSel').innerHTML = [`<option value="">✦ ${esc(ui('role_general'))}</option>`]
      .concat((data.roles || []).map(r => `<option value="${esc(r.slug || r.id)}">${esc((r.icon || '') + ' ' + tr(r.name))}</option>`)).join('');
    $('#langSel').innerHTML = (data.settings?.languages || []).map(l => `<option value="${esc(l.code)}">${esc(l.label)}</option>`).join('');
    $('#roleSel').onchange = e => go({ role: e.target.value });
    $('#langSel').onchange = e => go({ lang: e.target.value });
    $('#printBtn').onclick = () => print();
  }

  function go(change) {
    const url = new URL(location.href);
    for (const [k, v] of Object.entries(change)) { if (v) url.searchParams.set(k, v); else url.searchParams.delete(k); }
    history.replaceState(null, '', url);
    if ('lang' in change) lang = change.lang;
    if ('role' in change) role = (data.roles || []).find(r => r.slug === change.role || r.id === change.role) || null;
    render();
  }

  function render() {
    const p = data.profile || {};
    document.documentElement.lang = lang;
    $('#roleSel').value = role ? (role.slug || role.id) : '';
    $('#langSel').value = lang;
    $('#printBtn').textContent = ui('cv_print');
    $('#tip').textContent = ui('cv_tip');
    const back = $('#back');
    back.textContent = ui('cv_back');
    back.href = `index.html?lang=${encodeURIComponent(lang)}${role ? '&role=' + encodeURIComponent(role.slug || role.id) : ''}`;

    const headline = role ? (tr(role.headline) || tr(role.name)) : tr(p.role);
    document.title = `CV — ${p.name || ''}${headline ? ' — ' + headline : ''}`;

    const contact = [
      p.phone && `<span>${esc(p.phone)}</span>`,
      p.email && `<span><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></span>`,
      ...(p.socials || []).filter(s => safeUrl(s.url)).map(s => `<span><a href="${esc(s.url)}">${esc(host(s.url))}</a></span>`),
      tr(p.location) && `<span>${esc(tr(p.location))}</span>`
    ].filter(Boolean).join('');

    const summary = plain((role && tr(role.summary)) || tr(p.about));

    const exps = pick(data.experiences || []);
    const projects = pick(data.projects || []);
    // proyek unggulan dulu, maks. 6 agar CV tetap ringkas
    projects.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    const topProjects = projects.slice(0, 6);
    const edu = data.education || [];
    const orgs = pick(data.organizations || []);
    const certs = pick(data.certifications || []);
    const skills = pick(data.skills || []);
    const groups = new Map();
    skills.forEach(s => { const g = tr(s.group) || '—'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(s.name); });

    const sec = (title, body) => body ? `<h2>${esc(title)}</h2>${body}` : '';

    $('#cv').innerHTML = `
      <h1>${esc(p.name || '')}</h1>
      ${headline ? `<div class="headline">${esc(headline)}</div>` : ''}
      <div class="contact">${contact}</div>

      ${sec(ui('cv_summary'), summary && `<p>${esc(summary)}</p>`)}

      ${sec(ui('exp_title'), exps.map(e => `
        <div class="entry">
          <div class="row"><b>${esc(e.role)}${e.company ? `, ${esc(e.company)}` : ''}${e.location ? ` | ${esc(e.location)}` : ''}</b><span class="date">${esc(range(e.start, e.end, e.current))}</span></div>
          ${bullets(tr(e.description))}
        </div>`).join(''))}

      ${sec(ui('cv_projects'), topProjects.map(pr => {
        const link = safeUrl(pr.url) || safeUrl(pr.repo);
        return `
        <div class="entry">
          <div class="row"><b>${esc(pr.title)}${tr(pr.team) ? ` <span class="sub">— ${esc(tr(pr.team))}</span>` : ''}</b><span class="date">${esc([pr.org, pr.year].filter(Boolean).join(', '))}</span></div>
          ${bullets(tr(pr.description))}
          ${(pr.tags || []).length || link ? `<div class="tech">${(pr.tags || []).length ? `${esc(ui('cv_tech'))}: ${esc(pr.tags.join(', '))}` : ''}${link ? `${(pr.tags || []).length ? ' · ' : ''}<a href="${esc(link)}">${esc(host(link))}</a>` : ''}</div>` : ''}
        </div>`;
      }).join(''))}

      ${sec(ui('edu_title'), edu.map(e => `
        <div class="entry">
          <div class="row"><b>${esc(tr(e.degree))}${e.school ? `, ${esc(e.school)}` : ''}${e.gpa ? ` — GPA ${esc(e.gpa)}` : ''}</b><span class="date">${esc(range(e.start, e.end))}</span></div>
          ${tr(e.description) ? `<p>${esc(plain(tr(e.description)))}</p>` : ''}
        </div>`).join(''))}

      ${sec(ui('cert_title'), certs.length ? `<ul>${certs.map(c => {
        const link = safeUrl(c.url);
        return `<li><b>${esc(tr(c.name))}</b>${c.issuer ? ` — ${esc(c.issuer)}` : ''}${c.date ? ` (${esc(month(c.date))})` : ''}${link ? ` · <a href="${esc(link)}">${esc(host(link))}</a>` : ''}</li>`;
      }).join('')}</ul>` : '')}

      ${sec(ui('org_title'), orgs.map(o => `
        <div class="entry">
          <div class="row"><b>${esc(tr(o.role))}${o.company ? `, ${esc(o.company)}` : ''}</b><span class="date">${esc(range(o.start, o.end))}</span></div>
          ${bullets(tr(o.description))}
        </div>`).join(''))}

      ${sec(ui('skills_label'), groups.size ? `<div class="skills">${[...groups.entries()].map(([g, n]) => `<p><b>${esc(g)}:</b> ${esc(n.join(', '))}</p>`).join('')}</div>` : '')}
    `;
  }
})();
