/* 3D-модель. Будується з HOUSE (house.js). Якщо WebGL або CDN недоступні,
   на місці моделі лишається креслення південного фасаду. */
(async () => {
  const stage = document.getElementById('stage');
  const controlsEl = document.getElementById('controls');
  let THREE, OrbitControls, renderer;
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    console.warn('3D-модель недоступна:', e);
    return;
  }

  const H = HOUSE, CX = H.L / 2, CY = H.W / 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D-модель будинку. Ракурс змінюють кнопки під моделлю.');
  stage.append(canvas);

  const scene = new THREE.Scene();
  const SKY = new THREE.Color('#cfdcea');
  scene.background = SKY.clone();
  scene.fog = new THREE.Fog(SKY.clone(), 45, 95);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);

  const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const M = {
    plaster: mat('#f4f6f7'), inner: mat('#e8ecef'), cut: mat('#25377f'), floor: mat('#d3b98c'), tile: mat('#c3ced6'),
    roof: mat('#46536b'), seam: mat('#39455b'), wood: mat('#d0a251'), blue: mat('#2746b8'), dark: mat('#2c3140'),
    white: mat('#ffffff'), cloth: mat('#8ea3cf'), plinth: mat('#8e98a3'), grass: mat('#93ab84'), path: mat('#c9cfd2'),
    trunk: mat('#75614c'), leaf: mat('#6f8f63', { flatShading: true }),
    glass: mat('#a9c8e6', { transparent: true, opacity: 0.38, depthWrite: false })
  };
  const house = new THREE.Group(), top = new THREE.Group(), caps = new THREE.Group();
  scene.add(house, top, caps);
  caps.visible = false;

  function box(x, y, z0, w, d, h, m, parent = house, shadow = true) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x + w / 2 - CX, z0 + h / 2, y + d / 2 - CY);
    b.castShadow = shadow; b.receiveShadow = true;
    parent.add(b);
    return b;
  }

  /* Стіни з отворами */
  function wall(w, height, m) {
    const th = w.t[1] - w.t[0];
    const put = (a, b, z0, z1, mm = m, inset = 0, shadow = true, parent = house) => {
      if (b - a < 0.001 || z1 - z0 < 0.001) return;
      w.o === 'h' ? box(a, w.t[0] + inset, z0, b - a, th - 2 * inset, z1 - z0, mm, parent, shadow)
                  : box(w.t[0] + inset, a, z0, th - 2 * inset, b - a, z1 - z0, mm, parent, shadow);
    };
    let pos = w.a[0];
    [...w.holes].sort((a, b) => a.c - b.c).forEach(h => {
      const a = h.c - h.w / 2, b = h.c + h.w / 2, s = h.s ?? 0;
      put(pos, a, 0, height); put(a, b, 0, s); put(a, b, h.h, height);
      pos = b;
      if (!w.side) return;
      if (h.door) return put(a, b, 0, h.h, M.blue, 0.16);
      const f = 0.07, i = 0.17;
      put(a, a + f, s, h.h, M.blue, i); put(b - f, b, s, h.h, M.blue, i);
      put(a, b, s, s + f, M.blue, i); put(a, b, h.h - f, h.h, M.blue, i);
      const k = Math.round(h.w / 0.95);
      for (let n = 1; n < k; n++) put(a + h.w * n / k - f / 2, a + h.w * n / k + f / 2, s, h.h, M.blue, i);
      put(a, b, s, h.h, M.glass, 0.215, false);
    });
    put(pos, w.a[1], 0, height);
    // темний зріз, видно без даху
    put(w.a[0], w.a[1], height, height + 0.02, M.cut, 0, false, caps);
  }
  H.outer.forEach(w => wall(w, H.CEIL, M.plaster));
  H.inner.forEach(w => wall(w, H.CEIL, M.inner));

  box(0, 0, H.GROUND, H.L, H.W, -H.GROUND - 0.02, M.plinth);
  H.rooms.forEach(r => r.r.forEach(([a, b, c, d]) => box(a, b, -0.02, c - a, d - b, 0.03, [7, 8, 9].includes(r.n) ? M.tile : M.floor)));
  H.furniture.forEach(f => {
    box(f.x, f.y, f.z0, f.w, f.d, f.z1 - f.z0, M[f.m]);
    if (f.m === 'wood' && f.z0 === 0.7) // ніжки столів
      [[0.05, 0.05], [f.w - 0.11, 0.05], [0.05, f.d - 0.11], [f.w - 0.11, f.d - 0.11]].forEach(([dx, dy]) => box(f.x + dx, f.y + dy, 0, 0.06, 0.06, 0.7, M.wood));
  });

  /* Тераса, пергола, ґанок */
  const t = H.terrace, p = H.porch;
  box(t.x, t.y, H.GROUND, t.w, t.d, -H.GROUND, M.wood);
  t.posts.forEach(x => box(x, t.y + t.d - 0.25, 0, 0.15, 0.15, t.h, M.wood));
  box(t.x, t.y + t.d - 0.26, t.h, t.w, 0.17, 0.18, M.wood);
  box(t.x, t.y, t.h, t.w, 0.1, 0.18, M.wood);
  for (let x = t.x; x <= t.w - 0.06; x += 0.42) box(x, t.y, t.h + 0.18, 0.07, t.d, 0.14, M.wood);
  box(p.x, p.y, H.GROUND, p.w, p.d, -H.GROUND, M.path);
  box(p.x, p.y, p.h, p.w, p.d, 0.12, M.wood);
  box(p.x + 0.05, p.y + 0.05, 0, 0.12, 0.12, p.h, M.wood); box(p.x + p.w - 0.17, p.y + 0.05, 0, 0.12, 0.12, p.h, M.wood);

  /* Дах: верхній пояс стін, фронтони, покрівля, димар */
  const rise = CY * Math.tan(H.PITCH), belt = H.EAVE - H.CEIL;
  box(0, 0, H.CEIL, H.L, H.T, belt, M.plaster, top); box(0, H.W - H.T, H.CEIL, H.L, H.T, belt, M.plaster, top);
  box(0, H.T, H.CEIL, H.T, H.W - 2 * H.T, belt, M.plaster, top); box(H.L - H.T, H.T, H.CEIL, H.T, H.W - 2 * H.T, belt, M.plaster, top);
  box(H.T, H.T, H.CEIL + 0.02, H.L - 2 * H.T, H.W - 2 * H.T, 0.1, M.inner, top);
  function extrude(points, x, depth, m) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(q => new THREE.Vector2(...q))), { depth, bevelEnabled: false });
    const e = new THREE.Mesh(g, m);
    e.rotation.y = Math.PI / 2;
    e.position.x = x - CX;
    e.castShadow = e.receiveShadow = true;
    top.add(e);
  }
  [0, H.L - H.T].forEach(x => extrude([[-CY, H.EAVE], [CY, H.EAVE], [0, H.EAVE + rise]], x, H.T, M.wood));
  for (let y = 0.25; y < H.W; y += 0.25) { // дощата обшивка фронтонів
    const h = (CY - Math.abs(y - CY)) * Math.tan(H.PITCH) - 0.02;
    [-0.025, H.L].forEach(x => box(x, y - 0.02, H.EAVE, 0.025, 0.04, h, M.wood, top));
  }
  const e = CY + H.OVER, drop = H.OVER * Math.tan(H.PITCH), r = H.ROOF_T;
  extrude([[-e, H.EAVE - drop], [0, H.EAVE + rise], [e, H.EAVE - drop], [e, H.EAVE - drop + r], [0, H.EAVE + rise + r], [-e, H.EAVE - drop + r]], -H.OVER, H.L + 2 * H.OVER, M.roof);
  for (let x = -H.OVER; x <= H.L + H.OVER + 0.01; x += 0.5) [-1, 1].forEach(k => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, e / Math.cos(H.PITCH)), M.seam);
    s.position.set(x - CX, H.EAVE + r + (rise - drop) / 2 + 0.02, k * e / 2);
    s.rotation.x = k * H.PITCH;
    s.castShadow = true;
    top.add(s);
  });
  const ch = H.chimney;
  box(ch.x, ch.y, H.EAVE, ch.w, ch.d, ch.top - H.EAVE, M.plaster, top);
  box(ch.x - 0.05, ch.y - 0.05, ch.top, ch.w + 0.1, ch.d + 0.1, 0.08, M.roof, top);

  /* Ділянка */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 48), M.grass);
  ground.rotation.x = -Math.PI / 2; ground.position.y = H.GROUND; ground.receiveShadow = true;
  scene.add(ground);
  box(4.85, -14, H.GROUND, 1.4, 12.7, 0.03, M.path, scene, false);
  [[-14, 6, 1.3], [-16, -2, 1.2], [20.5, 8, 1.35], [22, -6, 1.4], [18.5, 19, 1.4], [28, 13, 1.4]].forEach(([x, y, s], i) => {
    box(x - 0.1, y - 0.1, H.GROUND, 0.2, 0.2, s * 1.2, M.trunk, scene);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), M.leaf);
    crown.position.set(x - CX, H.GROUND + s * 1.9, y - CY);
    crown.rotation.y = i; crown.scale.y = 1.15; crown.castShadow = true;
    scene.add(crown);
  });

  /* Сонце: широта Львова, сонячний час */
  const sun = new THREE.DirectionalLight('#fff3dc', 3), hemi = new THREE.HemisphereLight('#dfeaf8', '#a3ab94', 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 100 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, hemi);
  const LAT = 49.84 * Math.PI / 180;
  const hour = document.getElementById('hour'), hourOut = document.getElementById('hour-out');
  const season = () => +document.querySelector('[name=season]:checked').value * Math.PI / 180;
  function setSun() {
    const d = season(), half = Math.acos(-Math.tan(LAT) * Math.tan(d)) * 12 / Math.PI;
    hour.min = Math.ceil((12 - half + 0.3) * 4) / 4; hour.max = Math.floor((12 + half - 0.3) * 4) / 4;
    const h = +hour.value, a = (h - 12) * Math.PI / 12;
    const up = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(a);
    const north = Math.cos(LAT) * Math.sin(d) - Math.sin(LAT) * Math.cos(d) * Math.cos(a);
    sun.position.set(-Math.cos(d) * Math.sin(a), up, -north).multiplyScalar(50);
    const k = Math.min(1, up / 0.35);
    sun.intensity = 0.9 + 2.1 * k;
    sun.color.set('#ffc98a').lerp(new THREE.Color('#fff6e6'), k);
    hemi.intensity = 1.1 + 0.8 * k;
    const label = `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
    hourOut.textContent = label;
    hour.setAttribute('aria-valuetext', label);
    draw();
  }

  /* Камера */
  const views = {
    garden: { p: [-18, 8, 30], t: [0, 1.6, 0] },
    street: { p: [-15, 7.5, -30], t: [0, 1.6, 0] },
    above: { p: [-0.01, 37, 9], t: [0, 0, 0.8] }
  };
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableZoom = false; orbit.enablePan = false;
  orbit.maxPolarAngle = 1.5; orbit.minPolarAngle = 0.1;
  canvas.style.touchAction = 'pan-y'; // вертикальний жест гортає сторінку
  let view = 'garden', queued = false;
  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; renderer.render(scene, camera); });
  }
  orbit.addEventListener('change', draw);
  const dist = () => Math.max(1, 1.08 / camera.aspect); // на вузькому екрані відходимо далі

  function tween(ms, step, done) {
    if (still) { step(1); done?.(); return draw(); }
    const t0 = performance.now();
    (function tick(now) {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      step(1 - (1 - k) ** 3); draw();
      k < 1 ? requestAnimationFrame(tick) : done?.();
    })(t0);
  }
  function go(name, ms = 900) {
    view = name;
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name));
    const v = views[name], tgt = new THREE.Vector3(...v.t);
    const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    const b = new THREE.Spherical().setFromVector3(new THREE.Vector3(...v.p).sub(tgt).multiplyScalar(dist()));
    const turn = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta)), from = orbit.target.clone();
    const mix = (x, y, k) => x + (y - x) * k;
    tween(ms, k => {
      orbit.target.lerpVectors(from, tgt, k);
      camera.position.setFromSpherical(new THREE.Spherical(mix(a.radius, b.radius, k), mix(a.phi, b.phi, k), a.theta + turn * k)).add(orbit.target);
      orbit.update();
    });
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // на широкому екрані зсуваємо будинок праворуч від заголовка
    if (w > 900) camera.setViewOffset(w, h, -w * 0.15, -h * 0.05, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    draw();
  }

  const roof = document.getElementById('roof');
  function setRoof(on, ms = 700) {
    top.visible = true;
    caps.visible = !on;
    const from = top.position.y, to = on ? 0 : 9;
    tween(ms, k => { top.position.y = from + (to - from) * k; }, () => { top.visible = on; draw(); });
  }
  roof.addEventListener('change', () => setRoof(roof.checked));
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.view === 'above' && roof.checked) { roof.checked = false; setRoof(false); }
    go(b.dataset.view);
  }));
  hour.addEventListener('input', setSun);
  document.querySelectorAll('[name=season]').forEach(i => i.addEventListener('change', setSun));

  resize();
  camera.position.set(...views.garden.p).multiplyScalar(dist());
  orbit.target.set(...views.garden.t);
  orbit.update();
  new ResizeObserver(() => { const d = dist(); resize(); if (Math.abs(dist() - d) > 0.05) go(view, 0); }).observe(stage);
  setSun();
  stage.classList.add('ready');
  controlsEl.hidden = false;
  // одна вступна дія: дах опускається на стіни
  if (!still) { top.position.y = 7; setRoof(true, 1500); }
})();
