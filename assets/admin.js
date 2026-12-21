/* Metallix website admin panel */
(function(){
'use strict';
const M = window.MXCMS;
const DB = window.MX_DEMO_DB || window.MXDB || null;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LIMIT = 50 * 1024 * 1024;

const PAGES = [
  ['index', 'Home', 'index.html'],
  ['services', 'Services', 'services.html'],
  ['contact', 'Contact', 'contact.html'],
  ['studio', 'Design Studio', 'studio.html']
];
const SEO_DEFAULT = {
  index:{title:'Metallix Industries — Steel Fabrication Company in Pune', description:'Metallix Industries is a steel fabrication company in Pune: industrial sheds, structural steel, MS & SS fabrication, gates, staircases, street light and high mast poles, ACP sign boards and portable cabins.'},
  services:{title:'Fabrication Services in Pune | Metallix Industries', description:'Industrial sheds, mezzanine floors, MS & SS fabrication, gates and railings, staircases, roofing sheds, street light and high mast poles, ACP cladding, glow signs, cabins and industrial job work in Pune.'},
  contact:{title:'Contact Metallix Industries — Get a Fabrication Quote in Pune', description:'Get a quote for steel fabrication in Pune: sheds, structures, gates, staircases, poles, ACP sign boards and cabins. WhatsApp or call Metallix Industries.'},
  studio:{title:'Design a Container Cabin in 3D | Metallix Industries', description:'Design a container office or portable cabin in 3D and watch it built step by step in the Metallix fabrication shed in Pune.'}
};
const SITE_DEFAULT = {phone:'+91 96652 01905', whatsapp:'919665201905', email:'info@metallixindustries.in', place:'Pune, Maharashtra'};

let me = null, content = [], media = [], svc = M.SERVICES[0][0];
const cmap = () => { const o = {}; content.forEach(r => { o[r.key] = r.value; }); return o; };
const views = ['vLoad', 'vSetup', 'vLogin', 'vNoAdmin', 'vRecover', 'vApp'];
function show(v){ views.forEach(id => { $('#' + id).hidden = id !== v; }); $('#me').hidden = v !== 'vApp'; }
function flash(el, msg, ok){ el.textContent = msg; el.classList.toggle('is-bad', ok === false); clearTimeout(el._t); if(ok !== false) el._t = setTimeout(() => { el.textContent = ''; }, 3500); }
function busy(btn, on, label){ if(on){ btn._l = btn.textContent; btn.textContent = label || 'Saving…'; btn.disabled = true; } else { btn.textContent = btn._l || btn.textContent; btn.disabled = false; } }
function when(t){
  if(!t) return '';
  const d = new Date(t), s = (Date.now() - d) / 1000;
  if(s < 60) return 'just now';
  if(s < 3600) return Math.floor(s / 60) + ' min ago';
  if(s < 86400) return Math.floor(s / 3600) + ' h ago';
  return d.toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'});
}
const plain = html => { const t = document.createElement('template'); t.innerHTML = html; return (t.content.textContent || '').replace(/\s+/g, ' ').trim(); };

/* ---------- Start ---------- */
async function boot(){
  if(M.demo) $('#demoNote').hidden = false;
  if(!M.on || !DB){ show('vSetup'); return; }
  try { me = await DB.session(); } catch(e){ me = null; }
  if(DB.recovering && me){ show('vRecover'); return; }
  if(!me){ show('vLogin'); $('#loginEmail').focus(); return; }
  let ok = false;
  try { ok = await DB.isAdmin(); } catch(e){ show('vLogin'); flash($('#loginErr'), e.message, false); return; }
  if(!ok){ $('#noAdminEmail').textContent = me.email; show('vNoAdmin'); return; }
  const next = new URLSearchParams(location.search).get('next');
  if(next && /^[a-z0-9-]+\.html(\?edit)?$/.test(next)){ location.href = next; return; }
  $('#meEmail').textContent = me.email; $('#acctEmail').textContent = me.email;
  show('vApp');
  await reload();
  route();
}
async function reload(){
  try {
    [content, media] = await Promise.all([DB.content(), DB.media()]);
  } catch(e){ content = content || []; media = media || []; alertBar('Could not load the website data: ' + e.message); }
  renderPages(); renderChanges(); renderSvcSelect(); renderItems(); fillBusiness();
}
function alertBar(msg){
  let b = $('#admAlert');
  if(!b){ b = document.createElement('p'); b.id = 'admAlert'; b.className = 'adm-alert'; b.setAttribute('role', 'alert'); $('.adm-main').prepend(b); }
  b.textContent = msg;
}

/* ---------- Tabs (#pages, #work, #business, #account) ---------- */
function route(){
  const t = (location.hash || '#pages').slice(1);
  const tab = ['pages', 'work', 'business', 'account'].includes(t) ? t : 'pages';
  $$('.adm-tab').forEach(s => { s.hidden = s.id !== 'tab-' + tab; });
  $$('.adm-tabs a').forEach(a => { if(a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
addEventListener('hashchange', () => { if(!$('#vApp').hidden) route(); });

/* ---------- Sign in / out ---------- */
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#loginEmail').value.trim(), pw = $('#loginPw').value, err = $('#loginErr'), btn = $('#loginBtn');
  if(!email || !pw){ flash(err, 'Enter your email and password.', false); return; }
  err.textContent = ''; busy(btn, true, 'Signing in…');
  try { await DB.signIn(email, pw); $('#loginPw').value = ''; await boot(); }
  catch(x){ flash(err, x.message, false); }
  finally { busy(btn, false); }
});
$('#forgotBtn').addEventListener('click', async () => {
  const email = $('#loginEmail').value.trim(), msg = $('#forgotMsg');
  if(!email){ flash(msg, 'Type your email above first, then press Forgot password.', false); $('#loginEmail').focus(); return; }
  if(M.demo){ flash(msg, 'In the preview no email is sent. On the live website you get a link to set a new password.'); return; }
  try { await DB.sendReset(email, location.origin + location.pathname); flash(msg, 'If ' + email + ' is an admin, a link to set a new password is on its way. Check your inbox and spam folder.'); }
  catch(x){ flash(msg, x.message, false); }
});
async function signOut(){ try { await DB.signOut(); } catch(e){} me = null; history.replaceState(null, '', location.pathname); show('vLogin'); }
$('#outBtn').addEventListener('click', signOut);
$('#noAdminOut').addEventListener('click', signOut);
$('#recoverForm').addEventListener('submit', async e => {
  e.preventDefault();
  const a = $('#recPw').value, b = $('#recPw2').value, err = $('#recErr');
  if(a.length < 8){ flash(err, 'Use at least 8 characters.', false); return; }
  if(a !== b){ flash(err, 'The two passwords are different.', false); return; }
  try { await DB.setPassword(a); history.replaceState(null, '', location.pathname); await boot(); }
  catch(x){ flash(err, x.message, false); }
});

/* ---------- Pages and text ---------- */
function renderPages(){
  const map = cmap();
  $('#pageList').innerHTML = PAGES.map(([id, name, url]) => `
    <article class="pg">
      <div class="pg-h">
        <div><h2>${name}</h2><span class="pg-url">${url}</span></div>
        <a class="ab ab-main" href="${url}?edit">Edit text on this page</a>
      </div>
      <details class="pg-seo">
        <summary>Google search title and description</summary>
        <form data-seo="${id}" novalidate>
          <label class="fl"><span>Title <i data-n="title"></i></span><input name="title" maxlength="90"></label>
          <label class="fl"><span>Description <i data-n="description"></i></span><textarea name="description" rows="3" maxlength="320"></textarea></label>
          <div class="adm-row"><button class="ab ab-main" type="submit">Save</button><button class="ab ab-line" type="button" data-reset>Use original</button><span class="adm-ok" role="status"></span></div>
        </form>
      </details>
    </article>`).join('');
  $$('form[data-seo]').forEach(f => {
    const id = f.dataset.seo;
    ['title', 'description'].forEach(n => {
      const el = f.elements[n];
      el.value = map['seo.' + id + '.' + n] || SEO_DEFAULT[id][n];
      const cnt = () => { const max = n === 'title' ? 60 : 160, l = el.value.length; const i = $('[data-n="' + n + '"]', f); i.textContent = l + ' / ' + max; i.classList.toggle('is-bad', l > max); };
      el.addEventListener('input', cnt); cnt();
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const msg = $('.adm-ok', f), btn = $('button[type=submit]', f), up = [], rm = [];
      ['title', 'description'].forEach(n => {
        const v = f.elements[n].value.replace(/\s+/g, ' ').trim(), k = 'seo.' + id + '.' + n;
        if(!v || v === SEO_DEFAULT[id][n]) rm.push(k); else up.push({key:k, value:v});
      });
      busy(btn, true);
      try { await DB.saveContent(up, me.email); await DB.removeContent(rm); content = await DB.content(); renderChanges(); flash(msg, 'Saved'); }
      catch(x){ flash(msg, x.message, false); }
      finally { busy(btn, false); }
    });
    $('[data-reset]', f).addEventListener('click', () => {
      ['title', 'description'].forEach(n => { f.elements[n].value = SEO_DEFAULT[id][n]; f.elements[n].dispatchEvent(new Event('input')); });
      flash($('.adm-ok', f), 'Press Save to use the original text.');
    });
  });
}
function where(key){
  const p = key.split('.')[0];
  if(p === 'shared') return 'Every page';
  const pg = PAGES.find(x => x[0] === p);
  return pg ? pg[1] : p === '404' ? 'Page not found' : p;
}
function renderChanges(){
  const rows = content.filter(r => !/^(seo|site)\./.test(r.key));
  $('#changeEmpty').hidden = rows.length > 0;
  $('#changeList').innerHTML = rows.map(r => {
    const page = r.key.split('.')[0];
    const url = page === 'shared' ? 'index.html' : (PAGES.find(x => x[0] === page) || [0, 0, page + '.html'])[2];
    return `<li data-key="${esc(r.key)}">
      <div class="chg-t"><span class="chg-w">${esc(where(r.key))} · ${esc(when(r.updated_at))}</span><p>${esc(plain(r.value).slice(0, 160))}</p></div>
      <div class="chg-a"><a class="ab ab-line ab-s" href="${esc(url)}?edit">Edit</a><button type="button" class="ab ab-line ab-s" data-restore>Restore original</button></div>
    </li>`;
  }).join('');
}
$('#changeList').addEventListener('click', async e => {
  const b = e.target.closest('[data-restore]'); if(!b) return;
  const li = b.closest('li');
  if(!b.dataset.sure){ b.dataset.sure = '1'; b.textContent = 'Tap again to restore'; setTimeout(() => { if(document.contains(b)){ delete b.dataset.sure; b.textContent = 'Restore original'; } }, 4000); return; }
  busy(b, true, 'Restoring…');
  try { await DB.removeContent([li.dataset.key]); content = await DB.content(); renderChanges(); }
  catch(x){ busy(b, false); alertBar(x.message); }
});

/* ---------- Business details ---------- */
function fillBusiness(){
  const map = cmap();
  M.SITE_KEYS.forEach(k => { $('#biz-' + k).value = map['site.' + k] || SITE_DEFAULT[k]; });
}
$('#bizForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = {}; M.SITE_KEYS.forEach(k => { v[k] = $('#biz-' + k).value.trim(); });
  v.whatsapp = v.whatsapp.replace(/\D/g, '');
  const err = $('#bizErr'), msg = $('#bizMsg'), btn = $('button[type=submit]', e.target);
  if(!/\d{6,}/.test(v.phone.replace(/\D/g, ''))) return flash(err, 'Enter a phone number.', false);
  if(!/^\d{10,15}$/.test(v.whatsapp)) return flash(err, 'The WhatsApp number needs the country code and number, 10 to 15 digits. Example: 919665201905', false);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return flash(err, 'Enter a valid email address.', false);
  if(!v.place) return flash(err, 'Enter the workshop location.', false);
  err.textContent = '';
  const up = [], rm = [];
  M.SITE_KEYS.forEach(k => { if(v[k] === SITE_DEFAULT[k]) rm.push('site.' + k); else up.push({key:'site.' + k, value:v[k]}); });
  busy(btn, true);
  try { await DB.saveContent(up, me.email); await DB.removeContent(rm); content = await DB.content(); $('#biz-whatsapp').value = v.whatsapp; flash(msg, 'Saved. Every page uses these details now.'); }
  catch(x){ flash(err, x.message, false); }
  finally { busy(btn, false); }
});

/* ---------- Account ---------- */
$('#pwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const a = $('#newPw').value, b = $('#newPw2').value, err = $('#pwErr'), btn = $('button[type=submit]', e.target);
  if(a.length < 8) return flash(err, 'Use at least 8 characters.', false);
  if(a !== b) return flash(err, 'The two passwords are different.', false);
  err.textContent = ''; busy(btn, true);
  try { await DB.setPassword(a); $('#newPw').value = $('#newPw2').value = ''; flash($('#pwMsg'), 'Password changed.'); }
  catch(x){ flash(err, x.message, false); }
  finally { busy(btn, false); }
});

/* ---------- Work photos ---------- */
const svcItems = id => media.filter(m => m.service === id).sort((a, b) => (a.sort - b.sort) || String(b.created_at).localeCompare(String(a.created_at)));
function renderSvcSelect(){
  const sel = $('#svcSel');
  sel.innerHTML = M.SERVICES.map(([id, name]) => { const n = svcItems(id).length; return `<option value="${id}"${id === svc ? ' selected' : ''}>${esc(name)}${n ? ' (' + n + ')' : ''}</option>`; }).join('');
  $('#svcView').href = 'services.html#' + svc;
}
$('#svcSel').addEventListener('change', e => { svc = e.target.value; renderSvcSelect(); renderItems(); });

const ICON_KIND = {video:'Video', model:'3D model'};
function renderItems(){
  const list = svcItems(svc);
  $('#workEmpty').hidden = list.length > 0;
  $('#items').innerHTML = list.map((m, i) => {
    const th = M.safeUrl(m.poster) || (m.kind === 'image' ? M.safeUrl(m.url) : '');
    return `<li class="it" data-id="${esc(m.id)}">
      <button type="button" class="it-th" data-act="view" aria-label="Open large view">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : '<span class="it-ph">3D</span>'}${ICON_KIND[m.kind] ? `<span class="it-k">${ICON_KIND[m.kind]}</span>` : ''}</button>
      <div class="it-f">
        <label class="fl"><span>Title</span><input data-f="title" maxlength="80" value="${esc(m.title)}" placeholder="Example: Warehouse shed, Chakan MIDC"></label>
        <label class="fl"><span>Caption</span><textarea data-f="caption" rows="2" maxlength="240" placeholder="Size, material, finish or location">${esc(m.caption)}</textarea></label>
        <label class="chk"><input type="checkbox" data-f="featured"${m.featured ? ' checked' : ''}><span>Show on the home page</span></label>
      </div>
      <div class="it-a">
        <button type="button" class="ab ab-line ab-s" data-act="up" ${i ? '' : 'disabled'} aria-label="Move up">Move up</button>
        <button type="button" class="ab ab-line ab-s" data-act="down" ${i < list.length - 1 ? '' : 'disabled'} aria-label="Move down">Move down</button>
        ${m.kind !== 'image' ? '<button type="button" class="ab ab-line ab-s" data-act="cover">Change cover</button>' : ''}
        <label class="ab ab-line ab-s it-mv"><span>Move to</span><select data-act="move" aria-label="Move to another service">${M.SERVICES.map(([id, n]) => `<option value="${id}"${id === m.service ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <button type="button" class="ab ab-danger ab-s" data-act="del">Delete</button>
        <span class="adm-ok" role="status"></span>
      </div>
    </li>`;
  }).join('');
}
const itemOf = el => { const li = el.closest('.it'); return li ? media.find(m => String(m.id) === li.dataset.id) : null; };
async function patch(m, p, li){
  const msg = $('.adm-ok', li);
  try { await DB.updateMedia(m.id, p); Object.assign(m, p); flash(msg, 'Saved'); }
  catch(x){ flash(msg, x.message, false); }
}
$('#items').addEventListener('change', e => {
  const m = itemOf(e.target); if(!m) return;
  const li = e.target.closest('.it'), f = e.target.dataset.f;
  if(f === 'featured') patch(m, {featured:e.target.checked}, li);
  else if(f) patch(m, {[f]:e.target.value.trim()}, li);
  else if(e.target.dataset.act === 'move'){
    const to = e.target.value, top = Math.min(0, ...svcItems(to).map(x => x.sort)) - 10;
    patch(m, {service:to, sort:top}, li).then(() => { renderSvcSelect(); renderItems(); });
  }
});
$('#items').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if(!b || b.tagName === 'SELECT') return;
  const m = itemOf(b); if(!m) return;
  const li = b.closest('.it'), act = b.dataset.act, list = svcItems(svc), i = list.indexOf(m);
  if(act === 'view') M.openLightbox(list, i, b);
  else if(act === 'up' || act === 'down'){
    const j = act === 'up' ? i - 1 : i + 1; if(j < 0 || j >= list.length) return;
    list.splice(j, 0, list.splice(i, 1)[0]);
    const changes = list.map((x, k) => [x, k * 10]).filter(([x, s]) => x.sort !== s);
    try { await Promise.all(changes.map(([x, s]) => DB.updateMedia(x.id, {sort:s}).then(() => { x.sort = s; }))); }
    catch(x){ alertBar(x.message); }
    renderItems();
    const moved = $('.it[data-id="' + CSS.escape(String(m.id)) + '"] [data-act="' + act + '"]'); if(moved && !moved.disabled) moved.focus();
  } else if(act === 'del'){
    if(!b.dataset.sure){ b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; setTimeout(() => { if(document.contains(b)){ delete b.dataset.sure; b.textContent = 'Delete'; } }, 4000); return; }
    busy(b, true, 'Deleting…');
    try { await DB.removeMedia(m); media = media.filter(x => x !== m); renderSvcSelect(); renderItems(); }
    catch(x){ busy(b, false); flash($('.adm-ok', li), x.message, false); }
  } else if(act === 'cover'){
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = async () => {
      const f = inp.files[0]; if(!f) return;
      busy(b, true, 'Uploading…');
      try {
        const blob = await shrink(await loadImg(f), 1400, .84);
        const path = m.service + '/' + stamp() + '-cover.jpg';
        const url = await DB.upload(path, blob, 'image/jpeg');
        const old = m.poster_path;
        await DB.updateMedia(m.id, {poster:url, poster_path:path});
        Object.assign(m, {poster:url, poster_path:path});
        if(old && DB.removeFiles) DB.removeFiles([old]);
        renderItems();
      } catch(x){ busy(b, false); flash($('.adm-ok', li), x.message, false); }
    };
    inp.click();
  }
});

/* Upload: pick or drop files */
const drop = $('#drop'), fileIn = $('#fileIn');
$('#pickBtn').addEventListener('click', () => fileIn.click());
fileIn.addEventListener('change', () => { addFiles(Array.from(fileIn.files)); fileIn.value = ''; });
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('is-over'); }));
drop.addEventListener('drop', e => addFiles(Array.from(e.dataTransfer.files || [])));

const stamp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function kindOf(f){
  if(/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name)) return 'image';
  if(/^video\//.test(f.type) || /\.(mp4|webm|mov|m4v)$/i.test(f.name)) return 'video';
  if(/\.glb$/i.test(f.name) || f.type === 'model/gltf-binary') return 'model';
  return null;
}
function loadImg(file){
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), img = new Image();
    img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(u), 1000); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('This photo could not be read. Use a JPG or PNG.')); };
    img.src = u;
  });
}
function shrink(img, max, q){
  const w0 = img.naturalWidth || img.videoWidth || img.width, h0 = img.naturalHeight || img.videoHeight || img.height;
  const s = Math.min(1, max / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * s)), h = Math.max(1, Math.round(h0 * s));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Could not resize this photo.')), 'image/jpeg', q));
}
function videoFrame(file){
  return new Promise((res, rej) => {
    const v = document.createElement('video'), u = URL.createObjectURL(file);
    let done = false;
    const end = (b, err) => { if(done) return; done = true; clearTimeout(t); URL.revokeObjectURL(u); b ? res(b) : rej(err || new Error('No frame')); };
    const t = setTimeout(() => end(null), 15000);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.addEventListener('loadedmetadata', () => { v.currentTime = Math.min(1, (v.duration || 3) / 3); });
    v.addEventListener('seeked', () => {
      try { shrink(v, 1280, .82).then(b => end(b), e => end(null, e)); }
      catch(e){ end(null, e); }
    });
    v.addEventListener('error', () => end(null));
    v.src = u; v.load();
  });
}
async function modelCover(file, holder){
  await M.loadModelViewer();
  const u = URL.createObjectURL(file);
  const mv = document.createElement('model-viewer');
  mv.setAttribute('src', u); mv.setAttribute('camera-orbit', '35deg 72deg auto'); mv.setAttribute('shadow-intensity', '1');
  mv.setAttribute('interaction-prompt', 'none'); mv.setAttribute('alt', 'Preview of ' + file.name);
  holder.appendChild(mv);
  try {
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('timeout')), 25000);
      mv.addEventListener('load', () => { clearTimeout(t); res(); }, {once:true});
      mv.addEventListener('error', () => { clearTimeout(t); rej(new Error('This .glb file could not be opened. Export it again as glTF Binary.')); }, {once:true});
    });
    await new Promise(r => setTimeout(r, 700));
    const png = await mv.toBlob({mimeType:'image/png', idealAspect:true});
    const img = await loadImg(png);
    return await shrink(img, 1200, .86);
  } finally { setTimeout(() => URL.revokeObjectURL(u), 2000); }
}

function queueRow(f){
  const li = document.createElement('li');
  li.innerHTML = '<div class="q-prev"></div><div class="q-t"><b></b><span class="q-s">Waiting…</span></div>';
  $('b', li).textContent = f.name;
  $('#queue').prepend(li);
  return {
    li, holder: $('.q-prev', li),
    set(t){ $('.q-s', li).textContent = t; },
    done(){ li.classList.add('is-done'); this.set('Added'); setTimeout(() => li.remove(), 6000); },
    fail(t){ li.classList.add('is-bad'); this.set(t); }
  };
}
let running = Promise.resolve();
function addFiles(files){
  const target = svc;
  files.forEach(f => {
    const ui = queueRow(f);
    running = running.then(() => uploadOne(f, target, ui).then(() => ui.done(), x => ui.fail(x.message || String(x))));
  });
  running = running.then(async () => { try { media = await DB.media(); } catch(e){} renderSvcSelect(); renderItems(); });
}
async function uploadOne(f, service, ui){
  const kind = kindOf(f);
  if(!kind) throw new Error('This file type is not supported. Use photos (JPG, PNG), videos (MP4) or 3D models (.glb).');
  if(kind !== 'image' && f.size > LIMIT) throw new Error('This file is ' + Math.round(f.size / 1048576) + ' MB. The limit is 50 MB. Export it smaller and try again.');
  const id = stamp(), dir = service + '/';
  const row = {service, kind, title:'', caption:'', featured:false, poster:null, poster_path:null};
  if(kind === 'image'){
    ui.set('Resizing…');
    const img = await loadImg(f);
    const th = await shrink(img, 640, .8);
    ui.holder.innerHTML = ''; const pv = new Image(); pv.src = URL.createObjectURL(th); pv.alt = ''; ui.holder.appendChild(pv);
    const big = await shrink(img, 2000, .84);
    ui.set('Uploading ' + Math.round(big.size / 1024) + ' KB…');
    row.path = dir + id + '.jpg'; row.url = await DB.upload(row.path, big, 'image/jpeg');
    row.poster_path = dir + id + '-thumb.jpg'; row.poster = await DB.upload(row.poster_path, th, 'image/jpeg');
  } else if(kind === 'video'){
    ui.set('Making a cover image…');
    const cover = await videoFrame(f).catch(() => null);
    if(cover){ const pv = new Image(); pv.src = URL.createObjectURL(cover); pv.alt = ''; ui.holder.appendChild(pv); }
    ui.set('Uploading video, ' + Math.round(f.size / 1048576 * 10) / 10 + ' MB…');
    const ext = ((f.name.match(/\.(mp4|webm|mov|m4v)$/i) || [0, 'mp4'])[1]).toLowerCase();
    row.path = dir + id + '.' + ext; row.url = await DB.upload(row.path, f, f.type || (ext === 'webm' ? 'video/webm' : ext === 'mov' ? 'video/quicktime' : 'video/mp4'));
    if(cover){ row.poster_path = dir + id + '-cover.jpg'; row.poster = await DB.upload(row.poster_path, cover, 'image/jpeg'); }
  } else {
    ui.set('Opening the 3D model…');
    const cover = await modelCover(f, ui.holder).catch(x => { ui.set(x.message); return null; });
    ui.set('Uploading 3D model, ' + Math.round(f.size / 1048576 * 10) / 10 + ' MB…');
    row.path = dir + id + '.glb'; row.url = await DB.upload(row.path, f, 'model/gltf-binary');
    if(cover){ row.poster_path = dir + id + '-cover.jpg'; row.poster = await DB.upload(row.poster_path, cover, 'image/jpeg'); }
  }
  row.sort = Math.min(0, ...media.filter(m => m.service === service).map(m => m.sort)) - 10;
  const saved = await DB.addMedia(row);
  media.push(saved || row);
}

boot().catch(e => { console.error(e); show('vLogin'); flash($('#loginErr'), e.message || String(e), false); });
})();
