/* Metallix hero: every product we make, fabricated and erected in 3D, one after another (three.js r128).
   Each product is a builder that returns its parts with a start time, a duration and a motion
   (rise, drop, pop, slide, draw, or a custom function). Products with lights end at night. */
(function(){
'use strict';
const stage = document.getElementById('fabStage');
if(!stage || !window.THREE) return;
const T = window.THREE;
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const eOut = p => 1 - Math.pow(1 - p, 3);
const eInOut = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const eBack = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new T.Vector3(x, y, z);

/* The products, in the order of the services page. dim = the line under the model. */
const PRODUCTS = [
  {id:'sheds',       code:'MX-SHED-01',  name:'Industrial Sheds & Warehouses',       dim:'Span 14 m · 4 bays',          build:buildShed},
  {id:'structural',  code:'MX-MEZZ-02',  name:'Structural Steel & Mezzanines',       dim:'Deck +3.2 m · 10 × 6 m',      build:buildMezzanine},
  {id:'ms-ss',       code:'MX-TANK-03',  name:'MS & SS Fabrication',                 dim:'SS tank on MS stand',         build:buildTank},
  {id:'gates',       code:'MX-GATE-04',  name:'Gates, Grills & Railings',            dim:'Sliding gate · 6.4 m',        build:buildGate},
  {id:'staircases',  code:'MX-STAIR-05', name:'Staircases & Ladders',                dim:'Spiral · Ø 2.2 m · 16 risers', build:buildSpiral},
  {id:'roofing',     code:'MX-ROOF-06',  name:'Roofing Sheds & Canopies',            dim:'Arched canopy · span 8 m',    build:buildCanopy},
  {id:'poles',       code:'MX-POLE-07',  name:'Street Light Poles',                  dim:'8 m octagonal · 3 poles',     build:buildStreetPoles},
  {id:'high-mast',   code:'MX-MAST-08',  name:'High Mast Poles',                     dim:'20 m · 8 floodlights',        build:buildHighMast},
  {id:'acp',         code:'MX-ACP-09',   name:'ACP Cladding & Sign Boards',          dim:'Facade 10 × 6 m',             build:buildACP},
  {id:'light-boxes', code:'MX-GLOW-10',  name:'LED Light Boxes & Glow Signs',        dim:'Glow sign · 4 × 1.2 m',       build:buildLightBox},
  {id:'cabins',      code:'MX-CABIN-11', name:'Portable Cabins & Container Offices', dim:'20 ft · 6.0 × 2.4 m',         build:buildCabin},
  {id:'job-work',    code:'MX-JOB-12',   name:'Industrial Job Work & Repairs',       dim:'Cut · weld · grind · paint',  build:buildJobWork}
];
const HOLD = 4.2;          // seconds a finished product stays before the next one
const PAUSE_AFTER_USE = 14; // seconds the show waits after someone picks or drags

let M, mats, box, ibeam, rod, tube, cyl, corrTex, textTex, glowTex;
try { init(); } catch(err){ if(window.console) console.warn('3D view unavailable', err); }

function init(){
  const probe = document.createElement('canvas');
  if(!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
  const canvas = document.getElementById('fabCanvas');
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(30, 1, .3, 500);
  const hemi = new T.HemisphereLight(0xe6edf2, 0x2e2620, .92);
  const sun = new T.DirectionalLight(0xffffff, 1.25);
  sun.position.set(16, 26, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -.0008;
  const rim = new T.DirectionalLight(0x9cc0ee, .55); rim.position.set(-16, 9, -12);
  scene.add(hemi, sun, rim, sun.target);
  const ground = new T.Mesh(new T.PlaneGeometry(240, 240), new T.ShadowMaterial({opacity:.4}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pivot = new T.Group(); scene.add(pivot);

  /* ---------- materials and helpers shared by the builders ---------- */
  M = o => { if(o.color !== undefined) o.color = new T.Color(o.color).convertSRGBToLinear(); if(o.emissive !== undefined) o.emissive = new T.Color(o.emissive).convertSRGBToLinear(); return new T.MeshStandardMaterial(o); };
  corrTex = (alongU, a, b) => {
    const c = document.createElement('canvas'); c.width = alongU ? 64 : 4; c.height = alongU ? 4 : 64;
    const g = c.getContext('2d');
    const gr = alongU ? g.createLinearGradient(0, 0, 64, 0) : g.createLinearGradient(0, 0, 0, 64);
    [[0,a||'#f4f4f4'],[.3,'#ffffff'],[.42,b||'#9c9c9c'],[.52,'#c4c4c4'],[.8,'#d2d2d2'],[.9,'#ffffff'],[1,a||'#f4f4f4']].forEach(s => gr.addColorStop(s[0], s[1]));
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  };
  const checker = () => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.fillStyle = '#8d969b'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#c3cacd'; g.lineWidth = 3; g.lineCap = 'round';
    for(let y = 0; y < 4; y++) for(let x = 0; x < 4; x++){
      const cx = x * 16 + 8, cy = y * 16 + 8, d = (x + y) % 2 ? 1 : -1;
      g.beginPath(); g.moveTo(cx - 4, cy - 4 * d); g.lineTo(cx + 4, cy + 4 * d); g.stroke();
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
  };
  const brushed = () => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 8;
    const g = c.getContext('2d');
    for(let x = 0; x < 128; x++){ const v = 200 + Math.round(Math.sin(x * 1.7) * 14 + Math.random() * 30); g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(x, 0, 1, 8); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
  };
  /* text painted on a sign; repainted once the site fonts have loaded */
  textTex = (draw, w, h) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const paint = () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; };
    paint();
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
    return t;
  };
  glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,214,150,1)'); r.addColorStop(.4, 'rgba(255,190,110,.45)'); r.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  mats = {
    frame: M({color:0x153463, roughness:.5, metalness:.28}),
    purlin: M({color:0xbfc6ca, roughness:.42, metalness:.55}),
    brace: M({color:0x3a4044, roughness:.6, metalness:.4}),
    slab: M({color:0x30363a, roughness:1}),
    plate: M({color:0x5d656a, roughness:.7, metalness:.4}),
    pole: M({color:0xa9b1b5, roughness:.4, metalness:.62}),
    galv: M({color:0xc4cbcf, roughness:.38, metalness:.6}),
    ss: M({color:0xdfe5e8, map:brushed(), roughness:.28, metalness:.55}),
    concrete: M({color:0xb3b0a8, roughness:.95}),
    asphalt: M({color:0x3b3f44, roughness:1}),
    glass: M({color:0x9fc2e0, roughness:.08, metalness:.2, transparent:true, opacity:.55}),
    white: M({color:0xf2f4f6, roughness:.55, metalness:.15}),
    dark: M({color:0x22272c, roughness:.6, metalness:.3}),
    tyre: M({color:0x1b1d20, roughness:.9}),
    deck: M({color:0x9aa2a6, map:checker(), roughness:.55, metalness:.5}),
    raw: M({color:0x6f7579, roughness:.55, metalness:.6})
  };
  mats.deck.map.repeat.set(6, 3);
  box = (w, h, d, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.castShadow = true; o.receiveShadow = true; return o; };
  /* I-section along local +Y from 0 to len; depth along X, flange width along Z */
  ibeam = (len, d, b, m) => {
    const g = new T.Group(), tf = .035, tw = .022;
    const f1 = box(tf, len, b, m); f1.position.set(d / 2 - tf / 2, len / 2, 0);
    const f2 = box(tf, len, b, m); f2.position.set(-d / 2 + tf / 2, len / 2, 0);
    const w = box(d - 2 * tf, len, tw, m); w.position.set(0, len / 2, 0);
    g.add(f1, f2, w); return g;
  };
  rod = (a, b, r, m, seg) => {
    const dir = new T.Vector3().subVectors(b, a), len = dir.length();
    const o = new T.Mesh(new T.CylinderGeometry(r, r, len, seg || 6), m); o.castShadow = true;
    o.position.copy(a).addScaledVector(dir, .5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return o;
  };
  tube = (pts, r, m, closed) => {
    const curve = new T.CatmullRomCurve3(pts, !!closed);
    const o = new T.Mesh(new T.TubeGeometry(curve, Math.max(24, pts.length * 12), r, 8, !!closed), m);
    o.castShadow = true; return o;
  };
  cyl = (rt, rb, h, m, seg, open, t0, tl) => { const o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 24, 1, !!open, t0 || 0, tl || Math.PI * 2), m); o.castShadow = true; o.receiveShadow = true; return o; };

  /* ---------- welding sparks ---------- */
  const SN = 320;
  const sp = {pos:new Float32Array(SN * 3), col:new Float32Array(SN * 3), vel:new Float32Array(SN * 3), life:new Float32Array(SN), i:0};
  const sgeo = new T.BufferGeometry();
  sgeo.setAttribute('position', new T.BufferAttribute(sp.pos, 3));
  sgeo.setAttribute('color', new T.BufferAttribute(sp.col, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  const sparkMat = new T.PointsMaterial({size:.22, map:dot, vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending});
  const spts = new T.Points(sgeo, sparkMat);
  spts.frustumCulled = false; pivot.add(spts);
  for(let i = 0; i < SN; i++) sp.pos[i * 3 + 1] = -99;
  function emit(p, n, speed){
    const s = speed || 1;
    for(let k = 0; k < n; k++){
      const i = sp.i = (sp.i + 1) % SN;
      sp.pos[i * 3] = p.x; sp.pos[i * 3 + 1] = p.y; sp.pos[i * 3 + 2] = p.z;
      const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 3.5) * s;
      sp.vel[i * 3] = Math.cos(a) * v; sp.vel[i * 3 + 1] = (1 + Math.random() * 3) * s; sp.vel[i * 3 + 2] = Math.sin(a) * v;
      sp.life[i] = .5 + Math.random() * .6;
    }
  }
  function sparkTick(dt){
    for(let i = 0; i < SN; i++){
      if(sp.life[i] <= 0) continue;
      sp.life[i] -= dt;
      sp.vel[i * 3 + 1] -= 9.8 * dt;
      sp.pos[i * 3] += sp.vel[i * 3] * dt; sp.pos[i * 3 + 1] += sp.vel[i * 3 + 1] * dt; sp.pos[i * 3 + 2] += sp.vel[i * 3 + 2] * dt;
      const l = clamp01(sp.life[i] / .9);
      sp.col[i * 3] = l; sp.col[i * 3 + 1] = .55 * l + .2 * l * l; sp.col[i * 3 + 2] = .25 * l * l;
      if(sp.life[i] <= 0) sp.pos[i * 3 + 1] = -99;
    }
    sgeo.attributes.position.needsUpdate = true; sgeo.attributes.color.needsUpdate = true;
  }
  function clearSparks(){ for(let i = 0; i < SN; i++){ sp.life[i] = 0; sp.pos[i * 3 + 1] = -99; } }

  /* ---------- building one product ---------- */
  function make(P){
    const g = new T.Group();
    const c = {g, parts:[], sparks:[], skins:[], lamps:[], end:0, center:V(0, 2, 0), R:8, elev:.46, sparkSize:.22, night:null, idle:null};
    c.add = (o, t0, d, kind, extra) => {
      g.add(o);
      const p = Object.assign({o, t0, d, kind, by:o.position.y, bx:o.position.x, bz:o.position.z}, extra || {});
      c.parts.push(p); c.end = Math.max(c.end, t0 + d);
      return o;
    };
    c.at = (t0, d, fn) => { c.parts.push({o:null, t0, d, kind:'fn', fn}); c.end = Math.max(c.end, t0 + d); };
    c.spark = (t, p, n) => c.sparks.push({t, p, n:n || 26});
    /* lamps: {t, mats:[material], peak, lights:[PointLight], li, glows:[mesh]} switched on at night */
    c.lamp = (t, o) => { c.lamps.push(Object.assign({t}, o)); c.end = Math.max(c.end, t + .6); };
    P.build(c);
    if(c.lamps.length && c.night === null) c.night = Math.min.apply(null, c.lamps.map(l => l.t)) - .9;
    return c;
  }

  function apply(c, t){
    c.parts.forEach(p => {
      const k = clamp01((t - p.t0) / p.d);
      if(p.kind === 'fn'){ p.fn(k, t); return; }
      const o = p.o; o.visible = k > 0 && !o.userData.hide;
      if(p.kind === 'rise') o.scale.y = Math.max(1e-3, eOut(k));
      else if(p.kind === 'pop') o.scale.setScalar(Math.max(1e-3, eBack(k)));
      else if(p.kind === 'drop') o.position.y = p.by + (1 - eOut(k)) * (p.h || 4.5);
      else if(p.kind === 'slide') o.scale.z = Math.max(1e-3, eOut(k));
      else if(p.kind === 'slidex') o.scale.x = Math.max(1e-3, eOut(k));
      else if(p.kind === 'in') { o.position.x = p.bx + (1 - eOut(k)) * (p.dx || 0); o.position.z = p.bz + (1 - eOut(k)) * (p.dz || 0); o.position.y = p.by + (1 - eOut(k)) * (p.dy || 0); }
      else if(p.kind === 'draw'){ const geo = o.geometry; const n = geo.index ? geo.index.count : geo.attributes.position.count; geo.setDrawRange(0, Math.floor(n * eOut(k) / 6) * 6); }
    });
  }

  /* ---------- camera, input, show control ---------- */
  const view = {rot:-.42, spin:0, auto:RM ? 0 : .1, drag:false, ny:0, nyT:0, dist:40, visible:true, shown:false};
  const center = new T.Vector3(0, 3.1, 0);
  const dirV = new T.Vector3(1, .46, 1.22);
  let R = 13.6;
  function frameView(){
    const w = stage.clientWidth, h = stage.clientHeight; if(!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
    view.dist = R / Math.sin(Math.min(vf, hf) / 2) * .8;
  }
  if(window.ResizeObserver) new ResizeObserver(frameView).observe(stage); else addEventListener('resize', frameView);
  if('IntersectionObserver' in window) new IntersectionObserver(es => { view.visible = es[0].isIntersecting; }, {rootMargin:'120px'}).observe(stage);

  const $ = id => document.getElementById(id);
  const ui = {code:$('fabCode'), dim:$('fabDim'), no:$('fabNo'), name:$('fabName'), bar:$('fabBar'), dots:$('fabDots'), prev:$('fabPrev'), next:$('fabNext'), reb:$('fabRebuild'), fr:$('fabFrame'), play:$('fabPlay')};
  const built = new Map();
  let cur = -1, C = null, t = 0, frameOnly = false, swapT = 0, pending = -1, userUntil = 0, playing = !RM, lightsK = 0;

  if(ui.dots){
    ui.dots.innerHTML = PRODUCTS.map((p, i) => `<button type="button" role="tab" aria-label="${p.name}" data-i="${i}"><span></span></button>`).join('');
    ui.dots.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if(b) pick(+b.dataset.i); });
  }
  if(ui.prev) ui.prev.addEventListener('click', () => pick((cur + PRODUCTS.length - 1) % PRODUCTS.length));
  if(ui.next) ui.next.addEventListener('click', () => pick((cur + 1) % PRODUCTS.length));
  if(ui.play) ui.play.addEventListener('click', () => { playing = !playing; userUntil = 0; syncPlay(); });
  function syncPlay(){ if(!ui.play) return; ui.play.setAttribute('aria-pressed', String(!playing)); ui.play.setAttribute('aria-label', playing ? 'Pause the product show' : 'Play the product show'); ui.play.classList.toggle('paused', !playing); }
  syncPlay();
  function pick(i){ userUntil = performance.now() + PAUSE_AFTER_USE * 1000; go(i); }

  function go(i){
    if(i === cur) { t = 0; clearSparks(); (C.sparks || []).forEach(s => { s.done = false; }); return; }
    if(!view.shown || RM){ show(i); return; }
    pending = i; swapT = performance.now();
    stage.classList.add('swapping');
  }
  function show(i){
    cur = i; const P = PRODUCTS[i];
    if(C) pivot.remove(C.g);
    if(!built.has(i)) built.set(i, make(P));
    C = built.get(i);
    pivot.add(C.g);
    t = RM ? 99 : 0;
    C.sparks.forEach(s => { s.done = false; });
    clearSparks();
    sparkMat.size = C.sparkSize;
    if(frameOnly) setFrame(false);
    if(ui.fr) ui.fr.hidden = !C.skins.length || !view.shown;
    center.copy(C.center); R = C.R; dirV.set(1, C.elev, 1.22);
    const s = Math.max(C.R * 1.5, 8), sc = sun.shadow.camera;
    sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.far = 40 + C.R * 6; sc.updateProjectionMatrix();
    sun.position.set(C.center.x + 16, 26 + C.R, C.center.z + 12); sun.target.position.copy(C.center);
    view.rot = -.42; view.spin = 0;
    frameView();
    apply(C, t);
    if(ui.code) ui.code.textContent = P.code;
    if(ui.dim) ui.dim.textContent = P.dim;
    if(ui.no) ui.no.textContent = 'S-' + String(i + 1).padStart(2, '0');
    if(ui.name){ ui.name.textContent = P.name; ui.name.href = 'services.html#' + P.id; }
    if(ui.dots) Array.from(ui.dots.children).forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    canvas.setAttribute('aria-label', '3D model: ' + P.name);
  }
  function setFrame(on){ frameOnly = on; if(!C) return; C.skins.forEach(s => { s.userData.hide = on; }); apply(C, t); if(ui.fr) ui.fr.setAttribute('aria-pressed', String(on)); }
  if(ui.reb) ui.reb.addEventListener('click', () => { userUntil = performance.now() + PAUSE_AFTER_USE * 1000; go(cur); });
  if(ui.fr) ui.fr.addEventListener('click', () => setFrame(!frameOnly));

  let down = false, lx = 0, lastDrag = -1e9;
  stage.addEventListener('pointerdown', e => {
    if(e.target.closest('button,a')) return;
    down = true; view.drag = true; lx = e.clientX;
    try { stage.setPointerCapture(e.pointerId); } catch(_) {}
    stage.classList.add('grabbing');
  });
  stage.addEventListener('pointermove', e => {
    if(e.pointerType === 'mouse'){ const r = stage.getBoundingClientRect(); view.nyT = ((e.clientY - r.top) / r.height - .5) * -.3; }
    if(!down) return;
    const a = (e.clientX - lx) * .009; lx = e.clientX; view.rot += a; view.spin = a; lastDrag = performance.now();
    userUntil = performance.now() + PAUSE_AFTER_USE * 1000;
  });
  const up = () => { if(!down) return; down = false; view.drag = false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', e => { if(e.pointerType === 'mouse') view.nyT = 0; });

  show(0);
  let last = 0;
  function loop(now){
    requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, .05) : .016; last = now;
    if(!view.visible && view.shown) return;
    if(document.hidden) return;
    if(pending >= 0 && now - swapT > 260){ show(pending); pending = -1; stage.classList.remove('swapping'); }
    const total = C.end + HOLD;
    if(t < total || !playing){ t += dt; }
    if(t <= C.end + .1) apply(C, t);
    else if(C.idle) C.idle(t - C.end);
    C.sparks.forEach(s => { if(!s.done && t >= s.t){ s.done = true; if(!RM) emit(s.p, s.n); } });
    /* night for products with lights */
    const nk = C.night !== null ? clamp01((t - C.night) / 1.1) : 0;
    lightsK += (nk - lightsK) * Math.min(1, dt * 4);
    stage.classList.toggle('night', lightsK > .5);
    hemi.intensity = lerp(.92, .2, lightsK); sun.intensity = lerp(1.25, .12, lightsK); rim.intensity = lerp(.55, .25, lightsK);
    ground.material.opacity = lerp(.4, .2, lightsK);
    C.lamps.forEach(l => {
      const k = RM ? 1 : clamp01((t - l.t) / .5) * (l.flicker && t - l.t < .45 ? (Math.random() > .4 ? 1 : .2) : 1);
      (l.mats || []).forEach(m => { m.emissiveIntensity = (l.peak || 2) * k; });
      (l.lights || []).forEach(x => { x.intensity = (l.li || 1) * k; });
      (l.glows || []).forEach(x => { x.visible = k > 0; x.material.opacity = (l.go || .9) * k; });
    });
    if(ui.bar) ui.bar.style.transform = `scaleX(${clamp01(t / total)})`;
    if(playing && t >= total && now > userUntil && pending < 0) go((cur + 1) % PRODUCTS.length);
    if(!view.drag){ view.spin *= Math.pow(.05, dt); view.rot += view.spin + (performance.now() - lastDrag > 1500 ? view.auto * dt : 0); }
    pivot.rotation.y = view.rot;
    view.ny += (view.nyT - view.ny) * Math.min(1, dt * 3);
    const d = dirV.clone().normalize(); d.y += view.ny; d.normalize().multiplyScalar(view.dist);
    cam.position.copy(center).add(d); cam.lookAt(center);
    sparkTick(dt);
    renderer.render(scene, cam);
    if(!view.shown){
      view.shown = true; stage.classList.add('live');
      const fb = document.getElementById('fabFallback'); if(fb) fb.hidden = true;
      if(ui.reb) ui.reb.hidden = false; if(ui.fr) ui.fr.hidden = !C.skins.length;
    }
  }
  requestAnimationFrame(loop);
  if(location.hostname === '127.0.0.1' || location.hostname === 'localhost'){
    /* for screenshots: __fab.show(i), __fab.at(seconds) */
    window.__fab = {view, show:i => { show(i); }, at:s => { t = s; apply(C, Math.min(s, C.end + .1)); if(s > C.end && C.idle) C.idle(s - C.end); lightsK = C.night !== null && s > C.night + 1.1 ? 1 : 0; }, pause:() => { playing = false; }, count:PRODUCTS.length};
  }
}

/* =====================================================================================
   The products
   ===================================================================================== */

/* 1. Industrial shed: columns, rafters, purlins, girts, bracing, roof and wall sheets */
function buildShed(c){
  const m = mats;
  const W = 7, Hb = .12, HE = 5.2, HA = 6.6, NB = 4, BAY = 4.5, L = NB * BAY, Z0 = -L / 2, CD = .34, CB = .22;
  c.center.set(0, 3.1, 0); c.R = 13.6;
  const roofTex = corrTex(false), wallTex = corrTex(true);
  const mRoof = M({color:0x9ba3a8, map:roofTex, roughness:.62, metalness:.28, side:T.DoubleSide});
  const mWall = M({color:0x7f898e, map:wallTex, roughness:.6, metalness:.3, side:T.DoubleSide});
  const slab = box(2 * W + 1.2, Hb, L + 1.2, m.slab); slab.position.y = Hb / 2; slab.castShadow = false; c.g.add(slab);
  const sl = Math.hypot(W, HA - HE), ang = Math.atan2(HA - HE, W);
  for(let k = 0; k <= NB; k++){
    const z = Z0 + k * BAY;
    [-1, 1].forEach(s => {
      const bp = box(.5, .04, .44, m.plate); bp.position.set(s * W, Hb + .02, z); c.add(bp, .05 * k, .35, 'pop');
      const col = ibeam(HE - Hb, CD, CB, m.frame); col.position.set(s * W, Hb, z); c.add(col, .3 + k * .18, .75, 'rise');
      const raf = ibeam(sl + .1, CD, CB, m.frame);
      raf.position.set(s * W, HE - .05, z); raf.rotation.z = s < 0 ? ang - Math.PI / 2 : Math.PI / 2 - ang;
      c.add(raf, 1.6 + k * .24, .85, 'drop');
    });
    c.spark(2.45 + k * .24, V(0, HA, z)); c.spark(2.45 + k * .24, V(-W, HE, z)); c.spark(2.45 + k * .24, V(W, HE, z));
  }
  const PL = L + .5;
  [-1, 1].forEach((s, si) => {
    const off = CD / 2 + .1;
    [.04, .27, .5, .73, .96].forEach((tt, j) => {
      const g = new T.Group(); const p = box(.07, .2, PL, m.purlin); p.position.z = PL / 2; g.add(p);
      g.position.set(s * (W - W * tt + Math.sin(ang) * off), HE + (HA - HE) * tt + Math.cos(ang) * off, Z0 - .25);
      g.rotation.z = s < 0 ? ang : -ang;
      c.add(g, 3.25 + (si * 5 + j) * .07, .7, 'slide');
    });
    [1.5, 2.9, 4.3].forEach((y, j) => {
      const g = new T.Group(); const p = box(.07, .18, PL, m.purlin); p.position.z = PL / 2; g.add(p);
      g.position.set(s * (W + CD / 2 + .05), y, Z0 - .25);
      c.add(g, 3.9 + (si * 3 + j) * .06, .6, 'slide');
    });
  });
  const rafterPt = (s, tt, z) => V(s * W * (1 - tt), HE + (HA - HE) * tt + CD / 2 + .02, z);
  let bi = 0;
  [0, NB - 1].forEach(b => {
    const za = Z0 + b * BAY, zb = za + BAY;
    [-1, 1].forEach(s => {
      c.add(rod(rafterPt(s, .08, za), rafterPt(s, .92, zb), .028, m.brace), 4.4 + bi * .05, .35, 'pop');
      c.add(rod(rafterPt(s, .92, za), rafterPt(s, .08, zb), .028, m.brace), 4.4 + bi * .05, .35, 'pop'); bi++;
      const x = s * (W + .02);
      c.add(rod(V(x, .4, za), V(x, HE - .3, zb), .028, m.brace), 4.4 + bi * .05, .35, 'pop');
      c.add(rod(V(x, HE - .3, za), V(x, .4, zb), .028, m.brace), 4.4 + bi * .05, .35, 'pop'); bi++;
    });
  });
  [-1, 1].forEach(s => {
    for(let b = 0; b < NB; b++){
      if(s > 0 && b >= 2) continue;
      const g = new T.Group();
      const geo = new T.PlaneGeometry(sl + .45, BAY); geo.rotateX(-Math.PI / 2);
      const me = new T.Mesh(geo, mRoof); me.castShadow = true; me.receiveShadow = true; g.add(me);
      const off = CD / 2 + .21;
      g.position.set(s * (W / 2 + Math.sin(ang) * off + Math.cos(ang) * .12), (HE + HA) / 2 + Math.cos(ang) * off - Math.sin(ang) * .12, Z0 + b * BAY + BAY / 2);
      g.rotation.z = s < 0 ? ang : -ang;
      c.add(g, 4.9 + (s < 0 ? b : 4 + b) * .14, .7, 'drop', {h:2.2}); c.skins.push(g);
    }
  });
  mRoof.map.repeat.set(1, BAY / .22);
  for(let b = 1; b < NB; b++){
    const geo = new T.PlaneGeometry(BAY, HE - .5); geo.rotateY(Math.PI / 2);
    const me = new T.Mesh(geo, mWall); me.castShadow = true; me.receiveShadow = true;
    const g = new T.Group(); g.add(me); me.position.y = (HE - .5) / 2;
    g.position.set(-(W + CD / 2 + .14), Hb + .1, Z0 + b * BAY + BAY / 2);
    c.add(g, 5.7 + b * .12, .6, 'rise'); c.skins.push(g);
  }
  mWall.map.repeat.set(BAY / .25, 1);
  const ridge = box(.6, .06, L + .5, m.purlin); ridge.position.set(0, HA + CD / 2 + .26, 0);
  c.add(ridge, 6.2, .5, 'slide'); c.skins.push(ridge);
}

/* 2. Mezzanine floor: columns, main beams, joists, chequered deck, handrail and a stair */
function buildMezzanine(c){
  const m = mats, H = 3.2, xs = [-5, 0, 5], zs = [-3, 3];
  c.center.set(.6, 1.9, .4); c.R = 8.6;
  const slab = box(13.5, .1, 9, m.slab); slab.position.y = .05; slab.castShadow = false; c.g.add(slab);
  let i = 0;
  xs.forEach(x => zs.forEach(z => {
    const bp = box(.42, .04, .42, m.plate); bp.position.set(x, .12, z); c.add(bp, i * .06, .3, 'pop');
    const col = box(.22, H - .12, .22, m.frame); col.geometry.translate(0, (H - .12) / 2, 0); col.position.set(x, .12, z);
    c.add(col, .35 + i * .1, .6, 'rise'); i++;
  }));
  zs.forEach((z, k) => {
    const b = ibeam(10.4, .3, .16, m.frame); b.rotation.z = -Math.PI / 2; b.position.set(-5.2, H + .15, z);
    c.add(b, 1.2 + k * .25, .7, 'drop', {h:2.5});
    xs.forEach(x => c.spark(1.9 + k * .25, V(x, H + .1, z), 20));
  });
  for(let j = 0; j <= 8; j++){
    const x = -5 + j * 1.25;
    const jb = ibeam(6.2, .2, .1, m.frame); jb.rotation.x = Math.PI / 2; jb.position.set(x, H + .38, -3.1);
    c.add(jb, 2 + j * .08, .5, 'slide');
  }
  [[-2.5, 'a'], [2.5, 'b']].forEach(([x], k) => {
    [-1.5, 1.5].forEach((z, q) => {
      const p = box(5, .06, 3, m.deck); p.position.set(x, H + .51, z);
      c.add(p, 2.9 + (k * 2 + q) * .16, .55, 'drop', {h:1.6});
    });
  });
  /* handrail along the front and the far side */
  const postT = 3.8, railY = H + 1.5;
  for(let j = 0; j <= 8; j++){
    const x = -5 + j * 1.25;
    if(x > 3.6) continue;
    const p = box(.05, 1, .05, m.galv); p.geometry.translate(0, .5, 0); p.position.set(x, H + .54, 3); c.add(p, postT + j * .05, .3, 'rise');
  }
  [[railY, .06], [H + 1.02, .04]].forEach(([y, r], k) => {
    const rail = box(8.7, r, r, m.galv); rail.geometry.translate(4.35, 0, 0); rail.position.set(-5, y, 3); c.add(rail, 4.3 + k * .1, .6, 'slidex');
  });
  for(let j = 0; j <= 4; j++){ const p = box(.05, 1, .05, m.galv); p.geometry.translate(0, .5, 0); p.position.set(-5, H + .54, -3 + j * 1.5); c.add(p, postT + .2 + j * .05, .3, 'rise'); }
  const sr = box(.06, .06, 6, m.galv); sr.geometry.translate(0, 0, 3); sr.position.set(-5, railY, -3); c.add(sr, 4.5, .6, 'slide');
  /* straight stair along the front, rising toward +x */
  const run = 4.4, x0 = 4.4 - run, steps = 14, z = 3.65;
  const len = Math.hypot(run, H + .5), a = Math.atan2(H + .5, run);
  [-.5, .5].forEach((o, k) => {
    const s = box(len, .22, .06, m.frame); s.geometry.translate(len / 2, 0, 0);
    s.position.set(x0, .15, z + o * .95); s.rotation.z = a; c.add(s, 4.8 + k * .1, .6, 'slidex');
  });
  for(let j = 1; j <= steps; j++){
    const tr = box(run / steps + .04, .05, .92, m.deck); tr.position.set(x0 + j * run / steps, .15 + j * (H + .4) / steps, z);
    c.add(tr, 5.3 + j * .05, .3, 'pop');
  }
  /* storage racks under the deck */
  [[-3.4, -1.6], [-1.2, -1.6]].forEach(([x, zz], k) => {
    const r = box(1.6, 1.4, 1.1, M({color:k ? 0xd29a3d : 0x5c7da8, roughness:.8})); r.position.set(x, .8, zz); c.add(r, 6.2 + k * .15, .5, 'pop');
  });
}

/* 3. MS & SS fabrication: stainless tank on an MS stand with a cage ladder, plus an SS work table */
function buildTank(c){
  const m = mats, S = 1.2, HL = 2.2, TR = 1.25, TH = 2.4;
  c.center.set(.9, 2.6, .2); c.R = 5.4; c.elev = .38;
  const slab = box(7.5, .1, 5.5, m.slab); slab.position.set(.8, .05, 0); slab.castShadow = false; c.g.add(slab);
  let i = 0;
  [[-S, -S], [S, -S], [S, S], [-S, S]].forEach(([x, z]) => {
    const bp = box(.36, .04, .36, m.plate); bp.position.set(x, .12, z); c.add(bp, i * .06, .3, 'pop');
    const leg = box(.16, HL, .16, m.frame); leg.geometry.translate(0, HL / 2, 0); leg.position.set(x, .12, z); c.add(leg, .3 + i * .12, .55, 'rise'); i++;
  });
  [[0, -S, 2 * S + .16, .16], [0, S, 2 * S + .16, .16]].forEach(([x, z, w], k) => { const b = box(w, .16, .16, m.frame); b.position.set(x, HL + .2, z); c.add(b, 1 + k * .12, .5, 'drop', {h:1.5}); });
  [-S, S].forEach((x, k) => { const b = box(.16, .16, 2 * S + .16, m.frame); b.position.set(x, HL + .2, 0); c.add(b, 1.25 + k * .12, .5, 'drop', {h:1.5}); c.spark(1.75 + k * .12, V(x, HL + .2, -S)); c.spark(1.75 + k * .12, V(x, HL + .2, S)); });
  [[-S, -S, S, -S], [-S, S, S, S], [-S, -S, -S, S], [S, -S, S, S]].forEach(([x1, z1, x2, z2], k) => {
    c.add(rod(V(x1, .5, z1), V(x2, HL - .1, z2), .025, m.brace), 1.9 + k * .06, .3, 'pop');
    c.add(rod(V(x1, HL - .1, z1), V(x2, .5, z2), .025, m.brace), 1.9 + k * .06, .3, 'pop');
  });
  const base = HL + .28;
  const dish = cyl(TR, TR * .35, .45, m.ss, 32); dish.position.set(0, base + .22, 0); c.add(dish, 2.3, .45, 'pop');
  const shell = cyl(TR, TR, TH, m.ss, 40); shell.geometry.translate(0, TH / 2, 0); shell.position.set(0, base + .45, 0);
  m.ss.map.repeat.set(6, 1); c.add(shell, 2.7, 1.1, 'rise');
  [.55, 1.45, 2.25].forEach((y, k) => { const ring = new T.Mesh(new T.TorusGeometry(TR + .015, .03, 6, 48), m.galv); ring.rotation.x = Math.PI / 2; ring.position.set(0, base + .45 + y, 0); c.add(ring, 3.5 + k * .1, .3, 'pop'); });
  const top = cyl(.25, TR, .55, m.ss, 32); top.position.set(0, base + .45 + TH + .27, 0); c.add(top, 3.9, .5, 'drop', {h:1.8});
  const man = cyl(.24, .24, .14, m.galv, 20); man.position.set(0, base + .45 + TH + .6, 0); c.add(man, 4.4, .3, 'pop');
  [[.95, .6, 0], [0, 1.9, .95]].forEach(([x, y, z], k) => {
    const n = cyl(.07, .07, .45, m.ss, 12); n.rotation.z = x ? Math.PI / 2 : 0; n.rotation.x = z ? Math.PI / 2 : 0;
    n.position.set(x ? TR + .15 : 0, base + .45 + y, z ? TR + .15 : 0); c.add(n, 4.55 + k * .1, .3, 'pop');
  });
  /* cage ladder on the -x side */
  const lx = -TR - .35, ly0 = .12, ly1 = base + .45 + TH + .3;
  [-.22, .22].forEach((z, k) => { const r = box(.05, ly1 - ly0, .05, m.galv); r.geometry.translate(0, (ly1 - ly0) / 2, 0); r.position.set(lx, ly0, z); c.add(r, 4.8 + k * .08, .6, 'rise'); });
  for(let y = ly0 + .3, k = 0; y < ly1; y += .3, k++){ const rg = box(.03, .03, .44, m.galv); rg.position.set(lx, y, 0); c.add(rg, 5.1 + k * .03, .2, 'pop'); }
  for(let y = base + .6, k = 0; y < ly1; y += .6, k++){
    const hoop = new T.Mesh(new T.TorusGeometry(.38, .02, 5, 24, Math.PI), m.galv); hoop.rotation.x = Math.PI / 2; hoop.rotation.z = Math.PI / 2;
    hoop.position.set(lx - .02, y, 0); c.add(hoop, 5.4 + k * .06, .3, 'pop');
  }
  /* SS work table */
  const tx = 3.4, tz = .2, th = .9;
  [[-.8, -.4], [.8, -.4], [.8, .4], [-.8, .4]].forEach(([x, z], k) => { const l = box(.05, th, .05, m.ss); l.geometry.translate(0, th / 2, 0); l.position.set(tx + x, .1, tz + z); c.add(l, 5.6 + k * .05, .35, 'rise'); });
  const ttop = box(1.8, .04, 1, m.ss); ttop.position.set(tx, .1 + th, tz); c.add(ttop, 6, .45, 'drop', {h:1});
  const shelf = box(1.65, .03, .85, m.ss); shelf.position.set(tx, .35, tz); c.add(shelf, 6.2, .35, 'pop');
}

/* 4. Sliding gate between two pillars, with railings on the compound wall; then it opens */
function buildGate(c){
  const m = mats, GW = 6.4, GH = 2.0, PX = 3.55;
  c.center.set(.3, 1.3, 0); c.R = 7; c.elev = .32;
  const road = box(16, .04, 6, m.asphalt); road.position.set(0, .02, 3); road.receiveShadow = true; road.castShadow = false; c.g.add(road);
  [-PX, PX].forEach((x, k) => {
    const p = box(.6, 2.5, .6, m.concrete); p.geometry.translate(0, 1.25, 0); p.position.set(x, 0, 0); c.add(p, k * .15, .6, 'rise');
    const cap = box(.75, .12, .75, m.white); cap.position.set(x, 2.56, 0); c.add(cap, .7 + k * .1, .3, 'pop');
    const lamp = box(.22, .22, .22, M({color:0xfff3df, emissive:0xffc27a, emissiveIntensity:0, roughness:.3})); lamp.position.set(x, 2.75, 0); c.add(lamp, .8, .3, 'pop');
  });
  /* compound wall with MS railing */
  [-1, 1].forEach((s, k) => {
    const wall = box(4.2, .9, .3, m.concrete); wall.geometry.translate(s * 2.1, .45, 0); wall.position.set(s * (PX + .3), 0, 0); c.add(wall, .3 + k * .1, .5, 'rise');
    const rail = box(4.2, .05, .05, m.frame); rail.geometry.translate(s * 2.1, 0, 0);
    [1.0, 1.8].forEach((y, q) => { const r = rail.clone(); r.position.set(s * (PX + .3), y, 0); c.add(r, 2.6 + q * .1 + k * .05, .5, 'slidex'); });
    for(let j = 0; j < 17; j++){ const b = box(.025, .85, .025, m.frame); b.geometry.translate(0, .425, 0); b.position.set(s * (PX + .45 + j * .24), .95, 0); c.add(b, 2.9 + j * .025 + k * .05, .25, 'rise'); }
  });
  /* the gate on its track */
  const track = box(GW * 2 + .6, .04, .08, m.galv); track.position.set(GW / 2, .05, .55); c.add(track, .9, .6, 'slidex');
  const gate = new T.Group(); gate.position.set(0, 0, .55); c.g.add(gate);
  const fr = (w, h, x, y) => { const b = box(w, h, .07, m.frame); b.position.set(x, y, 0); return b; };
  const gp = [];
  [[GW, .09, 0, .22], [GW, .09, 0, GH], [.09, GH - .13, -GW / 2, (GH + .22) / 2], [.09, GH - .13, GW / 2, (GH + .22) / 2], [GW, .06, 0, 1.15]].forEach(([w, h, x, y], k) => { const b = fr(w, h, x, y); gate.add(b); gp.push({o:b, t0:1.4 + k * .12, d:.45, kind:'pop'}); });
  for(let j = 1; j < 40; j++){
    const x = -GW / 2 + j * GW / 40;
    const b = box(.025, GH - .2, .025, m.frame); b.geometry.translate(0, (GH - .2) / 2, 0); b.position.set(x, .26, 0); gate.add(b);
    gp.push({o:b, t0:2.1 + j * .022, d:.25, kind:'rise'});
    if(j % 2 === 0){ const tip = new T.Mesh(new T.ConeGeometry(.04, .14, 4), m.frame); tip.position.set(x, GH + .11, 0); tip.castShadow = true; gate.add(tip); gp.push({o:tip, t0:3.1 + j * .01, d:.2, kind:'pop'}); }
  }
  const band = box(GW - .2, .32, .03, M({color:0x0a6ebd, roughness:.5, metalness:.3})); band.position.set(0, 1.55, .02); gate.add(band); gp.push({o:band, t0:3.4, d:.4, kind:'slidex'});
  [-2.6, 2.6].forEach(x => { const w = cyl(.09, .09, .05, m.dark, 12); w.rotation.x = Math.PI / 2; w.position.set(x, .12, 0); gate.add(w); gp.push({o:w, t0:1.3, d:.3, kind:'pop'}); });
  gp.forEach(p => { p.by = p.o.position.y; c.parts.push(p); c.end = Math.max(c.end, p.t0 + p.d); });
  c.at(0, .01, () => { gate.position.x = 0; });
  c.spark(1.9, V(-GW / 2, GH, .55)); c.spark(1.9, V(GW / 2, GH, .55)); c.spark(2.05, V(-GW / 2, .22, .55));
  /* slides open and closed once it is finished */
  c.idle = s => { const k = clamp01((s - .4) / 1.6), back = clamp01((s - 2.9) / 1.4); gate.position.x = (eInOut(k) - eInOut(back)) * (GW - .9); };
}

/* 5. Spiral staircase: centre column, treads climbing round it, balusters, helical handrail */
function buildSpiral(c){
  const m = mats, N = 16, rise = .24, Rr = 1.1, turn = Math.PI * 2 * 1.25;
  c.center.set(0, 2.25, 0); c.R = 3.7; c.elev = .3;
  const pad = box(3.4, .08, 3.4, m.slab); pad.position.y = .04; pad.castShadow = false; c.g.add(pad);
  const bp = box(.5, .04, .5, m.plate); bp.position.y = .1; c.add(bp, 0, .3, 'pop');
  const col = cyl(.085, .085, N * rise + 1.2, m.frame, 16); col.geometry.translate(0, (N * rise + 1.2) / 2, 0); col.position.y = .1; c.add(col, .3, .9, 'rise');
  const step = turn / N, rail = [];
  for(let i = 0; i < N; i++){
    const a = i * step, y = .1 + (i + 1) * rise;
    const tr = new T.Mesh(new T.CylinderGeometry(Rr, Rr, .05, 16, 1, false, 0, step * 1.08), m.deck); tr.castShadow = true; tr.receiveShadow = true;
    tr.rotation.y = a; tr.position.y = y; c.add(tr, 1.1 + i * .12, .35, 'pop');
    const bx = Math.sin(a + step * .5) * (Rr - .06), bz = Math.cos(a + step * .5) * (Rr - .06);
    const bal = box(.03, .95, .03, m.galv); bal.geometry.translate(0, .475, 0); bal.position.set(bx, y + .02, bz); c.add(bal, 1.25 + i * .12, .3, 'rise');
    rail.push(V(bx, y + .97, bz));
    if(i % 4 === 1) c.spark(1.45 + i * .12, V(Math.sin(a) * .1, y, Math.cos(a) * .1), 14);
  }
  rail.push(V(Math.sin(N * step) * (Rr - .06), .1 + N * rise + .97, Math.cos(N * step) * (Rr - .06)));
  const hr = tube(rail, .035, m.frame); c.add(hr, 3.2, 1.6, 'draw');
  /* landing at the top */
  const la = N * step, ly = .1 + N * rise + .05;
  const land = box(1.3, .06, 1.3, m.deck); land.position.set(Math.sin(la) * .65, ly, Math.cos(la) * .65); land.rotation.y = la; c.add(land, 3.3, .45, 'drop', {h:1.4});
}

/* 6. Arched parking canopy: columns, curved rafters, purlins, curved sheets, a car underneath */
function buildCanopy(c){
  const m = mats, SPAN = 8, H = 3, RISE = 1.1, NB = 3, BAY = 3.4, L = NB * BAY, Z0 = -L / 2;
  c.center.set(0, 1.9, 0); c.R = 7.8;
  const slab = box(SPAN + 2.4, .08, L + 2.4, m.asphalt); slab.position.y = .04; slab.castShadow = false; c.g.add(slab);
  const Rad = (SPAN * SPAN / 4 + RISE * RISE) / (2 * RISE), cy0 = H + RISE - Rad, half = Math.asin((SPAN / 2) / Rad);
  const arcPts = n => { const a = []; for(let i = 0; i <= n; i++){ const th = -half + 2 * half * i / n; a.push([Math.sin(th) * Rad, cy0 + Math.cos(th) * Rad]); } return a; };
  for(let k = 0; k <= NB; k++){
    const z = Z0 + k * BAY;
    [-1, 1].forEach((s, q) => {
      const bp = box(.4, .04, .4, m.plate); bp.position.set(s * SPAN / 2, .1, z); c.add(bp, k * .08, .3, 'pop');
      const col = box(.2, H - .1, .2, m.frame); col.geometry.translate(0, (H - .1) / 2, 0); col.position.set(s * SPAN / 2, .1, z); c.add(col, .3 + k * .14 + q * .05, .6, 'rise');
    });
    const arc = tube(arcPts(16).map(([x, y]) => V(x, y + .05, z)), .1, m.frame); c.add(arc, 1.3 + k * .2, .7, 'draw');
    c.spark(1.9 + k * .2, V(-SPAN / 2, H, z)); c.spark(1.9 + k * .2, V(SPAN / 2, H, z));
  }
  arcPts(6).forEach(([x, y], j) => { const p = box(.08, .12, L + .4, m.purlin); p.position.set(x, y + .2, 0); c.add(p, 2.4 + j * .08, .55, 'slide'); });
  const sheetTex = corrTex(true, '#e9eef4', '#8a97a6');
  const mSheet = M({color:0x6f8fb3, map:sheetTex, roughness:.5, metalness:.35, side:T.DoubleSide});
  sheetTex.repeat.set(26, 1);
  for(let b = 0; b < NB; b++){
    const geo = new T.CylinderGeometry(Rad + .3, Rad + .3, BAY + .1, 40, 1, true, -half - .02, 2 * half + .04);
    geo.rotateX(-Math.PI / 2);
    const sh = new T.Mesh(geo, mSheet); sh.castShadow = true; sh.receiveShadow = true;
    const g = new T.Group(); g.add(sh); g.position.set(0, cy0, Z0 + b * BAY + BAY / 2);
    c.add(g, 3.3 + b * .25, .7, 'drop', {h:2}); c.skins.push(g);
  }
  /* a car parked underneath */
  const car = new T.Group();
  const paint = M({color:0xb7322c, roughness:.35, metalness:.5});
  const body = box(1.8, .55, 4.2, paint); body.position.y = .55; car.add(body);
  const cab = box(1.6, .5, 2.2, paint); cab.position.set(0, 1.05, -.2); car.add(cab);
  const win = box(1.62, .38, 2.0, m.glass); win.position.set(0, 1.07, -.2); car.add(win);
  [[-.85, 1.35], [.85, 1.35], [-.85, -1.35], [.85, -1.35]].forEach(([x, z]) => { const w = cyl(.33, .33, .22, m.tyre, 16); w.rotation.z = Math.PI / 2; w.position.set(x, .33, z); car.add(w); });
  car.position.set(-1.6, 0, 0);
  c.add(car, 4.6, 1.2, 'in', {dz:9});
}

/* 7. Street light poles along a road; they switch on at dusk */
function buildStreetPoles(c){
  const m = mats, PH = 8, xs = [-8, 0, 8], pz = -3.7;
  c.center.set(0, 3.3, -.6); c.R = 11.5; c.elev = .34;
  const road = box(26, .04, 6.4, m.asphalt); road.position.set(0, .02, 0); road.castShadow = false; c.g.add(road);
  const walk = box(26, .14, 1.6, m.concrete); walk.position.set(0, .07, -4); walk.castShadow = false; c.g.add(walk);
  for(let i = -6; i <= 6; i++){ const dash = box(1.2, .01, .12, m.white); dash.position.set(i * 2, .05, 0); dash.castShadow = false; c.g.add(dash); }
  const lampMats = [], lights = [], glows = [];
  xs.forEach((x, i) => {
    const f = box(.7, .25, .7, m.concrete); f.position.set(x, .2, pz); c.add(f, i * .15, .3, 'pop');
    const bpl = box(.42, .04, .42, m.plate); bpl.position.set(x, .35, pz); c.add(bpl, .25 + i * .15, .3, 'pop');
    const pole = cyl(.075, .15, PH, m.galv, 8); pole.geometry.translate(0, PH / 2, 0); pole.position.set(x, .36, pz); c.add(pole, .6 + i * .25, .9, 'rise');
    const arm = tube([V(x, PH + .1, pz), V(x, PH + .45, pz + .6), V(x, PH + .55, pz + 1.6)], .045, m.galv); c.add(arm, 1.8 + i * .2, .6, 'draw');
    const lm = M({color:0xfff3df, emissive:0xffd9a0, emissiveIntensity:0, roughness:.3}); lampMats.push(lm);
    const head = new T.Group();
    const body = box(.32, .1, .78, m.dark); head.add(body);
    const lens = box(.26, .02, .66, lm); lens.position.y = -.06; head.add(lens);
    head.position.set(x, PH + .5, pz + 1.95); head.rotation.x = -.08; c.add(head, 2.4 + i * .2, .4, 'pop');
    c.spark(2.6 + i * .2, V(x, PH + .5, pz + 1.7), 16);
    const pl = new T.PointLight(0xffc98a, 0, 11, 2); pl.position.set(x, PH - .4, pz + 2); c.g.add(pl); lights.push(pl);
    const pool = new T.Mesh(new T.PlaneGeometry(8.5, 8.5), new T.MeshBasicMaterial({map:glowTex, transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending}));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, .06, pz + 2.4); pool.visible = false; c.g.add(pool); glows.push(pool);
    const cone = new T.Mesh(new T.ConeGeometry(2.6, PH - .1, 24, 1, true), new T.MeshBasicMaterial({color:0xffd9a0, transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide}));
    cone.position.set(x, (PH + .45) / 2, pz + 2.1); cone.visible = false; c.g.add(cone);
    c.lamp(4.4 + i * .45, {mats:[lm], peak:2.4, lights:[pl], li:1.6, glows:[pool], go:.75, flicker:true});
    c.lamp(4.4 + i * .45, {glows:[cone], go:.08});
  });
}

/* 8. High mast: tapered sections stacked, lantern ring winched to the top, floodlights on */
function buildHighMast(c){
  const m = mats, H = 20, N = 8;
  c.center.set(0, 10.4, 0); c.R = 12.2; c.elev = .12;
  const pad = box(5, .3, 5, m.concrete); pad.position.y = .15; pad.castShadow = false; c.g.add(pad);
  const bp = box(1.5, .06, 1.5, m.plate); bp.position.y = .33; c.add(bp, 0, .35, 'pop');
  for(let a = 0; a < 8; a++){ const b = cyl(.04, .04, .22, m.galv, 6); b.position.set(Math.cos(a * Math.PI / 4) * .62, .42, Math.sin(a * Math.PI / 4) * .62); c.add(b, .2 + a * .03, .2, 'pop'); }
  const secs = [[.42, .33, 7], [.33, .25, 7], [.25, .17, 6]];
  let y = .36;
  secs.forEach(([rb, rt, h], i) => {
    const s = cyl(rt, rb, h + .25, m.galv, 12); s.position.set(0, y + (h + .25) / 2, 0); c.add(s, .6 + i * .75, .7, 'drop', {h:6});
    c.spark(1.25 + i * .75, V(0, y + h, 0), 22);
    y += h;
  });
  const door = box(.05, .7, .3, m.dark); door.position.set(.42, 1.2, 0); c.add(door, 2.8, .3, 'pop');
  /* lantern ring with floodlights */
  const ring = new T.Group(); c.g.add(ring);
  const tor = new T.Mesh(new T.TorusGeometry(1.15, .07, 8, 40), m.frame); tor.rotation.x = Math.PI / 2; tor.castShadow = true; ring.add(tor);
  const mats8 = [];
  for(let i = 0; i < N; i++){
    const a = i * Math.PI * 2 / N;
    const fm = M({color:0xfff3df, emissive:0xfff0d0, emissiveIntensity:0, roughness:.3}); mats8.push(fm);
    const f = new T.Group();
    const body = box(.55, .42, .2, m.dark); f.add(body);
    const lens = box(.47, .34, .02, fm); lens.position.z = .11; f.add(lens);
    f.position.set(Math.cos(a) * 1.3, -.15, Math.sin(a) * 1.3); f.lookAt(Math.cos(a) * 6, -9, Math.sin(a) * 6);
    ring.add(f);
  }
  const top = cyl(.3, .3, .5, m.dark, 12); top.position.y = .35; ring.add(top);
  ring.visible = false;
  const ringTop = y - .6;
  c.at(3.2, 3, (k) => { ring.visible = k > 0; ring.position.y = lerp(1.4, ringTop, eInOut(k)); ring.rotation.y = k * .6; });
  c.at(3.2, .4, (k) => { ring.scale.setScalar(Math.max(1e-3, eBack(k))); });
  const lights = [], glows = [];
  [0, 2, 4, 6].forEach(i => {
    const a = i * Math.PI * 2 / N;
    const sl = new T.PointLight(0xfff0d0, 0, 26, 2); sl.position.set(Math.cos(a) * 5, ringTop - 6, Math.sin(a) * 5); c.g.add(sl); lights.push(sl);
  });
  const pool = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshBasicMaterial({map:glowTex, transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending}));
  pool.rotation.x = -Math.PI / 2; pool.position.y = .32; pool.visible = false; c.g.add(pool); glows.push(pool);
  const beam = new T.Mesh(new T.ConeGeometry(7, ringTop, 32, 1, true), new T.MeshBasicMaterial({color:0xfff0d0, transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide}));
  beam.position.y = ringTop / 2; beam.visible = false; c.g.add(beam);
  c.lamp(6.9, {mats:mats8, peak:2.8, lights, li:2.2, glows:[pool], go:.85, flicker:true});
  c.lamp(6.9, {glows:[beam], go:.07});
}

/* 9. ACP cladding and a sign board on a two-storey front */
function buildACP(c){
  const m = mats, W = 10, H = 6.2, D = 5;
  c.center.set(0, 3.1, .6); c.R = 7.8; c.elev = .3;
  const slab = box(W + 3, .1, D + 4, m.slab); slab.position.set(0, .05, 1); slab.castShadow = false; c.g.add(slab);
  const bld = box(W, H, D, m.concrete); bld.geometry.translate(0, H / 2, 0); bld.position.set(0, .1, -D / 2); c.add(bld, 0, .8, 'rise');
  const shop = box(W - 1.2, 2.3, .08, m.glass); shop.position.set(0, 1.3, .06); c.add(shop, .8, .4, 'pop');
  for(let i = 0; i <= 6; i++){ const mu = box(.06, 2.3, .1, m.dark); mu.position.set(-(W - 1.2) / 2 + i * (W - 1.2) / 6, 1.3, .08); c.add(mu, .9 + i * .03, .3, 'rise'); }
  /* MS sub-frame on the facade */
  const fz = .22;
  for(let i = 0; i <= 5; i++){ const v = box(.06, H - 2.5, .06, m.frame); v.geometry.translate(0, (H - 2.5) / 2, 0); v.position.set(-W / 2 + i * W / 5, 2.55, fz); c.add(v, 1.3 + i * .07, .45, 'rise'); }
  [2.6, 3.9, 5.2, H + .05].forEach((y, i) => { const h = box(W, .06, .06, m.frame); h.geometry.translate(W / 2, 0, 0); h.position.set(-W / 2, y, fz); c.add(h, 1.8 + i * .08, .5, 'slidex'); c.spark(2 + i * .08, V(-W / 2, y, fz), 10); });
  /* ACP panels: silver field with a navy band, 4 mm grooves between them */
  const silver = M({color:0xd2d7db, roughness:.35, metalness:.55}), navy = M({color:0x153463, roughness:.35, metalness:.45});
  const cols = 5, rows = 3, pw = W / cols, ph = (H - 2.5) / rows;
  for(let r = 0; r < rows; r++) for(let q = 0; q < cols; q++){
    const p = box(pw - .05, ph - .05, .04, r === 2 ? navy : silver);
    p.position.set(-W / 2 + pw * (q + .5), 2.55 + ph * (r + .5), fz + .06);
    c.add(p, 2.6 + (r * cols + q) * .09, .4, 'pop'); c.skins.push(p);
  }
  /* sign board on the navy band */
  const signTex = textTex((g, w, h) => {
    g.fillStyle = '#153463'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.font = '900 150px Archivo, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('METALLIX', w / 2, h / 2 + 6);
  }, 1024, 200);
  const sm = M({color:0xffffff, map:signTex, emissive:0xffffff, emissiveMap:signTex, emissiveIntensity:0, roughness:.4});
  const sign = box(6.4, 1.2, .1, sm); sign.position.set(0, 2.55 + ph * 2.5, fz + .16); c.add(sign, 4.3, .7, 'drop', {h:2.2});
  c.at(5, .8, k => { sm.emissiveIntensity = .55 * k; });
  /* canopy over the entrance */
  const can = box(4.2, .1, 1.2, navy); can.position.set(0, 2.45, .75); c.add(can, 4.9, .4, 'slidex');
}

/* 10. LED glow sign: MS frame, aluminium sides, LED strips, printed face; lights up at night */
function buildLightBox(c){
  const m = mats, W = 4, H = 1.2, D = .3, Y = 3.2;
  c.center.set(.4, 2.6, .5); c.R = 4.6; c.elev = .26;
  const slab = box(7, .1, 4, m.slab); slab.position.set(0, .05, 1); slab.castShadow = false; c.g.add(slab);
  const wall = box(6, 4.6, .3, m.concrete); wall.geometry.translate(0, 2.3, 0); wall.position.set(0, .1, -.15); c.add(wall, 0, .6, 'rise');
  const door = box(1.4, 2.3, .05, m.glass); door.position.set(-1.4, 1.25, .03); c.add(door, .5, .3, 'pop');
  const z0 = D / 2 + .05;
  const edges = [[W, .05, 0, H / 2], [W, .05, 0, -H / 2], [.05, H, -W / 2, 0], [.05, H, W / 2, 0], [.04, H, -W / 6, 0], [.04, H, W / 6, 0]];
  edges.forEach(([w, h, x, y], k) => {
    [-D / 2, D / 2].forEach((dz, q) => { const b = box(w, h, .05, m.frame); b.position.set(x, Y + y, z0 + dz); c.add(b, .8 + k * .1 + q * .05, .4, w > h ? 'slidex' : 'rise'); });
  });
  c.spark(1.5, V(-W / 2, Y + H / 2, z0)); c.spark(1.6, V(W / 2, Y - H / 2, z0));
  const alu = M({color:0xb9c0c4, roughness:.35, metalness:.6});
  [[W, .02, D, 0, H / 2 + .02], [W, .02, D, 0, -H / 2 - .02], [.02, H, D, -W / 2 - .02, 0], [.02, H, D, W / 2 + .02, 0]].forEach(([w, h, d, x, y], k) => {
    const s = box(w, h, d, alu); s.position.set(x, Y + y, z0); c.add(s, 2 + k * .1, .4, 'pop');
  });
  const ledM = M({color:0xffffff, emissive:0xffffff, emissiveIntensity:0, roughness:.3});
  for(let i = 0; i < 5; i++){ const strip = box(W - .2, .03, .02, ledM); strip.position.set(0, Y - H / 2 + .15 + i * (H - .3) / 4, z0 - D / 2 + .05); c.add(strip, 2.5 + i * .1, .4, 'slidex'); }
  const faceTex = textTex((g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#153463'); gr.addColorStop(1, '#0a6ebd');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 120px Archivo, "Arial Narrow", sans-serif'; g.fillText('METALLIX', w / 2, h * .42);
    g.font = '600 44px Barlow, Arial, sans-serif'; g.fillText('STEEL FABRICATION', w / 2, h * .8);
  }, 1024, 300);
  const face = M({color:0xffffff, map:faceTex, emissive:0xffffff, emissiveMap:faceTex, emissiveIntensity:0, roughness:.45});
  const fp = box(W, H, .02, face); fp.position.set(0, Y, z0 + D / 2 + .02); c.add(fp, 3.1, .7, 'drop', {h:1.4});
  /* round blade sign at the side */
  const bladeTex = textTex((g, w, h) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#153463'; g.font = '900 150px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MX', w / 2, h / 2 + 6); }, 256, 256);
  const bm = M({color:0xffffff, map:bladeTex, emissive:0xffffff, emissiveMap:bladeTex, emissiveIntensity:0, roughness:.4, transparent:true});
  const blade = cyl(.55, .55, .22, bm, 32); blade.rotation.z = Math.PI / 2; blade.rotation.y = Math.PI / 2; blade.position.set(2.7, 2, .65);
  const br = box(.05, .05, .7, m.frame); br.position.set(2.7, 2.6, .35); c.add(br, 3.6, .3, 'slide');
  c.add(blade, 3.8, .5, 'pop');
  const halo = new T.Mesh(new T.PlaneGeometry(W * 2, H * 3.2), new T.MeshBasicMaterial({map:glowTex, transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending}));
  halo.position.set(0, Y, z0 + D / 2 + .06); halo.visible = false; c.g.add(halo);
  const pl = new T.PointLight(0xbfd8ff, 0, 7, 2); pl.position.set(0, Y - .5, 1.6); c.g.add(pl);
  c.lamp(5.4, {mats:[face, bm], peak:1.5, lights:[pl], li:1.4, glows:[halo], go:.5, flicker:true});
  c.lamp(5.4, {mats:[ledM], peak:2});
}

/* 11. Container office: base frame, corner posts, corrugated walls, door, windows, AC, steps */
function buildCabin(c){
  const m = mats, L = 6.06, W = 2.44, H = 2.6, B = .3;
  c.center.set(0, 1.45, .3); c.R = 5.4; c.elev = .38;
  const pad = box(L + 2.4, .08, W + 2.4, m.slab); pad.position.y = .04; pad.castShadow = false; c.g.add(pad);
  [-L / 2 + .3, L / 2 - .3].forEach((x, k) => { [-W / 2 + .3, W / 2 - .3].forEach((z, q) => { const p = box(.4, .3, .4, m.concrete); p.position.set(x, .23, z); c.add(p, (k * 2 + q) * .05, .25, 'pop'); }); });
  const y0 = .38;
  [[L, .15, .12, 0, -W / 2], [L, .15, .12, 0, W / 2], [.12, .15, W, -L / 2, 0], [.12, .15, W, L / 2, 0]].forEach(([w, h, d, x, z], k) => { const b = box(w, h, d, m.frame); b.position.set(x, y0, z); c.add(b, .3 + k * .1, .45, 'drop', {h:1.2}); });
  const floor = box(L - .1, .06, W - .1, M({color:0x8a7a66, roughness:.9})); floor.position.y = y0 + .1; c.add(floor, .8, .35, 'pop');
  [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]].forEach(([x, z], k) => { const p = box(.14, H, .14, m.frame); p.geometry.translate(0, H / 2, 0); p.position.set(x, y0, z); c.add(p, 1.1 + k * .1, .5, 'rise'); c.spark(1.6 + k * .1, V(x, y0 + .1, z), 12); });
  [[L, .14, .14, 0, -W / 2], [L, .14, .14, 0, W / 2], [.14, .14, W, -L / 2, 0], [.14, .14, W, L / 2, 0]].forEach(([w, h, d, x, z], k) => { const b = box(w, h, d, m.frame); b.position.set(x, y0 + H, z); c.add(b, 1.6 + k * .1, .45, 'drop', {h:1.5}); });
  const wt = corrTex(true, '#f6f7f8', '#b9c1c8');
  const wall = M({color:0xf1f3f5, map:wt, roughness:.5, metalness:.25, side:T.DoubleSide});
  wt.repeat.set(L / .28, 1);
  const panels = [[L - .14, H - .14, 0, -W / 2, 0], [L - .14, H - .14, 0, W / 2, 0], [W - .14, H - .14, -L / 2, 0, Math.PI / 2], [W - .14, H - .14, L / 2, 0, Math.PI / 2]];
  panels.forEach(([w, h, x, z, ry], k) => {
    const geo = new T.PlaneGeometry(w, h); const me = new T.Mesh(geo, wall); me.castShadow = true; me.receiveShadow = true;
    me.position.y = h / 2; const g = new T.Group(); g.add(me); g.position.set(x, y0 + .07, z); g.rotation.y = ry;
    c.add(g, 2.2 + k * .2, .5, 'rise'); c.skins.push(g);
  });
  const roof = box(L, .06, W, M({color:0xdfe3e6, roughness:.5, metalness:.3})); roof.position.y = y0 + H + .1; c.add(roof, 3.1, .5, 'drop', {h:1.2}); c.skins.push(roof);
  /* door, windows and trim on the front (+z) */
  const fz = W / 2 + .02;
  const door = box(.9, 2.05, .05, M({color:0x153463, roughness:.45, metalness:.3})); door.position.set(-1.6, y0 + 1.1, fz); c.add(door, 3.6, .4, 'pop');
  const knob = box(.05, .05, .06, m.galv); knob.position.set(-1.25, y0 + 1.05, fz + .04); c.add(knob, 3.9, .2, 'pop');
  [.2, 1.75].forEach((x, k) => {
    const fr = box(1.2, .95, .06, m.white); fr.position.set(x, y0 + 1.55, fz); c.add(fr, 3.8 + k * .15, .35, 'pop');
    const gl = box(1.08, .83, .07, m.glass); gl.position.set(x, y0 + 1.55, fz + .01); c.add(gl, 3.9 + k * .15, .3, 'pop');
  });
  const ac = box(.8, .55, .3, m.white); ac.position.set(L / 2 + .2, y0 + .9, 0); ac.rotation.y = Math.PI / 2; c.add(ac, 4.4, .35, 'pop');
  const fan = cyl(.2, .2, .02, m.dark, 20); fan.rotation.z = Math.PI / 2; fan.position.set(L / 2 + .36, y0 + .9, 0); c.add(fan, 4.5, .3, 'pop');
  for(let s = 0; s < 3; s++){ const st = box(1.1, .06, .3, m.deck); st.position.set(-1.6, .14 + s * .13, fz + .75 - s * .26); c.add(st, 4.7 + s * .1, .3, 'pop'); }
  const strip = box(L, .1, .03, M({color:0x0a6ebd, roughness:.5})); strip.position.set(0, y0 + H - .25, fz + .02); c.add(strip, 5, .5, 'slidex');
}

/* 12. Workshop job: sections cut and laid on the table, welded, ground, primed and painted */
function buildJobWork(c){
  const m = mats;
  c.center.set(.3, 1.05, .1); c.R = 3.6; c.elev = .5; c.sparkSize = .12;
  const floor = box(6, .06, 4.4, m.slab); floor.position.y = .03; floor.castShadow = false; c.g.add(floor);
  const TY = .9;
  [[-1.1, -.55], [1.1, -.55], [1.1, .55], [-1.1, .55]].forEach(([x, z], k) => { const l = box(.1, TY, .1, m.dark); l.geometry.translate(0, TY / 2, 0); l.position.set(x, .06, z); c.add(l, k * .05, .3, 'rise'); });
  const top = box(2.6, .06, 1.4, m.plate); top.position.y = TY + .09; c.add(top, .3, .4, 'drop', {h:1});
  /* stock beside the table */
  for(let i = 0; i < 4; i++){ const p = cyl(.06, .06, 3, m.raw, 12); p.rotation.x = Math.PI / 2; p.position.set(-2.2, .12 + i * .12, -.2 + (i % 2) * .13); c.add(p, .5 + i * .06, .3, 'pop'); }
  const gas = new T.Group();
  const cy1 = cyl(.13, .13, 1.1, M({color:0x2f6db5, roughness:.5}), 16); cy1.position.y = .6; gas.add(cy1);
  const cap = cyl(.07, .1, .12, m.galv, 12); cap.position.y = 1.2; gas.add(cap);
  gas.position.set(1.9, 0, -.6); c.add(gas, .6, .35, 'pop');
  /* the frame being made: its own material so it can go from raw steel to primer to paint */
  const work = M({color:0x6f7579, roughness:.55, metalness:.6});
  const fy = TY + .17, fw = 2.0, fd = 1.0, s = .08;
  const pieces = [[fw, s, s, 0, -fd / 2], [fw, s, s, 0, fd / 2], [s, s, fd, -fw / 2 + s / 2, 0], [s, s, fd, fw / 2 - s / 2, 0], [s, s, fd, 0, 0]];
  pieces.forEach(([w, h, d, x, z], k) => { const b = box(w, h, d, work); b.position.set(x, fy, z); c.add(b, 1 + k * .35, .4, 'drop', {h:1.1}); });
  [[-1, -.5], [1, -.5], [1, .5], [-1, .5], [0, -.5], [0, .5]].forEach(([x, z], k) => { const j = V(x * (fw / 2 - s / 2), fy + .05, z * (fd - s)); for(let r = 0; r < 4; r++) c.spark(3 + k * .32 + r * .07, j, 12); });
  const raw = new T.Color(0x6f7579).convertSRGBToLinear(), primer = new T.Color(0x9b9d98).convertSRGBToLinear(), navy = new T.Color(0x153463).convertSRGBToLinear();
  const torch = new T.PointLight(0xa8d4ff, 0, 3, 2); torch.position.set(0, fy + .3, 0); c.g.add(torch);
  c.at(3, 2.2, (k, tt) => { const on = k > 0 && k < 1; torch.intensity = on ? 1.2 + Math.sin(tt * 60) * .6 : 0; const w = Math.min(5, Math.floor(k * 6)); const p = [[-1, -.5], [1, -.5], [1, .5], [-1, .5], [0, -.5], [0, .5]][w] || [0, 0]; torch.position.set(p[0] * (fw / 2), fy + .3, p[1] * fd); });
  c.at(5.4, .9, k => { work.color.copy(raw).lerp(primer, eOut(k)); work.metalness = lerp(.6, .1, k); work.roughness = lerp(.55, .8, k); });
  c.at(6.5, 1, k => { if(k > 0) work.color.copy(primer).lerp(navy, eOut(k)); if(k > 0) work.roughness = lerp(.8, .45, k); });
  /* paint gun passes over */
  const gun = new T.Group();
  const gb = box(.08, .18, .22, m.dark); gun.add(gb);
  const nz = cyl(.02, .03, .1, m.galv, 8); nz.rotation.x = Math.PI / 2; nz.position.z = .15; gun.add(nz);
  gun.visible = false; c.g.add(gun);
  c.at(6.5, 1, k => { gun.visible = k > 0 && k < 1; gun.position.set(lerp(-1.1, 1.1, k), fy + .45, -.2 + Math.sin(k * 18) * .3); gun.rotation.x = .9; });
  c.idle = () => { work.color.copy(navy); };
}
})();
