/* Metallix hero: a steel industrial shed fabricated and erected in 3D (three.js r128) */
(function(){
'use strict';
const stage = document.getElementById('fabStage');
if(!stage || !window.THREE) return;
const T = window.THREE;
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const eOut = p => 1 - Math.pow(1 - p, 3);
const eBack = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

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
  const cam = new T.PerspectiveCamera(30, 1, .5, 400);
  scene.add(new T.HemisphereLight(0xe6edf2, 0x2e2620, .92));
  const sun = new T.DirectionalLight(0xffffff, 1.25);
  sun.position.set(16, 26, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 80; sc.updateProjectionMatrix();
  sun.shadow.bias = -.0008;
  const rim = new T.DirectionalLight(0x9cc0ee, .55); rim.position.set(-16, 9, -12);
  scene.add(sun, rim);
  const ground = new T.Mesh(new T.PlaneGeometry(120, 120), new T.ShadowMaterial({opacity:.4}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pivot = new T.Group(); scene.add(pivot);

  /* ---------- materials ---------- */
  const M = o => { if(o.color !== undefined) o.color = new T.Color(o.color).convertSRGBToLinear(); if(o.emissive !== undefined) o.emissive = new T.Color(o.emissive).convertSRGBToLinear(); return new T.MeshStandardMaterial(o); };
  const mFrame = M({color:0x153463, roughness:.5, metalness:.28});
  const mPurlin = M({color:0xbfc6ca, roughness:.42, metalness:.55});
  const mBrace = M({color:0x3a4044, roughness:.6, metalness:.4});
  const mSlab = M({color:0x30363a, roughness:1});
  const mPlate = M({color:0x5d656a, roughness:.7, metalness:.4});
  const mPole = M({color:0xa9b1b5, roughness:.4, metalness:.62});
  const mLamp = M({color:0xfff3df, emissive:0xffc27a, emissiveIntensity:0, roughness:.3});
  function corrTex(alongU){
    const c = document.createElement('canvas'); c.width = alongU ? 64 : 4; c.height = alongU ? 4 : 64;
    const g = c.getContext('2d');
    const gr = alongU ? g.createLinearGradient(0, 0, 64, 0) : g.createLinearGradient(0, 0, 0, 64);
    [[0,'#f4f4f4'],[.3,'#ffffff'],[.42,'#9c9c9c'],[.52,'#c4c4c4'],[.8,'#d2d2d2'],[.9,'#ffffff'],[1,'#f4f4f4']].forEach(s => gr.addColorStop(s[0], s[1]));
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  const roofTex = corrTex(false), wallTex = corrTex(true);
  const mRoof = M({color:0x9ba3a8, map:roofTex, roughness:.62, metalness:.28, side:T.DoubleSide});
  const mWall = M({color:0x7f898e, map:wallTex, roughness:.6, metalness:.3, side:T.DoubleSide});

  /* ---------- geometry helpers ---------- */
  const box = (w, h, d, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.castShadow = true; o.receiveShadow = true; return o; };
  /* I-section along local +Y from 0 to len; depth along X, flange width along Z */
  function ibeam(len, d, b, m){
    const g = new T.Group(), tf = .035, tw = .022;
    const f1 = box(tf, len, b, m); f1.position.set(d / 2 - tf / 2, len / 2, 0);
    const f2 = box(tf, len, b, m); f2.position.set(-d / 2 + tf / 2, len / 2, 0);
    const w = box(d - 2 * tf, len, tw, m); w.position.set(0, len / 2, 0);
    g.add(f1, f2, w); return g;
  }
  function rod(a, b, r, m){
    const dir = new T.Vector3().subVectors(b, a), len = dir.length();
    const o = new T.Mesh(new T.CylinderGeometry(r, r, len, 6), m); o.castShadow = true;
    o.position.copy(a).addScaledVector(dir, .5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return o;
  }

  /* ---------- the shed ---------- */
  const W = 7, Hb = .12, HE = 5.2, HA = 6.6, NB = 4, BAY = 4.5, L = NB * BAY, Z0 = -L / 2;
  const CD = .34, CB = .22;
  const parts = [], sparks = [];
  const shed = new T.Group(); pivot.add(shed);
  const slab = box(2 * W + 1.2, Hb, L + 1.2, mSlab); slab.position.y = Hb / 2; slab.castShadow = false; shed.add(slab);
  const sl = Math.hypot(W, HA - HE), ang = Math.atan2(HA - HE, W);
  const add = (o, t0, d, kind, extra) => { shed.add(o); parts.push(Object.assign({o, t0, d, kind, by:o.position.y}, extra || {})); return o; };
  for(let k = 0; k <= NB; k++){
    const z = Z0 + k * BAY;
    [-1, 1].forEach(s => {
      const bp = box(.5, .04, .44, mPlate); bp.position.set(s * W, Hb + .02, z); add(bp, .05 * k, .35, 'pop');
      const col = ibeam(HE - Hb, CD, CB, mFrame); col.position.set(s * W, Hb, z); add(col, .3 + k * .18, .75, 'rise');
      const raf = ibeam(sl + .1, CD, CB, mFrame);
      raf.position.set(s * W, HE - .05, z); raf.rotation.z = s < 0 ? ang - Math.PI / 2 : Math.PI / 2 - ang;
      add(raf, 1.6 + k * .24, .85, 'drop');
    });
    sparks.push({t:2.45 + k * .24, p:new T.Vector3(0, HA, z)}, {t:2.45 + k * .24, p:new T.Vector3(-W, HE, z)}, {t:2.45 + k * .24, p:new T.Vector3(W, HE, z)});
  }
  /* purlins: along the length, sitting on the rafters */
  const PL = L + .5;
  [-1, 1].forEach((s, si) => {
    const off = CD / 2 + .1;
    [.04, .27, .5, .73, .96].forEach((t, j) => {
      const g = new T.Group();
      const p = box(.07, .2, PL, mPurlin); p.position.z = PL / 2; g.add(p);
      g.position.set(s * (W - W * t + Math.sin(ang) * off), HE + (HA - HE) * t + Math.cos(ang) * off, Z0 - .25);
      g.rotation.z = s < 0 ? ang : -ang;
      add(g, 3.25 + (si * 5 + j) * .07, .7, 'slide');
    });
    /* side girts */
    [1.5, 2.9, 4.3].forEach((y, j) => {
      const g = new T.Group();
      const p = box(.07, .18, PL, mPurlin); p.position.z = PL / 2; g.add(p);
      g.position.set(s * (W + CD / 2 + .05), y, Z0 - .25);
      add(g, 3.9 + (si * 3 + j) * .06, .6, 'slide');
    });
  });
  /* bracing: roof and wall X in the end bays */
  const rafterPt = (s, t, z) => new T.Vector3(s * W * (1 - t), HE + (HA - HE) * t + CD / 2 + .02, z);
  let bi = 0;
  [0, NB - 1].forEach(b => {
    const za = Z0 + b * BAY, zb = za + BAY;
    [-1, 1].forEach(s => {
      add(rod(rafterPt(s, .08, za), rafterPt(s, .92, zb), .028, mBrace), 4.4 + bi * .05, .35, 'pop');
      add(rod(rafterPt(s, .92, za), rafterPt(s, .08, zb), .028, mBrace), 4.4 + bi * .05, .35, 'pop'); bi++;
      const x = s * (W + .02);
      add(rod(new T.Vector3(x, .4, za), new T.Vector3(x, HE - .3, zb), .028, mBrace), 4.4 + bi * .05, .35, 'pop');
      add(rod(new T.Vector3(x, HE - .3, za), new T.Vector3(x, .4, zb), .028, mBrace), 4.4 + bi * .05, .35, 'pop'); bi++;
    });
  });
  /* roof sheets: full on one slope, two bays on the other so the frame stays visible */
  const sheets = [];
  [-1, 1].forEach(s => {
    for(let b = 0; b < NB; b++){
      if(s > 0 && b >= 2) continue;
      const g = new T.Group();
      const geo = new T.PlaneGeometry(sl + .45, BAY); geo.rotateX(-Math.PI / 2);
      const m = new T.Mesh(geo, mRoof); m.castShadow = true; m.receiveShadow = true;
      g.add(m);
      const off = CD / 2 + .21;
      g.position.set(s * (W / 2 + Math.sin(ang) * off + Math.cos(ang) * .12), (HE + HA) / 2 + Math.cos(ang) * off - Math.sin(ang) * .12, Z0 + b * BAY + BAY / 2);
      g.rotation.z = s < 0 ? ang : -ang;
      add(g, 4.9 + (s < 0 ? b : 4 + b) * .14, .7, 'drop', {h:2.2});
      sheets.push(g);
    }
  });
  mRoof.map.repeat.set(1, BAY / .22);
  /* wall cladding: three bays of the left wall */
  for(let b = 1; b < NB; b++){
    const geo = new T.PlaneGeometry(BAY, HE - .5); geo.rotateY(Math.PI / 2);
    const m = new T.Mesh(geo, mWall); m.castShadow = true; m.receiveShadow = true;
    const g = new T.Group(); g.add(m);
    m.position.y = (HE - .5) / 2;
    g.position.set(-(W + CD / 2 + .14), Hb + .1, Z0 + b * BAY + BAY / 2);
    add(g, 5.7 + b * .12, .6, 'rise');
    sheets.push(g);
  }
  mWall.map.repeat.set(BAY / .25, 1);
  /* ridge cap */
  const ridge = box(.6, .06, L + .5, mPurlin); ridge.position.set(0, HA + CD / 2 + .26, 0);
  add(ridge, 6.2, .5, 'slide0'); sheets.push(ridge);

  /* ---------- street light pole beside the shed ---------- */
  const pole = new T.Group(); pole.position.set(-W - 1.9, 0, L / 2 + 1.7);
  const pbase = box(.55, .05, .55, mPlate); pbase.position.y = .025; pole.add(pbase);
  const shaft = new T.Mesh(new T.CylinderGeometry(.09, .18, 8, 8), mPole); shaft.position.y = 4; shaft.castShadow = true; pole.add(shaft);
  const arm = new T.Mesh(new T.CylinderGeometry(.055, .055, 1.7, 6), mPole); arm.rotation.z = Math.PI / 2 - .18; arm.position.set(.8, 7.95, 0); arm.castShadow = true; pole.add(arm);
  const head = box(.62, .12, .26, mLamp); head.position.set(1.65, 8.1, 0); pole.add(head);
  const lampLight = new T.PointLight(0xffc27a, 0, 9, 2); lampLight.position.set(1.65, 7.7, 0); pole.add(lampLight);
  shed.add(pole);
  parts.push({o:pole, t0:5.4, d:.9, kind:'rise', by:0});
  parts.push({o:null, t0:6.4, d:.6, kind:'lamp'});

  /* ---------- welding sparks ---------- */
  const SN = 260;
  const sp = {pos:new Float32Array(SN * 3), col:new Float32Array(SN * 3), vel:new Float32Array(SN * 3), life:new Float32Array(SN), i:0};
  const sgeo = new T.BufferGeometry();
  sgeo.setAttribute('position', new T.BufferAttribute(sp.pos, 3));
  sgeo.setAttribute('color', new T.BufferAttribute(sp.col, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  const spts = new T.Points(sgeo, new T.PointsMaterial({size:.22, map:dot, vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending}));
  spts.frustumCulled = false; pivot.add(spts);
  for(let i = 0; i < SN; i++) sp.pos[i * 3 + 1] = -99;
  function emit(p, n){
    for(let k = 0; k < n; k++){
      const i = sp.i = (sp.i + 1) % SN;
      sp.pos[i * 3] = p.x; sp.pos[i * 3 + 1] = p.y; sp.pos[i * 3 + 2] = p.z;
      const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3.5;
      sp.vel[i * 3] = Math.cos(a) * v; sp.vel[i * 3 + 1] = 1 + Math.random() * 3; sp.vel[i * 3 + 2] = Math.sin(a) * v;
      sp.life[i] = .5 + Math.random() * .6;
    }
  }
  function sparkTick(dt){
    for(let i = 0; i < SN; i++){
      if(sp.life[i] <= 0){ continue; }
      sp.life[i] -= dt;
      sp.vel[i * 3 + 1] -= 9.8 * dt;
      sp.pos[i * 3] += sp.vel[i * 3] * dt; sp.pos[i * 3 + 1] += sp.vel[i * 3 + 1] * dt; sp.pos[i * 3 + 2] += sp.vel[i * 3 + 2] * dt;
      const l = clamp01(sp.life[i] / .9);
      sp.col[i * 3] = l; sp.col[i * 3 + 1] = .55 * l + .2 * l * l; sp.col[i * 3 + 2] = .25 * l * l;
      if(sp.life[i] <= 0) sp.pos[i * 3 + 1] = -99;
    }
    sgeo.attributes.position.needsUpdate = true; sgeo.attributes.color.needsUpdate = true;
  }

  /* ---------- build animation ---------- */
  let t = RM ? 99 : 0;
  function apply(){
    parts.forEach(p => {
      const k = clamp01((t - p.t0) / p.d);
      if(p.kind === 'lamp'){ mLamp.emissiveIntensity = 1.8 * k; lampLight.intensity = .9 * k; return; }
      const o = p.o; o.visible = k > 0 && !o.userData.hide;
      if(p.kind === 'rise') o.scale.y = Math.max(1e-3, eOut(k));
      else if(p.kind === 'pop') o.scale.setScalar(Math.max(1e-3, eBack(k)));
      else if(p.kind === 'drop') o.position.y = p.by + (1 - eOut(k)) * (p.h || 4.5);
      else if(p.kind === 'slide') o.scale.z = Math.max(1e-3, eOut(k));
      else if(p.kind === 'slide0') o.scale.z = Math.max(1e-3, eOut(k));
    });
  }
  apply();
  let frameOnly = false;
  function setFrame(on){ frameOnly = on; sheets.forEach(s => { s.userData.hide = on; s.visible = !on && t > 6; }); }

  /* ---------- camera, input, loop ---------- */
  const view = {rot:-.42, spin:0, auto:RM ? 0 : .1, drag:false, ny:0, nyT:0, dist:40, visible:true, shown:false};
  const center = new T.Vector3(0, 3.1, 0), R = 13.6;
  const dirV = new T.Vector3(1, .46, 1.22).normalize();
  function resize(){
    const w = stage.clientWidth, h = stage.clientHeight; if(!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect);
    view.dist = R / Math.sin(Math.min(vf, hf) / 2) * .8;
  }
  if(window.ResizeObserver) new ResizeObserver(resize).observe(stage); else addEventListener('resize', resize);
  resize();
  if('IntersectionObserver' in window) new IntersectionObserver(es => { view.visible = es[0].isIntersecting; }, {rootMargin:'120px'}).observe(stage);
  let down = false, lx = 0, lastDrag = -1e9;
  stage.addEventListener('pointerdown', e => {
    if(e.target.closest('button')) return;
    down = true; view.drag = true; lx = e.clientX;
    try { stage.setPointerCapture(e.pointerId); } catch(_) {}
    stage.classList.add('grabbing');
  });
  stage.addEventListener('pointermove', e => {
    if(e.pointerType === 'mouse'){ const r = stage.getBoundingClientRect(); view.nyT = ((e.clientY - r.top) / r.height - .5) * -.3; }
    if(!down) return;
    const a = (e.clientX - lx) * .009; lx = e.clientX; view.rot += a; view.spin = a; lastDrag = performance.now();
  });
  const up = () => { if(!down) return; down = false; view.drag = false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', e => { if(e.pointerType === 'mouse') view.nyT = 0; });

  const reb = document.getElementById('fabRebuild'), fr = document.getElementById('fabFrame');
  if(reb) reb.addEventListener('click', () => { t = 0; sparks.forEach(s => { s.done = false; }); if(frameOnly){ setFrame(false); fr.setAttribute('aria-pressed', 'false'); } apply(); });
  if(fr) fr.addEventListener('click', () => { setFrame(!frameOnly); fr.setAttribute('aria-pressed', String(frameOnly)); });

  let last = 0;
  function loop(now){
    requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, .05) : .016; last = now;
    if(!view.visible && view.shown) return;
    if(document.hidden) return;
    if(t < 8){ t += dt; apply(); sparks.forEach(s => { if(!s.done && t >= s.t){ s.done = true; if(!RM) emit(s.p, 26); } }); }
    if(!view.drag){ view.spin *= Math.pow(.05, dt); view.rot += view.spin + (performance.now() - lastDrag > 1500 ? view.auto * dt : 0); }
    pivot.rotation.y = view.rot;
    view.ny += (view.nyT - view.ny) * Math.min(1, dt * 3);
    const d = dirV.clone(); d.y += view.ny; d.normalize().multiplyScalar(view.dist);
    cam.position.copy(center).add(d); cam.lookAt(center);
    sparkTick(dt);
    renderer.render(scene, cam);
    if(!view.shown){
      view.shown = true; stage.classList.add('live');
      const fb = document.getElementById('fabFallback'); if(fb) fb.hidden = true;
      if(reb) reb.hidden = false; if(fr) fr.hidden = false;
    }
  }
  requestAnimationFrame(loop);
  if(location.hostname === '127.0.0.1') window.__fab = view;
}
})();
