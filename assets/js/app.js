/* Zakaria Sekkine — Client Hub & Brief: application logic (vanilla JS, no build step). */
(() => {
'use strict';
const C = ZS.config, UI = ZS.ui, STEPS = ZS.steps;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'zs-brief-v1', LKEY = 'zs-lang';
const store = (o => ({get: k => { try { return o().getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { o().setItem(k, v); } catch (e) { /* storage unavailable */ } }}));
const LS = store(() => localStorage), SS = store(() => sessionStorage);
const FILES = new Map();          // in-memory File objects (not persisted)
const ACCEPT = /\.(png|jpe?g|webp|gif|svg|heic|pdf|ai|eps|psd|zip|docx?|pptx?|xlsx?|txt|mp4|mov)$/i;

const ICON = {
  arrow: '<svg class="flip" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg class="flip" viewBox="0 0 16 16" fill="none"><path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  down: '<svg viewBox="0 0 16 16" fill="none"><path d="M8 2v8M4.5 6.5L8 10l3.5-3.5M3 13.5h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 20 20" fill="none" width="20"><path d="M10 13V3M6 7l4-4 4 4M3.5 13.5v2A1.5 1.5 0 005 17h10a1.5 1.5 0 001.5-1.5v-2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  folio: '<svg viewBox="0 0 48 48" fill="none"><rect x="6" y="12" width="30" height="22" rx="3.5" stroke="currentColor" stroke-width="2.4"/><path d="M12 6h28a3 3 0 013 3v19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M10 29l7-7 5 5 4-4 6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27.5" cy="19.5" r="2.5" fill="currentColor"/><path d="M10 40h24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  brief: '<svg class="ic-brief" viewBox="0 0 48 48" fill="none"><rect x="9" y="6" width="26" height="34" rx="4" stroke="currentColor" stroke-width="2.4"/><path class="w1" d="M15 15h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path class="w2" d="M15 21h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path class="w3" d="M15 27h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><g class="pen"><path d="M31 37l9-9 3 3-9 9h-3v-3z" fill="currentColor"/></g></svg>',
  stack: '<svg class="ic-stack" viewBox="0 0 48 48" fill="none"><g class="s3"><rect x="10" y="13" width="28" height="22" rx="3.5" stroke="currentColor" stroke-width="2.2" fill="rgba(255,255,255,.04)"/></g><g class="s2"><rect x="10" y="13" width="28" height="22" rx="3.5" stroke="currentColor" stroke-width="2.2" fill="rgba(40,14,70,.55)"/></g><g class="s1"><rect x="10" y="13" width="28" height="22" rx="3.5" stroke="currentColor" stroke-width="2.4" fill="rgba(30,10,52,.9)"/><path d="M14 31l6-6 4.5 4.5 3.5-3.5 6 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="29.5" cy="19.5" r="2.3" fill="currentColor"/></g></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="5.5" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.2" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  be: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.2 11.4c.9-.4 1.4-1.1 1.4-2.1 0-2-1.5-2.8-3.4-2.8H2v11h4.5c2 0 3.8-1 3.8-3.2 0-1.4-.7-2.5-2.1-2.9zM4.3 8.4h1.8c.8 0 1.4.3 1.4 1.1 0 .8-.5 1.1-1.3 1.1H4.3V8.4zm2 7.2h-2v-2.8h2.1c.9 0 1.5.4 1.5 1.4s-.7 1.4-1.6 1.4zM15.4 7.1h4.6v1.2h-4.6zM17.8 9.6c-2.5 0-4.1 1.8-4.1 4.1 0 2.4 1.5 4.1 4.1 4.1 1.9 0 3.2-.9 3.8-2.7h-2c-.2.6-.9.9-1.7.9-1.1 0-1.8-.6-1.9-1.8H22c.2-2.6-1.2-4.6-4.2-4.6zm-1.8 3.2c.1-.9.7-1.5 1.7-1.5.9 0 1.5.5 1.6 1.5h-3.3z"/></svg>',
  li: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4v11H3v-11zm6.5 0h3.8v1.6h.1c.5-1 1.8-1.9 3.6-1.9 3.9 0 4.6 2.5 4.6 5.8v5.5h-4v-4.9c0-1.2 0-2.7-1.6-2.7s-1.9 1.3-1.9 2.6v5h-4v-11z"/></svg>',
  sun: '<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.4"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  grid: '<svg viewBox="0 0 16 16" fill="none"><rect x="2.5" y="2.5" width="4.4" height="4.4" rx="1.3" stroke="currentColor" stroke-width="1.4"/><rect x="9.1" y="2.5" width="4.4" height="4.4" rx="1.3" stroke="currentColor" stroke-width="1.4"/><rect x="2.5" y="9.1" width="4.4" height="4.4" rx="1.3" stroke="currentColor" stroke-width="1.4"/><rect x="9.1" y="9.1" width="4.4" height="4.4" rx="1.3" stroke="currentColor" stroke-width="1.4"/></svg>',
  fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>',
  tt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></svg>',
  plus: '<svg viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 16 16" fill="none"><path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  flip: '<svg viewBox="0 0 16 16" fill="none" width="14"><path d="M13 6.5A5.5 5.5 0 0 0 3.2 4.6M3 9.5a5.5 5.5 0 0 0 9.8 1.9M3 2.5v2.6h2.6M13 13.5v-2.6h-2.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/* ---------------- state ---------------- */
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const fresh = lang => ({v: 1, id: uid(), lang, step: -1, maxStep: 0, answers: {}, files: [], refs: {}, startedAt: new Date().toISOString(), submitted: null});
let lang = LS.get(LKEY) || ((navigator.language || '').startsWith('ar') ? 'ar' : 'en');
let S = (() => { try { const s = JSON.parse(LS.get(KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } })() || fresh(lang);
S.refs = S.refs || {};
// progress saved by an older version of the brief may point past the last step: bring it back in range
if (!(S.step >= -1 && S.step < STEPS.length)) S.step = STEPS.length - 1;
if (!(S.maxStep >= 0 && S.maxStep < STEPS.length)) S.maxStep = Math.max(0, Math.min(S.step, STEPS.length - 1));
for (const f of S.files) if (f.status === 'uploading' || f.status === 'local') { f.status = f.fileId ? 'done' : 'lost'; }
let saveT;
function save(now) {
  clearTimeout(saveT); setSaved(true);
  const run = () => {
    let ok = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { ok = false; }
    if (!ok) { const lite = {...S, refs: Object.fromEntries(Object.entries(S.refs || {}).map(([k, v]) => [k, v.map(r => ({...r, thumb: ''}))]))}; LS.set(KEY, JSON.stringify(lite)); }
    setSaved(false);
  };
  now ? run() : (saveT = setTimeout(run, 450));
}
function setSaved(busy) { const el = $('.hud .saved'); if (el) { el.classList.toggle('busy', busy); el.textContent = busy ? t('saving') : t('saved'); } }
const t = k => UI[lang][k];
const L = v => (v && typeof v === 'object' && 'en' in v) ? v[lang] : v;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const visible = (f, a = S.answers) => !f.when || f.when(a);

/* ---------------- shell ---------------- */
let MARK = '';
async function loadMark() {
  try { MARK = await (await fetch('assets/img/mark.svg')).text(); } catch (e) { MARK = ''; }
  $$('.mk').forEach(el => el.innerHTML = MARK);
}
function setLang(l) {
  lang = l; S.lang = l; LS.set(LKEY, l); save(true);
  document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = t('lang'); paintMenu();
  $('#hubYear').textContent = t('hubYear');
  route(true);
}

/* ---------------- intro ---------------- */
function intro(force) {
  const el = $('#intro');
  if (!force && SS.get('zs-nointro')) { el.classList.add('out'); return; } // test hook only
  el.classList.remove('out');
  const m = $('.mark', el); m.innerHTML = MARK + '<div class="sheen"></div>';
  const soft = 'cubic-bezier(.22,1,.36,1)', glide = 'cubic-bezier(.45,0,.25,1)';
  const halo = $('.halo', el); halo.getAnimations().forEach(a => a.cancel());
  // one continuous, soft motion: the halo breathes in, the mark rises out of a blur
  halo.animate([{opacity: 0, transform: 'scale(.7)'}, {opacity: 1, transform: 'scale(1)'}], {duration: 2800, easing: soft, fill: 'forwards'});
  m.animate([{opacity: 0, transform: 'translateY(16px) scale(.96)', filter: 'blur(16px)'},
             {opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0)'}], {duration: 1900, delay: 150, easing: soft, fill: 'both'});
  $$('path', m).forEach((p, i) => p.animate([{fillOpacity: 0}, {fillOpacity: 1}], {duration: 1500, delay: 250 + i * 90, easing: glide, fill: 'both'}));
  m.animate([{transform: 'scale(1)'}, {transform: 'scale(1.015)'}, {transform: 'scale(1)'}], {duration: 2400, delay: 2050, easing: glide, composite: 'add'});
  $('.sheen', m).animate([{opacity: 0, backgroundPosition: '160% 0'}, {opacity: .9, offset: .35}, {opacity: .9, offset: .65}, {opacity: 0, backgroundPosition: '-60% 0'}],
    {duration: 1800, delay: 1500, easing: glide, fill: 'forwards'});
  clearTimeout(intro.t); intro.t = setTimeout(endIntro, 3900);
}
function endIntro() {
  clearTimeout(intro.t); const m = $('#intro .mark');
  m && m.animate([{opacity: 1, transform: 'scale(1)', filter: 'blur(0)'}, {opacity: 0, transform: 'scale(1.03)', filter: 'blur(10px)'}], {duration: 1000, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards'});
  setTimeout(() => { $('#intro').classList.add('out'); if (route.cur === 'hub') renderHub(); }, 280);
}

function paintMenu() { const b = $('#menuBtn'); if (b) { b.innerHTML = `${ICON.grid}<span>${t('menu')}</span>`; b.setAttribute('aria-label', t('menu')); } }

/* ---------------- router ---------------- */
function route(soft) {
  const h = location.hash.replace(/^#\/?/, '');
  const [name] = h.split('/');
  $$('.view').forEach(v => v.classList.remove('on'));
  document.body.dataset.route = ['brief', 'profile', 'portfolio'].includes(name) ? name : 'hub';
  closeDeck(true);
  if (name === 'portfolio') { route.cur = 'hub'; $('#view-hub').classList.add('on'); renderHub(); openDeck(); return; }
  if (name === 'brief') { route.cur = 'brief'; $('#view-brief').classList.add('on'); renderBrief(!soft); return; }
  if (name === 'profile') { route.cur = 'profile'; $('#view-profile').classList.add('on'); renderProfile(); window.scrollTo(0, 0); return; }
  route.cur = 'hub'; $('#view-hub').classList.add('on'); renderHub();
}

/* ---------------- hub ---------------- */
function renderHub() {
  const v = $('#view-hub');
  v.innerHTML = `<section class="hub"><div class="reveal">
    <p class="eyebrow">${t('eyebrow')}</p>
    <h1>${esc(t('hubTitle'))}</h1>
    <p class="sub">${esc(t('hubSub'))}</p>
    <div class="tiles">
      <a class="tile" href="#brief"><div class="face f-brief"><div class="aura"></div><div class="shine"></div><div class="glyph">${ICON.brief}</div></div><div><b>${t('tBrief')}</b><span>${t('tBriefSub')}</span></div></a>
      <a class="tile" href="#profile"><div class="face f-profile"><div class="glyph mk">${MARK}</div></div><div><b>${t('tProfile')}</b><span>${t('tProfileSub')}</span></div></a>
      <a class="tile" href="#portfolio"><div class="face f-portfolio"><div class="aura"></div><div class="glyph">${ICON.stack}</div></div><div><b>${t('tPortfolio')}</b><span>${t('tPortfolioSub')}</span></div></a>
    </div></div>
    <footer><span>${esc(t('foot'))}</span><button id="replay">${t('replay')}</button></footer></section>`;
  $('#replay', v).onclick = () => intro(true);
}

/* ---------------- brief ---------------- */
const total = STEPS.length;
function renderBrief(animate) {
  const v = $('#view-brief');
  if (S.submitted) return renderSuccess(v);
  if (S.step < 0) return renderWelcome(v);
  const step = STEPS[S.step];
  const n = String(S.step + 1).padStart(2, '0');
  v.innerHTML = `<div class="brief">
    <aside class="side reveal">
      <p class="eyebrow"><b>${n}</b> — ${esc(L(step.part))}</p>
      <h2 class="title">${esc(L(step.title)[0])}<span>${esc(L(step.title)[1])}</span></h2>
      <p class="lead">${esc(L(step.intro))}</p>
      <ol class="index">${STEPS.map((s, i) => `<li class="${i < S.step ? 'done' : ''} ${i === S.step ? 'cur' : ''}"><button data-go="${i}" ${i > S.maxStep ? 'disabled' : ''}><span class="n">${String(i + 1).padStart(2, '0')}</span>${esc(L(s.title).join(' ').replace(/\.$/, ''))}<span class="bar"></span></button></li>`).join('')}</ol>
    </aside>
    <section class="panel"><form class="stepbody ${animate ? 'anim-in' : ''}" novalidate autocomplete="on"></form></section>
  </div>
  <div class="hud"><div class="in-hud">
    <span class="count">${n} <em>/ ${String(total).padStart(2, '0')}</em></span>
    <span class="track"><i style="width:${(S.step + 1) / total * 100}%"></i></span>
    <span class="saved">${t('saved')}</span>
    <button class="btn ghost" id="bBack">${ICON.back}<span>${t('back')}</span></button>
    <button class="btn primary" id="bNext">${S.step === total - 1 ? t('submit') : t('next')}${ICON.arrow}</button>
  </div></div>`;
  fillStep();
  $$('[data-go]', v).forEach(b => b.onclick = () => go(+b.dataset.go));
  $('#bBack', v).onclick = () => go(S.step - 1);
  $('#bNext', v).onclick = () => S.step === total - 1 ? submit() : next();
  window.scrollTo({top: 0, behavior: animate ? 'instant' : 'smooth'});
}

function fillStep() {
  const step = STEPS[S.step], form = $('.stepbody');
  const html = [];
  if (step.id === 'review') html.push(reviewHTML());
  let row = [];
  const flush = () => { if (row.length) { html.push(`<div class="row">${row.join('')}</div>`); row = []; } };
  for (const f of step.fields) {
    if (!visible(f)) continue;
    const h = fieldHTML(f);
    if (f.half) row.push(h); else { flush(); html.push(h); }
  }
  flush();
  if (step.id === 'review') html.push(`<div class="actions"><button type="button" class="btn ghost" id="bPdf">${ICON.down}${t('previewPdf')}</button></div><div id="submitNote"></div>`);
  form.innerHTML = html.join('');
  bindStep(form, step);
}

function fieldHTML(f) {
  const a = S.answers[f.id];
  const lbl = f.label ? `<label for="f-${f.id}"><span>${esc(L(f.label))}</span>${f.req ? '' : `<em class="opt">${t('optional')}</em>`}</label>` : '';
  const hint = f.hint ? `<p class="hint">${esc(L(f.hint))}</p>` : (f.max && f.type !== 'logostyle' ? `<p class="hint">${t('chooseUpTo')(f.max)}</p>` : '');
  const err = `<p class="err" role="alert"></p>`;
  const ph = f.ph ? ` placeholder="${esc(L(f.ph))}"` : '';
  let ctl = '';
  switch (f.type) {
    case 'text': case 'email': case 'tel': case 'url': case 'date':
      ctl = `<input class="in" id="f-${f.id}" name="${f.id}" type="${f.type === 'url' ? 'text' : f.type}" ${f.type === 'email' || f.type === 'tel' || f.type === 'url' ? 'dir="ltr"' : ''} ${f.auto ? `autocomplete="${f.auto}"` : ''} value="${esc(a || '')}"${ph}>`; break;
    case 'textarea':
      ctl = `<textarea class="in" id="f-${f.id}" name="${f.id}" rows="${f.rows || 3}"${ph}>${esc(a || '')}</textarea>`;
      if (f.refs) ctl += `<div class="refs"><div class="rf-list">${(S.refs[f.id] || []).map(refRow).join('')}</div><label class="rf-add" tabindex="0"><input type="file" accept="image/*" multiple hidden>${ICON.up}<span>${t('addImgs')}</span></label></div>`;
      break;
    case 'choice': case 'multi':
      ctl = `<div class="chips" role="group">${f.options.map(([v, l]) => { const on = f.type === 'choice' ? a === v : (a || []).includes(v); return `<button type="button" class="chip" data-v="${v}" aria-pressed="${on}"><span class="tick"></span>${esc(L(l))}</button>`; }).join('')}</div>`; break;
    case 'checks':
      ctl = `<div class="checks">${f.options.map(([v, l]) => `<button type="button" class="check" data-v="${v}" aria-pressed="${(a || []).includes(v)}"><span class="box"></span><span>${esc(L(l))}</span></button>`).join('')}</div>`; break;
    case 'toggle':
      ctl = `<button type="button" class="toggle" data-toggle aria-pressed="${!!a}"><span class="sw"></span><span>${esc(f.id === 'confirm' ? t('confirmLabel') : L(f.label))}</span></button>`;
      return `<div class="field ${f.half ? '' : 'full'}" data-f="${f.id}">${ctl}${err}</div>`;
    case 'logostyle':
      ctl = `<div class="styles">${ZS.logoStyles.map(s => { const i = (a || []).indexOf(s.id); return `<button type="button" class="style" data-v="${s.id}" aria-pressed="${i > -1}"><span class="num">${i > -1 ? i + 1 : ''}</span><span class="hd"><b>${esc(L(s.name))}</b><small>${s.en}</small></span><span class="lg">${s.logos.map(k => `<i style="-webkit-mask-image:url(assets/logos/${k}.svg);mask-image:url(assets/logos/${k}.svg)" role="img" aria-label="${k}"></i>`).join('')}</span></button>`; }).join('')}</div>`; break;
    case 'packs':
      ctl = `<div class="packs">${ZS.packs.map(p => `<button type="button" class="pack" data-v="${p.id}" aria-pressed="${a === p.id}"><span class="dot"></span><span class="nm"><b>${p.name}</b><span>${esc(L(p.sub))}</span>${p.tag ? `<em class="tag ${p.tag === 'Extra' ? 'x' : ''}">${p.tag}</em>` : ''}</span><span class="pr">${C.showPrices && p.price ? `<b>${p.price}</b>` : ''}<small>${esc(L(p.time))}</small></span><p>${esc(L(p.desc))}</p></button>`).join('')}</div>`; break;
    case 'links': {
      const rows = (a && a.length ? a : ['']);
      ctl = `<div class="lk-list">${rows.map((u, i) => linkRow(u, i)).join('')}</div><button type="button" class="lk-add">${ICON.plus}<span>${t('addLink')}</span></button>`; break;
    }
    case 'files':
      ctl = `<label class="drop" tabindex="0"><input type="file" multiple hidden id="fileIn"><span class="ic">${ICON.up}</span><b>${t('drop')}</b><span>${t('dropSub')}</span></label><div class="flist">${S.files.map(fileRow).join('')}</div>`; break;
  }
  return `<div class="field ${f.half ? '' : 'full'}" data-f="${f.id}">${lbl}${hint}${ctl}${err}</div>`;
}

function bindStep(form, step) {
  form.onsubmit = e => e.preventDefault();
  for (const f of step.fields) {
    if (!visible(f)) continue;
    const box = $(`[data-f="${f.id}"]`, form); if (!box) continue;
    const clear = () => box.classList.remove('bad');
    const input = $('.in', box);
    if (input) {
      input.oninput = () => { S.answers[f.id] = input.value; clear(); save(); };
      input.onkeydown = e => { if (e.key === 'Enter' && input.tagName !== 'TEXTAREA') { e.preventDefault(); next(); } };
    }
    if (f.type === 'choice') $$('.chip', box).forEach(b => b.onclick = () => { S.answers[f.id] = S.answers[f.id] === b.dataset.v && !f.req ? '' : b.dataset.v; clear(); save(); rerender(); });
    if (f.type === 'multi' || f.type === 'checks' || f.type === 'logostyle') $$('[data-v]', box).forEach(b => b.onclick = () => {
      const arr = [...(S.answers[f.id] || [])], i = arr.indexOf(b.dataset.v);
      if (i > -1) arr.splice(i, 1); else { if (f.max && arr.length >= f.max) { if (f.max === 1 || f.type === 'logostyle') arr.shift(); else { showErr(box, t('errMax')(f.max)); return; } } arr.push(b.dataset.v); }
      S.answers[f.id] = arr; clear(); save(); rerender();
    });
    if (f.type === 'packs') $$('.pack', box).forEach(b => b.onclick = () => { S.answers.pack = b.dataset.v; if (b.dataset.v !== 'premium') S.answers.express = false; clear(); save(); rerender(); });
    if (f.type === 'toggle') $('[data-toggle]', box).onclick = () => { S.answers[f.id] = !S.answers[f.id]; clear(); save(); rerender(); };
    if (f.type === 'files') bindFiles(box);
    if (f.refs) bindRefs(box, f.id);
    if (f.type === 'links') bindLinks(box, f.id);
  }
  const pdfB = $('#bPdf', form); if (pdfB) pdfB.onclick = () => downloadPdf();
  $$('[data-edit]', form).forEach(b => b.onclick = () => { S.returnToReview = true; go(+b.dataset.edit); });
}
function rerender() { const y = window.scrollY; fillStep(); window.scrollTo(0, y); }
function showErr(box, msg) { box.classList.add('bad'); $('.err', box).textContent = msg; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }

/* ---------------- validation & navigation ---------------- */
function validate(i) {
  const errs = [], a = S.answers;
  for (const f of STEPS[i].fields) {
    if (!visible(f)) continue;
    const v = a[f.id], empty = v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && !v.length);
    if (f.req && empty) { errs.push([f.id, f.id === 'confirm' ? t('errRequired') : t('errRequired')]); continue; }
    if (empty) continue;
    if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim())) errs.push([f.id, t('errEmail')]);
    if (f.type === 'tel' && String(v).replace(/[^\d]/g, '').length < 7) errs.push([f.id, t('errPhone')]);
    if (f.type === 'url' && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+\S*$/i.test(String(v).trim())) errs.push([f.id, t('errUrl')]);
    if (f.max && Array.isArray(v) && v.length > f.max) errs.push([f.id, t('errMax')(f.max)]);
  }
  return errs;
}
function next() {
  const errs = validate(S.step);
  if (errs.length) {
    errs.forEach(([id, m]) => { const b = $(`[data-f="${id}"]`); if (b) showErr(b, m); });
    const first = $(`[data-f="${errs[0][0]}"]`); first && first.scrollIntoView({behavior: 'smooth', block: 'center'});
    const fi = first && $('.in', first); fi && setTimeout(() => fi.focus({preventScroll: true}), 350);
    return;
  }
  if (S.returnToReview) { S.returnToReview = false; return go(total - 1); }
  go(S.step + 1);
}
function go(i) {
  if (i < -1 || i >= total) return;
  const body = $('.stepbody');
  const apply = () => { S.step = i; S.maxStep = Math.max(S.maxStep, i); save(true); renderBrief(true); };
  if (body) { body.classList.add('anim-out'); setTimeout(apply, 260); } else apply();
}

/* ---------------- welcome & success ---------------- */
function renderWelcome(v) {
  const started = Object.keys(S.answers).length > 0;
  v.innerHTML = `<section class="center reveal">
    <p class="eyebrow">${t('welcomeEyebrow')}</p>
    <h2 class="title">${esc(t('welcomeTitleA'))}<span>${esc(t('welcomeTitleB'))}</span></h2>
    <p class="lead">${esc(t('welcomeText'))}</p>
    <div class="metas">${t('welcomeMeta').map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>
    <div class="roadmap">${t('welcomeSteps').map((s, i) => `<span><b>0${i + 1}</b>${esc(s)}</span>`).join('')}</div>
    ${started ? `<p class="notice">${esc(t('resume'))}</p>` : ''}
    <div class="actions"><button class="btn primary" id="bStart">${started ? t('resumeBtn') : t('start')}${ICON.arrow}</button>
    ${started ? `<button class="btn ghost" id="bRestart">${t('restart')}</button>` : ''}<a class="btn ghost" href="#hub">${t('home')}</a></div>
  </section>`;
  $('#bStart', v).onclick = () => go(started ? Math.min(S.maxStep, total - 1) : 0);
  const r = $('#bRestart', v); if (r) r.onclick = () => { S = fresh(lang); FILES.clear(); save(true); renderBrief(true); };
}
function renderSuccess(v) {
  const P = C.profile, a = S.answers, ref = S.submitted.ref;
  const msg = lang === 'ar' ? `مرحباً زكرياء، أرسل لك استبيان المشروع (${ref}) — ${a.fullName || ''}${a.company ? '، ' + a.company : ''}. الملف مرفق.` : `Hello Zakaria, here is my project brief (${ref}) — ${a.fullName || ''}${a.company ? ', ' + a.company : ''}. The PDF is attached.`;
  const subj = `Project brief ${ref}${a.company ? ' — ' + a.company : ''}`;
  v.innerHTML = `<section class="center reveal">
    <p class="eyebrow">${esc(t('successEyebrow'))}</p>
    <h2 class="title">${esc(t('successA'))}<span>${esc(t('successB'))}</span></h2>
    <p class="lead">${esc(t('successText'))}</p>
    <div><span class="refchip"><small>${t('reference').toUpperCase()}</small>${esc(ref)}</span></div>
    <div class="actions"><a class="btn primary" href="https://wa.me/${P.whatsapp}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ICON.wa}${t('sendWa')}</a>
      <a class="btn ghost" href="mailto:${P.email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(msg)}">${ICON.mail}${t('sendMail')}</a></div>
    <div class="actions"><button class="btn ghost" id="bDl">${ICON.down}${t('downloadPdf')}</button><button class="btn ghost" id="bNew">${t('newBrief')}</button><a class="btn ghost" href="#hub">${t('home')}</a></div>
  </section>`;
  $('#bDl', v).onclick = () => downloadPdf();
  $('#bNew', v).onclick = () => { S = fresh(lang); FILES.clear(); lastPdf = null; save(true); renderBrief(true); };
}

/* ---------------- review ---------------- */
function display(f, v) {
  if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return null;
  const opt = id => { const o = (f.options || []).find(x => x[0] === id); return o ? L(o[1]) : id; };
  switch (f.type) {
    case 'choice': return opt(v);
    case 'multi': case 'checks': return v.map(opt).join(lang === 'ar' ? '، ' : ', ');
    case 'logostyle': return v.map(id => L(ZS.logoStyles.find(s => s.id === id).name)).join(lang === 'ar' ? '، ' : ', ');
    case 'packs': { const p = ZS.packs.find(x => x.id === v); return p ? `${p.name} — ${L(p.sub)}${C.showPrices && p.price ? ', ' + p.price : ''}` : v; }
    case 'toggle': return v ? (lang === 'ar' ? 'نعم' : 'Yes') : null;
    case 'links': { const l = (v || []).map(x => x.trim()).filter(Boolean); return l.length ? l.join('\n') : null; }
    case 'files': return S.files.filter(x => x.status !== 'error' && x.status !== 'lost').map(x => x.name).join('\n') || null;
    default: { const n = f.refs ? (S.refs[f.id] || []).length : 0; return n ? `${String(v || '').trim()}${String(v || '').trim() ? ' · ' : ''}${t('imgCount')(n)}` : String(v); }
  }
}
ZS.display = (f, v) => display(f, v);
function reviewHTML() {
  return `<div class="rv">${STEPS.slice(0, -1).map((s, i) => `<section class="rvs"><header><b><span class="eyebrow">${String(i + 1).padStart(2, '0')}</span>${esc(L(s.title).join(' ').replace(/\.$/, ''))}</b><button type="button" data-edit="${i}">${t('edit')}</button></header><dl>${
    s.fields.filter(f => visible(f) && f.label).map(f => { const d = display(f, f.type === 'files' ? 1 : (f.refs && (S.refs[f.id] || []).length && !S.answers[f.id] ? ' ' : S.answers[f.id])); return `<dt>${esc(L(f.label))}</dt><dd class="${d ? '' : 'no'}">${esc(d || t('empty'))}</dd>`; }).join('')}</dl></section>`).join('')}</div>`;
}

/* ---------------- link lists (competitors' Instagram, Facebook, sites…) ---------------- */
const platform = u => { const h = String(u || '').toLowerCase();
  if (/instagram\.com|instagr\.am|^@/.test(h)) return ['ig', 'Instagram']; if (/facebook\.com|fb\.com|fb\.me/.test(h)) return ['fb', 'Facebook'];
  if (/tiktok\.com/.test(h)) return ['tt', 'TikTok']; if (/linkedin\.com/.test(h)) return ['li', 'LinkedIn']; return ['globe', h ? t('website') : '']; };
ZS.platform = platform;
function linkRow(u, i) { const [ic, nm] = platform(u);
  return `<div class="lk" data-i="${i}"><span class="lk-ic" title="${esc(nm)}">${ICON[ic]}</span><input class="lk-in" type="text" dir="ltr" inputmode="url" autocomplete="off" spellcheck="false" placeholder="instagram.com/brand · facebook.com/brand" value="${esc(u)}"><button type="button" class="lk-rm" aria-label="${t('remove')}">${ICON.close}</button></div>`; }
function bindLinks(box, id) {
  const list = $('.lk-list', box), MAX = 10;
  const get = () => $$('.lk-in', list).map(x => x.value);
  const commit = () => { S.answers[id] = get().filter(x => x.trim()).length ? get() : []; save(); };
  const wire = () => {
    $$('.lk', list).forEach(row => {
      const inp = $('.lk-in', row), ic = $('.lk-ic', row);
      inp.oninput = () => { const [k, nm] = platform(inp.value); if (ic.dataset.k !== k) { ic.dataset.k = k; ic.innerHTML = ICON[k]; ic.classList.remove('pop'); void ic.offsetWidth; ic.classList.add('pop'); } ic.title = nm; commit(); };
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.lk-add', box).click(); } };
      $('.lk-rm', row).onclick = () => { if ($$('.lk', list).length === 1) { inp.value = ''; inp.oninput(); return; } row.classList.add('out'); setTimeout(() => { row.remove(); commit(); }, 220); };
    });
  };
  $('.lk-add', box).onclick = () => {
    const n = $$('.lk', list).length; if (n >= MAX) return;
    const last = $$('.lk-in', list).pop(); if (last && !last.value.trim()) { last.focus(); return; }
    list.insertAdjacentHTML('beforeend', linkRow('', n)); const row = list.lastElementChild; row.classList.add('lk-new'); wire(); $('.lk-in', row).focus();
  };
  wire();
}

/* ---------------- reference images (visual taste) ---------------- */
const REF_MAX = 6;
function refRow(r) { return `<figure class="rf" data-k="${r.key}"><span class="rf-im" style="background-image:url(${r.thumb})"></span><button type="button" class="rf-rm" aria-label="${t('remove') || 'Remove'}">${ICON.close}</button></figure>`; }
async function refThumb(file) {
  const bmp = await createImageBitmap(file); const s = Math.min(1, 560 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8);
}
function bindRefs(box, id) {
  const list = $('.rf-list', box), input = $('.rf-add input', box), add = $('.rf-add', box);
  const paint = () => { list.innerHTML = (S.refs[id] || []).map(refRow).join(''); bindRm(); };
  const bindRm = () => $$('.rf-rm', list).forEach(b => b.onclick = () => { const k = b.closest('.rf').dataset.k; S.refs[id] = (S.refs[id] || []).filter(r => r.key !== k); save(); paint(); });
  const addAll = async files => {
    box.classList.remove('bad');
    for (const file of files) {
      if (!/^image\//.test(file.type)) { showErr(box, `${file.name}: ${t('errType')}`); continue; }
      const arr = S.refs[id] = S.refs[id] || [];
      if (arr.length >= REF_MAX) { showErr(box, t('refMax')(REF_MAX)); break; }
      try { arr.push({key: uid(), name: file.name, thumb: await refThumb(file)}); } catch (e) { showErr(box, `${file.name}: ${t('errType')}`); continue; }
      paint(); const last = list.lastElementChild; if (last) last.classList.add('rf-new');
    }
    save();
  };
  input.onchange = () => { addAll([...input.files]); input.value = ''; };
  add.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
  ['dragenter', 'dragover'].forEach(ev => box.addEventListener(ev, e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); add.classList.add('over'); } }));
  ['dragleave', 'drop'].forEach(ev => box.addEventListener(ev, e => { e.preventDefault(); add.classList.remove('over'); }));
  box.addEventListener('drop', e => addAll([...e.dataTransfer.files]));
  bindRm();
}

/* ---------------- files ---------------- */
const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
function fileRow(f) {
  const st = {done: `<span class="ok">${t('uploaded')}</span>`, uploading: `<span>${t('uploading')}…</span>`, local: `<span class="ok">${t('readyLocal')}</span>`, error: `<span class="ko">${esc(f.error || t('failed'))}</span>`, lost: `<span class="ko">${t('failed')}</span>`}[f.status] || '';
  const ext = (f.name.split('.').pop() || '').slice(0, 4).toUpperCase();
  return `<div class="fitem" data-k="${f.key}"><span class="th" ${f.thumb ? `style="background-image:url(${f.thumb})"` : ''}>${f.thumb ? '' : esc(ext)}</span>
    <div><div class="nm" dir="auto">${esc(f.name)}</div><div class="meta"><span>${fmtSize(f.size)}</span>${st}</div>${f.status === 'uploading' ? `<div class="prog ${f.pct ? '' : 'indet'}"><i style="width:${f.pct || 0}%"></i></div>` : ''}</div>
    <button type="button" class="rm" aria-label="${t('remove')}">${ICON.close}</button></div>`;
}
function refreshFiles() { const l = $('.flist'); if (l) { l.innerHTML = S.files.map(fileRow).join(''); bindRows(); } }
function bindRows() { $$('.fitem .rm').forEach(b => b.onclick = () => { const k = b.closest('.fitem').dataset.k; S.files = S.files.filter(f => f.key !== k); FILES.delete(k); save(); refreshFiles(); }); }
function bindFiles(box) {
  const input = $('#fileIn', box), drop = $('.drop', box);
  input.onchange = () => { addFiles([...input.files]); input.value = ''; };
  drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => addFiles([...e.dataTransfer.files]));
  bindRows();
}
async function thumb(file) {
  if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return '';
  try {
    const bmp = await createImageBitmap(file); const s = Math.min(1, 360 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .78);
  } catch (e) { return ''; }
}
async function addFiles(list) {
  const box = $('[data-f="uploads"]');
  for (const file of list) {
    if (S.files.length >= C.maxFiles) { showErr(box, t('errCount')); break; }
    if (!ACCEPT.test(file.name)) { showErr(box, `${file.name}: ${t('errType')}`); continue; }
    if (file.size > C.maxFileMB * 1048576) { showErr(box, `${file.name}: ${t('errSize')}`); continue; }
    const f = {key: uid(), name: file.name, size: file.size, type: file.type || 'application/octet-stream', status: C.endpoint ? 'uploading' : 'local', thumb: await thumb(file)};
    FILES.set(f.key, file); S.files.push(f); save(); refreshFiles();
    if (C.endpoint) upload(f);
  }
}
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
async function upload(f) {
  const file = FILES.get(f.key); if (!file) { f.status = 'lost'; return refreshFiles(); }
  f.status = 'uploading'; f.pct = 0; refreshFiles();
  try {
    const data = await b64(file); f.pct = 35; refreshFiles();
    const tick = setInterval(() => { if (f.pct < 90) { f.pct += 5; refreshFiles(); } }, 600);
    const r = await api('upload', {id: S.id, name: f.name, type: f.type, data});
    clearInterval(tick);
    if (!r.ok) throw new Error(r.error || 'upload');
    f.fileId = r.fileId; f.status = 'done'; f.pct = 100;
  } catch (e) { f.status = 'error'; f.error = t('failed'); }
  save(); refreshFiles();
}

/* ---------------- server ---------------- */
async function api(action, data, ms = 120000) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(C.endpoint, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action, ...data}), signal: ctl.signal, redirect: 'follow'});
    return await r.json();
  } finally { clearTimeout(timer); }
}
function busy(msg) { const o = $('#busy'); o.classList.toggle('on', !!msg); if (msg) $('#busyMsg').textContent = msg; }
let lastPdf = null;
async function makePdf() { S.ref = S.ref || ZS.ref(S); save(true); busy(t('making')); try { lastPdf = await ZS.pdf.make(S, lang); return lastPdf; } finally { busy(); } }
async function downloadPdf() {
  try { const p = lastPdf || await makePdf(); const a = document.createElement('a'); a.href = URL.createObjectURL(p.blob); a.download = p.filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  catch (e) { console.error(e); note('failText', true); }
}
function note(key, isErr) { const n = $('#submitNote'); if (n) n.innerHTML = `<p class="notice ${isErr ? 'err' : ''}">${isErr ? `<b>${t('failTitle')}</b><br>` : ''}${esc(t(key))}</p>`; }
async function submit() {
  for (let i = 0; i < total; i++) if (validate(i).length) { if (i === S.step) return next(); S.returnToReview = i !== total - 1; return go(i); }
  const pending = S.files.filter(f => f.status === 'uploading');
  if (pending.length) { busy(t('uploading') + '…'); while (S.files.some(f => f.status === 'uploading')) await new Promise(r => setTimeout(r, 400)); busy(); }
  let pdf;
  try { pdf = await makePdf(); } catch (e) { console.error(e); return note('failText', true); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(pdf.blob); a.download = pdf.filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  S.submitted = {ref: pdf.ref, at: new Date().toISOString(), file: pdf.filename}; save(true);
  renderBrief(true);
}
ZS.state = () => S;

/* ---------------- profile (link page) + digital card ---------------- */
function qrSvg(text) {
  try {
    const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount();
    const eye = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    let bars = '';
    for (let c = 0; c < n; c++) { let r = 0; while (r < n) { if (q.isDark(r, c) && !eye(r, c)) { const s0 = r; while (r < n && q.isDark(r, c) && !eye(r, c)) r++; bars += `<rect x="${c + .09}" y="${s0 + .09}" width=".82" height="${r - s0 - .18}" rx=".41"/>`; } else r++; } }
    const eyes = [[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="2" fill="none" stroke="currentColor" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".9"/>`).join('');
    return `<svg viewBox="0 0 ${n} ${n}" fill="currentColor" role="img" aria-label="QR code">${bars}${eyes}</svg>`;
  } catch (e) { return ''; }
}
function vcard(P) {
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:${P.last};${P.first};;;`, `FN:${P.first} ${P.last}`, `TITLE:${P.role.en}`, `TEL;TYPE=CELL:${P.phone.replace(/\s+/g, '')}`, `EMAIL;TYPE=INTERNET:${P.email}`,
    ...(P.website ? [`URL:https://${P.website}`] : []), `X-SOCIALPROFILE;type=instagram:https://www.instagram.com/${P.instagram}/`, ...(P.linkedin ? [`X-SOCIALPROFILE;type=linkedin:${P.linkedin}`] : []), `ADR;TYPE=WORK:;;;;;;${P.location.en}`, 'END:VCARD'].join('\r\n');
}
function cardHTML(P) {
  const mecard = `MECARD:N:${P.last},${P.first};TEL:${P.phone.replace(/\s+/g, '')};EMAIL:${P.email};${P.website ? `URL:https://${P.website};` : (P.linkedin ? `URL:${P.linkedin};` : '')};`;
  return `<div class="dc-wrap" dir="ltr"><div class="dc-tilt"><div class="dc" role="button" tabindex="0" aria-pressed="false" aria-label="Flip the card">
    <div class="dc-face dc-front"><div class="dc-sheen"></div><div class="dc-in">
      <div class="dc-top"><b class="dc-brand">${esc(P.brand)}</b><div class="dc-r"><span class="dc-lab">${t('dcLabel')}</span><span class="dc-av"><i></i>${t('dcAvail')}</span></div></div>
      <div class="dc-bot"><div class="dc-l"><div><div class="dc-name">${esc(P.first)}<br>${esc(P.last)}</div><div class="dc-role">${esc(P.role.en)}</div></div>
        <div class="dc-meta"><div><span class="dc-lab">${t('dcBased')}</span><b>${esc(P.location.en)}</b></div><div><span class="dc-lab">Instagram</span><b>@${esc(P.instagram)}</b></div></div></div>
        <div class="dc-qr"><div class="dc-qrbox">${qrSvg(mecard)}</div><span class="dc-lab">${t('dcScan')}</span></div></div></div></div>
    <div class="dc-face dc-back"><div class="dc-in">
      <div class="dc-top"><b class="dc-brand sm">${esc(P.brand)}</b><span class="dc-lab">${t('dcContact')}</span></div>
      <div class="dc-grid"><div class="full"><span class="dc-lab">Email</span><a href="mailto:${P.email}">${esc(P.email)}</a></div>
        <div><span class="dc-lab">${t('dcMobile')}</span><a href="tel:${P.phone.replace(/\s+/g, '')}">${esc(P.phone)}</a></div>
        <div><span class="dc-lab">Instagram</span><a href="https://www.instagram.com/${P.instagram}/" target="_blank" rel="noopener">@${esc(P.instagram)}</a></div>
        ${P.linkedin ? `<div><span class="dc-lab">LinkedIn</span><a href="${P.linkedin}" target="_blank" rel="noopener">${esc(P.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a></div>` : ''}
        <div class="dc-btn"><button type="button" class="dc-save">${t('dcSave')}</button></div>
        ${P.linkedin || !P.website ? '' : `<div class="full"><span class="dc-lab">${t('dcWeb')}</span><a href="https://${P.website}" target="_blank" rel="noopener">${esc(P.website)}</a></div>`}</div>
</div></div>
  </div></div><p class="dc-hint">${esc(t('dcHint'))}</p></div>`;
}
function bindCard(root, P) {
  const card = $('.dc', root), tilt = $('.dc-tilt', root), sheen = $('.dc-sheen', root);
  const flip = () => { const f = card.getAttribute('aria-pressed') !== 'true'; card.setAttribute('aria-pressed', f); };
  card.onclick = e => { if (e.target.closest('a,button')) return; flip(); };
  card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } };
  $('.dc-save', root).onclick = e => { e.stopPropagation(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([vcard(P)], {type: 'text/vcard;charset=utf-8'})); a.download = `${P.first}_${P.last}.vcf`; document.body.appendChild(a); a.click(); a.remove(); };
  if (matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    tilt.onpointermove = e => { const r = tilt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tilt.style.transform = `perspective(1100px) rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg)`; sheen.style.backgroundPosition = `${50 + x * 80}% ${50 + y * 80}%`; };
    tilt.onpointerleave = () => { tilt.style.transform = 'perspective(1100px) rotateX(0) rotateY(0)'; };
  }
}
function renderProfile() {
  const P = C.profile, v = $('#view-profile');
  const soc = [['ig', `https://www.instagram.com/${P.instagram}/`, 'Instagram'], ['wa', `https://wa.me/${P.whatsapp}`, 'WhatsApp'], ['mail', `mailto:${P.email}`, 'Email'], ['be', P.behance, 'Behance'], ['li', P.linkedin, 'LinkedIn']].filter(x => x[1]);
  const links = [[t('lkBrief'), '#brief', 'brief'], [t('lkPortfolio'), '#portfolio', ''], [t('lkWhats'), `https://wa.me/${P.whatsapp}`, '', 'wa'], [t('lkInsta'), `https://www.instagram.com/${P.instagram}/`, '', 'ig'], ...(P.linkedin ? [['LinkedIn', P.linkedin, '', 'li']] : []), [t('lkMail'), `mailto:${P.email}`, '', 'mail'], ...P.work.map(w => [L(w.label), w.href, ''])];
  v.innerHTML = `<section class="prof"><article class="lt">
    <div class="lt-photo"><img src="assets/img/portrait.webp" alt="${esc(P.first + ' ' + P.last)}"><div class="lt-fade"></div>
      <div class="lt-id"><h1 class="lt-name">${esc(P.first)} <span>${esc(P.last)}</span></h1><p class="lt-role">${esc(L(P.role))}</p></div></div>
    <div class="lt-body">
      <div class="lt-soc">${soc.map(([k, h, n]) => `<a href="${h}" ${h.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} aria-label="${n}">${ICON[k]}</a>`).join('')}</div>
      <div class="lt-tabs" role="tablist"><i class="lt-thumb"></i><button role="tab" aria-selected="true" data-tab="links">${t('tabLinks')}</button><button role="tab" aria-selected="false" data-tab="card">${t('tabCard')}</button></div>
      <p class="lt-loc">${esc(L(P.reach))}</p>
      <div class="lt-pane on" data-pane="links">${links.map(([l, h, k, ic]) => `<a class="lt-link ${k ? 'hi' : ''}" href="${h}" ${h.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${ic ? `<span class="lt-ic">${ICON[ic]}</span>` : ''}${esc(l)}</a>`).join('')}</div>
      <div class="lt-pane" data-pane="card">${cardHTML(P)}</div>
    </div></article></section>`;
  const tabs = $$('.lt-tabs button', v), thumb = $('.lt-thumb', v);
  const sel = name => { tabs.forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name)); $$('.lt-pane', v).forEach(p => p.classList.toggle('on', p.dataset.pane === name)); $('.lt-tabs', v).dataset.on = name; };
  tabs.forEach(b => b.onclick = () => sel(b.dataset.tab));
  bindCard(v, P);
}

/* ---------------- portfolio deck ---------------- */
let di = 0, wheelLock = 0;
function openDeck() {
  const d = $('#deck'); const n = C.portfolio.pages;
  const nn = i => String(i + 1).padStart(2, '0');
  if (!d.dataset.built) {
    d.innerHTML = `<div class="prog"><i id="dProg"></i></div>
      <div class="top"><span class="t">${t('portfolioTitle').toUpperCase()}</span><button class="ib" id="dClose" aria-label="${t('close')}">${ICON.close}</button></div>
      <div class="glow" id="dGlow"></div>
      <div class="stage">${Array.from({length: n}, (_, i) => `<figure class="slide" data-i="${i}"><img alt="Portfolio page ${i + 1}" decoding="async" data-srcset="assets/portfolio/${nn(i)}-1920.webp 1920w, assets/portfolio/${nn(i)}-3840.webp 3840w" data-src="assets/portfolio/${nn(i)}-1920.webp"></figure>`).join('')}</div>
      <div class="ov" id="dOv"><div class="ov-grid">${Array.from({length: n}, (_, i) => `<button class="th" data-i="${i}" style="--k:${i}" aria-label="Page ${i + 1}"><img loading="lazy" src="assets/portfolio/t${nn(i)}.webp" alt=""><span>${nn(i)}</span></button>`).join('')}</div></div>
      <p class="kbd">${t('swipe')}</p>
      <div class="bar"><div class="in-hud"><button class="ib" id="dPrev" aria-label="Previous">${ICON.back}</button><span class="ct" id="dCt"></span><button class="ib" id="dNext" aria-label="Next">${ICON.arrow}</button><button class="ib" id="dGrid" aria-label="All pages" title="All pages">${ICON.grid}</button><a class="ib" href="${C.portfolio.pdf}" download aria-label="${t('download')}" title="${t('download')}">${ICON.down}</a></div></div>`;
    d.dataset.built = '1';
    $('#dClose').onclick = () => { location.hash = '#hub'; };
    $('#dPrev').onclick = () => deckGo(di - 1); $('#dNext').onclick = () => deckGo(di + 1);
    $('#dGrid').onclick = () => d.classList.toggle('grid');
    $$('.th', d).forEach(b => b.onclick = () => { d.classList.remove('grid'); deckGo(+b.dataset.i); });
    // drag: the open slide follows the finger, then settles or turns the page
    let x0 = null, dx = 0, cur = null; const rtl = () => lang === 'ar';
    d.addEventListener('pointerdown', e => { if (e.target.closest('.bar,.top,.ov') || d.classList.contains('grid')) return; x0 = e.clientX; dx = 0; cur = $('.slide.cur', d); cur && cur.classList.add('drag'); });
    d.addEventListener('pointermove', e => { if (x0 === null || !cur) return; dx = e.clientX - x0; cur.style.transform = `translateX(${dx * .55}px) rotateY(${dx * -.018}deg) scale(${1 - Math.min(Math.abs(dx), 400) / 4000})`; });
    const up = () => { if (x0 === null) return; x0 = null; if (cur) { cur.classList.remove('drag'); cur.style.transform = ''; } if (Math.abs(dx) > 60) deckGo(di + ((dx < 0) !== rtl() ? 1 : -1)); dx = 0; };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); d.addEventListener('pointerleave', up);
    d.addEventListener('wheel', e => { if (d.classList.contains('grid')) return; const now = Date.now(); if (now < wheelLock) return; if (Math.abs(e.deltaY) + Math.abs(e.deltaX) > 20) { wheelLock = now + 900; deckGo(di + ((e.deltaY || e.deltaX) > 0 ? 1 : -1)); } }, {passive: true});
  }
  d.classList.remove('grid'); d.classList.add('on'); setTimeout(() => document.body.classList.add('deck-open'), 650); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('show'))); deckGo(di, true);
}
function closeDeck(quiet) { const d = $('#deck'); document.body.classList.remove('deck-open'); if (!d.classList.contains('on')) return; d.classList.remove('show', 'grid'); setTimeout(() => d.classList.remove('on'), quiet ? 0 : 600); }
function deckGo(i, first) {
  const n = C.portfolio.pages; const prev = di; di = Math.max(0, Math.min(n - 1, i));
  const w = Math.round(($('#deck .slide') || {}).getBoundingClientRect?.().width || innerWidth);
  $$('#deck .slide').forEach((s, k) => {
    s.classList.toggle('cur', k === di); s.classList.toggle('before', k < di); s.classList.toggle('after', k > di);
    s.classList.toggle('near', Math.abs(k - di) === 1 || k === prev);
    const im = $('img', s), d = Math.abs(k - di);
    if (d <= 1 && !im.getAttribute('src')) {
      // current page may use the 4K file; neighbours always take the light 1920 one
      im.onload = () => s.classList.add('ld'); im.sizes = `${w}px`;
      if (d === 0) im.srcset = im.dataset.srcset; im.src = im.dataset.src;
    } else if (d === 0 && !im.getAttribute('srcset')) { im.sizes = `${w}px`; im.srcset = im.dataset.srcset; }
    else if (d > 3 && im.getAttribute('src')) { im.removeAttribute('srcset'); im.removeAttribute('src'); s.classList.remove('ld'); }
  });
  $('#dCt').textContent = `${String(di + 1).padStart(2, '0')} / ${n}`;
  $('#dProg').style.transform = `scaleX(${(di + 1) / n})`;
  $$('#deck .th').forEach((b, k) => b.classList.toggle('cur', k === di));
}
document.addEventListener('keydown', e => {
  if ($('#deck').classList.contains('on')) {
    const fwd = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight', bwd = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); deckGo(di + 1); }
    if (e.key === bwd || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); deckGo(di - 1); }
    if (e.key === 'Escape') location.hash = '#hub';
  } else if (e.key === 'Escape' && !$('#intro').classList.contains('out')) endIntro();
});

/* ---------------- boot ---------------- */
async function boot() {
  await loadMark();
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $('#langBtn').textContent = t('lang'); $('#hubYear').textContent = t('hubYear'); paintMenu();
  $('#langBtn').onclick = () => setLang(lang === 'ar' ? 'en' : 'ar');
  const paintTheme = () => { const light = document.documentElement.dataset.theme === 'light'; $('#themeBtn').innerHTML = light ? ICON.moon : ICON.sun; $('#themeBtn').setAttribute('aria-label', light ? 'Dark theme' : 'White theme'); document.querySelector('meta[name=theme-color]').content = light ? '#F6F5F9' : '#08050E'; };
  $('#themeBtn').onclick = () => { const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = next; LS.set('zs-theme', next); paintTheme(); };
  paintTheme();
  $('#skip').onclick = endIntro;
  // page-to-page transition (View Transitions where supported, plain swap elsewhere)
  window.addEventListener('hashchange', () => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduce) document.startViewTransition(() => route()); else route();
  });
  route();
  intro(); // the logo intro plays on every visit and refresh, whatever page is opened
}
boot();
})();
