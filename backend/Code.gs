/**
 * brief.zakariasekkine.com — backend (Google Apps Script, runs as the owner's Google account).
 * Sheet = database · Drive = uploads + PDFs · MailApp = notification · doGet = private admin (owner only).
 * Run setup() once from the editor. No secrets live in this file.
 */
const P = PropertiesService.getScriptProperties();
const SITE = 'https://brief.zakariasekkine.com';
const ALLOWED = /\.(png|jpe?g|webp|gif|svg|heic|pdf|ai|eps|psd|zip|docx?|pptx?|xlsx?|txt|mp4|mov)$/i;
const MAX_FILE = 10 * 1024 * 1024, MAX_ATTACH = 20 * 1024 * 1024;
const HEAD = ['ref', 'id', 'createdAt', 'status', 'lang', 'name', 'email', 'phone', 'company', 'country', 'contact', 'category', 'pack', 'express', 'deadline', 'priority',
  'summary', 'folderUrl', 'pdfUrl', 'pdfId', 'files', 'emailStatus', 'emailAttempts', 'emailError', 'archived', 'answers'];
const STATUSES = ['New', 'Reviewed', 'In progress', 'Completed'];

function owner_() { return Session.getEffectiveUser().getEmail(); }
function isOwner_() { const u = Session.getActiveUser().getEmail(); return !!u && u === owner_(); }
function adminEmail_() { return P.getProperty('ADMIN_EMAIL') || owner_(); }

/* ---------- one-time setup ---------- */
function setup() {
  let root = P.getProperty('ROOT_ID') ? DriveApp.getFolderById(P.getProperty('ROOT_ID')) : null;
  if (!root) { root = DriveApp.createFolder('Client Briefs — brief.zakariasekkine.com'); P.setProperty('ROOT_ID', root.getId()); }
  if (!P.getProperty('BRIEFS_ID')) P.setProperty('BRIEFS_ID', root.createFolder('Briefs').getId());
  if (!P.getProperty('DRAFTS_ID')) P.setProperty('DRAFTS_ID', root.createFolder('Uploads in progress').getId());
  if (!P.getProperty('SHEET_ID')) {
    const ss = SpreadsheetApp.create('Client Briefs — database');
    const sh = ss.getSheets()[0]; sh.setName('Briefs'); sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold'); sh.setFrozenRows(1);
    DriveApp.getFileById(ss.getId()).moveTo(root);
    P.setProperty('SHEET_ID', ss.getId());
  }
  if (!P.getProperty('ADMIN_EMAIL')) P.setProperty('ADMIN_EMAIL', owner_());
  const out = {admin: adminEmail_(), folder: root.getUrl(), sheet: SpreadsheetApp.openById(P.getProperty('SHEET_ID')).getUrl()};
  Logger.log(JSON.stringify(out));
  return out;
}

/* ---------- public API (website) ---------- */
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.hp) return json_({ok: true});                     // honeypot: silently ignore bots
    if (d.action === 'upload') return json_(upload_(d));
    if (d.action === 'submit') return json_(submit_(d));
    if (d.action === 'ping') return json_({ok: true});
    return json_({ok: false, error: 'unknown action'});
  } catch (err) { return json_({ok: false, error: String(err && err.message || err)}); }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet_() { return SpreadsheetApp.openById(P.getProperty('SHEET_ID')).getSheetByName('Briefs'); }
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n || 500); }
function draftFolder_(id) {
  const drafts = DriveApp.getFolderById(P.getProperty('DRAFTS_ID')), safe = String(id).replace(/[^\w-]/g, '').slice(0, 64);
  const it = drafts.getFoldersByName(safe); return it.hasNext() ? it.next() : drafts.createFolder(safe);
}
function upload_(d) {
  if (!d.id || !d.name || !d.data) return {ok: false, error: 'missing'};
  if (!ALLOWED.test(d.name)) return {ok: false, error: 'type'};
  const bytes = Utilities.base64Decode(d.data);
  if (bytes.length > MAX_FILE) return {ok: false, error: 'size'};
  const f = draftFolder_(d.id).createFile(Utilities.newBlob(bytes, clean_(d.type, 100) || 'application/octet-stream', clean_(d.name, 120)));
  return {ok: true, fileId: f.getId()};
}
function rowIndex_(sh, col, val) {
  const n = sh.getLastRow(); if (n < 2) return 0;
  const v = sh.getRange(2, col, n - 1, 1).getValues();
  for (let i = 0; i < v.length; i++) if (String(v[i][0]) === String(val)) return i + 2;
  return 0;
}
function submit_(d) {
  const a = d.answers || {};
  if (!a.fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(a.email || '').trim())) return {ok: false, error: 'invalid'};
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  let r;
  try {
    const sh = sheet_();
    const dup = rowIndex_(sh, 2, d.id);
    if (dup) return {ok: true, ref: sh.getRange(dup, 1).getValue(), duplicate: true};   // same brief sent twice: no second email
    let ref = String(d.ref || '').replace(/[^\w-]/g, '').slice(0, 40) || ('BRF-' + Date.now());
    if (rowIndex_(sh, 1, ref)) ref += '-' + Math.floor(10 + Math.random() * 89);
    const brand = clean_(a.company || a.nameSpelling || a.fullName, 60);
    const folder = DriveApp.getFolderById(P.getProperty('BRIEFS_ID')).createFolder(ref + ' — ' + brand);
    const files = [];
    (d.files || []).forEach(f => { try { const file = DriveApp.getFileById(f.fileId); file.moveTo(folder); files.push({id: file.getId(), name: file.getName(), size: file.getSize(), url: file.getUrl()}); } catch (e) {} });
    try { draftFolder_(d.id).setTrashed(true); } catch (e) {}
    let pdfUrl = '', pdfId = '';
    if (d.pdf) { const pdf = folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.pdf), 'application/pdf', clean_(d.pdfName, 120) || ref + '.pdf')); pdfUrl = pdf.getUrl(); pdfId = pdf.getId(); }
    folder.createFile(ref + '-answers.json', JSON.stringify({ref, submittedAt: new Date().toISOString(), lang: d.lang, answers: a, files}, null, 2), 'application/json');
    const row = {ref, id: clean_(d.id, 80), createdAt: new Date(), status: 'New', lang: clean_(d.lang, 4), name: clean_(a.fullName, 120), email: clean_(a.email, 160), phone: clean_(a.phone, 60),
      company: clean_(a.company, 120), country: clean_(a.country, 120), contact: clean_(a.contact, 20), category: clean_(a.category, 40), pack: clean_(a.pack, 40), express: a.express ? 'Yes' : '',
      deadline: clean_(a.deadline, 20), priority: clean_(a.priority, 20), summary: clean_(a.project || a.idea, 600), folderUrl: folder.getUrl(), pdfUrl, pdfId,
      files: JSON.stringify(files), emailStatus: 'pending', emailAttempts: 0, emailError: '', archived: '', answers: JSON.stringify(a).slice(0, 45000)};
    sh.appendRow(HEAD.map(h => row[h]));
    r = sh.getLastRow();
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  notify_(r);                                   // saved first; email failure is logged and retryable
  return {ok: true, ref: sheet_().getRange(r, 1).getValue()};
}

/* ---------- email ---------- */
function rowObj_(r) { const v = sheet_().getRange(r, 1, 1, HEAD.length).getValues()[0]; const o = {}; HEAD.forEach((h, i) => o[h] = v[i]); return o; }
function setCells_(r, obj) { const sh = sheet_(); Object.keys(obj).forEach(k => sh.getRange(r, HEAD.indexOf(k) + 1).setValue(obj[k])); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }
function notify_(r) {
  const o = rowObj_(r);
  if (o.emailStatus === 'sent') return {ok: true, skipped: true};
  const files = JSON.parse(o.files || '[]');
  const attach = []; let total = 0, linked = [];
  if (o.pdfId) { const b = DriveApp.getFileById(o.pdfId).getBlob(); attach.push(b); total += b.getBytes().length; }
  files.forEach(f => { if (total + f.size <= MAX_ATTACH && attach.length < 20) { attach.push(DriveApp.getFileById(f.id).getBlob()); total += f.size; } else linked.push(f); });
  const project = o.company || o.category || 'New project';
  const rows = [['Client', o.name], ['Email', o.email], ['Phone', o.phone], ['Company / brand', o.company], ['Country', o.country], ['Preferred contact', o.contact],
    ['Category', o.category], ['Pack', o.pack + (o.express ? ' + Express' : '')], ['Ideal launch', o.deadline], ['Submitted', Utilities.formatDate(new Date(o.createdAt), 'Africa/Algiers', 'd MMM yyyy, HH:mm')], ['Reference', o.ref]]
    .filter(x => x[1]).map(x => `<tr><td style="padding:7px 0;color:#6b6480;font-size:13px;width:150px">${esc_(x[0])}</td><td style="padding:7px 0;color:#15121c;font-size:13px;font-weight:600">${esc_(x[1])}</td></tr>`).join('');
  const html = `<div style="background:#f3f1f7;padding:28px 12px;font-family:Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6e2ee">
   <div style="background:#0b0713;padding:22px 26px;color:#fff"><div style="font-size:11px;letter-spacing:3px;color:#50b7b0">NEW CLIENT BRIEF</div>
    <div style="font-size:22px;font-weight:700;margin-top:6px">${esc_(o.name)} <span style="color:#a39db5;font-weight:400">| ${esc_(project)}</span></div>
    <div style="font-size:12px;color:#a39db5;margin-top:4px"># ${esc_(o.ref)}</div></div>
   <div style="padding:20px 26px"><table style="width:100%;border-collapse:collapse">${rows}</table>
    ${o.summary ? `<div style="margin-top:16px;padding:14px 16px;background:#f6f5f9;border-radius:10px;font-size:13px;line-height:1.55;color:#2a2533"><b style="color:#262261">Project summary</b><br>${esc_(o.summary)}</div>` : ''}
    ${linked.length ? `<div style="margin-top:14px;font-size:13px;color:#2a2533"><b>Large files (links)</b><br>${linked.map(f => `<a href="${f.url}" style="color:#2f7e8f">${esc_(f.name)}</a>`).join('<br>')}</div>` : ''}
    <div style="margin-top:20px"><a href="${o.folderUrl}" style="display:inline-block;background:#0b0713;color:#fff;text-decoration:none;padding:11px 18px;border-radius:99px;font-size:13px;font-weight:600">Open the brief folder</a>
     ${P.getProperty('ADMIN_URL') ? `<a href="${P.getProperty('ADMIN_URL')}" style="display:inline-block;margin-left:8px;color:#2f7e8f;text-decoration:none;padding:11px 6px;font-size:13px;font-weight:600">Admin dashboard</a>` : ''}</div>
    <p style="font-size:12px;color:#8c86a0;margin-top:18px">The complete brief is attached as a PDF${attach.length > 1 ? ', with the client’s files' : ''}.</p></div>
   <div style="padding:14px 26px;border-top:1px solid #eee;font-size:11px;color:#8c86a0">${SITE.replace('https://', '')}</div></div></div>`;
  const attempts = Number(o.emailAttempts || 0) + 1;
  try {
    MailApp.sendEmail({to: adminEmail_(), subject: `New Client Brief — ${o.name} | ${project}`, htmlBody: html, attachments: attach, name: 'Client Brief', replyTo: o.email});
    setCells_(r, {emailStatus: 'sent', emailAttempts: attempts, emailError: ''});
    return {ok: true};
  } catch (err) {
    setCells_(r, {emailStatus: 'failed', emailAttempts: attempts, emailError: String(err && err.message || err).slice(0, 300)});
    return {ok: false, error: String(err)};
  }
}

/* ---------- private admin (owner only) ---------- */
function doGet() {
  if (!isOwner_()) return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:40px">Not found.</p>');
  return HtmlService.createHtmlOutput(ADMIN_HTML).setTitle('Client Briefs — Admin').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function guard_() { if (!isOwner_()) throw new Error('Not allowed'); }
function adminList() {
  guard_(); const sh = sheet_(); const n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, HEAD.length).getValues().map(v => { const o = {}; HEAD.forEach((h, i) => o[h] = h === 'createdAt' ? new Date(v[i]).toISOString() : v[i]); return o; });
}
function adminUpdate(ref, field, value) {
  guard_(); if (!['status', 'archived'].includes(field)) throw new Error('field');
  if (field === 'status' && !STATUSES.includes(value)) throw new Error('status');
  const r = rowIndex_(sheet_(), 1, ref); if (!r) throw new Error('not found'); setCells_(r, {[field]: value}); return true;
}
function adminRetry(ref) { guard_(); const r = rowIndex_(sheet_(), 1, ref); if (!r) throw new Error('not found'); setCells_(r, {emailStatus: 'retry'}); return notify_(r); }
function adminDelete(ref) {
  guard_(); const sh = sheet_(); const r = rowIndex_(sh, 1, ref); if (!r) throw new Error('not found');
  const o = rowObj_(r); try { DriveApp.getFolderById(String(o.folderUrl).split('/folders/')[1].split('?')[0]).setTrashed(true); } catch (e) {}
  sh.deleteRow(r); return true;
}
function setAdminUrl(url) { P.setProperty('ADMIN_URL', url); return url; }

const ADMIN_HTML = `<!DOCTYPE html><html><head><base target="_blank"><style>
:root{--ink:#0b0713;--line:rgba(255,255,255,.09);--mist:#a39db5;--turq:#50b7b0}
*{box-sizing:border-box;margin:0}body{background:#000;color:#fff;font:14px/1.5 Helvetica,Arial,sans-serif;padding:28px clamp(14px,4vw,48px)}
h1{font-size:26px;font-weight:600;letter-spacing:-.01em}h1 span{color:#8e87a3;font-weight:300}
.eb{font-size:10px;letter-spacing:.3em;color:var(--turq);margin-bottom:8px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:22px 0}
.st{border:1px solid var(--line);border-radius:14px;padding:14px 16px;background:#0f0a18}.st b{display:block;font-size:24px}.st span{font-size:11px;color:var(--mist)}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}input,select{background:#0f0a18;color:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit}
input{flex:1;min-width:200px}button{font:inherit;cursor:pointer;border-radius:99px;border:1px solid var(--line);background:none;color:#fff;padding:7px 12px;font-size:12px}
button:hover{border-color:rgba(255,255,255,.4)}.list{display:grid;gap:8px}
.row{border:1px solid var(--line);border-radius:14px;background:#0b0713;padding:14px 16px}
.top{display:grid;grid-template-columns:1.2fr 1fr 1fr auto;gap:10px;align-items:center}
.ref{font-size:11px;color:var(--turq);letter-spacing:.06em}.nm{font-weight:600}.sub{font-size:12px;color:var(--mist)}
.acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.ok{color:#7cffb2}.bad{color:#f27a93}.det{display:none;margin-top:12px;border-top:1px solid var(--line);padding-top:12px}
.det dl{display:grid;grid-template-columns:200px 1fr;gap:6px 16px;font-size:13px}.det dt{color:var(--mist)}.det dd{white-space:pre-wrap;word-break:break-word}
.open .det{display:block}a{color:var(--turq)}.empty{color:var(--mist);padding:40px;text-align:center;border:1px dashed var(--line);border-radius:14px}
@media(max-width:760px){.top{grid-template-columns:1fr}.acts{justify-content:flex-start}.det dl{grid-template-columns:1fr}}
</style></head><body>
<p class="eb">CLIENT BRIEFS</p><h1>Admin <span>dashboard</span></h1>
<div class="stats" id="stats"></div>
<div class="bar"><input id="q" placeholder="Search by client, brand or reference"><select id="fs"><option value="">All statuses</option></select><select id="fc"><option value="">All categories</option></select>
<select id="so"><option value="desc">Newest first</option><option value="asc">Oldest first</option></select><label class="sub" style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="fa" style="min-width:0;flex:none"> Show archived</label></div>
<div class="list" id="list"><p class="empty">Loading…</p></div>
<script>
const S=${JSON.stringify(STATUSES)};let D=[];const $=s=>document.querySelector(s);
const e=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
S.forEach(s=>$('#fs').insertAdjacentHTML('beforeend','<option>'+s+'</option>'));
function load(){google.script.run.withSuccessHandler(d=>{D=d;const cats=[...new Set(d.map(x=>x.category).filter(Boolean))];$('#fc').innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option>'+e(c)+'</option>').join('');render();}).withFailureHandler(err=>$('#list').innerHTML='<p class="empty">'+e(err.message)+'</p>').adminList();}
function render(){
 const q=$('#q').value.toLowerCase(),fs=$('#fs').value,fc=$('#fc').value,fa=$('#fa').checked,so=$('#so').value;
 const act=D.filter(x=>!x.archived);const cnt=s=>act.filter(x=>x.status===s).length;
 $('#stats').innerHTML=[['Total',act.length],['New',cnt('New')],['Reviewed',cnt('Reviewed')],['In progress',cnt('In progress')],['Completed',cnt('Completed')],['Email failed',D.filter(x=>x.emailStatus==='failed').length]].map(([a,b])=>'<div class="st"><b>'+b+'</b><span>'+a+'</span></div>').join('');
 let L=D.filter(x=>(fa||!x.archived)&&(!fs||x.status===fs)&&(!fc||x.category===fc)&&(!q||[x.name,x.company,x.ref,x.email].join(' ').toLowerCase().includes(q)));
 L.sort((a,b)=>so==='asc'?a.createdAt.localeCompare(b.createdAt):b.createdAt.localeCompare(a.createdAt));
 if(!L.length){$('#list').innerHTML='<p class="empty">No briefs yet.</p>';return;}
 $('#list').innerHTML=L.map(x=>{let ans={};try{ans=JSON.parse(x.answers)}catch(_){}
  const files=JSON.parse(x.files||'[]');
  return '<div class="row" data-ref="'+e(x.ref)+'"><div class="top"><div><div class="ref">'+e(x.ref)+(x.archived?' — ARCHIVED':'')+'</div><div class="nm">'+e(x.name)+'</div><div class="sub">'+e(x.company||'')+' '+e(x.country||'')+'</div></div>'+
  '<div class="sub">'+new Date(x.createdAt).toLocaleString()+'<br>'+e(x.category||'')+' '+e(x.pack||'')+'</div>'+
  '<div class="sub">Email: <b class="'+(x.emailStatus==='sent'?'ok':'bad')+'">'+e(x.emailStatus)+'</b>'+(x.emailError?'<br>'+e(x.emailError):'')+'</div>'+
  '<div class="acts"><select data-a="status">'+S.map(s=>'<option'+(s===x.status?' selected':'')+'>'+s+'</option>').join('')+'</select>'+
  '<button data-a="open">Details</button>'+(x.pdfUrl?'<a href="'+x.pdfUrl+'"><button>PDF</button></a>':'')+'<a href="'+x.folderUrl+'"><button>Files</button></a>'+
  (x.emailStatus!=='sent'?'<button data-a="retry">Retry email</button>':'')+'<button data-a="archive">'+(x.archived?'Unarchive':'Archive')+'</button><button data-a="del">Delete</button></div></div>'+
  '<div class="det"><dl>'+Object.keys(ans).map(k=>'<dt>'+e(k)+'</dt><dd>'+e(Array.isArray(ans[k])?ans[k].join(', '):ans[k])+'</dd>').join('')+
  (files.length?'<dt>files</dt><dd>'+files.map(f=>'<a href="'+f.url+'">'+e(f.name)+'</a>').join('<br>')+'</dd>':'')+'</dl></div></div>';}).join('');
}
document.addEventListener('click',ev=>{const b=ev.target.closest('button[data-a]');if(!b)return;const row=b.closest('.row'),ref=row.dataset.ref,a=b.dataset.a;
 if(a==='open'){row.classList.toggle('open');return;}
 if(a==='del'){if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Confirm delete';b.style.borderColor='#f27a93';return;}}
 b.disabled=true;const done=()=>load();const fail=err=>{b.disabled=false;alert(err.message);};
 if(a==='retry')google.script.run.withSuccessHandler(done).withFailureHandler(fail).adminRetry(ref);
 if(a==='archive'){const x=D.find(y=>y.ref===ref);google.script.run.withSuccessHandler(done).withFailureHandler(fail).adminUpdate(ref,'archived',x.archived?'':'yes');}
 if(a==='del')google.script.run.withSuccessHandler(done).withFailureHandler(fail).adminDelete(ref);});
document.addEventListener('change',ev=>{const s=ev.target.closest('select[data-a=status]');if(!s)return;google.script.run.withSuccessHandler(load).adminUpdate(s.closest('.row').dataset.ref,'status',s.value);});
['q','fs','fc','so','fa'].forEach(id=>$('#'+id).addEventListener('input',render));
load();
</script></body></html>`;
