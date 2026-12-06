/* Albor: Clanes del Río — juego de estrategia original hecho por fans.
 * Todo el código, el arte (dibujado por código) y los sonidos (sintetizados) son originales.
 * Licencia MIT. */
(() => {
'use strict';

// ---------------------------------------------------------------- constantes
const T = 32, MW = 64, MH = 64, NT = MW * MH, R = 7, CAP = 10, MAXPOP = 50;
const COL = ['#2f7de1', '#d6452f'], DARK = ['#1b4a8c', '#86261a'], LIGHT = ['#9cc6ff', '#ffb09f'];
const CLAN = ['Clan del Río', 'Clan de la Ceniza'];
const RES_IC = { food: '🍎', wood: '🪵', stone: '🪨' };
const RES_NM = { food: 'comida', wood: 'madera', stone: 'piedra' };
const GATHER_RATE = { food: 0.9, wood: 0.7, stone: 0.5 };

const D = {
  recolector: { kind: 'unit', name: 'Recolector', ic: '🧺', hp: 25, speed: 52, atk: 3, range: 6, cd: 1.5, sight: 5, cost: { food: 50 }, time: 10, armor: 0,
    desc: 'Recolecta recursos y construye.' },
  lancero: { kind: 'unit', name: 'Lancero', ic: '🗡️', hp: 60, speed: 58, atk: 7, range: 8, cd: 1.2, sight: 5, cost: { food: 60, wood: 20 }, time: 14, armor: 1, military: true,
    desc: 'Guerrero cuerpo a cuerpo resistente.' },
  hondero: { kind: 'unit', name: 'Hondero', ic: '🎯', hp: 32, speed: 54, atk: 4, range: 115, cd: 1.6, sight: 6, cost: { food: 30, wood: 35 }, time: 14, armor: 0, military: true, ranged: true,
    desc: 'Lanza piedras a distancia.', era: 2 },
  jinete: { kind: 'unit', name: 'Jinete', ic: '🐎', hp: 90, speed: 84, atk: 8, range: 8, cd: 1.3, sight: 6, cost: { food: 80, stone: 50 }, time: 18, armor: 1, military: true, era: 3,
    desc: 'Guerrero a caballo, rápido y fuerte.' },
  hogar: { kind: 'building', name: 'Gran Hogar', ic: '🏠', size: 3, hp: 700, cost: { wood: 200, stone: 100 }, time: 60, popAdd: 5, drop: ['food', 'wood', 'stone'], trains: ['recolector'], sight: 7, armor: 3,
    desc: 'Centro de la aldea. Entrena recolectores y recibe recursos.' },
  choza: { kind: 'building', name: 'Choza', ic: '🛖', size: 2, hp: 180, cost: { wood: 30 }, time: 14, popAdd: 5, sight: 3, armor: 2, desc: '+5 de población.' },
  almacen: { kind: 'building', name: 'Almacén', ic: '📦', size: 2, hp: 300, cost: { wood: 100 }, time: 20, drop: ['food', 'wood', 'stone'], sight: 4, armor: 2,
    desc: 'Punto de entrega de recursos cerca del bosque o la cantera.' },
  cuartel: { kind: 'building', name: 'Cuartel', ic: '⚔️', size: 3, hp: 420, cost: { wood: 125 }, time: 30, trains: ['lancero', 'hondero', 'jinete'], sight: 4, armor: 2,
    desc: 'Entrena Lanceros y Honderos.' },
  atalaya: { kind: 'building', name: 'Atalaya', ic: '🗼', size: 2, hp: 360, cost: { wood: 40, stone: 80 }, time: 30, atk: 6, range: 165, cd: 1.8, sight: 7, armor: 3, era: 2,
    desc: 'Torre que dispara a los enemigos cercanos.' },
  granja: { kind: 'building', name: 'Granja', ic: '🌾', size: 2, hp: 120, cost: { wood: 60 }, time: 12, sight: 2, armor: 0, farm: true, res: 'food', amount: 250,
    desc: 'Campo de cultivo: da comida cuando se acaban los arbustos.' },
  arbol: { kind: 'res', name: 'Árbol', res: 'wood', amount: 75 },
  arbusto: { kind: 'res', name: 'Arbusto de bayas', res: 'food', amount: 150 },
  piedra: { kind: 'res', name: 'Roca', res: 'stone', amount: 300 },
};
const BUILDABLE = ['choza', 'granja', 'almacen', 'cuartel', 'atalaya', 'hogar'];
const ERA_NAME = ['', 'Era de las Aldeas', 'Era de los Clanes', 'Era de los Reinos'], ROMAN = ['', 'I', 'II', 'III'];
const ERA_REQ = { 2: ['choza', 'granja', 'almacen', 'cuartel'], 3: ['granja', 'almacen', 'cuartel', 'atalaya'] }, ERA_NEED = { 2: 2, 3: 3 };
const RS = {
  era2: { name: 'Era de los Clanes', ic: '🏛', cost: { food: 400 }, time: 40, at: 'hogar', toEra: 2, desc: 'Desbloquea Honderos, Atalayas y mejoras.' },
  era3: { name: 'Era de los Reinos', ic: '👑', cost: { food: 700, stone: 250 }, time: 55, at: 'hogar', toEra: 3, desc: 'Desbloquea Jinetes y Escudos reforzados.' },
  herramientas: { name: 'Herramientas', ic: '⛏', cost: { food: 100, wood: 75 }, time: 25, at: 'almacen', minEra: 2, desc: '+25% velocidad de recolección.' },
  arado: { name: 'Arado', ic: '🌱', cost: { food: 120, wood: 90 }, time: 25, at: 'almacen', minEra: 2, desc: 'Las granjas nuevas dan +100 de comida.' },
  lanzas: { name: 'Puntas de bronce', ic: '🔱', cost: { food: 120, wood: 60 }, time: 30, at: 'cuartel', minEra: 2, desc: '+2 de ataque a Lanceros y Jinetes.' },
  escudos: { name: 'Escudos reforzados', ic: '🛡', cost: { food: 150, stone: 100 }, time: 30, at: 'cuartel', minEra: 3, desc: '+1 de armadura a tus guerreros.' },
};
const isRS = k => !!RS[k], QD = k => RS[k] || D[k];
const qTime = k => (RS[k] || D[k]).time;
const DIFF = {
  facil: { mult: 0.75, grace: 480, gath: 10, wave: 3, interval: 150 },
  normal: { mult: 1.0, grace: 330, gath: 16, wave: 5, interval: 110 },
  dificil: { mult: 1.3, grace: 220, gath: 22, wave: 6, interval: 85 },
};

// ---------------------------------------------------------------- utilidades
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hyp = Math.hypot;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function noise(rng, scale) {
  const gw = Math.ceil(MW / scale) + 3, g = new Float32Array(gw * gw).map(() => rng());
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / scale, fy = y / scale, ix = Math.floor(fx), iy = Math.floor(fy), u = s(fx - ix), v = s(fy - iy);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const fmtCost = c => Object.keys(c).map(k => c[k] + RES_IC[k]).join(' ');

// ---------------------------------------------------------------- sonido (sintetizado)
let actx = null;
function beep(f, dur = 0.08, type = 'square', vol = 0.05, slide = 0) {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* sin audio */ }
}
const SFX = {
  sel: () => beep(660, 0.05, 'triangle', 0.05),
  cmd: () => { beep(440, 0.05, 'triangle', 0.05); setTimeout(() => beep(550, 0.05, 'triangle', 0.04), 50); },
  done: () => { beep(523, 0.1, 'triangle', 0.06); setTimeout(() => beep(659, 0.1, 'triangle', 0.06), 100); setTimeout(() => beep(784, 0.16, 'triangle', 0.06), 200); },
  train: () => beep(700, 0.09, 'sine', 0.06, 200),
  alarm: () => { beep(300, 0.18, 'sawtooth', 0.05); setTimeout(() => beep(300, 0.18, 'sawtooth', 0.05), 260); },
  no: () => beep(160, 0.12, 'square', 0.04),
  hit: () => beep(120 + Math.random() * 60, 0.05, 'square', 0.02, -40),
};

// ---------------------------------------------------------------- estado
let G = null;
const cv = $('cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const cam = { x: 0, y: 0, z: 1 };

function newGame(diff) {
  G = {
    t: 0, diff, cfg: DIFF[diff], ents: [], byId: new Map(), nextId: 1,
    ter: new Uint8Array(NT), occ: new Int32Array(NT), vis: new Uint8Array(NT), exp: new Uint8Array(NT),
    res: [{ food: 200, wood: 200, stone: 150 }, { food: 200, wood: 200, stone: 150 }],
    projs: [], fx: [], sel: [], place: null, over: false, speed: 1, paused: false,
    ai: { t: 0, waveT: DIFF[diff].grace, waveSize: DIFF[diff].wave, waves: 0, mix: 0 },
    stats: { killed: [0, 0], lost: [0, 0], gathered: [0, 0] }, era: [1, 1], tech: [new Set(), new Set()], alertT: -99, fogT: 0, uiT: 0, miniT: 0, checkT: 0,
  };
  genMap(Math.floor(Math.random() * 1e9));
  buildTerrainCanvas();
  const h = G.ents.find(e => e.type === 'hogar' && e.owner === 0);
  cam.z = clamp(Math.min(W, H * 2) / (12 * 2 * T), 0.55, 1.4);
  centerOn(h);
  updateFog(); clampCam();
}

// ---------------------------------------------------------------- entidades
function addEnt(e) { e.id = G.nextId++; G.ents.push(e); G.byId.set(e.id, e); if (e.kind !== 'unit') setOcc(e, e.id); return e; }
function setOcc(e, v) { for (let y = 0; y < e.size; y++) for (let x = 0; x < e.size; x++) G.occ[(e.ty + y) * MW + e.tx + x] = v; }
function removeEnt(e) { if (e.dead) return; e.dead = true; if (e.kind !== 'unit') setOcc(e, 0); G.byId.delete(e.id); }
const alive = e => e && !e.dead;
function mkRes(type, tx, ty, rng) {
  if (!free(tx, ty)) return null;
  return addEnt({ kind: 'res', type, tx, ty, size: 1, x: (tx + .5) * T, y: (ty + .5) * T, amount: D[type].amount, v: Math.floor((rng ? rng() : Math.random()) * 4), owner: -1 });
}
function mkBuilding(type, owner, tx, ty, built) {
  const d = D[type];
  return addEnt({ kind: 'building', type, owner, tx, ty, size: d.size, x: (tx + d.size / 2) * T, y: (ty + d.size / 2) * T,
    hp: built ? d.hp : 1, maxHp: d.hp, built, progress: built ? 1 : 0, queue: [], rally: null, cdT: 0,
    amount: d.farm ? d.amount + (G.tech[owner].has('arado') ? 100 : 0) : 0 });
}
function mkUnit(type, owner, x, y) {
  const d = D[type];
  return addEnt({ kind: 'unit', type, owner, x, y, hp: d.hp, maxHp: d.hp, order: null, path: [], carry: 0, carryRes: null,
    cdT: 0, gT: 0, repT: 0, scanT: Math.random() * .5, face: 1, anim: Math.random() * 10, moving: false });
}

// ---------------------------------------------------------------- mapa
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const free = (x, y) => inb(x, y) && G.ter[y * MW + x] !== 1 && G.occ[y * MW + x] === 0;
const passable = free;
const walkPx = (x, y) => passable(Math.floor(x / T), Math.floor(y / T));

function genMap(seed) {
  const rng = mulberry(seed), nw = noise(rng, 9), nt = noise(rng, 5), nt2 = noise(rng, 13);
  const flip = rng() < 0.5;
  const b0 = { x: 9, y: flip ? MH - 12 : 9 }, b1 = { x: MW - 12, y: flip ? 9 : MH - 12 }; // esquina sup-izq del Gran Hogar
  const bases = [b0, b1].map(b => ({ x: b.x + 1.5, y: b.y + 1.5 }));
  const dBase = (x, y) => Math.min(...bases.map(c => hyp(x + .5 - c.x, y + .5 - c.y)));
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const n = nw(x, y), db = dBase(x, y);
    let t = 0;
    if (db > 10) { if (n < 0.24) t = 1; else if (n < 0.3) t = 2; }
    G.ter[y * MW + x] = t;
  }
  // recursos alrededor de cada base
  const cluster = (cx, cy, type, count, rad) => {
    let placed = 0;
    for (let i = 0; i < count * 6 && placed < count; i++) {
      const a = rng() * Math.PI * 2, r = rng() * rad;
      const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
      if (dBase(x, y) < 3.5) continue;
      if (inb(x, y) && G.ter[y * MW + x] !== 1 && mkRes(type, x, y, rng)) placed++;
    }
  };
  for (const c of bases) {
    const a0 = rng() * Math.PI * 2;
    cluster(c.x + Math.cos(a0) * 5, c.y + Math.sin(a0) * 5, 'arbusto', 6, 1.6);
    cluster(c.x + Math.cos(a0 + 2.1) * 7, c.y + Math.sin(a0 + 2.1) * 7, 'piedra', 5, 1.3);
    cluster(c.x + Math.cos(a0 + 4.2) * 8, c.y + Math.sin(a0 + 4.2) * 8, 'arbol', 22, 3);
    cluster(c.x + Math.cos(a0 + 3.2) * 9, c.y + Math.sin(a0 + 3.2) * 9, 'arbol', 14, 2.5);
  }
  // bosques y recursos dispersos
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (G.ter[y * MW + x] !== 0 || dBase(x, y) < 8) continue;
    if (nt(x, y) * 0.65 + nt2(x, y) * 0.35 > 0.64 && rng() < 0.8) mkRes('arbol', x, y, rng);
  }
  for (let i = 0; i < 9; i++) cluster(4 + rng() * (MW - 8), 4 + rng() * (MH - 8), 'arbusto', 5, 1.5);
  for (let i = 0; i < 8; i++) cluster(4 + rng() * (MW - 8), 4 + rng() * (MH - 8), 'piedra', 5, 1.4);
  // garantizar un camino entre las dos bases
  const reach = () => {
    const seen = new Uint8Array(NT), q = [Math.floor(bases[0].y) * MW + Math.floor(bases[0].x)], goal = Math.floor(bases[1].y) * MW + Math.floor(bases[1].x);
    seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop(); if (i === goal) return true;
      const x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, ni = ny * MW + nx;
        if (free(nx, ny) && !seen[ni]) { seen[ni] = 1; q.push(ni); }
      }
    }
    return false;
  };
  if (!reach()) {
    let x = bases[0].x, y = bases[0].y; const steps = Math.ceil(hyp(bases[1].x - x, bases[1].y - y) * 2);
    for (let s = 0; s <= steps; s++) {
      const px = Math.floor(x + (bases[1].x - x) * s / steps), py = Math.floor(y + (bases[1].y - y) * s / steps);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const cx = px + dx, cy = py + dy; if (!inb(cx, cy)) continue;
        const i = cy * MW + cx; if (G.ter[i] === 1) G.ter[i] = 2;
        const e = G.byId.get(G.occ[i]); if (e && e.kind === 'res') removeEnt(e);
      }
    }
  }
  [b0, b1].forEach((b, o) => {
    for (let y = -1; y <= 3; y++) for (let x = -1; x <= 3; x++) { const e = G.byId.get(G.occ[(b.y + y) * MW + b.x + x]); if (e) removeEnt(e); }
    const h = mkBuilding('hogar', o, b.x, b.y, true);
    const spots = adjacentFree(h, 3);
    spots.forEach(s => mkUnit('recolector', o, s.x, s.y));
  });
  G.ents = G.ents.filter(e => !e.dead);
}

function adjacentFree(b, n) {
  const out = [];
  for (let r = 1; r < 6 && out.length < n; r++)
    for (let y = b.ty - r; y < b.ty + b.size + r && out.length < n; y++)
      for (let x = b.tx - r; x < b.tx + b.size + r && out.length < n; x++) {
        if (x > b.tx - r && x < b.tx + b.size + r - 1 && y > b.ty - r && y < b.ty + b.size + r - 1) continue;
        if (free(x, y) && !out.some(o => o.tx === x && o.ty === y)) out.push({ tx: x, ty: y, x: (x + .5) * T, y: (y + .5) * T });
      }
  return out;
}

// ---------------------------------------------------------------- A*
const gS = new Float32Array(NT), from = new Int32Array(NT), stamp = new Uint32Array(NT), closed = new Uint32Array(NT);
let curStamp = 0;
const hF = [], hI = [];
function hpush(f, i) { hF.push(f); hI.push(i); let k = hF.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (hF[p] <= hF[k]) break; [hF[p], hF[k]] = [hF[k], hF[p]]; [hI[p], hI[k]] = [hI[k], hI[p]]; k = p; } }
function hpop() {
  const i = hI[0], lf = hF.pop(), li = hI.pop();
  if (hF.length) { hF[0] = lf; hI[0] = li; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hF.length && hF[l] < hF[m]) m = l; if (r < hF.length && hF[r] < hF[m]) m = r; if (m === k) break; [hF[m], hF[k]] = [hF[k], hF[m]]; [hI[m], hI[k]] = [hI[k], hI[m]]; k = m; } }
  return i;
}
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
function astar(sx, sy, isGoal, hx, hy, limit = 4000) {
  curStamp++; hF.length = 0; hI.length = 0;
  const s = sy * MW + sx; gS[s] = 0; stamp[s] = curStamp; from[s] = -1; hpush(0, s);
  let best = s, bestH = 1e9, n = 0;
  while (hF.length && n++ < limit) {
    const i = hpop(); if (closed[i] === curStamp) continue; closed[i] = curStamp;
    const x = i % MW, y = (i / MW) | 0;
    if (isGoal(x, y)) { best = i; bestH = -1; break; }
    const hh = hyp(x - hx, y - hy); if (hh < bestH) { bestH = hh; best = i; }
    for (const [dx, dy, c] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!passable(nx, ny)) continue;
      if (dx && dy && (!passable(x + dx, y) || !passable(x, y + dy))) continue;
      const ni = ny * MW + nx; if (closed[ni] === curStamp) continue;
      const ng = gS[i] + c;
      if (stamp[ni] !== curStamp || ng < gS[ni]) {
        stamp[ni] = curStamp; gS[ni] = ng; from[ni] = i;
        const ax = Math.abs(nx - hx), ay = Math.abs(ny - hy);
        hpush(ng + Math.max(ax, ay) + 0.414 * Math.min(ax, ay), ni);
      }
    }
  }
  const out = []; let i = best;
  while (i !== s && i >= 0) { out.push({ x: (i % MW + .5) * T, y: (((i / MW) | 0) + .5) * T }); i = from[i]; }
  out.reverse();
  return out;
}
function los(x0, y0, x1, y1) {
  const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 8);
  for (let k = 1; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
    if (!walkPx(x, y) || !walkPx(x + R, y) || !walkPx(x - R, y) || !walkPx(x, y + R) || !walkPx(x, y - R)) return false;
  }
  return true;
}
function smooth(u, p) {
  if (p.length < 2) return p;
  const out = []; let cx = u.x, cy = u.y, i = 0;
  while (i < p.length) {
    let j = i;
    while (j + 1 < p.length && j - i < 8 && los(cx, cy, p[j + 1].x, p[j + 1].y)) j++;
    out.push(p[j]); cx = p[j].x; cy = p[j].y; i = j + 1;
  }
  return out;
}
const ttx = u => Math.floor(u.x / T), tty = u => Math.floor(u.y / T);
function pathToPoint(u, x, y) {
  const gx = clamp(Math.floor(x / T), 0, MW - 1), gy = clamp(Math.floor(y / T), 0, MH - 1);
  let p = astar(ttx(u), tty(u), (a, b) => a === gx && b === gy, gx, gy);
  if (p.length && passable(gx, gy) && Math.floor(p[p.length - 1].x / T) === gx && Math.floor(p[p.length - 1].y / T) === gy) p[p.length - 1] = { x, y };
  if (!p.length && passable(gx, gy)) p = [{ x, y }];
  u.path = smooth(u, p);
}
function pathToEnt(u, e) {
  let p;
  if (e.kind === 'unit') {
    const gx = ttx(e), gy = tty(e);
    p = astar(ttx(u), tty(u), (a, b) => Math.max(Math.abs(a - gx), Math.abs(b - gy)) <= 1, gx, gy);
    p.push({ x: e.x, y: e.y });
  } else {
    const x0 = e.tx, y0 = e.ty, x1 = e.tx + e.size - 1, y1 = e.ty + e.size - 1;
    const isG = (a, b) => { const dx = Math.max(x0 - a, 0, a - x1), dy = Math.max(y0 - b, 0, b - y1); return Math.max(dx, dy) === 1; };
    p = astar(ttx(u), tty(u), isG, (x0 + x1) / 2, (y0 + y1) / 2);
    if (!p.length) { const c = closestOnRect(u.x, u.y, e); p = [{ x: c.x + Math.sign(u.x - c.x) * 3, y: c.y + Math.sign(u.y - c.y) * 3 }]; }
  }
  u.path = smooth(u, p);
}
function closestOnRect(x, y, e) { return { x: clamp(x, e.tx * T, (e.tx + e.size) * T), y: clamp(y, e.ty * T, (e.ty + e.size) * T) }; }
function distTo(u, e) {
  if (e.kind === 'unit') return Math.max(0, hyp(u.x - e.x, u.y - e.y) - 2 * R);
  const c = closestOnRect(u.x, u.y, e); return hyp(u.x - c.x, u.y - c.y);
}
const TOUCH = 26;

// ---------------------------------------------------------------- consultas
const owned = (o, k) => G.ents.filter(e => e.owner === o && !e.dead && (!k || e.kind === k));
function popUsed(o) { let n = 0; for (const e of G.ents) if (e.kind === 'unit' && e.owner === o && !e.dead) n++; return n; }
function popCap(o) { let n = 0; for (const e of G.ents) if (e.kind === 'building' && e.owner === o && e.built && !e.dead) n += D[e.type].popAdd || 0; return Math.min(MAXPOP, n); }
const afford = (o, c) => Object.keys(c).every(k => G.res[o][k] >= c[k]);
function pay(o, c) { if (!afford(o, c)) return false; for (const k in c) G.res[o][k] -= c[k]; return true; }
function refund(o, c) { for (const k in c) G.res[o][k] += c[k]; }
const isSrc = (e, rt, o) => !e.dead && D[e.type].res === rt && (e.kind === 'res' || (D[e.type].farm && e.built && e.owner === o));
function nearestRes(rt, x, y, maxD = 1e9, o = -2) {
  let best = null, bd = maxD;
  for (const e of G.ents) if (isSrc(e, rt, o)) { const d = hyp(e.x - x, e.y - y) + (e.kind === 'building' ? farmLoad(e) * 64 : 0); if (d < bd) { bd = d; best = e; } }
  return best;
}
function farmLoad(f) { let n = 0; for (const u of G.ents) if (u.kind === 'unit' && !u.dead && u.order && u.order.t === 'gather' && u.order.target === f) n++; return n; }
const armorOf = t => (D[t.type].armor || 0) + (t.kind === 'unit' && D[t.type].military && G.tech[t.owner].has('escudos') ? 1 : 0);
const atkOf = u => D[u.type].atk + ((u.type === 'lancero' || u.type === 'jinete') && G.tech[u.owner].has('lanzas') ? 2 : 0);
const unlocked = (o, k) => ((RS[k] || D[k]).era || 1) <= G.era[o];
function eraReqMet(o, to) { const have = new Set(G.ents.filter(e => !e.dead && e.owner === o && e.kind === 'building' && e.built).map(e => e.type)); return ERA_REQ[to].filter(t => have.has(t)).length >= ERA_NEED[to]; }
const researching = (o, k) => G.ents.some(b => !b.dead && b.owner === o && b.queue && b.queue.some(q => q.type === k));
function rsAvailable(o, k) {
  const r = RS[k]; if (G.tech[o].has(k) || researching(o, k)) return false;
  if (r.toEra) return G.era[o] === r.toEra - 1 && !researching(o, 'era' + (r.toEra));
  return G.era[o] >= r.minEra;
}
function research(b, k) {
  const r = RS[k];
  if (r.toEra && !eraReqMet(b.owner, r.toEra)) { if (b.owner === 0) { toast('Necesitas ' + ERA_NEED[r.toEra] + ' de: ' + ERA_REQ[r.toEra].map(t => D[t].name).join(', ')); SFX.no(); } return false; }
  if (!rsAvailable(b.owner, k)) return false;
  return train(b, k);
}
function applyResearch(o, k) {
  const r = RS[k];
  if (r.toEra) { G.era[o] = r.toEra; if (o === 0) { SFX.done(); toast('¡Avanzaste a la ' + ERA_NAME[r.toEra] + '!'); } else toast('El Clan de la Ceniza avanzó a la ' + ERA_NAME[r.toEra]); }
  else { G.tech[o].add(k); if (o === 0) { SFX.done(); toast(r.name + ': investigación completa'); } }
}
function nearestDrop(o, rt, x, y) {
  let best = null, bd = 1e9;
  for (const e of G.ents) if (e.kind === 'building' && e.owner === o && e.built && !e.dead && (D[e.type].drop || []).includes(rt)) { const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
  return best;
}
function canSee(o, e) {
  if (o === 1 || e.owner === o) return true;
  if (e.kind === 'unit') return G.vis[tty(e) * MW + ttx(e)] === 1;
  for (let y = 0; y < e.size; y++) for (let x = 0; x < e.size; x++) if (G.vis[(e.ty + y) * MW + e.tx + x]) return true;
  return false;
}
function nearestEnemy(u, rad, withBuildings) {
  let best = null, bd = rad;
  for (const e of G.ents) {
    if (e.dead || e.owner < 0 || e.owner === u.owner) continue;
    if (e.kind === 'building' && !withBuildings) continue;
    if (!canSee(u.owner, e)) continue;
    let d = distTo(u, e); if (e.kind === 'building') d += 40;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// ---------------------------------------------------------------- órdenes
function setOrder(u, o) { u.order = o; u.path = []; u.repT = 0; u.gT = 0; }
function orderGather(u, r) { setOrder(u, { t: 'gather', target: r }); }
function orderBuild(u, b) { setOrder(u, { t: 'build', target: b }); }
function orderAttack(u, e) { setOrder(u, { t: 'attack', target: e }); }
function orderMove(u, x, y) { setOrder(u, { t: 'move', x, y }); pathToPoint(u, x, y); }
function orderAMove(u, x, y) { setOrder(u, { t: 'amove', x, y }); pathToPoint(u, x, y); }

function placeBuilding(o, type, tx, ty) {
  if (!canPlace(type, tx, ty, o)) return null;
  if (!pay(o, D[type].cost)) return null;
  const b = mkBuilding(type, o, tx, ty, false);
  for (const u of G.ents) if (u.kind === 'unit' && !u.dead && !walkPx(u.x, u.y)) {
    const s = adjacentFree(b, 1)[0]; if (s) { u.x = s.x; u.y = s.y; u.path = []; }
  }
  return b;
}
function canPlace(type, tx, ty, o) {
  const s = D[type].size;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    if (!free(tx + x, ty + y)) return false;
    if (o === 0 && !G.exp[(ty + y) * MW + tx + x]) return false;
  }
  return true;
}
function train(b, type) {
  const d = RS[type] || D[type];
  if (b.queue.length >= 5) { if (b.owner === 0) toast('La cola está llena'); return false; }
  if (!pay(b.owner, d.cost)) { if (b.owner === 0) { toast('Faltan recursos: ' + fmtCost(d.cost)); SFX.no(); } return false; }
  b.queue.push({ type, t: 0 });
  return true;
}

// ---------------------------------------------------------------- simulación
function update(dt) {
  G.t += dt;
  for (const e of G.ents) {
    if (e.dead) continue;
    if (e.kind === 'unit') updUnit(e, dt);
    else if (e.kind === 'building') updBuilding(e, dt);
  }
  separate();
  for (const p of G.projs) {
    if (!alive(p.target)) { p.dead = true; continue; }
    const dx = p.target.x - p.x, dy = p.target.y - p.y, d = hyp(dx, dy), st = 320 * dt;
    if (d <= st) { p.dead = true; damage(p.target, p.dmg, p.src); }
    else { p.x += dx / d * st; p.y += dy / d * st; }
  }
  G.projs = G.projs.filter(p => !p.dead);
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter(f => f.t < f.life);
  G.ai.t += dt; if (G.ai.t >= 1) { G.ai.t = 0; aiTick(); }
  G.fogT += dt; if (G.fogT > 0.25) { G.fogT = 0; updateFog(); }
  G.checkT += dt; if (G.checkT > 1) { G.checkT = 0; checkEnd(); }
  if (G.ents.some(e => e.dead)) { G.ents = G.ents.filter(e => !e.dead); G.sel = G.sel.filter(alive); }
}

function updBuilding(b, dt) {
  const d = D[b.type];
  if (!b.built) return;
  if (b.queue.length) {
    const q = b.queue[0];
    if (isRS(q.type)) { q.t += dt; if (q.t >= qTime(q.type)) { b.queue.shift(); applyResearch(b.owner, q.type); } }
    else if (popUsed(b.owner) < popCap(b.owner)) {
      q.blocked = false; q.t += dt;
      if (q.t >= D[q.type].time) {
        const s = adjacentFree(b, 1)[0];
        if (s) {
          b.queue.shift();
          const u = mkUnit(q.type, b.owner, s.x, s.y);
          if (b.owner === 0) SFX.train();
          if (b.rally) {
            if (b.rally.ent && alive(b.rally.ent) && b.rally.ent.kind === 'res' && u.type === 'recolector') orderGather(u, b.rally.ent);
            else orderMove(u, b.rally.x, b.rally.y);
          }
        }
      }
    } else { if (!q.blocked && b.owner === 0) toast('Población al máximo: construye chozas'); q.blocked = true; }
  }
  if (d.atk) {
    b.cdT -= dt;
    if (b.cdT <= 0) {
      const u = { x: b.x, y: b.y, owner: b.owner };
      let best = null, bd = d.range;
      for (const e of G.ents) if (e.kind === 'unit' && !e.dead && e.owner !== b.owner && e.owner >= 0) { const dd = hyp(e.x - b.x, e.y - b.y); if (dd < bd && canSee(b.owner, e)) { bd = dd; best = e; } }
      if (best) { b.cdT = d.cd; G.projs.push({ x: b.x, y: b.y, z0: 50, target: best, dmg: d.atk + (G.era[b.owner] - 1) * 2, src: b }); }
    }
  }
}

function updUnit(u, dt) {
  const d = D[u.type];
  u.cdT -= dt; u.repT -= dt; u.scanT -= dt; u.moving = false;
  const o = u.order;
  // adquisición automática de objetivos
  if (d.military && u.scanT <= 0 && (!o || o.t === 'amove')) {
    u.scanT = 0.4;
    const e = nearestEnemy(u, d.sight * T + (o ? 40 : 0), !!o);
    if (e) { const back = o; setOrder(u, { t: 'attack', target: e, back }); }
  }
  const ord = u.order;
  if (!ord) { u.path = []; return; }
  switch (ord.t) {
    case 'move':
      if (!moveAlong(u, dt)) u.order = null;
      break;
    case 'amove':
      if (!moveAlong(u, dt)) {
        // al llegar, buscar el siguiente objetivo conocido
        if (u.owner === 1) {
          const tgt = closestOf(G.ents.filter(e => e.owner === 0 && e.kind === 'building' && !e.dead), u.x, u.y);
          if (tgt && hyp(tgt.x - ord.x, tgt.y - ord.y) > 10) orderAMove(u, tgt.x, tgt.y); else u.order = null;
        } else u.order = null;
      }
      break;
    case 'attack': {
      const t = ord.target;
      if (!alive(t) || !canSee(u.owner, t)) { endAttack(u); break; }
      const inR = distTo(u, t) <= d.range + (t.kind === 'building' ? 18 : 0) + (d.ranged ? 0 : 4);
      if (inR) {
        u.path = []; u.face = isoX(t.x, t.y) > isoX(u.x, u.y) ? 1 : -1;
        if (u.cdT <= 0) {
          u.cdT = d.cd; u.atkT = 0.25;
          if (d.ranged) G.projs.push({ x: u.x, y: u.y, z0: 12, target: t, dmg: atkOf(u), src: u, stone: true });
          else damage(t, atkOf(u), u);
        }
      } else {
        if (ord.back && ord.back.t === 'amove' && distTo(u, t) > d.sight * T * 1.8) { endAttack(u); break; }
        if (!u.path.length || u.repT <= 0) { pathToEnt(u, t); u.repT = t.kind === 'unit' ? 0.8 : 3; }
        moveAlong(u, dt);
      }
      break;
    }
    case 'gather': {
      let r = ord.target;
      if (alive(r) && r.kind === 'building' && !r.built) { setOrder(u, { t: 'build', target: r, thenGather: true }); break; }
      if (!alive(r)) {
        r = nearestRes(u.lastRt, u.x, u.y, 9 * T, u.owner);
        if (!r) { if (u.carry > 0) setOrder(u, { t: 'return' }); else u.order = null; break; }
        ord.target = r; u.path = [];
      }
      const rt = D[r.type].res;
      u.lastRes = r; u.lastRt = rt;
      if (u.carry > 0 && u.carryRes !== rt) { u.carry = 0; }
      u.carryRes = rt;
      if (u.carry >= CAP) { setOrder(u, { t: 'return' }); break; }
      if (distTo(u, r) <= TOUCH) {
        u.path = []; u.face = isoX(r.x, r.y) > isoX(u.x, u.y) ? 1 : -1; u.working = true;
        u.gT += dt;
        const per = 1 / (GATHER_RATE[rt] * (G.tech[u.owner].has('herramientas') ? 1.25 : 1) * (r.kind === 'building' ? 0.8 : 1));
        while (u.gT >= per && r.amount > 0 && u.carry < CAP) { u.gT -= per; r.amount--; u.carry++; }
        if (r.amount <= 0) { removeEnt(r); G.fx.push({ k: 'dust', x: r.x, y: r.y, t: 0, life: .6 }); if (r.kind === 'building' && r.owner === 0) toast('Una granja se agotó'); }
      } else {
        u.working = false;
        if (!u.path.length) {
          if (u.repT > 0) break;
          pathToEnt(u, r); u.repT = 1;
          if (!u.path.length && distTo(u, r) > TOUCH) { // inaccesible: buscar otro
            const alt = nearestResExcept(rt, u.x, u.y, r, u.owner); if (alt) ord.target = alt;
          }
        }
        moveAlong(u, dt);
      }
      break;
    }
    case 'return': {
      const dp = nearestDrop(u.owner, u.carryRes, u.x, u.y);
      if (!dp || !u.carry) { u.order = null; if (u.carry === 0 && alive(u.lastRes)) orderGather(u, u.lastRes); break; }
      if (ord.dp !== dp) { ord.dp = dp; u.path = []; }
      if (distTo(u, dp) <= TOUCH) {
        const m = u.owner === 1 ? G.cfg.mult : 1, amt = Math.round(u.carry * m);
        G.res[u.owner][u.carryRes] += amt; G.stats.gathered[u.owner] += amt;
        if (u.owner === 0 && onScreen(u)) G.fx.push({ k: 'txt', x: u.x, y: u.y - 14, t: 0, life: 1, s: '+' + amt + RES_IC[u.carryRes] });
        u.carry = 0;
        if (alive(u.lastRes)) orderGather(u, u.lastRes);
        else { const r = nearestRes(u.lastRt, u.x, u.y, 10 * T, u.owner); if (r) orderGather(u, r); else u.order = null; }
      } else {
        if (!u.path.length && u.repT <= 0) { pathToEnt(u, dp); u.repT = 1; }
        moveAlong(u, dt);
      }
      break;
    }
    case 'build': {
      const b = ord.target;
      if (!alive(b) || b.built) {
        u.order = null;
        if (alive(b) && b.built && D[b.type].farm && b.owner === u.owner) { orderGather(u, b); break; }
        if (alive(b) && b.built && (D[b.type].drop || []).length && u.owner === 0) {
          const r = nearestRes(b.type === 'almacen' ? (nearestRes('wood', b.x, b.y, 6 * T) ? 'wood' : 'stone') : 'food', b.x, b.y, 8 * T);
          if (r) orderGather(u, r);
        }
        break;
      }
      if (distTo(u, b) <= TOUCH) {
        u.path = []; u.working = true; u.face = isoX(b.x, b.y) > isoX(u.x, u.y) ? 1 : -1;
        const bt = D[b.type].time;
        b.progress += dt / bt; b.hp = Math.min(b.maxHp, b.hp + b.maxHp * dt / bt);
        if (b.progress >= 1) {
          b.progress = 1; b.built = true;
          if (b.owner === 0) { SFX.done(); toast(D[b.type].name + ' terminado'); }
        }
      } else {
        u.working = false;
        if (!u.path.length && u.repT <= 0) { pathToEnt(u, b); u.repT = 1; }
        moveAlong(u, dt);
      }
      break;
    }
  }
}
function nearestResExcept(rt, x, y, ex, o) {
  let best = null, bd = 12 * T;
  for (const e of G.ents) if (e !== ex && isSrc(e, rt, o)) { const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
  return best;
}
function closestOf(list, x, y) { let b = null, bd = 1e12; for (const e of list) { const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; }
function endAttack(u) {
  const back = u.order && u.order.back;
  if (back && back.t === 'amove') orderAMove(u, back.x, back.y); else { u.order = null; u.path = []; }
}
function moveAlong(u, dt) {
  if (!u.path.length) return false;
  const p = u.path[0], dx = p.x - u.x, dy = p.y - u.y, d = hyp(dx, dy), st = D[u.type].speed * dt;
  if (Math.abs(dx - dy) > 0.5) u.face = dx - dy > 0 ? 1 : -1;
  u.moving = true; u.working = false; u.anim += dt * 10;
  if (d <= st) { tryMove(u, p.x, p.y); u.path.shift(); }
  else tryMove(u, u.x + dx / d * st, u.y + dy / d * st);
  return true;
}
function tryMove(u, nx, ny) {
  if (walkPx(nx, ny) || !walkPx(u.x, u.y)) { u.x = nx; u.y = ny; return; }
  if (walkPx(nx, u.y)) { u.x = nx; return; }
  if (walkPx(u.x, ny)) { u.y = ny; return; }
  u.path = [];
}
function separate() {
  const us = G.ents.filter(e => e.kind === 'unit' && !e.dead);
  for (let i = 0; i < us.length; i++) {
    const a = us[i];
    for (let j = i + 1; j < us.length; j++) {
      const b = us[j], dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) >= 2 * R || Math.abs(dy) >= 2 * R) continue;
      let d = hyp(dx, dy);
      if (d >= 2 * R) continue;
      let nx, ny;
      if (d < 0.01) { const an = Math.random() * 6.28; nx = Math.cos(an); ny = Math.sin(an); d = 0; } else { nx = dx / d; ny = dy / d; }
      const push = (2 * R - d) * 0.25;
      const wa = a.working ? 0.2 : 1, wb = b.working ? 0.2 : 1;
      if (walkPx(a.x - nx * push * wa, a.y - ny * push * wa)) { a.x -= nx * push * wa; a.y -= ny * push * wa; }
      if (walkPx(b.x + nx * push * wb, b.y + ny * push * wb)) { b.x += nx * push * wb; b.y += ny * push * wb; }
    }
  }
}
function damage(t, amt, src) {
  if (!alive(t)) return;
  const dmg = Math.max(1, amt - armorOf(t));
  t.hp -= dmg; t.hitT = 0.15;
  if (onScreen(t)) SFX.hit();
  if (t.owner === 0 && G.t - G.alertT > 20) { G.alertT = G.t; SFX.alarm(); toast('¡Nos atacan!'); G.ping = { x: t.x, y: t.y, t: G.t }; }
  if (t.owner === 1 && src && alive(src)) G.ai.threat = src;
  if (t.kind === 'unit' && alive(src) && src.kind === 'unit') {
    if (D[t.type].military && (!t.order || t.order.t === 'move' && t.owner === 1)) setOrder(t, { t: 'attack', target: src });
    // aliados cercanos acuden
    for (const a of G.ents) if (a.kind === 'unit' && a.owner === t.owner && !a.dead && D[a.type].military && !a.order && hyp(a.x - t.x, a.y - t.y) < 6 * T) setOrder(a, { t: 'attack', target: src });
  }
  if (t.hp <= 0) {
    removeEnt(t);
    G.stats.lost[t.owner]++; if (src && src.owner >= 0) G.stats.killed[src.owner]++;
    G.fx.push({ k: t.kind === 'building' ? 'ruin' : 'death', x: t.x, y: t.y, t: 0, life: t.kind === 'building' ? 12 : 1.2, s: t.size, o: t.owner });
    if (t.kind === 'building') for (const q of t.queue) refund(t.owner, QD(q.type).cost);
  }
}

// ---------------------------------------------------------------- IA
function findSpot(o, type, cx, cy, rmin, rmax) {
  const s = D[type].size;
  for (let r = rmin; r <= rmax; r++) {
    const cands = [];
    for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2 + r; cands.push([Math.round(cx + Math.cos(an) * r - s / 2), Math.round(cy + Math.sin(an) * r - s / 2)]); }
    for (const [x, y] of cands) {
      let ok = true;
      for (let yy = -1; yy <= s && ok; yy++) for (let xx = -1; xx <= s && ok; xx++) {
        const inside = xx >= 0 && yy >= 0 && xx < s && yy < s;
        if (inside ? !free(x + xx, y + yy) : (inb(x + xx, y + yy) && G.occ[(y + yy) * MW + x + xx] && G.byId.get(G.occ[(y + yy) * MW + x + xx]).kind === 'building')) ok = false;
      }
      if (ok) return { x, y };
    }
  }
  return null;
}
function aiBuild(type, cx, cy, gatherers, n) {
  const sp = findSpot(1, type, cx, cy, 3, 12); if (!sp) return false;
  const b = placeBuilding(1, type, sp.x, sp.y); if (!b) return false;
  const bs = gatherers.slice().sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y)).slice(0, n);
  bs.forEach(u => orderBuild(u, b));
  return true;
}
function aiTick() {
  const me = 1, A = G.ai, res = G.res[me], cfg = G.cfg;
  const mine = owned(me), units = mine.filter(e => e.kind === 'unit'), blds = mine.filter(e => e.kind === 'building');
  const gath = units.filter(u => u.type === 'recolector'), army = units.filter(u => D[u.type].military);
  const hogar = blds.find(b => b.type === 'hogar' && b.built) || blds[0];
  if (!hogar) return;
  const has = t => blds.some(b => b.type === t);
  const building = t => blds.some(b => b.type === t && !b.built);
  const queued = blds.reduce((n, b) => n + b.queue.length, 0);
  const pop = units.length, cap = popCap(me);
  // obras sin constructores
  for (const b of blds) if (!b.built && !gath.some(g => g.order && g.order.t === 'build' && g.order.target === b)) {
    const g = closestOf(gath, b.x, b.y); if (g) orderBuild(g, b);
  }
  // población
  if (cap - pop - queued <= 2 && cap < MAXPOP && !building('choza') && res.wood >= 30) aiBuild('choza', hogar.x / T, hogar.y / T, gath, 1);
  // recolectores
  if (hogar.built && hogar.type === 'hogar' && hogar.queue.length < 2 && gath.length + hogar.queue.length < cfg.gath && res.food >= 50) train(hogar, 'recolector');
  // edificios
  if (!has('cuartel') && gath.length >= 6 && res.wood >= 125) aiBuild('cuartel', hogar.x / T, hogar.y / T, gath, 2);
  if (!has('almacen') && gath.length >= 9 && res.wood >= 100) {
    const tr = nearestRes('wood', hogar.x, hogar.y);
    if (tr) aiBuild('almacen', tr.x / T, tr.y / T, gath, 1);
  }
  if (G.diff !== 'facil' && has('cuartel') && blds.filter(b => b.type === 'atalaya').length < (G.diff === 'dificil' ? 2 : 1) && res.stone >= 80 && res.wood >= 90 && G.t > 240)
    aiBuild('atalaya', hogar.x / T, hogar.y / T, gath, 1);
  // ejército
  for (const c of blds.filter(b => b.type === 'cuartel' && b.built)) {
    if (c.queue.length >= 2) continue;
    let type = (A.mix % 3 === 2 && unlocked(me, 'hondero')) ? 'hondero' : 'lancero';
    if (unlocked(me, 'jinete') && A.mix % 2 === 0 && res.stone >= 50) type = 'jinete';
    const reserve = cap - pop - queued <= 2 ? 30 : 0;
    const ec = G.era[me] === 1 && gath.length >= 10 ? 200 : 0; // ahorra para avanzar de era
    if (res.food >= D[type].cost.food + ec && res.wood >= (D[type].cost.wood || 0) + reserve && res.stone >= (D[type].cost.stone || 0)) { train(c, type); A.mix++; }
  }
  // granjas cuando escasean los arbustos
  const farms = blds.filter(b => b.type === 'granja').length;
  if (!nearestRes('food', hogar.x, hogar.y, 10 * T, -2) && farms < Math.ceil(gath.length / 3) && res.wood >= 60 && !building('granja')) aiBuild('granja', hogar.x / T, hogar.y / T, gath, 1);
  // eras e investigaciones
  if (hogar.type === 'hogar' && hogar.built && hogar.queue.length === 0) {
    const nx = 'era' + (G.era[me] + 1);
    if (RS[nx] && rsAvailable(me, nx) && eraReqMet(me, G.era[me] + 1) && gath.length >= (G.era[me] === 1 ? 11 : 15) && afford(me, RS[nx].cost)) train(hogar, nx);
  }
  for (const b of blds) if (b.built && !b.queue.some(q => isRS(q.type))) for (const k of Object.keys(RS)) {
    if (RS[k].at !== b.type || RS[k].toEra || !rsAvailable(me, k)) continue;
    const c = RS[k].cost; if (res.food >= (c.food || 0) + 100 && res.wood >= (c.wood || 0) + 50 && res.stone >= (c.stone || 0) && train(b, k)) { b.queue.unshift(b.queue.pop()); break; }
  }
  // asignar recolectores ociosos
  const cnt = { food: 0, wood: 0, stone: 0 };
  for (const g of gath) if (g.order && (g.order.t === 'gather' || g.order.t === 'return') && g.lastRt) cnt[g.lastRt]++;
  for (const g of gath) {
    if (g.order) continue;
    const want = { food: 0.45, wood: 0.4, stone: 0.15 };
    let pick = 'food', worst = 1e9;
    for (const k in want) { const v = cnt[k] / (want[k] * Math.max(1, gath.length)); if (v < worst) { worst = v; pick = k; } }
    const r = nearestRes(pick, hogar.x, hogar.y, 1e9, me) || nearestRes('wood', hogar.x, hogar.y);
    if (r) { orderGather(g, r); cnt[pick]++; }
  }
  // defensa
  let threat = null;
  for (const e of G.ents) if (e.owner === 0 && e.kind === 'unit' && !e.dead && blds.some(b => hyp(b.x - e.x, b.y - e.y) < 10 * T)) { threat = e; break; }
  if (threat) for (const a of army) if (!a.order || a.order.t !== 'attack') setOrder(a, { t: 'attack', target: threat });
  // oleadas de ataque
  if (!threat && G.t >= A.waveT && army.length >= A.waveSize) {
    const tgt = closestOf(G.ents.filter(e => e.owner === 0 && e.kind === 'building' && !e.dead), hogar.x, hogar.y);
    if (tgt) {
      for (const a of army) orderAMove(a, tgt.x, tgt.y);
      A.waves++; A.waveSize += 2; A.waveT = G.t + cfg.interval;
    }
  }
}

// ---------------------------------------------------------------- niebla
function updateFog() {
  if (G.noFog) return;
  G.vis.fill(0);
  for (const e of G.ents) {
    if (e.owner !== 0 || e.dead) continue;
    if (e.kind === 'building' && !e.built && e.progress <= 0) continue;
    const s = D[e.type].sight, cx = e.x / T, cy = e.y / T, r2 = s * s;
    for (let y = Math.floor(cy - s); y <= cy + s; y++) for (let x = Math.floor(cx - s); x <= cx + s; x++) {
      if (!inb(x, y)) continue;
      const dx = x + .5 - cx, dy = y + .5 - cy;
      if (dx * dx + dy * dy <= r2) { G.vis[y * MW + x] = 1; G.exp[y * MW + x] = 1; }
    }
  }
  const id = fogCtx.createImageData(MW, MH);
  for (let i = 0; i < NT; i++) id.data[i * 4 + 3] = G.vis[i] ? 0 : G.exp[i] ? 120 : 255;
  fogCtx.putImageData(id, 0, 0);
}
function checkEnd() {
  if (G.over) return;
  for (const o of [0, 1]) {
    if (!G.ents.some(e => e.owner === o && e.kind === 'building' && !e.dead)) {
      G.over = true;
      const win = o === 1;
      setTimeout(() => {
        $('endT').textContent = win ? '¡Victoria!' : 'Derrota';
        $('endS').innerHTML = (win ? 'El Clan de la Ceniza ha caído. El valle es tuyo.' : 'Tu aldea fue destruida. El Clan de la Ceniza domina el valle.') +
          `<br><br>Tiempo: ${fmtTime(G.t)} · Enemigos derrotados: ${G.stats.killed[0]} · Unidades y edificios perdidos: ${G.stats.lost[0]} · Recursos reunidos: ${G.stats.gathered[0]}`;
        show('end'); (win ? SFX.done : SFX.alarm)();
      }, 1200);
    }
  }
}

// ---------------------------------------------------------------- gráficos (vista isométrica 2.5D, todo dibujado por código)
const isoX = (x, y) => x - y, isoY = (x, y) => (x + y) / 2;
function ell(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
const ISO_OX = MH * T, ISO_W = (MW + MH) * T, ISO_H = (MW + MH) * T / 2;
const terCv = document.createElement('canvas'), fogCv = document.createElement('canvas'), miniTer = document.createElement('canvas');
fogCv.width = MW; fogCv.height = MH; const fogCtx = fogCv.getContext('2d');
miniTer.width = MW; miniTer.height = MH;
let waterTiles = [];
const shade = (hex, f) => { // aclara (f>0) u oscurece (f<0) un color #rrggbb
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
};
function buildTerrainCanvas() {
  terCv.width = ISO_W; terCv.height = ISO_H + 4;
  const c = terCv.getContext('2d'), rng = mulberry(11), n = noise(rng, 5), n2 = noise(rng, 2.2);
  const at = (x, y) => inb(x, y) ? G.ter[y * MW + x] : 0;
  c.fillStyle = '#0c0c0a'; c.fillRect(0, 0, terCv.width, terCv.height);
  c.setTransform(1, .5, -1, .5, ISO_OX, 0); // mundo -> isométrico
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = G.ter[y * MW + x], v = n(x, y), v2 = n2(x, y);
    c.fillStyle = t === 2 ? `hsl(${40 + v2 * 6},${42 + v * 8}%,${60 + v * 8}%)` : `hsl(${84 + v * 18},${38 + v2 * 14}%,${31 + v * 9 + v2 * 3}%)`;
    c.fillRect(x * T - .5, y * T - .5, T + 1, T + 1);
  }
  // manchas suaves que rompen la cuadrícula
  for (let i = 0; i < MW * MH * 1.2; i++) {
    const x = rng() * MW * T, y = rng() * MH * T, tt = at(Math.floor(x / T), Math.floor(y / T)), r = 10 + rng() * 30;
    if (tt === 1) continue;
    const gr = c.createRadialGradient(x, y, 0, x, y, r);
    const col = tt === 2 ? (rng() < .5 ? '214,190,130' : '190,160,105') : (rng() < .45 ? '120,150,60' : rng() < .5 ? '60,95,35' : '140,125,70');
    gr.addColorStop(0, `rgba(${col},.32)`); gr.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // caminos de tierra alrededor de las bases
  for (const h of G.ents.filter(e => e.type === 'hogar')) {
    const gr = c.createRadialGradient(h.x, h.y, 10, h.x, h.y, 5 * T);
    gr.addColorStop(0, 'rgba(150,120,75,.55)'); gr.addColorStop(.6, 'rgba(150,120,75,.25)'); gr.addColorStop(1, 'rgba(150,120,75,0)');
    c.fillStyle = gr; c.fillRect(h.x - 5 * T, h.y - 5 * T, 10 * T, 10 * T);
  }
  // orillas y agua con bordes curvos
  waterTiles = [];
  const each = fn => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (G.ter[y * MW + x] === 1) fn(x, y, n(x, y)); };
  each((x, y) => ell(c, (x + .5) * T, (y + .5) * T, T * 1.02, T * 1.02, '#d9c48c'));
  each((x, y) => ell(c, (x + .5) * T, (y + .5) * T, T * .86, T * .86, '#b8a26a'));
  each((x, y) => ell(c, (x + .5) * T, (y + .5) * T, T * .8, T * .8, '#6fb0c4'));
  each((x, y, v) => ell(c, (x + .5) * T, (y + .5) * T, T * .72, T * .72, `hsl(198,52%,${40 + v * 6}%)`));
  each((x, y, v) => {
    const deep = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].every(([dx, dy]) => !inb(x + dx, y + dy) || at(x + dx, y + dy) === 1);
    if (deep) ell(c, (x + .5) * T, (y + .5) * T, T * .78, T * .78, `hsl(205,58%,${30 + v * 6}%)`);
    waterTiles.push({ x, y, ph: rng() * 6.28 });
  });
  c.setTransform(1, 0, 0, 1, 0, 0);
  // detalles verticales: matas de hierba, flores, piedritas y reflejos
  for (let i = 0; i < MW * MH * 5; i++) {
    const wx = rng() * MW * T, wy = rng() * MH * T, tt = at(Math.floor(wx / T), Math.floor(wy / T));
    const sx = isoX(wx, wy) + ISO_OX, sy = isoY(wx, wy);
    if (tt === 0) {
      const k = rng();
      if (k < .82) {
        c.strokeStyle = rng() < .5 ? 'rgba(40,80,25,.55)' : 'rgba(150,190,90,.45)'; c.lineWidth = 1;
        c.beginPath(); for (let j = -1; j <= 1; j++) { c.moveTo(sx + j * 1.5, sy); c.lineTo(sx + j * 3, sy - 3 - rng() * 3); } c.stroke();
      } else if (k < .9) { c.fillStyle = ['#f3df72', '#f2a1c6', '#ffffff', '#c9a0f0'][i % 4]; c.beginPath(); c.arc(sx, sy, 1.3, 0, 7); c.fill(); }
      else { ell(c, sx, sy, 2.2, 1.2, 'rgba(110,100,85,.7)'); }
    } else if (tt === 2) { ell(c, sx, sy, 1.6, .9, rng() < .5 ? 'rgba(130,100,60,.45)' : 'rgba(245,230,190,.5)'); }
    else { c.fillStyle = 'rgba(220,240,255,.22)'; c.fillRect(sx - 4, sy, 8, 1); }
  }
  // textura granulada general
  const nz = document.createElement('canvas'); nz.width = nz.height = 128; const nc = nz.getContext('2d'), id = nc.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) { const v = rng() * 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 14; }
  nc.putImageData(id, 0, 0); c.fillStyle = c.createPattern(nz, 'repeat'); c.fillRect(0, 0, terCv.width, terCv.height);
  // minimapa (vista superior; se proyecta en rombo al dibujar)
  const m = miniTer.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = G.ter[y * MW + x]; m.fillStyle = t === 1 ? '#3d7fa0' : t === 2 ? '#cbb57c' : '#4f7a34'; m.fillRect(x, y, 1, 1); }
}

// --- primitivas isométricas (origen = centro de la huella, a nivel del suelo)
const P = (x, y, z = 0) => [x - y, (x + y) / 2 - z];
function poly(g, pts, fill, stroke, lw = 1) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function line3(g, a, b, col, lw = 1) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
// caja: caras visibles sur (izquierda), este (derecha) y techo
function box(g, b, z0, z1, col, top) {
  poly(g, [P(b.x0, b.y1, z0), P(b.x1, b.y1, z0), P(b.x1, b.y1, z1), P(b.x0, b.y1, z1)], shade(col, .05));
  poly(g, [P(b.x1, b.y0, z0), P(b.x1, b.y1, z0), P(b.x1, b.y1, z1), P(b.x1, b.y0, z1)], shade(col, -.28));
  if (top !== false) poly(g, [P(b.x0, b.y0, z1), P(b.x1, b.y0, z1), P(b.x1, b.y1, z1), P(b.x0, b.y1, z1)], top || shade(col, .22));
  line3(g, P(b.x1, b.y1, z0), P(b.x1, b.y1, z1), 'rgba(255,255,255,.18)');
}
// cuadrilátero sobre una cara: 'S' recorre x, 'E' recorre y
function fq(g, b, face, u0, u1, z0, z1, fill, stroke) {
  const pts = face === 'S' ? [P(b.x0 + u0, b.y1, z0), P(b.x0 + u1, b.y1, z0), P(b.x0 + u1, b.y1, z1), P(b.x0 + u0, b.y1, z1)]
    : [P(b.x1, b.y0 + u0, z0), P(b.x1, b.y0 + u1, z0), P(b.x1, b.y0 + u1, z1), P(b.x1, b.y0 + u0, z1)];
  poly(g, pts, fill, stroke);
}
function courses(g, b, z0, z1, step, col, bricks) {
  g.strokeStyle = col; g.lineWidth = .8; g.beginPath();
  let row = 0;
  for (let z = z0 + step; z < z1; z += step, row++) {
    for (const [a, c] of [[P(b.x0, b.y1, z), P(b.x1, b.y1, z)], [P(b.x1, b.y0, z), P(b.x1, b.y1, z)]]) { g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
    if (bricks) {
      const off = row % 2 ? bricks / 2 : 0;
      for (let u = off; u < b.x1 - b.x0; u += bricks) { const a = P(b.x0 + u, b.y1, z), c = P(b.x0 + u, b.y1, Math.min(z1, z + step)); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
      for (let u = off; u < b.y1 - b.y0; u += bricks) { const a = P(b.x1, b.y0 + u, z), c = P(b.x1, b.y0 + u, Math.min(z1, z + step)); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
    }
  }
  g.stroke();
}
function planks(g, b, z0, z1, step, col) {
  g.strokeStyle = col; g.lineWidth = .8; g.beginPath();
  for (let u = step; u < b.x1 - b.x0; u += step) { const a = P(b.x0 + u, b.y1, z0), c = P(b.x0 + u, b.y1, z1); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
  for (let u = step; u < b.y1 - b.y0; u += step) { const a = P(b.x1, b.y0 + u, z0), c = P(b.x1, b.y0 + u, z1); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
  g.stroke();
}
// tejado a dos aguas con cumbrera a lo largo de x
function gable(g, b, z, h, ov, col, wall, lines) {
  const ym = (b.y0 + b.y1) / 2, x0 = b.x0 - ov, x1 = b.x1 + ov, y0 = b.y0 - ov, y1 = b.y1 + ov;
  poly(g, [P(x0, y0, z), P(x1, y0, z), P(x1, ym, z + h), P(x0, ym, z + h)], shade(col, -.35));
  poly(g, [P(b.x1, b.y0, z), P(b.x1, b.y1, z), P(b.x1, ym, z + h)], shade(wall, -.28));
  poly(g, [P(x0, y1, z), P(x1, y1, z), P(x1, ym, z + h), P(x0, ym, z + h)], col);
  poly(g, [P(x1, y0, z), P(x1, y1, z), P(x1, ym, z + h)], null, shade(col, -.45), 1.5);
  if (lines) { g.strokeStyle = shade(col, -.22); g.lineWidth = .9; g.beginPath(); for (let i = 1; i < lines; i++) { const x = x0 + (x1 - x0) * i / lines, a = P(x, y1, z), c = P(x, ym, z + h); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); } g.stroke(); }
  line3(g, P(x0, ym, z + h), P(x1, ym, z + h), shade(col, .3), 2);
  line3(g, P(x0, y1, z), P(x1, y1, z), shade(col, -.4), 1.5);
}
// tejado a cuatro aguas / pirámide
function hip(g, b, z, h, ov, col, ridge = 0) {
  const x0 = b.x0 - ov, x1 = b.x1 + ov, y0 = b.y0 - ov, y1 = b.y1 + ov, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const A = P(cx - ridge, cy, z + h), B = P(cx + ridge, cy, z + h);
  poly(g, [P(x0, y0, z), P(x1, y0, z), B, A], shade(col, -.35));
  poly(g, [P(x0, y0, z), P(x0, y1, z), A], shade(col, -.2));
  poly(g, [P(x1, y0, z), P(x1, y1, z), B], shade(col, -.3));
  poly(g, [P(x0, y1, z), P(x1, y1, z), B, A], col);
  line3(g, P(x1, y1, z), B, shade(col, .25), 1.5);
  line3(g, P(x0, y1, z), P(x1, y1, z), shade(col, -.4), 1.5);
}
// cilindro + cono (choza redonda)
function roundHut(g, r, wallH, roofH, wall, roof, o, door = true) {
  const rx = r * Math.SQRT2, ry = r * Math.SQRT2 / 2;
  const gw = g.createLinearGradient(-rx, 0, rx, 0); gw.addColorStop(0, shade(wall, .1)); gw.addColorStop(.55, wall); gw.addColorStop(1, shade(wall, -.38));
  g.fillStyle = gw; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI); g.lineTo(-rx, -wallH); g.ellipse(0, -wallH, rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
  g.strokeStyle = shade(wall, -.3); g.lineWidth = .8;
  for (let i = 1; i < 10; i++) { const a = Math.PI * i / 10, x = Math.cos(a) * rx, y = Math.sin(a) * ry; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - wallH); g.stroke(); }
  if (door) { const dx = -rx * .25, dy = ry * .97; g.fillStyle = '#2b1a0c'; g.beginPath(); g.moveTo(dx - 5, dy); g.lineTo(dx - 5, dy - wallH * .75); g.quadraticCurveTo(dx, dy - wallH - 2, dx + 5, dy - wallH * .75); g.lineTo(dx + 5, dy); g.fill(); g.fillStyle = COL[o]; g.fillRect(dx - 5, dy - wallH * .75, 10, 3); }
  const R = rx * 1.18, Ry = ry * 1.18, top = -wallH - roofH;
  const gr = g.createLinearGradient(-R, 0, R, 0); gr.addColorStop(0, shade(roof, .18)); gr.addColorStop(.5, roof); gr.addColorStop(1, shade(roof, -.42));
  g.fillStyle = gr; g.beginPath(); g.moveTo(-R, -wallH + 2); g.lineTo(0, top); g.lineTo(R, -wallH + 2); g.ellipse(0, -wallH + 2, R, Ry, 0, 0, Math.PI); g.closePath(); g.fill();
  g.strokeStyle = shade(roof, -.3); g.lineWidth = .8;
  for (let i = 1; i < 14; i++) { const a = Math.PI * i / 14; g.beginPath(); g.moveTo(0, top); g.lineTo(Math.cos(a) * R, -wallH + 2 + Math.sin(a) * Ry); g.stroke(); }
  g.strokeStyle = shade(roof, -.45); g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, -wallH + 2, R, Ry, 0, 0, Math.PI); g.stroke();
  g.fillStyle = shade(roof, -.4); g.beginPath(); g.arc(0, top + 1, 2.5, 0, 7); g.fill();
}
function banner(g, x, y, h, o, big) {
  g.strokeStyle = '#3b2814'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke();
  const w = big ? 16 : 11;
  const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, COL[o]); gr.addColorStop(1, DARK[o]);
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(x + w * .6, y - h - 2, x + w, y - h + 2); g.lineTo(x + w - 3, y - h + (big ? 9 : 6)); g.lineTo(x + w, y - h + (big ? 14 : 10)); g.quadraticCurveTo(x + w * .5, y - h + (big ? 12 : 8), x, y - h + (big ? 13 : 9)); g.fill();
  g.fillStyle = '#e9c46a'; g.beginPath(); g.arc(x, y - h - 1, 1.8, 0, 7); g.fill();
}
function groundShadow(g, h, extra) { poly(g, [P(-h, -h), P(h + extra, -h), P(h + extra, h + extra * .3), P(-h, h + extra * .3)], 'rgba(0,0,0,.22)'); }
function plinth(g, h, col, z = 4) { box(g, { x0: -h, y0: -h, x1: h, y1: h }, 0, z, col); }
function column(g, x, y, z0, z1, col) {
  const a = P(x, y, z0), c = P(x, y, z1);
  const gr = g.createLinearGradient(a[0] - 3, 0, a[0] + 3, 0); gr.addColorStop(0, shade(col, .2)); gr.addColorStop(1, shade(col, -.35));
  g.fillStyle = gr; g.fillRect(a[0] - 2.6, c[1], 5.2, a[1] - c[1]);
  g.fillStyle = shade(col, .1); g.fillRect(a[0] - 3.8, c[1] - 2, 7.6, 2.5); g.fillRect(a[0] - 3.8, a[1] - 2, 7.6, 2.5);
}
function stakes(g, h, n, hgt, col) { // empalizada en el borde sur y este
  for (let i = 0; i <= n; i++) {
    for (const [x, y] of [[-h + 2 * h * i / n, h], [h, -h + 2 * h * i / n]]) {
      const a = P(x, y, 0), c = P(x, y, hgt);
      g.fillStyle = (i % 2 ? shade(col, -.15) : col); g.fillRect(a[0] - 2, c[1], 4, a[1] - c[1]);
      g.beginPath(); g.moveTo(a[0] - 2, c[1]); g.lineTo(a[0], c[1] - 4); g.lineTo(a[0] + 2, c[1]); g.fill();
    }
  }
}
const MAT = {
  wattle: '#c7a273', thatch: '#cfa94f', wood: '#8a5f36', mud: '#cf9a62', mudTop: '#b98552', stone: '#cfc6b2', tile: '#b4553c', plaster: '#e6d7b8', dark: '#3a2412',
};
function drawBuildingSprite(g, type, o, era) {
  const S = D[type].size, h = S * T / 2, m = 5;
  const B = (k = m) => ({ x0: -h + k, y0: -h + k, x1: h - k, y1: h - k });
  if (type === 'granja') return; // la granja se dibuja en el suelo
  groundShadow(g, h - 3, S * 10);
  if (type === 'hogar') {
    if (era === 1) {
      plinth(g, h - 6, '#7d6040', 2);
      banner(g, ...P(-30, -30, 2), 50, o, true);
      g.save(); g.translate(...P(16, -14, 2)); roundHut(g, 15, 12, 18, MAT.wattle, MAT.thatch, o, false); g.restore();
      g.save(); g.translate(...P(-14, 16, 2)); roundHut(g, 13, 10, 16, MAT.wattle, MAT.thatch, o, false); g.restore();
      g.save(); g.translate(...P(-2, 2, 2)); roundHut(g, 27, 20, 34, MAT.wattle, MAT.thatch, o); g.restore();
      ell(g, ...P(30, 30, 2), 7, 3.5, '#5a4a3a'); ell(g, ...P(30, 30, 3), 4, 2, '#f08a2a');
      for (let i = 0; i < 3; i++) { const p = P(30 + i * 5, 14 - i * 3, 2); ell(g, p[0], p[1] - 3, 3.5, 4, '#a0763f'); ell(g, p[0], p[1] - 7, 3.5, 1.5, '#c8323f'); }
    } else if (era === 2) {
      plinth(g, h - 2, '#a68559', 4);
      const b = B(10); box(g, b, 4, 30, MAT.mud, MAT.mudTop); courses(g, b, 4, 30, 5, 'rgba(90,55,25,.35)', 9);
      const b2 = { x0: b.x0 + 4, y0: b.y0 + 4, x1: b.x1 - 22, y1: b.y1 - 18 }; box(g, b2, 30, 46, MAT.mud, MAT.mudTop); courses(g, b2, 30, 46, 5, 'rgba(90,55,25,.35)', 9);
      for (let i = 0; i < 6; i++) { const a = P(b.x0 + 6 + i * 12, b.y1, 27); g.fillStyle = MAT.wood; g.fillRect(a[0] - 2, a[1] - 1.5, 4, 3); }
      fq(g, b, 'S', 30, 44, 4, 22, MAT.dark); fq(g, b, 'S', 28, 46, 22, 25, COL[o]);
      fq(g, b, 'E', 18, 26, 14, 21, MAT.dark); fq(g, b, 'E', 46, 54, 14, 21, MAT.dark);
      fq(g, b2, 'S', 14, 22, 36, 42, MAT.dark);
      banner(g, ...P(b2.x0 + 6, b2.y0 + 6, 46), 26, o, true);
    } else {
      plinth(g, h - 1, '#b9b09c', 6); courses(g, { x0: -h + 1, y0: -h + 1, x1: h - 1, y1: h - 1 }, 0, 6, 3, 'rgba(0,0,0,.15)');
      const b = B(12); box(g, b, 6, 36, MAT.stone, false); courses(g, b, 6, 36, 6, 'rgba(90,80,60,.35)', 14);
      fq(g, b, 'S', 26, 46, 6, 28, MAT.dark); fq(g, b, 'E', 14, 22, 16, 26, MAT.dark); fq(g, b, 'E', 46, 54, 16, 26, MAT.dark);
      for (let i = 0; i < 5; i++) column(g, b.x0 + 4 + i * 16, b.y1 + 8, 6, 36, MAT.plaster);
      box(g, { x0: b.x0 - 2, y0: b.y0, x1: b.x1 + 2, y1: b.y1 + 11 }, 36, 40, MAT.plaster, false);
      fq(g, { x0: b.x0 - 2, y0: b.y0, x1: b.x1 + 2, y1: b.y1 + 11 }, 'S', 0, b.x1 - b.x0 + 4, 36, 40, COL[o]);
      gable(g, { x0: b.x0 - 2, y0: b.y0, x1: b.x1 + 2, y1: b.y1 + 11 }, 40, 26, 3, MAT.tile, MAT.plaster, 18);
      { const ym = (b.y0 + b.y1 + 11) / 2; banner(g, ...P(b.x0 + 2, ym, 66), 20, o, true); banner(g, ...P(b.x1 + 1, ym, 66), 16, o, false); }
    }
  } else if (type === 'choza') {
    if (era === 1) { g.save(); g.translate(...P(0, 2)); roundHut(g, 20, 13, 24, MAT.wattle, MAT.thatch, o); g.restore(); ell(g, ...P(20, 20), 4, 2.5, '#7a6a52'); }
    else if (era === 2) {
      const b = B(8); box(g, b, 0, 22, MAT.mud, MAT.mudTop); courses(g, b, 0, 22, 5, 'rgba(90,55,25,.33)', 9);
      fq(g, b, 'S', 18, 28, 0, 14, MAT.dark); fq(g, b, 'E', 12, 20, 8, 14, MAT.dark);
      box(g, { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y0 + 8 }, 22, 26, MAT.mud, MAT.mudTop);
      for (let i = 0; i < 4; i++) { const a = P(b.x0 + 5 + i * 11, b.y1, 20); g.fillStyle = MAT.wood; g.fillRect(a[0] - 2, a[1] - 1.5, 4, 3); }
      fq(g, b, 'S', 2, 14, 15, 19, COL[o]);
    } else {
      const b = B(8); box(g, b, 0, 22, MAT.stone, false); courses(g, b, 0, 22, 5.5, 'rgba(90,80,60,.35)', 12);
      fq(g, b, 'S', 18, 28, 0, 15, MAT.dark); fq(g, b, 'E', 12, 20, 9, 15, MAT.dark);
      gable(g, b, 22, 18, 3, MAT.tile, MAT.stone, 12); fq(g, b, 'S', 2, 14, 16, 19, COL[o]);
    }
  } else if (type === 'almacen') {
    const b = B(6), roof = era === 3 ? MAT.tile : era === 2 ? '#9c7a4c' : MAT.thatch;
    for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) { const a = P(x, y, 0), c = P(x, y, 24); g.fillStyle = MAT.wood; g.fillRect(a[0] - 2, c[1], 4, a[1] - c[1]); }
    // troncos apilados
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) {
      const p = P(b.x0 + 6 + j * 4 + i * 2, b.y0 + 8 + j * 5, 3 + i * 5); ell(g, p[0], p[1], 3, 3, '#8a5a2b'); ell(g, p[0] + .5, p[1], 1.6, 1.6, '#d9b07a');
    }
    for (const [x, y, z, r] of [[16, 10, 3, 5], [22, 4, 3, 5], [19, 8, 8, 4]]) { const p = P(x, y, z); ell(g, p[0], p[1], r, r * .75, '#8f9299'); ell(g, p[0] - 1, p[1] - 1, r * .5, r * .35, '#b3b6bd'); }
    for (const [x, y] of [[4, 20], [12, 22]]) { const p = P(x, y, 4); ell(g, p[0], p[1] + 3, 5, 2.5, '#6b4a28'); g.fillStyle = '#a0763f'; g.fillRect(p[0] - 5, p[1] - 4, 10, 7); ell(g, p[0], p[1] - 4, 5, 2.5, '#c8323f'); }
    if (era === 1) hip(g, b, 24, 14, 4, roof, 10); else gable(g, b, 24, 14, 4, roof, '#9c7a4c', 12);
    banner(g, ...P(b.x1, b.y0, 24), 16, o, false);
  } else if (type === 'cuartel') {
    if (era === 1) {
      plinth(g, h - 2, '#8f7048', 2);
      const b = { x0: -h + 10, y0: -h + 8, x1: h - 10, y1: 4 };
      box(g, b, 2, 20, MAT.wattle, false); planks(g, b, 2, 20, 5, 'rgba(80,50,20,.4)');
      fq(g, b, 'S', 28, 40, 2, 16, MAT.dark);
      gable(g, b, 20, 22, 4, MAT.thatch, MAT.wattle, 16);
      // armero con lanzas
      for (let i = 0; i < 5; i++) { const a = P(10 + i * 5, 26, 2), c = P(10 + i * 5, 26, 26); line3(g, a, c, '#7a5630', 1.5); poly(g, [[c[0] - 2, c[1]], [c[0], c[1] - 5], [c[0] + 2, c[1]]], '#d0d4d8'); }
      stakes(g, h - 2, 12, 14, '#7d5a34');
      banner(g, ...P(h - 4, -h + 4, 2), 40, o, true);
    } else {
      const wall = era === 3 ? MAT.stone : MAT.mud, roof = era === 3 ? MAT.tile : '#9c7a4c';
      plinth(g, h - 2, era === 3 ? '#b9b09c' : '#a68559', 3);
      const b = { x0: -h + 8, y0: -h + 8, x1: h - 8, y1: 6 };
      box(g, b, 3, 26, wall, era === 2 ? MAT.mudTop : false); courses(g, b, 3, 26, 5.5, 'rgba(90,60,40,.33)', era === 3 ? 13 : 9);
      fq(g, b, 'S', 26, 42, 3, 20, MAT.dark); fq(g, b, 'S', 24, 44, 20, 23, COL[o]);
      fq(g, b, 'E', 8, 16, 12, 18, MAT.dark); fq(g, b, 'E', 26, 34, 12, 18, MAT.dark);
      if (era === 3) gable(g, b, 26, 20, 3, roof, wall, 18);
      else { box(g, { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y0 + 6 }, 26, 30, wall, MAT.mudTop); }
      // patio de entrenamiento con muñeco
      const d = P(18, 26, 3); line3(g, d, [d[0], d[1] - 18], '#6b4a28', 2.5); line3g(g, d[0] - 7, d[1] - 13, d[0] + 7, d[1] - 13, '#6b4a28', 2.5); ell(g, d[0], d[1] - 20, 3.5, 3.5, '#c9a45a');
      for (let i = 0; i < 4; i++) { const a = P(-16 + i * 5, 28, 3), c = P(-16 + i * 5, 28, 26); line3(g, a, c, '#7a5630', 1.5); poly(g, [[c[0] - 2, c[1]], [c[0], c[1] - 5], [c[0] + 2, c[1]]], '#d0d4d8'); }
      banner(g, ...P(b.x1, b.y0, era === 3 ? 26 : 30), 30, o, true);
    }
  } else if (type === 'atalaya') {
    if (era <= 2) {
      const b = B(9);
      for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) { const a = P(x, y, 0), c = P(x, y, 44); g.fillStyle = MAT.wood; g.fillRect(a[0] - 2.5, c[1], 5, a[1] - c[1]); }
      line3(g, P(b.x0, b.y1, 4), P(b.x1, b.y1, 40), '#5a3c1e', 2); line3(g, P(b.x1, b.y1, 4), P(b.x0, b.y1, 40), '#5a3c1e', 2);
      line3(g, P(b.x1, b.y0, 4), P(b.x1, b.y1, 40), '#5a3c1e', 2); line3(g, P(b.x1, b.y1, 4), P(b.x1, b.y0, 40), '#5a3c1e', 2);
      const p = { x0: b.x0 - 4, y0: b.y0 - 4, x1: b.x1 + 4, y1: b.y1 + 4 };
      box(g, p, 40, 48, '#a07648'); planks(g, p, 40, 48, 4, 'rgba(60,35,15,.4)');
      fq(g, p, 'S', 0, p.x1 - p.x0, 44, 46, COL[o]);
      hip(g, p, 54, 14, 3, MAT.thatch);
      for (const [x, y] of [[p.x0, p.y1], [p.x1, p.y1], [p.x1, p.y0]]) { const a = P(x, y, 48), c = P(x, y, 54); g.fillStyle = MAT.wood; g.fillRect(a[0] - 1.5, c[1], 3, a[1] - c[1]); }
    } else {
      const b = B(8); box(g, b, 0, 58, MAT.stone, false); courses(g, b, 0, 58, 6, 'rgba(90,80,60,.35)', 11);
      fq(g, b, 'S', 15, 23, 0, 12, MAT.dark); fq(g, b, 'S', 16, 22, 34, 42, MAT.dark); fq(g, b, 'E', 16, 22, 34, 42, MAT.dark);
      const t = { x0: b.x0 - 3, y0: b.y0 - 3, x1: b.x1 + 3, y1: b.y1 + 3 }; box(g, t, 58, 63, MAT.plaster);
      for (let i = 0; i < 5; i++) { box(g, { x0: t.x0 + i * 9, y0: t.y1 - 4, x1: t.x0 + i * 9 + 5, y1: t.y1 }, 63, 69, MAT.stone); box(g, { x0: t.x1 - 4, y0: t.y0 + i * 9, x1: t.x1, y1: t.y0 + i * 9 + 5 }, 63, 69, MAT.stone); }
      fq(g, t, 'S', 0, t.x1 - t.x0, 58, 61, COL[o]);
      banner(g, ...P(0, 0, 63), 22, o, true);
    }
  }
}
function line3g(g, x0, y0, x1, y1, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

const spriteCache = new Map();
function sprite(key, w, h, ox, oy, fn) {
  let s = spriteCache.get(key);
  if (!s) {
    const c = document.createElement('canvas'), k = 2; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d'); g.scale(k, k); g.translate(ox, oy); fn(g);
    s = { c, w, h, ox, oy }; spriteCache.set(key, s);
  }
  return s;
}
const SPR_H = { hogar: 140, choza: 70, almacen: 64, cuartel: 84, atalaya: 112, granja: 10 };
function buildingSprite(type, o, era) {
  const S = D[type].size, w = S * T * 2 + 24, top = SPR_H[type];
  return sprite(`b-${type}-${o}-${era}`, w, S * T + top + 10, w / 2, top, g => drawBuildingSprite(g, type, o, era));
}
function farmSprite(o, stage) {
  const S = 2, h = S * T / 2;
  return sprite(`farm-${o}-${stage}`, S * T * 2 + 8, S * T + 20, S * T + 4, h + 10, g => {
    poly(g, [P(-h, -h), P(h, -h), P(h, h), P(-h, h)], '#6b4a2a', '#4e3418', 2);
    for (let i = 0; i < 8; i++) {
      const y = -h + 3 + i * (2 * h - 6) / 7;
      line3(g, P(-h + 3, y), P(h - 3, y), i % 2 ? '#8d6a3e' : '#59391c', 2.5);
      if (stage > 0) for (let j = 0; j < 9; j++) {
        const p = P(-h + 5 + j * (2 * h - 10) / 8, y), hh = 2 + stage * 2.2;
        g.strokeStyle = stage === 3 ? '#d8b94a' : stage === 2 ? '#a9c450' : '#7fb446'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 1, p[1] - hh); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 1.5, p[1] - hh * .8); g.stroke();
        if (stage === 3) { g.fillStyle = '#e9cf63'; g.fillRect(p[0] - 1.5, p[1] - hh - 2, 3, 3); }
      }
    }
    const a = P(h - 4, -h + 4), c = P(h - 4, -h + 4, 16); line3(g, a, c, '#3b2814', 1.5); poly(g, [c, [c[0] + 8, c[1] + 2], [c[0], c[1] + 5]], COL[o]);
  });
}
function drawTree(g, v) {
  ell(g, 6, 2, 16, 6, 'rgba(0,0,0,.25)');
  if (v === 3) { // palmera
    g.strokeStyle = '#7a5a34'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, -22, 2, -44); g.stroke();
    g.strokeStyle = '#5e4426'; g.lineWidth = 1; for (let i = 0; i < 8; i++) { const y = -4 - i * 5; g.beginPath(); g.moveTo(-1 + i * .3, y); g.lineTo(3 + i * .3, y - 1); g.stroke(); }
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * .55, len = 20;
      g.strokeStyle = i % 2 ? '#3f8a35' : '#2f6b2a'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(2, -44);
      g.quadraticCurveTo(2 + Math.cos(a) * len * .6, -44 + Math.sin(a) * len * .4 - 6, 2 + Math.cos(a) * len, -44 + Math.sin(a) * len * .3 + 8); g.stroke();
    }
    ell(g, 1, -42, 3, 2.5, '#6b4a28');
    return;
  }
  g.fillStyle = '#5b3a1e'; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-2, -18); g.lineTo(2, -18); g.lineTo(3, 0); g.fill();
  g.fillStyle = '#3e2712'; g.fillRect(.5, -18, 2, 18);
  const pal = [['#24561f', '#2f6b2a', '#3f8a35', '#5fa94b'], ['#1e4a2e', '#28603c', '#357a4c', '#4f9a64'], ['#335f1c', '#3f7524', '#53902f', '#77b148']][v];
  if (v === 1) {
    for (let i = 0; i < 4; i++) { const y = -14 - i * 9, w = 15 - i * 3; poly(g, [[-w, y + 4], [0, y - 13], [w, y + 4]], pal[i % 4]); poly(g, [[0, y - 13], [w, y + 4], [w * .4, y + 4]], 'rgba(0,0,0,.18)'); }
  } else {
    const blobs = [[-8, -22, 10], [8, -24, 10], [0, -34, 12], [-5, -42, 8], [7, -38, 8]];
    blobs.forEach(([x, y, r]) => ell(g, x, y, r, r * .9, pal[0]));
    blobs.forEach(([x, y, r]) => ell(g, x - 2, y - 2, r * .8, r * .7, pal[1]));
    blobs.forEach(([x, y, r]) => ell(g, x - 3.5, y - 4, r * .45, r * .4, pal[2]));
    ell(g, -6, -40, 3, 2.5, pal[3]); ell(g, 2, -36, 2.5, 2, pal[3]);
  }
}
function drawBush(g, v, frac) {
  ell(g, 3, 2, 14, 5, 'rgba(0,0,0,.25)');
  ell(g, 0, -6, 13, 9, '#285f2d'); ell(g, -3, -9, 10, 7, '#367a3a'); ell(g, -5, -11, 5, 3.5, '#4d9a50');
  const n = Math.ceil(frac * 10);
  for (let i = 0; i < n; i++) { const a = i * 2.4 + v, r = 3 + (i % 3) * 3; ell(g, Math.cos(a) * r, -7 + Math.sin(a) * r * .6, 2, 2, i % 2 ? '#d1344b' : '#a3233a'); ell(g, Math.cos(a) * r - .6, -7.6 + Math.sin(a) * r * .6, .7, .7, '#ffb3bd'); }
}
function drawRock(g, v) {
  ell(g, 3, 2, 15, 5, 'rgba(0,0,0,.25)');
  const rocks = v % 2 ? [[-6, -2, 9, 11], [6, 0, 8, 9], [0, 3, 6, 6]] : [[-4, -1, 11, 13], [8, 2, 6, 7], [-9, 3, 5, 5]];
  for (const [x, y, r, hh] of rocks) {
    poly(g, [[x - r, y], [x - r * .7, y - hh * .8], [x - r * .1, y - hh], [x + r * .7, y - hh * .7], [x + r, y]], '#7f8188');
    poly(g, [[x - r * .7, y - hh * .8], [x - r * .1, y - hh], [x + r * .1, y - hh * .35], [x - r * .6, y - hh * .3]], '#a7a9b0');
    poly(g, [[x + r * .1, y - hh * .35], [x + r * .7, y - hh * .7], [x + r, y], [x, y]], '#5f6168');
  }
}
function resSprite(e, frac) {
  let v = e.v;
  if (e.type === 'arbol') { const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inb(e.tx + dx, e.ty + dy) && G.ter[(e.ty + dy) * MW + e.tx + dx] !== 0) || G.ter[e.ty * MW + e.tx] === 2; v = near ? 3 : e.v % 3; }
  const key = e.type === 'arbusto' ? `r-arbusto-${e.v}-${Math.ceil(frac * 10)}` : `r-${e.type}-${v}`;
  return sprite(key, 46, 72, 23, 60, g => e.type === 'arbol' ? drawTree(g, v) : e.type === 'arbusto' ? drawBush(g, e.v, frac) : drawRock(g, e.v));
}
function drawUnit(u) {
  const o = u.owner, f = u.face, bob = u.moving ? Math.abs(Math.sin(u.anim)) * -1.5 : 0;
  const era = G.era[o];
  ctx.save(); ctx.translate(isoX(u.x, u.y), isoY(u.x, u.y)); ctx.scale(1.5, 1.5);
  ell(ctx, 1, 1, u.type === 'jinete' ? 12 : 7, 3, 'rgba(0,0,0,.32)');
  if (u.hitT > 0) ctx.globalAlpha = 0.6;
  ctx.translate(0, bob - 5);
  const sw = (u.working || u.atkT > 0) ? Math.sin(G.t * 14) * 0.7 : 0;
  if (u.atkT > 0) u.atkT -= 1 / 60;
  if (u.type !== 'jinete') {
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 2.2; const lg = u.moving ? Math.sin(u.anim) * 3 : 0;
    ctx.beginPath(); ctx.moveTo(-2, 1); ctx.lineTo(-2 + lg, 6); ctx.moveTo(2, 1); ctx.lineTo(2 - lg, 6); ctx.stroke();
    const gb = ctx.createLinearGradient(-5, 0, 5, 0); gb.addColorStop(0, LIGHT[o]); gb.addColorStop(.35, COL[o]); gb.addColorStop(1, DARK[o]);
    ctx.fillStyle = gb; ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(5, 2); ctx.lineTo(4, -7); ctx.lineTo(-4, -7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-5, -1, 10, 1.6);
    ell(ctx, 0, -10, 3.6, 3.6, '#d9a777'); ell(ctx, -1, -10.8, 1.4, 1.4, '#e8bf93');
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(f > 0 ? 1 : -2, -10.5, 1, 1);
  }
  if (u.type === 'recolector') {
    ell(ctx, 0, -12.5, 5, 1.9, '#c9a45a'); ell(ctx, 0, -13.5, 2.5, 1.6, '#b48d45');
    ctx.save(); ctx.translate(4 * f, -4); ctx.rotate(f * (0.6 + sw));
    ctx.strokeStyle = '#6b4a28'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9); ctx.stroke();
    ctx.fillStyle = era >= 2 ? '#c7cbd0' : '#8d8f94'; ctx.fillRect(f > 0 ? 0 : -3, -10, 3, 3); ctx.restore();
    if (u.carry > 0) { const c = { food: '#c83545', wood: '#8a5a2b', stone: '#9a9da4' }[u.carryRes]; ell(ctx, -4 * f, -4, 4, 3.3, '#9b7a45'); ell(ctx, -4 * f, -6, 3.2, 2, c); }
  } else if (u.type === 'lancero') {
    ell(ctx, 0, -12.2, 3.9, 2.4, era >= 3 ? '#c9a24a' : era === 2 ? '#a07a48' : DARK[o]);
    if (era >= 3) { ctx.fillStyle = COL[o]; ctx.fillRect(-.7, -17, 1.4, 4); }
    ctx.save(); ctx.translate(5 * f, -3); ctx.rotate(f * (0.25 + sw * 0.6));
    ctx.strokeStyle = '#7a5630'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = era >= 2 ? '#d8a64a' : '#d0d4d8'; ctx.beginPath(); ctx.moveTo(-2, -15); ctx.lineTo(0, -21); ctx.lineTo(2, -15); ctx.fill(); ctx.restore();
    const gs = ctx.createRadialGradient(-4 * f - 1, -4, 1, -4 * f, -3, 5); gs.addColorStop(0, LIGHT[o]); gs.addColorStop(1, DARK[o]);
    ctx.fillStyle = gs; ctx.beginPath(); ctx.ellipse(-4 * f, -3, 3.6, 4.8, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a2412'; ctx.lineWidth = .8; ctx.stroke();
    ell(ctx, -4 * f, -3, 1, 1, '#e9c46a');
  } else if (u.type === 'jinete') {
    const lg2 = u.moving ? Math.sin(u.anim * 1.3) * 3 : 0;
    ctx.scale(f, 1);
    ctx.strokeStyle = '#3d2614'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(-6 + lg2, 7); ctx.moveTo(-3, 1); ctx.lineTo(-3 - lg2, 7); ctx.moveTo(5, 1); ctx.lineTo(5 + lg2, 7); ctx.moveTo(8, 1); ctx.lineTo(8 - lg2, 7); ctx.stroke();
    const gh = ctx.createLinearGradient(0, -6, 0, 4); gh.addColorStop(0, '#94603a'); gh.addColorStop(1, '#5e3a1c');
    ctx.fillStyle = gh; ctx.beginPath(); ctx.ellipse(1, -1, 10, 5, 0, 0, 7); ctx.fill();
    ell(ctx, 10, -6, 3.2, 5.5, '#7a4b26'); ell(ctx, 13, -9, 3.6, 2.3, '#6a3f1f'); ell(ctx, 14.5, -9.5, .7, .7, '#111');
    ctx.fillStyle = '#2a1a0e'; ctx.fillRect(7, -12, 3, 7); ctx.fillRect(-11, -3, 3, 8);
    ctx.fillStyle = COL[o]; ctx.fillRect(-4, -5, 9, 4); ctx.fillStyle = '#e9c46a'; ctx.fillRect(-4, -1.5, 9, 1);
    const gb = ctx.createLinearGradient(-3, 0, 3, 0); gb.addColorStop(0, LIGHT[o]); gb.addColorStop(1, DARK[o]);
    ctx.fillStyle = gb; ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(3, -4); ctx.lineTo(2, -12); ctx.lineTo(-2, -12); ctx.fill();
    ell(ctx, 0, -15, 3.4, 3.4, '#d9a777'); ell(ctx, 0, -17.5, 3.8, 2, '#c9a24a');
    ctx.save(); ctx.translate(3, -9); ctx.rotate(0.9 + sw * 0.6);
    ctx.strokeStyle = '#7a5630'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -15); ctx.stroke();
    ctx.fillStyle = '#d8a64a'; ctx.beginPath(); ctx.moveTo(-2, -14); ctx.lineTo(0, -19); ctx.lineTo(2, -14); ctx.fill(); ctx.restore();
  } else {
    ctx.fillStyle = '#7b5a3a'; ctx.beginPath(); ctx.ellipse(0, -12.5, 4.2, 1.8, 0, 0, 7); ctx.fill();
    ell(ctx, 3 * -f, -2, 2.5, 3, '#9b7a45');
    ctx.save(); ctx.translate(4 * f, -8); ctx.rotate(G.t * (u.atkT > 0 ? 20 : 0));
    ctx.strokeStyle = '#c9b48a'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 3); ctx.stroke(); ell(ctx, 5, 0, 1.3, 1.3, '#777'); ctx.restore();
  }
  ctx.restore();
  if (u.hitT > 0) u.hitT -= 1 / 60;
}
function hpBar(x, y, w, frac, own) {
  ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  ctx.fillStyle = own === 0 ? (frac > .5 ? '#55d055' : frac > .25 ? '#e8c840' : '#e04a3a') : '#e04a3a';
  ctx.fillRect(x - w / 2, y, w * frac, 3);
}
const depth = e => e.kind === 'building' ? (e.tx + e.size) * T + (e.ty + e.size) * T - T * .9 : e.x + e.y;
const setIso = () => ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, -cam.x * cam.z * DPR, -cam.y * cam.z * DPR);
const setGround = () => ctx.setTransform(DPR * cam.z, DPR * cam.z * .5, -DPR * cam.z, DPR * cam.z * .5, -cam.x * cam.z * DPR, -cam.y * cam.z * DPR);

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#0c0c0a'; ctx.fillRect(0, 0, W, H);
  if (!G) return;
  const z = cam.z, vx0 = cam.x, vy0 = cam.y, vx1 = cam.x + W / z, vy1 = cam.y + H / z;
  setIso(); ctx.imageSmoothingEnabled = true;
  // terreno pre-dibujado
  const sx = Math.max(0, vx0 + ISO_OX), sy = Math.max(0, vy0), sw = Math.min(terCv.width, vx1 + ISO_OX) - sx, sh = Math.min(terCv.height, vy1) - sy;
  if (sw > 0 && sh > 0) ctx.drawImage(terCv, sx, sy, sw, sh, sx - ISO_OX, sy, sw, sh);
  // brillo animado del agua
  ctx.strokeStyle = 'rgba(235,248,255,.5)'; ctx.lineWidth = 1;
  for (const w of waterTiles) {
    const cx = isoX((w.x + .5) * T, (w.y + .5) * T), cy = isoY((w.x + .5) * T, (w.y + .5) * T);
    if (cx < vx0 - 40 || cx > vx1 + 40 || cy < vy0 - 20 || cy > vy1 + 20 || !G.exp[w.y * MW + w.x]) continue;
    const a = Math.sin(G.t * 1.6 + w.ph); if (a < .2) continue;
    ctx.globalAlpha = a * .8; ctx.beginPath(); ctx.moveTo(cx - 7 + a * 4, cy + Math.cos(w.ph) * 5); ctx.lineTo(cx + 3 + a * 4, cy + Math.cos(w.ph) * 5); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // capa del suelo (en coordenadas del mundo proyectadas)
  setGround();
  for (const f of G.fx) if (f.k === 'ruin') {
    const w = f.s * T; ctx.globalAlpha = Math.min(1, (f.life - f.t) / 2) * .85;
    ell(ctx, f.x, f.y, w * .5, w * .5, '#3d2f22');
    ctx.fillStyle = '#5a4630'; for (let i = 0; i < 8; i++) ctx.fillRect(f.x - w * .35 + (i * 37 % (w * .7)), f.y - w * .3 + (i * 23 % (w * .6)), 7, 4);
    ctx.globalAlpha = 1;
  }
  for (const e of G.sel) {
    ctx.strokeStyle = e.owner === 0 ? '#fff6a0' : e.owner === 1 ? '#ff7a6a' : '#e0e0e0'; ctx.lineWidth = 1.6 / z;
    if (e.kind === 'unit') { ctx.beginPath(); ctx.arc(e.x, e.y, e.type === 'jinete' ? 12 : 9, 0, 7); ctx.stroke(); }
    else { ctx.strokeRect(e.tx * T + 1, e.ty * T + 1, e.size * T - 2, e.size * T - 2); }
  }
  if (G.mark && G.t - G.mark.t < 0.6) {
    const k = (G.t - G.mark.t) / 0.6; ctx.strokeStyle = G.mark.c; ctx.lineWidth = 2.5 / z; ctx.globalAlpha = 1 - k;
    ctx.beginPath(); ctx.arc(G.mark.x, G.mark.y, 12 * (1 - k * .5), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // obras en construcción: cimientos
  for (const e of G.ents) if (e.kind === 'building' && !e.built && !e.dead && (e.owner === 0 || isExplored(e))) {
    const w = e.size * T; ctx.fillStyle = 'rgba(110,80,48,.75)'; ctx.fillRect(e.tx * T + 2, e.ty * T + 2, w - 4, w - 4);
    ctx.strokeStyle = '#d8c08a'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2; ctx.strokeRect(e.tx * T + 2, e.ty * T + 2, w - 4, w - 4); ctx.setLineDash([]);
  }
  if (G.place && G.place.tx !== undefined) {
    const ok = canPlace(G.place.type, G.place.tx, G.place.ty, 0), w = D[G.place.type].size * T;
    ctx.fillStyle = ok ? 'rgba(80,220,80,.3)' : 'rgba(230,60,60,.4)'; ctx.fillRect(G.place.tx * T, G.place.ty * T, w, w);
    ctx.strokeStyle = ok ? '#7f7' : '#f66'; ctx.lineWidth = 2 / z; ctx.strokeRect(G.place.tx * T, G.place.ty * T, w, w);
  }
  // entidades ordenadas por profundidad
  setIso();
  const list = [];
  for (const e of G.ents) {
    if (e.dead) continue;
    const ix = isoX(e.x, e.y), iy = isoY(e.x, e.y), m = e.kind === 'building' ? e.size * T * 1.2 : 50;
    if (ix < vx0 - m || ix > vx1 + m || iy < vy0 - m || iy > vy1 + m * 2.5) continue;
    if (e.kind === 'unit') { if (e.owner === 1 && !canSee(0, e)) continue; }
    else if (!isExplored(e)) continue;
    list.push(e);
  }
  list.sort((a, b) => depth(a) - depth(b));
  for (const e of list) if (e.kind === 'building' && D[e.type].farm) {
    const fr = e.built ? e.amount / (D.granja.amount + 100) : 0, st = !e.built ? 0 : fr > .6 ? 3 : fr > .3 ? 2 : 1;
    const s = farmSprite(e.owner, st); ctx.drawImage(s.c, isoX(e.x, e.y) - s.ox, isoY(e.x, e.y) - s.oy, s.w, s.h);
  }
  for (const e of list) {
    const ix = isoX(e.x, e.y), iy = isoY(e.x, e.y);
    if (e.kind === 'res') {
      const s = resSprite(e, e.amount / D[e.type].amount);
      ctx.drawImage(s.c, ix - s.ox, iy - s.oy, s.w, s.h);
    } else if (e.kind === 'building') {
      if (D[e.type].farm) continue;
      const s = buildingSprite(e.type, e.owner, Math.max(G.era[e.owner], e.type === 'atalaya' ? 2 : 1));
      const bx = ix - s.ox, by = iy - s.oy;
      if (!e.built) {
        const p = e.progress;
        // andamios
        const hh = e.size * T / 2 - 4;
        for (const [x, y] of [[-hh, hh], [hh, hh], [hh, -hh], [0, hh], [hh, 0]]) { const a = P(x, y, 0), c = P(x, y, 10 + p * 30); ctx.fillStyle = '#7a5630'; ctx.fillRect(ix + a[0] - 1.5, iy + c[1], 3, a[1] - c[1]); }
        if (p > 0) { ctx.save(); const hgt = s.h * p; ctx.beginPath(); ctx.rect(bx, by + s.h - hgt, s.w, hgt); ctx.clip(); ctx.globalAlpha = .9; ctx.drawImage(s.c, bx, by, s.w, s.h); ctx.restore(); }
      } else ctx.drawImage(s.c, bx, by, s.w, s.h);
      if (e.type === 'hogar' && e.built && G.era[e.owner] === 1) { // humo
        for (let i = 0; i < 3; i++) { const k = (G.t * .4 + i / 3) % 1; ctx.globalAlpha = .35 * (1 - k); ell(ctx, ix + 4 + k * 10, iy - 70 - k * 30, 4 + k * 6, 3 + k * 5, '#d8d4cc'); }
        ctx.globalAlpha = 1;
      }
    } else drawUnit(e);
  }
  // fantasma del edificio a colocar
  if (G.place && G.place.tx !== undefined) {
    const d = D[G.place.type], cx = (G.place.tx + d.size / 2) * T, cy = (G.place.ty + d.size / 2) * T;
    const s = d.farm ? farmSprite(0, 3) : buildingSprite(G.place.type, 0, Math.max(G.era[0], G.place.type === 'atalaya' ? 2 : 1));
    ctx.globalAlpha = .6; ctx.drawImage(s.c, isoX(cx, cy) - s.ox, isoY(cx, cy) - s.oy, s.w, s.h); ctx.globalAlpha = 1;
  }
  // proyectiles en arco
  for (const p of G.projs) {
    const d = alive(p.target) ? hyp(p.target.x - p.x, p.target.y - p.y) : 0, d0 = p.d0 || (p.d0 = Math.max(d, 1));
    const k = clamp(1 - d / d0, 0, 1), zz = 10 + Math.sin(Math.PI * k) * Math.min(40, d0 * .3) + (p.z0 || 0) * (1 - k);
    const ix = isoX(p.x, p.y), iy = isoY(p.x, p.y);
    ell(ctx, ix, iy, 2, 1, 'rgba(0,0,0,.3)');
    if (p.stone) ell(ctx, ix, iy - zz, 2.2, 2.2, '#6d6a64');
    else { const tx = isoX(p.target.x, p.target.y) - ix, ty = isoY(p.target.x, p.target.y) - iy, a = Math.atan2(ty, tx); line3g(ctx, ix - Math.cos(a) * 6, iy - zz - Math.sin(a) * 6, ix + Math.cos(a) * 4, iy - zz + Math.sin(a) * 4, '#3a2a1a', 1.4); }
  }
  // efectos
  for (const f of G.fx) {
    const k = f.t / f.life, ix = isoX(f.x, f.y), iy = isoY(f.x, f.y);
    if (f.k === 'death') { ctx.globalAlpha = 1 - k; ell(ctx, ix, iy, 9, 4, '#5a1a12'); ctx.fillStyle = COL[f.o] || '#888'; ctx.fillRect(ix - 6, iy - 3 + k * 2, 12, 4); ctx.globalAlpha = 1; }
    else if (f.k === 'dust') { ctx.globalAlpha = 1 - k; ell(ctx, ix, iy - 6 - k * 10, 6 + k * 14, 4 + k * 8, 'rgba(200,180,140,.6)'); ctx.globalAlpha = 1; }
  }
  // niebla de guerra
  setGround();
  ctx.drawImage(fogCv, -T / 2, -T / 2, MW * T + T, MH * T + T);
  ctx.drawImage(fogCv, 0, 0, MW * T, MH * T);
  // barras de vida y textos encima de la niebla
  setIso();
  for (const e of list) {
    if (e.kind === 'res') continue;
    const sel = G.sel.includes(e);
    if (!sel && e.hp >= e.maxHp && (e.kind !== 'building' || e.built)) continue;
    const ix = isoX(e.x, e.y), iy = isoY(e.x, e.y);
    if (e.kind === 'unit') hpBar(ix, iy - (e.type === 'jinete' ? 44 : 38), 18, e.hp / e.maxHp, e.owner);
    else hpBar(ix, iy - (D[e.type].farm ? 20 : SPR_H[e.type] * .75), e.size * T * .8, e.hp / e.maxHp, e.owner);
  }
  for (const f of G.fx) if (f.k === 'txt') {
    const k = f.t / f.life, ix = isoX(f.x, f.y), iy = isoY(f.x, f.y) - 30;
    ctx.globalAlpha = 1 - k; ctx.font = 'bold 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText(f.s, ix, iy - k * 16); ctx.fillText(f.s, ix, iy - k * 16); ctx.globalAlpha = 1;
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (inp.box) { const b = inp.box; ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(255,246,160,.12)'; const x = Math.min(b.x0, b.x1), y = Math.min(b.y0, b.y1), w = Math.abs(b.x1 - b.x0), h = Math.abs(b.y1 - b.y0); ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); }
}
function isExplored(e) {
  if (e.owner === 0) return true;
  for (let y = 0; y < e.size; y++) for (let x = 0; x < e.size; x++) if (G.exp[(e.ty + y) * MW + e.tx + x]) return true;
  return false;
}
const worldToScreen = (x, y) => ({ x: (isoX(x, y) - cam.x) * cam.z, y: (isoY(x, y) - cam.y) * cam.z });
const onScreen = e => { const s = worldToScreen(e.x, e.y); return s.x > -30 && s.y > -30 && s.x < W + 30 && s.y < H + 60; };

// ---------------------------------------------------------------- minimapa (rombo)
const mini = $('mini'), mctx = mini.getContext('2d');
function renderMini() {
  const s = mini.width / ISO_W;
  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.fillStyle = '#14110c'; mctx.fillRect(0, 0, mini.width, mini.height);
  const k = MW * T; // mundo -> minimapa
  mctx.setTransform(s * k / MW, s * .5 * k / MW, -s * k / MW, s * .5 * k / MW, ISO_OX * s, 0);
  mctx.imageSmoothingEnabled = false;
  mctx.drawImage(miniTer, 0, 0);
  for (const e of G.ents) {
    if (e.dead) continue;
    if (e.kind === 'res') { if (!G.exp[e.ty * MW + e.tx]) continue; mctx.fillStyle = e.type === 'arbol' ? '#1d4a1a' : e.type === 'arbusto' ? '#c83545' : '#c8c8d0'; mctx.fillRect(e.tx, e.ty, 1, 1); continue; }
    if (e.owner === 1 && (e.kind === 'unit' ? !canSee(0, e) : !isExplored(e))) continue;
    mctx.fillStyle = e.owner === 0 ? '#5aa0ff' : '#ff5a44';
    if (e.kind === 'building') mctx.fillRect(e.tx, e.ty, e.size, e.size);
    else mctx.fillRect(e.x / T - .9, e.y / T - .9, 1.8, 1.8);
  }
  mctx.imageSmoothingEnabled = true;
  mctx.drawImage(fogCv, 0, 0); mctx.drawImage(fogCv, 0, 0);
  mctx.setTransform(s, 0, 0, s, ISO_OX * s, 0);
  mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5 / s; mctx.strokeRect(cam.x, cam.y, W / cam.z, H / cam.z);
  if (G.ping && G.t - G.ping.t < 4) { mctx.strokeStyle = '#ff3b2a'; mctx.lineWidth = 2 / s; mctx.beginPath(); mctx.arc(isoX(G.ping.x, G.ping.y), isoY(G.ping.x, G.ping.y), (6 + ((G.t - G.ping.t) * 14) % 14) / s, 0, 7); mctx.stroke(); }
}

// ---------------------------------------------------------------- interfaz
let toastT = null;
function toast(s) { const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', 2200); }
function show(id) { ['menu', 'help', 'pause', 'end'].forEach(s => $(s).classList.toggle('hide', s !== id)); const game = id === null || id === 'pause'; ['top', 'side', 'panel', 'mini'].forEach(s => $(s).classList.toggle('hide', !game || !G)); }
const fmtTime = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
let lastSig = '';
function updateUI() {
  const r = G.res[0];
  $('rf').textContent = Math.floor(r.food); $('rw').textContent = Math.floor(r.wood); $('rs').textContent = Math.floor(r.stone);
  $('rp').textContent = popUsed(0) + '/' + popCap(0); $('rt').textContent = fmtTime(G.t); $('re').textContent = 'Era ' + ROMAN[G.era[0]];
  const sel = G.sel.filter(alive);
  const sig = sel.map(e => e.id + (e.built ? 'b' : '')).join(',') + '|' + (G.place ? G.place.type + (G.place.tx !== undefined) : '') + '|' + (G.rallyMode ? 'r' : '') + '|' + G.era[0] + G.tech[0].size + Object.keys(RS).filter(k => researching(0, k)).join();
  if (sig !== lastSig) { lastSig = sig; buildActions(sel); }
  // información
  const info = $('info');
  if (G.place) { const d = D[G.place.type]; info.innerHTML = `<div class="nm">${d.ic} ${d.name}</div>${fmtCost(d.cost)}<br>${G.place.tx === undefined ? 'Toca dónde construir' : 'Toca la obra o ✔ para confirmar'}`; return; }
  if (G.rallyMode) { info.innerHTML = '<div class="nm">Punto de reunión</div>Toca el mapa'; return; }
  if (!sel.length) { info.innerHTML = '<span class="small">Toca una unidad o edificio</span>'; return; }
  if (sel.length === 1) {
    const e = sel[0], d = D[e.type];
    let h = `<div class="nm">${d.ic || ''} ${d.name}${e.owner === 1 ? ' (enemigo)' : ''}</div>`;
    if (e.kind === 'res') h += `Quedan ${e.amount} de ${RES_NM[d.res]} ${RES_IC[d.res]}`;
    else {
      h += `<div class="hp"><i style="width:${100 * e.hp / e.maxHp}%"></i></div>${Math.ceil(e.hp)}/${e.maxHp} ❤️`;
      if (e.kind === 'unit') {
        h += ` · ⚔️${d.atk} 🛡${d.armor}`;
        if (e.carry > 0) h += `<br>Lleva ${e.carry} ${RES_IC[e.carryRes]}`;
        else if (e.owner === 0) h += '<br>' + ({ gather: 'Recolectando', build: 'Construyendo', move: 'Caminando', amove: 'Avanzando', attack: 'Atacando', return: 'Entregando' }[e.order && e.order.t] || 'Sin tarea');
      } else if (!e.built) h += `<br>En obra: ${Math.floor(e.progress * 100)}%`;
      else if (e.queue.length) { const q = e.queue[0]; h += `<br>${q.blocked ? '⛔ Sin población' : isRS(q.type) ? 'Investigando' : 'Entrenando'} ${QD(q.type).name}: ${Math.floor(100 * q.t / qTime(q.type))}%`; }
      if (D[e.type].farm && e.built) h += `<br>Quedan ${e.amount} de comida 🍎`;
    }
    info.innerHTML = h;
  } else {
    const c = {}; sel.forEach(e => c[e.type] = (c[e.type] || 0) + 1);
    info.innerHTML = `<div class="nm">${sel.length} unidades</div>` + Object.keys(c).map(k => `${D[k].ic} ${c[k]} ${D[k].name}`).join('<br>');
  }
  // cola
  const qd = $('qd');
  if (qd && sel.length === 1 && sel[0].queue) qd.innerHTML = sel[0].queue.map((q, i) => `<span class="q" data-qi="${i}">${QD(q.type).ic}${i === 0 ? Math.floor(100 * q.t / qTime(q.type)) + '%' : ''}</span>`).join('');
}
function btn(html, fn, cls = 'act', title = '') {
  const b = document.createElement('button'); b.className = cls; b.innerHTML = html; if (title) b.title = title;
  b.addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); fn(); });
  return b;
}
function buildActions(sel) {
  const a = $('acts'); a.innerHTML = '';
  if (G.place) {
    if (G.place.tx !== undefined) a.appendChild(btn('<span class="ic">✔</span>Construir', confirmPlace));
    a.appendChild(btn('<span class="ic">✕</span>Cancelar', () => { G.place = null; }));
    return;
  }
  if (G.rallyMode) { a.appendChild(btn('<span class="ic">✕</span>Cancelar', () => { G.rallyMode = false; })); return; }
  const mine = sel.filter(e => e.owner === 0);
  if (mine.length && mine.every(e => e.kind === 'unit')) {
    if (mine.some(e => e.type === 'recolector'))
      for (const t of BUILDABLE.filter(t => unlocked(0, t))) a.appendChild(btn(`<span class="ic">${D[t].ic}</span>${D[t].name}<br>${fmtCost(D[t].cost)}`, () => {
        if (!afford(0, D[t].cost)) { toast('Faltan recursos: ' + fmtCost(D[t].cost)); SFX.no(); return; }
        G.place = { type: t }; SFX.sel();
      }, 'act', D[t].desc));
    a.appendChild(btn('<span class="ic">✋</span>Detener', () => { mine.forEach(u => setOrder(u, null)); }));
  }
  if (mine.length === 1 && mine[0].kind === 'building') {
    const b = mine[0], d = D[b.type];
    if (b.built && d.trains) {
      for (const t of d.trains.filter(t => unlocked(0, t))) a.appendChild(btn(`<span class="ic">${D[t].ic}</span>${D[t].name}<br>${fmtCost(D[t].cost)}`, () => { if (train(b, t)) SFX.sel(); }, 'act', D[t].desc));
      addResearch(a, b);
      a.appendChild(btn('<span class="ic">🚩</span>Reunión', () => { G.rallyMode = true; }));
      const qd = document.createElement('div'); qd.id = 'qd'; qd.style.alignSelf = 'center';
      qd.addEventListener('pointerdown', ev => {
        ev.stopPropagation(); const s = ev.target.closest('[data-qi]'); if (!s) return;
        const i = +s.dataset.qi, q = b.queue[i]; if (q) { b.queue.splice(i, 1); refund(0, QD(q.type).cost); lastSig = ''; }
      });
      a.appendChild(qd);
    }
    if (b.built && !d.trains) addResearch(a, b);
  }
  if (sel.length) a.appendChild(btn('<span class="ic">✕</span>Soltar', () => { G.sel = []; }));
}
function addResearch(a, b) {
  for (const k of Object.keys(RS).filter(k => RS[k].at === b.type && rsAvailable(0, k))) {
    const r = RS[k];
    a.appendChild(btn(`<span class="ic">${r.ic}</span>${r.name}<br>${fmtCost(r.cost)}`, () => { if (research(b, k)) SFX.sel(); }, 'act', r.desc));
  }
}
function confirmPlace() {
  const p = G.place; if (!p || p.tx === undefined) return;
  if (!canPlace(p.type, p.tx, p.ty, 0)) { toast('No se puede construir ahí'); SFX.no(); return; }
  if (!afford(0, D[p.type].cost)) { toast('Faltan recursos: ' + fmtCost(D[p.type].cost)); SFX.no(); return; }
  const b = placeBuilding(0, p.type, p.tx, p.ty);
  G.sel.filter(e => alive(e) && e.type === 'recolector').forEach(u => orderBuild(u, b));
  G.place = null; SFX.cmd();
}

// ---------------------------------------------------------------- entrada
const inp = { ptrs: new Map(), box: null, boxMode: false, lastTap: { t: 0, type: null } };
const toIso = (sx, sy) => ({ x: cam.x + sx / cam.z, y: cam.y + sy / cam.z });
const toWorld = (sx, sy) => { const i = toIso(sx, sy); return { x: i.x / 2 + i.y, y: i.y - i.x / 2 }; };
function clampCam() {
  const vw = W / cam.z, vh = H / cam.z;
  cam.x = clamp(cam.x, -ISO_OX - vw * .3, MW * T - vw * .7); cam.y = clamp(cam.y, -vh * .3, ISO_H - vh * .7);
}
function pick(wx, wy, ownOnly) {
  const sp = worldToScreen(wx, wy), tol = 24;
  let best = null, bd = tol;
  for (const e of G.ents) {
    if (e.dead || e.kind !== 'unit' || (ownOnly && e.owner !== 0)) continue;
    if (e.owner === 1 && !canSee(0, e)) continue;
    const p = worldToScreen(e.x, e.y), d = hyp(p.x - sp.x, p.y - 17 * cam.z - sp.y); if (d < bd) { bd = d; best = e; }
  }
  if (best) return best;
  // rayo vertical: un punto alto en pantalla corresponde a un punto del suelo más al fondo
  for (let h = 0; h <= 96; h += 6) {
    const tx = Math.floor((wx + h) / T), ty = Math.floor((wy + h) / T);
    if (!inb(tx, ty)) continue;
    const e = G.byId.get(G.occ[ty * MW + tx]);
    if (!e || (ownOnly && e.owner !== 0) || !G.exp[ty * MW + tx]) continue;
    if (e.kind === 'building' && !isExplored(e)) continue;
    const maxH = e.kind === 'res' ? (e.type === 'arbol' ? 50 : 16) : D[e.type].farm ? 6 : SPR_H[e.type] * .6;
    if (h <= maxH + 6) return e;
  }
  return null;
}
function selectOnly(e) { G.sel = e ? [e] : []; if (e) SFX.sel(); }
function command(wx, wy) {
  const units = G.sel.filter(e => alive(e) && e.owner === 0 && e.kind === 'unit');
  if (!units.length) return false;
  const hit = pick(wx, wy, false);
  if (hit && hit.owner === 1) { units.forEach(u => orderAttack(u, hit)); G.mark = { x: hit.x, y: hit.y, t: G.t, c: '#ff5040' }; SFX.cmd(); return true; }
  if (hit && hit.kind === 'res') {
    units.forEach(u => u.type === 'recolector' ? orderGather(u, hit) : orderMove(u, hit.x, hit.y + T));
    G.mark = { x: hit.x, y: hit.y, t: G.t, c: '#a0ff80' }; SFX.cmd(); return true;
  }
  if (hit && hit.kind === 'building' && hit.owner === 0) {
    const gs = units.filter(u => u.type === 'recolector');
    if (!hit.built && gs.length) { gs.forEach(u => orderBuild(u, hit)); SFX.cmd(); return true; }
    if (hit.built && D[hit.type].farm && gs.length) { gs.forEach(u => orderGather(u, hit)); SFX.cmd(); return true; }
    if (hit.built && gs.some(u => u.carry > 0) && D[hit.type].drop) { gs.forEach(u => { if (u.carry) setOrder(u, { t: 'return' }); }); SFX.cmd(); return true; }
  }
  // movimiento en formación
  const n = units.length, cols = Math.ceil(Math.sqrt(n));
  units.forEach((u, i) => {
    const ox = (i % cols - (cols - 1) / 2) * 16, oy = (Math.floor(i / cols) - (Math.ceil(n / cols) - 1) / 2) * 16;
    let x = wx + ox, y = wy + oy; if (!walkPx(x, y)) { x = wx; y = wy; }
    orderMove(u, x, y);
  });
  G.mark = { x: wx, y: wy, t: G.t, c: '#fff6a0' }; SFX.cmd();
  return true;
}
function tapAt(sx, sy, isMouse, button) {
  const w = toWorld(sx, sy);
  if (G.place) {
    const d = D[G.place.type], tx = Math.floor(w.x / T - d.size / 2 + .5), ty = Math.floor(w.y / T - d.size / 2 + .5);
    const p = G.place;
    if (p.tx !== undefined && w.x >= p.tx * T && w.x < (p.tx + d.size) * T && w.y >= p.ty * T && w.y < (p.ty + d.size) * T) { confirmPlace(); return; }
    p.tx = tx; p.ty = ty;
    if (isMouse) confirmPlace();
    return;
  }
  if (G.rallyMode) {
    const b = G.sel[0]; G.rallyMode = false;
    if (alive(b)) { const h = pick(w.x, w.y, false); b.rally = { x: w.x, y: w.y, ent: h && h.kind === 'res' ? h : null }; G.mark = { x: w.x, y: w.y, t: G.t, c: '#7fc0ff' }; SFX.cmd(); }
    return;
  }
  if (isMouse && button === 2) { command(w.x, w.y); return; }
  const hit = pick(w.x, w.y, false);
  // doble toque: todas las unidades del mismo tipo en pantalla
  const now = performance.now();
  if (hit && hit.owner === 0 && hit.kind === 'unit' && inp.lastTap.type === hit.type && now - inp.lastTap.t < 350) {
    G.sel = G.ents.filter(e => !e.dead && e.owner === 0 && e.type === hit.type && onScreen(e)); SFX.sel(); inp.lastTap.t = 0; return;
  }
  inp.lastTap = { t: now, type: hit && hit.type };
  if (hit && hit.owner === 0) {
    if (!isMouse && hit.kind === 'building' && G.sel.some(e => e.kind === 'unit' && e.type === 'recolector' && e.owner === 0) && (!hit.built || D[hit.type].farm || G.sel.some(e => e.carry > 0))) { command(w.x, w.y); return; }
    selectOnly(hit); return;
  }
  if (!isMouse && G.sel.some(e => e.owner === 0 && e.kind === 'unit')) { command(w.x, w.y); return; }
  selectOnly(hit);
}
function boxSelect(b) {
  const x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1);
  let us = G.ents.filter(e => { if (e.dead || e.kind !== 'unit' || e.owner !== 0) return false; const p = worldToScreen(e.x, e.y); return p.x >= x0 && p.x <= x1 && p.y - 14 * cam.z >= y0 && p.y - 14 * cam.z <= y1; });
  if (us.length) { G.sel = us; SFX.sel(); }
}
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!G || G.paused) return;
  cv.setPointerCapture(e.pointerId);
  inp.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, btn: e.button, type: e.pointerType, t: performance.now() });
  if (inp.ptrs.size === 2) { const [p, q] = [...inp.ptrs.values()]; inp.pinch = { d: hyp(p.x - q.x, p.y - q.y), z: cam.z }; inp.box = null; }
});
cv.addEventListener('pointermove', e => {
  if (!G) return;
  if (e.pointerType === 'mouse' && G.place) { const w = toWorld(e.clientX, e.clientY), d = D[G.place.type]; G.place.tx = Math.floor(w.x / T - d.size / 2 + .5); G.place.ty = Math.floor(w.y / T - d.size / 2 + .5); }
  const p = inp.ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (!p.moved && hyp(p.x - p.x0, p.y - p.y0) > 10) p.moved = true;
  if (inp.ptrs.size >= 2 && inp.pinch) {
    const [a, b] = [...inp.ptrs.values()], d = hyp(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const before = toIso(mx, my);
    cam.z = clamp(inp.pinch.z * d / inp.pinch.d, 0.45, 2.2);
    cam.x = before.x - mx / cam.z; cam.y = before.y - my / cam.z;
    cam.x -= dx / 2 / cam.z; cam.y -= dy / 2 / cam.z; clampCam();
    return;
  }
  if (!p.moved) return;
  const boxing = (p.type === 'mouse' && p.btn === 0 && !G.place) || inp.boxMode;
  if (boxing) inp.box = { x0: p.x0, y0: p.y0, x1: p.x, y1: p.y };
  else if (p.type !== 'mouse' || p.btn === 1 || p.btn === 2 || G.place) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); }
});
function endPtr(e) {
  const p = inp.ptrs.get(e.pointerId); if (!p) return;
  inp.ptrs.delete(e.pointerId);
  if (inp.pinch) { if (inp.ptrs.size === 0) inp.pinch = null; return; }
  if (inp.box) { boxSelect(inp.box); inp.box = null; if (inp.boxMode) { inp.boxMode = false; $('bBox').classList.remove('on'); } return; }
  if (!p.moved && e.type === 'pointerup') tapAt(p.x, p.y, p.type === 'mouse', p.btn);
}
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => {
  if (!G) return; e.preventDefault();
  const before = toIso(e.clientX, e.clientY);
  cam.z = clamp(cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 0.45, 2.2);
  cam.x = before.x - e.clientX / cam.z; cam.y = before.y - e.clientY / cam.z; clampCam();
}, { passive: false });
const keys = new Set();
addEventListener('keydown', e => { keys.add(e.key.toLowerCase()); if (e.key === 'Escape' && G) { G.place = null; G.rallyMode = false; G.sel = []; } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function miniNav(e) { const r = mini.getBoundingClientRect(), s = mini.width / ISO_W, mx = (e.clientX - r.left) / r.width * mini.width, my = (e.clientY - r.top) / r.height * mini.height; cam.x = mx / s - ISO_OX - W / 2 / cam.z; cam.y = my / s - H / 2 / cam.z; clampCam(); }
mini.addEventListener('pointerdown', e => { e.stopPropagation(); mini.setPointerCapture(e.pointerId); miniNav(e); mini.dragging = true; });
mini.addEventListener('pointermove', e => { if (mini.dragging) miniNav(e); });
mini.addEventListener('pointerup', () => mini.dragging = false);

function centerOn(e) { cam.x = isoX(e.x, e.y) - W / 2 / cam.z; cam.y = isoY(e.x, e.y) - H / 2 / cam.z; clampCam(); }
let idleIdx = 0;
$('bIdle').addEventListener('click', () => {
  const idle = G.ents.filter(e => !e.dead && e.owner === 0 && e.type === 'recolector' && !e.order);
  if (!idle.length) { toast('Todos los recolectores trabajan'); return; }
  const u = idle[idleIdx++ % idle.length]; selectOnly(u); centerOn(u);
});
$('bArmy').addEventListener('click', () => {
  const a = G.ents.filter(e => !e.dead && e.owner === 0 && e.kind === 'unit' && D[e.type].military);
  if (!a.length) { toast('Aún no tienes ejército: construye un Cuartel'); return; }
  G.sel = a; SFX.sel();
});
$('bBox').addEventListener('click', () => { inp.boxMode = !inp.boxMode; $('bBox').classList.toggle('on', inp.boxMode); if (inp.boxMode) toast('Arrastra para seleccionar un área'); });
$('bHome').addEventListener('click', () => { const h = G.ents.find(e => !e.dead && e.owner === 0 && e.type === 'hogar') || G.ents.find(e => !e.dead && e.owner === 0); if (h) { centerOn(h); selectOnly(h); } });
$('bPause').addEventListener('click', () => { G.paused = true; show('pause'); });
$('bResume').addEventListener('click', () => { G.paused = false; show(null); });
$('bQuit').addEventListener('click', () => { G = null; show('menu'); });
$('bAgain').addEventListener('click', () => { G = null; show('menu'); });
$('bSpeed').addEventListener('click', () => { G.speed = G.speed === 1 ? 1.5 : G.speed === 1.5 ? 2 : 1; $('bSpeed').textContent = 'x' + G.speed; });
$('bHelp').addEventListener('click', () => show('help'));
$('bBack').addEventListener('click', () => show('menu'));
document.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => {
  beep(1, 0.01, 'sine', 0.0001); // desbloquear audio
  newGame(b.dataset.diff); lastSig = ''; $('bSpeed').textContent = 'x1'; show(null);
}));
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.over && !G.paused) { G.paused = true; show('pause'); } });

// ---------------------------------------------------------------- bucle
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const small = Math.min(W, H) < 500, ms = small ? 170 : 220;
  mini.style.width = ms + 'px'; mini.style.height = ms / 2 + 'px'; $('panel').style.right = (ms + 14) + 'px';
}
addEventListener('resize', resize); resize();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G) {
    if (!G.paused) {
      let rem = dt * G.speed;
      while (rem > 1e-4) { const s = Math.min(rem, 1 / 30); update(s); rem -= s; }
      const ks = 600 * dt / cam.z;
      if (keys.has('arrowleft') || keys.has('a')) cam.x -= ks; if (keys.has('arrowright') || keys.has('d')) cam.x += ks;
      if (keys.has('arrowup') || keys.has('w')) cam.y -= ks; if (keys.has('arrowdown') || keys.has('s')) cam.y += ks;
      clampCam();
    }
    render();
    G.uiT += dt; if (G.uiT > 0.15) { G.uiT = 0; updateUI(); }
    G.miniT += dt; if (G.miniT > 0.2) { G.miniT = 0; renderMini(); }
  } else render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__albor = { get G() { return G; }, newGame, update, aiTick, cam, command, tapAt, worldToScreen: (x, y) => worldToScreen(x, y), mkBuilding, mkUnit, centerOn: e => centerOn(e), reveal: () => { G.noFog = true; G.exp.fill(1); G.vis.fill(1); fogCtx.clearRect(0, 0, MW, MH); } };
})();
