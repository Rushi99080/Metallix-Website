/* Metallix content system, public side.
   Shows the text, business details, page titles and work photos saved in the admin panel.
   Each editable element in the HTML carries data-cms="key". With no Supabase details in
   cms-config.js nothing here runs and the page stays exactly as written.
   Opening any page with ?edit loads the on-page editor (cms-edit.js) for signed-in admins. */
(function(){
'use strict';
const CFG = window.MX_CMS || {};
const DEMO = window.MX_DEMO_DB || null;
const LIVE = !!(CFG.url && CFG.key);
const ON = LIVE || !!DEMO;
const BASE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : 'assets/';
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
const MODEL_VIEWER = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
const CACHE_KEY = 'mx-cms-v1';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

const SERVICES = [
  ['sheds', 'Industrial Sheds & Warehouses'],
  ['structural', 'Structural Steel & Mezzanines'],
  ['ms-ss', 'MS & SS Fabrication'],
  ['gates', 'Gates, Grills & Railings'],
  ['staircases', 'Staircases & Ladders'],
  ['roofing', 'Roofing Sheds & Canopies'],
  ['poles', 'Street Light Poles'],
  ['high-mast', 'High Mast Poles'],
  ['acp', 'ACP Cladding & Sign Boards'],
  ['light-boxes', 'LED Light Boxes & Glow Signs'],
  ['cabins', 'Portable Cabins & Container Offices'],
  ['job-work', 'Industrial Job Work & Repairs']
];
const svcName = id => (SERVICES.find(s => s[0] === id) || [id, id])[1];
const SITE_KEYS = ['phone', 'whatsapp', 'email', 'place'];

/* ---- Saved text is limited to plain text with bold, italic, line breaks and styled spans ---- */
const KEEP = {B:1, STRONG:1, I:1, EM:1, BR:1, SPAN:1, SMALL:1, SUP:1, SUB:1};
function clean(html){
  const t = document.createElement('template');
  t.innerHTML = String(html == null ? '' : html);
  (function walk(node){
    Array.from(node.childNodes).forEach(c => {
      if(c.nodeType === 3) return;
      if(c.nodeType !== 1){ c.remove(); return; }
      walk(c);
      if(!KEEP[c.tagName]){
        const block = c.tagName === 'DIV' || c.tagName === 'P';
        const kids = Array.from(c.childNodes);
        if(block && c.previousSibling) kids.unshift(document.createElement('br'));
        c.replaceWith(...kids);
        return;
      }
      Array.from(c.attributes).forEach(a => { if(!(c.tagName === 'SPAN' && a.name === 'class')) c.removeAttribute(a.name); });
    });
  })(t.content);
  return t.innerHTML.replace(/(<br>\s*)+$/, '').trim();
}
const safeUrl = u => /^(https?:|blob:|data:image\/)/i.test(String(u || '')) ? String(u) : '';

/* ---- Page, original text and the elements that can change ---- */
const PAGE = (() => { const el = $('[data-cms]:not([data-cms^="shared."])'); return el ? el.dataset.cms.split('.')[0] : 'index'; })();
const nodes = $$('[data-cms]');
const defaults = {};
nodes.forEach(el => { const k = el.dataset.cms; if(!(k in defaults)) defaults[k] = el.innerHTML; });

function setEl(el, html){
  el.innerHTML = html;
  if(el.classList.contains('h2') && window.Metallix && Metallix.splitWords) Metallix.splitWords(el);
}
function applyText(map){
  nodes.forEach(el => {
    const k = el.dataset.cms;
    if(Object.prototype.hasOwnProperty.call(map, k)){
      const v = clean(map[k]);
      if(el._mx !== v){ setEl(el, v); el._mx = v; }
    } else if(el._mx !== undefined){ setEl(el, defaults[k]); el._mx = undefined; }
  });
}
function setMeta(sel, v){ const m = $(sel); if(m) m.setAttribute('content', v); }
function applySeo(map){
  const t = map['seo.' + PAGE + '.title'], d = map['seo.' + PAGE + '.description'];
  if(t){ document.title = t; setMeta('meta[property="og:title"]', t); setMeta('meta[name="twitter:title"]', t); }
  if(d){ setMeta('meta[name="description"]', d); setMeta('meta[property="og:description"]', d); setMeta('meta[name="twitter:description"]', d); }
}
function siteFrom(map){ const o = {}; SITE_KEYS.forEach(k => { if(map['site.' + k]) o[k] = String(map['site.' + k]); }); return o; }
function applySite(map){
  const o = siteFrom(map);
  if(window.Metallix && Metallix.site){ Object.assign(Metallix.site, o); Metallix.applySite(); }
  else window.MX_SITE = o;
}

/* ---- Work photos, videos and 3D models ---- */
const ICON = {
  video:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  model:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/></svg>'
};
const KIND = {image:'Photo', video:'Video', model:'3D model'};
function sortItems(list){ return list.slice().sort((a, b) => (a.sort - b.sort) || String(b.created_at).localeCompare(String(a.created_at))); }

function makeTile(m, i, list, showSvc){
  const li = document.createElement('div'); li.setAttribute('role', 'listitem'); li.className = 'wk-i';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'wk wk-' + m.kind;
  const thumb = safeUrl(m.poster) || (m.kind === 'image' ? safeUrl(m.url) : '');
  if(thumb){ const img = document.createElement('img'); img.src = thumb; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; b.appendChild(img); }
  else { const ph = document.createElement('span'); ph.className = 'wk-ph'; ph.innerHTML = ICON[m.kind] || ''; b.appendChild(ph); }
  if(m.kind !== 'image'){ const k = document.createElement('span'); k.className = 'wk-kind'; k.innerHTML = ICON[m.kind]; k.appendChild(document.createTextNode(KIND[m.kind])); b.appendChild(k); }
  const cap = document.createElement('span'); cap.className = 'wk-cap';
  if(showSvc){ const s = document.createElement('small'); s.textContent = svcName(m.service); cap.appendChild(s); }
  if(m.title){ const t = document.createElement('b'); t.textContent = m.title; cap.appendChild(t); }
  if(cap.childNodes.length) b.appendChild(cap);
  b.setAttribute('aria-label', (m.title || KIND[m.kind] || 'Photo') + (showSvc ? ', ' + svcName(m.service) : '') + '. Open large view');
  b.addEventListener('click', () => openLightbox(list, i, b));
  li.appendChild(b);
  return li;
}
function countLabel(list){
  const n = {image:0, video:0, model:0}; list.forEach(m => { n[m.kind] = (n[m.kind] || 0) + 1; });
  const p = [];
  if(n.image) p.push(n.image + (n.image > 1 ? ' photos' : ' photo'));
  if(n.video) p.push(n.video + (n.video > 1 ? ' videos' : ' video'));
  if(n.model) p.push(n.model + (n.model > 1 ? ' 3D models' : ' 3D model'));
  return p.join(' · ');
}
function syncArrows(box){
  const strip = $('.sv-strip', box), nav = $('.sv-work-nav', box);
  if(!strip || !nav) return;
  const over = strip.scrollWidth > strip.clientWidth + 4;
  nav.hidden = !over;
  if(over){
    const [p, n] = $$('.wk-arr', nav);
    p.disabled = strip.scrollLeft < 4;
    n.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
  }
}
function renderMedia(media){
  const all = (media || []).filter(m => m && KIND[m.kind] && safeUrl(m.url));
  $$('.sv-work[data-work]').forEach(box => {
    const list = sortItems(all.filter(m => m.service === box.dataset.work));
    const strip = $('.sv-strip', box);
    strip.textContent = '';
    list.forEach((m, i) => strip.appendChild(makeTile(m, i, list, false)));
    $('.sv-work-n', box).textContent = countLabel(list);
    box.hidden = !list.length && !document.documentElement.classList.contains('mx-editing');
    box.classList.toggle('is-empty', !list.length);
    if(!box._wired){
      box._wired = true;
      $$('.wk-arr', box).forEach(a => a.addEventListener('click', () => strip.scrollBy({left:(+a.dataset.dir) * strip.clientWidth * .85, behavior:'smooth'})));
      strip.addEventListener('scroll', () => syncArrows(box), {passive:true});
    }
    requestAnimationFrame(() => syncArrows(box));
  });
  const grid = $('#workGrid');
  if(grid){
    let list = sortItems(all.filter(m => m.featured));
    if(!list.length) list = all.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    list = list.slice(0, 9);
    grid.textContent = '';
    grid.classList.toggle('has-lead', list.length === 5 || list.length === 9);
    grid.setAttribute('role', 'list');
    list.forEach((m, i) => grid.appendChild(makeTile(m, i, list, true)));
    const sec = $('#work');
    sec.hidden = !list.length && !document.documentElement.classList.contains('mx-editing');
    sec.classList.toggle('is-empty', !list.length);
  }
}
addEventListener('resize', () => $$('.sv-work[data-work]').forEach(syncArrows), {passive:true});

/* ---- Large view ---- */
let lb = null, lbList = [], lbI = 0, lbFrom = null, mvLoading = null;
function loadModelViewer(){
  if(window.customElements && customElements.get('model-viewer')) return Promise.resolve();
  return mvLoading || (mvLoading = new Promise((res, rej) => {
    const s = document.createElement('script'); s.type = 'module'; s.src = MODEL_VIEWER;
    s.onload = () => customElements.whenDefined('model-viewer').then(res); s.onerror = rej;
    document.head.appendChild(s);
  }));
}
function buildLightbox(){
  lb = document.createElement('div');
  lb.className = 'lb'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Work photo');
  lb.innerHTML = '<div class="lb-stage"></div>' +
    '<div class="lb-bar"><div class="lb-txt"><a class="lb-svc"></a><b></b><span></span></div><span class="lb-n"></span></div>' +
    '<button type="button" class="lb-btn lb-x" aria-label="Close">&times;</button>' +
    '<button type="button" class="lb-btn lb-prev" aria-label="Previous">&#8249;</button>' +
    '<button type="button" class="lb-btn lb-next" aria-label="Next">&#8250;</button>';
  document.body.appendChild(lb);
  $('.lb-x', lb).addEventListener('click', closeLightbox);
  $('.lb-prev', lb).addEventListener('click', () => showItem(lbI - 1));
  $('.lb-next', lb).addEventListener('click', () => showItem(lbI + 1));
  lb.addEventListener('click', e => { if(e.target === lb || e.target.classList.contains('lb-stage')) closeLightbox(); });
  lb.addEventListener('keydown', e => {
    if(e.key === 'Escape') closeLightbox();
    else if(e.key === 'ArrowLeft' && !e.target.closest('model-viewer')) showItem(lbI - 1);
    else if(e.key === 'ArrowRight' && !e.target.closest('model-viewer')) showItem(lbI + 1);
    else if(e.key === 'Tab'){
      const f = $$('button:not([hidden]),a[href],video,model-viewer', lb).filter(x => x.offsetParent !== null);
      if(!f.length) return;
      if(e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length - 1].focus(); }
      else if(!e.shiftKey && document.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); }
    }
  });
  let sx = null;
  lb.addEventListener('pointerdown', e => { sx = (e.pointerType === 'touch' && !e.target.closest('model-viewer,video')) ? e.clientX : null; });
  lb.addEventListener('pointerup', e => { if(sx === null) return; const dx = e.clientX - sx; sx = null; if(Math.abs(dx) > 50) showItem(lbI + (dx < 0 ? 1 : -1)); });
}
function showItem(i){
  if(!lbList.length) return;
  lbI = (i + lbList.length) % lbList.length;
  const m = lbList[lbI], stage = $('.lb-stage', lb);
  stage.textContent = '';
  let el;
  if(m.kind === 'video'){
    el = document.createElement('video'); el.controls = true; el.playsInline = true; el.preload = 'metadata';
    if(safeUrl(m.poster)) el.poster = safeUrl(m.poster);
    el.src = safeUrl(m.url);
  } else if(m.kind === 'model'){
    el = document.createElement('div'); el.className = 'lb-model';
    const note = document.createElement('p'); note.className = 'lb-load'; note.textContent = 'Loading 3D model…'; el.appendChild(note);
    loadModelViewer().then(() => {
      if(lbList[lbI] !== m) return;
      const mv = document.createElement('model-viewer');
      mv.setAttribute('src', safeUrl(m.url));
      if(safeUrl(m.poster)) mv.setAttribute('poster', safeUrl(m.poster));
      mv.setAttribute('alt', m.title || '3D model');
      ['camera-controls', 'auto-rotate', 'ar'].forEach(a => mv.setAttribute(a, ''));
      mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
      mv.setAttribute('shadow-intensity', '1'); mv.setAttribute('exposure', '1.05'); mv.setAttribute('touch-action', 'pan-y');
      el.textContent = ''; el.appendChild(mv);
      const hint = document.createElement('p'); hint.className = 'lb-hint'; hint.textContent = 'Drag to turn · pinch or scroll to zoom'; el.appendChild(hint);
    }).catch(() => { note.textContent = 'The 3D viewer could not load. Check your connection and try again.'; });
  } else {
    el = document.createElement('img'); el.src = safeUrl(m.url); el.alt = m.title || 'Work photo';
  }
  stage.appendChild(el);
  const svc = $('.lb-svc', lb);
  svc.textContent = svcName(m.service); svc.href = (PAGE === 'services' ? '#' : 'services.html#') + m.service;
  svc.onclick = () => closeLightbox();
  $('.lb-txt b', lb).textContent = m.title || '';
  $('.lb-txt span', lb).textContent = m.caption || '';
  $('.lb-n', lb).textContent = lbList.length > 1 ? (lbI + 1) + ' / ' + lbList.length : '';
  $('.lb-prev', lb).hidden = $('.lb-next', lb).hidden = lbList.length < 2;
  lb.setAttribute('aria-label', (KIND[m.kind] || 'Photo') + (m.title ? ': ' + m.title : ''));
}
function openLightbox(list, i, from){
  if(!lb) buildLightbox();
  lbList = list; lbFrom = from || null;
  lb.hidden = false;
  document.documentElement.classList.add('mx-lb-open');
  showItem(i);
  $('.lb-x', lb).focus();
}
function closeLightbox(){
  if(!lb || lb.hidden) return;
  $$('video', lb).forEach(v => v.pause());
  $('.lb-stage', lb).textContent = '';
  lb.hidden = true;
  document.documentElement.classList.remove('mx-lb-open');
  if(lbFrom && document.contains(lbFrom)) lbFrom.focus();
}

/* ---- Loading ---- */
function rest(path){
  const h = {apikey: CFG.key};
  if(/^eyJ/.test(CFG.key)) h.Authorization = 'Bearer ' + CFG.key;
  return fetch(CFG.url.replace(/\/+$/, '') + '/rest/v1/' + path, {headers:h, cache:'no-store'})
    .then(r => { if(!r.ok) throw new Error('Supabase answered ' + r.status); return r.json(); });
}
const reader = {
  content: () => DEMO ? DEMO.content() : rest('mx_content?select=key,value'),
  media: () => DEMO ? DEMO.media() : rest('mx_media?select=*&order=sort.asc,created_at.desc')
};
function readCache(){ try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || null; } catch(e){ return null; } }
function writeCache(c){ try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch(e){} }
const toMap = rows => { const o = {}; (rows || []).forEach(r => { o[r.key] = r.value; }); return o; };
const needMedia = !!($('.sv-work[data-work]') || $('#workGrid'));

const state = {content:{}, media:[]};
function applyAll(){
  applyText(state.content); applySeo(state.content); applySite(state.content);
  if(needMedia) renderMedia(state.media);
}
function refresh(){
  return Promise.all([reader.content(), needMedia ? reader.media() : Promise.resolve(null)]).then(([rows, media]) => {
    state.content = toMap(rows);
    if(media) state.media = media;
    const c = readCache() || {};
    c.content = state.content; if(media && !DEMO) c.media = media.filter(m => !/^blob:/.test(m.url));
    if(!DEMO) writeCache(c);
    applyAll();
    return state;
  });
}

function loadScript(src){
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.body.appendChild(s); });
}
function loadCSS(href){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }

let ready = Promise.resolve(state);
if(ON && nodes.length){
  if(!DEMO){
    const c = readCache();
    if(c){ state.content = c.content || {}; state.media = c.media || []; applyText(state.content); applySeo(state.content); window.MX_SITE = siteFrom(state.content); }
  }
  ready = new Promise(res => {
    const go = () => refresh().then(res, err => { console.warn('[Metallix] Saved content could not load:', err.message); if(needMedia) renderMedia(state.media); res(state); });
    if(document.readyState === 'complete') setTimeout(go); else addEventListener('load', () => setTimeout(go), {once:true});
  });
  if(needMedia && state.media.length) addEventListener('DOMContentLoaded', () => renderMedia(state.media), {once:true});
}

window.MXCMS = {
  on: ON, live: LIVE, demo: !!DEMO, cfg: CFG, base: BASE, page: PAGE,
  SERVICES, svcName, SITE_KEYS, KIND,
  clean, safeUrl, defaults, nodes, setEl, applyText, applyAll, renderMedia, refresh, openLightbox, loadModelViewer,
  state, get ready(){ return ready; }, loadScript, loadCSS, writeCache, readCache, SUPABASE_JS
};

/* ---- On-page editor for admins: any page opened with ?edit ---- */
if(nodes.length && /[?&]edit(=|&|$)/.test(location.search)){
  loadCSS(BASE + 'cms-admin.css');
  const list = (!ON || DEMO) ? ['cms-edit.js'] : [SUPABASE_JS, BASE + 'cms-db.js', BASE + 'cms-edit.js'];
  const run = () => list.reduce((p, src) => p.then(() => loadScript(/^https?:/.test(src) ? src : BASE + src)), Promise.resolve())
    .catch(err => { console.error(err); alert('The editor could not load. Check your internet connection and reload the page.'); });
  if(document.readyState === 'loading') addEventListener('DOMContentLoaded', run, {once:true}); else run();
}
})();
