/* Brief PDF — rebuilds the Figma "Brand Identity Questionnaire" template (612.28 × 858.9 pt, 51 pt margins,
   navy/teal/mint, logo + calligraphy watermark, teal footer rule) and fills it with the client's answers.
   Pages are laid out in the DOM (so Arabic shaping is perfect), rendered at print resolution and assembled with jsPDF. */
window.ZS = window.ZS || {};
(() => {
const W = 612.28, H = 858.9, M = 51, BODY_BOTTOM = 798;
const NAVY = '#262261', TEAL = '#2F7E8F', MINT = '#4EB7B0', INK = '#231F20', GREY = '#5D5D5E';
const CSS = `
.pdfroot{position:fixed;left:-30000px;top:0;z-index:-1;pointer-events:none}
.pdfroot .pg{position:relative;width:${W}pt;height:${H}pt;background:#fff;overflow:hidden;color:${INK};font-family:Poppins,sans-serif;margin-bottom:20px}
.pdfroot[dir=rtl] .pg{font-family:Tajawal,Poppins,sans-serif}
.pdfroot .wm{position:absolute;left:21pt;top:9pt;width:568pt;height:816pt;opacity:.04}
.pdfroot[dir=rtl] .wm{transform:scaleX(-1)}
.pdfroot .logo{position:absolute;top:46pt;inset-inline-start:49pt;width:72pt;color:${NAVY}}
.pdfroot .logo svg,.pdfroot .slogo svg{width:100%;height:auto;display:block}
.pdfroot .ttl{position:absolute;top:37pt;inset-inline-end:${M}pt;text-align:end}
.pdfroot .ttl h1{font-size:22.2pt;line-height:1.12;font-weight:700;color:${NAVY};letter-spacing:.1pt;margin:0}
.pdfroot[dir=rtl] .ttl h1{letter-spacing:0;line-height:1.3}
.pdfroot .ttl .ref{font-size:10.1pt;font-weight:700;color:${TEAL};margin-top:5pt}
.pdfroot .ttl .dt{font-size:12.3pt;font-weight:700;color:${TEAL};margin-top:1pt}
.pdfroot .ttl .dl{font-size:14pt;font-weight:700;color:${NAVY};margin-top:2pt}
.pdfroot .cbar{position:absolute;top:208pt;left:${M}pt;right:${M}pt;height:54pt;display:flex;border-radius:9pt;background:#F1F1F4;overflow:hidden}
.pdfroot .ctab{width:138pt;background:${TEAL};color:#fff;display:flex;flex-direction:column;justify-content:center;padding-inline-start:18pt;font-size:9.6pt;font-weight:700;line-height:1.35;border-radius:9pt}
.pdfroot .ccols{flex:1;display:flex;align-items:center;justify-content:space-around;padding:0 10pt;gap:10pt}
.pdfroot .ccols div{font-size:8pt;font-weight:700;color:${NAVY};line-height:1.5;max-width:110pt}
.pdfroot .ccols div span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pdfroot .ccols div span+span{color:${TEAL}}
.pdfroot .ihead .slogo{position:absolute;top:34pt;inset-inline-start:${M}pt;width:24pt;color:${NAVY}}
.pdfroot .ihead h2{position:absolute;top:40pt;inset-inline-start:88pt;margin:0;font-size:15pt;font-weight:700;color:${NAVY};line-height:1.2}
.pdfroot .ihead .strip{position:absolute;top:47pt;inset-inline-end:${M}pt;font-size:8.6pt;font-weight:700;color:${TEAL}}
.pdfroot .ihead .rule{position:absolute;top:64pt;inset-inline-start:88pt;inset-inline-end:${M}pt;height:1pt;background:${TEAL}}
.pdfroot .foot{position:absolute;top:825pt;left:${M}pt;right:${M}pt;height:2pt;background:${TEAL}}
.pdfroot .pn{position:absolute;top:832pt;inset-inline-end:${M}pt;font-size:10.8pt;font-weight:700;color:${INK}}
.pdfroot .fl{position:absolute;top:835pt;inset-inline-start:${M}pt;font-size:7pt;color:#8A8A8C;letter-spacing:.2pt}
.pdfroot .body{position:absolute;left:${M}pt;right:${M}pt}
.pdfroot .p-intro{font-size:9.6pt;font-weight:300;color:${GREY};line-height:16pt;margin-bottom:18pt}
.pdfroot .sec{display:flex;align-items:flex-end;gap:12pt;margin:6pt 0 11pt}
.pdfroot .sec h3{margin:0;font-size:13pt;font-weight:700;color:${TEAL};line-height:1.2;white-space:nowrap}
.pdfroot .sec i{flex:1;height:.6pt;background:#DCDCE6;margin-bottom:6pt}
.pdfroot .sec small{font-size:6.8pt;font-weight:500;letter-spacing:1.4pt;color:${GREY};margin-bottom:3pt;font-family:Poppins,sans-serif}
.pdfroot .q{display:grid;grid-template-columns:16pt 1fr;column-gap:8pt;margin-bottom:13pt;break-inside:avoid}
.pdfroot .q .n{width:16pt;height:16pt;border-radius:50%;background:${NAVY};color:#fff;font:700 6.8pt/16pt Poppins,sans-serif;text-align:center}
.pdfroot .q .n.last{background:${TEAL}}
.pdfroot .q .qt{font-size:9.6pt;font-weight:700;color:${NAVY};line-height:16pt}
.pdfroot[dir=rtl] .q .qt{font-size:10.4pt}
.pdfroot .q .a{grid-column:2;margin-top:3pt;font-size:9.4pt;line-height:15pt;color:${INK};white-space:pre-wrap;word-break:break-word;padding-bottom:5pt;border-bottom:.6pt solid #E4E4EC}
.pdfroot[dir=rtl] .q .a{font-size:10.2pt;line-height:16.5pt}
.pdfroot .q .a.none{color:#A3A3A8}
.pdfroot .p-chips{display:flex;flex-wrap:wrap;gap:5pt}
.pdfroot .p-chip{display:inline-block;padding:3pt 8pt;border-radius:20pt;background:#EAF5F4;color:${TEAL};font-size:8.2pt;font-weight:500;line-height:1.4}
.pdfroot .kv{display:grid;grid-template-columns:120pt 1fr;gap:6pt 14pt;font-size:9.2pt;line-height:14pt;margin-bottom:14pt}
.pdfroot .kv dt{color:${GREY}}
.pdfroot .kv dd{margin:0;color:${NAVY};font-weight:500;word-break:break-word}
.pdfroot .packc{display:flex;justify-content:space-between;align-items:center;padding:10pt 14pt;border-radius:9pt;background:#F5F6F7;margin-top:2pt}
.pdfroot .packc b{font:700 9.6pt Poppins,sans-serif;color:${NAVY};letter-spacing:.3pt}
.pdfroot .packc span{font-size:9pt;color:${NAVY}}
.pdfroot .packc em{font-style:normal;font:700 12pt Poppins,sans-serif;color:${MINT}}
.pdfroot .p-links div{display:flex;gap:10pt;align-items:baseline;padding:3.5pt 0;border-bottom:.5pt solid #ECECF1;font-size:9pt;color:${NAVY}}.pdfroot .p-links b{min-width:58pt;font:600 8.4pt Poppins,sans-serif;color:${MINT}}.pdfroot .p-links span{word-break:break-all}
.pdfroot .thumbs{display:grid;grid-template-columns:repeat(4,1fr);gap:8pt;margin-top:6pt}
.pdfroot .thumbs figure{margin:0}
.pdfroot .thumbs .im{height:84pt;border-radius:6pt;background:#F1F1F4 center/cover no-repeat}
.pdfroot .thumbs.refs{margin:-2pt 0 10pt 26pt}[dir=rtl] .pdfroot .thumbs.refs,.pdfroot[dir=rtl] .thumbs.refs{margin:-2pt 26pt 10pt 0}.pdfroot .thumbs.refs .im{height:74pt}
.pdfroot .thumbs figcaption{font-size:6.8pt;color:${GREY};margin-top:3pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pdfroot .end{margin-top:14pt;padding:12pt 14pt;border-radius:9pt;background:#F5F6F7;font-size:8.6pt;line-height:14pt;color:${NAVY}}
.pdfroot .end b{color:${TEAL}}
`;
const T = {
  en: {title: 'BRAND IDENTITY\nQUESTIONNAIRE', inner: 'Client Brief', date: 'Brief Date', tab: 'Client Brief\nPREPARED BY :', part: 'PART',
       details: 'Client details', cont: '(continued)', none: 'Not answered', files: 'Uploaded files', link: 'Large files link', need: 'Project', refs: 'Reference images',
       end: (r, d) => `<b>Reference ${r}</b> — Prepared ${d} through brief.zakariasekkine.com. The client confirmed that the information is accurate.`, foot: 'brief.zakariasekkine.com',
       labels: {fullName: 'Full name', email: 'Email', phone: 'Phone / WhatsApp', company: 'Brand / company', country: 'Country / city', links: 'Website / social', contact: 'Preferred contact'}},
  ar: {title: 'استبيان الهوية\nالبصرية', inner: 'استبيان العميل', date: 'تاريخ الاستبيان', tab: 'استبيان العميل\nمُعَدّ من :', part: 'PART',
       details: 'معلومات العميل', need: 'المشروع', refs: 'صور مرجعية', cont: '(تابع)', none: 'لم تتم الإجابة', files: 'الملفات المرفوعة', link: 'رابط الملفات الكبيرة', pack: 'الباقة المختارة',
       end: (r, d) => `<b>المرجع ${r}</b> — أُعدّ بتاريخ ${d} عبر brief.zakariasekkine.com. أكّد العميل صحة المعلومات.`, foot: 'brief.zakariasekkine.com',
       labels: {fullName: 'الاسم الكامل', email: 'البريد الإلكتروني', phone: 'الهاتف / واتساب', company: 'العلامة / الشركة', country: 'الدولة / المدينة', links: 'الموقع / التواصل', contact: 'وسيلة التواصل'}},
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
let MARK = '', WM = '';
async function assets() {
  if (!MARK) MARK = await (await fetch('assets/img/mark.svg')).text();
  if (!WM) { const svg = await (await fetch('assets/img/watermark.svg')).text(); WM = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
}
ZS.ref = st => { const d = new Date(st.submittedAt || Date.now()); const p = n => String(n).padStart(2, '0'); return `BRF-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${st.id.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()}`; };

ZS.pdf = {async make(S, lang) {
  await assets();
  if (!document.getElementById('pdfcss')) { const st = document.createElement('style'); st.id = 'pdfcss'; st.textContent = CSS; document.head.appendChild(st); }
  const t = T[lang], L = v => (v && typeof v === 'object' && 'en' in v) ? v[lang] : v, a = S.answers;
  const when = new Date(); const ref = S.ref || ZS.ref(S);
  const dateLong = when.toLocaleDateString(lang === 'ar' ? 'ar-QA-u-nu-latn' : 'en-GB', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
  const dateShort = when.toLocaleDateString('en-GB').replace(/\//g, ' - ');
  const brand = a.company || a.nameSpelling || (lang === 'ar' ? 'علامة جديدة' : 'New brand');
  const catF = ZS.steps.find(s => s.id === 'brand').fields.find(f => f.id === 'category');
  const need = a.category ? (a.category === 'other' ? (a.categoryOther || ZS.display(catF, a.category)) : ZS.display(catF, a.category)) : '';
  const root = document.createElement('div'); root.className = 'pdfroot'; root.dir = lang === 'ar' ? 'rtl' : 'ltr'; root.lang = lang;
  document.body.appendChild(root);
  const pages = [];
  const page = cover => {
    const pg = document.createElement('div'); pg.className = 'pg';
    pg.innerHTML = `<img class="wm" src="${WM}" alt="">` + (cover ? `
      <div class="logo">${MARK}</div>
      <div class="ttl"><h1>${esc(t.title).replace('\n', '<br>')}</h1><div class="ref"># ${esc(ref)}</div><div class="dt">${esc(dateLong)}</div><div class="dl">${esc(t.date)}</div></div>
      <div class="cbar"><div class="ctab">${esc(t.tab).replace('\n', '<br>')}</div><div class="ccols">
        <div><span>${esc(a.fullName)}</span><span dir="ltr">${esc(a.phone)}</span></div>
        <div><span>${esc(brand)}</span><span>${esc(a.country)}</span></div>
        <div><span>${lang === 'ar' ? 'التاريخ' : 'Date'}</span><span>${esc(dateShort)}</span></div>
        <div><span>${esc(t.need)}</span><span>${esc(need || '—')}</span></div></div></div>` : `
      <div class="ihead"><div class="slogo">${MARK}</div><h2>${esc(t.inner)}</h2><div class="strip"># ${esc(ref)} — ${esc(brand)}</div><div class="rule"></div></div>`) +
      `<div class="foot"></div><div class="pn"></div><div class="fl">${t.foot}</div><div class="body" style="top:${cover ? 284 : 92}pt;bottom:${H - BODY_BOTTOM}pt"></div>`;
    root.appendChild(pg); pages.push(pg); return pg.querySelector('.body');
  };
  let body = page(true);
  const fits = () => body.scrollHeight <= body.clientHeight + 0.5;
  const place = (html, opts = {}) => {
    const tmp = document.createElement('div'); tmp.innerHTML = html; const nodes = [...tmp.children];
    nodes.forEach(n => body.appendChild(n));
    if (fits()) return;
    // long answer: split across pages
    const ans = nodes.length === 1 && nodes[0].querySelector('.a.txt');
    if (ans && body.children.length > nodes.length && body.clientHeight - nodes[0].offsetTop > 120) return split(nodes[0], ans);
    nodes.forEach(n => n.remove()); body = page(false); nodes.forEach(n => body.appendChild(n));
    if (!fits() && ans) { nodes[0].remove(); body.appendChild(nodes[0]); split(nodes[0], ans); }
  };
  const split = (block, ans) => {
    const words = ans.textContent.split(/(\s+)/); let lo = 0, hi = words.length;
    while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); ans.textContent = words.slice(0, mid).join(''); if (fits()) lo = mid; else hi = mid - 1; }
    ans.textContent = words.slice(0, lo).join('');
    const rest = words.slice(lo).join('').trim(); if (!rest) return;
    const cont = block.cloneNode(true); cont.querySelector('.n').style.visibility = 'hidden';
    cont.querySelector('.qt').textContent = cont.querySelector('.qt').textContent + ' ' + t.cont; cont.querySelector('.a').textContent = rest;
    body = page(false); body.appendChild(cont);
    if (!fits()) split(cont, cont.querySelector('.a'));
  };
  // ---- content
  place(`<p class="p-intro">${esc(lang === 'ar' ? 'إجابات العميل على استبيان الهوية البصرية، مُعدّة لبدء المشروع.' : 'The client’s answers to the brand identity questionnaire, prepared to start the project.')}</p>`);
  let part = 0, qn = 0;
  const sec = title => `<div class="sec"><h3>${esc(title)}:</h3><i></i><small>${t.part} ${String(++part).padStart(2, '0')}</small></div>`;
  const kv = keys => `<dl class="kv">${keys.filter(k => a[k]).map(k => `<dt>${esc(t.labels[k])}</dt><dd ${['email', 'phone', 'links'].includes(k) ? 'dir="ltr" style="text-align:start"' : ''}>${esc(k === 'contact' ? ZS.display(ZS.steps[0].fields.find(f => f.id === 'contact'), a.contact) : a[k])}</dd>`).join('')}</dl>`;
  place(sec(t.details) + kv(['fullName', 'email', 'phone', 'company', 'country', 'links', 'contact']));
  const steps = ZS.steps.filter(s => !['client', 'files', 'review'].includes(s.id));
  for (const s of steps) {
    let first = true;
    for (const f of s.fields) {
      if (f.when && !f.when(a)) continue;
      const v = a[f.id];
      let ans;
      if (['multi', 'checks', 'logostyle'].includes(f.type) || f.type === 'choice') {
        const vals = v === undefined || v === null || v === '' ? [] : (Array.isArray(v) ? v : [v]); const items = vals.map(x => ZS.display(f, f.type === 'choice' ? x : [x])).filter(Boolean); ans = items.length ? `<div class="p-chips">${items.map(x => `<span class="p-chip">${esc(x)}</span>`).join('')}</div>` : null;
      } else if (f.type === 'links') {
        const l = (v || []).map(x => x.trim()).filter(Boolean);
        ans = l.length ? `<div class="p-links">${l.map(u => `<div><b>${esc(ZS.platform(u)[1] || '')}</b><span dir="ltr">${esc(u)}</span></div>`).join('')}</div>` : null;
      } else if (f.type === 'toggle') { const d = ZS.display(f, v); ans = d ? `<div class="p-chips"><span class="p-chip">${esc(d)}</span></div>` : null; }
      const isTxt = !['links', 'multi', 'checks', 'logostyle', 'choice', 'toggle'].includes(f.type);
      const ansHtml = isTxt ? `<div class="a txt ${v ? '' : 'none'}" ${['url', 'email', 'tel'].includes(f.type) ? 'dir="ltr"' : 'dir="auto"'}>${esc(v || (f.refs && S.refs && (S.refs[f.id] || []).length ? t.refs + ' ↓' : t.none))}</div>`
                         : `<div class="a ${ans ? '' : 'none'}">${ans || esc(t.none)}</div>`;
      const block = `<div class="q"><div class="n">${String(++qn).padStart(2, '0')}</div><div class="qt">${esc(L(f.label))}</div>${ansHtml}</div>`;
      if (first) { place(`<div>${sec(L(s.title).join(' ').replace(/\.$/, ''))}${block}</div>`); first = false; } else place(block);
      const refs = f.refs && S.refs && S.refs[f.id] ? S.refs[f.id].filter(r => r.thumb) : [];
      for (let k = 0; k < refs.length; k += 4) place(`<div class="thumbs refs">${refs.slice(k, k + 4).map(r => `<figure><div class="im" style="background-image:url(${r.thumb})"></div></figure>`).join('')}</div>`);
    }
  }
  // files
  const files = S.files.filter(f => f.status !== 'error' && f.status !== 'lost');
  const imgs = files.filter(f => f.thumb).slice(0, 8);
  place(`<div>${sec(t.files)}<div class="q"><div class="n last">${String(++qn).padStart(2, '0')}</div><div class="qt">${esc(t.files)} (${files.length})</div><div class="a txt ${files.length ? '' : 'none'}" dir="auto">${esc(files.map(f => f.name).join('\n') || t.none)}</div></div></div>`);
  if (imgs.length) place(`<div class="thumbs">${imgs.map(f => `<figure><div class="im" style="background-image:url(${f.thumb})"></div><figcaption>${esc(f.name)}</figcaption></figure>`).join('')}</div>`);
  if (a.bigLink) place(`<dl class="kv"><dt>${esc(t.link)}</dt><dd dir="ltr" style="text-align:start">${esc(a.bigLink)}</dd></dl>`);
  if (a.notes) { const nf = ZS.steps.find(s => s.id === 'review').fields[0]; place(`<div class="q"><div class="n last">${String(++qn).padStart(2, '0')}</div><div class="qt">${esc(L(nf.label))}</div><div class="a txt" dir="auto">${esc(a.notes)}</div></div>`); }
  place(`<div class="end">${t.end(esc(ref), esc(dateLong))}</div>`);
  pages.forEach((p, i) => p.querySelector('.pn').textContent = i + 1);
  // ---- render
  await document.fonts.ready;
  const {jsPDF} = window.jspdf;
  const doc = new jsPDF({unit: 'pt', format: [W, H], compress: true});
  const opts = {pixelRatio: 2.4, quality: .9, backgroundColor: '#ffffff', cacheBust: false};
  try { opts.fontEmbedCSS = await htmlToImage.getFontEmbedCSS(pages[0]); } catch (e) { /* fall back to default embedding */ }
  await htmlToImage.toJpeg(pages[0], opts); // warm-up render (Safari loads fonts/images on first pass)
  for (let i = 0; i < pages.length; i++) {
    const img = await htmlToImage.toJpeg(pages[i], opts);
    if (i) doc.addPage([W, H]);
    doc.addImage(img, 'JPEG', 0, 0, W, H, undefined, 'FAST');
  }
  doc.setProperties({title: `Client Brief ${ref} — ${brand}`, author: a.fullName || '', creator: 'brief.zakariasekkine.com', subject: 'Brand identity questionnaire'});
  root.remove();
  const blob = doc.output('blob');
  const safe = s => String(s).replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').slice(0, 40);
  return {blob, filename: `Brief_${safe(brand)}_${ref}.pdf`, ref, pages: pages.length};
}};
})();
