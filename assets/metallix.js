(function(){
'use strict';
/* ---- Business details: replace these with the real ones ---- */
const SITE = {
  phone: "+91 96652 01905",
  whatsapp: "919665201905",   /* country code + number, digits only */
  email: "info@metallixindustries.in",
  place: "Pune, Maharashtra"
};
/* Details saved in the admin panel (cms.js) take the place of the ones above */
if(window.MX_SITE) Object.assign(SITE, window.MX_SITE);

const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const FINE = !!(window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches);
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const eOut = p => 1 - Math.pow(1 - p, 3);
const eBack = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
function eBounce(p){ const n = 7.5625, d = 2.75; if(p < 1/d) return n*p*p; if(p < 2/d){ p -= 1.5/d; return n*p*p + .75; } if(p < 2.5/d){ p -= 2.25/d; return n*p*p + .9375; } p -= 2.625/d; return n*p*p + .984375; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function waLink(text){ const t = encodeURIComponent(text); return SITE.whatsapp ? `https://wa.me/${SITE.whatsapp}?text=${t}` : `https://wa.me/?text=${t}`; }
function say(sel, msg){ const el = $(sel); if(!el) return; el.textContent = msg; clearTimeout(el._t); el._t = setTimeout(() => { el.textContent = ''; }, 4000); }
function copyText(text, statusSel, okMsg){
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch(e) {}
    ta.remove();
    say(statusSel, ok ? okMsg : 'Copying is blocked here. Select the text and copy it manually.');
  };
  try {
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => say(statusSel, okMsg), fallback);
    else fallback();
  } catch(e){ fallback(); }
}
/* hands an enquiry from one page to the contact form (per-browser convenience only) */
function stash(o){ try { sessionStorage.setItem('mx-enquiry', JSON.stringify(o)); return true; } catch(_) { return false; } }
function unstash(){ try { const v = sessionStorage.getItem('mx-enquiry'); sessionStorage.removeItem('mx-enquiry'); return v ? JSON.parse(v) : null; } catch(_) { return null; } }
function shade(hex, amt){
  let c = String(hex).replace('#', ''); if(c.length === 3) c = c.split('').map(x => x + x).join('');
  const r = parseInt(c.slice(0,2),16), g = parseInt(c.slice(2,4),16), b = parseInt(c.slice(4,6),16);
  const f = v => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function isLight(hex){ const c = String(hex).replace('#',''); const r = parseInt(c.slice(0,2),16), g = parseInt(c.slice(2,4),16), b = parseInt(c.slice(4,6),16); return (r*.299 + g*.587 + b*.114) / 255 > .62; }

/* ---- Business details into the page (the admin panel can change them: see cms.js) ---- */
const GENERIC = 'Hello Metallix, I would like a quote for fabrication work.';
function applySite(){
  $$('[data-site]').forEach(el => { el.textContent = SITE[el.dataset.site] || el.textContent; });
  const tel = 'tel:' + String(SITE.phone).replace(/[^\d+]/g, '');
  $$('a[href^="tel:"]').forEach(a => { a.href = tel; });
  $$('a[href^="mailto:"]').forEach(a => { a.href = 'mailto:' + SITE.email; });
  $$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa || GENERIC); a.target = '_blank'; a.rel = 'noopener'; });
}
applySite();
window.Metallix = {site:SITE, applySite, waLink};
$$('[data-copy]').forEach(b => b.addEventListener('click', () => copyText(SITE[b.dataset.copy], '#contactStatus', (b.dataset.copy === 'phone' ? 'Phone number' : 'Email') + ' copied.')));

/* ---- Nav and menu ---- */
const nav = $('#nav'), bar = $('#sp'), burger = $('#burger'), menu = $('#menu');
let menuOpen = false;
function setMenu(o){
  menuOpen = o;
  burger.setAttribute('aria-expanded', String(o));
  burger.classList.toggle('x', o);
  if(o){
    menu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('open')));
    document.body.style.overflow = 'hidden';
  } else {
    menu.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => { if(!menuOpen) menu.hidden = true; }, 320);
  }
  onScroll();
}
if(burger) burger.addEventListener('click', () => setMenu(!menuOpen));
$$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if(e.key === 'Escape' && menuOpen) setMenu(false); });

/* ---- Isometric drawings (cards, fallbacks) ---- */
const ISOC = {
  navy:['#2a5694','#153463','#0e2547'], orange:['#ff8a52','#ff5b14','#c4420c'], graphite:['#5d646a','#3b4146','#262b2f'], steel:['#c9cfd2','#9aa2a7','#6f777c'],
  chalk:['#ffffff','#e3e6e5','#bfc4c3'], green:['#77917a','#4f6a53','#344a38'], wood:['#c99a6b','#a8774f','#7a5134']
};
const tones = hex => [shade(hex, .28), hex, shade(hex, -.25)];
const ISO = {
  site20:{L:20,D:8,H:8.5,color:'navy',wins:2,door:'long',endDoors:true},
  exec40:{L:40,D:8,H:8.5,color:'graphite',wins:5,door:'long',glassEnd:true},
  sales:{L:20,D:8,H:9.5,color:'chalk',wins:2,door:'long',glassEnd:true},
  security:{L:8,D:8,H:8.5,color:'steel',wins:1,winW:5,door:'end'},
  home:{L:20,D:8,H:8.5,color:'wood',wins:2,door:'long',stack:true},
  cabin:{L:24,D:10,H:8.5,color:'steel',wins:3,door:'long'}
};
function isoSVG(s, label){
  const c = Math.cos(Math.PI / 6), k = 6, out = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const T = p => { const X = (p[0]-p[2])*c*k, Y = (p[0]+p[2])*.5*k - p[1]*k; if(X<minX)minX=X; if(X>maxX)maxX=X; if(Y<minY)minY=Y; if(Y>maxY)maxY=Y; return [X.toFixed(1), Y.toFixed(1)]; };
  const poly = (a, fill, st, sw, cls) => out.push(`<polygon${cls?` class="${cls}"`:''} points="${a.map(p => T(p).join(',')).join(' ')}" fill="${fill}" stroke="${st || '#1a1e20'}" stroke-width="${sw || 1}" stroke-linejoin="round"/>`);
  const ln = (a, b, st, sw) => { const A = T(a), B = T(b); out.push(`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${st}" stroke-width="${sw}" stroke-linecap="round"/>`); };
  const col = s.tones || ISOC[s.color] || ISOC.steel, L = s.L, D = s.D, H = s.H;
  out.push(`<polygon points="${[[-.5,0,-.5],[L+3,0,-.5],[L+3,0,D+3],[-.5,0,D+3]].map(p => T(p).join(',')).join(' ')}" fill="rgba(14,16,17,.10)"/>`);
  const levels = s.stack ? 2 : 1;
  for(let lv = 0; lv < levels; lv++){
    const y0 = lv * H;
    poly([[0,y0+H,0],[L,y0+H,0],[L,y0+H,D],[0,y0+H,D]], col[0]);
    poly([[0,y0,D],[L,y0,D],[L,y0+H,D],[0,y0+H,D]], col[1]);
    poly([[L,y0,0],[L,y0,D],[L,y0+H,D],[L,y0+H,0]], col[2]);
    for(let x = .8; x < L - .5; x += .9) ln([x,y0+.55,D],[x,y0+H-.55,D],'rgba(0,0,0,.16)',.8);
    if(!(s.glassEnd && lv === 0)) for(let z = .8; z < D - .5; z += .9) ln([L,y0+.55,z],[L,y0+H-.55,z],'rgba(0,0,0,.16)',.8);
    ln([0,y0+.25,D],[L,y0+.25,D],'rgba(0,0,0,.35)',1.4); ln([0,y0+H-.25,D],[L,y0+H-.25,D],'rgba(0,0,0,.35)',1.4);
    ln([L,y0+.25,0],[L,y0+.25,D],'rgba(0,0,0,.35)',1.4); ln([L,y0+H-.25,0],[L,y0+H-.25,D],'rgba(0,0,0,.35)',1.4);
    const slots = [];
    if(s.door === 'long' && lv === 0) slots.push('d');
    for(let j = 0; j < s.wins; j++) slots.push('w');
    const span = L - 2, st = span / Math.max(slots.length, 1);
    slots.forEach((kd, i) => {
      const cx = 1 + st * (i + .5);
      if(kd === 'd'){
        poly([[cx-1.5,y0+.4,D],[cx+1.5,y0+.4,D],[cx+1.5,y0+7,D],[cx-1.5,y0+7,D]], '#2a2f33');
        poly([[cx-.5,y0+4.2,D],[cx+.5,y0+4.2,D],[cx+.5,y0+6.2,D],[cx-.5,y0+6.2,D]], '#a9cad8', '#1a1e20', .8, 'gl');
      } else {
        const w = Math.min((s.winW || 3.4) / 2, st * .4), yb = y0 + (H > 9 ? 3.6 : 3.3), yt = yb + 3;
        poly([[cx-w,yb,D],[cx+w,yb,D],[cx+w,yt,D],[cx-w,yt,D]], '#a9cad8', '#1a1e20', 1.2, 'gl');
        ln([cx,yb,D],[cx,yt,D],'#1a1e20',1);
        ln([cx-w+.4,yt-.5,D],[cx-w+1.3,yt-1.6,D],'rgba(255,255,255,.75)',1);
        poly([[cx-w-.3,yt+.4,D],[cx+w+.3,yt+.4,D],[cx+w+.3,yt+.4,D+1.2],[cx-w-.3,yt+.4,D+1.2]], col[2]);
      }
    });
    if(s.glassEnd && lv === 0){
      poly([[L,y0+.4,.4],[L,y0+.4,D-.4],[L,y0+H-.4,D-.4],[L,y0+H-.4,.4]], '#a9cad8', '#1a1e20', 1.2, 'gl');
      ln([L,y0+.4,D/2],[L,y0+H-.4,D/2],'#1a1e20',1.4);
      ln([L,y0+H*.72,.4],[L,y0+H*.72,D-.4],'#1a1e20',1.2);
    } else if(s.endDoors && lv === 0){
      [[.35,D/2-.08],[D/2+.08,D-.35]].forEach(r => {
        poly([[L,y0+.35,r[0]],[L,y0+.35,r[1]],[L,y0+H-.35,r[1]],[L,y0+H-.35,r[0]]], col[2], 'rgba(0,0,0,.45)', 1);
        [r[0]+.9, r[1]-.9].forEach(zz => ln([L,y0+.5,zz],[L,y0+H-.5,zz],'rgba(230,235,237,.75)',1.2));
      });
    } else if(s.door === 'end' && lv === 0){
      poly([[L,y0+.4,D/2-1.5],[L,y0+.4,D/2+1.5],[L,y0+7,D/2+1.5],[L,y0+7,D/2-1.5]], '#2a2f33');
    }
  }
  const pad = 8;
  return `<svg viewBox="${(minX-pad).toFixed(1)} ${(minY-pad).toFixed(1)} ${(maxX-minX+pad*2).toFixed(1)} ${(maxY-minY+pad*2).toFixed(1)}" role="img" aria-label="${label || 'Isometric drawing of a container cabin'}" preserveAspectRatio="xMidYMid meet" style="height:100%">${out.join('')}</svg>`;
}
$$('[data-iso]').forEach(el => { el.innerHTML = isoSVG(ISO[el.dataset.iso]); });
if($('#heroFallback')) $('#heroFallback').innerHTML = isoSVG(ISO.site20, 'Drawing of a 20 ft container office');
/* home page: drawing inside the studio bay card */
(function(){
  const art = $('#bayArt'); if(!art) return;
  const inner = isoSVG(ISO.site20, 'Drawing of a container office on the jig in the Metallix workshop').replace(/<svg [^>]*?viewBox="([^"]+)"[^>]*>/, (m, vb) => `<svg x="292" y="214" width="416" height="214" viewBox="${vb}" preserveAspectRatio="xMidYMid meet">`);
  const top = x => 150 - (x < 500 ? x - 60 : 940 - x) * (110 / 440);
  let g = '<svg viewBox="0 0 1000 470" class="bay-svg" aria-hidden="true">';
  g += '<path class="b-floor" d="M30 440H970"/>';
  g += '<path class="b-shed" d="M60 440V150L500 40 940 150V440"/>';
  [60, 236, 412, 588, 764, 940].forEach(x => { g += `<path class="b-col" d="M${x} 440V${Math.round(top(x))}"/>`; });
  g += '<path class="b-truss" d="M60 150 500 40 940 150M60 168 500 58 940 168"/>';
  let web = 'M60 150';
  for(let i = 0; i < 24; i++){ const x = 60 + (i + 1) * (880 / 24); web += ` L${x.toFixed(1)} ${(top(x) + (i % 2 ? 0 : 18)).toFixed(1)}`; }
  g += `<path class="b-web" d="${web}"/>`;
  g += '<path class="b-rail" d="M60 196H940"/><rect class="b-crane" x="420" y="186" width="160" height="16" rx="2"/><path class="b-cable" d="M500 202V250"/><path class="b-hook" d="M500 250v8a6 6 0 1 0 6 6"/>';
  g += '<path class="b-jig" d="M330 440v-14h50v14M620 440v-14h50v14"/>';
  g += inner;
  g += '<g class="b-dim"><path d="M292 458H708M292 452v12M708 452v12"/><text x="500" y="468" text-anchor="middle">BAY 02 · 20 FT JIG</text></g>';
  g += '</svg>';
  art.innerHTML = g;
})();

/* ---- Plan symbols (furniture, electrical, plumbing) ---- */
const SYM = {
  desk:'<rect x="5" y="6" width="22" height="11" rx="1"/><path d="M11 21a5 5 0 0 0 10 0z"/>',
  mgr:'<rect x="4" y="11" width="24" height="9" rx="1"/><path d="M12 8a4 3 0 0 1 8 0z"/><circle cx="11" cy="25" r="2.5"/><circle cx="21" cy="25" r="2.5"/>',
  visitor:'<rect x="10" y="10" width="12" height="12" rx="2"/><path d="M10 13h12"/>',
  reception:'<path d="M4 20h24v6H4zM6 20v-6h20v6"/><path d="M12 10a4 3 0 0 1 8 0z"/>',
  meet:'<rect x="7" y="10" width="18" height="12" rx="6"/><circle cx="11" cy="6" r="2"/><circle cx="21" cy="6" r="2"/><circle cx="11" cy="26" r="2"/><circle cx="21" cy="26" r="2"/>',
  sofa:'<path d="M4 10h24v14H4z"/><path d="M4 14h4v10M28 14h-4v10M8 14h16"/>',
  cabinet:'<rect x="7" y="4" width="18" height="24" rx="1"/><path d="M16 4v24M13 15v3M19 15v3"/>',
  shelf:'<rect x="6" y="4" width="20" height="24"/><path d="M6 10h20M6 16h20M6 22h20"/>',
  bed:'<rect x="5" y="4" width="22" height="24" rx="1"/><rect x="8" y="7" width="7" height="4" rx="1"/><rect x="17" y="7" width="7" height="4" rx="1"/><path d="M5 15h22"/>',
  wardrobe:'<rect x="5" y="9" width="22" height="14"/><path d="M16 9v14M5 9l11 14M27 9 16 23"/>',
  bunk:'<rect x="6" y="4" width="20" height="24"/><path d="M6 16h20M9 7h6v4H9zM9 19h6v4H9z"/>',
  dining:'<rect x="9" y="9" width="14" height="14" rx="1"/><path d="M13 5h6M13 27h6M5 13v6M27 13v6"/>',
  kitchen:'<rect x="3" y="10" width="26" height="12"/><rect x="6" y="13" width="8" height="6" rx="1"/><circle cx="20" cy="16" r="2"/><circle cx="25" cy="16" r="2"/>',
  light:'<circle cx="16" cy="16" r="9"/><path d="M9.6 9.6l12.8 12.8M22.4 9.6 9.6 22.4"/>',
  fan:'<circle cx="16" cy="16" r="3"/><path d="M16 13c0-5 2-8 5-8M18.6 17.5c4.3 2.5 5.9 5.8 4.4 8.4M13.4 17.5c-4.3 2.5-7.6 2.2-9.1-.4"/>',
  ac:'<rect x="3" y="10" width="26" height="12" rx="2"/><path d="M7 18h18M8 14h4M14 14h4M20 14h4"/>',
  exhaust:'<rect x="5" y="5" width="22" height="22" rx="2"/><circle cx="16" cy="16" r="7"/><path d="M16 9v14M9 16h14"/>',
  sockets:'<circle cx="16" cy="16" r="10"/><path d="M12 13v4M20 13v4M14 21h4"/>',
  wifi:'<path d="M5 13a16 16 0 0 1 22 0M9 17a10 10 0 0 1 14 0M13 21a4 4 0 0 1 6 0"/><circle cx="16" cy="25" r="1.2"/>',
  inverter:'<rect x="6" y="6" width="20" height="20" rx="2"/><path d="M10 16c2-4 4-4 6 0s4 4 6 0"/>',
  cctv:'<path d="M4 10l16-4 2 8-16 4z"/><path d="M21 12l6 1M10 18l1 6H6"/>',
  solar:'<path d="M4 24 8 8h20l-4 16z"/><path d="M6 16h20M13 8l-2 16M19 8l-1 16"/>',
  tv:'<rect x="3" y="7" width="26" height="16" rx="1"/><path d="M12 27h8"/>',
  fridge:'<rect x="8" y="3" width="16" height="26" rx="2"/><path d="M8 12h16M11 7v2M11 15v4"/>',
  micro:'<rect x="3" y="8" width="26" height="16" rx="2"/><rect x="6" y="11" width="15" height="10" rx="1"/><path d="M24.5 12v2M24.5 17v3"/>',
  purifier:'<rect x="9" y="4" width="14" height="24" rx="3"/><path d="M13 9h6M16 20v3"/><circle cx="16" cy="15" r="2"/>',
  geyser:'<rect x="4" y="10" width="24" height="12" rx="6"/><path d="M10 22v4M22 22v4"/>',
  wc:'<rect x="9" y="3" width="14" height="6" rx="1"/><ellipse cx="16" cy="19" rx="7" ry="9"/>',
  basin:'<rect x="5" y="8" width="22" height="16" rx="4"/><circle cx="16" cy="16" r="2"/><path d="M16 8v4"/>',
  shower:'<rect x="5" y="5" width="22" height="22"/><path d="M5 5l22 22M27 5 5 27"/><circle cx="16" cy="16" r="3"/>',
  tank:'<ellipse cx="16" cy="9" rx="9" ry="3.5"/><path d="M7 9v14c0 2 4 3.5 9 3.5s9-1.5 9-3.5V9"/>',
  door:'<path d="M6 27V5h14v22"/><path d="M20 27 11 24V8l9-3"/>',
  win:'<rect x="5" y="8" width="22" height="16"/><path d="M16 8v16M5 16h22"/>'
};
const ICO = {
  fbox:'<rect x="8" y="8" width="16" height="16" rx="1"/><rect x="12" y="12" width="8" height="8"/>',
  fchan:'<path d="M22 7H10v18h12"/><path d="M22 7v3M22 25v-3"/>',
  fheavy:'<path d="M6 7h20M6 25h20M16 7v18"/><path d="M6 7v3M26 7v3M6 25v-3M26 25v-3"/>',
  rflat:'<path d="M4 12h24v12H4z"/><path d="M3 12h26"/>',
  rslope:'<path d="M4 14l24-4v14H4z"/><path d="M2 14.3 30 9.7"/>',
  rgable:'<path d="M4 15 16 7l12 8v9H4z"/><path d="M2 16 16 6l14 10"/>',
  rdeck:'<path d="M4 14h24v10H4z"/><path d="M4 14V8h24v6M9 8v6M14 8v6M19 8v6M24 8v6"/>',
  lopen:'<rect x="3" y="9" width="26" height="14"/>',
  lwash:'<rect x="3" y="9" width="26" height="14"/><path d="M9 9v10"/><circle cx="6" cy="14" r="1.4"/>',
  lcabin:'<rect x="3" y="9" width="26" height="14"/><path d="M21 9v10" stroke-dasharray="2 2"/>',
  lcabinwash:'<rect x="3" y="9" width="26" height="14"/><path d="M9 9v10"/><path d="M21 9v10" stroke-dasharray="2 2"/>',
  lhome:'<rect x="3" y="9" width="26" height="14"/><path d="M9 9v10M20 9v10"/><rect x="22" y="11" width="5" height="6"/>'
};
const svg32 = inner => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

/* ---- Sizes and studio data ---- */
const lenM = ft => ft === 10 ? 2.991 : ft === 20 ? 6.058 : ft === 40 ? 12.192 : ft * .3048;
const widM = ft => ft === 8 ? 2.438 : ft * .3048;
const hgtM = h => h === 8.5 ? 2.591 : h === 9.5 ? 2.896 : 3.2;
const lenMM = ft => Math.round(lenM(ft) * 1000);
const hasWash = l => l === 'wash' || l === 'cabinwash' || l === 'home';
const hasCabin = l => l === 'cabin' || l === 'cabinwash';
const LAYOUT_MIN = {open:8, wash:10, cabin:16, cabinwash:20, home:20};

const BODY = [['#153463','Metallix Navy'],['#3a4044','Graphite'],['#8d959a','Steel Grey'],['#e8eae9','Chalk White'],['#4b664f','Forest Green'],['#ff5b14','Signal Orange'],['#c9b48f','Desert Sand'],['#8e3b2c','Brick Red']];
const TRIM = [['#23282b','Graphite'],['#121416','Black'],['#f2f3f1','White'],['#153463','Metallix Navy'],['#8d959a','Steel']];
const INCOL = [['#f1ede4','Ivory'],['#f7f7f5','White'],['#d9dcdc','Light Grey'],['#c9d3c0','Sage'],['#e3d3b8','Sand'],['#3b4146','Charcoal']];
const colName = (hex, list) => { const f = list.find(c => c[0].toLowerCase() === String(hex).toLowerCase()); return f ? f[1] : String(hex).toUpperCase(); };

const OPT = {
  frame:[['box','MS box section','Square hollow tubes, light and stiff','fbox'],['channel','ISMC channel','Heavier C-channel base and posts','fchan'],['heavy','Heavy duty','Extra posts for stacking and long spans','fheavy']],
  ins:[['none','None','For stores and short-term use','none'],['glass','Glass wool','Budget heat and sound insulation','gwool'],['rock','Rockwool','Fire-resistant, good for sound','rock'],['puf50','PUF 50 mm','Strong heat control for offices','puf'],['puf80','PUF 80 mm','For homes and cold rooms','puf']],
  roof:[['flat','Flat','Clean box look with drip edge','rflat'],['slope','Single slope','Rain runs off one side','rslope'],['gable','Gable','Pitched roof with overhang','rgable'],['deck','Rooftop deck','Usable roof with railing','rdeck']],
  skin:[['corr','Corrugated MS','The classic container look','corr'],['sand','PUF sandwich','Insulated ribbed panel','sand'],['acp','ACP cladding','Flat premium panels','acp'],['wpc','WPC wood','Warm wood look, no polish','wpc']],
  wallIn:[['pvc','PVC panels','Washable, moisture-proof','pvc'],['mdf','MDF laminate','Wood-grain office finish','mdf'],['gyp','Gypsum & paint','Smooth painted walls','gyp'],['wood','Wooden panelling','Warm cabin feel','wood']],
  floor:[['vinyl','Vinyl wood','Soft, quiet, easy to clean','vinyl'],['tiles','Vitrified tiles','Hard-wearing, 600 × 600','tiles'],['lam','Laminate wood','Light oak planks','lam'],['epoxy','Epoxy','Seamless, for stores and labs','epoxy'],['carpet','Carpet tiles','Quiet offices and meeting rooms','carpet']],
  ceil:[['pvc','PVC ceiling','Light and moisture-proof','ceilpvc'],['gyp','Gypsum false ceiling','Smooth, with LED panels','ceilgyp'],['slats','Wooden slats','Feature ceiling for lounges','slats']],
  layout:[['open','Open plan','One clear room','lopen'],['wash','Open + washroom','Toilet at one end','lwash'],['cabin','Office + cabin','Glass manager cabin','lcabin'],['cabinwash','Cabin + washroom','Cabin, office and toilet','lcabinwash'],['home','Home','Bedroom, kitchen, bath','lhome']],
  endFace:[['doors','Container doors'],['glass','Glass façade'],['wall','Closed wall']],
  door:[['ms','MS steel'],['glass','Aluminium glass'],['upvc','UPVC']],
  win:[['upvc','UPVC sliding'],['alu','Aluminium sliding'],['fixed','Fixed glass'],['louver','Louvered']],
  wid:[[8,'8 ft'],[10,'10 ft'],[12,'12 ft']],
  hgt:[[8.5,'8′6″ standard'],[9.5,'9′6″ high cube'],[10.5,'10′6″ extra high']]
};
const NAMES = {};
['frame','ins','roof','skin','wallIn','floor','ceil','layout','endFace','door','win'].forEach(k => { NAMES[k] = {}; OPT[k].forEach(o => { NAMES[k][o[0]] = o[1]; }); });
const HGTNAME = {8.5:'standard height 8′6″', 9.5:'high cube 9′6″', 10.5:'extra high 10′6″'};

const FURN_UI = [
  ['Work',[['desk','Office desk with chair','1.2 m desk, monitor and chair','desk',8],['mgr','Manager table set','Executive chair and 2 visitor seats','mgr',1],['visitor','Visitor chair','Extra seating','visitor',6],['reception','Reception counter','With a branded front panel','reception',1],['meet','Meeting table','Seats 4','meet',1]]],
  ['Lounge & storage',[['sofa','Sofa','3-seater','sofa',2],['cabinet','Steel almirah','Lockable, 4 shelves','cabinet',4],['shelf','Bookshelf','Open, 5 tiers','shelf',4]]],
  ['Living',[['bed','Double bed','With mattress and pillows','bed',2],['wardrobe','Wardrobe','2-door','wardrobe',2],['bunk','Bunk bed','For site staff','bunk',6],['dining','Dining table','Seats 4','dining',1],['kitchen','Kitchen counter','Sink, hob and upper cabinets','kitchen',1]]]
];
const ELEC_UI = [
  ['Lighting & cooling',[['light','LED panel light','600 × 600 ceiling panel','light',12],['fan','Ceiling fan','3-blade','fan',4],['ac','Split AC','Indoor and outdoor unit','ac',4],['exhaust','Exhaust fan','For washroom or kitchen','exhaust',2]]],
  ['Power & data',[['sockets','Power sockets','5 A and 15 A points','sockets',24,2],['wifi','Wi-Fi router point','Data point near the ceiling','wifi',1],['inverter','Inverter with battery','Power backup','inverter',1],['cctv','CCTV camera','Outside, at the corners','cctv',4]]],
  ['Appliances',[['tv','Wall-mounted TV','For lounges and sales offices','tv',2],['fridge','Refrigerator','Double door','fridge',1],['micro','Microwave on stand','With a small cabinet','micro',1],['purifier','Water purifier','Wall-mounted RO','purifier',1],['geyser','Geyser','Hot water for bath or kitchen','geyser',1]]]
];
const WASH_UI = [['wc','Western WC','With flush tank','wc',1],['basin','Wash basin','With mirror and tap','basin',1],['shower','Shower','With glass screen','shower',1]];
const MAXP = {doors:2};
const ITEMNAME = {};
FURN_UI.forEach(g => g[1].forEach(r => { MAXP['furn.' + r[0]] = r[4]; ITEMNAME[r[0]] = r[1]; }));
ELEC_UI.forEach(g => g[1].forEach(r => { MAXP['elec.' + r[0]] = r[4]; ITEMNAME[r[0]] = r[1]; }));
WASH_UI.forEach(r => { MAXP['wash.' + r[0]] = r[4]; ITEMNAME[r[0]] = r[1]; });

const DEF = {
  tpl:'site', len:20, wid:8, hgt:8.5, layout:'open', frame:'box', ins:'puf50', roof:'flat', stairs:false,
  skin:'corr', color:'#153463', trim:'#23282b', endFace:'doors', door:'ms', doors:1, win:'upvc', wins:2, canopy:false, extLights:true, signOn:true, sign:'METALLIX',
  wallIn:'pvc', inColor:'#f1ede4', floor:'vinyl', ceil:'pvc',
  furn:{desk:2,mgr:0,visitor:0,reception:0,meet:0,sofa:0,cabinet:1,shelf:0,bed:0,wardrobe:0,bunk:0,dining:0,kitchen:0},
  elec:{light:3,fan:1,ac:1,exhaust:0,sockets:6,wifi:1,inverter:0,cctv:0,tv:0,fridge:0,micro:0,purifier:0,geyser:0,solar:false,tank:false},
  wash:{wc:0,basin:0,shower:0}
};
const TPL = {
  site:{t:'Site office',s:'20 × 8 ft',code:'SITE',req:'Container office',p:{}},
  exec:{t:'Executive office',s:'40 × 8 ft',code:'EXEC',req:'Container office',p:{len:40,layout:'cabinwash',color:'#3a4044',trim:'#153463',skin:'sand',endFace:'glass',door:'glass',win:'alu',wins:6,wallIn:'gyp',inColor:'#f7f7f5',floor:'lam',ceil:'gyp',furn:{desk:4,mgr:1,visitor:2,cabinet:2,shelf:1},elec:{light:8,fan:0,ac:3,sockets:16,cctv:2,inverter:1,tv:1,purifier:1,exhaust:1},wash:{wc:1,basin:1}}},
  sales:{t:'Sales office',s:'20 × 8 ft · HC',code:'SALE',req:'Sales office',p:{hgt:9.5,color:'#e8eae9',trim:'#23282b',skin:'acp',endFace:'glass',door:'glass',win:'fixed',wins:2,canopy:true,sign:'SALES OFFICE',wallIn:'wood',floor:'tiles',ceil:'slats',furn:{desk:0,cabinet:0,reception:1,sofa:1,visitor:2},elec:{light:5,fan:0,ac:1,tv:1,sockets:8,cctv:2,purifier:1}}},
  security:{t:'Security cabin',s:'10 × 8 ft',code:'SEC',req:'Security cabin',p:{len:10,color:'#8d959a',trim:'#153463',endFace:'wall',win:'alu',wins:3,sign:'SECURITY',furn:{desk:1,cabinet:0},elec:{light:1,fan:1,ac:0,sockets:4,cctv:4,wifi:0}}},
  home:{t:'Container home',s:'40 × 8 ft · HC',code:'HOME',req:'Container home',p:{len:40,hgt:9.5,layout:'home',skin:'wpc',color:'#4b664f',trim:'#121416',roof:'deck',stairs:true,endFace:'glass',door:'upvc',win:'upvc',wins:5,canopy:true,signOn:false,wallIn:'wood',floor:'lam',ceil:'slats',furn:{desk:0,cabinet:0,bed:1,wardrobe:1,sofa:1,dining:1,kitchen:1},elec:{light:7,fan:2,ac:2,sockets:14,geyser:1,exhaust:2,inverter:1,tv:1,fridge:1,micro:1,purifier:1,solar:true,tank:true},wash:{wc:1,basin:1,shower:1}}},
  labour:{t:'Labour cabin',s:'20 × 8 ft',code:'LAB',req:'Portable cabin',p:{color:'#8d959a',trim:'#23282b',signOn:false,wins:2,win:'louver',ins:'glass',floor:'epoxy',furn:{desk:0,cabinet:1,bunk:2},elec:{light:2,fan:2,ac:0,sockets:6,wifi:0}}},
  store:{t:'Store room',s:'20 × 8 ft',code:'STR',req:'Portable cabin',p:{color:'#3a4044',trim:'#153463',doors:0,wins:0,ins:'none',signOn:false,floor:'epoxy',wallIn:'gyp',ceil:'gyp',furn:{desk:0,cabinet:2,shelf:3},elec:{light:2,fan:0,ac:0,sockets:2,wifi:0,cctv:1}}},
  blank:{t:'Blank shell',s:'Start from zero',code:'CUS',req:'Container office',p:{signOn:false,furn:{desk:0,cabinet:0},elec:{light:0,fan:0,ac:0,sockets:0,wifi:0}}}
};
const clone = o => JSON.parse(JSON.stringify(o));
function makeState(k){
  const s = clone(DEF), p = (TPL[k] || TPL.site).p;
  Object.keys(p).forEach(key => { if(p[key] && typeof p[key] === 'object') Object.assign(s[key], p[key]); else s[key] = p[key]; });
  s.tpl = k; return s;
}

/* ---- Layout planner: zones, openings and furniture placement (shared by 3D and the summary) ---- */
const FS = {
  kitchen:{wx:1.95,dz:.62,row:'back'}, mgr:{wx:1.7,dz:1.65,row:'back'}, meet:{wx:2.5,dz:1.5,row:'back'}, bed:{wx:2.08,dz:1.56,row:'back'},
  dining:{wx:1.75,dz:1.48,row:'back'}, reception:{wx:1.75,dz:1.15,row:'back'}, bunk:{wx:2.02,dz:.96,row:'any',tall:1},
  sofa:{wx:1.95,dz:.88,row:'any'}, desk:{wx:1.22,dz:1.1,row:'any'}, wardrobe:{wx:1.25,dz:.62,row:'any',tall:1},
  cabinet:{wx:.95,dz:.52,row:'any',tall:1}, shelf:{wx:.95,dz:.38,row:'any',tall:1}, fridge:{wx:.72,dz:.7,row:'any',tall:1},
  micro:{wx:.65,dz:.48,row:'any'}, inverter:{wx:.5,dz:.34,row:'any'}, visitor:{wx:.56,dz:.56,row:'any'}
};
const ORDER = ['kitchen','fridge','mgr','meet','bed','dining','reception','bunk','sofa','desk','wardrobe','cabinet','shelf','micro','inverter','visitor'];
function planLayout(s){
  const L = lenM(s.len), W = widM(s.wid), H = hgtM(s.hgt);
  const xa = -L/2 + .12, xb = L/2 - .12, za = -W/2 + .1, zb = W/2 - .1, Wi = zb - za, maxD = Wi - .55;
  const zones = {}, parts = [], lay = s.layout;
  let x0 = xa, x1 = xb;
  if(hasWash(lay)){ const ww = lay === 'home' ? 1.6 : 1.4; zones.wash = {x0:xa, x1:xa+ww}; parts.push({x:xa+ww+.04, kind:'solid', side:'left'}); x0 = xa + ww + .08; }
  if(hasCabin(lay)){ const cw = Math.min(3.0, Math.max(2.2, L*.3)); zones.cabin = {x0:xb-cw, x1:xb}; parts.push({x:xb-cw-.04, kind:'glass', side:'right'}); x1 = xb - cw - .08; }
  if(lay === 'home'){ const bw = Math.min(3.6, Math.max(2.6, L*.3)); zones.bed = {x0:xb-bw, x1:xb}; parts.push({x:xb-bw-.04, kind:'solid', side:'right'}); x1 = xb - bw - .08; }
  zones.main = {x0, x1};
  const doors = [], mw = x1 - x0, mc = (x0 + x1) / 2;
  if(s.doors >= 1){
    if(s.doors === 2 && mw >= 2.6){ doors.push(mc - mw/4, mc + mw/4); }
    else {
      doors.push(mc);
      if(s.doors === 2){ const alt = [xb-.6, xa+.6].find(x => Math.abs(x - mc) > 1.2); if(alt !== undefined) doors.push(alt); }
    }
  }
  const cands = skipDoors => {
    const out = [], n = Math.max(1, Math.floor((L - 1.2) / 1.25) + 1), step = (L - 1.2) / Math.max(n - 1, 1);
    for(let i = 0; i < n; i++){
      const x = n === 1 ? 0 : -L/2 + .6 + step * i;
      let ok = true;
      if(skipDoors) doors.forEach(d => { if(Math.abs(x - d) < 1.05) ok = false; });
      parts.forEach(p => { if(Math.abs(x - p.x) < .62) ok = false; });
      if(ok) out.push(x);
    }
    return out;
  };
  const pick = (arr, n) => { if(n <= 0) return []; if(n >= arr.length) return arr.slice(); const r = []; for(let i = 0; i < n; i++) r.push(arr[Math.round((i + .5) * arr.length / n - .5)]); return r; };
  const fc = cands(true), bc = cands(false), maxWins = fc.length + bc.length + 1;
  const nw = Math.min(s.wins, maxWins);
  const fwin = pick(fc, Math.min(nw, fc.length));
  let rest = nw - fwin.length;
  const bwin = pick(bc, Math.min(rest, bc.length));
  rest -= bwin.length;
  const endWin = rest > 0;

  const rows = {}; Object.keys(zones).forEach(k => { rows[k] = {back:[], front:[]}; });
  const blocked = (row, tall) => {
    const b = [];
    if(row === 'front'){ doors.forEach(d => b.push([d-.6, d+.6])); parts.forEach(p => b.push([p.x-.6, p.x+.6])); if(tall) fwin.forEach(w => b.push([w-.6, w+.6])); }
    else if(tall){ bwin.forEach(w => b.push([w-.6, w+.6])); }
    return b;
  };
  const tryPlace = (zk, row, it) => {
    const Z = zones[zk]; if(!Z || it.dz > maxD) return null;
    const R = rows[zk], other = R[row === 'back' ? 'front' : 'back'];
    const bl = blocked(row, it.tall).concat(R[row].map(o => [o.a - .06, o.b + .06]));
    let x = Z.x0 + .04, guard = 0;
    while(x + it.wx <= Z.x1 - .04 && guard++ < 80){
      const a = x, b = x + it.wx; let hit = null;
      for(let i = 0; i < bl.length; i++){ if(b > bl[i][0] && a < bl[i][1]){ hit = bl[i][1]; break; } }
      if(hit === null){ for(let i = 0; i < other.length; i++){ const o = other[i]; if(b > o.a && a < o.b && o.d + it.dz > maxD){ hit = o.b + .04; break; } } }
      if(hit === null){ R[row].push({a, b, d:it.dz}); return {x:(a + b) / 2, row, zone:zk}; }
      x = Math.max(hit, x + .05);
    }
    return null;
  };
  const f = s.furn, e = s.elec;
  const cnt = {kitchen:f.kitchen, fridge:e.fridge, mgr:f.mgr, meet:f.meet, bed:f.bed, dining:f.dining, reception:f.reception, bunk:f.bunk, sofa:f.sofa, desk:f.desk, wardrobe:f.wardrobe, cabinet:f.cabinet, shelf:f.shelf, micro:e.micro, inverter:e.inverter, visitor:Math.max(0, f.visitor - (f.mgr ? Math.min(2, f.visitor) : 0))};
  const zoneOf = {mgr:'cabin', bed:'bed', wardrobe:'bed', meet:(hasCabin(lay) && !f.mgr) ? 'cabin' : 'main'};
  const placed = [], over = []; let used = 0;
  ORDER.forEach(t => {
    for(let i = 0; i < (cnt[t] || 0); i++){
      const it = FS[t], z = zoneOf[t] && zones[zoneOf[t]] ? zoneOf[t] : 'main', tries = it.row === 'back' ? ['back'] : ['back','front'];
      let res = null;
      for(let r = 0; r < tries.length && !res; r++) res = tryPlace(z, tries[r], it);
      if(!res && z !== 'main') for(let r = 0; r < tries.length && !res; r++) res = tryPlace('main', tries[r], it);
      if(res){ placed.push({type:t, i, x:res.x, row:res.row, zone:res.zone}); used += it.wx * it.dz; }
      else over.push(t);
    }
  });
  const area = (L - .24) * (W - .24);
  return {L, W, H, xa, xb, za, zb, zones, parts, doors, fwin, bwin, endWin, maxWins, placed, over, used:Math.min(1, used / area), area};
}

/* ---- Design Studio UI ---- */
const HASH0 = (location.hash || '').replace('#', '');
let S = makeState(TPL[HASH0] ? HASH0 : 'site'), PLAN = planLayout(S), TAB = 0, VIEW = 'ext', lastOver = 0, NIGHT = false;
const R3 = {live:false, rebuild:null, view:null, night:null, tab:null, step:null, play:null, skip:null};
const HAS_STUDIO = !!$('#tpanels');
/* the eleven workshop steps; each studio tab builds the unit up to one of them */
const STEPS = [
  ['base','Base frame','Cutting and welding the base frame on the jig'],
  ['posts','Corner posts','Corner posts and top rails welded square'],
  ['roof','Roof','Roof lifted in by the overhead crane and welded'],
  ['walls','Wall panels','Outer skin fixed to the frame'],
  ['open','Doors & windows','Openings cut, doors and windows fitted'],
  ['paint','Paint shop','Primer, PU paint, trim colour and signage'],
  ['ins','Insulation & wiring','Insulation in walls and roof, concealed wiring'],
  ['lining','Lining & flooring','Wall lining, floor finish and false ceiling'],
  ['furn','Furniture','Furniture and fit-out'],
  ['elec','Electrical & plumbing','Lights, fans, AC, sockets and washroom fittings'],
  ['ship','QC & dispatch','Final inspection, then loaded on the trailer']
];
const TAB_STEP = {size:2, build:3, ext:6, int:8, furn:9, elec:10, sum:11};
let HERO3D = null, CFG3D = null;
const TABS = [['size','Size','ext'],['build','Structure','ext'],['ext','Exterior','ext'],['int','Interior','int'],['furn','Furniture','int'],['elec','Electrical','int'],['sum','Summary','ext']];

const chips = (path, label, opts, num) => `<div class="ctl"><p class="lbl-top">${label}</p><div class="chips">${opts.map(o => `<label class="opt"><input type="radio" name="s-${path}" value="${o[0]}" data-path="${path}"${num ? ' data-num' : ''}><span>${o[1]}</span></label>`).join('')}</div></div>`;
const mats = (path, label, opts) => `<div class="ctl"><p class="lbl-top">${label}</p><div class="mats">${opts.map(o => `<label class="mat"><input type="radio" name="s-${path}" value="${o[0]}" data-path="${path}" id="r-${path}-${o[0]}"><span class="mat-in">${ICO[o[3]] ? `<span class="ico">${svg32(ICO[o[3]])}</span>` : `<i class="pat pat-${o[3]}"></i>`}<b>${o[1]}</b><em>${o[2]}</em></span></label>`).join('')}</div></div>`;
const swatches = (path, label, list, noteId, noteText) => `<div class="ctl"><p class="lbl-top">${label}</p><div class="swatches">${list.map(c => `<label class="swc" title="${c[1]}"><input type="radio" name="s-${path}" value="${c[0]}" data-path="${path}" aria-label="${c[1]}"><span style="--c:${c[0]}"></span></label>`).join('')}<label class="cpick"><input type="color" data-path="${path}" aria-label="Custom ${label.toLowerCase()}">Custom</label></div>${noteId ? `<p class="note" id="${noteId}" hidden>${noteText}</p>` : ''}</div>`;
const cntRow = (path, name, sub, sym, step) => `<div class="cnt" data-row="${path}"><span class="sym">${svg32(SYM[sym])}</span><span class="cnt-t"><b>${name}</b><em data-sub="${esc(sub)}">${sub}</em></span><div class="sctl"><button type="button" data-dec="${path}"${step ? ` data-step="${step}"` : ''} aria-label="Remove ${name}">−</button><output data-out="${path}">0</output><button type="button" data-inc="${path}"${step ? ` data-step="${step}"` : ''} aria-label="Add ${name}">+</button></div></div>`;
const tog = (path, name, sub) => `<label class="tog"><input type="checkbox" data-path="${path}" id="t-${path.replace('.', '-')}"><span class="tog-ui"></span><span class="cnt-t"><b>${name}</b><em>${sub}</em></span></label>`;

const PANELS = {
  size: () => `<div class="ctl"><div class="rng-top"><span class="lbl-top" style="margin:0">Length</span><output id="o-len"></output></div><input type="range" id="r-len" data-path="len" min="8" max="40" step="2" aria-label="Length in feet"><div class="ticks">${[8,20,30,40].map(v => `<span style="left:${(v-8)/32*100}%">${v} ft</span>`).join('')}</div></div>
    ${chips('wid','Width',OPT.wid,true)}${chips('hgt','Height',OPT.hgt,true)}${mats('layout','Layout',OPT.layout)}<p class="note" id="layNote">Cabin layouts need 16 ft or more; cabin with washroom and home need 20 ft or more.</p>`,
  build: () => `${mats('frame','Frame',OPT.frame)}${mats('ins','Insulation',OPT.ins)}${mats('roof','Roof',OPT.roof)}<div class="cgrp">${tog('stairs','External staircase','Steel stairs up to the rooftop deck')}</div>`,
  ext: () => `${mats('skin','Outer skin',OPT.skin)}${swatches('color','Body colour',BODY,'wpcNote','WPC cladding keeps its natural wood finish. The trim colour still applies.')}${swatches('trim','Trim colour',TRIM)}${chips('endFace','End face',OPT.endFace)}${chips('door','Door type',OPT.door)}${chips('win','Window type',OPT.win)}
    <div class="cgrp">${cntRow('doors','Side doors','Main entry on the long side','door')}${cntRow('wins','Windows','Spread over the walls','win')}</div>
    <div class="cgrp">${tog('canopy','Front verandah','Canopy roof, WPC deck and step')}${tog('extLights','Exterior lights','Wall lights over doors and corners')}${tog('signOn','Signage board','Lit at night')}</div>
    <div class="ctl"><label class="lbl-top" for="t-sign">Signage text</label><input class="txt" type="text" id="t-sign" data-path="sign" maxlength="22" autocomplete="off" spellcheck="false"></div>`,
  int: () => `${mats('wallIn','Wall lining',OPT.wallIn)}${swatches('inColor','Wall colour',INCOL,'inNote','Colour applies to PVC panels and gypsum walls.')}${mats('floor','Flooring',OPT.floor)}${mats('ceil','Ceiling',OPT.ceil)}`,
  furn: () => `<div class="meter" id="meter"><div class="meter-top"><span>Floor space used</span><b id="mUsed">0%</b></div><div class="meter-bar"><i id="mBar"></i></div><p class="meter-note" id="mNote"></p></div>${FURN_UI.map(g => `<div class="cgrp"><h4>${g[0]}</h4>${g[1].map(r => cntRow('furn.' + r[0], r[1], r[2], r[3])).join('')}</div>`).join('')}`,
  elec: () => `${ELEC_UI.map(g => `<div class="cgrp"><h4>${g[0]}</h4>${g[1].map(r => cntRow('elec.' + r[0], r[1], r[2], r[3], r[5])).join('')}</div>`).join('')}<div class="cgrp"><h4>Plumbing &amp; roof</h4>${WASH_UI.map(r => cntRow('wash.' + r[0], r[1], r[2], r[3])).join('')}${tog('elec.solar','Rooftop solar panels','On flat, deck or sloped roofs')}${tog('elec.tank','Overhead water tank','Black PVC tank on the roof')}</div>`,
  sum: () => `<div class="bom" id="bom"></div><div class="cfg-actions"><a class="btn btn-signal" id="sumWa" href="#" target="_blank" rel="noopener">Send on WhatsApp</a><button type="button" class="btn btn-ghost" id="sumCopy">Copy specification</button><button type="button" class="btn btn-ghost" id="sumForm">Fill the enquiry form</button></div><p class="status" id="sumStatus" aria-live="polite"></p>`
};

function getP(p){ return p.split('.').reduce((o, k) => o == null ? o : o[k], S); }
function setP(p, v){ const ks = p.split('.'), last = ks.pop(); let o = S; ks.forEach(k => { o = o[k]; }); o[last] = v; }
const maxOf = p => p === 'wins' ? PLAN.maxWins : (MAXP[p] || 0);
const layoutOK = k => S.len >= LAYOUT_MIN[k];

function renderStudio(){
  $('#tplRow').innerHTML = Object.keys(TPL).map(k => `<button type="button" class="tpl-btn" data-tpl="${k}"><b>${TPL[k].t}</b><em>${TPL[k].s}</em></button>`).join('');
  $('#tabs').innerHTML = TABS.map((t, i) => `<button type="button" class="tab" role="tab" id="tab-${t[0]}" aria-controls="tp-${t[0]}" aria-selected="${i === 0}" data-tab="${i}"><i>0${i + 1}</i>${t[1]}</button>`).join('');
  $('#tpanels').innerHTML = TABS.map((t, i) => `<div class="tp" role="tabpanel" id="tp-${t[0]}" aria-labelledby="tab-${t[0]}"${i ? ' hidden' : ''}>${PANELS[t[0]]()}</div>`).join('');
}
function syncUI(){
  $$('#tpanels input[type=radio]').forEach(r => { r.checked = String(getP(r.dataset.path)).toLowerCase() === String(r.value).toLowerCase(); });
  $$('#tpanels input[type=checkbox]').forEach(c => { c.checked = !!getP(c.dataset.path); });
  $$('#tpanels [data-out]').forEach(o => { const v = getP(o.dataset.out); o.textContent = v; const row = o.closest('.cnt'); if(row) row.classList.toggle('has', v > 0); });
  const r = $('#r-len'); if(+r.value !== S.len) r.value = S.len; r.style.setProperty('--fill', ((S.len - 8) / 32 * 100) + '%');
  $('#o-len').textContent = `${S.len} ft · ${lenMM(S.len)} mm`;
  $$('#tpanels input[type=color]').forEach(c => { const v = getP(c.dataset.path); if(c.value.toLowerCase() !== String(v).toLowerCase()) c.value = v; });
  const sg = $('#t-sign'); if(sg.value !== S.sign) sg.value = S.sign; sg.disabled = !S.signOn;
  Object.keys(LAYOUT_MIN).forEach(k => { const el = $(`#r-layout-${k}`); if(el) el.disabled = !layoutOK(k); });
  $('#t-stairs').disabled = S.roof !== 'deck';
  $$('#tpanels [data-path="color"]').forEach(x => { x.disabled = S.skin === 'wpc'; });
  $('#wpcNote').hidden = S.skin !== 'wpc';
  const inOk = S.wallIn === 'pvc' || S.wallIn === 'gyp';
  $$('#tpanels [data-path="inColor"]').forEach(x => { x.disabled = !inOk; });
  $('#inNote').hidden = inOk;
  $$('#tpanels [data-inc]').forEach(b => { b.disabled = getP(b.dataset.inc) >= maxOf(b.dataset.inc); });
  $$('#tpanels [data-dec]').forEach(b => { b.disabled = getP(b.dataset.dec) <= 0; });
  $$('#tpanels [data-row]').forEach(row => {
    const key = row.dataset.row.split('.')[1], n = key ? PLAN.over.filter(t => t === key).length : 0, em = row.querySelector('em');
    row.classList.toggle('over', n > 0);
    em.textContent = n ? `${n} won't fit at this size` : em.dataset.sub;
  });
  $$('.tpl-btn').forEach(b => b.classList.toggle('on', b.dataset.tpl === S.tpl));
}
function normalize(){
  const msgs = [];
  if(!layoutOK(S.layout)){
    const fb = {cabinwash:layoutOK('cabin') ? 'cabin' : 'wash', cabin:'open', home:layoutOK('wash') ? 'wash' : 'open', wash:'open'}[S.layout] || 'open';
    S.layout = layoutOK(fb) ? fb : 'open'; msgs.push('Layout changed to suit the new length.');
  }
  const w = S.wash;
  if((w.wc || w.basin || w.shower) && !hasWash(S.layout)){
    const up = S.layout === 'cabin' ? 'cabinwash' : 'wash';
    if(layoutOK(up)){ S.layout = up; msgs.push('Washroom added to the layout.'); }
    else { S.wash = {wc:0, basin:0, shower:0}; msgs.push('This length is too short for a washroom.'); }
  }
  if(S.roof !== 'deck') S.stairs = false;
  return msgs;
}
const sizeCode = () => { const l = {10:'1',20:'2',40:'4'}[S.len], h = {8.5:'2',9.5:'5'}[S.hgt]; return (l && h && S.wid === 8) ? `${l}${h}G1` : 'Custom size'; };
const outsideMM = () => `${lenMM(S.len)} × ${Math.round(widM(S.wid) * 1000)} × ${Math.round(hgtM(S.hgt) * 1000)} mm`;
const sumCounts = (o, skip) => Object.keys(o).reduce((a, k) => a + (k === skip ? 0 : (typeof o[k] === 'boolean' ? (o[k] ? 1 : 0) : o[k])), 0);
function renderSheet(){
  const rows = [['Template', (TPL[S.tpl] || {}).t || 'Custom'], ['Outside', outsideMM()], ['Clear floor', `≈${Math.round(PLAN.area * 10.764)} sq ft · ${PLAN.area.toFixed(1)} m²`], ['Layout', NAMES.layout[S.layout]], ['Outer skin', NAMES.skin[S.skin]], ['Roof', NAMES.roof[S.roof]], ['Furniture', `${sumCounts(S.furn)} pieces`], ['Electrical', `${sumCounts(S.elec, 'sockets')} items · ${S.elec.sockets} sockets`], ['Size code', sizeCode()], ['Space used', Math.round(PLAN.used * 100) + '%']];
  $('#cfgPlate').innerHTML = rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
}
function renderMeter(){
  const m = $('#meter'); if(!m) return;
  const pct = Math.round(PLAN.used * 100), n = PLAN.over.length;
  $('#mUsed').textContent = pct + '%';
  $('#mBar').style.width = Math.min(100, pct) + '%';
  m.classList.toggle('warn', n > 0);
  $('#mNote').textContent = n ? `${n} item${n > 1 ? 's need' : ' needs'} more room. Try a longer or wider unit.` : pct > 60 ? 'Tight but workable. Every item fits.' : 'Every item fits with room to move.';
}
function specGroups(){
  const g = [];
  g.push(['Size & structure', [['Size', `${S.len} × ${S.wid} ft, ${HGTNAME[S.hgt]}`], ['Outside', outsideMM()], ['Clear floor', `approx. ${Math.round(PLAN.area * 10.764)} sq ft (${PLAN.area.toFixed(1)} m²)`], ['Layout', NAMES.layout[S.layout]], ['Frame', NAMES.frame[S.frame]], ['Insulation', NAMES.ins[S.ins]], ['Roof', NAMES.roof[S.roof] + (S.stairs ? ' with external staircase' : '')]]]);
  g.push(['Exterior', [['Outer skin', NAMES.skin[S.skin]], ['Body colour', S.skin === 'wpc' ? 'Natural wood' : colName(S.color, BODY)], ['Trim colour', colName(S.trim, TRIM)], ['End face', NAMES.endFace[S.endFace]], ['Side doors', S.doors ? `${S.doors} × ${NAMES.door[S.door]}` : 'None'], ['Windows', S.wins ? `${S.wins} × ${NAMES.win[S.win]}` : 'None'], ['Verandah', S.canopy ? 'Yes' : 'No'], ['Exterior lights', S.extLights ? 'Yes' : 'No'], ['Signage', S.signOn && S.sign.trim() ? `"${S.sign.trim().toUpperCase()}"` : 'None']]]);
  g.push(['Interior', [['Wall lining', NAMES.wallIn[S.wallIn] + ((S.wallIn === 'pvc' || S.wallIn === 'gyp') ? `, ${colName(S.inColor, INCOL)}` : '')], ['Flooring', NAMES.floor[S.floor]], ['Ceiling', NAMES.ceil[S.ceil]]]]);
  const fur = []; FURN_UI.forEach(gr => gr[1].forEach(r => { const n = S.furn[r[0]]; if(n) fur.push([r[1], String(n)]); }));
  g.push(['Furniture', fur.length ? fur : [['None', '']]]);
  const el = []; ELEC_UI.forEach(gr => gr[1].forEach(r => { const n = S.elec[r[0]]; if(n) el.push([r[1], String(n)]); })); if(S.elec.solar) el.push(['Rooftop solar panels', 'Yes']);
  g.push(['Electrical & appliances', el.length ? el : [['None', '']]]);
  const pl = []; WASH_UI.forEach(r => { if(S.wash[r[0]]) pl.push([r[1], String(S.wash[r[0]])]); }); if(S.elec.tank) pl.push(['Overhead water tank', 'Yes']);
  g.push(['Plumbing', pl.length ? pl : [['None', '']]]);
  return g;
}
function renderBOM(){
  const el = $('#bom'); if(!el) return;
  const n = PLAN.over.length;
  const warn = n ? `<div class="bom-warn">${n} item${n > 1 ? 's' : ''} will not fit at this size: ${[...new Set(PLAN.over)].map(t => ITEMNAME[t]).join(', ')}. Choose a bigger unit, or we will suggest a layout.</div>` : '';
  el.innerHTML = warn + specGroups().map(g => `<div class="bom-g"><h4>${g[0]}</h4><dl>${g[1].map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl></div>`).join('');
}
function specLines(){
  const lines = [];
  specGroups().forEach(g => { lines.push(g[0].toUpperCase()); g[1].forEach(r => lines.push(r[1] ? `- ${r[0]}: ${r[1]}` : `- ${r[0]}`)); lines.push(''); });
  if(PLAN.over.length) lines.push('Note: some items may need a bigger unit.', '');
  return lines;
}
const specText = () => ['Hello Metallix, I would like a quote for this container design:', ''].concat(specLines(), ['Site location: ']).join('\n');

let toastT = 0;
function toast(msg){ const t = $('#cfgToast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
let t3 = 0, last3 = 0;
function schedule3D(){
  if(!R3.rebuild) return;
  const wait = Math.max(0, 70 - (performance.now() - last3));
  clearTimeout(t3);
  t3 = setTimeout(() => { last3 = performance.now(); R3.rebuild(); }, wait);
}
function updateFallback(){
  const fb = $('#cfgFallback'); if(fb.hidden) return;
  fb.innerHTML = isoSVG({L:S.len, D:S.wid, H:S.hgt, tones:S.skin === 'wpc' ? ISOC.wood : tones(S.color), wins:Math.min(S.wins, Math.max(1, Math.floor(S.len / 7))), door:S.doors ? 'long' : 'none', endDoors:S.endFace === 'doors', glassEnd:S.endFace === 'glass'}, 'Drawing of your container design');
}
function changed(opts){
  opts = opts || {};
  const msgs = normalize();
  PLAN = planLayout(S);
  if(S.wins > PLAN.maxWins){ S.wins = PLAN.maxWins; PLAN = planLayout(S); }
  syncUI(); renderSheet(); renderMeter(); renderBOM();
  $('#sumWa').href = waLink(specText());
  $('#cfgDimT').textContent = `${S.len} × ${S.wid} ft · ${lenMM(S.len)} mm`;
  $('#cfgDwg').textContent = `MX-${S.len}-${(TPL[S.tpl] || {}).code || 'CUS'}`;
  const jt = $('#jobTpl'); if(jt) jt.textContent = (TPL[S.tpl] || {}).t || 'Custom';
  updateFallback();
  if(msgs.length) toast(msgs[0]);
  else if(!opts.tpl && PLAN.over.length > lastOver) toast(`${ITEMNAME[PLAN.over[PLAN.over.length - 1]] || 'An item'} needs more floor space`);
  lastOver = PLAN.over.length;
  schedule3D();
}
function loadTemplate(k, silent){
  S = makeState(k); lastOver = 0;
  changed({tpl:true});
  if(!silent) toast(`${TPL[k].t} template loaded`);
}
function setView(v){
  VIEW = v;
  $$('#cfgStage .vbtn[data-view]').forEach(b => { const on = b.dataset.view === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  if(R3.view) R3.view(v);
}
function setTab(i, scroll){
  TAB = i;
  $$('.tab').forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; t.classList.toggle('done', k < i); });
  $$('.tp').forEach((p, k) => { p.hidden = k !== i; if(k === i && !RM){ p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); } });
  $('#tprog').style.width = (i / (TABS.length - 1) * 100) + '%';
  $('#prevTab').hidden = i === 0;
  const nb = $('#nextTab'); nb.hidden = i === TABS.length - 1;
  if(i < TABS.length - 1) nb.innerHTML = `Next: ${TABS[i + 1][1]} <span class="arr">→</span>`;
  setView(TABS[i][2]);
  if(R3.tab) R3.tab(TAB_STEP[TABS[i][0]]);
  const tb = $(`#tab-${TABS[i][0]}`), bar2 = $('#tabs');
  bar2.scrollTo({left:Math.max(0, tb.getBoundingClientRect().left - bar2.getBoundingClientRect().left + bar2.scrollLeft - 24), behavior:RM ? 'auto' : 'smooth'});
  if(scroll) bar2.scrollIntoView({behavior:RM ? 'auto' : 'smooth', block:'start'});
}

/* ---- Workshop HUD: step rail, caption and the full-build button ---- */
const pad2 = n => String(n).padStart(2, '0');
const ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
const ICON_SKIP = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 2.5v11l7-5.5zM10 2.5h2.5v11H10z" fill="currentColor"/></svg>';
function hudInit(){
  const rail = $('#rail'); if(!rail) return;
  rail.innerHTML = STEPS.map((st, i) => `<li><button type="button" class="rstep" data-step="${i + 1}" aria-label="Step ${i + 1} of 11: ${st[1]}. Show this step"><i>${pad2(i + 1)}</i><span>${st[1]}</span></button></li>`).join('');
  rail.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if(b && R3.step) R3.step(+b.dataset.step); });
  $('#playBuild').addEventListener('click', () => {
    const sh = R3.state && R3.state(); if(!sh) return;
    if(sh.play || sh.cur < sh.target) R3.skip(); else R3.play();
  });
}
let hudLast = -2;
function hud(sh){
  const i = sh.play ? sh.play.i : Math.max(1, sh.cur), stp = STEPS[i - 1];
  $$('#rail .rstep').forEach((b, k) => {
    const n = k + 1, now = !!(sh.play && n === sh.play.i);
    b.classList.toggle('done', n <= sh.cur); b.classList.toggle('now', now); b.classList.toggle('queued', !now && n > sh.cur && n <= sh.target);
    if(now) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  $('#stepNo').textContent = `${pad2(i)} / 11`;
  const kTxt = sh.play ? `Step ${pad2(i)} · in progress` : sh.cur >= 11 ? 'Ready for dispatch' : sh.cur === 0 ? 'Bay ready' : `Step ${pad2(i)} · done`;
  const tTxt = sh.cur === 0 && !sh.play ? 'Waiting for steel' : stp[1];
  $('#capK').textContent = kTxt; $('#capT').textContent = tTxt;
  const rc = $('#railCap'); if(rc) rc.innerHTML = `<b>${esc(tTxt)}</b> · ${esc(kTxt)}`;
  $('#capD').textContent = sh.cur === 0 && !sh.play ? 'Choose a size to start the build' : stp[2];
  const busy = !!sh.play || sh.cur < sh.target, pb = $('#playBuild');
  pb.innerHTML = busy ? `${ICON_SKIP}<span>Skip ahead</span>` : `${ICON_PLAY}<span>Watch full build</span>`;
  pb.setAttribute('aria-label', busy ? 'Skip to the end of the current steps' : 'Watch the full build from an empty bay');
  $('#hudCap').classList.toggle('live', !!sh.play);
  if(!sh.play) $('#capBar').style.transform = 'scaleX(1)';
  $('#cfgStage').classList.toggle('dispatched', sh.cur >= 11);
  hudLast = -2;
}
function prog(i, f){
  if(i < 0) return;
  const q = Math.round(f * 100); if(q === hudLast) return; hudLast = q;
  $('#capBar').style.transform = `scaleX(${f.toFixed(3)})`;
}

if(HAS_STUDIO){
if($('#rail')){ hudInit(); R3.hud = hud; R3.prog = prog; R3.hudReady = () => { $('#shedHud').hidden = false; }; }
renderStudio();
const TP = $('#tpanels');
TP.addEventListener('input', e => {
  const t = e.target;
  if(t.type === 'range'){ setP(t.dataset.path, +t.value); S.tpl = S.tpl; changed(); }
  else if(t.type === 'text'){ setP(t.dataset.path, t.value.slice(0, 22)); changed(); }
  else if(t.type === 'color'){ setP(t.dataset.path, t.value); changed(); }
});
TP.addEventListener('change', e => {
  const t = e.target;
  if(t.type === 'radio'){ setP(t.dataset.path, t.hasAttribute('data-num') ? +t.value : t.value); changed(); }
  else if(t.type === 'checkbox'){ setP(t.dataset.path, t.checked); changed(); }
});
TP.addEventListener('click', e => {
  const b = e.target.closest('[data-inc],[data-dec]');
  if(b){
    const path = b.dataset.inc || b.dataset.dec, step = +(b.dataset.step || 1);
    const v = Math.max(0, Math.min(maxOf(path), getP(path) + (b.dataset.inc ? step : -step)));
    setP(path, v); changed();
    const row = b.closest('.cnt'); if(row && b.dataset.inc && !RM){ row.classList.remove('bump'); void row.offsetWidth; row.classList.add('bump'); }
    return;
  }
  if(e.target.id === 'sumCopy') copyText(specText(), '#sumStatus', 'Specification copied.');
  if(e.target.id === 'sumForm'){
    const ok = stash({req:(TPL[S.tpl] || TPL.site).req, size:[10,20,40].indexOf(S.len) > -1 && S.wid === 8 ? `${S.len} ft` : 'Custom size', msg:specLines().join('\n').trim()});
    if(ok) location.href = 'contact.html#quote';
    else { copyText(specText(), '#sumStatus', 'Specification copied. Paste it into the enquiry form on the Contact page.'); }
  }
});
$('#tplRow').addEventListener('click', e => { const b = e.target.closest('[data-tpl]'); if(b) loadTemplate(b.dataset.tpl); });
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if(b) setTab(+b.dataset.tab, false); });
$('#tabs').addEventListener('keydown', e => {
  if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const i = (TAB + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
  setTab(i, false); $(`#tab-${TABS[i][0]}`).focus();
});
$('#prevTab').addEventListener('click', () => setTab(Math.max(0, TAB - 1), true));
$('#nextTab').addEventListener('click', () => setTab(Math.min(TABS.length - 1, TAB + 1), true));
$$('#cfgStage .vbtn[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
$('#cfgNight').addEventListener('click', () => {
  NIGHT = !NIGHT;
  $('#cfgNight').setAttribute('aria-pressed', String(NIGHT));
  $('#cfgStage').classList.toggle('night', NIGHT);
  if(R3.night) R3.night('cfg', NIGHT);
});
addEventListener('hashchange', () => { const h = location.hash.replace('#', ''); if(TPL[h]){ loadTemplate(h); setTab(0, false); } });
setTab(0, false);
changed({tpl:true});
} /* end HAS_STUDIO */

/* ---- Catalogue ---- */
const CAT = [
  ['ext','Outer skins',[['pat','corr','Corrugated MS sheet','The classic container look. Strong, weld-friendly, any paint colour.'],['pat','sand','PUF sandwich panel','Insulation and skin in one ribbed panel.'],['pat','acp','ACP cladding','Flat premium panels for sales offices and showrooms.'],['pat','wpc','WPC wood cladding','Warm wood look that does not rot or need polish.'],['pat','glass','Glass façade','Toughened glass in an aluminium frame.'],['pat','paint','PU paint & trim','Primer plus PU paint, with a contrast trim colour.']]],
  ['walls','Walls & insulation',[['pat','pvc','PVC wall panels','Washable and moisture-proof.'],['pat','mdf','MDF laminate','Wood-grain office finish.'],['pat','gyp','Gypsum & paint','Smooth walls in any shade.'],['pat','wood','Wooden panelling','Warm finish for homes and lounges.'],['pat','puf','PUF insulation','Strong heat control, 50 or 80 mm.'],['pat','rock','Rockwool','Fire-resistant and good for sound.'],['pat','gwool','Glass wool','Budget heat insulation.']]],
  ['floor','Floors & ceilings',[['pat','vinyl','Vinyl wood','Soft, quiet and easy to clean.'],['pat','tiles','Vitrified tiles','Hard-wearing 600 × 600 tiles.'],['pat','lam','Laminate wood','Light oak planks.'],['pat','epoxy','Epoxy coating','Seamless floor for stores and labs.'],['pat','carpet','Carpet tiles','Quiet offices and meeting rooms.'],['pat','ceilgyp','Gypsum false ceiling','With recessed LED panels.'],['pat','ceilpvc','PVC ceiling','Light and moisture-proof.'],['pat','slats','Wooden slat ceiling','Feature ceiling for lounges.']]],
  ['furn','Furniture',[].concat(...FURN_UI.map(g => g[1].map(r => ['sym', r[3], r[1], r[2]])))],
  ['elec','Electrical',[].concat(...ELEC_UI.slice(0, 2).map(g => g[1].map(r => ['sym', r[3], r[1], r[2]]))).concat([['sym','solar','Rooftop solar panels','Panels on the roof with a small inverter.']])],
  ['plumb','Appliances & plumbing',[].concat(ELEC_UI[2][1].map(r => ['sym', r[3], r[1], r[2]]), WASH_UI.map(r => ['sym', r[3], r[1], r[2]]), [['sym','kitchen','Kitchen counter','Sink, hob and upper cabinets.'],['sym','tank','Overhead water tank','Black PVC tank on the roof.']])]
];
let catI = 0;
const HAS_CAT = !!$('#catGrid');
function renderCat(i, anim){
  catI = i;
  $('#catTabs').innerHTML = CAT.map((c, k) => `<button type="button" class="cat-tab" role="tab" aria-selected="${k === i}" data-cat="${k}">${c[1]}</button>`).join('');
  const g = $('#catGrid');
  g.innerHTML = CAT[i][2].map((it, k) => `<article class="cat-card" style="--k:${k}"><div class="cat-vis${it[0] === 'sym' ? ' ico' : ''}">${it[0] === 'pat' ? `<i class="pat pat-${it[1]}"></i>` : svg32(SYM[it[1]])}</div><div class="cat-body"><b>${esc(it[2])}</b><span>${esc(it[3])}</span></div></article>`).join('');
  if(anim && !RM){ g.classList.remove('swap'); void g.offsetWidth; g.classList.add('swap'); }
}
if(HAS_CAT){
  renderCat(0, false);
  $('#catTabs').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if(b && +b.dataset.cat !== catI) renderCat(+b.dataset.cat, true); });
}

/* ---- Exploded wall view ---- */
const stack = $('#stack'), exBtn = $('#explode');
if(stack){
function setActive(i){
  stack.classList.toggle('has-active', i !== null);
  $$('.layer', stack).forEach(l => l.classList.toggle('on', l.dataset.i === i));
  $$('.lyr').forEach(b => b.classList.toggle('on', b.dataset.i === i));
}
$$('.lyr').forEach(b => {
  b.addEventListener('mouseenter', () => setActive(b.dataset.i));
  b.addEventListener('focus', () => setActive(b.dataset.i));
  b.addEventListener('click', () => setActive(b.dataset.i));
  b.addEventListener('mouseleave', () => setActive(null));
  b.addEventListener('blur', () => setActive(null));
});
exBtn.addEventListener('click', () => {
  const closed = stack.classList.toggle('closed');
  exBtn.textContent = closed ? 'Explode view' : 'Assemble';
  exBtn.setAttribute('aria-pressed', String(!closed));
});
if(!RM && 'IntersectionObserver' in window && stack.getBoundingClientRect().top > innerHeight){
  const sio = new IntersectionObserver(es => {
    if(!es[0].isIntersecting) return; sio.disconnect();
    stack.classList.add('snap', 'closed'); void stack.offsetWidth; stack.classList.remove('snap');
    setTimeout(() => stack.classList.remove('closed'), 350);
  }, {threshold:.35});
  sio.observe(stack);
}
} /* end stack */

/* ---- Build story (scroll-driven drawing) ---- */
function buildStory(){
  const svg = $('#storySvg'); if(!svg) return;
  const c = Math.cos(Math.PI / 6), k = 11, L = 20, D = 8, H = 8.5, y0 = .9, yT = y0 + H;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const P = (x, y, z) => { const X = (x - z) * c * k, Y = (x + z) * .5 * k - y * k; if(X < minX) minX = X; if(X > maxX) maxX = X; if(Y < minY) minY = Y; if(Y > maxY) maxY = Y; return [X, Y]; };
  const f = n => n.toFixed(1);
  const pts = a => a.map(p => { const q = P(p[0], p[1], p[2]); return f(q[0]) + ',' + f(q[1]); }).join(' ');
  const ln = (a, b, attr) => { const A = P(a[0], a[1], a[2]), B = P(b[0], b[1], b[2]); return `<line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(B[0])}" y2="${f(B[1])}" ${attr || ''}/>`; };
  const o = [];
  o.push(`<polygon class="plot" pathLength="1" points="${pts([[-7,0,-5],[L+6,0,-5],[L+6,0,D+7],[-7,0,D+7]])}"/>`);
  o.push(ln([-7,0,D+9.5],[L+6,0,D+9.5],'class="dl" pathLength="1"'));
  o.push(ln([L+8.5,0,-5],[L+8.5,0,D+7],'class="dl" pathLength="1"'));
  const m1 = P((L - 1) / 2, 0, D + 12), m2 = P(L + 10, 0, (D + 2) / 2);
  o.push(`<text class="dimt" x="${f(m1[0])}" y="${f(m1[1] + 6)}" text-anchor="middle">PLOT 33′-0″</text>`);
  o.push(`<text class="dimt" x="${f(m2[0] + 6)}" y="${f(m2[1])}">20′-0″</text>`);
  const blk = (x, z) => { const w = 1.4, h = y0; return `<polygon points="${pts([[x,h,z],[x+w,h,z],[x+w,h,z+w],[x,h,z+w]])}" fill="#a3a5a1" stroke="#1a1e20" stroke-width=".8"/><polygon points="${pts([[x,0,z+w],[x+w,0,z+w],[x+w,h,z+w],[x,h,z+w]])}" fill="#8a8b87" stroke="#1a1e20" stroke-width=".8"/><polygon points="${pts([[x+w,0,z],[x+w,0,z+w],[x+w,h,z+w],[x+w,h,z]])}" fill="#6f706c" stroke="#1a1e20" stroke-width=".8"/>`; };
  o.push(`<g class="plinth">${blk(0,0)}${blk(L-1.4,0)}${blk(0,D-1.4)}${blk(L-1.4,D-1.4)}</g>`);
  const pin = P(-3.5, 0, D + 3.5);
  o.push(`<g class="pin"><g transform="translate(${f(pin[0])} ${f(pin[1])})"><path d="M0 0C-6-9-8-12-8-17a8 8 0 1 1 16 0C8-12 6-9 0 0Z" fill="#153463"/><circle cx="0" cy="-17" r="3" fill="#ffffff"/></g></g>`);
  const V = [[0,yT,0],[L,yT,0],[L,yT,D],[0,yT,D]];
  const edges = [[[0,yT,0],[L,yT,0]],[[L,yT,0],[L,yT,D]],[[L,yT,D],[0,yT,D]],[[0,yT,D],[0,yT,0]],[[0,y0,D],[0,yT,D]],[[L,y0,D],[L,yT,D]],[[L,y0,0],[L,yT,0]],[[0,y0,D],[L,y0,D]],[[L,y0,D],[L,y0,0]]];
  const hidden = [[[0,y0,0],[0,yT,0]],[[0,y0,0],[L,y0,0]],[[0,y0,0],[0,y0,D]]];
  let wire = '<g class="wire">';
  hidden.forEach((e, i) => { wire += ln(e[0], e[1], `class="hid" pathLength="1" style="--i:${i}"`); });
  edges.forEach((e, i) => { wire += ln(e[0], e[1], `pathLength="1" style="--i:${i + 3}"`); });
  [[3,6],[9,12.4],[14,17.4]].forEach(r => { wire += ln([r[0],y0+.2,D],[r[1],y0+.2,D],`pathLength="1" style="--i:12"`); });
  wire += '</g>';
  const col = ['#2a5694','#153463','#0e2547'];
  let sk = '<g class="skin">';
  sk += `<g class="f ft"><polygon points="${pts(V)}" fill="${col[0]}" stroke="#1a1e20"/></g>`;
  let fl = `<polygon points="${pts([[0,y0,D],[L,y0,D],[L,yT,D],[0,yT,D]])}" fill="${col[1]}" stroke="#1a1e20"/>`;
  for(let x = .8; x < L - .5; x += .9) fl += ln([x,y0+.55,D],[x,yT-.55,D],'stroke="rgba(0,0,0,.16)" stroke-width=".8"');
  fl += `<polygon points="${pts([[3,y0+.4,D],[6,y0+.4,D],[6,y0+7,D],[3,y0+7,D]])}" fill="#2a2f33"/>`;
  [[9,12.4],[14,17.4]].forEach(w => { fl += `<polygon class="gl" points="${pts([[w[0],y0+3.4,D],[w[1],y0+3.4,D],[w[1],y0+6.4,D],[w[0],y0+6.4,D]])}" stroke="#1a1e20" stroke-width="1.2"/>`; });
  const t0 = P(9, yT - .9, D);
  fl += `<text transform="matrix(${c.toFixed(4)} .5 0 1 ${f(t0[0])} ${f(t0[1])})" font-family="Saira Stencil One, Impact, sans-serif" font-size="13" fill="#ffffff" opacity=".9">METALLIX</text>`;
  sk += `<g class="f fl">${fl}</g>`;
  let fe = `<polygon points="${pts([[L,y0,0],[L,y0,D],[L,yT,D],[L,yT,0]])}" fill="${col[2]}" stroke="#1a1e20"/>`;
  [[.35,D/2-.08],[D/2+.08,D-.35]].forEach(r => { [r[0]+.9, r[1]-.9].forEach(z => { fe += ln([L,y0+.5,z],[L,yT-.5,z],'stroke="rgba(230,235,237,.75)" stroke-width="1.2"'); }); });
  sk += `<g class="f fe">${fe}</g></g>`;
  let fr = '<g class="frame">';
  edges.forEach((e, i) => { fr += ln(e[0], e[1], `style="--i:${i}"`); });
  [[0,yT,0],[L,yT,0],[L,yT,D],[0,yT,D],[0,y0,D],[L,y0,D],[L,y0,0]].forEach(p => { const q = P(p[0], p[1], p[2]); fr += `<rect x="${f(q[0] - 3.5)}" y="${f(q[1] - 3.5)}" width="7" height="7"/>`; });
  fr += '</g>';
  let sp = '<g>';
  V.forEach((p, i) => { const q = P(p[0], p[1], p[2]); for(let j = 0; j < 6; j++){ const a = Math.random() * Math.PI * 2, d = 14 + Math.random() * 22; sp += `<circle class="spark" cx="${f(q[0])}" cy="${f(q[1])}" r="1.7" style="--i:${i * 6 + j};--dx:${f(Math.cos(a) * d)}px;--dy:${f(Math.sin(a) * d * .7 + 10)}px"/>`; } });
  sp += '</g>';
  o.push(`<g class="unit">${wire}${sk}${fr}${sp}</g>`);
  const dust = [[.7,0,D-.7],[L-.7,0,D-.7],[L-.7,0,.7]].map(p => { const q = P(p[0], p[1], p[2]); return `<ellipse cx="${f(q[0])}" cy="${f(q[1])}" rx="16" ry="5"/>`; }).join('');
  o.push(`<g class="dust">${dust}</g>`);
  const rd = P(L + 1, 0, D + 4);
  o.push(`<g class="ready"><rect x="${f(rd[0] - 4)}" y="${f(rd[1] - 14)}" width="104" height="22" rx="2" fill="#153463"/><text x="${f(rd[0] + 48)}" y="${f(rd[1] + 1)}" text-anchor="middle" font-size="10" fill="#ffffff" letter-spacing="1">READY TO USE</text></g>`);
  const hook = P(L / 2, yT, D / 2), hy = hook[1] - 70;
  let cr = `<g class="crane"><line x1="${f(hook[0])}" y1="${f(hy - 400)}" x2="${f(hook[0])}" y2="${f(hy)}" stroke="#959da2" stroke-width="1.6"/><rect x="${f(hook[0] - 8)}" y="${f(hy - 14)}" width="16" height="13" rx="2" fill="#153463"/><path d="M${f(hook[0])} ${f(hy - 1)}v7a5 5 0 1 0 5 5" fill="none" stroke="#153463" stroke-width="2.4"/>`;
  V.forEach(p => { const q = P(p[0], p[1], p[2]); cr += `<line x1="${f(hook[0])}" y1="${f(hy + 8)}" x2="${f(q[0])}" y2="${f(q[1])}" stroke="#959da2" stroke-width="1"/>`; });
  cr += '</g>';
  o.push(cr);
  const vb = [minX - 18, minY - 30, maxX - minX + 36, maxY - minY + 52];
  const sc = P(L / 2, y0 + H / 2, D / 2);
  const sx = (vb[0] + vb[2] - 70) - sc[0], sy = (vb[1] + 40) - sc[1];
  o.push(`<g class="stamp" style="--sx:${f(sx)}px;--sy:${f(sy)}px"><g transform="translate(${f(sc[0])} ${f(sc[1])})"><rect x="-84" y="-30" width="168" height="60" rx="4" fill="rgba(255,255,255,.88)" stroke="#153463" stroke-width="3"/><rect x="-78" y="-24" width="156" height="48" rx="2" fill="none" stroke="#153463" stroke-width="1"/><text x="0" y="2" text-anchor="middle" font-size="22" fill="#153463" font-family="Saira Stencil One, Impact, sans-serif" letter-spacing="2">APPROVED</text><text x="0" y="17" text-anchor="middle" font-size="8" fill="#0a6ebd" letter-spacing="1.5">QUOTE MX-0142 · REV A</text></g></g>`);
  svg.setAttribute('viewBox', vb.map(f).join(' '));
  svg.innerHTML = o.join('');
}
buildStory();
let storyS = -1;
function setStory(n){
  if(n === storyS) return; storyS = n;
  const svg = $('#storySvg');
  for(let i = 1; i <= 6; i++) svg.classList.toggle('on' + i, i <= n);
  $$('#storyMeter i').forEach((m, i) => m.classList.toggle('on', i < n));
  $('#storyNo').textContent = `0${Math.max(1, n)} / 06`;
  $$('.sstep').forEach(s => s.classList.toggle('on', +s.dataset.s === n));
}
(function initStory(){
  const sec = $('#process'); if(!sec || !$('#storySvg')) return;
  if(RM || !('IntersectionObserver' in window)){ setStory(6); $$('.sstep').forEach(s => s.classList.add('on')); return; }
  setStory(sec.getBoundingClientRect().top > innerHeight ? 6 : 1);
  let entered = false;
  new IntersectionObserver(es => { es.forEach(e => { if(e.isIntersecting && !entered){ entered = true; if(storyS === 6 && e.boundingClientRect.top > 0) setStory(1); } }); }, {rootMargin:'0px 0px 50% 0px'}).observe(sec);
  const sio = new IntersectionObserver(es => { es.forEach(e => { if(e.isIntersecting) setStory(+e.target.dataset.s); }); }, {rootMargin:'-48% 0px -42% 0px'});
  $$('.sstep').forEach(s => sio.observe(s));
})();

/* ---- Heading word splits, reveals and icon drawing ---- */
function splitWords(h){ h.innerHTML = h.textContent.trim().split(/\s+/).map((w, i) => `<span class="w"><span style="--d:${i}">${esc(w)}</span></span>`).join(' '); }
$$('.h2').forEach(splitWords);
window.Metallix.splitWords = splitWords;
function drawIcons(el){
  if(RM || !el.animate) return;
  $$('svg path, svg rect, svg circle, svg ellipse', el).forEach((p, i) => {
    if(!p.getTotalLength) return;
    let len = 0; try { len = p.getTotalLength(); } catch(_) { return; }
    if(!len) return;
    p.style.strokeDasharray = len;
    const a = p.animate([{strokeDashoffset:len}, {strokeDashoffset:0}], {duration:1000, delay:200 + i * 80, easing:'cubic-bezier(.2,.8,.2,1)', fill:'backwards'});
    a.onfinish = () => { p.style.strokeDasharray = ''; };
  });
}
if(!RM && 'IntersectionObserver' in window){
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if(!e.isIntersecting) return;
      const el = e.target; el.classList.add('in'); io.unobserve(el);
      if(el.matches('.use, .fab-row, .svc')) drawIcons(el);
      if(el.dataset.rv !== 'keep'){
        const h = ev => { if(ev.target === el){ el.classList.remove('rv-arm', 'in'); el.removeEventListener('animationend', h); } };
        el.addEventListener('animationend', h);
      }
    });
  }, {rootMargin:'0px 0px 6% 0px'});
  $$('[data-rv]').forEach(el => {
    if(el.getBoundingClientRect().top < innerHeight * .95){ el.classList.add('in'); return; }
    el.classList.add('rv-arm'); io.observe(el);
  });
} else {
  $$('[data-rv]').forEach(el => el.classList.add('in'));
}

/* ---- Pointer details: crosshair, magnetic buttons, card tilt ---- */
if(FINE && !RM){
  const xh = document.createElement('div'), xl = document.createElement('div');
  xh.className = 'xh'; xl.className = 'xh-l'; document.body.append(xh, xl);
  let tx = 0, ty = 0, x = 0, y = 0, run = false;
  const step = () => {
    x += (tx - x) * .24; y += (ty - y) * .24;
    xh.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    xl.style.transform = `translate3d(${(x + 24).toFixed(1)}px,${(y + 16).toFixed(1)}px,0)`;
    if(Math.abs(tx - x) + Math.abs(ty - y) > .3) requestAnimationFrame(step); else run = false;
  };
  addEventListener('pointermove', e => {
    if(e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    xh.classList.add('on'); xl.classList.add('on');
    xl.textContent = `X ${String(Math.round(tx)).padStart(4, '0')} · Y ${String(Math.round(ty + scrollY)).padStart(5, '0')}`;
    const hot = e.target.closest && e.target.closest('a,button,label,input,select,textarea,summary,.stage');
    xh.classList.toggle('big', !!hot);
    if(!run){ run = true; requestAnimationFrame(step); }
  }, {passive:true});
  document.documentElement.addEventListener('mouseleave', () => { xh.classList.remove('on'); xl.classList.remove('on'); });
  $$('.btn-signal, .fab').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); const dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height; b.style.transform = `translate(${(dx * 10).toFixed(1)}px,${(dy * 8).toFixed(1)}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
  $$('.model, .svc').forEach(m => {
    m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; m.classList.add('tilting'); m.style.setProperty('--rx', ((.5 - py) * 7).toFixed(2) + 'deg'); m.style.setProperty('--ry', ((px - .5) * 9).toFixed(2) + 'deg'); });
    m.addEventListener('pointerleave', () => { m.classList.remove('tilting'); m.style.setProperty('--rx', '0deg'); m.style.setProperty('--ry', '0deg'); });
  });
}

/* ---- Scroll: nav state, progress, marquee skew ---- */
const mqs = $$('.mq-skew');
let lastY = scrollY, sk = 0, skRun = false;
function skewTick(){
  sk *= .86;
  mqs.forEach(m => m.style.setProperty('--sk', sk.toFixed(2) + 'deg'));
  if(Math.abs(sk) > .05) requestAnimationFrame(skewTick);
  else { skRun = false; mqs.forEach(m => m.style.setProperty('--sk', '0deg')); }
}
function onScroll(){
  const y = scrollY;
  nav.classList.toggle('solid', y > 24 || menuOpen);
  const h = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${h > 0 ? Math.min(y / h, 1) : 0})`;
  const v = y - lastY; lastY = y;
  if(!RM && v){ sk = Math.max(-9, Math.min(9, sk + v * .06)); if(!skRun){ skRun = true; requestAnimationFrame(skewTick); } }
}
addEventListener('scroll', onScroll, {passive:true});
addEventListener('resize', onScroll);
onScroll();

/* ---- Fabrication rows prefill the form ---- */
$$('a[data-req]').forEach(a => a.addEventListener('click', () => { stash({req:a.dataset.req, msg:a.dataset.msg || ''}); }));

/* ---- Quote form ---- */
function setErr(id, msg){ $('#' + id + '-err').textContent = msg; $('#' + id).setAttribute('aria-invalid', msg ? 'true' : 'false'); }
if($('#quoteForm')){
const pre = unstash();
if(pre){
  if(pre.req){ $('#q-req').value = pre.req; if(!$('#q-req').value) $('#q-req').value = 'Something else'; }
  if(pre.size) $('#q-size').value = pre.size;
  if(pre.msg) $('#q-msg').value = pre.msg;
  const n = $('#prefillNote'); if(n){ n.hidden = false; n.textContent = pre.msg && pre.msg.length > 60 ? 'Your Design Studio specification is in the Details box. Add your name and number to send it.' : 'Your requirement is filled in below. Add your name and number to send it.'; }
}
$('#quoteForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#q-name').value.trim();
  const digits = $('#q-phone').value.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  let ok = true;
  setErr('q-name', name ? '' : 'Enter your name.'); if(!name) ok = false;
  if(digits.length !== 10){ setErr('q-phone', 'Enter a 10-digit mobile number.'); ok = false; } else setErr('q-phone', '');
  if(!ok){ (name ? $('#q-phone') : $('#q-name')).focus(); return; }
  const city = $('#q-city').value.trim(), msg = $('#q-msg').value.trim();
  const lines = ['Hello Metallix, I would like a quote.', '', 'Name: ' + name, 'Phone: ' + digits];
  if(city) lines.push('Site location: ' + city);
  lines.push('Requirement: ' + ($('#q-req').value || 'Fabrication work'));
  const sz = $('#q-size').value.trim(); if(sz) lines.push('Size / quantity: ' + sz);
  if(msg) lines.push('', msg);
  const text = lines.join('\n');
  $('#qPreview').textContent = text;
  $('#qWa').href = waLink(text);
  $('#qResult').hidden = false;
  $('#qResult').scrollIntoView({block:'nearest', behavior:RM ? 'auto' : 'smooth'});
});
$('#qCopy').addEventListener('click', () => copyText($('#qPreview').textContent, '#qStatus', 'Enquiry copied.'));
} /* end quote form */

/* =================== 3D: container builder and stages (three.js r128) =================== */
function start3D(){
  if(!window.THREE) return;
  try { init3D(); } catch(err){ if(window.console) console.warn('3D view unavailable', err); }
}
function init3D(){
  const T = window.THREE;
  const probe = document.createElement('canvas');
  if(!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
  const M = o => new T.MeshStandardMaterial(o);

  /* ---------- procedural textures ---------- */
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const TC = {};
  const cnv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  function planks(g, W, H, rows, base, seam, offs){
    const rh = H / rows;
    for(let r = 0; r < rows; r++){
      const y = r * rh, off = (offs ? offs[r % offs.length] : rnd()) * W;
      for(let s = -1; s < 2; s++){
        const x0 = off + s * W;
        g.fillStyle = shade(base, (rnd() - .5) * .22); g.fillRect(x0, y, W, rh);
        g.strokeStyle = 'rgba(40,20,5,.10)'; g.lineWidth = 1;
        for(let i = 0; i < 5; i++){ const gy = y + 2 + rnd() * (rh - 4), ph = rnd() * 6; g.beginPath(); g.moveTo(x0, gy); for(let x = 0; x <= W; x += 12) g.lineTo(x0 + x, gy + Math.sin(x * .04 + ph) * 1.4); g.stroke(); }
        g.fillStyle = seam; g.fillRect(x0, y, 2, rh);
      }
      g.fillStyle = seam; g.fillRect(0, y, W, 1.5);
    }
  }
  const TEXDEF = {
    corr: () => cnv(64, 4, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); [[0,'#f2f2f2'],[.32,'#ffffff'],[.40,'#a9a9a9'],[.50,'#c8c8c8'],[.82,'#cdcdcd'],[.90,'#ffffff'],[1,'#f2f2f2']].forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(0, 0, w, h); }),
    sand: () => cnv(256, 8, (g, w, h) => { g.fillStyle = '#eeeeee'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfcfcf'; [48,96,144,192].forEach(x => g.fillRect(x, 0, 2, h)); g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, 4, h); g.fillStyle = '#ffffff'; g.fillRect(4, 0, 2, h); }),
    acp: () => cnv(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e2e2e2'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, 5, h); g.fillRect(0, 0, w, 5); }),
    wpc: () => cnv(512, 256, (g, w, h) => planks(g, w, h, 4, '#9a6a43', '#3b2a1e', [0,.37,.71,.18])),
    vinyl: () => cnv(512, 512, (g, w, h) => planks(g, w, h, 6, '#8e6240', '#4a311f')),
    lam: () => cnv(512, 512, (g, w, h) => planks(g, w, h, 5, '#c9a273', '#8e6f4b')),
    woodp: () => cnv(512, 256, (g, w, h) => planks(g, w, h, 5, '#b07a46', '#5e3d22')),
    tiles: () => cnv(256, 256, (g, w, h) => { g.fillStyle = '#e6e2d9'; g.fillRect(0, 0, w, h); for(let i = 0; i < 500; i++){ g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.08)' : 'rgba(120,110,95,.06)'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } g.fillStyle = '#b8b2a6'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h); }),
    epoxy: () => cnv(256, 256, (g, w, h) => { g.fillStyle = '#a3aaae'; g.fillRect(0, 0, w, h); for(let i = 0; i < 2600; i++){ g.fillStyle = rnd() > .5 ? '#7f878c' : '#c7cdd0'; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); } }),
    carpet: () => cnv(256, 256, (g) => { for(let tx = 0; tx < 2; tx++) for(let ty = 0; ty < 2; ty++){ const x0 = tx * 128, y0 = ty * 128, odd = (tx + ty) % 2; g.fillStyle = odd ? '#4b5967' : '#55657a'; g.fillRect(x0, y0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.07)'; for(let i = 0; i < 128; i += 4){ g.beginPath(); if(odd){ g.moveTo(x0 + i, y0); g.lineTo(x0 + i, y0 + 128); } else { g.moveTo(x0, y0 + i); g.lineTo(x0 + 128, y0 + i); } g.stroke(); } } }),
    pvc: () => cnv(128, 8, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, 3, h); g.fillStyle = '#ececec'; g.fillRect(3, 0, 2, h); }),
    mdf: () => cnv(256, 64, (g, w, h) => { g.fillStyle = '#8a5a36'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,20,5,.14)'; for(let i = 0; i < 40; i++){ const x = rnd() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.sin(i) * 3, h); g.stroke(); } g.fillStyle = '#4a2f1c'; g.fillRect(0, 0, 3, h); }),
    slats: () => cnv(64, 8, (g, w, h) => { g.fillStyle = '#a8774f'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2b2b'; g.fillRect(46, 0, 18, h); }),
    solar: () => cnv(128, 256, (g, w, h) => { g.fillStyle = '#14233a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a6b84'; g.lineWidth = 2; for(let x = 0; x <= w; x += 32){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for(let y = 0; y <= h; y += 32){ g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = '#c9cfd2'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); })
  };
  function tex(key, rx, ry){
    if(!TC[key]) TC[key] = TEXDEF[key]();
    const t = new T.CanvasTexture(TC[key]);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(Math.max(rx, .01), Math.max(ry, .01)); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  function dotTex(){
    const c = cnv(32, 32, g => { const r = g.createRadialGradient(16,16,0,16,16,16); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.35,'rgba(255,255,255,.8)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0,0,32,32); });
    return new T.CanvasTexture(c);
  }
  function decalTex(type, dark){
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d'), ink = dark ? 'rgba(22,24,26,.9)' : 'rgba(255,255,255,.93)';
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    const draw = () => {
      g.clearRect(0, 0, 512, 512); g.fillStyle = ink; g.strokeStyle = ink;
      g.font = '74px "Saira Stencil One", Impact, sans-serif'; g.fillText('METALLIX', 30, 118);
      g.font = '500 40px "IBM Plex Mono", ui-monospace, monospace';
      const code = 'MTLU 261001'; g.fillText(code, 30, 200);
      const w = g.measureText(code).width; g.lineWidth = 3; g.strokeRect(30 + w + 14, 162, 38, 50); g.fillText('2', 30 + w + 22, 200);
      g.fillText(type, 30, 262);
      g.font = '500 22px "IBM Plex Mono", ui-monospace, monospace'; g.fillText('FABRICATED IN PUNE · INDIA', 30, 470);
      t.needsUpdate = true;
    };
    draw();
    if(document.fonts && document.fonts.load) Promise.all([document.fonts.load('74px "Saira Stencil One"'), document.fonts.load('500 40px "IBM Plex Mono"')]).then(draw).catch(() => {});
    return t;
  }
  function signTex(text, bg){
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const fg = isLight(bg) ? '#141618' : '#ffffff';
    const draw = () => {
      g.fillStyle = bg; g.fillRect(0, 0, 1024, 160);
      let fs = 112; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${fs}px Archivo, Impact, sans-serif`;
      while(g.measureText(text).width > 920 && fs > 30){ fs -= 4; g.font = `900 ${fs}px Archivo, Impact, sans-serif`; }
      g.fillStyle = fg; g.fillText(text, 512, 80);
      g.fillStyle = '#0a6ebd'; g.fillRect(0, 148, 1024, 12);
      t.needsUpdate = true;
    };
    draw();
    if(document.fonts && document.fonts.load) document.fonts.load('900 112px Archivo').then(draw).catch(() => {});
    return t;
  }

  /* ---------- the container ---------- */
  const corners = [[1,1],[1,-1],[-1,1],[-1,-1]];
  function buildUnit(c, P, opts){
    opts = opts || {};
    const SHED = !!opts.shed;
    const L = P.L, W = P.W, H = P.H, lift = SHED ? .55 : .22, FY = lift + .17, CY = lift + H - .12;
    const xa = P.xa, xb = P.xb, za = P.za, zb = P.zb, mz = P.zones.main;
    const root = new T.Group();
    const extra = (c.roof === 'deck' || c.elec.tank || c.signOn) ? 1.1 : c.roof === 'gable' ? .75 : .4;
    const U = {parts:[], sparks:[], cuts:[], spin:[], spinZ:[], emis:[], lights:[], items:[], keys:new Set(), L, W:W + (c.canopy ? 1.6 : 0) + (c.stairs ? 1.1 : 0), H:H + lift + extra, ext:null,
      staged:[], paint:[], Lc:L, Wc:W, Hc:H, lift, FY, top:lift + H};
    const prev = opts.prevKeys || null;
    const paint = new T.Color(c.color), trimC = new T.Color(c.trim), inCol = new T.Color(c.inColor);
    const m = {
      trim:M({color:trimC, roughness:.5, metalness:.35}),
      cast:M({color:0x9ba2a6, roughness:.55, metalness:.45}),
      dark:M({color:0x1e2326, roughness:.55, metalness:.3}),
      steel:M({color:0xb9bfc2, roughness:.35, metalness:.65}),
      silver:M({color:0xd5d9dc, roughness:.3, metalness:.5}),
      white:M({color:0xf2f3f1, roughness:.45}),
      black:M({color:0x15181a, roughness:.5}),
      grey:M({color:0x8f979c, roughness:.5, metalness:.4}),
      conc:M({color:0x8a8b87, roughness:.95}),
      wood:M({color:0x7a4f30, roughness:.6}),
      oak:M({color:0xc9a27a, roughness:.6}),
      fab:M({color:0x34393d, roughness:.95}),
      fab2:M({color:0x2f5d62, roughness:.95}),
      fabL:M({color:0x3f7379, roughness:.95}),
      bed:M({color:0xf3f1ec, roughness:.9}),
      blanket:M({color:0xd9643a, roughness:.9}),
      granite:M({color:0x2b2b2b, roughness:.3, metalness:.1}),
      brand:M({color:0x153463, roughness:.5}),
      porcelain:M({color:0xf7f7f5, roughness:.2, metalness:.05}),
      mirror:M({color:0xcfd8dc, roughness:.08, metalness:.9}),
      tank:M({color:0x1b1d1f, roughness:.7}),
      glass:M({color:0x1a2a33, roughness:.08, metalness:.3, emissive:new T.Color(0xffb36e), emissiveIntensity:.1}),
      clear:M({color:0xbfd9e6, roughness:.05, metalness:.1, transparent:true, opacity:.28}),
      screen:M({color:0x0b1016, roughness:.3, emissive:new T.Color(0x3a6ea5), emissiveIntensity:.1}),
      led:M({color:0xf5f7f8, roughness:.4, emissive:new T.Color(0xffffff), emissiveIntensity:.4}),
      lamp:M({color:0xfff1dd, roughness:.4, emissive:new T.Color(0xffc27a), emissiveIntensity:.05}),
      greenLed:M({color:0x1a3a1a, emissive:new T.Color(0x3dff7a), emissiveIntensity:.8}),
      roof:M({color:paint.clone().multiplyScalar(.85), roughness:.7, metalness:.1}),
      roofSheet:M({color:trimC, roughness:.5, metalness:.3, side:T.DoubleSide}),
      gableEnd:M({color:c.skin === 'wpc' ? 0x9a6a43 : paint, roughness:.6, side:T.DoubleSide}),
      solar:M({color:0xffffff, map:tex('solar', 1, 1), roughness:.25, metalness:.4})
    };
    const lit = c.elec.light > 0;
    U.emis.push([m.glass, lit ? .16 : .06, lit ? 1.15 : .25], [m.screen, .12, .9], [m.led, .4, 2.6], [m.lamp, .05, 2.6]);
    const box = (w, h, d) => new T.BoxGeometry(w, h, d);
    const cyl = (a, b, h, s) => new T.CylinderGeometry(a, b, h, s || 18);
    const V3 = (x, y, z) => new T.Vector3(x, y, z);
    /* workshop stages: every object placed directly on the unit is tagged with the build step that adds it */
    let SG = 0;
    const stg = o => { if(SHED && o.parent === root && o.userData.stg === undefined){ o.userData.stg = SG; U.staged.push(o); } return o; };
    const tagS = (o, st2, e) => { if(!SHED) return o; o.userData.stg = st2; if(e) o.userData.en = e; if(U.staged.indexOf(o) < 0) U.staged.push(o); return o; };
    const en = (o, e) => { if(SHED) o.userData.en = e; return o; };
    const put = (par, geo, mat, x, y, z) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); par.add(o); return stg(o); };
    const grp = (par, x, y, z, ry) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if(ry) g.rotation.y = ry; (par || root).add(g); return stg(g); };
    const anim = (o, a) => { o.userData.f = {p:o.position.clone(), s:o.scale.clone()}; o.userData.a = a; U.parts.push(o); return o; };
    const cut = (o, kind) => { U.cuts.push({o, kind, base:o.position.clone()}); o.userData.cutK = kind; return o; };
    const item = (key, o) => { U.keys.add(key); if(prev && !prev.has(key)) U.items.push(o); return o; };
    const skinMat0 = (w, h) => {
      if(c.skin === 'corr') return M({color:paint, map:tex('corr', w / .3, 1), roughness:.55, metalness:.15});
      if(c.skin === 'sand') return M({color:paint, map:tex('sand', w / 1, 1), roughness:.5, metalness:.12});
      if(c.skin === 'acp') return M({color:paint, map:tex('acp', w / 1.2, h / 1.2), roughness:.32, metalness:.3});
      return M({color:0xffffff, map:tex('wpc', w / 2.4, h / .6), roughness:.75});
    };
    const skinMat = (w, h) => { const mt = skinMat0(w, h); if(SHED && c.skin !== 'wpc') U.paint.push([mt, mt.color.clone()]); return mt; };
    if(SHED){ U.paint.push([m.trim, m.trim.color.clone()], [m.roof, m.roof.color.clone()], [m.roofSheet, m.roofSheet.color.clone()]); if(c.skin !== 'wpc') U.paint.push([m.gableEnd, m.gableEnd.color.clone()]); }
    const linMat = (w, h) => {
      if(c.wallIn === 'pvc') return M({color:inCol, map:tex('pvc', w / .25, 1), roughness:.6});
      if(c.wallIn === 'mdf') return M({color:0xffffff, map:tex('mdf', w / 1.2, 1), roughness:.6});
      if(c.wallIn === 'wood') return M({color:0xffffff, map:tex('woodp', w / 2.4, h / .6), roughness:.7});
      return M({color:inCol, roughness:.92});
    };
    const FL = {vinyl:['vinyl',1.2,.7], tiles:['tiles',.6,.28], lam:['lam',1.2,.6], epoxy:['epoxy',1,.22], carpet:['carpet',1,.95]}[c.floor];
    const mFloor = M({color:0xffffff, map:tex(FL[0], (L - .24) / FL[1], (W - .24) / FL[1]), roughness:FL[2], metalness:c.floor === 'epoxy' ? .08 : 0});
    const ceilMat = w => c.ceil === 'pvc' ? M({color:0xf7f7f5, map:tex('pvc', w / .2, 1), roughness:.6}) : c.ceil === 'slats' ? M({color:0xffffff, map:tex('slats', w / .1, 1), roughness:.7}) : M({color:0xf4f4f2, roughness:.95});
    const deckMat = (w, d) => M({color:0xffffff, map:tex('wpc', w / 2.4, d / .6), roughness:.75});

    /* structure */
    const px = L > 9 ? [-L/2 + .3, 0, L/2 - .3] : [-L/2 + .3, L/2 - .3];
    let k = 0;
    if(!SHED) px.forEach(x => [-1, 1].forEach(s => { anim(put(root, box(.5, lift, .5), m.conc, x, lift / 2, s * (W / 2 - .3)), {type:'pop', t:.05 + k * .04, d:.45}); k++; }));
    SG = 2;
    const ps = {box:.16, channel:.2, heavy:.24}[c.frame] || .16;
    const pg = box(ps, H, ps); pg.translate(0, H / 2, 0);
    const cx = L / 2 - ps / 2, cz = W / 2 - ps / 2;
    corners.forEach((cc, i) => { const t0 = .35 + i * .09; en(anim(put(root, pg, m.trim, cc[0] * cx, lift, cc[1] * cz), {type:'grow', t:t0, d:.55}), {type:'grow'}); U.sparks.push({t:t0 + .5, p:V3(cc[0] * cx, lift + .05, cc[1] * cz), n:14}); });
    const mids = [];
    if(c.frame === 'channel' && L > 5) mids.push(0);
    if(c.frame === 'heavy'){ const n = Math.max(1, Math.round(L / 2.4) - 1); for(let i = 1; i <= n; i++) mids.push(-L / 2 + L * i / (n + 1)); }
    mids.forEach(x => [1, -1].forEach(s => {
      const near = (s > 0 ? P.doors.concat(P.fwin) : P.bwin).some(d => Math.abs(d - x) < .75);
      if(near) return;
      const o = put(root, box(ps * .8, H - .3, .06), m.trim, x, lift + H / 2, s * (W / 2 + .01));
      anim(o, {type:'pop', t:1.2, d:.5}); if(s > 0) cut(o, 'front');
    }));
    const rl = box(L - ps * 2, .16, .12), rs = box(.12, .16, W - ps * 2);
    [lift + .08, lift + H - .08].forEach((y, li) => [1, -1].forEach(s => {
      SG = li ? 2 : 1;
      anim(put(root, rl, m.trim, 0, y, s * (W / 2 - .06)), {type:'slide', t:.95 + li * .12, d:.6, from:V3(s * L * .9, 0, 0)});
      anim(put(root, rs, m.trim, s * (L / 2 - .06), y, 0), {type:'slide', t:1 + li * .12, d:.6, from:V3(0, 0, s * 3)});
    }));
    [lift + .07, lift + H - .07].forEach((y, li) => corners.forEach(cc => {
      SG = li ? 2 : 1;
      anim(put(root, box(ps + .04, .15, ps + .04), m.cast, cc[0] * cx, y, cc[1] * cz), {type:'pop', t:1.55 + li * .08, d:.35});
      if(li === 1) U.sparks.push({t:1.62, p:V3(cc[0] * cx, y, cc[1] * cz), n:16});
    }));
    if(SHED){ SG = 1; const nj = Math.max(3, Math.round(L / .6)); for(let j = 0; j <= nj; j++) put(root, box(.07, .1, W - .24), m.trim, -L / 2 + .2 + (L - .4) * j / nj, lift + .07, 0); }
    SG = 8;
    en(anim(put(root, box(L - .24, .06, W - .24), mFloor, 0, lift + .14, 0), {type:'pop', t:1.3, d:.4}), {type:'wipe'});

    /* walls and linings */
    const wH = H - .3, wy = lift + H / 2, lh = CY - FY, ly = (CY + FY) / 2;
    SG = 4;
    anim(put(root, box(L - .3, wH, .04), skinMat(L - .3, wH), 0, wy, -(W / 2 - .03)), {type:'slide', t:1.7, d:.7, from:V3(0, 0, -2.8)});
    const fw = put(root, box(L - .3, wH, .04), skinMat(L - .3, wH), 0, wy, W / 2 - .03); anim(fw, {type:'slide', t:1.8, d:.7, from:V3(0, 0, 2.8)}); cut(fw, 'front');
    anim(put(root, box(.04, wH, W - .3), skinMat(W - .3, wH), -(L / 2 - .03), wy, 0), {type:'slide', t:1.9, d:.7, from:V3(-2.8, 0, 0)});
    SG = 8;
    put(root, box(L - .3, lh, .02), linMat(L - .3, lh), 0, ly, za - .01);
    cut(put(root, box(L - .3, lh, .02), linMat(L - .3, lh), 0, ly, zb + .01), 'front');
    put(root, box(.02, lh, W - .3), linMat(W - .3, lh), xa - .01, ly, 0);
    if(c.endFace !== 'glass') put(root, box(.02, lh, W - .3), linMat(W - .3, lh), xb + .01, ly, 0);

    /* workshop only: insulation and concealed wiring, seen before the lining goes on */
    if(SHED){
      SG = 7;
      if(c.ins !== 'none'){
        const im = M({color:{glass:0xe7cf7a, rock:0xa89870, puf50:0xe3bf55, puf80:0xd9b043}[c.ins] || 0xe3bf55, roughness:.95});
        const iz = W / 2 - .066, iw = L - .34;
        put(root, box(iw, lh, .028), im, 0, ly, -iz);
        cut(put(root, box(iw, lh, .028), im, 0, ly, iz), 'front');
        put(root, box(.028, lh, W - .34), im, -(L / 2 - .066), ly, 0);
        if(c.endFace !== 'glass') put(root, box(.028, lh, W - .34), im, L / 2 - .066, ly, 0);
      }
      const cm = M({color:0xff6a1a, roughness:.6}), wz = W / 2 - .085, run = CY - .22, low = FY + .32;
      put(root, box(L - .5, .03, .02), cm, 0, run, -wz);
      cut(put(root, box(L - .5, .03, .02), cm, 0, run, wz), 'front');
      const nd = Math.max(2, Math.min(5, Math.round(L / 2.4)));
      for(let j = 0; j < nd; j++){
        const x = -L / 2 + .6 + (L - 1.2) * (nd === 1 ? .5 : j / (nd - 1));
        en(put(root, box(.03, run - low, .02), cm, x, (run + low) / 2, -wz), {type:'grow'});
        put(root, box(.09, .09, .03), m.grey, x, low, -wz);
      }
    }

    /* end face */
    SG = 4;
    const endG = grp(root, L / 2 - .03, wy, 0);
    if(c.endFace === 'glass'){
      put(endG, box(.04, wH, W - .32), m.glass, 0, 0, 0);
      put(endG, box(.08, wH, .07), m.dark, 0, 0, 0);
      [wH * .22, wH / 2 - .035, -wH / 2 + .035].forEach(y => put(endG, box(.08, .07, W - .32), m.dark, 0, y, 0));
    } else if(c.endFace === 'wall'){
      put(endG, box(.04, wH, W - .3), skinMat(W - .3, wH), 0, 0, 0);
    } else {
      const lw2 = (W - .32) / 2 - .01;
      const code = ({10:'1',20:'2',40:'4'}[c.len] && {8.5:'2',9.5:'5'}[c.hgt] && c.wid === 8) ? `${({10:'1',20:'2',40:'4'})[c.len]}${({8.5:'2',9.5:'5'})[c.hgt]}G1` : 'CUSTOM';
      [1, -1].forEach(s => {
        const leaf = grp(endG, 0, 0, s * (lw2 / 2 + .005));
        put(leaf, box(.05, wH - .02, lw2), skinMat(lw2, wH), 0, 0, 0);
        [-.36, .36].forEach(dz => { put(leaf, cyl(.022, .022, wH - .15, 10), m.steel, .045, 0, dz); put(leaf, box(.06, .05, .12), m.steel, .05, wH / 2 - .12, dz); put(leaf, box(.06, .05, .12), m.steel, .05, -wH / 2 + .12, dz); });
        if(s < 0){
          const dm = M({map:decalTex(code, c.skin !== 'wpc' && isLight(c.color)), transparent:true, depthWrite:false, roughness:.6, polygonOffset:true, polygonOffsetFactor:-2});
          const d = put(leaf, new T.PlaneGeometry(.62, .62), dm, .03, wH * .14, 0); d.rotation.y = Math.PI / 2;
        }
      });
    }
    anim(endG, {type:'slide', t:2, d:.7, from:V3(2.8, 0, 0)});

    /* roof */
    SG = 3;
    const rg = grp(root, 0, 0, 0); cut(rg, 'top'); en(rg, {type:'crane'});
    let roofTop = lift + H + .03, slab = null;
    if(c.roof === 'flat' || c.roof === 'deck'){
      put(rg, box(L - .1, .06, W - .1), m.roof, 0, lift + H, 0);
    } else if(c.roof === 'slope'){
      const rise = .4, span = W + .5, th = Math.atan(rise / span);
      slab = grp(rg, 0, lift + H + .05 + rise / 2, 0); slab.rotation.x = th;
      put(slab, box(L + .5, .05, span / Math.cos(th)), m.roofSheet, 0, 0, 0);
      const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, rise); sh.lineTo(-W / 2, 0);
      const tg = new T.ShapeGeometry(sh);
      [1, -1].forEach(s => { const tri = put(rg, tg, m.gableEnd, s * (L / 2 - .02), lift + H + .02, 0); tri.rotation.y = Math.PI / 2; });
      roofTop = lift + H + .05 + rise;
    } else {
      const rise = .65, half = W / 2 + .28, th = Math.atan(rise / half), len = half / Math.cos(th);
      [1, -1].forEach(s => { const sl = grp(rg, 0, lift + H + .03 + rise / 2, s * half / 2); sl.rotation.x = s * th; put(sl, box(L + .5, .05, len), m.roofSheet, 0, 0, 0); if(s > 0) slab = sl; });
      const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(0, rise); sh.lineTo(-W / 2, 0);
      const tg = new T.ShapeGeometry(sh);
      [1, -1].forEach(s => { const tri = put(rg, tg, m.gableEnd, s * (L / 2 - .02), lift + H + .02, 0); tri.rotation.y = Math.PI / 2; });
      roofTop = lift + H + .03 + rise;
    }
    if(c.roof === 'deck'){
      const dg = grp(rg, 0, lift + H + .03, 0), rh = .95, xs = L / 2 - .12, zs = W / 2 - .12, n = Math.max(2, Math.round(L / 1.2));
      put(dg, box(L - .3, .04, W - .3), deckMat(L - .3, W - .3), 0, .03, 0);
      corners.forEach(cc => put(dg, box(.05, rh, .05), m.dark, cc[0] * xs, rh / 2, cc[1] * zs));
      for(let q = 1; q < n; q++){ const xq = -xs + 2 * xs * q / n; [1, -1].forEach(s => put(dg, box(.035, rh, .035), m.dark, xq, rh / 2, s * zs)); }
      [1, -1].forEach(s => { put(dg, box(2 * xs, .05, .05), m.dark, 0, rh, s * zs); put(dg, box(2 * xs, .03, .03), m.dark, 0, rh * .5, s * zs); put(dg, box(.05, .05, 2 * zs), m.dark, s * xs, rh, 0); put(dg, box(.03, .03, 2 * zs), m.dark, s * xs, rh * .5, 0); });
      roofTop = lift + H + .07;
    }
    anim(rg, {type:'slide', t:2.25, d:.6, from:V3(0, 3.2, 0)});
    corners.forEach(cc => U.sparks.push({t:2.82, p:V3(cc[0] * (L / 2 - .2), lift + H, cc[1] * (W / 2 - .2)), n:10}));
    U.top = roofTop;
    SG = 8;
    cut(put(root, box(L - .3, .03, W - .3), ceilMat(L - .3), 0, CY + .015, 0), 'top');
    SG = 5;

    /* windows and doors */
    const wy0 = lift + (H > 2.8 ? 1.72 : 1.58); U.wy0 = wy0;
    function makeWin(x, y, z, ry){
      const g = grp(root, x, y, z, ry), t = c.win, fx = t === 'fixed' ? 1.3 : 1, fy = t === 'fixed' ? 1.2 : 1;
      const fm = t === 'upvc' ? m.white : t === 'alu' ? m.steel : m.black;
      put(g, box(fx, fy, .24), fm, 0, 0, -.04);
      if(t === 'louver'){ put(g, box(fx - .1, fy - .1, .26), m.dark, 0, 0, -.04); for(let i = 0; i < 6; i++){ const sl = put(g, box(fx - .12, .025, .14), m.glass, 0, -fy / 2 + .14 + i * (fy - .24) / 5, .12); sl.rotation.x = .55; } }
      else { put(g, box(fx - .1, fy - .1, .26), m.glass, 0, 0, -.04); if(t !== 'fixed') put(g, box(.04, fy - .1, .27), fm, 0, 0, -.04); }
      put(g, box(fx + .16, .04, .3), m.trim, 0, fy / 2 + .12, .15);
      return g;
    }
    P.fwin.forEach((x, i) => { const w = makeWin(x, wy0, W / 2, 0); cut(w, 'front'); anim(w, {type:'pop', t:2.5 + i * .07, d:.45}); item('win-f' + i, w); });
    P.bwin.forEach((x, i) => { const w = makeWin(x, wy0, -W / 2, Math.PI); anim(w, {type:'pop', t:2.55 + i * .07, d:.45}); item('win-b' + i, w); });
    if(P.endWin){ const w = makeWin(-L / 2, wy0, 0, -Math.PI / 2); anim(w, {type:'pop', t:2.6, d:.45}); item('win-e', w); }
    const dh = 2.05;
    P.doors.forEach((x, i) => {
      const g = grp(root, x, FY + dh / 2, W / 2);
      put(g, box(.98, dh + .08, .24), c.door === 'upvc' ? m.white : m.dark, 0, 0, -.04);
      if(c.door === 'glass'){ put(g, box(.86, dh, .26), m.glass, 0, 0, -.04); put(g, box(.035, .6, .06), m.steel, .33, 0, .12); put(g, box(.035, .6, .06), m.steel, .33, 0, -.2); }
      else { put(g, box(.86, dh, .26), c.door === 'upvc' ? m.white : m.trim, 0, 0, -.04); put(g, box(.24, .62, .27), m.glass, 0, .45, -.04); put(g, box(.04, .18, .3), m.steel, .32, -.05, -.04); }
      put(g, box(1.12, .04, .34), m.trim, 0, dh / 2 + .13, .15);
      if(c.extLights) put(g, box(.2, .1, .1), m.lamp, 0, dh / 2 + .32, .06);
      cut(g, 'front'); anim(g, {type:'pop', t:2.45, d:.45}); item('door' + i, g);
      if(!c.canopy && !SHED) item('step' + i, put(root, box(1.0, .2, .35), m.conc, x, .1, W / 2 + .2));
    });

    /* partitions */
    SG = 8;
    P.parts.forEach((p, pi) => {
      const len = (zb - .9) - za, zc = (za + zb - .9) / 2, ph = CY - FY;
      if(p.kind === 'glass'){
        const g = grp(root, p.x, 0, 0);
        put(g, box(.06, .06, len), m.dark, 0, CY - .03, zc); put(g, box(.06, .06, len), m.dark, 0, FY + .03, zc);
        put(g, box(.025, ph - .1, len - .06), m.clear, 0, (CY + FY) / 2, zc);
        [za + .03, zb - .93].forEach(z => put(g, box(.06, ph, .06), m.dark, 0, (CY + FY) / 2, z));
        put(g, box(.06, .35, .9), m.dark, 0, CY - .18, zb - .45);
        item('part' + pi, en(g, {type:'grow'}));
      } else {
        const pm = linMat(len, ph);
        en(put(root, box(.08, ph, len), pm, p.x, (CY + FY) / 2, zc), {type:'grow'});
        put(root, box(.08, .35, .9), pm, p.x, CY - .18, zb - .45);
        const hinge = grp(root, p.x, FY, zb - .9); hinge.rotation.y = p.side === 'left' ? 1.1 : -1.1;
        put(hinge, box(.04, 1.9, .8), m.white, 0, .95, .4); put(hinge, box(.05, .03, .12), m.steel, .04, .95, .7);
      }
    });

    /* washroom */
    SG = 10;
    if(P.zones.wash){
      const Z = P.zones.wash;
      if(c.wash.shower){ const g = grp(root, Z.x0 + .42, FY, za + .42); put(g, box(.8, .05, .8), m.porcelain, 0, .025, 0); put(g, box(.02, 1.9, .8), m.clear, .4, .98, 0); put(g, box(.04, .04, .25), m.steel, -.3, 1.95, -.28); put(g, cyl(.08, .08, .02), m.steel, -.3, 1.92, -.18); item('shower', g); }
      if(c.wash.wc){ const g = grp(root, Z.x0 + .02, FY, zb - .45, Math.PI / 2); put(g, box(.38, .4, .5), m.porcelain, 0, .2, .42); put(g, box(.4, .04, .46), m.porcelain, 0, .42, .42); put(g, box(.4, .34, .16), m.porcelain, 0, .62, .1); item('wc', g); }
      if(c.wash.basin){ const g = grp(root, Z.x1 - .32, FY, za); put(g, cyl(.07, .09, .75), m.porcelain, 0, .37, .25); put(g, box(.5, .14, .4), m.porcelain, 0, .8, .24); put(g, box(.42, .55, .02), m.mirror, 0, 1.45, .015); put(g, cyl(.012, .012, .14), m.steel, 0, .93, .1); item('basin', g); }
    }

    /* furniture */
    const F = {
      chair(g, x, z, ry, exec){ const ch = grp(g, x, 0, z, ry); put(ch, box(.5, .07, .48), m.fab, 0, .47, 0); put(ch, box(.48, exec ? .75 : .5, .07), m.fab, 0, exec ? .9 : .78, .22); put(ch, cyl(.03, .03, .36), m.dark, 0, .27, 0); put(ch, cyl(.28, .28, .04, 10), m.dark, 0, .06, 0); [-.26, .26].forEach(ax => put(ch, box(.04, .04, .3), m.dark, ax, .62, 0)); return ch; },
      vchair(g, x, z, ry){ const ch = grp(g, x, 0, z, ry); put(ch, box(.45, .05, .45), m.fab2, 0, .46, 0); put(ch, box(.45, .42, .04), m.fab2, 0, .72, .2); [[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]].forEach(q => put(ch, box(.025, .45, .025), m.steel, q[0], .22, q[1])); return ch; },
      desk(){ const g = new T.Group(); put(g, box(1.2, .035, .6), m.oak, 0, .74, .3); [-.58, .58].forEach(x => put(g, box(.035, .72, .58), m.dark, x, .36, .3)); put(g, box(1.12, .32, .02), m.dark, 0, .52, .06); put(g, box(.52, .32, .025), m.black, 0, 1.02, .16); put(g, box(.48, .28, .005), m.screen, 0, 1.02, .175); put(g, box(.05, .16, .05), m.dark, 0, .84, .15); put(g, box(.42, .015, .13), m.dark, 0, .765, .42); F.chair(g, 0, .92, 0); return g; },
      mgr(nv){ const g = new T.Group(); put(g, box(1.6, .045, .74), m.wood, 0, .75, .92); put(g, box(1.56, .7, .03), m.wood, 0, .38, 1.27); [-.78, .78].forEach(x => put(g, box(.04, .72, .72), m.wood, x, .37, .92)); put(g, box(.32, .02, .22), m.dark, -.4, .78, .85); F.chair(g, 0, .38, Math.PI, true); for(let i = 0; i < nv; i++) F.vchair(g, (i - (nv - 1) / 2) * .6, 1.42, 0); return g; },
      visitor(){ const g = new T.Group(); F.vchair(g, 0, .3, Math.PI); return g; },
      reception(){ const g = new T.Group(); put(g, box(1.6, 1.0, .06), m.brand, 0, .5, .92); put(g, box(1.7, .04, .32), m.wood, 0, 1.04, .85); put(g, box(1.5, .035, .5), m.oak, 0, .74, .6); [-.78, .78].forEach(x => put(g, box(.04, 1.0, .6), m.wood, x, .5, .65)); put(g, box(.45, .28, .025), m.black, .3, 1.0, .52); put(g, box(.42, .25, .005), m.screen, .3, 1.0, .505); F.chair(g, 0, .28, Math.PI); return g; },
      meet(){ const g = new T.Group(); put(g, box(1.8, .045, .85), m.wood, 0, .74, .55); [-.8, .8].forEach(x => put(g, box(.06, .72, .06), m.dark, x, .36, .55)); put(g, box(.06, .72, .5), m.dark, 0, .36, .55); [-.5, .5].forEach(x => F.chair(g, x, 1.15, 0)); [-1.05, 1.05].forEach(x => F.chair(g, x, .55, x > 0 ? Math.PI / 2 : -Math.PI / 2)); return g; },
      sofa(){ const g = new T.Group(); put(g, box(1.9, .38, .82), m.fab2, 0, .24, .45); put(g, box(1.9, .42, .18), m.fab2, 0, .6, .11); [-.88, .88].forEach(x => put(g, box(.15, .55, .82), m.fab2, x, .3, .45)); [-.4, .4].forEach(x => put(g, box(.78, .1, .6), m.fabL, x, .47, .52)); return g; },
      cabinet(){ const g = new T.Group(); put(g, box(.92, 1.8, .5), m.grey, 0, .9, .26); put(g, box(.006, 1.7, .01), m.dark, 0, .9, .515); [-.05, .05].forEach(x => put(g, box(.025, .16, .03), m.steel, x, 1.0, .525)); return g; },
      shelf(){ const g = new T.Group(); [-.45, .45].forEach(x => put(g, box(.03, 1.8, .36), m.oak, x, .9, .18)); for(let i = 0; i < 6; i++) put(g, box(.88, .025, .36), m.oak, 0, .03 + i * .35, .18); put(g, box(.9, 1.8, .01), m.oak, 0, .9, .005); const bk = [m.brand, m.fab2, m.oak, m.dark, m.white, m.wood]; for(let s = 0; s < 5; s++){ let x = -.4; for(let b = 0; b < 5; b++){ const w = .06 + ((s * 7 + b * 3) % 5) * .02, hh = .2 + ((s + b) % 3) * .04; if(x + w > .42) break; put(g, box(w, hh, .24), bk[(s + b) % bk.length], x + w / 2, .045 + s * .35 + hh / 2, .17); x += w + .02; } } return g; },
      bed(){ const g = new T.Group(); put(g, box(2.0, .3, 1.52), m.wood, 0, .17, .78); put(g, box(1.94, .2, 1.44), m.bed, 0, .42, .78); put(g, box(1.25, .07, 1.48), m.blanket, .33, .55, .78); [.42, 1.14].forEach(z => put(g, box(.42, .13, .55), m.bed, -.72, .58, z)); put(g, box(.08, .95, 1.56), m.wood, -1.0, .48, .78); return g; },
      wardrobe(){ const g = new T.Group(); put(g, box(1.22, 2.0, .6), m.wood, 0, 1.0, .3); put(g, box(.006, 1.9, .01), m.dark, 0, 1.0, .605); [-.05, .05].forEach(x => put(g, box(.025, .3, .03), m.steel, x, 1.05, .615)); return g; },
      bunk(){ const g = new T.Group(), xs = .97; [[-xs,.05],[xs,.05],[-xs,.9],[xs,.9]].forEach(q => put(g, box(.05, 1.8, .05), m.steel, q[0], .9, q[1])); [.35, 1.35].forEach(y => { put(g, box(1.98, .06, .9), m.steel, 0, y, .475); put(g, box(1.9, .14, .82), m.bed, 0, y + .1, .475); put(g, box(.4, .1, .6), m.fab2, -.7, y + .21, .475); }); for(let i = 0; i < 4; i++) put(g, box(.04, .03, .4), m.steel, xs + .02, .55 + i * .3, .7); return g; },
      dining(){ const g = new T.Group(); put(g, box(1.2, .04, .75), m.oak, 0, .74, .65); [[-.55,.33],[.55,.33],[-.55,.97],[.55,.97]].forEach(q => put(g, box(.05, .72, .05), m.dark, q[0], .36, q[1])); [-.32, .32].forEach(x => F.vchair(g, x, 1.22, 0)); [-.82, .82].forEach(x => F.vchair(g, x, .65, x > 0 ? Math.PI / 2 : -Math.PI / 2)); return g; },
      kitchen(){ const g = new T.Group(); put(g, box(1.9, .84, .6), m.white, 0, .42, .3); put(g, box(1.92, .04, .62), m.granite, 0, .86, .31); put(g, box(.5, .03, .38), m.steel, -.45, .885, .33); put(g, cyl(.012, .012, .25), m.steel, -.45, 1.0, .12); put(g, box(.55, .02, .42), m.black, .42, .89, .32); [.28, .56].forEach(x => put(g, cyl(.08, .08, .01, 16), m.dark, x, .9, .32)); put(g, box(1.9, .62, .35), m.oak, 0, 1.78, .18); put(g, box(.6, .3, .42), m.steel, .42, 1.42, .21); [-.32, .32].forEach(x => put(g, box(.005, .78, .005), m.dark, x, .42, .605)); return g; },
      fridge(){ const g = new T.Group(); put(g, box(.68, 1.72, .66), m.silver, 0, .86, .33); put(g, box(.66, .006, .01), m.dark, 0, 1.15, .665); put(g, box(.03, .5, .04), m.steel, -.28, 1.45, .68); put(g, box(.03, .4, .04), m.steel, -.28, .75, .68); return g; },
      micro(){ const g = new T.Group(); put(g, box(.6, .7, .45), m.oak, 0, .35, .23); put(g, box(.5, .3, .38), m.black, 0, .86, .22); put(g, box(.3, .2, .01), m.screen, -.06, .86, .415); return g; },
      inverter(){ const g = new T.Group(); put(g, box(.4, .46, .3), m.dark, 0, .23, .16); put(g, box(.05, .05, .01), m.greenLed, .1, .38, .315); return g; }
    };
    SG = 9;
    P.placed.forEach(p => {
      if(!F[p.type]) return;
      const g = p.type === 'mgr' ? F.mgr(Math.min(2, c.furn.visitor)) : F[p.type]();
      if(p.row === 'back') g.position.set(p.x, FY, za); else { g.position.set(p.x, FY, zb); g.rotation.y = Math.PI; }
      root.add(g); stg(g); item(`${p.type}-${p.i}`, g);
    });

    /* ceiling and wall fittings */
    SG = 10;
    const avoid = x => { for(const p of P.parts){ if(Math.abs(x - p.x) < .38) return x + (x < p.x ? -.42 : .42); } return x; };
    const nl = c.elec.light, nf = c.elec.fan;
    for(let i = 0; i < nl; i++){
      const x = avoid(xa + .45 + (xb - xa - .9) * (nl === 1 ? .5 : i / (nl - 1)));
      const z = W > 2.9 ? (i % 2 ? .6 : -.6) * (W / 3.6) : (nf ? (i % 2 ? .52 : -.52) : 0);
      item('light-' + i, put(root, box(.6, .025, .6), m.led, x, CY - .012, z));
    }
    for(let i = 0; i < nf; i++){
      const g = grp(root, avoid(xa + (xb - xa) * (i + .5) / nf), CY, 0);
      put(g, cyl(.015, .015, .22, 8), m.white, 0, -.11, 0); put(g, cyl(.13, .13, .08, 20), m.white, 0, -.26, 0);
      const bl = grp(g, 0, -.27, 0);
      for(let b = 0; b < 3; b++){ const arm = grp(bl, 0, 0, 0, b * Math.PI * 2 / 3); put(arm, box(.6, .012, .11), m.white, .38, 0, 0); }
      U.spin.push(bl); item('fan-' + i, g);
    }
    const acX = [];
    if(P.zones.cabin) acX.push((P.zones.cabin.x0 + P.zones.cabin.x1) / 2);
    if(P.zones.bed) acX.push((P.zones.bed.x0 + P.zones.bed.x1) / 2);
    const restAC = Math.max(0, c.elec.ac - acX.length);
    for(let i = 0; i < restAC; i++) acX.push(mz.x0 + (mz.x1 - mz.x0) * (i + .5) / restAC);
    acX.slice(0, c.elec.ac).forEach((x, i) => {
      const g = grp(root, x, CY - .3, za); put(g, box(.85, .28, .22), m.white, 0, 0, .11); put(g, box(.78, .02, .01), m.dark, 0, -.1, .225); item('ac-' + i, g);
      const og = grp(root, -L / 2 - .17, lift + (i < 2 ? .35 : 1.0), i % 2 ? .5 : -.5, -Math.PI / 2);
      put(og, box(.8, .55, .3), m.white, 0, 0, 0); const fn = put(og, cyl(.19, .19, .02, 20), m.dark, -.12, 0, .16); fn.rotation.x = Math.PI / 2; put(og, box(.8, .03, .32), m.dark, 0, -.29, 0);
      item('acout-' + i, og);
    });
    const spots = [], right = P.parts.find(p => p.side === 'right' && p.kind === 'solid'), left = P.parts.find(p => p.side === 'left');
    if(right) spots.push([right.x - .05, -Math.PI / 2]);
    if(left) spots.push([left.x + .05, Math.PI / 2]); else spots.push([xa + .005, Math.PI / 2]);
    if(c.endFace !== 'glass' && !right && !P.zones.cabin) spots.push([xb - .005, -Math.PI / 2]);
    for(let i = 0; i < Math.min(c.elec.tv, spots.length); i++){
      const s = spots[i], g = grp(root, s[0], FY + 1.35, (za + zb - .9) / 2, s[1]);
      put(g, box(1.0, .6, .05), m.black, 0, 0, .03); put(g, box(.95, .55, .01), m.screen, 0, 0, .058); item('tv-' + i, g);
    }
    if(c.elec.purifier){ const g = grp(root, mz.x0 + .45, FY + 1.4, zb, Math.PI); put(g, box(.3, .45, .14), m.white, 0, 0, .07); put(g, box(.14, .05, .01), m.screen, 0, .12, .145); cut(g, 'front'); item('purifier', g); }
    if(c.elec.wifi){ const g = grp(root, mz.x0 + .35, CY - .14, za); put(g, box(.24, .05, .15), m.white, 0, 0, .08); [-.08, .08].forEach(x => put(g, cyl(.008, .008, .16, 6), m.dark, x, .1, .1)); item('wifi', g); }
    if(c.elec.sockets > 0 && P.doors.length){ const g = grp(root, P.doors[0] - .75, FY + 1.55, zb, Math.PI); put(g, box(.32, .42, .1), m.grey, 0, 0, .05); cut(g, 'front'); item('db', g); }
    const ns = Math.min(c.elec.sockets, 12);
    for(let i = 0; i < ns; i++){ const x = avoid(xa + .3 + (xb - xa - .6) * (ns === 1 ? .5 : i / (ns - 1))); item('sock-' + i, put(root, box(.086, .086, .012), m.white, x, FY + .32, za + .006)); }
    const kp = P.placed.find(p => p.type === 'kitchen');
    for(let i = 0; i < c.elec.exhaust; i++){
      const g = (i === 0 && P.zones.wash) ? grp(root, xa, CY - .35, 0, Math.PI / 2) : grp(root, kp ? kp.x + .6 : mz.x1 - .5, CY - .35, za);
      put(g, box(.3, .3, .04), m.grey, 0, 0, .02);
      const fz = grp(g, 0, 0, .045); for(let b = 0; b < 4; b++){ const bl = put(fz, box(.22, .02, .01), m.dark, 0, 0, 0); bl.rotation.z = b * Math.PI / 4; }
      U.spinZ.push(fz); item('exh-' + i, g);
    }
    if(c.elec.geyser){
      const g = P.zones.wash ? grp(root, P.zones.wash.x0 + .5, FY + 1.95, za + .14) : grp(root, kp ? kp.x + 1.3 : mz.x0 + .5, FY + 1.5, za + .14);
      const cy2 = put(g, cyl(.16, .16, .5, 18), m.white, 0, 0, 0); cy2.rotation.z = Math.PI / 2; item('geyser', g);
    }
    const cams = [[1,1],[-1,1],[1,-1],[-1,-1]];
    for(let i = 0; i < c.elec.cctv; i++){
      const q = cams[i], g = grp(root, q[0] * (L / 2 + .03), lift + H - .12, q[1] * (W / 2 + .03));
      g.rotation.y = Math.atan2(q[0], q[1]);
      put(g, box(.08, .08, .08), m.white, 0, 0, 0); const b = put(g, cyl(.05, .05, .24, 12), m.white, 0, -.05, .14); b.rotation.x = Math.PI / 2 + .35;
      if(q[1] > 0) cut(g, 'front'); item('cctv-' + i, g);
    }

    /* roof equipment */
    if(c.elec.solar){
      const n = Math.max(1, Math.floor((L - .6) / 1.08));
      let sgp;
      if(slab){ sgp = grp(slab, 0, 0, 0); for(let i = 0; i < n; i++) put(sgp, box(1.0, .04, 1.5), m.solar, -L / 2 + .3 + .54 + i * 1.08, .06, 0); }
      else {
        sgp = grp(rg, 0, roofTop, 0);
        for(let i = 0; i < n; i++){ const x = -L / 2 + .3 + .54 + i * 1.08; const pn = grp(sgp, x, .38, -W / 2 + .95); pn.rotation.x = .25; put(pn, box(1.0, .04, 1.5), m.solar, 0, 0, 0); put(sgp, box(.05, .36, .05), m.steel, x, .18, -W / 2 + .95); }
      }
      item('solar', tagS(sgp, 10, {type:'pop'}));
    }
    if(c.elec.tank){
      const stand = c.roof === 'slope' || c.roof === 'gable';
      const tg = grp(rg, -L / 2 + .75, stand ? lift + H + .05 : roofTop, -W / 2 + .7);
      if(stand){ [[-.35,-.35],[.35,-.35],[-.35,.35],[.35,.35]].forEach(q => put(tg, box(.05, .9, .05), m.steel, q[0], .45, q[1])); put(tg, box(.9, .05, .9), m.steel, 0, .9, 0); }
      const b0 = stand ? .92 : 0;
      put(tg, cyl(.45, .45, .85, 24), m.tank, 0, b0 + .43, 0); put(tg, cyl(.12, .12, .08, 12), m.tank, 0, b0 + .9, 0);
      item('tank', tagS(tg, 10, {type:'pop'}));
    }
    if(c.signOn && c.sign.trim()){
      const sw = Math.min(L * .6, 3.6), flat = c.roof === 'flat' || c.roof === 'deck';
      const dx = Math.max(-L / 2 + sw / 2 + .1, Math.min(L / 2 - sw / 2 - .1, P.doors.length ? P.doors[0] : 0));
      const sg = grp(rg, dx, lift + H + .36, flat ? W / 2 + .03 : W / 2 + .32);
      const st = signTex(c.sign.trim().toUpperCase(), '#' + trimC.getHexString());
      const sm = M({map:st, emissive:new T.Color(0xffffff), emissiveMap:st, emissiveIntensity:.05, roughness:.5});
      U.emis.push([sm, .05, 1.1]);
      sg.add(new T.Mesh(box(sw, .48, .07), [m.trim, m.trim, m.trim, m.trim, sm, m.trim]));
      if(flat){ put(sg, box(.05, .4, .05), m.trim, -sw / 2 + .2, -.34, -.05); put(sg, box(.05, .4, .05), m.trim, sw / 2 - .2, -.34, -.05); }
      item('sign', tagS(sg, 6, {type:'pop'}));
    }

    /* verandah, stairs, exterior lights */
    SG = 6;
    if(c.canopy){
      const cw = Math.min(L - .4, 3.4), cxp = P.doors.length ? P.doors[0] : 0;
      const cxx = Math.max(-L / 2 + cw / 2 + .2, Math.min(L / 2 - cw / 2 - .2, cxp));
      item('deck', put(root, box(cw, .12, 1.5), deckMat(cw, 1.5), cxx, lift + .11, W / 2 + .75));
      if(!SHED) item('vstep', put(root, box(1.2, .16, .32), m.conc, cxx, .08, W / 2 + 1.66));
      const cg = grp(root, 0, 0, 0); cut(cg, 'front');
      const rf = put(cg, box(cw + .2, .04, 1.75), m.roofSheet, cxx, lift + H - .08, W / 2 + .86); rf.rotation.x = .09;
      [-1, 1].forEach(s => put(cg, box(.08, H - .32, .08), m.trim, cxx + s * (cw / 2 - .05), lift + .17 + (H - .32) / 2, W / 2 + 1.42));
      item('canopy', cg);
    }
    if(c.stairs && c.roof === 'deck'){
      const Ht = lift + H + .05, R = Math.min(3.4, L - .6), n = 14, rise = Ht / n, run = R / n, xb0 = L / 2 - .3, zz = -W / 2 - .55;
      const sg = grp(root, 0, 0, 0);
      for(let i = 0; i < n; i++) put(sg, box(run + .03, .04, .9), m.trim, xb0 - (i + .5) * run, (i + 1) * rise, zz);
      const sl = Math.hypot(R, Ht), ang = Math.atan2(Ht, R);
      [-.47, .47].forEach(dz => { const s2 = put(sg, box(sl, .16, .05), m.trim, xb0 - R / 2, Ht / 2, zz + dz); s2.rotation.z = -ang; });
      const hr = put(sg, box(sl, .04, .04), m.steel, xb0 - R / 2, Ht / 2 + .9, zz - .47); hr.rotation.z = -ang;
      [0, .5, 1].forEach(t => put(sg, box(.035, .9, .035), m.steel, xb0 - R * t, Ht * t + .45, zz - .47));
      item('stairs', sg);
    }
    if(c.extLights){
      [-1, 1].forEach(s => { const lg = grp(root, s * (L / 2 - .35), lift + H - .35, W / 2 + .02); put(lg, box(.12, .18, .04), m.dark, 0, 0, 0); put(lg, box(.16, .08, .12), m.lamp, 0, .04, .07); cut(lg, 'front'); item('lamp' + s, lg); });
      if(P.doors.length) U.ext = V3(P.doors[0], lift + 2.5, W / 2 + 1.0);
    }
    const nPL = Math.min(3, Math.ceil(nl / 2));
    for(let i = 0; i < nPL; i++) U.lights.push(V3(xa + (xb - xa) * (i + .5) / nPL, CY - .35, 0));

    if(opts.animate && !SHED) root.children.forEach((o, ix) => { if(!o.userData.a) anim(o, {type:'pop', t:2.55 + Math.min(ix, 40) * .015, d:.4}); });
    root.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
    root.userData = U;
    return root;
  }

  function disposeObj(o){
    o.traverse(x => {
      if(!x.isMesh) return;
      x.geometry.dispose();
      (Array.isArray(x.material) ? x.material : [x.material]).forEach(mm => { if(mm.map) mm.map.dispose(); mm.dispose(); });
    });
  }
  function applyAnim(parts, t){
    for(let i = 0; i < parts.length; i++){
      const o = parts[i], a = o.userData.a, f = o.userData.f, p = clamp01((t - a.t) / a.d);
      o.visible = p > 0;
      if(a.type === 'grow') o.scale.set(f.s.x, Math.max(eOut(p), .001), f.s.z);
      else if(a.type === 'pop'){ const e = Math.max(eBack(p), .001); o.scale.set(f.s.x * e, f.s.y * e, f.s.z * e); }
      else { const e = eOut(p); o.position.set(f.p.x + a.from.x * (1 - e), f.p.y + a.from.y * (1 - e), f.p.z + a.from.z * (1 - e)); }
    }
  }
  function makeSparks(){
    const N = 300, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const mat = new T.PointsMaterial({size:.07, map:dotTex(), vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending, sizeAttenuation:true});
    const points = new T.Points(geo, mat); points.frustumCulled = false;
    let head = 0, active = 0;
    return {
      points,
      emit(p, n, dir){
        if(RM) return;
        for(let j = 0; j < n; j++){
          const i = head; head = (head + 1) % N;
          pos[i*3] = p.x; pos[i*3+1] = p.y; pos[i*3+2] = p.z;
          const a = Math.random() * 6.283, s = .6 + Math.random() * 1.8;
          vel[i*3] = Math.cos(a) * s; vel[i*3+1] = .8 + Math.random() * 2.4; vel[i*3+2] = Math.sin(a) * s;
          if(dir){ vel[i*3] = vel[i*3] * .45 + dir.x * (.6 + Math.random()); vel[i*3+1] = vel[i*3+1] * .4 + dir.y; vel[i*3+2] = vel[i*3+2] * .45 + dir.z * (.6 + Math.random()); }
          max[i] = life[i] = .4 + Math.random() * .6;
        }
        active = 1.2;
      },
      update(dt){
        if(active <= 0) return; active -= dt;
        for(let i = 0; i < N; i++){
          if(life[i] > 0){
            life[i] -= dt; vel[i*3+1] -= 9.8 * dt;
            pos[i*3] += vel[i*3] * dt; pos[i*3+1] += vel[i*3+1] * dt; pos[i*3+2] += vel[i*3+2] * dt;
            if(pos[i*3+1] < .02){ pos[i*3+1] = .02; vel[i*3+1] *= -.3; vel[i*3] *= .5; vel[i*3+2] *= .5; }
            const f = Math.max(life[i] / max[i], 0);
            col[i*3] = f; col[i*3+1] = f * (.35 + .55 * f); col[i*3+2] = f * f * .25;
          } else { col[i*3] = col[i*3+1] = col[i*3+2] = 0; }
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      }
    };
  }

  /* ---------- workshop shed (Design Studio page) ---------- */
  const HX = 17, HZ = 11, EH = 7.4, RH = 9.6, DOOR = 5, DOORH = 6.5, PARK = -12.5, RAILY = 6.7, BED = 1.38;
  const PRIMER = new T.Color('#8a4532');
  const STEP_DUR = [0, 3.4, 3.6, 4.8, 3.2, 3.0, 4.2, 3.0, 2.8, 2.8, 2.8, 9.5];
  const STEP_VIEW = [null, 'ext', 'ext', 'ext', 'ext', 'ext', 'ext', 'int', 'int', 'int', 'int', 'ext'];
  const STEP_EN = [null, 'pop', 'pop', 'crane', 'slide', 'pop', 'pop', 'wipe', 'wipe', 'drop', 'pop', 'pop'];
  const SVDIR = {ext:new T.Vector3(1, .52, 1.18).normalize(), int:new T.Vector3(.3, 1.25, 1).normalize(), plan:new T.Vector3(0, 1, .06).normalize()};
  const SZOOM = {ext:.92, int:.84, plan:.8};
  const smooth = (a, b, x) => clamp01((x - a) / (b - a));
  const eIO = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const mix = (a, b, p) => a + (b - a) * p;

  function liveTex(w, h, draw, fontList){
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const run = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; };
    run();
    if(fontList && document.fonts && document.fonts.load) Promise.all(fontList.map(f => document.fonts.load(f))).then(run).catch(() => {});
    return t;
  }
  function repTex(canvas, rx, ry){ const t = new T.CanvasTexture(canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }

  function makeMist(){
    const N = 260, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
    for(let i = 0; i < N; i++) pos[i * 3 + 1] = -50;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const mat = new T.PointsMaterial({size:.2, map:dotTex(), vertexColors:true, transparent:true, opacity:.55, depthWrite:false, sizeAttenuation:true});
    const points = new T.Points(geo, mat); points.frustumCulled = false;
    let head = 0, active = 0;
    return {
      points,
      emit(p, n, c, dir){
        if(RM) return;
        for(let j = 0; j < n; j++){
          const i = head; head = (head + 1) % N;
          pos[i*3] = p.x + (Math.random() - .5) * .25; pos[i*3+1] = p.y + (Math.random() - .5) * .25; pos[i*3+2] = p.z + (Math.random() - .5) * .25;
          vel[i*3] = (Math.random() - .5) * .5 + dir.x; vel[i*3+1] = (Math.random() - .3) * .4 + dir.y; vel[i*3+2] = (Math.random() - .5) * .5 + dir.z;
          col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b; life[i] = .35 + Math.random() * .45;
        }
        active = 1;
      },
      update(dt){
        if(active <= 0) return; active -= dt * .5;
        for(let i = 0; i < N; i++){
          if(life[i] > 0){
            life[i] -= dt; pos[i*3] += vel[i*3] * dt; pos[i*3+1] += vel[i*3+1] * dt; pos[i*3+2] += vel[i*3+2] * dt;
            vel[i*3] *= .95; vel[i*3+1] *= .95; vel[i*3+2] *= .95;
            if(life[i] <= 0) pos[i*3+1] = -50;
          }
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      }
    };
  }

  function buildShed(){
    const root = new T.Group(), over = new T.Group(), crane = new T.Group(), cull = [], dyn = new T.Group();
    root.add(over, crane, dyn);
    const mm = {
      col:M({color:0x33404a, roughness:.6, metalness:.45}),
      truss:M({color:0x3d4954, roughness:.6, metalness:.4}),
      yellow:M({color:0xf0b400, roughness:.45, metalness:.25}),
      dark:M({color:0x1c2124, roughness:.6, metalness:.35}),
      rack:M({color:0x2a4f7a, roughness:.55, metalness:.3}),
      oxide:M({color:0x8a4532, roughness:.6, metalness:.3}),
      galv:M({color:0xaab2b6, roughness:.35, metalness:.75}),
      red:M({color:0xc4271d, roughness:.45, metalness:.2}),
      black:M({color:0x141618, roughness:.6}),
      rubber:M({color:0x151617, roughness:.92}),
      white:M({color:0xeceeed, roughness:.45}),
      cab:M({color:0xf2f3f1, roughness:.35, metalness:.2}),
      skin:M({color:0x9a6a48, roughness:.8}),
      navy:M({color:0x26344a, roughness:.85}),
      vest:M({color:0xff6a1a, roughness:.8}),
      vest2:M({color:0xc8de1f, roughness:.8}),
      hatW:M({color:0xf2f2ee, roughness:.4}),
      hatY:M({color:0xf0b400, roughness:.4}),
      glass:M({color:0x1a2a33, roughness:.08, metalness:.5}),
      lamp:M({color:0xfff3df, emissive:new T.Color(0xfff0d6), emissiveIntensity:1.1, roughness:.4}),
      cone:M({color:0x30373c, roughness:.5, metalness:.5, side:T.DoubleSide}),
      line:M({color:0xe2b100, roughness:.7, polygonOffset:true, polygonOffsetFactor:-1}),
      lineW:M({color:0xd8d9d6, roughness:.7, polygonOffset:true, polygonOffsetFactor:-1}),
      wood:M({color:0x9b7650, roughness:.85})
    };
    const B = (w, h, d) => new T.BoxGeometry(w, h, d);
    const add = (par, geo, mat, x, y, z, cast) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); if(cast) o.castShadow = true; o.receiveShadow = true; par.add(o); return o; };
    const grp = (par, x, y, z, ry) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if(ry) g.rotation.y = ry; par.add(g); return g; };
    const near = (o, x, z) => { cull.push({o, x, z}); return o; };

    /* textures */
    const floorC = cnv(512, 512, (g, w, h) => {
      g.fillStyle = '#6b6e70'; g.fillRect(0, 0, w, h);
      for(let i = 0; i < 9000; i++){ g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
      for(let i = 0; i < 12; i++){ const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 70, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(28,24,20,.12)'); gr.addColorStop(1, 'rgba(28,24,20,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.fillStyle = 'rgba(18,20,22,.6)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    });
    const blockC = cnv(256, 128, (g, w, h) => {
      g.fillStyle = '#8b8a84'; g.fillRect(0, 0, w, h);
      for(let i = 0; i < 1600; i++){ g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      g.fillStyle = '#6c6b66';
      for(let r = 0; r < 2; r++){ g.fillRect(0, r * 64, w, 3); for(let x = r % 2 ? 64 : 0; x < w; x += 128) g.fillRect(x, r * 64, 3, 64); }
    });
    const roofC = cnv(256, 64, (g, w, h) => { g.fillStyle = '#8f989d'; g.fillRect(0, 0, w, h); for(let x = 0; x < w; x += 16){ g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, 0, 2, h); } g.fillStyle = '#e6eef1'; g.fillRect(100, 0, 52, h); });
    const roofE = cnv(256, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9dbe3'; g.fillRect(100, 0, 52, h); });
    const shutC = cnv(16, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b9c0c4'); gr.addColorStop(.45, '#d7dcdf'); gr.addColorStop(.55, '#8e969b'); gr.addColorStop(1, '#a9b0b4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const hazC = cnv(64, 64, (g, w, h) => { g.fillStyle = '#f0b400'; g.fillRect(0, 0, w, h); g.fillStyle = '#141618'; for(let x = -64; x < 128; x += 32){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 80, h); g.lineTo(x + 64, h); g.closePath(); g.fill(); } });
    const yardC = cnv(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fa3bf'); gr.addColorStop(.56, '#e2e7e3'); gr.addColorStop(.6, '#b6b1a3'); gr.addColorStop(1, '#8a867b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(64,76,64,.6)'; for(let i = 0; i < 26; i++){ const x = rnd() * w, r = 10 + rnd() * 22; g.beginPath(); g.arc(x, h * .6, r, Math.PI, 0); g.fill(); }
      g.fillStyle = 'rgba(80,82,84,.55)'; g.fillRect(w * .62, h * .44, 70, h * .16); g.fillRect(w * .16, h * .5, 44, h * .1);
    });
    if(!TC.corr) TC.corr = TEXDEF.corr();
    const hazT = (rx, ry) => repTex(hazC, rx, ry);

    /* ground, floor and markings */
    const outer = add(root, new T.PlaneGeometry(180, 180), M({color:0x222527, roughness:1}), 0, -.03, 0); outer.rotation.x = -Math.PI / 2;
    const apron = add(root, new T.PlaneGeometry(22, 2 * HZ + 4), M({color:0x7a7973, roughness:.95}), HX + 11, -.012, 0); apron.rotation.x = -Math.PI / 2;
    const floor = add(root, new T.PlaneGeometry(2 * HX, 2 * HZ), M({color:0xffffff, map:repTex(floorC, 2 * HX / 6, 2 * HZ / 6), roughness:.86, metalness:.04}), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
    const strip = (par, x0, x1, z0, z1, mat) => { const o = add(par, new T.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0)), mat, (x0 + x1) / 2, .006, (z0 + z1) / 2); o.rotation.x = -Math.PI / 2; return o; };
    strip(root, -HX + .6, HX - .6, 8.15, 8.27, mm.line); strip(root, -HX + .6, HX - .6, 9.55, 9.67, mm.line);
    for(let x = -HX + 1; x < HX - 1.5; x += 2.2) strip(root, x, x + 1.2, -6.06, -5.96, mm.lineW);
    const bayT = liveTex(512, 128, (g, w, h) => { g.fillStyle = 'rgba(226,177,0,.92)'; g.font = '900 96px Archivo, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAY 02', w / 2, h / 2 + 4); }, ['900 96px Archivo']);
    const bayText = add(root, new T.PlaneGeometry(2.4, .6), M({map:bayT, transparent:true, depthWrite:false, roughness:.8, polygonOffset:true, polygonOffsetFactor:-2}), 0, .008, 0); bayText.rotation.x = -Math.PI / 2;

    /* walls (one-sided, facing in: the wall nearest the camera disappears) */
    const clad = w => M({color:0x66737b, map:repTex(TC.corr, w / .22, 1), roughness:.62, metalness:.3});
    [-1, 1].forEach(s => {
      const wg = grp(root, 0, 0, s * HZ, s > 0 ? Math.PI : 0);
      add(wg, new T.PlaneGeometry(2 * HX, EH - 1.4), clad(2 * HX), 0, 1.4 + (EH - 1.4) / 2, 0);
      add(wg, new T.PlaneGeometry(2 * HX, 1.4), M({color:0xffffff, map:repTex(blockC, 2 * HX / .8, 1.4 / .4), roughness:.95}), 0, .7, .012);
    });
    const endShape = door => {
      const sh = new T.Shape(); sh.moveTo(-HZ, 0);
      if(door){ sh.lineTo(-DOOR, 0); sh.lineTo(-DOOR, DOORH); sh.lineTo(DOOR, DOORH); sh.lineTo(DOOR, 0); }
      sh.lineTo(HZ, 0); sh.lineTo(HZ, EH); sh.lineTo(0, RH); sh.lineTo(-HZ, EH); sh.lineTo(-HZ, 0);
      return new T.ShapeGeometry(sh);
    };
    const endMat = () => M({color:0x66737b, map:repTex(TC.corr, 1 / .22, 1 / EH), roughness:.62, metalness:.3});
    add(root, endShape(false), endMat(), -HX, 0, 0).rotation.y = Math.PI / 2;
    add(root, endShape(true), endMat(), HX, 0, 0).rotation.y = -Math.PI / 2;
    const banT = liveTex(1024, 192, (g, w, h) => {
      g.fillStyle = '#153463'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, h - 14, w, 14);
      g.fillRect(44, 40, 76, 76); g.fillStyle = '#153463'; g.fillRect(58, 68, 48, 20);
      g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = '900 92px Archivo, Impact, sans-serif'; g.fillText('METALLIX', 148, 80);
      g.fillStyle = '#a9c7ee'; g.font = '500 30px "IBM Plex Mono", ui-monospace, monospace'; g.fillText('FABRICATION SHOP · PUNE · BAY 02', 152, 146);
    }, ['900 92px Archivo', '500 30px "IBM Plex Mono"']);
    add(root, new T.PlaneGeometry(10.5, 1.97), M({map:banT, roughness:.6, emissive:new T.Color(0xffffff), emissiveMap:banT, emissiveIntensity:.18}), -HX + .06, 5.2, 0).rotation.y = Math.PI / 2;

    /* rolling shutter and the yard outside */
    const shut = add(root, new T.PlaneGeometry(2 * DOOR, DOORH), M({color:0xffffff, map:repTex(shutC, 1, DOORH / .14), roughness:.45, metalness:.55}), HX - .06, DOORH / 2, 0); shut.rotation.y = -Math.PI / 2;
    near(add(root, B(.7, .7, 2 * DOOR + .4), mm.dark, HX - .45, DOORH + .35, 0), HX, 0);
    [-1, 1].forEach(s => near(add(root, B(.3, DOORH, .3), M({map:hazT(1, DOORH / .6), roughness:.5}), HX - .2, DOORH / 2, s * (DOOR + .15)), HX, s * DOOR));
    const yard = add(root, new T.PlaneGeometry(64, 20), new T.MeshBasicMaterial({map:repTex(yardC, 1, 1), fog:false}), HX + 26, 5.2, 0); yard.rotation.y = -Math.PI / 2;

    /* portal frames */
    const CX = [-16.6, -11.07, -5.53, 0, 5.53, 11.07, 16.6];
    const webG = B(.07, EH, .46), flG = B(.32, EH, .045), bpG = B(.55, .05, .7), brG = B(.3, .35, .7);
    CX.forEach((x, ci) => [-1, 1].forEach(s => {
      const z = s * (HZ - .3), g = near(grp(root, x, 0, z), x, z);
      add(g, webG, mm.col, 0, EH / 2, 0); add(g, flG, mm.col, 0, EH / 2, .2); add(g, flG, mm.col, 0, EH / 2, -.2); add(g, bpG, mm.col, 0, .025, 0);
      add(g, brG, mm.col, 0, RAILY - .2, -s * .45);
      if(s > 0 && (ci === 2 || ci === 4)){ add(g, new T.CylinderGeometry(.1, .1, .55, 12), mm.red, 0, .62, -.32); add(g, B(.06, .12, .06), mm.black, 0, .95, -.32); }
    }));
    const safeT = liveTex(256, 320, (g, w, h) => {
      g.fillStyle = '#f0b400'; g.fillRect(0, 0, w, h); g.fillStyle = '#141618'; g.fillRect(10, 10, w - 20, 70);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f0b400'; g.font = '800 40px Archivo, Impact, sans-serif'; g.fillText('SAFETY', w / 2, 46);
      g.fillStyle = '#141618'; g.font = '700 25px Archivo, Impact, sans-serif'; ['HELMET', 'GLOVES', 'SAFETY SHOES', 'WELDING SHIELD'].forEach((t, i) => g.fillText(t, w / 2, 122 + i * 50));
    }, ['800 40px Archivo', '700 25px Archivo']);
    const sign = near(add(root, new T.PlaneGeometry(.72, .9), M({map:safeT, roughness:.6}), 0, 1.9, HZ - .56), 0, HZ); sign.rotation.y = Math.PI;
    const sl = Math.hypot(HZ - .3, RH - EH), th = Math.atan2(RH - EH, HZ - .3), rafG = B(.22, .5, sl);
    CX.forEach(x => [-1, 1].forEach(s => { add(over, rafG, mm.truss, x, (EH + RH) / 2 + .1, s * (HZ - .3) / 2).rotation.x = s * th; }));
    const purG = B(2 * HX, .14, .09);
    [-1, 1].forEach(s => { for(let i = 0; i < 6; i++){ const f = (i + .5) / 6; add(over, purG, mm.truss, 0, EH + (RH - EH) * f + .36, s * (HZ - .3) * (1 - f)); } });
    const roofMat = M({color:0xffffff, map:repTex(roofC, 2 * HX / 4, 1), emissive:new T.Color(0xffffff), emissiveMap:repTex(roofE, 2 * HX / 4, 1), emissiveIntensity:.85, roughness:.7, metalness:.2});
    const rsl = Math.hypot(HZ, RH - EH), rth = Math.atan2(RH - EH, HZ);
    [-1, 1].forEach(s => { add(over, new T.PlaneGeometry(2 * HX, rsl), roofMat, 0, (EH + RH) / 2 + .45, s * HZ / 2).rotation.x = Math.PI / 2 + s * rth; });
    [-1, 1].forEach(s => add(over, B(2 * HX - .4, .22, .2), mm.dark, 0, RAILY + .11, s * (HZ - .75)));
    const shadeG = new T.CylinderGeometry(.2, .46, .42, 18, 1, true), discG = new T.CircleGeometry(.43, 18), rodG = B(.03, .8, .03);
    [-12, -6, 0, 6, 12].forEach(x => [-4.6, 4.6].forEach(z => { const g = grp(over, x, 8.1, z); add(g, shadeG, mm.cone, 0, 0, 0); add(g, discG, mm.lamp, 0, -.19, 0).rotation.x = Math.PI / 2; add(g, rodG, mm.dark, 0, .6, 0); }));

    /* stock rack, sheets, bench and cabinet */
    const rack = near(grp(root, -11, 0, -HZ + .75), -11, -HZ);
    [-4, 0, 4].forEach(x => { add(rack, B(.14, 3.1, .14), mm.rack, x, 1.55, -.25); [.8, 1.6, 2.4].forEach(y => add(rack, B(.1, .08, 1.15), mm.rack, x, y, .3)); add(rack, B(.5, .06, 1.3), mm.rack, x, .03, .2); });
    [[.86, .5, mm.oxide], [.86, .78, mm.oxide], [1.66, .35, mm.galv], [1.66, .6, mm.galv], [2.46, .45, mm.oxide]].forEach((r, i) => { const o = add(rack, i === 2 || i === 3 ? new T.CylinderGeometry(.06, .06, 9.2, 10) : B(9.2, .16, .12), r[2], 0, r[0] + .09, r[1]); if(i === 2 || i === 3) o.rotation.z = Math.PI / 2; });
    [[-12.6, 5.2], [-12.6, 6.9]].forEach((q, i) => {
      const g = near(grp(root, q[0], 0, q[1]), q[0], q[1]);
      add(g, B(3.4, .14, 1.2), mm.wood, 0, .07, 0);
      add(g, B(3.2, .34 + i * .2, 1.06), M({color:0xb3b9bc, map:repTex(TC.corr, 1.06 / .2, 1), roughness:.4, metalness:.65}), 0, .31 + i * .1, 0);
    });
    const bench = near(grp(root, -15.4, 0, 7.4, Math.PI / 2), -16, 7.4);
    add(bench, B(2.2, .07, .85), mm.dark, 0, .9, 0); [[-1, -.36], [1, -.36], [-1, .36], [1, .36]].forEach(q => add(bench, B(.06, .88, .06), mm.rack, q[0], .44, q[1]));
    add(bench, B(.22, .18, .3), mm.rack, .7, 1.03, -.2); add(bench, B(.7, .05, .6), mm.rack, 0, .3, 0);
    near(add(root, B(.62, 1.25, 1.5), mm.red, -16.2, .63, 3.1), -16.4, 3.1);

    /* overhead crane */
    const bridge = grp(crane, PARK, 0, 0);
    add(bridge, B(.5, .5, 2 * HZ - 1.3), mm.yellow, 0, RAILY + .45, 0, true);
    [-1, 1].forEach(s => add(bridge, B(1.8, .42, .46), M({map:hazT(2, .5), roughness:.5}), 0, RAILY + .42, s * (HZ - .75)));
    const trolley = grp(bridge, 0, RAILY + .92, 0);
    add(trolley, B(1.1, .45, 1.0), mm.yellow, 0, 0, 0, true); add(trolley, new T.CylinderGeometry(.22, .22, .9, 16), mm.dark, 0, -.1, 0).rotation.z = Math.PI / 2;
    const cable = add(crane, new T.CylinderGeometry(.02, .02, 1, 6), mm.galv, 0, 0, 0);
    const hook = grp(crane, 0, 5, 0);
    add(hook, B(.32, .36, .22), mm.yellow, 0, 0, 0, true); add(hook, new T.TorusGeometry(.09, .026, 8, 14, Math.PI * 1.45), mm.dark, 0, -.27, 0);
    const slingPos = new Float32Array(24), slingGeo = new T.BufferGeometry(); slingGeo.setAttribute('position', new T.BufferAttribute(slingPos, 3));
    const slings = new T.LineSegments(slingGeo, new T.LineBasicMaterial({color:0xb7bec2})); slings.frustumCulled = false; crane.add(slings);

    /* workers */
    function worker(vest, hat, welder){
      const g = grp(dyn, 0, 0, 0), body = grp(g, 0, 0, 0);
      const legG = B(.17, .86, .2), armG = B(.12, .6, .13);
      const hipL = grp(body, -.11, .9, 0), hipR = grp(body, .11, .9, 0);
      [hipL, hipR].forEach(hp => { add(hp, legG, mm.navy, 0, -.43, 0, true); add(hp, B(.19, .1, .3), mm.black, 0, -.86, .05, true); });
      add(body, B(.46, .62, .27), vest, 0, 1.22, 0, true);
      add(body, B(.48, .06, .29), mm.white, 0, 1.12, 0);
      add(body, B(.12, .1, .12), mm.skin, 0, 1.57, 0);
      add(body, new T.SphereGeometry(.13, 14, 10), mm.skin, 0, 1.7, 0, true);
      add(body, new T.SphereGeometry(.152, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.74, 0, true);
      add(body, new T.CylinderGeometry(.19, .19, .02, 16), hat, 0, 1.745, .03);
      const shL = grp(body, -.3, 1.48, 0), shR = grp(body, .3, 1.48, 0);
      [shL, shR].forEach(sh => { add(sh, armG, mm.navy, 0, -.3, 0, true); add(sh, B(.11, .1, .12), mm.black, 0, -.62, 0); });
      let mask = null;
      if(welder){ mask = add(body, B(.27, .3, .05), mm.dark, 0, 1.68, .15); const t = add(shR, new T.CylinderGeometry(.024, .024, .34, 8), mm.galv, 0, -.68, .12); t.rotation.x = Math.PI / 2; }
      else { add(shR, B(.08, .2, .16), mm.dark, 0, -.7, .07); }
      g.userData = {body, hipL, hipR, shL, shR, mask, x:0, z:0, tx:0, tz:0, yaw:0, walk:0, act:'idle', look:new T.Vector3()};
      return g;
    }
    const crew = [worker(mm.vest, mm.hatW, true), worker(mm.vest2, mm.hatY, false)];

    /* welding cart, jigs and the bay box (rebuilt for each size) */
    const cart = grp(dyn, 0, 0, 0);
    add(cart, B(.55, .7, .85), mm.rack, 0, .45, 0, true); add(cart, B(.4, .18, .02), mm.dark, 0, .62, .43);
    [[-.2, .3], [.2, .3], [-.2, -.3], [.2, -.3]].forEach(q => add(cart, new T.CylinderGeometry(.08, .08, .06, 12), mm.rubber, q[0], .08, q[1]).rotation.z = Math.PI / 2);
    add(cart, new T.CylinderGeometry(.11, .11, 1.3, 14), mm.red, .55, .65, -.2, true); add(cart, new T.CylinderGeometry(.11, .11, 1.3, 14), mm.black, .55, .65, .15, true);
    add(cart, new T.CylinderGeometry(.04, .04, .14, 8), mm.galv, .55, 1.37, -.2); add(cart, new T.CylinderGeometry(.04, .04, .14, 8), mm.galv, .55, 1.37, .15);
    const jigs = grp(dyn, 0, 0, 0), bayBox = grp(dyn, 0, 0, 0);

    /* truck and trailer */
    const truck = grp(root, 40, 0, 0); truck.visible = false;
    let truckLen = 0;
    function buildTruck(bl){
      while(truck.children.length){ const o = truck.children.pop(); o.traverse(x => { if(x.isMesh) x.geometry.dispose(); }); }
      truckLen = bl;
      add(truck, B(bl, .2, 2.5), mm.dark, 0, BED - .1, 0, true);
      [-1, 1].forEach(s => { add(truck, B(bl, .3, .2), mm.black, 0, 1.0, s * .5); add(truck, B(bl, .1, .08), mm.yellow, 0, BED - .2, s * 1.26); });
      const wG = new T.CylinderGeometry(.5, .5, .36, 18);
      for(let a = 0; a < 3; a++) [-1, 1].forEach(s => { add(truck, wG, mm.rubber, -bl / 2 + 1.1 + a * 1.3, .5, s * .95, true).rotation.x = Math.PI / 2; });
      const cx = bl / 2 + 1.9;
      add(truck, B(4.2, .4, 1.1), mm.black, bl / 2 + 1.1, .95, 0);
      add(truck, B(2.4, 2.5, 2.5), mm.cab, cx + .3, 2.25, 0, true);
      add(truck, B(2.42, .24, 2.52), M({color:0x153463, roughness:.5}), cx + .3, 1.55, 0);
      add(truck, B(.06, .95, 2.15), mm.glass, cx + 1.51, 2.85, 0);
      [-1, 1].forEach(s => add(truck, B(1.0, .7, .05), mm.glass, cx + .7, 2.8, s * 1.26));
      add(truck, B(.2, .4, 2.5), mm.dark, cx + 1.55, 1.1, 0);
      [cx + 1.0, bl / 2 + .3].forEach(x => [-1, 1].forEach(s => { add(truck, wG, mm.rubber, x, .5, s * 1.0, true).rotation.x = Math.PI / 2; }));
    }

    const S0 = {L:0, W:0};
    function fit(U){
      const L = U.Lc, W = U.Wc, lift = U.lift;
      S0.L = L; S0.W = W; S0.lift = lift; S0.top = U.top; S0.H = U.Hc; S0.FY = U.FY; S0.wy0 = U.wy0 || lift + 1.6;
      [jigs, bayBox].forEach(gp => { while(gp.children.length){ const o = gp.children.pop(); o.traverse(x => { if(x.isMesh) x.geometry.dispose(); }); } });
      const px = L > 9 ? [-L / 2 + .3, 0, L / 2 - .3] : [-L / 2 + .3, L / 2 - .3];
      px.forEach(x => [-1, 1].forEach(s => {
        const g = grp(jigs, x, 0, s * (W / 2 - .3));
        add(g, B(.44, .12, .56), mm.yellow, 0, lift - .06, 0, true);
        [-.16, .16].forEach(dx => add(g, B(.1, lift - .12, .1), mm.yellow, dx, (lift - .12) / 2, 0, true));
        add(g, B(.56, .04, .66), mm.dark, 0, .02, 0);
      }));
      const hx = L / 2 + 1.5, hz = W / 2 + 1.5, t = .1;
      strip(bayBox, -hx, hx, hz - t, hz, mm.line); strip(bayBox, -hx, hx, -hz, -hz + t, mm.line);
      strip(bayBox, -hx, -hx + t, -hz, hz, mm.line); strip(bayBox, hx - t, hx, -hz, hz, mm.line);
      bayText.position.set(-hx + 1.6, .008, hz + .55);
      cart.position.set(-L / 2 - 1.7, 0, -W / 2 - .6); cart.rotation.y = 2.3;
      const bl = Math.max(7, L + .8); if(Math.abs(bl - truckLen) > .01) buildTruck(bl);
    }

    root.traverse(o => { if(o.isMesh && !o.castShadow) o.receiveShadow = true; });
    return {root, over, crane, bridge, trolley, cable, hook, slings, slingPos, shut, crew, cull, truck, fit, S0, lampMat:mm.lamp, roofMat, get truckLen(){ return truckLen; }};
  }

  /* the step engine: decides what exists, what is moving and where the crane and crew are */
  function prepStaged(st){
    const U = st.model.userData, by = {};
    U.staged.forEach((o, k) => { o.userData.b = {p:o.position.clone(), s:o.scale.clone()}; o.userData.k = k; (by[o.userData.stg] = by[o.userData.stg] || []).push(o); });
    Object.keys(by).forEach(key => {
      const arr = by[key], sN = +key, n = arr.length;
      arr.sort((a, b) => ((a.userData.a ? a.userData.a.t : 9) + a.userData.k * 1e-4) - ((b.userData.a ? b.userData.a.t : 9) + b.userData.k * 1e-4));
      arr.forEach((o, r) => {
        const u = o.userData, e = u.en || (u.a && (u.a.type === 'slide' || u.a.type === 'grow') ? {type:u.a.type, from:u.a.from} : {type:STEP_EN[sN] || 'pop'});
        if(e.type === 'wipe' && !e.axis){ const pr = o.geometry && o.geometry.parameters; e.axis = pr && pr.depth > pr.width ? 'z' : 'x'; }
        u.e = e;
        if(sN === 6){ u.d0 = .62 + (n > 1 ? r / (n - 1) * .22 : 0); u.d1 = u.d0 + .14; }
        else if(sN === 2){ u.d0 = n > 1 ? r / (n - 1) * .62 : 0; u.d1 = u.d0 + .3; }
        else { u.d0 = n > 1 ? r / (n - 1) * .55 : 0; u.d1 = u.d0 + .4; }
      });
    });
  }
  function startStep(st, i){
    const sh = st.sh;
    sh.play = {i, t:0}; sh.emitT = 0;
    sh.speed = (!sh.full && sh.target - i >= 2) ? 1.7 : 1;
    if(STEP_VIEW[i] && st.view !== STEP_VIEW[i] && st.onView) st.onView(STEP_VIEW[i]);
    if(i === 11 && Date.now() - (st.dragAt || 0) > 4000){ const want = 3.06, k = Math.round((st.rot - want) / (Math.PI * 2)); st.rotT = want + k * Math.PI * 2; }
    if(st.onStep) st.onStep(sh);
  }
  function shedTick(st, dt){
    const sh = st.sh, D = st.shed, U = st.model.userData;
    /* progress */
    if(RM && (sh.play || sh.cur !== sh.target)){ sh.cur = sh.target; sh.play = null; if(st.onStep) st.onStep(sh); }
    if(sh.cur > sh.target){ sh.cur = sh.target; sh.play = null; if(st.onStep) st.onStep(sh); }
    if(sh.play && sh.play.i > sh.target){ sh.play = null; if(st.onStep) st.onStep(sh); }
    if(!sh.play && sh.cur < sh.target && st.visible) startStep(st, sh.cur + 1);
    if(sh.play){
      sh.play.t += dt * sh.speed * (sh.tm || 1);
      if(sh.hold !== undefined) sh.play.t = sh.hold * STEP_DUR[sh.play.i];
      if(sh.play.t >= STEP_DUR[sh.play.i]){
        sh.cur = sh.play.i; sh.play = null;
        if(sh.cur >= sh.target) sh.full = false;
        if(st.onStep) st.onStep(sh);
        if(sh.cur < sh.target) startStep(st, sh.cur + 1);
      }
    }
    if(sh.dirty){ sh.dirty = false; if(st.onStep) st.onStep(sh); }
    const pi = sh.play ? sh.play.i : -1, f = sh.play ? Math.min(1, sh.play.t / STEP_DUR[pi]) : 0;
    if(st.onProg) st.onProg(pi, f);
    const shipNow = sh.cur >= 11 || pi === 11; if(shipNow !== sh.ship){ sh.ship = shipNow; fitCam(st, false); }

    /* scene script */
    const S0 = D.S0, L = S0.L, W = S0.W, lift = S0.lift, top = S0.top, H = S0.H, fz = W / 2, ex = L / 2;
    let bx = PARK, tz = 0, hy = 5.6, roofX = 0, roofY = 0, slingT = null, shutO = 0, truckX = 40, truckOn = false;
    const mo = {x:0, y:0, z:0};
    const TZ = -(fz + 1.62), upY = BED - lift + .5, downY = BED - lift, T0 = HX + D.truckLen / 2 + 7;
    if(pi === 3){
      const a = eIO(smooth(0, .3, f)), b = eIO(smooth(.3, .66, f)), c = eIO(smooth(.8, 1, f));
      if(f < .8){ bx = PARK * (1 - a); roofX = bx; roofY = 2.3 * (1 - b); hy = top + roofY + 1.15; if(f < .74) slingT = {x:roofX, y:top + roofY, z:0, l:ex - .25, w:fz - .25}; }
      else { bx = PARK * c; hy = mix(top + 1.15, 5.6, c); }
    }
    const dsp = pi === 11 ? f : (sh.cur >= 11 ? 1 : -1);
    if(dsp >= 0){
      shutO = eIO(smooth(.1, .28, dsp));
      truckOn = dsp > .14; truckX = mix(T0, 0, eIO(smooth(.17, .44, dsp)));
      const att = dsp >= .5 && dsp < .84;
      const lift1 = eIO(smooth(.55, .63, dsp)), trav = eIO(smooth(.63, .74, dsp)), low = eIO(smooth(.74, .82, dsp));
      mo.y = dsp < .74 ? upY * lift1 : mix(upY, downY, low); mo.z = TZ * trav;
      if(dsp < .5){ bx = PARK * (1 - eIO(smooth(.4, .5, dsp))); hy = 5.6; }
      else if(att){ bx = 0; tz = mo.z; hy = dsp < .55 ? mix(5.6, top + 1.15, eIO(smooth(.5, .55, dsp))) : top + mo.y + 1.15; slingT = dsp >= .53 ? {x:0, y:top + mo.y, z:mo.z, l:ex - .25, w:fz - .25} : null; }
      else { const c = eIO(smooth(.84, 1, dsp)); tz = TZ; bx = PARK * smooth(.9, 1, dsp); hy = mix(top + downY + 1.15, 5.6, c); }
    }
    st.model.position.set(mo.x, mo.y, mo.z);
    sh.roofX = roofX; sh.roofY = roofY;

    /* crane */
    D.bridge.position.x = bx; D.trolley.position.z = tz;
    D.hook.position.set(bx, hy, tz);
    const ctop = RAILY + .7, clen = Math.max(.05, ctop - (hy + .18));
    D.cable.position.set(bx, hy + .18 + clen / 2, tz); D.cable.scale.y = clen;
    const sp = D.slingPos;
    if(slingT){
      let q = 0; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(cc => { sp[q++] = bx; sp[q++] = hy - .32; sp[q++] = tz; sp[q++] = slingT.x + cc[0] * slingT.l; sp[q++] = slingT.y; sp[q++] = slingT.z + cc[1] * slingT.w; });
      D.slings.visible = true; D.slings.geometry.attributes.position.needsUpdate = true;
    } else D.slings.visible = false;
    D.shut.scale.y = Math.max(1 - shutO, .002); D.shut.position.y = DOORH - DOORH * (1 - shutO) / 2; D.shut.visible = shutO < .995;
    D.truck.visible = truckOn; D.truck.position.set(truckX, 0, TZ);

    /* crew */
    const c1 = D.crew[0].userData, c2 = D.crew[1].userData;
    let p1 = {s:[-ex - 1.3, fz + 1.2], l:[0, 1.4, 0], a:'idle'}, p2 = {s:[-ex - 1.5, -fz + .2], l:[0, 1.4, 0], a:'idle'}, fx = null;
    const yb = lift + .1, yt = lift + H - .12;
    const Fp = (x, y) => ({s:[x, fz + .62], l:[x, y, fz]}), Ep = (z, y) => ({s:[ex + .62, z], l:[ex, y, z]});
    const seq = (pts, a, b) => { if(!pts.length || f < a || f > b) return null; const u = (f - a) / (b - a) * pts.length, k = Math.min(pts.length - 1, Math.floor(u)), ph = u - k; return {pt:pts[k], on:ph > .28 && ph < .94}; };
    const doorX = st.plan && st.plan.doors.length ? st.plan.doors[0] : 0;
    if(pi === 1 || pi === 2 || pi === 4){
      const pts = pi === 1 ? [Fp(-ex + .2, yb), Fp(-ex / 3, yb), Fp(ex / 3, yb), Fp(ex - .2, yb), Ep(0, yb)]
        : pi === 2 ? [Fp(-ex + .1, yb + .1), Fp(-ex + .1, yt), Fp(ex - .1, yb + .1), Fp(ex - .1, yt), Ep(fz - .2, yt)]
        : [Fp(-ex * .7, yt), Fp(0, yt), Fp(ex * .7, yt), Ep(0, yt - .4)];
      const r = seq(pts, pi === 4 ? .28 : .14, .96);
      if(r){ p1 = {s:r.pt.s, l:r.pt.l, a:'weld'}; if(r.on) fx = {kind:'weld', p:r.pt.l}; }
      else p1 = {s:pts[0].s, l:pts[0].l, a:'idle'};
    } else if(pi === 3){
      p2 = {s:[ex + 1.9, fz + 1.5], l:[roofX, top + roofY, 0], a:'guide'};
      const r = seq([Fp(-ex + .15, top - .05), Fp(ex - .15, top - .05)], .72, .9);
      p1 = r ? {s:r.pt.s, l:r.pt.l, a:'weld'} : {s:[-ex * .4, fz + 1.9], l:[roofX, top + roofY, 0], a:'idle'};
      if(r && r.on) fx = {kind:'weld', p:r.pt.l};
    } else if(pi === 5){
      let pts = (st.plan ? st.plan.doors.map(x => Fp(x, S0.FY + 1.05)).concat(st.plan.fwin.map(x => Fp(x, S0.wy0))) : []).sort((a, b) => a.l[0] - b.l[0]).slice(0, 6);
      if(!pts.length) pts = [Ep(0, lift + H / 2)];
      const r = seq(pts, .06, .94);
      if(r){ p1 = {s:r.pt.s, l:r.pt.l, a:'grind'}; if(r.on) fx = {kind:'grind', p:r.pt.l, end:r.pt.s[0] > ex}; }
    } else if(pi === 6){
      p1 = {s:[-ex - 1.6, fz + 1.4], l:[0, 1.2, 0], a:'idle'};
      if(f > .06 && f < .7){ const x = mix(-ex + .4, ex - .4, smooth(.08, .68, f)); p2 = {s:[x, fz + 1.05], l:[x, lift + H * .55, fz], a:'spray'}; fx = {kind:'spray', p:new T.Vector3(x, lift + H * .55, fz + .05), d:new T.Vector3(0, 0, -.3)}; }
      else if(f >= .7 && f < .9 && st.model.userData.paint.length){ const z = mix(fz - .4, -fz + .4, smooth(.7, .88, f)); p2 = {s:[ex + 1.05, z], l:[ex, lift + H * .55, z], a:'spray'}; fx = {kind:'spray', p:new T.Vector3(ex + .05, lift + H * .55, z), d:new T.Vector3(-.3, 0, 0)}; }
      else p2 = {s:[ex + 1.4, fz + 1.4], l:[0, 1.2, 0], a:'idle'};
    } else if(pi >= 7 && pi <= 10){
      p1 = {s:[doorX - 1.05, fz + 1.15], l:[doorX, 1.2, 0], a:'idle'};
      p2 = {s:[doorX + 1.15, fz + 1.3], l:[doorX, 1.2, 0], a:pi === 10 ? 'inspect' : 'idle'};
    } else if(dsp >= 0){
      const r = dsp < .26 ? seq([Fp(-ex + .3, 1.4), Fp(0, 1.4), Fp(ex - .3, 1.4), Ep(0, 1.4)], 0, .26) : null;
      p2 = r ? {s:r.pt.s, l:r.pt.l, a:'inspect'} : {s:[ex * .5 + 1, fz + 3.0], l:[0, 1.6, mo.z], a:'idle'};
      p1 = {s:[-ex * .5, fz + 3.0], l:[0, 1.6, mo.z], a:'idle'};
    }
    [[c1, p1], [c2, p2]].forEach(q => { q[0].tx = q[1].s[0]; q[0].tz = q[1].s[1]; q[0].look.set(q[1].l[0], q[1].l[1], q[1].l[2]); q[0].act = q[1].a; });
    D.crew.forEach(w => {
      const u = w.userData, dx = u.tx - u.x, dz = u.tz - u.z, d = Math.hypot(dx, dz), moving = d > .06;
      if(moving){ const s2 = Math.min(d, 2.4 * dt); u.x += dx / d * s2; u.z += dz / d * s2; u.walk += dt * 9; }
      w.position.set(u.x, 0, u.z);
      const fx2 = moving ? dx : u.look.x - u.x, fz2 = moving ? dz : u.look.z - u.z;
      let dy = Math.atan2(fx2, fz2) - u.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); u.yaw += dy * Math.min(1, dt * 7); w.rotation.y = u.yaw;
      const swg = moving ? Math.sin(u.walk) * .55 : 0;
      u.hipL.rotation.x = swg; u.hipR.rotation.x = -swg;
      let aL = -swg * .7, aR = swg * .7, lean = 0;
      if(!moving){
        const h = u.look.y;
        if(u.act === 'weld' || u.act === 'grind' || u.act === 'spray'){ aR = h > 2.2 ? -2.75 : h > 1.4 ? -1.6 : h > .8 ? -1.15 : -.75; aL = aR * .85; if(h < .85) lean = .42; }
        else if(u.act === 'inspect'){ aL = -1.15; aR = -.45; }
        else if(u.act === 'guide'){ aL = -2.7; aR = -.35; }
      }
      const kk = Math.min(1, dt * 8);
      u.shL.rotation.x += (aL - u.shL.rotation.x) * kk; u.shR.rotation.x += (aR - u.shR.rotation.x) * kk;
      u.body.rotation.x += (lean - u.body.rotation.x) * kk;
      if(u.mask) u.mask.visible = u.act === 'weld' && !moving;
    });

    /* sparks, arc flash and paint mist (only once the worker is in place) */
    let arc = 0;
    if(fx && !RM){
      const wk = fx.kind === 'spray' ? c2 : c1;
      if(Math.hypot(wk.tx - wk.x, wk.tz - wk.z) < .35){
        sh.emitT -= dt;
        if(sh.emitT <= 0){
          sh.emitT = .045;
          const p = fx.p.isVector3 ? fx.p : new T.Vector3(fx.p[0], fx.p[1], fx.p[2]);
          if(fx.kind === 'weld') st.sp.emit(p, 3);
          else if(fx.kind === 'grind') st.sp.emit(p, 6, fx.end ? new T.Vector3(2.4, -.4, 0) : new T.Vector3(0, -.4, 2.4));
          else { const pm = U.paint[0]; st.mist.emit(p, 4, pm ? pm[0].color : new T.Color(.8, .8, .8), fx.d); }
          sh.arcP = p;
        }
        arc = fx.kind === 'weld' ? 1.6 + Math.random() * 2.6 : fx.kind === 'grind' ? .6 + Math.random() * .8 : 0;
      }
    }
    st.arc.intensity = arc; if(arc && sh.arcP) st.arc.position.copy(sh.arcP).add(new T.Vector3(0, .15, .35));
    st.arc.color.setHex(fx && fx.kind === 'grind' ? 0xffb066 : 0xa8dcff);
    st.mist.update(dt);

    /* paint: primer until the paint shop step */
    const pf = sh.cur >= 6 ? 1 : pi === 6 ? smooth(.08, .7, f) : 0;
    if(pf !== sh.paintF){ sh.paintF = pf; U.paint.forEach(q => { q[0].color.copy(PRIMER).lerp(q[1], pf); }); }

    /* objects: visibility, entry motion, cut-away and new-item drops */
    const cutE = eOut(st.cut), cutHide = st.cut >= .97;
    for(let n = 0; n < U.staged.length; n++){
      const o = U.staged[n], u = o.userData, b = u.b, sN = u.stg;
      let vis = sN <= sh.cur, ox = 0, oy = 0, oz = 0, sx = 1, sy = 1, sz = 1;
      if(sN === pi){
        const e = u.e, p = clamp01((f - u.d0) / (u.d1 - u.d0));
        if(e.type === 'crane'){ vis = true; ox = sh.roofX; oy = sh.roofY; }
        else {
          vis = p > 0;
          if(e.type === 'grow') sy = Math.max(eOut(p), .001);
          else if(e.type === 'slide'){ const k2 = 1 - eOut(p); if(e.from){ ox = e.from.x * k2; oy = e.from.y * k2; oz = e.from.z * k2; } }
          else if(e.type === 'wipe'){ const k2 = Math.max(eOut(p), .001); if(e.axis === 'z') sz = k2; else sx = k2; }
          else if(e.type === 'drop') oy = 1.7 * (1 - eBounce(p));
          else { const k2 = Math.max(eBack(p), .001); sx = sy = sz = k2; }
        }
      } else if(sN > sh.cur) vis = false;
      if(vis && u.dropT !== undefined){ u.dropT += dt; const p = clamp01(u.dropT / .65); oy += 1.4 * (1 - eBounce(p)); if(p >= 1) delete u.dropT; }
      if(u.cutK){ if(u.cutK === 'top') oy += cutE * 3.4; else oz += cutE * 2.6; if(cutHide) vis = false; }
      o.visible = vis;
      if(vis){ o.position.set(b.p.x + ox, b.p.y + oy, b.p.z + oz); o.scale.set(b.s.x * sx, b.s.y * sy, b.s.z * sz); }
    }

    /* keep the near side of the shed out of the way */
    const ov = st.view === 'ext';
    D.over.visible = ov; D.crane.visible = st.view !== 'plan' && (ov || pi === 3 || dsp >= 0);
    const r = st.pivot.rotation.y, wx = st.cam.position.x, wz = st.cam.position.z, hl = Math.hypot(wx, wz) || 1;
    const lx = (wx * Math.cos(r) - wz * Math.sin(r)) / hl, lz = (wx * Math.sin(r) + wz * Math.cos(r)) / hl;
    const thr = Math.abs(lx) * (L / 2) + Math.abs(lz) * (W / 2) + 2.6;
    for(let n = 0; n < D.cull.length; n++){ const q = D.cull[n]; q.o.visible = st.view === 'plan' ? true : (q.x * lx + q.z * lz) < thr; }
  }

  /* ---------- stages ---------- */
  const VDIR = {ext:new T.Vector3(1, .5, 1.18).normalize(), int:new T.Vector3(.3, 1.25, 1).normalize(), plan:new T.Vector3(0, 1, .06).normalize()};
  const VZOOM = {ext:.9, int:.8, plan:.74};
  const stages = [];
  function fitCam(st, snap){
    if(!st.model) return;
    const U = st.model.userData;
    const r = Math.sqrt(Math.pow(U.L / 2 + .4, 2) + Math.pow(U.W / 2 + .4, 2) + Math.pow(U.H / 2, 2));
    const vf = st.cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * st.cam.aspect);
    const ship = st.sh && (st.sh.cur >= 11 || (st.sh.play && st.sh.play.i === 11));
    st.camDistT = r / Math.sin(Math.min(vf, hf) / 2) * (st.shed ? SZOOM[st.view] * (ship ? 1.22 : 1) : VZOOM[st.view]);
    st.lookYT = st.view === 'ext' ? U.H * (st.shed ? .36 : .4) : st.view === 'int' ? (st.shed ? U.lift + .4 : .5) : 0;
    if(snap){ st.camDist = st.camDistT; st.lookY = st.lookYT; }
  }
  function applyNight(st){
    const n = st.night;
    st.hemi.intensity = .95 - .8 * n; st.sun.intensity = 1.25 - 1.12 * n; st.sun.color.setRGB(1 - .35 * n, 1 - .25 * n, 1); st.rim.intensity = .6 - .25 * n;
    st.pls.forEach(l => { l.intensity = l.userData.on ? 1.3 * n : 0; l.visible = l.intensity > .001; });
    st.pext.intensity = st.pext.userData.on ? 1.1 * n : 0; st.pext.visible = st.pext.intensity > .001;
    if(st.model) st.model.userData.emis.forEach(e => { e[0].emissiveIntensity = e[1] + (e[2] - e[1]) * n; });
    if(st.shed){
      st.hemi.intensity = .78 - .68 * n; st.sun.intensity = 1.05 - 1.02 * n; st.rim.intensity = .32 - .12 * n;
      st.shed.lampMat.emissiveIntensity = 1.1 + 1.4 * n; st.shed.roofMat.emissiveIntensity = .85 * (1 - n) + .05;
      st.nls.forEach(l => { l.intensity = .8 * n; l.visible = n > .001; });
    }
  }
  function setModel(st, c, P, animate, prevKeys){
    if(st.model){ st.pivot.remove(st.model); disposeObj(st.model); }
    const mdl = buildUnit(c, P, {animate:animate && !st.shed, prevKeys, shed:!!st.shed});
    st.model = mdl; st.pivot.add(mdl);
    const U = mdl.userData;
    if(animate && !st.shed){ st.t = 0; applyAnim(U.parts, 0); } else { st.t = 99; applyAnim(U.parts, 99); }
    if(st.shed){
      st.plan = P; st.shed.fit(U); prepStaged(st); st.sh.paintF = -1;
      if(!RM) U.items.forEach(o => { if(o.userData.stg !== undefined && o.userData.stg <= st.sh.cur) o.userData.dropT = 0; });
      st.drops = [];
    } else {
      st.drops = RM ? [] : U.items.map(o => ({o, base:o.position.y, t:0}));
      st.drops.forEach(d => { d.o.position.y = d.base + 1.4; });
    }
    st.pls.forEach((l, i) => { const p = U.lights[i]; l.userData.on = p ? 1 : 0; if(p) l.position.copy(p); });
    st.pext.userData.on = U.ext ? 1 : 0; if(U.ext) st.pext.position.copy(U.ext);
    st.cutApplied = -1;
    applyNight(st);
  }
  function setStageView(st, v){ st.view = v; st.cutT = v === 'ext' ? 0 : 1; fitCam(st, false); }
  const vdir = st => st.shed ? SVDIR : VDIR;
  function makeStage(canvas, stageEl, o){
    const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    const SH = !!o.shed;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(SH ? 40 : 28, 1, .1, 300);
    const hemi = new T.HemisphereLight(0xe6edf2, 0x302822, .95); scene.add(hemi);
    const sun = new T.DirectionalLight(0xffffff, 1.25); sun.position.set(9, 14, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 50; sc.updateProjectionMatrix();
    sun.shadow.bias = -.0006;
    const rim = new T.DirectionalLight(0x9cc0ee, .6); rim.position.set(-9, 5, -7);
    const ground = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({opacity:.42}));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const pivot = new T.Group(); scene.add(pivot);
    if(SH){
      pivot.add(sun, sun.target, rim); sun.position.set(5, 18, 7); sc.left = -15; sc.right = 15; sc.top = 15; sc.bottom = -15; sc.far = 60; sc.updateProjectionMatrix();
      ground.visible = false; scene.fog = new T.Fog(0x111416, 30, 85); hemi.color.setHex(0xdfe8ee); hemi.groundColor.setHex(0x3a342c);
    } else { scene.add(sun, rim); }
    const pls = [0, 1, 2].map(() => { const l = new T.PointLight(0xffc98a, 0, 6, 2); l.userData.on = 0; pivot.add(l); return l; });
    const pext = new T.PointLight(0xffb36a, 0, 5, 2); pext.userData.on = 0; pivot.add(pext);
    const st = {renderer, scene, cam, pivot, hemi, sun, rim, pls, pext, stage:stageEl, rot:o.rot, spin:0, auto:o.auto, drag:false, lastDrag:-1e9, visible:true,
      view:'ext', dir:(SH ? SVDIR : VDIR).ext.clone(), camDist:14, camDistT:14, lookY:1.3, lookYT:1.3, ny:0, nyT:0, t:99, pop:null, drops:[], cut:0, cutT:0, cutApplied:-1,
      night:0, nightT:0, time:0, model:null, shown:false, onShown:o.onShown, rot0:o.rot, rotT:null};
    st.sp = makeSparks(); pivot.add(st.sp.points);
    if(SH){
      st.shed = buildShed(); pivot.add(st.shed.root);
      st.mist = makeMist(); pivot.add(st.mist.points);
      st.arc = new T.PointLight(0xa8dcff, 0, 7, 2); pivot.add(st.arc);
      st.nls = [[-5, 2.5], [5, -2]].map(q => { const l = new T.PointLight(0xffd6a0, 0, 28, 1.6); l.position.set(q[0], 7.6, q[1]); pivot.add(l); return l; });
      st.sh = {cur:0, target:2, play:null, full:false, speed:1, paintF:-1, emitT:0, roofX:0, roofY:0, dirty:false};
      renderer.setClearColor(0x111416, 1);
    }
    st.resize = () => { const w = stageEl.clientWidth, h = stageEl.clientHeight; if(!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fitCam(st, true); };
    if(window.ResizeObserver) new ResizeObserver(st.resize).observe(stageEl); else addEventListener('resize', st.resize);
    new IntersectionObserver(es => { st.visible = es[0].isIntersecting; }, {rootMargin:'120px'}).observe(stageEl);
    let down = false, lx = 0;
    stageEl.addEventListener('pointerdown', e => {
      if(e.target.closest('button')) return;
      down = true; st.drag = true; lx = e.clientX; st.rotT = null; st.dragAt = Date.now();
      try { stageEl.setPointerCapture(e.pointerId); } catch(_) {}
      stageEl.classList.add('grabbing');
    });
    stageEl.addEventListener('pointermove', e => {
      if(e.pointerType === 'mouse'){ const r = stageEl.getBoundingClientRect(); st.nyT = ((e.clientY - r.top) / r.height - .5) * -.35; }
      if(!down) return;
      const a = (e.clientX - lx) * .009; lx = e.clientX; st.rot += a; st.spin = a; st.lastDrag = performance.now();
    });
    const up = () => { if(!down) return; down = false; st.drag = false; st.lastDrag = performance.now(); st.rot0 = st.rot; stageEl.classList.remove('grabbing'); };
    stageEl.addEventListener('pointerup', up); stageEl.addEventListener('pointercancel', up);
    stageEl.addEventListener('pointerleave', e => { if(e.pointerType === 'mouse') st.nyT = 0; });
    stages.push(st);
    return st;
  }
  function tick(st, dt){
    st.time += dt;
    const now = performance.now();
    if(!st.drag && st.shed && st.rotT !== null){ st.rot += (st.rotT - st.rot) * Math.min(1, dt * 1.4); if(Math.abs(st.rotT - st.rot) < .01){ st.rot0 = st.rot; st.rotT = null; } }
    else if(!st.drag && st.shed && st.view === 'ext'){
      st.spin *= Math.pow(.05, dt); st.rot0 += st.spin; st.rot += st.spin;
      if(now - st.lastDrag > 1800){ const tgt = st.rot0 + Math.sin(st.time * .16) * .42; st.rot += (tgt - st.rot) * Math.min(1, dt * .8); }
    }
    else if(!st.drag){
      if(st.view === 'ext'){ st.spin *= Math.pow(.05, dt); st.rot += st.spin + st.auto * dt; }
      else if(now - st.lastDrag > 1400){ const base = Math.round(st.rot / (Math.PI * 2)) * Math.PI * 2; const tgt = base + (st.view === 'int' ? Math.sin(st.time * .35) * .22 : 0); st.rot += (tgt - st.rot) * Math.min(1, dt * 2.2); }
      else { st.spin *= Math.pow(.05, dt); st.rot += st.spin; }
    }
    st.pivot.rotation.y = st.rot;
    const kk = Math.min(1, dt * 3.2);
    st.dir.lerp(vdir(st)[st.view], kk).normalize();
    st.camDist += (st.camDistT - st.camDist) * kk; st.lookY += (st.lookYT - st.lookY) * kk; st.ny += (st.nyT - st.ny) * Math.min(1, dt * 3);
    const d = st.dir.clone(); if(st.view === 'ext') d.y += st.ny; d.normalize().multiplyScalar(st.camDist);
    st.cam.position.copy(d); st.cam.lookAt(0, st.lookY, 0);
    if(st.model){
      const U = st.model.userData;
      if(st.t < 6){ st.t += dt; applyAnim(U.parts, st.t); U.sparks.forEach(s => { if(!s.done && st.t >= s.t){ s.done = true; st.sp.emit(s.p, s.n); } }); }
      if(st.pop !== null){ st.pop += dt; const p = clamp01(st.pop / .45); st.model.scale.setScalar(.95 + .05 * eBack(p)); if(p >= 1){ st.pop = null; st.model.scale.setScalar(1); } }
      for(let i = st.shed ? -1 : st.drops.length - 1; i >= 0; i--){ const dr = st.drops[i]; dr.t += dt; const p = clamp01(dr.t / .65); dr.o.position.y = dr.base + 1.4 * (1 - eBounce(p)); if(p >= 1){ dr.o.position.y = dr.base; st.drops.splice(i, 1); } }
      U.spin.forEach(s => { s.rotation.y += dt * 9; });
      U.spinZ.forEach(s => { s.rotation.z += dt * 12; });
      st.cut += (st.cutT - st.cut) * Math.min(1, dt * 3.2); if(Math.abs(st.cut - st.cutT) < .002) st.cut = st.cutT;
      if(st.shed) shedTick(st, dt);
      else if(Math.abs(st.cut - st.cutApplied) > 1e-4){
        st.cutApplied = st.cut; const e = eOut(st.cut);
        U.cuts.forEach(cu => { if(cu.kind === 'top') cu.o.position.y = cu.base.y + e * 3.4; else cu.o.position.z = cu.base.z + e * 2.6; cu.o.visible = st.cut < .97; });
      }
    }
    if(Math.abs(st.night - st.nightT) > .001){ st.night += (st.nightT - st.night) * Math.min(1, dt * 2.5); if(Math.abs(st.night - st.nightT) < .002) st.night = st.nightT; applyNight(st); }
    st.sp.update(dt);
    st.renderer.render(st.scene, st.cam);
    if(!st.shown){ st.shown = true; if(st.onShown) st.onShown(); }
  }

  /* hero */
  const heroStage = $('#heroStage');
  if(heroStage){
    HERO3D = makeStage($('#heroCanvas'), heroStage, {rot:-.3, auto:.14, onShown:() => {
      $('#heroFallback').hidden = true; heroStage.classList.add('live'); $('#rebuild').hidden = false; $('#heroNight').hidden = false;
    }});
    const hc = makeState('site'); hc.elec.cctv = 2;
    setModel(HERO3D, hc, planLayout(hc), !RM, null);
    HERO3D.resize();
    $('#rebuild').addEventListener('click', () => {
      if(!HERO3D.model) return;
      HERO3D.model.userData.sparks.forEach(s => { s.done = false; });
      HERO3D.t = 0; applyAnim(HERO3D.model.userData.parts, 0);
    });
    $('#heroNight').addEventListener('click', () => {
      const on = HERO3D.nightT < .5;
      HERO3D.nightT = on ? 1 : 0; heroStage.classList.toggle('night', on);
      $('#heroNight').setAttribute('aria-pressed', String(on));
    });
  }

  /* design studio: the workshop shed */
  const cfgStage = $('#cfgStage');
  if(cfgStage && HAS_STUDIO){
    const inShed = cfgStage.classList.contains('shed');
    CFG3D = makeStage($('#cfgCanvas'), cfgStage, {rot:inShed ? .2 : -.35, auto:.1, shed:inShed, onShown:() => { $('#cfgFallback').hidden = true; cfgStage.classList.add('live'); if(R3.hudReady) R3.hudReady(); }});
    if(inShed){
      const sh = CFG3D.sh;
      sh.target = TAB_STEP[TABS[TAB][0]];
      CFG3D.onStep = () => { if(R3.hud) R3.hud(sh); };
      CFG3D.onProg = (i, f) => { if(R3.prog) R3.prog(i, f); };
      CFG3D.onView = v => setView(v);
      R3.tab = k => { sh.full = false; sh.target = k; sh.dirty = true; };
      R3.step = k => { sh.full = false; sh.cur = k - 1; sh.play = null; sh.target = k; sh.dirty = true; };
      R3.play = () => { sh.full = true; sh.cur = 0; sh.play = null; sh.target = 11; sh.dirty = true; };
      R3.skip = () => { sh.cur = Math.max(sh.cur, sh.target); sh.play = null; sh.full = false; sh.dirty = true; };
      R3.state = () => sh;
    }
    setModel(CFG3D, S, PLAN, false, null);
    CFG3D.dims = `${S.len}|${S.wid}|${S.hgt}`;
    CFG3D.resize();
    setStageView(CFG3D, VIEW);
    if(NIGHT){ CFG3D.nightT = 1; }
    R3.live = true;
    R3.rebuild = () => {
      const prevKeys = CFG3D.model ? CFG3D.model.userData.keys : null, dims = `${S.len}|${S.wid}|${S.hgt}`;
      setModel(CFG3D, S, PLAN, false, prevKeys);
      if(CFG3D.dims !== dims && !RM) CFG3D.pop = 0;
      CFG3D.dims = dims; fitCam(CFG3D, false);
    };
    R3.view = v => setStageView(CFG3D, v);
    R3.night = (which, on) => { const st = which === 'hero' ? HERO3D : CFG3D; if(st) st.nightT = on ? 1 : 0; };
    if(R3.hud && CFG3D.sh) R3.hud(CFG3D.sh);
    if(location.hostname === '127.0.0.1') window.__MX = {R3, get st(){ return CFG3D; }, S:() => S};
  }

  let last = 0;
  const loop = now => {
    const dt = last ? Math.min((now - last) / 1000, .05) : .016; last = now;
    for(let i = 0; i < stages.length; i++){ const st = stages[i]; if(st.visible || !st.shown) tick(st, dt); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

start3D();
})();
