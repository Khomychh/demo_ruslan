/* Єдина модель будинку. Усі розміри в метрах.
   x — із заходу на схід, y — з півночі (вулиця) на південь (сад).
   З цих даних будуються і 3D-модель, і план, і фасади, і площі. */
const HOUSE = (() => {
  const L = 15, W = 10, T = 0.45;          // габарити та товщина зовнішньої стіни
  const CEIL = 2.8, EAVE = 3.2;            // чиста висота кімнат, верх стіни
  const PITCH = Math.PI / 6;               // нахил даху 30°
  const OVER = 0.5, ROOF_T = 0.23;         // звис, товщина покрівлі по вертикалі
  const RIDGE = EAVE + (W / 2) * Math.tan(PITCH) + ROOF_T;
  const GROUND = -0.3;

  // o: h — стіна вздовж x, v — вздовж y; a — початок і кінець; t — межі товщини
  // отвори: c — центр, w — ширина, s — низ, h — верх
  const outer = [
    { side: 'n', o: 'h', a: [0, L], t: [0, T], holes: [
      { c: 2.3, w: 0.8, s: 1.4, h: 2.4 },
      { c: 5.55, w: 1.1, s: 0, h: 2.4, door: true },
      { c: 9.6, w: 0.9, s: 1.3, h: 2.4 } ] },
    { side: 's', o: 'h', a: [0, L], t: [W - T, W], holes: [
      { c: 4.85, w: 3.2, s: 0, h: 2.4 },
      { c: 8.4, w: 1.6, s: 0.4, h: 2.4 },
      { c: 12.35, w: 2.0, s: 0.4, h: 2.4 } ] },
    { side: 'w', o: 'v', a: [T, W - T], t: [0, T], holes: [
      { c: 3.9, w: 1.6, s: 1.0, h: 2.4 },
      { c: 6.25, w: 0.8, s: 0.5, h: 2.4 } ] },
    { side: 'e', o: 'v', a: [T, W - T], t: [L - T, L], holes: [
      { c: 2.9, w: 1.8, s: 0.5, h: 2.4 } ] }
  ];

  // hinge: на якому кінці отвору петлі (-1/1); to: у який бік відчиняється (-1/1)
  const inner = [
    { o: 'h', a: [0.45, 4.33], t: [2.35, 2.47], holes: [] },
    { o: 'v', a: [0.45, 5.6], t: [4.33, 4.45], holes: [{ c: 1.4, w: 0.9, h: 2.1, hinge: 1, to: -1 }] },
    { o: 'h', a: [4.45, 6.65], t: [5.48, 5.6], holes: [{ c: 5.55, w: 1.4, h: 2.4, double: true, to: 1 }] },
    { o: 'v', a: [0.45, 9.55], t: [6.65, 6.77], holes: [
      { c: 3.4, w: 0.8, h: 2.1, hinge: 1, to: 1 },
      { c: 4.88, w: 1.2, h: 2.4, open: true } ] },
    { o: 'h', a: [6.77, 14.55], t: [5.48, 5.6], holes: [
      { c: 7.4, w: 0.8, h: 2.1, hinge: -1, to: 1 },
      { c: 10.65, w: 0.8, h: 2.1, hinge: -1, to: 1 } ] },
    { o: 'h', a: [6.77, 11.1], t: [4.16, 4.28], holes: [{ c: 9.0, w: 0.8, h: 2.1, hinge: -1, to: -1 }] },
    { o: 'v', a: [0.45, 4.16], t: [8.27, 8.39], holes: [] },
    { o: 'v', a: [0.45, 5.48], t: [11.1, 11.22], holes: [{ c: 4.88, w: 0.8, h: 2.1, hinge: 1, to: 1 }] },
    { o: 'v', a: [5.6, 9.55], t: [10, 10.12], holes: [] }
  ];

  const rooms = [
    { n: 1, name: 'Хол', r: [[4.45, 0.45, 6.65, 5.48]], at: [4.98, 3.55], note: 'Шафа для верхнього одягу, прохід до саду' },
    { n: 2, name: 'Кухня-вітальня', r: [[0.45, 2.47, 4.33, 5.6], [0.45, 5.6, 6.65, 9.55]], at: [2.4, 6.3], note: 'Стіл на шістьох, піч, вихід на терасу' },
    { n: 3, name: 'Коридор', r: [[6.77, 4.28, 11.1, 5.48]], at: [9.0, 4.88], note: 'Веде до трьох спалень і ванної' },
    { n: 4, name: 'Спальня батьків', r: [[10.12, 5.6, 14.55, 9.55]], at: [11.35, 8.75], note: 'Вікно в сад, шафа 3 м' },
    { n: 5, name: 'Дитяча', r: [[11.22, 0.45, 14.55, 5.48]], at: [13.15, 4.6], note: 'Ранкове сонце, стіл біля вікна' },
    { n: 6, name: 'Друга дитяча', r: [[6.77, 5.6, 10, 9.55]], at: [8.3, 8.85], note: 'Також підійде як кабінет' },
    { n: 7, name: 'Ванна', r: [[8.39, 0.45, 11.1, 4.16]], at: [9.72, 3.15], note: 'Ванна, пральна й сушильна машини' },
    { n: 8, name: 'Санвузол', r: [[6.77, 0.45, 8.27, 4.16]], at: [7.44, 2.4], note: 'Для гостей, з душем' },
    { n: 9, name: 'Технічна', r: [[0.45, 0.45, 4.33, 2.35]], at: [2.4, 1.6], note: 'Тепловий насос, бак, вентиляція' }
  ];
  rooms.forEach(r => r.area = r.r.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0));

  // меблі: x, y, ширина, глибина, низ, верх, матеріал
  const f = (x, y, w, d, z0, z1, m) => ({ x, y, w, d, z0, z1, m });
  const furniture = [
    f(0.45, 2.47, 3.28, 0.6, 0, 0.9, 'white'), f(3.73, 2.47, 0.6, 0.6, 0, 2.1, 'white'),
    f(0.45, 3.07, 0.6, 2.0, 0, 0.9, 'white'), f(1.95, 3.95, 1.8, 0.9, 0.7, 0.76, 'wood'),
    ...[2.05, 2.63, 3.21].flatMap(x => [f(x, 3.6, 0.42, 0.42, 0, 0.45, 'blue'), f(x, 4.78, 0.42, 0.42, 0, 0.45, 'blue')]),
    f(0.45, 6.9, 0.4, 2.4, 0, 0.4, 'wood'), f(0.47, 7.75, 0.5, 0.6, 0.4, 1.5, 'dark'),
    f(3.35, 6.7, 0.95, 2.3, 0, 0.42, 'cloth'), f(4.1, 6.7, 0.2, 2.3, 0.42, 0.8, 'cloth'),
    f(2.1, 7.4, 0.7, 0.95, 0, 0.35, 'wood'),
    f(0.55, 0.55, 0.7, 0.7, 0, 1.9, 'white'), f(1.4, 0.45, 1.8, 0.6, 0, 0.9, 'white'),
    f(6.05, 0.65, 0.6, 1.95, 0, 2.4, 'wood'),
    f(6.77, 0.45, 1.5, 0.95, 0, 0.05, 'white'), f(7.72, 1.75, 0.55, 0.38, 0, 0.42, 'white'), f(7.82, 2.6, 0.45, 0.7, 0.6, 0.85, 'white'),
    f(10.35, 0.45, 0.75, 1.75, 0, 0.55, 'white'), f(8.39, 0.9, 0.55, 0.38, 0, 0.42, 'white'),
    f(8.39, 1.6, 0.5, 1.3, 0.4, 0.85, 'wood'), f(10.5, 2.6, 0.6, 1.25, 0, 0.9, 'white'),
    f(11.32, 0.5, 1.2, 2.05, 0, 0.45, 'cloth'), f(11.42, 0.55, 1.0, 0.4, 0.45, 0.55, 'white'),
    f(13.9, 2.1, 0.65, 1.6, 0.7, 0.75, 'wood'), f(11.22, 2.75, 0.6, 1.55, 0, 2.3, 'wood'),
    f(6.82, 7.0, 2.05, 1.2, 0, 0.45, 'cloth'), f(6.87, 7.1, 0.4, 1.0, 0.45, 0.55, 'white'),
    f(9.35, 7.6, 0.65, 1.5, 0.7, 0.75, 'wood'), f(8.2, 5.6, 1.8, 0.6, 0, 2.3, 'wood'),
    f(12.5, 6.9, 2.05, 1.6, 0, 0.45, 'cloth'), f(14.1, 7.0, 0.4, 0.65, 0.45, 0.55, 'white'), f(14.1, 7.75, 0.4, 0.65, 0.45, 0.55, 'white'),
    f(14.1, 6.42, 0.45, 0.42, 0, 0.45, 'wood'), f(14.1, 8.56, 0.45, 0.42, 0, 0.45, 'wood'),
    f(11.5, 5.6, 3.05, 0.6, 0, 2.3, 'wood'),
    f(1.4, 11.2, 1.8, 0.9, 0.7, 0.76, 'wood'), f(1.4, 10.72, 1.8, 0.35, 0, 0.45, 'wood'), f(1.4, 12.23, 1.8, 0.35, 0, 0.45, 'wood')
  ];

  const terrace = { x: 0, y: W, w: 7.2, d: 3.2, h: 2.6, posts: [0.2, 3.55, 6.9] };
  const porch = { x: 4.4, y: -1.3, w: 2.3, d: 1.3, h: 2.65 };
  const chimney = { x: 0.52, y: 7.85, w: 0.4, d: 0.4, top: 6.6 };

  const area = rooms.reduce((s, r) => s + r.area, 0);
  const glass = outer.flatMap(w => w.holes).filter(h => !h.door).reduce((s, h) => s + h.w * (h.h - h.s), 0);
  const holesAll = outer.flatMap(w => w.holes).reduce((s, h) => s + h.w * (h.h - h.s), 0);
  const quantities = {
    glass,
    walls: 2 * (L + W) * EAVE - holesAll,
    gables: W * (W / 2) * Math.tan(PITCH),
    roof: 2 * (L + 2 * OVER) * (W / 2 + OVER) / Math.cos(PITCH),
    slab: L * W * 0.25,
    partitions: inner.reduce((s, w) => s + (w.a[1] - w.a[0]) * CEIL - w.holes.reduce((q, h) => q + h.w * h.h, 0), 0)
  };
  return { L, W, T, CEIL, EAVE, PITCH, OVER, ROOF_T, RIDGE, GROUND, outer, inner, rooms, furniture, terrace, porch, chimney, area, quantities };
})();

const num = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−');

/* ---------- креслення ---------- */
(() => {
  const H = HOUSE, c = v => Math.round(v * 1000) / 10; // метри → сантиметри
  const rect = (x, y, w, h, cls, extra = '') => `<rect class="${cls}" x="${c(x)}" y="${c(y)}" width="${c(w)}" height="${c(h)}" ${extra}/>`;
  const line = (x1, y1, x2, y2, cls) => `<line class="${cls}" x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}"/>`;
  const poly = (pts, cls) => `<polygon class="${cls}" points="${pts.map(p => p.map(c).join(',')).join(' ')}"/>`;
  const text = (x, y, s, cls, extra = '') => `<text class="${cls}" x="${c(x)}" y="${c(y)}" ${extra}>${s}</text>`;
  const svg = (box, label, body) => `<svg viewBox="${box.map(c).join(' ')}" role="img" aria-label="${label}">${body}</svg>`;

  function dimH(y, stops) {
    let s = line(stops[0], y, stops.at(-1), y, 'dim');
    stops.forEach(x => s += line(x - 0.1, y + 0.1, x + 0.1, y - 0.1, 'tick'));
    for (let i = 1; i < stops.length; i++) s += text((stops[i] + stops[i - 1]) / 2, y - 0.14, num(stops[i] - stops[i - 1], 2), 'dimtext');
    return s;
  }
  function dimV(x, stops) {
    let s = line(x, stops[0], x, stops.at(-1), 'dim');
    stops.forEach(y => s += line(x - 0.1, y + 0.1, x + 0.1, y - 0.1, 'tick'));
    for (let i = 1; i < stops.length; i++) {
      const m = (stops[i] + stops[i - 1]) / 2;
      s += text(x - 0.14, m, num(stops[i] - stops[i - 1], 2), 'dimtext', `transform="rotate(-90 ${c(x - 0.14)} ${c(m)})"`);
    }
    return s;
  }

  /* План */
  function plan() {
    let s = '';
    const t = H.terrace, p = H.porch;
    s += rect(t.x, t.y, t.w, t.d, 'deck') + rect(p.x, p.y, p.w, p.d, 'deck');
    for (let y = t.y + 0.2; y < t.y + t.d; y += 0.2) s += line(t.x, y, t.x + t.w, y, 'board');
    t.posts.forEach(x => s += rect(x, t.y + t.d - 0.25, 0.15, 0.15, 'cut'));
    H.rooms.forEach(r => {
      s += `<g class="room" data-room="${r.n}">` + r.r.map(([a, b, x, y]) => rect(a, b, x - a, y - b, 'floor')).join('') + '</g>';
    });
    H.furniture.forEach(q => s += rect(q.x, q.y, q.w, q.d, 'furn', `rx="${q.w > 0.3 && q.z1 < 0.6 ? 5 : 0}"`));
    // стіни
    const walls = [...H.inner, ...H.outer];
    walls.forEach(w => {
      const th = w.t[1] - w.t[0];
      const put = (a, b, cls) => w.o === 'h' ? rect(a, w.t[0], b - a, th, cls) : rect(w.t[0], a, th, b - a, cls);
      let pos = w.a[0];
      [...w.holes].sort((a, b) => a.c - b.c).forEach(h => {
        s += put(pos, h.c - h.w / 2, 'cut');
        pos = h.c + h.w / 2;
      });
      s += put(pos, w.a[1], 'cut');
      w.holes.forEach(h => {
        const a = h.c - h.w / 2, b = h.c + h.w / 2, mid = (w.t[0] + w.t[1]) / 2;
        if (w.side && !h.door) {
          s += put(a, b, 'opening');
          s += w.o === 'h' ? line(a, mid, b, mid, 'glass') : line(mid, a, mid, b, 'glass');
          return;
        }
        s += put(a, b, 'gap');
        if (h.open) return;
        const leaves = h.double ? [[a, h.w / 2, 1], [b, h.w / 2, -1]] : [(h.hinge ?? -1) < 0 ? [a, h.w, 1] : [b, h.w, -1]];
        const to = h.to ?? 1, face = to > 0 ? w.t[1] : w.t[0];
        leaves.forEach(([at, len, dir]) => {
          const P = (u, v) => (w.o === 'h' ? [u, v] : [v, u]).map(c).join(' ');
          const sweep = (dir * to > 0) === (w.o === 'h') ? 0 : 1;
          s += `<path class="leaf" d="M${P(at, face)} L${P(at, face + to * len)}"/>`;
          s += `<path class="swing" d="M${P(at, face + to * len)} A${c(len)} ${c(len)} 0 0 ${sweep} ${P(at + dir * len, face)}"/>`;
        });
      });
    });
    // лінія погляду = лінія розрізу
    s += line(5.55, -1.75, 5.55, 13.5, 'sight');
    H.rooms.forEach(r => {
      const [x, y] = r.at;
      s += `<g class="tag" data-room="${r.n}">` + text(x, y, r.name, 'rname') + text(x, y + 0.36, num(r.area, 2) + ' м²', 'rarea') + text(x, y + 0.25, r.n, 'rnum') + '</g>';
    });
    s += text(4.6, 12.6, 'Тераса', 'rname tname');
    s += dimH(-2.0, [0, 4.39, 6.71, 8.33, 11.16, 15]) + dimH(-2.75, [0, 15]);
    s += dimH(13.95, [0, 6.71, 10.06, 15]);
    s += dimV(15.85, [0, 5.54, 10]) + dimV(16.6, [0, 10]) + dimV(-0.6, [10, 13.2]);
    // північ
    s += `<g transform="translate(${c(16)} ${c(12.3)})"><path class="north" d="M0 -75 L24 30 L0 14 L-24 30Z"/><text class="dimtext" y="72">Північ</text></g>`;
    return svg([-1.35, -3.3, 18.5, 17.6], 'План будинку з розмірами', s);
  }

  /* Рівні */
  const level = (x, z, w = 0.9) => line(x, -z, x + w, -z, 'dim') + text(x + w, -z - 0.1, (z > 0 ? '+' : z < 0 ? '' : '±') + num(z, 2), 'dimtext lvl');
  const roofY = (y, top) => H.EAVE + (H.W / 2 - Math.abs(y - H.W / 2)) * Math.tan(H.PITCH) + (top ? H.ROOF_T : 0);
  const chevron = u => {
    const o = H.OVER, m = H.W / 2, e = H.W + o;
    return [[-o, 1], [m, 1], [e, 1], [e, 0], [m, 0], [-o, 0]].map(([y, t]) => [u(y), -roofY(y, t)]);
  };

  /* Розріз по осі «вхід — сад» */
  function section() {
    let s = '';
    const g = H.GROUND, t = H.terrace;
    s += rect(-4.5, -g, 22.5, 0.9, 'earth');
    s += rect(-1.3, 0, 1.3, -g, 'deckcut') + rect(10, 0, 3.2, -g, 'deckcut');
    s += rect(0.45, -H.CEIL, 5.03, H.CEIL, 'air') + rect(5.6, -H.CEIL, 3.95, H.CEIL, 'air');
    s += rect(0, -0, 10, 0.25, 'cut') + rect(0, 0.25, 10, 0.2, 'insul');
    // видно за площиною розрізу: шафа, двері до санвузла, прохід у коридор
    s += rect(0.65, -2.4, 1.95, 2.4, 'behind') + rect(3.0, -2.1, 0.8, 2.1, 'behind') + rect(4.28, -2.4, 1.2, 2.4, 'behind');
    // перемички над отворами
    s += rect(0, -H.EAVE, 0.45, H.EAVE - 2.4, 'cut') + rect(5.48, -H.CEIL, 0.12, H.CEIL - 2.4, 'cut') + rect(9.55, -H.EAVE, 0.45, H.EAVE - 2.4, 'cut');
    s += line(5.54, -2.4, 5.54, 0, 'glass') + line(9.78, -2.4, 9.78, 0, 'glass');
    s += rect(0.45, -H.CEIL - 0.3, 9.1, 0.3, 'insul');
    // ферма
    const n = [[0.45, 3.12], [2.7, 3.12], [5, 3.12], [7.3, 3.12], [9.55, 3.12]];
    s += line(2.7, -roofY(2.7), 2.7, -3.12, 'truss') + line(5, -roofY(5), 5, -3.12, 'truss') + line(7.3, -roofY(7.3), 7.3, -3.12, 'truss');
    s += line(n[1][0], -roofY(2.7), 5, -3.12, 'truss') + line(n[3][0], -roofY(7.3), 5, -3.12, 'truss');
    s += poly(chevron(y => y), 'cut');
    // навіс і пергола
    s += rect(-1.3, -2.75, 1.3, 0.12, 'wood') + rect(12.95, -t.h, 0.15, t.h, 'wood') + rect(10, -t.h - 0.18, 3.2, 0.18, 'wood');
    // дерево
    s += rect(15.75, -1.6, 0.16, 1.9, 'trunk') + `<circle class="leafage" cx="${c(15.83)}" cy="${c(-2.75)}" r="150"/>`;
    // людина на порозі: зріст 1,75 м
    s += `<g transform="translate(${c(1.0)} 0)" class="person"><circle cx="0" cy="-163" r="12"/><path d="M-20 -146 Q0 -154 20 -146 L17 -78 L13 0 L2 0 L0 -70 L-2 0 L-13 0 L-17 -78Z"/></g>`;
    s += line(1.18, -1.64, 14.3, -1.64, 'sight');
    s += text(3.3, -0.55, 'Хол', 'rname') + text(7.6, -0.55, 'Вітальня', 'rname') + text(11.5, -0.55, 'Тераса', 'rname') + text(15.0, 0.85, 'Сад', 'rname') + text(-3.1, 0.85, 'Вулиця', 'rname');
    s += level(-3.6, H.RIDGE) + level(-3.6, H.CEIL) + level(-3.6, 0) + text(4.05, -4.62, 'Горище', 'dimtext');
    s += dimH(1.0, [0, 5.54, 10, 13.2]);
    return svg([-4.5, -7.0, 22.5, 8.2], 'Розріз будинку від вхідних дверей до саду', s);
  }

  /* Фасади */
  function facade(side) {
    const long = side === 'n' || side === 's', len = long ? H.L : H.W;
    const flip = side === 'n' || side === 'e', u = v => flip ? len - v : v;
    const span = (a, w) => flip ? u(a + w) : a;
    const wall = H.outer.find(w => w.side === side), t = H.terrace, ch = H.chimney;
    let s = '';
    const chim = () => rect(span(long ? ch.x : ch.y, 0.4), -ch.top, 0.4, 2.5, 'plinth');
    s += chim();
    s += rect(0, -H.EAVE, len, H.EAVE - H.GROUND, 'plaster');
    if (!long) {
      s += poly([[0, -H.EAVE], [5, -roofY(5)], [10, -H.EAVE]], 'clad');
      for (let x = 0.25; x < 10; x += 0.25) s += line(x, -H.EAVE, x, -roofY(x), 'board');
    }
    s += rect(0, 0, len, -H.GROUND, 'plinth');
    if (long) {
      const e = H.EAVE - H.OVER * Math.tan(H.PITCH);
      s += rect(-H.OVER, -H.RIDGE, len + 2 * H.OVER, H.RIDGE - e, 'roof');
      for (let x = 0; x <= len; x += 0.5) s += line(x, -H.RIDGE, x, -e, 'seam');
    } else s += poly(chevron(y => y), 'roof');
    wall.holes.forEach(h => {
      const x = span(h.c - h.w / 2, h.w);
      s += rect(x, -h.h, h.w, h.h - h.s, h.door ? 'doorleaf' : 'pane');
      const k = Math.round(h.w / 0.95);
      if (!h.door) for (let i = 1; i < k; i++) s += line(x + h.w * i / k, -h.h, x + h.w * i / k, -h.s, 'frame');
    });
    if (side === 's') {
      s += rect(t.x, -t.h - 0.18, t.w, 0.18, 'wood') + rect(t.x, 0, t.w, 0.3, 'wood');
      t.posts.forEach(x => s += rect(x, -t.h, 0.15, t.h, 'wood'));
    } else if (side === 'n') {
      const p = H.porch;
      s += rect(span(p.x, p.w), -p.h - 0.12, p.w, 0.12, 'wood') + rect(span(p.x, p.w), 0, p.w, 0.3, 'wood');
    } else {
      s += rect(span(10, t.d), -t.h - 0.18, t.d, 0.18, 'wood') + rect(span(10, t.d), 0, t.d, 0.3, 'wood') + rect(span(12.95, 0.15), -t.h, 0.15, t.h, 'wood');
      s += rect(span(-1.3, 1.3), -2.77, 1.3, 0.12, 'wood') + rect(span(-1.3, 1.3), 0, 1.3, 0.3, 'wood');
    }
    const x0 = long ? -1 : side === 'w' ? -1.6 : -3.6;
    s += line(x0, 0.3, x0 + (long ? 18.8 : 15.2), 0.3, 'groundline');
    if (long) s += level(16, H.RIDGE) + level(16, 0) + level(16, H.EAVE);
    s += dimH(1.0, [0, len]);
    const name = { n: 'Північний', s: 'Південний', w: 'Західний', e: 'Східний' }[side];
    return svg([x0, -7, long ? 18.8 : 15.2, 8.2], name + ' фасад', s);
  }

  document.getElementById('plan').innerHTML = plan();
  document.getElementById('section').innerHTML = section();
  document.querySelectorAll('[data-facade]').forEach(el => el.innerHTML = facade(el.dataset.facade));
  document.getElementById('fallback').innerHTML = facade('s');

  /* Експлікація */
  const body = document.getElementById('rooms');
  body.innerHTML = H.rooms.map(r =>
    `<tr data-room="${r.n}"><td>${r.n}</td><th scope="row">${r.name}<span>${r.note}</span></th><td>${num(r.area, 2)}</td></tr>`).join('');
  document.getElementById('total').textContent = num(H.area, 2);
  const mark = n => document.querySelectorAll('[data-room]').forEach(e => e.classList.toggle('on', e.dataset.room === n));
  [document.getElementById('plan'), body].forEach(el => {
    el.addEventListener('pointerover', e => mark(e.target.closest('[data-room]')?.dataset.room));
    el.addEventListener('pointerleave', () => mark());
  });

  const q = H.quantities;
  document.getElementById('quantities').innerHTML = [
    ['Плита фундаменту, бетон', q.slab, 'м³'], ['Зовнішні стіни без отворів', q.walls, 'м²'],
    ['Фронтони', q.gables, 'м²'], ['Перегородки', q.partitions, 'м²'],
    ['Покрівля зі звисами', q.roof, 'м²'], ['Вікна та скляні двері', q.glass, 'м²']
  ].map(([k, v, unit]) => `<tr><th scope="row">${k}</th><td>${num(v, unit === 'м³' || v < 50 ? 1 : 0)} ${unit}</td></tr>`).join('');
})();
