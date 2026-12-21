/* Metallix on-page editor. Loaded by cms.js when a page is opened with ?edit.
   A signed-in admin clicks any text on the page, types, and saves. */
(function(){
'use strict';
const M = window.MXCMS;
const DB = window.MX_DEMO_DB || window.MXDB || null;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const PAGES = [['index', 'Home'], ['services', 'Services'], ['contact', 'Contact'], ['studio', 'Design Studio']];
const pageName = id => (PAGES.find(p => p[0] === id) || [id, id === '404' ? 'Page not found' : id])[1];
const pageUrl = id => (id === '404' ? '404' : id) + '.html';
const plainPage = location.pathname.split('/').pop() || 'index.html';
const ADMIN = M.base.replace(/assets\/$/, '') + 'admin.html';
const MULTI = {P:1, LI:1, DD:1, TD:1, BLOCKQUOTE:1, FIGCAPTION:1};

/* ---- Toolbar ---- */
const bar = document.createElement('div');
bar.className = 'mxe-bar';
bar.setAttribute('role', 'region');
bar.setAttribute('aria-label', 'Page editor');
bar.innerHTML =
  '<div class="mxe-l"><svg class="mxe-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="5" fill="#153463"/><rect x="9" y="15.5" width="22" height="9" rx="4.5" fill="#fff"/></svg>' +
  '<div class="mxe-who"><b>Editing: <span id="mxePage"></span></b><span id="mxeStatus" role="status">Loading the editor…</span></div></div>' +
  '<div class="mxe-r">' +
  '<label class="mxe-sel"><span class="mxe-sr">Edit another page</span><select id="mxeGo"></select></label>' +
  '<button type="button" class="mxe-b mxe-ghost" id="mxeUndo" disabled>Undo all</button>' +
  '<button type="button" class="mxe-b mxe-main" id="mxeSave" disabled>Save changes</button>' +
  '</div><div class="mxe-x">' +
  '<a class="mxe-b mxe-ghost" id="mxeAdmin" href="' + ADMIN + '#pages">Admin panel</a>' +
  '<a class="mxe-b mxe-ghost" id="mxeExit" href="' + plainPage + location.hash + '">Exit</a>' +
  '</div>';
document.body.appendChild(bar);
document.documentElement.classList.add('mx-edit-bar');
$('#mxePage').textContent = pageName(M.page);
const go = $('#mxeGo');
go.innerHTML = PAGES.map(p => '<option value="' + p[0] + '"' + (p[0] === M.page ? ' selected' : '') + '>' + p[1] + '</option>').join('') + (M.page === '404' ? '<option value="404" selected>Page not found</option>' : '');
go.addEventListener('change', () => { location.href = pageUrl(go.value) + '?edit'; });
const status = msg => { $('#mxeStatus').textContent = msg; };
function stop(msg, action){
  status(msg);
  bar.classList.add('mxe-stop');
  ['mxeUndo', 'mxeSave', 'mxeGo'].forEach(id => { const el = $('#' + id); (el.closest('label') || el).hidden = true; });
  if(action){ const a = $('#mxeAdmin'); a.textContent = action[0]; a.href = action[1]; a.classList.replace('mxe-ghost', 'mxe-main'); }
}

/* ---- Editing ---- */
const base = new Map();      // key -> saved value (clean HTML) when editing started or last saved
const dflt = new Map();      // key -> original text from the HTML file
const dirty = new Set();
let saving = false;

function groupOf(k){ return M.nodes.filter(n => n.dataset.cms === k); }
function updateUI(){
  const n = dirty.size;
  $('#mxeSave').disabled = !n || saving;
  $('#mxeUndo').disabled = !n || saving;
  if(!saving) status(n ? n + (n > 1 ? ' unsaved changes' : ' unsaved change') : 'Click any text to change it');
}
function markInput(el){
  const k = el.dataset.cms, v = M.clean(el.innerHTML);
  groupOf(k).forEach(o => { if(o !== el) o.innerHTML = el.innerHTML; });
  const changed = v !== base.get(k);
  if(changed) dirty.add(k); else dirty.delete(k);
  groupOf(k).forEach(o => { o.classList.toggle('mx-dirty', changed); o.classList.toggle('mx-empty', !v); });
  updateUI();
}
function enable(){
  document.documentElement.classList.add('mx-editing');
  $$('details').forEach(d => { d.open = true; });
  M.nodes.forEach(el => {
    const k = el.dataset.cms;
    if(!dflt.has(k)) dflt.set(k, M.clean(M.defaults[k]));
    const v = el._mx !== undefined ? el._mx : dflt.get(k);
    if(!base.has(k)) base.set(k, v);
    el.innerHTML = v;
    el.contentEditable = 'true';
    el.spellcheck = true;
    el.classList.add('mx-ed');
    el.setAttribute('aria-label', 'Editable text');
  });
  M.renderMedia(M.state.media);
  updateUI();
}

document.addEventListener('click', e => {
  if(!document.documentElement.classList.contains('mx-editing')) return;
  if(e.target.closest('.mxe-bar')) return;
  const ed = e.target.closest('.mx-ed');
  if(ed || e.target.closest('summary')){ e.preventDefault(); }
}, true);
document.addEventListener('keydown', e => {
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && document.documentElement.classList.contains('mx-editing')){ e.preventDefault(); save(); return; }
  const el = e.target.closest && e.target.closest('.mx-ed');
  if(!el) return;
  if(e.key === 'Enter'){
    e.preventDefault();
    if(MULTI[el.tagName] || e.shiftKey) document.execCommand('insertLineBreak');
    else el.blur();
  } else if(e.key === 'Escape') el.blur();
}, true);
document.addEventListener('paste', e => {
  const el = e.target.closest && e.target.closest('.mx-ed');
  if(!el) return;
  e.preventDefault();
  const t = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s*\n\s*/g, ' ');
  document.execCommand('insertText', false, t);
}, true);
document.addEventListener('drop', e => { if(e.target.closest && e.target.closest('.mx-ed')) e.preventDefault(); }, true);
document.addEventListener('input', e => { const el = e.target.closest && e.target.closest('.mx-ed'); if(el) markInput(el); }, true);
addEventListener('beforeunload', e => { if(dirty.size){ e.preventDefault(); e.returnValue = ''; } });

function undoAll(){
  dirty.forEach(k => groupOf(k).forEach(o => { o.innerHTML = base.get(k); o.classList.remove('mx-dirty', 'mx-empty'); }));
  dirty.clear();
  updateUI();
}
async function save(){
  if(!dirty.size || saving) return;
  const keys = Array.from(dirty);
  const empty = keys.filter(k => !M.clean(groupOf(k)[0].innerHTML));
  if(empty.length){
    status('Some text is empty. Type something or press Undo all.');
    groupOf(empty[0])[0].focus();
    return;
  }
  const upsert = [], remove = [];
  keys.forEach(k => {
    const v = M.clean(groupOf(k)[0].innerHTML);
    if(v === dflt.get(k)) remove.push(k); else upsert.push({key:k, value:v});
  });
  saving = true; updateUI(); status('Saving…');
  try {
    const who = (await DB.session() || {}).email;
    await DB.saveContent(upsert, who);
    await DB.removeContent(remove);
    upsert.forEach(r => { M.state.content[r.key] = r.value; base.set(r.key, r.value); });
    remove.forEach(k => { delete M.state.content[k]; base.set(k, dflt.get(k)); });
    keys.forEach(k => groupOf(k).forEach(o => {
      o.classList.remove('mx-dirty');
      o._mx = Object.prototype.hasOwnProperty.call(M.state.content, k) ? base.get(k) : undefined;
    }));
    if(!M.demo){ const c = M.readCache() || {}; c.content = M.state.content; M.writeCache(c); }
    dirty.clear();
    saving = false; updateUI();
    status(keys.length + (keys.length > 1 ? ' changes saved. They are live now.' : ' change saved. It is live now.'));
  } catch(err){
    saving = false; updateUI();
    status('Not saved: ' + (err.message || err));
  }
}
$('#mxeSave').addEventListener('click', save);
$('#mxeUndo').addEventListener('click', undoAll);

/* ---- Start ---- */
(async function start(){
  if(!M.on || !DB){ stop('The admin panel is not connected yet. Add your Supabase details to assets/cms-config.js.', ['Open setup help', ADMIN]); return; }
  let s = null;
  try { s = await DB.session(); } catch(e){}
  if(!s){ stop('Sign in to edit this page.', ['Sign in', ADMIN + '?next=' + encodeURIComponent(plainPage + '?edit')]); return; }
  let ok = false;
  try { ok = await DB.isAdmin(); } catch(e){ stop('Could not check your account: ' + e.message); return; }
  if(!ok){ stop(s.email + ' is not an admin of this website.', ['Admin panel', ADMIN]); return; }
  await M.ready;
  enable();
})();
})();
