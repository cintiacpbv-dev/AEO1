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
    desc: 'Guerrero cuerpo a cuerpo resistente. Fuerte contra jinetes.' },
  hondero: { kind: 'unit', name: 'Hondero', ic: '🎯', hp: 32, speed: 54, atk: 4, range: 115, cd: 1.6, sight: 6, cost: { food: 30, wood: 35 }, time: 14, armor: 0, military: true, ranged: true,
    desc: 'Lanza piedras a distancia. Bueno contra lanceros.', era: 2 },
  jinete: { kind: 'unit', name: 'Jinete', ic: '🐎', hp: 90, speed: 84, atk: 8, range: 8, cd: 1.3, sight: 6, cost: { food: 80, stone: 50 }, time: 18, armor: 1, military: true, era: 3,
    desc: 'Guerrero a caballo, rápido y fuerte. Arrasa honderos y catapultas.' },
  catapulta: { kind: 'unit', name: 'Catapulta', ic: '☄️', hp: 75, speed: 34, atk: 9, atkB: 36, range: 210, cd: 4.5, sight: 7, cost: { wood: 180, stone: 90 }, time: 26, armor: 2, military: true, ranged: true, siege: true, era: 4,
    desc: 'Arma de asedio: destruye edificios desde lejos.' },
  hogar: { kind: 'building', name: 'Gran Hogar', ic: '🏠', size: 3, hp: 700, cost: { wood: 200, stone: 100 }, time: 60, popAdd: 5, drop: ['food', 'wood', 'stone'], trains: ['recolector'], sight: 7, armor: 3,
    desc: 'Centro de la aldea. Entrena recolectores y recibe recursos.' },
  choza: { kind: 'building', name: 'Choza', ic: '🛖', size: 2, hp: 180, cost: { wood: 30 }, time: 14, popAdd: 5, sight: 3, armor: 2, desc: '+5 de población.' },
  almacen: { kind: 'building', name: 'Almacén', ic: '📦', size: 2, hp: 300, cost: { wood: 100 }, time: 20, drop: ['food', 'wood', 'stone'], sight: 4, armor: 2,
    desc: 'Punto de entrega de recursos cerca del bosque o la cantera.' },
  cuartel: { kind: 'building', name: 'Cuartel', ic: '⚔️', size: 3, hp: 420, cost: { wood: 125 }, time: 30, trains: ['lancero', 'hondero', 'jinete', 'catapulta'], sight: 4, armor: 2,
    desc: 'Entrena guerreros y, en la Era del Imperio, catapultas.' },
  mercado: { kind: 'building', name: 'Mercado', ic: '⚖️', size: 3, hp: 380, cost: { wood: 150 }, time: 30, sight: 4, armor: 2, era: 2, market: true,
    desc: 'Intercambia recursos y estudia la Rueda.' },
  templo: { kind: 'building', name: 'Templo', ic: '⛩️', size: 3, hp: 450, cost: { wood: 100, stone: 150 }, time: 40, sight: 5, armor: 3, era: 3, heal: 1.5,
    desc: 'Cura poco a poco a tus unidades cercanas.' },
  maravilla: { kind: 'building', name: 'Maravilla', ic: '🏛️', size: 4, hp: 3000, cost: { food: 1000, wood: 1000, stone: 1000 }, time: 900, sight: 8, armor: 4, era: 4, wonder: true,
    desc: 'Monumento final: si resiste ' + 3 + ' minutos terminada, ganas la partida.' },
  atalaya: { kind: 'building', name: 'Atalaya', ic: '🗼', size: 2, hp: 360, cost: { wood: 40, stone: 80 }, time: 30, atk: 6, range: 165, cd: 1.8, sight: 7, armor: 3, era: 2,
    desc: 'Torre que dispara a los enemigos cercanos.' },
  granja: { kind: 'building', name: 'Granja', ic: '🌾', size: 2, hp: 120, cost: { wood: 60 }, time: 12, sight: 2, armor: 0, farm: true, res: 'food', amount: 250,
    desc: 'Campo de cultivo: da comida cuando se acaban los arbustos.' },
  arbol: { kind: 'res', name: 'Árbol', res: 'wood', amount: 75 },
  arbusto: { kind: 'res', name: 'Arbusto de bayas', res: 'food', amount: 150 },
  piedra: { kind: 'res', name: 'Roca', res: 'stone', amount: 300 },
  carne: { kind: 'res', name: 'Presa cazada', res: 'food', amount: 100 },
  oveja: { kind: 'animal', name: 'Oveja salvaje', ic: '🐑', hp: 8, speed: 40, food: 100, sight: 4, armor: 0, flee: true },
  jabali: { kind: 'animal', name: 'Jabalí', ic: '🐗', hp: 40, speed: 52, atk: 3, range: 6, cd: 1.6, food: 200, sight: 4, armor: 0, fights: true },
  lobo: { kind: 'animal', name: 'Lobo', ic: '🐺', hp: 28, speed: 64, atk: 4, range: 6, cd: 1.4, food: 0, sight: 5, armor: 0, aggro: true },
};
const BUILDABLE = ['choza', 'granja', 'almacen', 'cuartel', 'mercado', 'atalaya', 'templo', 'hogar', 'maravilla'];
const ERA_NAME = ['', 'Era de las Aldeas', 'Era de los Clanes', 'Era de los Reinos', 'Era del Imperio'], ROMAN = ['', 'I', 'II', 'III', 'IV'];
const ERA_REQ = { 2: ['choza', 'granja', 'almacen', 'cuartel'], 3: ['granja', 'almacen', 'cuartel', 'atalaya', 'mercado'], 4: ['templo', 'mercado', 'atalaya'] }, ERA_NEED = { 2: 2, 3: 3, 4: 2 };
const WONDER_TIME = 180;
const RS = {
  era2: { name: 'Era de los Clanes', ic: '🏛', cost: { food: 400 }, time: 40, at: 'hogar', toEra: 2, desc: 'Desbloquea Honderos, Atalayas, el Mercado y mejoras.' },
  era3: { name: 'Era de los Reinos', ic: '👑', cost: { food: 700, stone: 250 }, time: 55, at: 'hogar', toEra: 3, desc: 'Desbloquea Jinetes, el Templo y nuevas mejoras.' },
  era4: { name: 'Era del Imperio', ic: '🏛', cost: { food: 1000, wood: 300, stone: 500 }, time: 70, at: 'hogar', toEra: 4, desc: 'Desbloquea la Maravilla, las Catapultas y las armas de hierro.' },
  herramientas: { name: 'Herramientas', ic: '⛏', cost: { food: 100, wood: 75 }, time: 25, at: 'almacen', minEra: 2, desc: '+25% velocidad de recolección.' },
  arado: { name: 'Arado', ic: '🌱', cost: { food: 120, wood: 90 }, time: 25, at: 'almacen', minEra: 2, desc: 'Las granjas nuevas dan +100 de comida.' },
  lanzas: { name: 'Puntas de bronce', ic: '🔱', cost: { food: 120, wood: 60 }, time: 30, at: 'cuartel', minEra: 2, desc: '+2 de ataque a Lanceros y Jinetes.' },
  escudos: { name: 'Escudos reforzados', ic: '🛡', cost: { food: 150, stone: 100 }, time: 30, at: 'cuartel', minEra: 3, desc: '+1 de armadura a tus guerreros.' },
  rueda: { name: 'Rueda', ic: '☸', cost: { food: 150, wood: 100 }, time: 30, at: 'mercado', minEra: 2, desc: 'Recolectores y jinetes un 20% más rápidos.' },
  albanil: { name: 'Albañilería', ic: '🧱', cost: { wood: 150, stone: 150 }, time: 40, at: 'almacen', minEra: 3, desc: 'Edificios con +20% de vida y +1 de armadura.' },
  medicina: { name: 'Medicina', ic: '⚕', cost: { food: 150, stone: 100 }, time: 35, at: 'templo', minEra: 3, desc: 'El Templo cura el doble y más lejos.' },
  hierro: { name: 'Armas de hierro', ic: '⚒', cost: { food: 250, stone: 150 }, time: 45, at: 'cuartel', minEra: 4, desc: '+2 de ataque a todos tus guerreros.' },
  corazas: { name: 'Corazas', ic: '🦺', cost: { food: 200, wood: 100, stone: 100 }, time: 40, at: 'cuartel', minEra: 4, desc: '+1 de armadura a tus guerreros.' },
};
const isRS = k => !!RS[k], QD = k => RS[k] || D[k];
const qTime = k => (RS[k] || D[k]).time;
const DIFF = {
  // grace: segundos hasta el primer ataque; interval: pausa mínima entre oleadas; grow/maxWave: cómo crecen
  facil: { mult: 0.75, grace: 720, gath: 10, wave: 3, interval: 270, grow: 1, maxWave: 8, armyCap: 12 },
  normal: { mult: 1.0, grace: 540, gath: 16, wave: 4, interval: 190, grow: 1, maxWave: 14, armyCap: 22 },
  dificil: { mult: 1.3, grace: 330, gath: 22, wave: 5, interval: 115, grow: 2, maxWave: 30, armyCap: 50 },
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
const fmtCostH = c => Object.keys(c).map(k => `<span class="cst">${c[k]}${ico(k, 15)}</span>`).join(' ');
// ---------------------------------------------------------------- iconos (renders 3D propios + miniaturas de los edificios)
const ICON_PX = 96, ALIAS = { arbol: 'wood', arbusto: 'food', carne: 'food', piedra: 'stone', granja: 'granja' };
const bIconCache = new Map();
function bldIcon(type, era) {
  if (type.startsWith('era')) { era = +type.slice(3); type = 'hogar'; }
  if (!D[type] || D[type].kind !== 'building') return null;
  era = Math.max(era || (G ? G.era[0] : 1), type === 'atalaya' ? 2 : 1, D[type].era || 1);
  const key = type + era; if (bIconCache.has(key)) return bIconCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = ICON_PX; const g = c.getContext('2d');
  const gr = g.createRadialGradient(48, 40, 6, 48, 48, 66); gr.addColorStop(0, '#4a3824'); gr.addColorStop(1, '#1a120a');
  g.fillStyle = gr; g.beginPath(); g.roundRect(3, 3, 90, 90, 16); g.fill();
  const s = D[type].farm ? farmSprite(0, 3) : buildingSprite(type, 0, era), bb = spriteBBox(s.c), k = Math.min(78 / bb.w, 72 / bb.h);
  g.save(); g.beginPath(); g.roundRect(5, 5, 86, 86, 14); g.clip();
  g.drawImage(s.c, bb.x, bb.y, bb.w, bb.h, 48 - bb.w * k / 2, 50 - bb.h * k / 2, bb.w * k, bb.h * k); g.restore();
  g.lineWidth = 3; g.strokeStyle = '#c9a25a'; g.beginPath(); g.roundRect(3, 3, 90, 90, 16); g.stroke();
  const url = c.toDataURL(); bIconCache.set(key, url); return url;
}
function spriteBBox(c) {
  const w = c.width, h = c.height, a = c.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? { x: 0, y: 0, w, h } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function ico(key, sz = 34) {
  const I = window.ICONS, m = I && I.map[ALIAS[key] || key];
  if (!m) {
    const b = bldIcon(key); if (b) return `<img class="bico" src="${b}" width="${sz}" height="${sz}" alt="">`;
    const d = D[key] || RS[key]; return `<span class="ic">${d && d.ic || ''}</span>`;
  }
  const k = sz / ICON_PX;
  return `<i class="ico" style="width:${sz}px;height:${sz}px;background-size:${I.cols * ICON_PX * k}px ${I.rows * ICON_PX * k}px;background-position:-${m[0] * sz}px -${m[1] * sz}px"></i>`;
}
const unitIco = (e, sz) => ico(e.type === 'recolector' && looks(e).fem ? 'recolectora' : e.type, sz);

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
    stats: { killed: [0, 0], lost: [0, 0], gathered: [0, 0] }, trades: [{}, {}], ai0: { t: 0, waveT: 1e9, waveSize: 6, waves: 0, mix: 0 }, era: [1, 1], tech: [new Set(), new Set()], alertT: -99, fogT: 0, uiT: 0, miniT: 0, checkT: 0,
  };
  genMap(Math.floor(Math.random() * 1e9));
  buildTerrainCanvas();
  const h = G.ents.find(e => e.type === 'hogar' && e.owner === 0);
  cam.z = clamp(Math.min(W, H * 2) / (20 * T), 0.6, 1.5);
  centerOn(h);
  updateFog(); clampCam();
}

// ---------------------------------------------------------------- entidades
const mob = e => e.kind === 'unit' || e.kind === 'animal';
function addEnt(e) { e.id = G.nextId++; G.ents.push(e); G.byId.set(e.id, e); if (!mob(e)) setOcc(e, e.id); return e; }
function setOcc(e, v) { for (let y = 0; y < e.size; y++) for (let x = 0; x < e.size; x++) G.occ[(e.ty + y) * MW + e.tx + x] = v; }
function removeEnt(e) { if (e.dead) return; e.dead = true; if (!mob(e)) setOcc(e, 0); G.byId.delete(e.id); }
const alive = e => e && !e.dead;
function mkRes(type, tx, ty, rng) {
  if (!free(tx, ty)) return null;
  return addEnt({ kind: 'res', type, tx, ty, size: 1, x: (tx + .5) * T, y: (ty + .5) * T, amount: D[type].amount, v: Math.floor((rng ? rng() : Math.random()) * 4), owner: -1 });
}
function mkBuilding(type, owner, tx, ty, built) {
  const d = D[type];
  const mhp = Math.round(d.hp * (G.tech[owner].has('albanil') ? 1.2 : 1));
  return addEnt({ kind: 'building', type, owner, tx, ty, size: d.size, x: (tx + d.size / 2) * T, y: (ty + d.size / 2) * T,
    hp: built ? mhp : 1, maxHp: mhp, built, progress: built ? 1 : 0, queue: [], rally: null, cdT: 0,
    amount: d.farm ? d.amount + (G.tech[owner].has('arado') ? 100 : 0) : 0 });
}
function mkUnit(type, owner, x, y) {
  const d = D[type];
  return addEnt({ kind: 'unit', type, owner, x, y, hp: d.hp, maxHp: d.hp, order: null, path: [], carry: 0, carryRes: null,
    cdT: 0, gT: 0, repT: 0, scanT: Math.random() * .5, face: 1, anim: 0, moving: false, wdx: 1, wdy: .2, sdx: .8, sdy: .6, actT: 0, act: null, prevAct: null });
}
function mkAnimal(type, x, y) {
  const d = D[type], a = Math.random() * 6.283;
  return addEnt({ kind: 'animal', type, owner: -1, x, y, hp: d.hp, maxHp: d.hp, path: [], home: { x, y }, st: 'idle', stT: Math.random() * 5, target: null, spdK: .4,
    cdT: 0, repT: 0, scanT: Math.random(), anim: 0, moving: false, wdx: Math.cos(a), wdy: Math.sin(a), sdx: Math.cos(a), sdy: Math.sin(a) / 2, actT: 0, act: null, prevAct: null });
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
  // fauna: ovejas salvajes cerca de cada base, jabalíes algo más lejos y lobos en las zonas centrales
  const spawnA = (type, cx, cy, n, rad, minB) => {
    for (let i = 0, k = 0; i < n * 10 && k < n; i++) {
      const a = rng() * 6.283, r = rng() * rad, x = Math.floor(cx + Math.cos(a) * r), y = Math.floor(cy + Math.sin(a) * r);
      if (!free(x, y) || dBase(x, y) < minB) continue;
      mkAnimal(type, (x + .3 + rng() * .4) * T, (y + .3 + rng() * .4) * T); k++;
    }
  };
  const rnd = () => ({ x: 4 + rng() * (MW - 8), y: 4 + rng() * (MH - 8) });
  for (const c of bases) {
    const a = rng() * 6.283; spawnA('oveja', c.x + Math.cos(a) * 8, c.y + Math.sin(a) * 8, 4, 2, 5.5);
    const b = a + 2.4 + rng(); spawnA('jabali', c.x + Math.cos(b) * 12, c.y + Math.sin(b) * 12, 1, 2, 9);
  }
  for (let i = 0; i < 6; i++) { const p = rnd(); spawnA('oveja', p.x, p.y, 2 + Math.floor(rng() * 2), 1.8, 12); }
  for (let i = 0; i < 3; i++) { const p = rnd(); spawnA('jabali', p.x, p.y, 1, 2, 14); }
  for (let i = 0; i < 3; i++) { const p = rnd(); spawnA('lobo', p.x, p.y, 2, 1.8, 17); }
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
let curStamp = 0, lastReached = true;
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
  lastReached = bestH === -1;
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
  if (mob(e)) {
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
  if (mob(e)) return Math.max(0, hyp(u.x - e.x, u.y - e.y) - 2 * R);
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
// ---------------------------------------------------------------- recolectores hábiles
const RES_CAP = { arbol: 3, arbusto: 4, piedra: 3, carne: 5 };
const capOf = e => e.kind === 'building' ? 2 : RES_CAP[e.type] || 3;
function gatherLoad(o) {
  const m = new Map();
  for (const v of G.ents) if (v.kind === 'unit' && !v.dead && v.owner === o && v.order && v.order.t === 'gather' && v.order.target) m.set(v.order.target, (m.get(v.order.target) || 0) + 1);
  return m;
}
const bfsQ = new Int32Array(NT), bfsD = new Uint16Array(NT), bfsS = new Uint32Array(NT); let bfsStamp = 0;
// fuente más cercana a pie (no en línea recta) y que no esté saturada de recolectores
function seekRes(u, rt, maxTiles = 22, from = null) {
  const load = gatherLoad(u.owner), sx = from ? from.tx : ttx(u), sy = from ? from.ty : tty(u);
  if (!inb(sx, sy)) return null;
  bfsStamp++; let h = 0, t = 0; const s0 = sy * MW + sx; bfsQ[t++] = s0; bfsS[s0] = bfsStamp; bfsD[s0] = 0;
  let best = null, bestS = 1e9;
  while (h < t) {
    const i = bfsQ[h++], x = i % MW, y = (i / MW) | 0, d = bfsD[i];
    if (d > maxTiles || d > bestS + 1) break;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue;
      const ni = ny * MW + nx;
      if (passable(nx, ny)) {
        if (bfsS[ni] === bfsStamp || (dx && dy && (!passable(x + dx, y) || !passable(x, y + dy)))) continue;
        bfsS[ni] = bfsStamp; bfsD[ni] = d + 1; bfsQ[t++] = ni;
      } else {
        const e = G.byId.get(G.occ[ni]);
        if (!e || e === from || !isSrc(e, rt, u.owner) || (u.bad && u.bad.has(e))) continue;
        const n = load.get(e) || 0; if (n >= capOf(e)) continue;
        const sc = d + n * 1.5 + (e.kind === 'building' ? 2 : 0);
        if (sc < bestS) { bestS = sc; best = e; }
      }
    }
  }
  return best;
}
function builders(b) { let n = 0; for (const v of G.ents) if (v.kind === 'unit' && !v.dead && v.order && v.order.t === 'build' && v.order.target === b) n++; return n; }
function nearbySite(u, rad) {
  let best = null, bd = rad * T;
  for (const b of G.ents) if (b.kind === 'building' && b.owner === u.owner && !b.dead && !b.built) {
    const n = builders(b); if (n >= (D[b.type].wonder ? 12 : 5)) continue;
    const d = hyp(b.x - u.x, b.y - u.y) + n * 24; if (d < bd) { bd = d; best = b; }
  }
  return best;
}
// un recolector sin tarea busca qué hacer: entregar lo que lleva, ayudar en una obra o recolectar
function autoWork(u, rad = 20) {
  if (u.carry > 0 && nearestDrop(u.owner, u.carryRes, u.x, u.y)) { setOrder(u, { t: 'return' }); return true; }
  const site = nearbySite(u, Math.min(rad, 14)); if (site) { orderBuild(u, site); return true; }
  const cnt = { food: 0, wood: 0, stone: 0 };
  for (const v of G.ents) if (v.kind === 'unit' && !v.dead && v.owner === u.owner && v.order && v.order.t === 'gather' && alive(v.order.target)) cnt[D[v.order.target.type].res]++;
  const wt = { food: 1.2, wood: 1, stone: G.era[u.owner] >= 2 ? .6 : .25 };
  const types = ['food', 'wood', 'stone'].sort((a, b) => cnt[a] / wt[a] - cnt[b] / wt[b]);
  if (u.lastRt) types.unshift(u.lastRt);
  for (const rt of new Set(types)) { const r = seekRes(u, rt, rad); if (r) { orderGather(u, r); return true; } }
  return false;
}
// tras terminar una obra: granja → cultivarla; otra obra cerca → ayudar; si no, a recolectar
function afterBuild(u, b) {
  u.order = null; u.path = [];
  if (D[b.type].farm && b.owner === u.owner && farmLoad(b) < 1) { orderGather(u, b); return; }
  const site = nearbySite(u, 12); if (site) { orderBuild(u, site); return; }
  if (b.type === 'almacen' || ((D[b.type].drop || []).length && !u.lastRt)) {
    let r = null, rd = 1e9;
    for (const rt of ['wood', 'stone', 'food']) { const c = seekRes(u, rt, 8); if (c && hyp(c.x - b.x, c.y - b.y) < rd) { rd = hyp(c.x - b.x, c.y - b.y); r = c; } }
    if (r) { orderGather(u, r); return; }
  }
  autoWork(u);
}
// acercarse a una entidad: paso directo si está al lado, A* si no. Devuelve false si es inalcanzable
function goNear(u, e, dt, rep = 1) {
  if (!u.path.length) {
    if (distTo(u, e) <= TOUCH + 20) {
      const c = mob(e) ? e : closestOnRect(u.x, u.y, e), dx = u.x - c.x, dy = u.y - c.y, d = hyp(dx, dy) || 1, k = TOUCH - 9;
      const px = c.x + dx / d * k, py = c.y + dy / d * k;
      if (walkPx(px, py)) u.path = [{ x: px, y: py }];
    }
    if (!u.path.length) {
      if (u.repT > 0) return true;
      pathToEnt(u, e); u.repT = rep;
      if (!lastReached && !mob(e)) return false;
    }
  }
  moveAlong(u, dt); return true;
}
function farmLoad(f) { let n = 0; for (const u of G.ents) if (u.kind === 'unit' && !u.dead && u.order && u.order.t === 'gather' && u.order.target === f) n++; return n; }
const armorOf = t => (D[t.type].armor || 0) + (t.owner < 0 ? 0 : t.kind === 'unit' && D[t.type].military ? (G.tech[t.owner].has('escudos') ? 1 : 0) + (G.tech[t.owner].has('corazas') ? 1 : 0)
  : t.kind === 'building' && G.tech[t.owner].has('albanil') ? 1 : 0);
// ventajas por tipo: lancero > jinete > hondero/catapulta, hondero > lancero
const BONUS = { lancero: { jinete: 6 }, jinete: { hondero: 5, catapulta: 6 }, hondero: { lancero: 2 } };
const bonusVs = (u, t) => t && t.kind === 'unit' && BONUS[u.type] && BONUS[u.type][t.type] || 0;
const atkOf = (u, t) => bonusVs(u, t) + (t && t.kind === 'building' && D[u.type].atkB || D[u.type].atk) + ((u.type === 'lancero' || u.type === 'jinete') && G.tech[u.owner].has('lanzas') ? 2 : 0) + (D[u.type].military && G.tech[u.owner].has('hierro') ? 2 : 0);
const speedOf = u => D[u.type].speed * (u.spdK || 1) * (u.kind === 'unit' && (u.type === 'recolector' || u.type === 'jinete') && G.tech[u.owner].has('rueda') ? 1.2 : 1);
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
  if (r.toEra) {
    G.era[o] = r.toEra;
    for (const b of G.ents) if (b.kind === 'building' && b.owner === o && !b.dead && !D[b.type].farm) G.fx.push({ k: 'dust', x: b.x, y: b.y, t: 0, life: 1.1, big: b.size });
    if (o === 0) { SFX.done(); eraBanner(r.toEra); const h = G.ents.find(e => e.owner === 0 && e.type === 'hogar' && !e.dead); if (h) G.fx.push({ k: 'glory', x: h.x, y: h.y, t: 0, life: 3 }); }
    else toast('El Clan de la Ceniza avanzó a la ' + ERA_NAME[r.toEra]);
  } else {
    G.tech[o].add(k);
    if (k === 'albanil') for (const b of G.ents) if (b.kind === 'building' && b.owner === o && !b.dead) { b.maxHp = Math.round(b.maxHp * 1.2); b.hp *= 1.2; }
    if (o === 0) { SFX.done(); toast(r.name + ': investigación completa'); }
  }
}
function nearestDrop(o, rt, x, y) {
  let best = null, bd = 1e9;
  for (const e of G.ents) if (e.kind === 'building' && e.owner === o && e.built && !e.dead && (D[e.type].drop || []).includes(rt)) { const d = hyp(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
  return best;
}
function canSee(o, e) {
  if (o === 1 || e.owner === o) return true;
  if (mob(e)) return G.vis[tty(e) * MW + ttx(e)] === 1;
  for (let y = 0; y < e.size; y++) for (let x = 0; x < e.size; x++) if (G.vis[(e.ty + y) * MW + e.tx + x]) return true;
  return false;
}
function nearestEnemy(u, rad, withBuildings) {
  let best = null, bd = rad;
  for (const e of G.ents) {
    if (e.dead || e.owner === u.owner) continue;
    if (e.owner < 0 && !(e.kind === 'animal' && D[e.type].aggro)) continue;
    if (e.kind === 'building' && !withBuildings) continue;
    if (!canSee(u.owner, e)) continue;
    let d = distTo(u, e); if (e.kind === 'building') d += 40;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// elección inteligente de objetivo (tropas del jugador): primero quien ataca a los tuyos,
// luego guerreros (mejor si hay ventaja de tipo o están heridos), recolectores, fieras y por último edificios
function targetScore(u, e) {
  let s = distTo(u, e);
  if (e.kind === 'building') return s + (D[e.type].atk ? 3 * T : 7 * T);
  const eo = e.order || (e.kind === 'animal' && e.st === 'fight' ? { t: 'attack', target: e.target } : null);
  if (eo && eo.t === 'attack' && eo.target && eo.target.owner === u.owner) s -= 3 * T;
  else if (e.kind === 'unit' && D[e.type].military) s -= 1.5 * T;
  else if (e.kind === 'animal') s += T;
  if (bonusVs(u, e)) s -= 1.2 * T;
  s -= (1 - e.hp / e.maxHp) * T;
  return s;
}
function bestTarget(u, rad, withBuildings) {
  let best = null, bs = 1e9;
  for (const e of G.ents) {
    if (e.dead || e.owner === u.owner) continue;
    if (e.owner < 0 && !(e.kind === 'animal' && (D[e.type].aggro || e.st === 'fight' && alive(e.target) && e.target.owner === u.owner))) continue;
    if (e.kind === 'building' && !withBuildings) continue;
    if (e.kind === 'res') continue;
    const d = distTo(u, e); if (d > rad) continue;
    if (!canSee(u.owner, e)) continue;
    const sc = targetScore(u, e);
    if (sc < bs) { bs = sc; best = e; }
  }
  return best;
}
const LEASH = 8 * T;
// cuando atacan a algo del jugador: los guerreros cercanos acuden, el recolector se defiende de fieras o huye de soldados
function rally0(t, src) {
  if (t.kind === 'unit') {
    const o = t.order;
    if (D[t.type].military) {
      if (!o || o.ret || (o.t === 'attack' && o.target && o.target.kind === 'building' && distTo(t, src) < 3 * T))
        setOrder(t, { t: 'attack', target: src, guard: o && o.guard || (o && o.ret ? { x: o.x, y: o.y } : { x: t.x, y: t.y }), prevB: o && o.t === 'attack' && o.target && o.target.kind === 'building' ? o.target : null, back: o && o.back });
    } else if (!o || o.t !== 'attack' && o.t !== 'flee') {
      const back = o && (o.t === 'gather' || o.t === 'build' || o.t === 'return') ? o : null;
      if (src.kind === 'animal') {
        setOrder(t, { t: 'attack', target: src, back });
        for (const v of G.ents) if (v !== t && v.kind === 'unit' && v.owner === 0 && !v.dead && v.type === 'recolector' && hyp(v.x - t.x, v.y - t.y) < 3 * T && !(v.order && (v.order.t === 'attack' || v.order.t === 'flee'))) {
          const vo = v.order; setOrder(v, { t: 'attack', target: src, back: vo && (vo.t === 'gather' || vo.t === 'build' || vo.t === 'return') ? vo : null });
        }
      } else {
        const safe = closestOf(G.ents.filter(b => b.owner === 0 && !b.dead && b.kind === 'building' && b.built && (b.type === 'hogar' || b.type === 'atalaya') && hyp(b.x - src.x, b.y - src.y) > 3 * T), t.x, t.y)
          || closestOf(G.ents.filter(b => b.owner === 0 && !b.dead && b.kind === 'building' && b.built && hyp(b.x - src.x, b.y - src.y) > 4 * T), t.x, t.y);
        if (safe) { setOrder(t, { t: 'flee', target: safe, back, until: G.t + 6 }); pathToEnt(t, safe); }
      }
    }
  }
  const rad = (t.kind === 'building' ? 12 : 10) * T;
  for (const a of G.ents) if (a.kind === 'unit' && a.owner === 0 && !a.dead && D[a.type].military && a !== t && (!a.order || a.order.ret) && hyp(a.x - t.x, a.y - t.y) < rad)
    setOrder(a, { t: 'attack', target: src, guard: a.order && a.order.ret ? { x: a.order.x, y: a.order.y } : { x: a.x, y: a.y } });
}
function nearestTemple(u) {
  let b = null, bd = 30 * T;
  for (const e of G.ents) if (e.owner === u.owner && e.type === 'templo' && e.built && !e.dead) { const d = hyp(e.x - u.x, e.y - u.y); if (d < bd) { bd = d; b = e; } }
  return b;
}
// ¿pelea perdida? más guerreros enemigos que propios alrededor
function losing(u) {
  let me = 0, foe = 0;
  for (const e of G.ents) if (e.kind === 'unit' && !e.dead && D[e.type].military && hyp(e.x - u.x, e.y - u.y) < 5 * T) { if (e.owner === u.owner) me += e.hp / e.maxHp; else foe += e.hp / e.maxHp; }
  return foe > me * 1.2;
}
function goGuard(u, g) { if (g) { orderMove(u, g.x, g.y); u.order.ret = true; } else u.order = null; }

// ---------------------------------------------------------------- órdenes
function setOrder(u, o) { u.order = o; u.path = []; u.repT = 0; u.gT = 0; u.held = false; u.idleT = 0; }
function orderGather(u, r) { setOrder(u, { t: 'gather', target: r }); if (r && D[r.type].res) u.lastRt = D[r.type].res; }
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

// mercado: 100 unidades de un recurso a cambio de otro; el precio sube con cada compra del mismo tipo
const tradePrice = (o, from, to) => Math.min(320, 130 + 10 * (G.trades[o][from + to] || 0));
function trade(o, from, to) {
  const pr = tradePrice(o, from, to);
  if (G.res[o][from] < pr) { if (o === 0) { toast('Faltan recursos para comerciar'); SFX.no(); } return false; }
  G.res[o][from] -= pr; G.res[o][to] += 100; G.trades[o][from + to] = (G.trades[o][from + to] || 0) + 1;
  if (o === 0) SFX.cmd();
  return true;
}
// ---------------------------------------------------------------- simulación
function update(dt) {
  G.t += dt;
  for (const e of G.ents) {
    if (e.dead) continue;
    if (e.kind === 'unit') updUnit(e, dt);
    else if (e.kind === 'animal') updAnimal(e, dt);
    else if (e.kind === 'building') updBuilding(e, dt);
  }
  separate();
  for (const p of G.projs) {
    if (!alive(p.target)) { p.dead = true; continue; }
    const dx = p.target.x - p.x, dy = p.target.y - p.y, d = hyp(dx, dy), st = 320 * dt;
    if (d <= st) { p.dead = true; damage(p.target, p.dmg, p.src); if (p.big) G.fx.push({ k: 'dust', x: p.target.x, y: p.target.y, t: 0, life: .9, big: 1.6 }); }
    else { p.x += dx / d * st; p.y += dy / d * st; }
  }
  G.projs = G.projs.filter(p => !p.dead);
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter(f => f.t < f.life);
  G.ai.t += dt; if (G.ai.t >= 1) { G.ai.t = 0; aiTick(1); if (G.auto0) aiTick(0); }
  G.fogT += dt; if (G.fogT > 0.25) { G.fogT = 0; updateFog(); }
  G.checkT += dt; if (G.checkT > 1) { G.checkT = 0; checkEnd(); }
  if (G.ents.some(e => e.dead)) { G.ents = G.ents.filter(e => !e.dead); G.sel = G.sel.filter(alive); }
}

function updBuilding(b, dt) {
  const d = D[b.type];
  if (!b.built) return;
  if (d.heal) {
    b.healT = (b.healT || 0) + dt;
    if (b.healT >= 1) {
      b.healT = 0; const med = G.tech[b.owner].has('medicina'), rad = (med ? 7 : 5) * T;
      for (const u of G.ents) if (u.kind === 'unit' && u.owner === b.owner && !u.dead && u.hp < u.maxHp && hyp(u.x - b.x, u.y - b.y) < rad) {
        u.hp = Math.min(u.maxHp, u.hp + d.heal * (med ? 2 : 1));
        if (Math.random() < .5 && onScreen(u)) G.fx.push({ k: 'heal', x: u.x, y: u.y, t: 0, life: 1 });
      }
    }
  }
  if (d.wonder) {
    b.wonderT = (b.wonderT || 0) + dt;
    if (b.wonderT >= WONDER_TIME && !G.over) endGame(b.owner === 0, b.owner === 0 ? 'Tu Maravilla resistió. El valle entero celebra al Clan del Río.' : 'La Maravilla del Clan de la Ceniza resistió. Su imperio domina el valle.');
  }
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
  u.cdT -= dt; u.repT -= dt; u.scanT -= dt; u.moving = false; u.working = false; u.act = null;
  if (u.hitT > 0) u.hitT -= dt;
  updUnitOrder(u, dt, d);
  animTick(u, dt);
}
// ---------------------------------------------------------------- fauna
function updAnimal(a, dt) {
  const d = D[a.type];
  a.cdT -= dt; a.repT -= dt; a.scanT -= dt; a.stT -= dt; a.moving = false; a.act = null;
  if (a.hitT > 0) a.hitT -= dt;
  if (d.aggro && a.st !== 'fight' && a.scanT <= 0) { // el lobo ataca a quien entra en su territorio
    a.scanT = .5; let best = null, bd = d.sight * T;
    for (const e of G.ents) if (e.kind === 'unit' && !e.dead) { const dd = hyp(e.x - a.x, e.y - a.y); if (dd < bd && hyp(e.x - a.home.x, e.y - a.home.y) < 9 * T) { bd = dd; best = e; } }
    if (best) { a.st = 'fight'; a.target = best; a.path = []; }
  }
  if (a.st === 'fight') {
    const t = a.target; a.spdK = 1;
    if (!alive(t) || hyp(t.x - a.home.x, t.y - a.home.y) > 11 * T) { a.st = 'idle'; a.target = null; a.stT = 1.5; a.path = []; }
    else if (distTo(a, t) <= d.range + 4) {
      a.path = []; lookAt(a, t); a.act = 'bite';
      if (a.cdT <= 0) { a.cdT = d.cd; a.actT = 0; damage(t, d.atk, a); }
    } else { if (!a.path.length || a.repT <= 0) { pathToEnt(a, t); a.repT = .7; } moveAlong(a, dt); }
  } else if (a.st === 'flee') {
    if (a.stT <= 0 || !moveAlong(a, dt)) { a.st = 'idle'; a.stT = 1 + Math.random() * 3; a.path = []; }
  } else {
    a.spdK = .4;
    if (a.path.length) moveAlong(a, dt);
    else if (a.stT <= 0) {
      a.stT = 3 + Math.random() * 6;
      const an = Math.random() * 6.283, r = (.8 + Math.random() * 2.5) * T, x = a.home.x + Math.cos(an) * r, y = a.home.y + Math.sin(an) * r;
      if (walkPx(x, y)) pathToPoint(a, x, y);
    }
  }
  animTick(a, dt);
}
function animalHit(a, src) {
  const d = D[a.type];
  if (d.flee) {
    const dx = a.x - src.x, dy = a.y - src.y, n = hyp(dx, dy) || 1;
    const x = clamp(a.x + dx / n * 4 * T, T, (MW - 1) * T), y = clamp(a.y + dy / n * 4 * T, T, (MH - 1) * T);
    a.st = 'flee'; a.stT = 2.2; a.spdK = 1; a.home = { x, y }; pathToPoint(a, x, y);
  } else if (mob(src)) { a.st = 'fight'; a.target = src; a.path = []; a.home = { x: a.x, y: a.y }; }
}
function animalDie(a) {
  const d = D[a.type], dir = dirIndex(a.sdx, a.sdy);
  let r = null;
  if (d.food > 0) {
    const x0 = ttx(a), y0 = tty(a);
    for (let rr = 0; rr <= 2 && !r; rr++) for (let dy = -rr; dy <= rr && !r; dy++) for (let dx = -rr; dx <= rr && !r; dx++)
      if (Math.max(Math.abs(dx), Math.abs(dy)) === rr && free(x0 + dx, y0 + dy)) r = mkRes('carne', x0 + dx, y0 + dy);
  }
  if (r) { r.amount = r.max = d.food; r.aset = a.type; r.adir = dir; r.px = a.x; r.py = a.y; r.t0 = G.t; }
  else G.fx.push({ k: 'corpse', x: a.x, y: a.y, t: 0, life: 9, set: a.type, dir, o: -1 });
  for (const u of G.ents) if (u.kind === 'unit' && !u.dead && u.order && u.order.target === a) {
    if (r && u.type === 'recolector') orderGather(u, r); else endAttack(u);
  }
}
function updUnitOrder(u, dt, d) {
  const o = u.order;
  // adquisición automática de objetivos
  if (d.military && u.scanT <= 0 && (!o || o.t === 'amove')) {
    u.scanT = 0.4;
    const smart = u.owner === 0;
    const e = smart ? bestTarget(u, d.sight * T + (o ? 40 : 0) + (d.ranged ? 20 : 0), !!o || !!d.siege) : nearestEnemy(u, d.sight * T + (o ? 40 : 0), !!o);
    if (e) { const back = o; setOrder(u, { t: 'attack', target: e, back, guard: smart && !o ? { x: u.x, y: u.y } : null }); }
    else if (smart && !o && u.hp < u.maxHp * .6) { // tras la batalla, ir a curarse al templo y volver al puesto
      const tp = nearestTemple(u); if (tp && distTo(u, tp) > 2 * T) { setOrder(u, { t: 'heal', target: tp, guard: { x: u.x, y: u.y } }); pathToEnt(u, tp); }
    }
  }
  const ord = u.order;
  if (!ord) {
    u.path = [];
    if (u.type === 'recolector') {
      u.idleT = (u.idleT || 0) + dt;
      if (u.held !== 2 && u.idleT > (u.held ? 7 : 2.5)) { u.idleT = 0; if (!autoWork(u, u.held ? 6 : 20)) u.idleT = -4; }
    }
    return;
  }
  switch (ord.t) {
    case 'move':
      if (!moveAlong(u, dt)) u.order = null;
      break;
    case 'amove':
      if (!moveAlong(u, dt)) {
        // al llegar, buscar el siguiente objetivo conocido
        if (u.owner === 1 || G.auto0) {
          const tgt = closestOf(G.ents.filter(e => e.owner === 1 - u.owner && e.kind === 'building' && !e.dead), u.x, u.y);
          if (tgt && hyp(tgt.x - ord.x, tgt.y - ord.y) > 10) orderAMove(u, tgt.x, tgt.y); else u.order = null;
        } else u.order = null;
      }
      break;
    case 'attack': {
      const t = ord.target;
      if (!alive(t) || !(t.kind === 'building' ? (u.owner === 1 || isExplored(t)) : canSee(u.owner, t))) { endAttack(u); break; }
      const inR = distTo(u, t) <= d.range + (t.kind === 'building' ? 18 : 0) + (d.ranged ? 0 : 4);
      if (u.owner === 0 && d.military) {
        // retirarse a curarse al templo con poca vida
        if (u.hp < u.maxHp * .25 && losing(u)) { const tp = nearestTemple(u); if (tp) { setOrder(u, { t: 'heal', target: tp, guard: ord.guard || (ord.back && ord.back.t === 'amove' ? { x: ord.back.x, y: ord.back.y } : null) }); pathToEnt(u, tp); break; } }
        // no perseguir sin fin lejos del puesto
        if (ord.guard && !inR && hyp(u.x - ord.guard.x, u.y - ord.guard.y) > LEASH) { goGuard(u, ord.guard); break; }
        // cambiar a un objetivo más peligroso cercano (p. ej. dejar el edificio si te atacan)
        u.rtT = (u.rtT || 0) - dt;
        if (u.rtT <= 0) {
          u.rtT = .5;
          if (t.kind === 'building' || !inR || t.kind === 'animal' || (t.kind === 'unit' && !D[t.type].military)) {
            const e = bestTarget(u, d.ranged ? d.range + 10 : 2.5 * T, false);
            if (e && e !== t && (t.kind === 'building' || targetScore(u, e) < targetScore(u, t) - T * .5)) {
              if (t.kind === 'building' && !ord.prevB) ord.prevB = t;
              ord.target = e; u.path = []; break;
            }
          }
        }
      }
      if (inR) {
        u.path = []; lookAt(u, t); u.act = d.ranged ? 'sling' : 'thrust';
        if (u.cdT <= 0) {
          u.cdT = d.cd; u.actT = 0;
          if (d.ranged) G.projs.push({ x: u.x, y: u.y, z0: d.siege ? 22 : 12, target: t, dmg: atkOf(u, t), src: u, stone: true, big: !!d.siege });
          else damage(t, atkOf(u, t), u);
        }
      } else {
        if (ord.back && ord.back.t === 'amove' && distTo(u, t) > d.sight * T * 1.8) { endAttack(u); break; }
        if (u.owner === 0 && !d.military && ord.back && distTo(u, t) > 4 * T) { endAttack(u); break; } // recolector: no perseguir fieras
        if (!u.path.length || u.repT <= 0) { pathToEnt(u, t); u.repT = mob(t) ? 0.8 : 3; }
        moveAlong(u, dt);
      }
      break;
    }
    case 'flee': {
      if (!moveAlong(u, dt) && G.t >= ord.until) {
        const near = G.ents.some(e => e.owner === 1 && e.kind === 'unit' && !e.dead && D[e.type].military && hyp(e.x - u.x, e.y - u.y) < 5 * T);
        if (near) ord.until = G.t + 2;
        else if (ord.back && (!ord.back.target || alive(ord.back.target))) { const b = ord.back; setOrder(u, b); }
        else { u.order = null; u.idleT = 2; }
      }
      break;
    }
    case 'heal': {
      const tp = ord.target;
      if (!alive(tp)) { goGuard(u, ord.guard); break; }
      if (u.hp >= u.maxHp * .9) { goGuard(u, ord.guard); break; }
      // si un enemigo lo sigue hasta el templo, se defiende sin alejarse
      const e = bestTarget(u, d.range + (d.ranged ? 0 : 4), false);
      if (e && e.kind !== 'building') {
        u.path = []; lookAt(u, e); u.act = d.ranged ? 'sling' : 'thrust';
        if (u.cdT <= 0) { u.cdT = d.cd; u.actT = 0; if (d.ranged) G.projs.push({ x: u.x, y: u.y, z0: d.siege ? 22 : 12, target: e, dmg: atkOf(u, e), src: u, stone: true, big: !!d.siege }); else damage(e, atkOf(u, e), u); }
      } else if (distTo(u, tp) > 1.5 * T) goNear(u, tp, dt); else u.path = [];
      break;
    }
    case 'gather': {
      let r = ord.target;
      if (alive(r) && r.kind === 'building' && !r.built) { setOrder(u, { t: 'build', target: r, thenGather: true }); break; }
      if (!alive(r) || (r.kind === 'building' && r.owner !== u.owner)) {
        r = u.lastRt && seekRes(u, u.lastRt, 24);
        if (!r) { if (u.carry > 0) setOrder(u, { t: 'return' }); else { u.order = null; u.idleT = 2; } break; }
        ord.target = r; u.path = [];
      }
      const rt = D[r.type].res;
      u.lastRes = r; u.lastRt = rt;
      if (u.carry > 0 && u.carryRes !== rt) { u.carry = 0; }
      u.carryRes = rt;
      if (u.carry >= CAP) { setOrder(u, { t: 'return' }); break; }
      if (distTo(u, r) <= TOUCH) {
        u.path = []; lookAt(u, r); u.working = true; u.act = rt === 'wood' ? 'chop' : rt === 'stone' ? 'mine' : r.kind === 'building' ? 'hoe' : 'pick';
        u.gT += dt;
        const per = 1 / (GATHER_RATE[rt] * (G.tech[u.owner].has('herramientas') ? 1.25 : 1) * (r.kind === 'building' ? 0.8 : 1));
        while (u.gT >= per && r.amount > 0 && u.carry < CAP) { u.gT -= per; r.amount--; u.carry++; }
        if (r.amount <= 0) { removeEnt(r); G.fx.push({ k: 'dust', x: r.x, y: r.y, t: 0, life: .6 }); if (r.kind === 'building' && r.owner === 0) toast('Una granja se agotó'); }
      } else {
        u.working = false;
        if (!goNear(u, r, dt)) { // inaccesible (rodeado de árboles o agua): recordar y buscar otra fuente
          (u.bad || (u.bad = new Set())).add(r); if (u.bad.size > 12) u.bad = new Set([r]);
          const alt = seekRes(u, rt, 24); u.path = [];
          if (alt) { ord.target = alt; u.repT = 0; } else if (u.carry > 0) setOrder(u, { t: 'return' }); else { u.order = null; u.idleT = 0; }
        }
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
        const lr = u.lastRes;
        if (alive(lr) && isSrc(lr, u.lastRt, u.owner) && (gatherLoad(u.owner).get(lr) || 0) < capOf(lr) + 1) orderGather(u, lr);
        else { const r = seekRes(u, u.lastRt, 24); if (r) orderGather(u, r); else { u.order = null; u.idleT = 1; } }
      } else goNear(u, dp, dt);
      break;
    }
    case 'build': {
      const b = ord.target;
      if (!alive(b) || b.built) {
        if (alive(b) && b.owner === u.owner) afterBuild(u, b);
        else { u.order = null; u.idleT = 1.5; }
        break;
      }
      if (distTo(u, b) <= TOUCH) {
        u.path = []; u.working = true; lookAt(u, b); u.act = 'hammer';
        const bt = D[b.type].time;
        b.progress += dt / bt; b.hp = Math.min(b.maxHp, b.hp + b.maxHp * dt / bt);
        if (b.progress >= 1) {
          b.progress = 1; b.built = true; b.wonderT = 0;
          if (b.owner === 0) { SFX.done(); toast(D[b.type].name + ' terminado'); }
          if (D[b.type].wonder) { G.fx.push({ k: 'glory', x: b.x, y: b.y, t: 0, life: 4 }); if (b.owner === 1) { SFX.alarm(); toast('¡El enemigo terminó su Maravilla! Destrúyela antes de 3 minutos'); G.ping = { x: b.x, y: b.y, t: G.t }; } }
        }
      } else {
        u.working = false;
        goNear(u, b, dt);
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
  const o = u.order, back = o && o.back;
  if (o && o.prevB && alive(o.prevB)) { o.target = o.prevB; o.prevB = null; u.path = []; return; }
  if (o && u.owner === 0 && D[u.type].military && (o.guard || back && back.t === 'amove')) { // seguir con el siguiente enemigo cercano
    const e = bestTarget(u, D[u.type].sight * T, false);
    if (e && (!o.guard || hyp(e.x - o.guard.x, e.y - o.guard.y) < LEASH)) { o.target = e; u.path = []; return; }
  }
  if (back && back.t === 'amove') orderAMove(u, back.x, back.y);
  else if (back && (back.t === 'gather' || back.t === 'build' || back.t === 'return' || back.t === 'attack') && (!back.target || alive(back.target))) setOrder(u, back);
  else if (o && o.guard && hyp(u.x - o.guard.x, u.y - o.guard.y) > 2 * T) goGuard(u, o.guard);
  else { u.order = null; u.path = []; }
}
function moveAlong(u, dt) {
  if (!u.path.length) return false;
  const p = u.path[0], dx = p.x - u.x, dy = p.y - u.y, d = hyp(dx, dy), st = speedOf(u) * dt;
  if (d > .5) { u.wdx = dx / d; u.wdy = dy / d; }
  u.moving = true; u.working = false; u.act = null;
  const x0 = u.x, y0 = u.y;
  if (d <= st) { if (tryMove(u, p.x, p.y)) { u.path.shift(); u.blkT = 0; } }
  else if (tryMove(u, u.x + dx / d * st, u.y + dy / d * st)) u.blkT = 0;
  const mv = hyp(u.x - x0, u.y - y0); u.anim += mv / (u.type === 'jinete' ? 17 : 10.5) * Math.PI; u.walkD = (u.walkD || 0) + mv;
  return true;
}
function lookAt(u, e) { const dx = e.x - u.x, dy = e.y - u.y, d = hyp(dx, dy); if (d > 1) { u.wdx = dx / d; u.wdy = dy / d; } }
const IMPACT = { chop: .68, mine: .68, hoe: .68, hammer: .7 };
function animTick(u, dt) {
  // giro suave hacia la dirección deseada (en pantalla)
  const tx = u.wdx - u.wdy, ty = (u.wdx + u.wdy) / 2, n = hyp(tx, ty) || 1, k = Math.min(1, dt * 9);
  u.sdx += (tx / n - u.sdx) * k; u.sdy += (ty / n - u.sdy) * k;
  if (u.act !== u.prevAct) { u.prevAct = u.act; if (u.act !== 'thrust' && u.act !== 'sling') u.actT = 0; }
  else if (u.act) {
    const prev = u.actT; u.actT += dt;
    const imp = IMPACT[u.act], cyc = ACT[u.act];
    if (imp && (prev % cyc) / cyc < imp && (u.actT % cyc) / cyc >= imp && onScreen(u)) {
      const col = u.act === 'chop' ? '#c99a5a' : u.act === 'mine' ? '#b9bcc4' : u.act === 'hoe' ? '#6b4a2a' : '#d9c08a';
      const ix = isoX(u.x, u.y) + (u.sdx >= 0 ? 9 : -9), iy = isoY(u.x, u.y);
      for (let i = 0; i < 5; i++) G.fx.push({ k: 'chip', x: u.x, y: u.y, ix, iy, vx: (Math.random() - .5) * 50, vz: 30 + Math.random() * 40, z: 8, col, t: 0, life: .5 });
    }
  }
  if (!u.moving && !u.act) u.anim = 0;
}
function tryMove(u, nx, ny) {
  if (walkPx(nx, ny) || !walkPx(u.x, u.y)) { u.x = nx; u.y = ny; return true; }
  if (walkPx(nx, u.y)) { u.x = nx; return true; }
  if (walkPx(u.x, ny)) { u.y = ny; return true; }
  // esquina bloqueada: volver a calcular el camino hacia el destino final
  const end = u.path[u.path.length - 1];
  if (end && u.kind === 'unit' && (u.blkT = (u.blkT || 0) + 1) < 4) { pathToPoint(u, end.x, end.y); return false; }
  u.blkT = 0; u.path = []; return false;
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
  if (t.kind === 'animal' && alive(src)) animalHit(t, src);
  if (t.owner === 0 && alive(src) && mob(src) && src.owner !== 0) rally0(t, src);
  else if (t.kind === 'unit' && alive(src) && mob(src)) {
    if (D[t.type].military && (!t.order || t.order.t === 'move' && t.owner === 1)) setOrder(t, { t: 'attack', target: src });
    // aliados cercanos acuden
    for (const a of G.ents) if (a.kind === 'unit' && a.owner === t.owner && !a.dead && D[a.type].military && !a.order && hyp(a.x - t.x, a.y - t.y) < 6 * T) setOrder(a, { t: 'attack', target: src });
  }
  if (t.hp <= 0) {
    removeEnt(t);
    if (t.owner >= 0) { G.stats.lost[t.owner]++; if (src && src.owner >= 0) G.stats.killed[src.owner]++; }
    if (t.kind === 'animal') animalDie(t);
    else if (t.kind === 'building') {
      G.fx.push({ k: 'ruin', x: t.x, y: t.y, t: 0, life: 12, s: t.size, o: t.owner });
      if (t.built && !D[t.type].farm) G.fx.push({ k: 'fall', x: t.x, y: t.y, t: 0, life: 1.4, type: t.type, o: t.owner, era: G.era[t.owner] });
      for (let i = 0; i < 4 + t.size * 2; i++) G.fx.push({ k: 'dust', x: t.x + (Math.random() - .5) * t.size * T, y: t.y + (Math.random() - .5) * t.size * T, t: -Math.random() * .4, life: 1.3, big: 1.5 });
      if (onScreen(t)) SFX.hit();
    }
    else G.fx.push({ k: 'corpse', x: t.x, y: t.y, t: 0, life: 9, type: t.type, o: t.owner, lk: looks(t), era: G.era[t.owner], fx: t.sdx >= 0 ? 1 : -1, set: unitSetName(t), dir: dirIndex(t.sdx, t.sdy) });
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
function aiBuild(type, cx, cy, gatherers, n, o = 1) {
  const sp = findSpot(o, type, cx, cy, 3, type === 'maravilla' ? 18 : 12); if (!sp) return false;
  const b = placeBuilding(o, type, sp.x, sp.y); if (!b) return false;
  const bs = gatherers.slice().sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y)).slice(0, n);
  bs.forEach(u => orderBuild(u, b));
  return true;
}
function aiTick(me = 1) {
  const foe = 1 - me, A = me === 1 ? G.ai : G.ai0, res = G.res[me], cfg = G.cfg;
  const mine = owned(me), units = mine.filter(e => e.kind === 'unit'), blds = mine.filter(e => e.kind === 'building');
  const gath = units.filter(u => u.type === 'recolector'), army = units.filter(u => D[u.type].military);
  const hogar = blds.find(b => b.type === 'hogar' && b.built) || blds[0];
  if (!hogar) return;
  const has = t => blds.some(b => b.type === t);
  const count = t => blds.filter(b => b.type === t).length;
  const building = t => blds.some(b => b.type === t && !b.built);
  const queued = blds.reduce((n, b) => n + b.queue.length, 0);
  const pop = units.length, cap = popCap(me), era = G.era[me];
  const build = (t, n = 1, near = hogar) => aiBuild(t, near.x / T, near.y / T, gath, n, me);
  // obras sin constructores (la Maravilla recibe a la mitad de los recolectores)
  for (const b of blds) if (!b.built) {
    const on = gath.filter(g => g.order && g.order.t === 'build' && g.order.target === b);
    const want = D[b.type].wonder ? Math.max(4, Math.floor(gath.length / 2)) : 1;
    if (on.length < want) for (const g of gath.filter(g => !(g.order && g.order.t === 'build')).sort((x, y) => hyp(x.x - b.x, x.y - b.y) - hyp(y.x - b.x, y.y - b.y)).slice(0, want - on.length)) orderBuild(g, b);
  }
  // sin Gran Hogar: reconstruirlo
  if (!has('hogar') && gath.length && afford(me, D.hogar.cost)) build('hogar', 3, gath[0]);
  // población
  if (cap - pop - queued <= 2 && cap < MAXPOP && !building('choza') && res.wood >= 30) build('choza');
  // recolectores
  const wantG = cfg.gath + (era >= 3 ? 6 : era >= 2 ? 3 : 0);
  if (hogar.built && hogar.type === 'hogar' && hogar.queue.length < 2 && gath.length + hogar.queue.length < wantG && res.food >= 50) train(hogar, 'recolector');
  // edificios
  if (!has('cuartel') && gath.length >= 6 && res.wood >= 125) build('cuartel', 2);
  if (!has('almacen') && gath.length >= 9 && res.wood >= 100) { const tr = nearestRes('wood', hogar.x, hogar.y); if (tr) build('almacen', 1, tr); }
  if (era >= 2 && !has('mercado') && has('cuartel') && res.wood >= 170) build('mercado');
  if (G.diff !== 'facil' || era >= 3) if (era >= 2 && has('cuartel') && count('atalaya') < (G.diff === 'dificil' ? 2 : 1) && res.stone >= 80 && res.wood >= 90 && G.t > 240) build('atalaya');
  if (era >= 3 && !has('templo') && res.stone >= 170 && res.wood >= 120) build('templo');
  const wonderOk = me === 0 || G.diff === 'dificil' || (G.diff === 'normal' && G.t > 1500);
  if (era >= 4 && wonderOk && !has('maravilla') && afford(me, D.maravilla.cost)) { if (build('maravilla', Math.floor(gath.length / 2))) { if (me === 1) { toast('¡El Clan de la Ceniza empezó a construir una Maravilla!'); SFX.alarm(); } } }
  const saving = era >= 4 && wonderOk && !has('maravilla');
  // ahorrar el coste completo de la próxima era cuando ya se cumplen los requisitos (antes se gastaba todo en tropas)
  const nxR = RS['era' + (era + 1)], goingUp = !!nxR && eraReqMet(me, era + 1) && gath.length >= (era === 1 ? 10 : 15) && army.length >= 4;
  const keep = k => goingUp ? (nxR.cost[k] || 0) : 0;
  // mercado: comprar lo que falte para avanzar
  const mk = blds.find(b => b.type === 'mercado' && b.built);
  if (mk) {
    const goal = saving ? D.maravilla.cost : RS['era' + (era + 1)] ? RS['era' + (era + 1)].cost : null;
    if (goal) for (const k of ['stone', 'wood', 'food']) {
      if (res[k] >= (goal[k] || 0)) continue;
      const src = ['food', 'wood', 'stone'].filter(x => x !== k).sort((x, y) => (res[y] - (goal[y] || 0)) - (res[x] - (goal[x] || 0)))[0];
      if (res[src] - (goal[src] || 0) > tradePrice(me, src, k) + 100) trade(me, src, k);
    }
  }
  // ejército
  for (const c of blds.filter(b => b.type === 'cuartel' && b.built)) {
    if (c.queue.length >= 2 || saving && army.length >= 8 || me === 1 && army.length >= cfg.armyCap) continue;
    let type = (A.mix % 3 === 2 && unlocked(me, 'hondero')) ? 'hondero' : 'lancero';
    if (unlocked(me, 'jinete') && A.mix % 2 === 0 && res.stone >= 50) type = 'jinete';
    if (unlocked(me, 'catapulta') && A.mix % 4 === 1 && army.filter(u => u.type === 'catapulta').length < 4) type = 'catapulta';
    const reserve = cap - pop - queued <= 2 ? 30 : 0;
    const c2 = D[type].cost;
    if (res.food >= (c2.food || 0) + keep('food') && res.wood >= (c2.wood || 0) + reserve + keep('wood') && res.stone >= (c2.stone || 0) + keep('stone')) { train(c, type); A.mix++; }
  }
  // granjas cuando escasean los arbustos
  const farms = count('granja');
  if (!nearestRes('food', hogar.x, hogar.y, 10 * T, -2) && farms < Math.ceil(gath.length / 3) && res.wood >= 60 && !building('granja')) build('granja');
  // eras e investigaciones
  if (hogar.type === 'hogar' && hogar.built && hogar.queue.length === 0) {
    const nx = 'era' + (era + 1);
    if (RS[nx] && rsAvailable(me, nx) && eraReqMet(me, era + 1) && gath.length >= (era === 1 ? 11 : 15) && afford(me, RS[nx].cost)) train(hogar, nx);
  }
  if (!saving) for (const b of blds) if (b.built && !b.queue.some(q => isRS(q.type))) for (const k of Object.keys(RS)) {
    if (RS[k].at !== b.type || RS[k].toEra || !rsAvailable(me, k)) continue;
    const c = RS[k].cost; if (res.food >= (c.food || 0) + 100 + keep('food') && res.wood >= (c.wood || 0) + 50 + keep('wood') && res.stone >= (c.stone || 0) + keep('stone') && train(b, k)) { b.queue.unshift(b.queue.pop()); break; }
  }
  // asignar recolectores ociosos
  const cnt = { food: 0, wood: 0, stone: 0 };
  for (const g of gath) if (g.order && (g.order.t === 'gather' || g.order.t === 'return') && g.lastRt) cnt[g.lastRt]++;
  const want = era >= 3 ? { food: 0.4, wood: 0.32, stone: 0.28 } : { food: 0.45, wood: 0.4, stone: 0.15 };
  for (const g of gath) {
    if (g.order) continue;
    let pick = 'food', worst = 1e9;
    for (const k in want) { const v = cnt[k] / (want[k] * Math.max(1, gath.length)); if (v < worst) { worst = v; pick = k; } }
    const r = nearestRes(pick, hogar.x, hogar.y, 1e9, me) || nearestRes('food', hogar.x, hogar.y, 1e9, me) || nearestRes('wood', hogar.x, hogar.y);
    if (r) { orderGather(g, r); cnt[pick]++; }
    else if (!building('granja') && res.wood >= 60) build('granja');
  }
  // defensa
  let threat = null;
  for (const e of G.ents) if (e.owner === foe && e.kind === 'unit' && !e.dead && blds.some(b => hyp(b.x - e.x, b.y - e.y) < 10 * T)) { threat = e; break; }
  if (threat) for (const a of army) if (!a.order || a.order.t !== 'attack') setOrder(a, { t: 'attack', target: threat });
  // oleadas de ataque (si el rival tiene una Maravilla, se ataca a ella)
  const foeWonder = G.ents.find(e => e.owner === foe && !e.dead && D[e.type].wonder);
  if (!threat && (G.t >= A.waveT || foeWonder && foeWonder.built) && army.length >= Math.min(A.waveSize, foeWonder ? 4 : 99)) {
    const tgt = foeWonder || closestOf(G.ents.filter(e => e.owner === foe && e.kind === 'building' && !e.dead), hogar.x, hogar.y);
    if (tgt) {
      // la oleada lleva solo su tamaño (el resto se queda defendiendo); contra una Maravilla va todo
      const free = army.filter(a => !a.order || a.order.t !== 'attack').sort((a, b) => hyp(a.x - tgt.x, a.y - tgt.y) - hyp(b.x - tgt.x, b.y - tgt.y));
      const go = me === 1 && !foeWonder ? free.slice(0, A.waveSize + 1) : free;
      for (const a of go) orderAMove(a, tgt.x, tgt.y);
      A.waves++; A.waveSize = Math.min(cfg.maxWave, A.waveSize + cfg.grow); A.waveT = G.t + cfg.interval;
      if (me === 1) { toast('¡El Clan de la Ceniza marcha hacia tu aldea con ' + go.length + ' guerreros!'); SFX.alarm(); const lead = go[0] || army[0]; G.ping = { x: lead.x, y: lead.y, t: G.t }; }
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
function endGame(win, msg) {
  if (G.over) return;
  G.over = true; G.winner = win ? 0 : 1;
  setTimeout(() => {
    if (!G) return;
    $('endT').textContent = win ? '¡Victoria!' : 'Derrota';
    $('endS').innerHTML = msg + `<br><br>Tiempo: ${fmtTime(G.t)} · Era alcanzada: ${ROMAN[G.era[0]]} · Enemigos derrotados: ${G.stats.killed[0]} · Unidades y edificios perdidos: ${G.stats.lost[0]} · Recursos reunidos: ${G.stats.gathered[0]}`;
    show('end'); (win ? SFX.done : SFX.alarm)();
  }, 1200);
}
function checkEnd() {
  if (G.over) return;
  for (const o of [0, 1]) {
    const left = G.ents.filter(e => e.owner === o && e.kind === 'building' && !e.dead);
    if (!left.length) { endGame(o === 1, o === 1 ? 'El Clan de la Ceniza ha caído. El valle es tuyo.' : 'Tu aldea fue destruida. El Clan de la Ceniza domina el valle.'); return; }
    // para que la partida siempre pueda terminar: los últimos edificios enemigos se revelan en el mapa
    if (o === 1 && left.length <= 3 && G.t > 120) {
      let fresh = false;
      for (const b of left) for (let y = 0; y < b.size; y++) for (let x = 0; x < b.size; x++) { const i = (b.ty + y) * MW + b.tx + x; if (!G.exp[i]) { G.exp[i] = 1; fresh = true; } }
      if (fresh && !G.lastShown) { G.lastShown = true; toast('Quedan pocos edificios enemigos: ya aparecen en el mapa'); G.ping = { x: left[0].x, y: left[0].y, t: G.t }; }
    }
  }
}

// ---------------------------------------------------------------- gráficos (vista isométrica 2.5D, todo dibujado por código)
const isoX = (x, y) => x - y, isoY = (x, y) => (x + y) / 2;
function ell(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
const ISO_OX = MH * T, ISO_W = (MW + MH) * T, ISO_H = (MW + MH) * T / 2;
const fogCv = document.createElement('canvas'), miniTer = document.createElement('canvas');
fogCv.width = MW; fogCv.height = MH; const fogCtx = fogCv.getContext('2d');
miniTer.width = MW; miniTer.height = MH;
let waterTiles = [];
const shade = (hex, f) => { // aclara (f>0) u oscurece (f<0) un color #rrggbb
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
};
// grano fino reutilizable (da textura a terreno y edificios)
const grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 128;
{
  const gc = grainCv.getContext('2d'), id = gc.createImageData(128, 128), r = mulberry(99);
  for (let i = 0; i < 128 * 128; i++) { const w = r() < .5 ? 255 : 0; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = w; id.data[i * 4 + 3] = 3 + r() * 7; }
  gc.putImageData(id, 0, 0);
}
// sombra de nube (se dibuja una vez y se desplaza)
const cloudCv = document.createElement('canvas'); cloudCv.width = 320; cloudCv.height = 160;
{
  const cc = cloudCv.getContext('2d'), r = mulberry(5);
  for (let i = 0; i < 9; i++) {
    const x = 70 + r() * 180, y = 50 + r() * 60, rad = 30 + r() * 40, g = cc.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(10,20,30,.22)'); g.addColorStop(1, 'rgba(10,20,30,0)'); cc.fillStyle = g; cc.fillRect(0, 0, 320, 160);
  }
}
// terreno en bloques de alta resolución: se dibujan al entrar en pantalla y se guardan en memoria
const CH = 512, chunks = new Map(), lowCv = document.createElement('canvas');
let CHS = 1, terN = null, terN2 = null, frameNo = 0;
const hash = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const grassCol = (x, y) => { const v = terN(x, y), v2 = terN2(x, y); return `hsl(${84 + v * 18},${36 + v2 * 14}%,${30 + v * 9 + v2 * 3}%)`; };
const sandCol = (x, y) => { const v = terN(x, y), v2 = terN2(x, y); return `hsl(${40 + v2 * 6},${40 + v * 8}%,${60 + v * 8}%)`; };
function buildTerrainCanvas() {
  chunks.clear();
  G.basePts = G.ents.filter(e => e.type === 'hogar').map(e => ({ x: e.x, y: e.y }));
  CHS = (window.devicePixelRatio || 1) >= 1.5 ? 1.5 : 1;
  const rng = mulberry(11); terN = noise(rng, 5); terN2 = noise(rng, 2.2);
  waterTiles = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (G.ter[y * MW + x] === 1) waterTiles.push({ x, y, ph: hash(x, y, 9) * 6.28 });
  // vista general de baja resolución (fondo mientras se dibujan los bloques)
  lowCv.width = ISO_W / 4; lowCv.height = ISO_H / 4;
  const l = lowCv.getContext('2d'); l.setTransform(.25, .125, -.25, .125, ISO_OX / 4, 0);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = G.ter[y * MW + x]; l.fillStyle = t === 1 ? '#3f86a6' : t === 2 ? sandCol(x, y) : grassCol(x, y); l.fillRect(x * T - 1, y * T - 1, T + 2, T + 2); }
  const m = miniTer.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = G.ter[y * MW + x]; m.fillStyle = t === 1 ? '#3d7fa0' : t === 2 ? '#cbb57c' : '#4f7a34'; m.fillRect(x, y, 1, 1); }
}
function renderChunk(cx, cy) {
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(CH * CHS);
  const c = cv.getContext('2d'), ox = cx * CH - ISO_OX, oy = cy * CH;
  const at = (x, y) => inb(x, y) ? G.ter[y * MW + x] : -1;
  // casillas cuyo centro cae cerca del bloque
  const tiles = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const ix = isoX((x + .5) * T, (y + .5) * T), iy = isoY((x + .5) * T, (y + .5) * T);
    if (ix > ox - 110 && ix < ox + CH + 110 && iy > oy - 70 && iy < oy + CH + 70) tiles.push(x, y);
  }
  c.setTransform(CHS, 0, 0, CHS, -ox * CHS, -oy * CHS);
  c.save(); c.transform(1, .5, -1, .5, 0, 0);
  c.beginPath(); c.rect(0, 0, MW * T, MH * T); c.clip();
  for (let i = 0; i < tiles.length; i += 2) {
    const x = tiles[i], y = tiles[i + 1], t = at(x, y);
    c.fillStyle = t === 0 ? grassCol(x, y) : sandCol(x, y); c.fillRect(x * T - .5, y * T - .5, T + 1, T + 1);
  }
  // manchas suaves de color: rompen la cuadrícula y dan relieve
  for (let i = 0; i < tiles.length; i += 2) {
    const x = tiles[i], y = tiles[i + 1], t = at(x, y);
    if (t === 1) continue;
    for (let k = 0; k < 2; k++) {
      if (hash(x, y, k) > .65) continue;
      const px = (x + hash(x, y, k + 3)) * T, py = (y + hash(x, y, k + 5)) * T, r = 12 + hash(x, y, k + 7) * 30, h = hash(x, y, k + 11);
      const col = t === 2 ? (h < .5 ? '214,190,130' : '178,150,98') : (h < .4 ? '128,158,62' : h < .75 ? '52,88,32' : '138,122,72');
      const gr = c.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, `rgba(${col},.34)`); gr.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gr; c.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
  }
  // tierra pisada alrededor de cada Gran Hogar inicial
  for (const h of G.basePts || []) {
    const gr = c.createRadialGradient(h.x, h.y, 10, h.x, h.y, 5.5 * T);
    gr.addColorStop(0, 'rgba(146,116,72,.6)'); gr.addColorStop(.55, 'rgba(146,116,72,.28)'); gr.addColorStop(1, 'rgba(146,116,72,0)');
    c.fillStyle = gr; c.fillRect(h.x - 6 * T, h.y - 6 * T, 12 * T, 12 * T);
  }
  // agua: arena mojada, espuma y profundidad
  const water = [];
  for (let i = 0; i < tiles.length; i += 2) if (at(tiles[i], tiles[i + 1]) === 1) water.push(tiles[i], tiles[i + 1]);
  const pass = (r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < water.length; i += 2) { const x = (water[i] + .5) * T, y = (water[i + 1] + .5) * T; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); };
  pass(T * 1.04, '#d6c08a'); pass(T * .92, '#b39c66'); pass(T * .84, '#8f8a6a'); pass(T * .8, '#dfeeee'); pass(T * .76, '#5ea6bd');
  for (let i = 0; i < water.length; i += 2) {
    const x = water[i], y = water[i + 1], v = terN(x, y);
    ell(c, (x + .5) * T, (y + .5) * T, T * .72, T * .72, `hsl(198,50%,${40 + v * 6}%)`);
  }
  for (let i = 0; i < water.length; i += 2) {
    const x = water[i], y = water[i + 1];
    let deep = true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (at(x + dx, y + dy) === 0 || at(x + dx, y + dy) === 2) deep = false;
    if (deep) { const gr = c.createRadialGradient((x + .5) * T, (y + .5) * T, 0, (x + .5) * T, (y + .5) * T, T); gr.addColorStop(0, 'rgba(20,60,100,.55)'); gr.addColorStop(1, 'rgba(20,60,100,0)'); c.fillStyle = gr; c.fillRect(x * T - T / 2, y * T - T / 2, T * 2, T * 2); }
  }
  c.restore();
  // detalles verticales en coordenadas isométricas: hierba, flores, piedritas, ondas de arena
  const dark = new Path2D(), light = new Path2D(), mid = new Path2D(), ripple = new Path2D(), deco = [];
  for (let i = 0; i < tiles.length; i += 2) {
    const x = tiles[i], y = tiles[i + 1], t = at(x, y);
    if (t === 0) {
      for (let k = 0, nk = SPR.ok ? 12 : 26; k < nk; k++) {
        const wx = (x + hash(x, y, 20 + k)) * T, wy = (y + hash(x, y, 60 + k)) * T, sx = isoX(wx, wy), sy = isoY(wx, wy), h = hash(x, y, 100 + k);
        const p = h < .45 ? dark : h < .8 ? mid : light, len = 2.5 + h * 4;
        p.moveTo(sx, sy); p.quadraticCurveTo(sx + (h - .5) * 2, sy - len * .6, sx + (h - .5) * 5, sy - len);
        if (k % 3 === 0) { p.moveTo(sx + 1, sy); p.lineTo(sx + 2 + h * 2, sy - len * .7); }
      }
      const f = hash(x, y, 200);
      if (SPR.ok && SPR.sets.flora) {
        if (f < .3) { const wx = (x + hash(x, y, 201)) * T, wy = (y + hash(x, y, 202)) * T, q = hash(x, y, 205);
          deco.push([f < .11 ? 'flower' + Math.floor(q * 5) : f < .14 ? 'fern0' : f < .155 ? 'mush' + Math.floor(q * 2) : f < .19 ? 'wheat0' : 'grass' + Math.floor(q * 3), isoX(wx, wy), isoY(wx, wy)]); }
        if (hash(x, y, 206) < .22) { const wx = (x + hash(x, y, 207)) * T, wy = (y + hash(x, y, 208)) * T; deco.push(['grass' + Math.floor(hash(x, y, 209) * 3), isoX(wx, wy), isoY(wx, wy)]); }
      } else if (f < .18) { const wx = (x + hash(x, y, 201)) * T, wy = (y + hash(x, y, 202)) * T, sx = isoX(wx, wy), sy = isoY(wx, wy); for (let k = 0; k < 3; k++) { c.fillStyle = ['#f3df72', '#f2a1c6', '#ffffff', '#c9a0f0'][(x + y + k) % 4]; c.beginPath(); c.arc(sx + k * 3 - 3, sy - (k % 2) * 2, 1.3, 0, 7); c.fill(); } }
      else if (f < .26) { const wx = (x + hash(x, y, 203)) * T, wy = (y + hash(x, y, 204)) * T, sx = isoX(wx, wy), sy = isoY(wx, wy); ell(c, sx + 1, sy + 1, 3, 1.4, 'rgba(0,0,0,.25)'); ell(c, sx, sy, 2.6, 1.6, '#8d877b'); ell(c, sx - .6, sy - .5, 1.2, .7, '#b9b3a6'); }
    } else if (t === 2) {
      for (let k = 0; k < 4; k++) { const wx = (x + hash(x, y, 300 + k)) * T, wy = (y + hash(x, y, 310 + k)) * T, sx = isoX(wx, wy), sy = isoY(wx, wy); ripple.moveTo(sx - 5, sy); ripple.quadraticCurveTo(sx, sy - 1.5, sx + 5, sy); }
      for (let k = 0; k < 5; k++) { const wx = (x + hash(x, y, 320 + k)) * T, wy = (y + hash(x, y, 330 + k)) * T; ell(c, isoX(wx, wy), isoY(wx, wy), 1.3, .8, hash(x, y, 340 + k) < .5 ? 'rgba(120,92,55,.5)' : 'rgba(250,236,200,.6)'); }
    } else if (t === 1) {
      for (let k = 0; k < 2; k++) { const wx = (x + hash(x, y, 400 + k)) * T, wy = (y + hash(x, y, 410 + k)) * T, sx = isoX(wx, wy), sy = isoY(wx, wy); c.fillStyle = 'rgba(225,245,255,.25)'; c.fillRect(sx - 5, sy, 10, 1); }
    }
  }
  c.lineCap = 'round'; c.lineWidth = 1;
  const ga = SPR.ok ? .6 : 1;
  c.strokeStyle = `rgba(36,72,22,${.6 * ga})`; c.stroke(dark);
  c.strokeStyle = `rgba(96,140,52,${.55 * ga})`; c.stroke(mid);
  c.strokeStyle = `rgba(176,210,110,${.5 * ga})`; c.stroke(light);
  c.strokeStyle = 'rgba(130,100,60,.28)'; c.stroke(ripple);
  deco.sort((a, b) => a[2] - b[2]);
  for (const [nm, sx, sy] of deco) drawSprItem(nm, sx, sy, c);
  // grano general solo sobre lo pintado
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
  c.fillStyle = c.createPattern(grainCv, 'repeat'); c.fillRect(0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'source-over';
  return cv;
}
function drawTerrain(vx0, vy0, vx1, vy1) {
  frameNo++;
  ctx.drawImage(lowCv, -ISO_OX, 0, ISO_W, ISO_H);
  const nx = Math.ceil(ISO_W / CH), ny = Math.ceil(ISO_H / CH);
  const cx0 = Math.max(0, Math.floor((vx0 + ISO_OX) / CH)), cx1 = Math.min(nx - 1, Math.floor((vx1 + ISO_OX) / CH));
  const cy0 = Math.max(0, Math.floor(vy0 / CH)), cy1 = Math.min(ny - 1, Math.floor(vy1 / CH));
  let budget = chunks.size === 0 ? 99 : 1;
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const key = cx + ',' + cy; let ch = chunks.get(key);
    if (!ch && budget-- > 0) { ch = { cv: renderChunk(cx, cy), used: 0 }; chunks.set(key, ch); }
    if (ch) { ch.used = frameNo; ctx.drawImage(ch.cv, cx * CH - ISO_OX, cy * CH, CH + .75, CH + .75); }
  }
  if (chunks.size > 22) {
    const old = [...chunks.entries()].sort((a, b) => a[1].used - b[1].used);
    for (let i = 0; i < old.length - 16; i++) chunks.delete(old[i][0]);
  }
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
// Era del Imperio: los mismos edificios de piedra, ahora en mármol con tejados de pizarra y remates dorados
const MAT4 = { stone: '#ebe5d6', plaster: '#f6f1e6', tile: '#4f6c8e', wood: '#7a4e2c', dark: '#2a1c10' };
function drawBuildingSprite(g, type, o, era) {
  if (era >= 4 && !D[type].wonder) {
    const save = { ...MAT }; Object.assign(MAT, MAT4);
    try { drawBuildingSprite0(g, type, o, 3); } finally { Object.assign(MAT, save); }
    if (type !== 'granja') { const z = SPR_H[type] * .62, p = P(0, 0, z); g.fillStyle = '#e8c35a'; g.beginPath(); g.arc(p[0], p[1], 2.4, 0, 7); g.fill(); }
    return;
  }
  drawBuildingSprite0(g, type, o, era);
}
function drawBuildingSprite0(g, type, o, era) {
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
  } else if (type === 'mercado') {
    const stone = era >= 3;
    plinth(g, h - 3, stone ? '#c2b8a2' : '#a68559', stone ? 4 : 2);
    const z0 = stone ? 4 : 2;
    if (stone) { // pórtico al fondo
      const b = { x0: -h + 8, y0: -h + 8, x1: h - 8, y1: -h + 20 };
      box(g, b, z0, 34, MAT.plaster, false); courses(g, b, z0, 34, 6, 'rgba(90,80,60,.3)', 12);
      for (let i = 0; i < 6; i++) column(g, b.x0 + 3 + i * (b.x1 - b.x0 - 6) / 5, b.y1 + 6, z0, 32, MAT.plaster);
      const r = { x0: b.x0 - 2, y0: b.y0, x1: b.x1 + 2, y1: b.y1 + 9 };
      box(g, r, 32, 36, MAT.plaster, false); fq(g, r, 'S', 0, r.x1 - r.x0, 32, 34, COL[o]);
      gable(g, r, 36, 11, 3, MAT.tile, MAT.plaster, 14);
    }
    box(g, { x0: -8, y0: -30, x1: 4, y1: -20 }, z0, z0 + 9, '#9a6a3a'); planks(g, { x0: -8, y0: -30, x1: 4, y1: -20 }, z0, z0 + 9, 4, 'rgba(60,35,15,.4)');
    for (const [x, y] of [[-34, -12], [-29, -18], [-36, -2], [-30, -6]]) { const q = P(x, y, z0); ell(g, q[0], q[1] - 4, 3, 4.6, '#b4693c'); ell(g, q[0] - 1, q[1] - 5, 1, 2.5, 'rgba(255,220,180,.3)'); ell(g, q[0], q[1] - 9, 1.6, 1, '#6a3418'); }
    const stall = (x, y, c1, c2) => {
      const b = { x0: x - 10, y0: y - 7, x1: x + 10, y1: y + 7 };
      for (const [px, py] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) { const a = P(px, py, z0), c = P(px, py, z0 + 19); g.fillStyle = MAT.wood; g.fillRect(a[0] - 1.2, c[1], 2.4, a[1] - c[1]); }
      const cb = { x0: b.x0 + 1, y0: b.y0 + 4, x1: b.x1 - 1, y1: b.y1 - 1 }; box(g, cb, z0, z0 + 8, '#8a5f36');
      for (let i = 0; i < 5; i++) { const q = P(cb.x0 + 3 + i * 3.6, (cb.y0 + cb.y1) / 2, z0 + 9); ell(g, q[0], q[1], 2.1, 1.3, ['#c8323f', '#e0b43a', '#7a9a3a', '#d87a2a', '#e8dcc0'][(i + Math.abs(x)) % 5]); }
      gable(g, b, z0 + 19, 6, 2, c1, c2, 6);
    };
    stall(-15, 12, COL[o], DARK[o]); stall(17, -8, '#e8dcc0', '#cbbd9c'); stall(18, 20, COL[o], DARK[o]);
    banner(g, ...P(-h + 6, h - 6, z0), 40, o, true);
  } else if (type === 'templo') {
    for (let i = 0; i < 3; i++) { const k = 2 + i * 4, b = { x0: -h + k, y0: -h + k, x1: h - k, y1: h - k }; box(g, b, i * 4, i * 4 + 4, MAT.stone); }
    const b = { x0: -h + 18, y0: -h + 16, x1: h - 18, y1: h - 20 }, zt = 12;
    box(g, b, zt, 42, MAT.plaster, false); courses(g, b, zt, 42, 6, 'rgba(90,80,60,.25)', 12);
    fq(g, b, 'S', (b.x1 - b.x0) / 2 - 6, (b.x1 - b.x0) / 2 + 6, zt, 32, MAT.dark);
    const cols = [];
    for (let i = 0; i < 6; i++) cols.push([b.x0 - 4 + i * (b.x1 - b.x0 + 12) / 5, b.y1 + 8]);
    for (let i = 0; i < 4; i++) cols.push([b.x1 + 8, b.y0 - 2 + i * (b.y1 - b.y0 + 6) / 4]);
    cols.sort((a, c) => a[0] + a[1] - c[0] - c[1]).forEach(([x, y]) => column(g, x, y, zt, 40, MAT.plaster));
    const r = { x0: b.x0 - 6, y0: b.y0 - 2, x1: b.x1 + 10, y1: b.y1 + 10 };
    box(g, r, 40, 45, MAT.plaster, false); fq(g, r, 'S', 0, r.x1 - r.x0, 40, 42.5, COL[o]); fq(g, r, 'E', 0, r.y1 - r.y0, 40, 42.5, DARK[o]);
    gable(g, r, 45, 15, 3, MAT.tile, MAT.plaster, 12);
    const al = P(-h + 12, h - 12, 12); box(g, { x0: -h + 7, y0: h - 17, x1: -h + 17, y1: h - 7 }, 8, 16, MAT.stone);
    ell(g, al[0], al[1] - 7, 4, 2, '#5a4030'); ell(g, al[0], al[1] - 10, 3, 4, '#f08a2a'); ell(g, al[0], al[1] - 12, 1.6, 2.6, '#ffe08a');
    banner(g, ...P(h - 6, -h + 6, 12), 34, o, true);
  } else if (type === 'maravilla') {
    for (let i = 0; i < 4; i++) {
      const k = 3 + i * 10, b = { x0: -h + k, y0: -h + k, x1: h - k, y1: h - k }, z0 = i * 17, z1 = z0 + 17, w = b.x1 - b.x0, d = b.y1 - b.y0;
      box(g, b, z0, z1, MAT.stone, i === 3 ? undefined : false); courses(g, b, z0, z1, 5.5, 'rgba(90,80,60,.32)', 12);
      fq(g, b, 'S', 0, w, z1 - 3, z1, COL[o]); fq(g, b, 'E', 0, d, z1 - 3, z1, DARK[o]);
      fq(g, b, 'S', w / 2 - 9, w / 2 + 9, z0, z1 - 3, '#ddd3bd');
      g.strokeStyle = 'rgba(80,65,45,.45)'; g.lineWidth = .8; g.beginPath();
      for (let z = z0 + 2.5; z < z1 - 3; z += 2.5) { const a = P(b.x0 + w / 2 - 9, b.y1, z), c = P(b.x0 + w / 2 + 9, b.y1, z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
      g.stroke();
      if (i < 3) { const t = { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }; poly(g, [P(t.x0, t.y0, z1), P(t.x1, t.y0, z1), P(t.x1, t.y1, z1), P(t.x0, t.y1, z1)], shade(MAT.stone, .18)); }
    }
    const tb = { x0: -18, y0: -18, x1: 18, y1: 18 }, zt = 68;
    box(g, tb, zt, zt + 24, '#efe6cf', false); fq(g, tb, 'S', 12, 24, zt, zt + 16, MAT.dark);
    const cols = [];
    for (let i = 0; i < 5; i++) { cols.push([tb.x0 - 3 + i * (tb.x1 - tb.x0 + 6) / 4, tb.y1 + 5]); cols.push([tb.x1 + 5, tb.y0 - 3 + i * (tb.y1 - tb.y0 + 6) / 4]); }
    cols.sort((a, c) => a[0] + a[1] - c[0] - c[1]).forEach(([x, y]) => column(g, x, y, zt, zt + 24, '#f4ecd6'));
    const rb = { x0: tb.x0 - 5, y0: tb.y0 - 5, x1: tb.x1 + 8, y1: tb.y1 + 8 };
    box(g, rb, zt + 24, zt + 29, '#e8c35a', false); fq(g, rb, 'S', 0, rb.x1 - rb.x0, zt + 24, zt + 26, COL[o]);
    hip(g, rb, zt + 29, 26, 2, '#d9a93c');
    const tp = P(0, 0, zt + 55); g.strokeStyle = '#a07a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(tp[0], tp[1]); g.lineTo(tp[0], tp[1] - 12); g.stroke();
    ell(g, tp[0], tp[1] - 14, 4, 4, '#ffd76a'); ell(g, tp[0] - 1.2, tp[1] - 15.2, 1.5, 1.5, '#fff6c8');
    for (const [x, y] of [[-h + 5, h - 5], [h - 5, -h + 5], [h - 5, h - 5]]) banner(g, ...P(x, y, 0), 46, o, true);
  }
}
function line3g(g, x0, y0, x1, y1, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

const spriteCache = new Map();
function sprite(key, w, h, ox, oy, fn) {
  let s = spriteCache.get(key);
  if (!s) {
    const c = document.createElement('canvas'), k = 2; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d'); g.scale(k, k); g.translate(ox, oy); fn(g);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grainCv, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
    s = { c, w, h, ox, oy }; spriteCache.set(key, s);
  }
  return s;
}
const SPR_H = { hogar: 140, choza: 70, almacen: 64, cuartel: 84, atalaya: 112, granja: 10, mercado: 70, templo: 92, maravilla: 175 };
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
function floraName(e, frac) {
  if (e.type === 'arbol') {
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inb(e.tx + dx, e.ty + dy) && G.ter[(e.ty + dy) * MW + e.tx + dx] !== 0) || G.ter[e.ty * MW + e.tx] === 2;
    if (near) return 'palm' + (e.v % 2);
    const zone = Math.sin(e.tx * .19 + 1.3) + Math.cos(e.ty * .23 - .7) + Math.sin((e.tx + e.ty) * .11);
    const h = (e.id * 2654435761 >>> 0) % 1000 / 1000;
    if (zone > .9) return 'pine' + (e.v % 4);
    if (h < .12) return 'birch' + (e.v % 2);
    return 'tree' + ((e.v + e.tx) % 5);
  }
  if (e.type === 'arbusto') return 'bush' + (e.v % 2) + '_' + (frac > .66 ? 3 : frac > .33 ? 2 : 1);
  return 'rocks' + (e.v % 2);
}
// --- personas con esqueleto y animación procedural
const SKIN = ['#e6bb94', '#d2a074', '#b27c52', '#8e5c38'], HAIR = ['#2a1a10', '#4a2e18', '#6e4222', '#17110c', '#8a5a2e'];
function looks(u) {
  if (!u.lk) {
    const h = Math.imul(u.id + 7, 2654435761) >>> 0;
    u.lk = { skin: SKIN[h % 4], hair: HAIR[(h >>> 3) % 5], fem: u.type === 'recolector' && (h >>> 7) % 3 === 0, beard: (h >>> 9) % 3 === 0, hat: (h >>> 11) % 3 === 0, seed: (h >>> 13) % 100 / 10 };
  }
  return u.lk;
}
function limb(c, a, b, d, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); }
const lerp = (a, b, k) => a + (b - a) * k, easeIO = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
const ACT = { chop: 1.1, mine: 1.25, hoe: 1.2, hammer: .55, pick: .9 };
// ángulo del brazo de trabajo (0 = colgando, PI/2 = al frente, PI = sobre la cabeza)
function workAngle(act, t) {
  const cyc = ACT[act] || 1, k = (t % cyc) / cyc;
  if (act === 'hammer') return k < .6 ? lerp(.9, 2.5, easeIO(k / .6)) : lerp(2.5, .9, (k - .6) / .4);
  const top = act === 'hoe' ? 2.3 : 3.0, hit = act === 'hoe' ? 1.0 : 1.15;
  if (k < .55) return lerp(.5, top, easeIO(k / .55));
  if (k < .68) return lerp(top, hit, (k - .55) / .13);
  return lerp(hit, .5, easeIO((k - .68) / .32));
}
function drawTool(c, kind, hand, a, dx, era) {
  const vx = Math.sin(a) * dx, vy = -Math.cos(a) * -1; // continúa la dirección del brazo
  const ux = Math.sin(a) * (dx >= 0 ? 1 : -1), uy = Math.cos(a);
  const L = kind === 'hoe' ? 12 : kind === 'hammer' ? 7 : 10;
  const ex = hand[0] + ux * L * .9 - ux * 2, ey = hand[1] + uy * L * .9;
  c.lineCap = 'round';
  c.strokeStyle = '#6b4626'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hand[0] - ux * 2, hand[1] - uy * 2); c.lineTo(ex, ey); c.stroke();
  const px = -uy * (dx >= 0 ? 1 : -1), py = ux * (dx >= 0 ? 1 : -1); // perpendicular
  const metal = era >= 2 ? '#c9ccd2' : '#8c8f95';
  if (kind === 'axe') { c.fillStyle = metal; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + px * 4 - ux * 1.5, ey + py * 4 - uy * 1.5); c.lineTo(ex + px * 4.5 + ux * 2.5, ey + py * 4.5 + uy * 2.5); c.lineTo(ex + ux * 1, ey + uy * 1); c.fill(); c.strokeStyle = '#eef'; c.lineWidth = .6; c.beginPath(); c.moveTo(ex + px * 4 - ux * 1.5, ey + py * 4 - uy * 1.5); c.lineTo(ex + px * 4.5 + ux * 2.5, ey + py * 4.5 + uy * 2.5); c.stroke(); }
  else if (kind === 'pick') { c.strokeStyle = metal; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ex - px * 4.5 - ux * 1.5, ey - py * 4.5 - uy * 1.5); c.quadraticCurveTo(ex + ux * 1.2, ey + uy * 1.2, ex + px * 4.5 - ux * 1.5, ey + py * 4.5 - uy * 1.5); c.stroke(); }
  else if (kind === 'hoe') { c.fillStyle = metal; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + px * 3.5, ey + py * 3.5); c.lineTo(ex + px * 3.5 - ux * 3, ey + py * 3.5 - uy * 3); c.lineTo(ex - ux * 1, ey - uy * 1); c.fill(); }
  else if (kind === 'hammer') { c.fillStyle = '#7d6a55'; c.save(); c.translate(ex, ey); c.rotate(Math.atan2(uy, ux)); c.fillRect(-1.5, -3, 3.5, 6); c.restore(); }
}
// s: {lk, o, era, type, dx, dy, walk, moving, act, actT, carry, carryRes, t, mounted, atk, cd}
function drawPerson(c, s) {
  const lk = s.lk, o = s.o, dx = s.dx, dy = s.dy, fx = dx >= 0 ? 1 : -1;
  const back = dy < -.3, prof = Math.abs(dx) > .55;
  const mv = s.moving, ph = s.walk;
  const bob = mv ? -Math.abs(Math.cos(ph)) * 1.3 + .6 : Math.sin(s.t * 1.8 + lk.seed) * .25;
  let bend = 0; if (s.act === 'pick') bend = 3; else if (s.act === 'hoe' || s.act === 'mine') bend = 1.2; else if (s.act === 'chop') bend = .6;
  const lean = (mv ? 1.1 : 0) + bend * .7;
  const hipY = -12.5 + bob, shY = -21.5 + bob + bend * .4, headY = -26.5 + bob + bend;
  const hx = 0, sx = dx * lean, hdx = dx * (lean + bend * .3);
  const skin = lk.skin, skinD = shade(skin, -.18);
  const mil = D[s.type].military, era = s.era;
  const tunic = s.type === 'recolector' ? (lk.fem ? shade(COL[o], .15) : COL[o]) : COL[o];
  const tunicD = shade(tunic, -.35);
  const hipSpread = prof ? .6 : 1.9, shSpread = prof ? 1.6 : 3.9;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // --- piernas
  if (!s.mounted) {
    const legs = [];
    for (const k of [0, 1]) {
      const p = ph + k * Math.PI, sw = mv ? Math.sin(p) : 0, lift = mv ? Math.max(0, Math.cos(p)) * 2.2 : 0;
      const side = (k ? 1 : -1) * (prof ? fx * -1 : 1);
      const hip = [hx + side * hipSpread + dx * .4, hipY];
      const foot = [hip[0] + sw * dx * 5 + (prof ? 0 : side * .5), sw * dy * 2.4 - lift];
      const knee = [(hip[0] + foot[0]) / 2 + dx * (1.2 + lift * .6), (hip[1] + foot[1]) / 2 - lift * .3];
      legs.push({ hip, knee, foot, far: prof ? k === 1 : false });
    }
    legs.sort((a, b) => (b.far ? 1 : 0) - (a.far ? 1 : 0));
    for (const L of legs) {
      limb(c, L.hip, L.knee, L.foot, L.far ? skinD : skin, 2.3);
      if (mil && era >= 2) limb(c, [L.knee[0], L.knee[1] + .5], [L.knee[0] * .5 + L.foot[0] * .5, (L.knee[1] + L.foot[1]) / 2], [L.foot[0], L.foot[1] - 1.5], '#b8893a', 2.4);
      ell(c, L.foot[0] + dx * 1, L.foot[1] + .2, 1.9, 1, '#3a2614');
    }
  }
  // --- brazos: ángulos
  let aTool = mv ? Math.sin(ph) * .65 : .15, aOff = mv ? -Math.sin(ph) * .65 : .1, ext = 1;
  if (s.act && ACT[s.act]) aTool = workAngle(s.act, s.actT);
  if (s.act === 'pick') { aTool = 1.15 + Math.sin(s.actT * 7) * .3; aOff = 1.0 + Math.sin(s.actT * 7 + 2) * .3; }
  if (s.act === 'thrust') { const k = (s.actT % s.cd) / s.cd; aTool = 1.5; ext = k < .18 ? 1 + k / .18 * .5 : k < .4 ? 1.5 - (k - .18) / .22 * .5 : 1; }
  if (s.act === 'sling') aTool = 2.9;
  if (s.type === 'lancero' && !s.act) aTool = mv ? .35 + Math.sin(ph) * .2 : .3;
  if (s.type === 'lancero') aOff = .9; // escudo al frente
  if (s.carry && !s.act) { if (s.carryRes === 'wood') aOff = 2.7; else if (s.carryRes === 'stone') { aOff = 1.0; aTool = 1.0; } }
  const shT = [sx + (prof ? fx * .5 : fx * shSpread), shY + 1], shO = [sx - (prof ? fx * .8 : fx * shSpread), shY + 1];
  const armPts = (sh, a, len) => {
    const h = [sh[0] + Math.sin(a) * len * dx + (prof ? 0 : Math.sin(a) * len * .25 * (sh === shT ? fx : -fx)), sh[1] + Math.cos(a) * len + Math.sin(a) * len * dy * .45];
    const m = [(sh[0] + h[0]) / 2, (sh[1] + h[1]) / 2], vx = h[0] - sh[0], vy = h[1] - sh[1];
    return { sh, el: [m[0] - vy * .18 * fx, m[1] + vx * .18 * fx + .8], h };
  };
  const armT = armPts(shT, aTool, 7.5 * ext), armO = armPts(shO, aOff, 7.2);
  const sleeve = mil ? (era >= 2 ? '#8a6a3a' : tunicD) : tunic;
  const drawArm = (A, far) => { limb(c, A.sh, A.el, A.h, far ? skinD : skin, 2.1); limb(c, A.sh, [A.sh[0] * .55 + A.el[0] * .45, A.sh[1] * .55 + A.el[1] * .45], [A.sh[0] * .5 + A.el[0] * .5, A.sh[1] * .5 + A.el[1] * .5], far ? shade(sleeve, -.2) : sleeve, 2.8); ell(c, A.h[0], A.h[1], 1.3, 1.3, far ? skinD : skin); };
  // objetos detrás del cuerpo
  const toolKind = s.type === 'recolector' ? ({ chop: 'axe', mine: 'pick', hoe: 'hoe', hammer: 'hammer' }[s.act] || null) : null;
  if (back) { drawArm(armT, false); if (toolKind) drawTool(c, toolKind, armT.h, aTool, dx, era); }
  else drawArm(armO, true);
  if (s.type === 'lancero' && back) drawShield(c, armO.h, o, era, true);
  // cabello largo por detrás
  if (lk.fem && !back) { c.fillStyle = lk.hair; c.beginPath(); c.ellipse(hdx - fx * 1.2, headY + 3, 3.4, 5, 0, 0, 7); c.fill(); }
  // --- torso (túnica)
  const hem = hipY + (lk.fem ? 6 : 3.2), wHem = lk.fem ? 6.2 : 5.4;
  c.fillStyle = tunic; c.beginPath();
  c.moveTo(sx - 4.1, shY); c.lineTo(sx + 4.1, shY);
  c.quadraticCurveTo(hx + 5.4, hipY - 2, hx + wHem, hem); c.lineTo(hx - wHem, hem);
  c.quadraticCurveTo(hx - 5.4, hipY - 2, sx - 4.1, shY); c.fill();
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.moveTo(sx + 1, shY); c.lineTo(sx + 4.1, shY); c.quadraticCurveTo(hx + 5.4, hipY - 2, hx + wHem, hem); c.lineTo(hx + 1.5, hem); c.fill();
  c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(sx - 4.1, shY); c.lineTo(sx - 2, shY); c.lineTo(hx - 3, hem); c.lineTo(hx - wHem, hem); c.fill();
  c.strokeStyle = tunicD; c.lineWidth = .7; c.beginPath(); c.moveTo(hx - 2, hipY + .5); c.lineTo(hx - 2.6, hem - .3); c.moveTo(hx + 1.5, hipY + .5); c.lineTo(hx + 2, hem - .3); c.stroke();
  // armadura según la era
  if (mil) {
    const ac = era >= 2 ? '#b8893a' : '#7a5232';
    c.fillStyle = ac; c.beginPath(); c.moveTo(sx - 4.2, shY - .3); c.lineTo(sx + 4.2, shY - .3); c.lineTo(hx + 4.4, hipY - .5); c.lineTo(hx - 4.4, hipY - .5); c.fill();
    c.strokeStyle = shade(ac, -.35); c.lineWidth = .6; c.beginPath();
    for (let i = 1; i < 4; i++) { const yy = shY + (hipY - shY) * i / 4; c.moveTo(hx - 4.2, yy); c.lineTo(hx + 4.2, yy); } c.stroke();
    if (era >= 2) { c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(sx - 3.5, shY + .5, 2, hipY - shY - 1.5); }
  }
  c.fillStyle = '#5a3a1c'; c.fillRect(hx - 5, hipY - 1.6, 10, 1.7);
  c.fillStyle = '#d9b45a'; c.fillRect(hx + fx * 1 - .8, hipY - 1.7, 1.6, 1.9);
  if (s.type === 'recolector' && s.carry && s.carryRes === 'food') { ell(c, hx - fx * 5, hipY + 1, 3.2, 2.6, '#9b7a45'); ell(c, hx - fx * 5, hipY - .8, 3, 1.2, '#c8323f'); c.strokeStyle = '#7a5a30'; c.lineWidth = .6; c.beginPath(); c.moveTo(hx - fx * 8, hipY); c.lineTo(hx - fx * 2, hipY + 2); c.stroke(); }
  // cuello y cabeza
  c.fillStyle = skinD; c.fillRect(hdx - 1.1, shY - 2.2, 2.2, 2.6);
  ell(c, hdx, headY, 3.5, 3.8, skin);
  if (back) { // nuca y cabello
    c.fillStyle = lk.hair; c.beginPath(); c.ellipse(hdx, headY - .3, 3.6, 3.9, 0, 0, 7); c.fill();
    if (lk.fem) { c.beginPath(); c.ellipse(hdx, headY + 3.5, 3, 4.5, 0, 0, 7); c.fill(); }
  } else {
    c.fillStyle = lk.hair; c.beginPath(); c.ellipse(hdx - fx * (prof ? 1 : 0), headY - 1.6, 3.7, 2.5, 0, Math.PI, 0); c.fill();
    if (prof) { c.beginPath(); c.ellipse(hdx - fx * 2, headY - .5, 1.9, 3, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,230,200,.35)'; c.beginPath(); c.arc(hdx - 1.2, headY - .2, 1.3, 0, 7); c.fill();
    c.fillStyle = '#1e140c';
    if (prof) { c.fillRect(hdx + fx * 1.8 - .45, headY - .6, .9, .9); c.fillStyle = skin; c.beginPath(); c.moveTo(hdx + fx * 3.3, headY - .6); c.lineTo(hdx + fx * 4.3, headY + .8); c.lineTo(hdx + fx * 3.2, headY + 1); c.fill(); }
    else { c.fillRect(hdx - 1.5, headY - .5, .9, .9); c.fillRect(hdx + .7, headY - .5, .9, .9); c.fillStyle = skinD; c.fillRect(hdx - .3, headY + .6, .7, .9); }
    if (lk.beard && !lk.fem) { c.fillStyle = shade(lk.hair, .1); c.beginPath(); c.ellipse(hdx + fx * (prof ? 1.2 : 0), headY + 2.3, prof ? 2 : 2.6, 1.7, 0, 0, Math.PI); c.fill(); }
  }
  // tocados
  if (s.type === 'recolector') {
    if (lk.hat) { ell(c, hdx, headY - 2.6, 5.6, 1.9, '#c9a45a'); ell(c, hdx, headY - 3.6, 2.9, 2.1, '#d8b66a'); c.strokeStyle = '#9b7a35'; c.lineWidth = .6; c.beginPath(); c.ellipse(hdx, headY - 2.6, 5.6, 1.9, 0, 0, 7); c.stroke(); }
    else { c.fillStyle = COL[o]; c.fillRect(hdx - 3.6, headY - 2.4, 7.2, 1.2); }
  } else if (s.type === 'hondero') { c.fillStyle = COL[o]; c.fillRect(hdx - 3.6, headY - 2.4, 7.2, 1.4); c.fillRect(hdx - fx * 3.6, headY - 2, 1, 4); }
  else if (s.type === 'lancero' || s.type === 'jinete') {
    const hc = era >= 2 ? '#c49a42' : '#6e4a2c';
    c.fillStyle = hc; c.beginPath(); c.ellipse(hdx, headY - 1.3, 3.9, 3.2, 0, Math.PI, 0); c.fill(); c.fillRect(hdx - 3.9, headY - 1.4, 7.8, 1.2);
    if (era >= 2 && !back) { c.fillRect(hdx + fx * 2.4 - .8, headY - 1, 1.6, 3.4); }
    c.fillStyle = 'rgba(255,245,210,.45)'; c.beginPath(); c.ellipse(hdx - 1.2, headY - 2.6, 1.4, .9, 0, 0, 7); c.fill();
    if (era >= 3) { c.fillStyle = COL[o]; c.beginPath(); c.moveTo(hdx - fx * 3, headY - 3.5); c.quadraticCurveTo(hdx, headY - 8, hdx + fx * 3.5, headY - 4.2); c.quadraticCurveTo(hdx, headY - 5.5, hdx - fx * 3, headY - 3.5); c.fill(); }
  }
  // carga sobre el hombro
  if (s.carry && !s.act) {
    if (s.carryRes === 'wood') { c.save(); c.translate(hdx - fx * 1, shY - 2.5); c.rotate(fx * -.35); c.fillStyle = '#7a4c24'; c.fillRect(-7, -1.6, 14, 3.2); ell(c, fx * 7, 0, 1.6, 1.6, '#d9b07a'); c.restore(); }
    else if (s.carryRes === 'stone') { ell(c, sx + fx * 2.5, shY + 4, 3.6, 2.8, '#8f9299'); ell(c, sx + fx * 2, shY + 3, 1.8, 1.2, '#b3b6bd'); }
  }
  // brazo cercano y su herramienta
  if (!back) {
    if (s.type === 'lancero') drawShield(c, armO.h, o, era, false);
    if (toolKind && aTool > 1.6) { drawTool(c, toolKind, armT.h, aTool, dx, era); drawArm(armT, false); }
    else { drawArm(armT, false); if (toolKind) drawTool(c, toolKind, armT.h, aTool, dx, era); }
  } else drawArm(armO, true);
  // armas
  if (s.type === 'lancero' || s.type === 'jinete') {
    const h = armT.h, thrust = s.act === 'thrust';
    const ux = thrust ? dx : fx * .12, uy = thrust ? dy * .5 : -1, nrm = hyp(ux, uy) || 1, vx = ux / nrm, vy = uy / nrm;
    const tail = [h[0] - vx * 8, h[1] - vy * 8], tip = [h[0] + vx * 17, h[1] + vy * 17];
    c.strokeStyle = '#6b4626'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(tail[0], tail[1]); c.lineTo(tip[0], tip[1]); c.stroke();
    c.fillStyle = era >= 2 ? '#d8a64a' : '#c4c7cc'; c.beginPath(); c.moveTo(tip[0] - vy * 1.6, tip[1] + vx * 1.6); c.lineTo(tip[0] + vx * 5, tip[1] + vy * 5); c.lineTo(tip[0] + vy * 1.6, tip[1] - vx * 1.6); c.fill();
  } else if (s.type === 'hondero') {
    const h = armT.h;
    if (s.act === 'sling') { const a = s.t * 16, r = 5; c.strokeStyle = '#d8c79a'; c.lineWidth = .8; c.beginPath(); c.moveTo(h[0], h[1]); c.lineTo(h[0] + Math.cos(a) * r, h[1] - 3 + Math.sin(a) * r * .5); c.stroke(); ell(c, h[0] + Math.cos(a) * r, h[1] - 3 + Math.sin(a) * r * .5, 1.3, 1.3, '#77736b'); }
    else { c.strokeStyle = '#d8c79a'; c.lineWidth = .8; c.beginPath(); c.moveTo(h[0], h[1]); c.quadraticCurveTo(h[0] + fx, h[1] + 3, h[0] + fx * .5, h[1] + 5); c.stroke(); }
    ell(c, hx - fx * 4.5, hipY + .5, 2.2, 2.6, '#9b7a45');
  }
}
function drawShield(c, h, o, era, back) {
  const cx = h[0], cy = h[1] - 2;
  c.fillStyle = back ? shade(DARK[o], -.2) : DARK[o]; c.beginPath(); c.ellipse(cx, cy, 4.3, 5.4, 0, 0, 7); c.fill();
  if (!back) {
    c.fillStyle = COL[o]; c.beginPath(); c.ellipse(cx - .4, cy - .3, 3.5, 4.6, 0, 0, 7); c.fill();
    c.strokeStyle = era >= 2 ? '#c49a42' : '#5a3a1c'; c.lineWidth = .9; c.beginPath(); c.ellipse(cx, cy, 4.3, 5.4, 0, 0, 7); c.stroke();
    ell(c, cx - .4, cy - .3, 1.2, 1.2, era >= 2 ? '#e9c46a' : '#8a6a3a');
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(cx - 1.6, cy - 1.8, 1.4, 2, -.4, 0, 7); c.fill();
  }
}
function drawHorse(c, s) {
  const fx = s.dx >= 0 ? 1 : -1, ph = s.walk, mv = s.moving;
  c.save(); c.scale(fx, 1);
  const bob = mv ? Math.sin(ph * 2) * .8 : 0;
  // patas (pares diagonales)
  const legs = [[-7, 0, 1], [-4.5, Math.PI, 0], [6, Math.PI, 1], [8.5, 0, 0]];
  for (const [x, off, far] of legs) {
    const p = ph + off, sw = mv ? Math.sin(p) : 0, lift = mv ? Math.max(0, Math.cos(p)) * 2.5 : 0;
    const top = [x, -9 + bob], foot = [x + sw * 3.2, -lift * .6], knee = [x + sw * 1.5 + (x > 0 ? -1 : 1) * lift * .4, -4.5 - lift * .5];
    limb(c, top, knee, foot, far ? '#4a2c14' : '#6e4220', 2.3);
    ell(c, foot[0], foot[1], 1.4, .8, '#221408');
  }
  // cuerpo con sombreado
  ell(c, 1, -11 + bob, 10.5, 5, '#7a4a24'); ell(c, 0, -12.5 + bob, 9, 3, '#91603a'); ell(c, -1, -13.5 + bob, 6, 1.4, 'rgba(255,220,180,.25)');
  // cola
  const tw = Math.sin(s.t * 3) * .5;
  c.strokeStyle = '#2a1a0e'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-9.5, -12 + bob); c.quadraticCurveTo(-13 + tw, -9, -12 + tw * 2, -4); c.stroke();
  // cuello y cabeza
  const nb = mv ? Math.sin(ph * 2 + 1) * 1 : Math.sin(s.t) * .3;
  c.fillStyle = '#7a4a24'; c.beginPath(); c.moveTo(6, -14 + bob); c.lineTo(11, -21 + nb); c.lineTo(14, -19 + nb); c.lineTo(10, -10 + bob); c.fill();
  c.save(); c.translate(13, -20 + nb); c.rotate(.5); ell(c, 2, 0, 4.2, 2.2, '#7a4a24'); ell(c, 5, .5, 1.6, 1.5, '#5a3418'); c.restore();
  ell(c, 13.2, -21 + nb, .6, .6, '#111');
  c.fillStyle = '#2a1a0e'; c.beginPath(); c.moveTo(6.5, -14.5 + bob); c.lineTo(11, -22 + nb); c.lineTo(12, -21 + nb); c.lineTo(8, -13 + bob); c.fill();
  // manta con color del clan
  c.fillStyle = COL[s.o]; c.fillRect(-4.5, -15 + bob, 9, 5.5); c.fillStyle = '#e9c46a'; c.fillRect(-4.5, -10.2 + bob, 9, .9);
  c.restore();
  return bob;
}
// ---------------------------------------------------------------- sprites 3D pre-renderizados (modelos CC0 de Quaternius renderizados con Blender)
const SPR = { sets: {}, pending: 0, ok: false, failed: false };
function sprLoad() {
  const data = window.SPRDATA; if (!data) return;
  const img = f => { const im = new Image(); SPR.pending++; im.onload = () => { if (--SPR.pending === 0) sprReady(); }; im.onerror = () => { SPR.failed = true; if (--SPR.pending === 0) sprReady(); }; im.src = 'spr/' + f; return im; };
  for (const [name, d] of Object.entries(data)) SPR.sets[name] = { d, img: d.files.map(img), team: (d.team || []).map(fs => fs.map(img)) };
}
function sprReady() { SPR.ok = !SPR.failed; if (SPR.ok) chunks.clear(); }
// dirección en pantalla -> índice 0..7 (0 = +x del mundo, abajo a la derecha; sentido horario en pantalla)
function dirIndex(sx, sy) { const wx = sy + sx / 2, wy = sy - sx / 2; return ((Math.round(Math.atan2(wy, wx) / (Math.PI / 4)) % 8) + 8) % 8; }
const MIRROR = [[2, 1], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [4, 1], [3, 1]];
// dibuja el cuadro fi de una animación; x,y = punto de apoyo en coordenadas iso
function drawSprFrame(S, anim, dir, fi, x, y, team) {
  const A = S.d.anims[anim]; if (!A) return false;
  let sd = dir, flip = 0; if (!A.f[dir]) [sd, flip] = MIRROR[dir];
  const fl = A.f[sd]; if (!fl) return false;
  const i = ((fi % A.n) + A.n) % A.n, fr = fl[i]; if (!fr) return false;
  const K = S.d.K, im = S.img[fr[0]];
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, fr[1], fr[2], fr[3], fr[4], -fr[5] / K, -fr[6] / K, fr[3] / K, fr[4] / K);
  const o = A.o && A.o[sd] && A.o[sd][i];
  if (o && team >= 0 && S.team[team]) ctx.drawImage(S.team[team][o[0]], o[1], o[2], o[3], o[4], (o[5] - fr[5]) / K, (o[6] - fr[6]) / K, o[3] / K, o[4] / K);
  ctx.restore(); return true;
}
function drawSprItem(name, x, y, g = ctx) {
  const S = SPR.sets.flora; if (!S) return false;
  const it = S.d.items[name]; if (!it) return false;
  const K = S.d.K; g.drawImage(S.img[it[0]], it[1], it[2], it[3], it[4], x - it[5] / K, y - it[6] / K, it[3] / K, it[4] / K);
  return true;
}
const STRIDE = { recolector: 23, lancero: 23, hondero: 23, jinete: 52, catapulta: 30, oveja: 14, jabali: 15, lobo: 22 };
const PEAK = { man: .38, fem: .38, lancero_e1: .3, lancero_e2: .3, hondero: .62, jinete: .3, catapulta: .45 };
function unitSetName(u) {
  if (u.type === 'recolector') return looks(u).fem ? 'fem' : 'man';
  if (u.type === 'lancero') return G.era[u.owner] >= 2 ? 'lancero_e2' : 'lancero_e1';
  return u.type;
}
function drawUnitSpr(u) {
  const name = unitSetName(u), S = SPR.sets[name]; if (!S || !SPR.ok) return false;
  const A = S.d.anims; let anim = 'idle', k = 0;
  if (u.act && ACT[u.act] && A[u.act]) { anim = u.act; k = (u.actT % ACT[u.act]) / ACT[u.act]; }
  else if ((u.act === 'thrust' || u.act === 'sling') && A.attack) { const cd = D[u.type].cd; anim = 'attack'; k = ((u.actT % cd) / cd + (PEAK[name] || 0)) % 1; }
  else if (u.moving) { anim = u.carry && A['walk_' + u.carryRes] ? 'walk_' + u.carryRes : 'walk'; k = ((u.walkD || 0) / (STRIDE[u.type] || 23)) % 1; }
  else { k = (G.t * .3 + looks(u).seed * .37) % 1; }
  const n = A[anim].n, dir = dirIndex(u.sdx, u.sdy);
  return drawSprFrame(S, anim, dir, Math.floor(k * n), isoX(u.x, u.y), isoY(u.x, u.y), u.owner);
}
function drawUnit(u) {
  if (SPR.ok) {
    ctx.save();
    const big = u.type === 'jinete' || u.type === 'catapulta';
    ell(ctx, isoX(u.x, u.y) + 1, isoY(u.x, u.y) + .5, big ? 13 : 7, big ? 4.5 : 3, 'rgba(0,0,0,.28)');
    if (u.hitT > 0) ctx.globalAlpha = .55 + Math.sin(G.t * 60) * .2;
    const ok = drawUnitSpr(u);
    ctx.restore();
    if (ok) return;
  }
  if (u.type === 'catapulta') { // figura simple si faltan los sprites
    ctx.save(); ctx.translate(isoX(u.x, u.y), isoY(u.x, u.y)); ell(ctx, 0, 0, 13, 4.5, 'rgba(0,0,0,.3)');
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-11, -9, 22, 6); ctx.fillStyle = '#4e3218'; ell(ctx, -8, -3, 3.5, 3.5, '#4e3218'); ell(ctx, 8, -3, 3.5, 3.5, '#4e3218');
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(8, -24); ctx.stroke(); ctx.fillStyle = COL[u.owner]; ctx.fillRect(-4, -14, 8, 5);
    ctx.restore(); return;
  }
  const lk = looks(u), era = G.era[u.owner];
  const n = hyp(u.sdx, u.sdy) || 1;
  const s = { lk, o: u.owner, era, type: u.type, dx: u.sdx / n, dy: u.sdy / n, walk: u.anim, moving: u.moving, act: u.act, actT: u.actT || 0,
    carry: u.carry, carryRes: u.carryRes, t: G.t, cd: D[u.type].cd };
  ctx.save(); ctx.translate(isoX(u.x, u.y), isoY(u.x, u.y));
  ell(ctx, .5, .5, u.type === 'jinete' ? 13 : 6.5, u.type === 'jinete' ? 4 : 2.6, 'rgba(0,0,0,.3)');
  if (u.hitT > 0) ctx.globalAlpha = .55 + Math.sin(G.t * 60) * .2;
  ctx.scale(1.12, 1.12);
  if (u.type === 'jinete') { const bob = drawHorse(ctx, s); ctx.translate(0, -9 + bob); s.mounted = true; drawPerson(ctx, s); }
  else drawPerson(ctx, s);
  ctx.restore();
}
const ACOL = { oveja: ['#e8e2d4', '#3a3430'], jabali: ['#6a4a34', '#2e2018'], lobo: ['#8a8984', '#4a4846'] };
function drawAnimal(a) {
  const ix = isoX(a.x, a.y), iy = isoY(a.x, a.y), S = SPR.sets[a.type];
  ctx.save();
  ell(ctx, ix + 1, iy + .5, a.type === 'oveja' ? 6.5 : 8, 2.8, 'rgba(0,0,0,.26)');
  if (a.hitT > 0) ctx.globalAlpha = .6;
  let ok = false;
  if (S && SPR.ok) {
    const A = S.d.anims; let anim = 'idle', k;
    if (a.act === 'bite' && A.attack) { anim = 'attack'; k = Math.min(.99, a.actT / D[a.type].cd); }
    else if (a.moving) { const run = a.st !== 'idle' && A.run; anim = run ? 'run' : 'walk'; k = ((a.walkD || 0) / ((STRIDE[a.type] || 16) * (run ? 1.8 : 1))) % 1; }
    else k = (G.t * .2 + a.id * .37) % 1;
    ok = drawSprFrame(S, anim, dirIndex(a.sdx, a.sdy), Math.floor(k * A[anim].n), ix, iy, -1);
  }
  if (!ok) { // figura simple si no hay sprites
    const c = ACOL[a.type], fx = a.sdx >= 0 ? 1 : -1, b = a.moving ? Math.sin(a.anim * 2) : 0;
    ctx.translate(ix, iy); ctx.fillStyle = c[1]; for (const lx of [-4, -2, 3, 5]) ctx.fillRect(lx * fx - .6, -5 + Math.abs(b) * .5, 1.3, 5);
    ell(ctx, 0, -7, 7, 3.6, c[0]); ell(ctx, 7 * fx, -9, 2.6, 2.1, a.type === 'oveja' ? c[1] : c[0]);
  }
  ctx.restore();
}
function drawCarcass(r) {
  const S = SPR.sets[r.aset], ix = isoX(r.px, r.py), iy = isoY(r.px, r.py);
  ctx.save(); ctx.globalAlpha = .5 + .5 * r.amount / r.max;
  ell(ctx, ix, iy + 1, 9, 3.2, 'rgba(70,20,12,.35)');
  if (!(S && SPR.ok && drawSprFrame(S, 'death', r.adir, Math.min(S.d.anims.death.n - 1, Math.floor((G.t - r.t0) / .9 * S.d.anims.death.n)), ix, iy, -1))) {
    const c = ACOL[r.aset] || ACOL.oveja; ctx.translate(ix, iy); ell(ctx, 0, -3, 7, 3, c[0]); ctx.fillStyle = c[1]; ctx.fillRect(-4, -4, 9, 1.2);
  }
  ctx.restore();
}
// llamas y humo sobre los edificios dañados (más focos cuanto más daño)
function drawFire(e, ix, iy) {
  const dmg = 1 - e.hp / e.maxHp, n = Math.min(5, Math.ceil((dmg - .3) * e.size * 4)), H = SPR_H[e.type] || 60;
  for (let i = 0; i < n; i++) {
    const r1 = Math.sin(e.id * 12.9 + i * 78.2) * 43758.5 % 1, r2 = Math.sin(e.id * 4.1 + i * 31.7) * 9123.1 % 1;
    const hx = (Math.abs(r1) - .5) * e.size * T * .9, hz = H * (.25 + Math.abs(r2) * .35);
    const fx = ix + hx, fy = iy - hz + Math.abs(hx) * .25;
    for (let j = 0; j < 3; j++) { // humo
      const k = (G.t * .45 + j / 3 + Math.abs(r1)) % 1;
      ctx.globalAlpha = .32 * (1 - k); ell(ctx, fx + k * 14 + Math.sin(G.t + j) * 3, fy - 8 - k * 46, 3 + k * 9, 2.5 + k * 7, '#4a4440');
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    const fl = 1 + Math.sin(G.t * 17 + i * 3) * .18 + Math.sin(G.t * 9.3 + i) * .12;
    ell(ctx, fx, fy - 4, 9 * fl, 6, 'rgba(255,90,20,.35)');
    ctx.fillStyle = 'rgba(255,120,30,.85)'; ctx.beginPath(); ctx.moveTo(fx - 6, fy); ctx.quadraticCurveTo(fx - 6, fy - 10 * fl, fx + Math.sin(G.t * 11 + i) * 2.5, fy - 20 * fl); ctx.quadraticCurveTo(fx + 6, fy - 10 * fl, fx + 6, fy); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,110,.9)'; ctx.beginPath(); ctx.moveTo(fx - 3, fy); ctx.quadraticCurveTo(fx - 3, fy - 6 * fl, fx, fy - 12 * fl); ctx.quadraticCurveTo(fx + 3, fy - 6 * fl, fx + 3, fy); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}
function drawCorpse(f) {
  if (SPR.ok && f.set && SPR.sets[f.set] && SPR.sets[f.set].d.anims.death) {
    const S = SPR.sets[f.set], n = S.d.anims.death.n, k = f.t / f.life;
    ctx.save(); ctx.globalAlpha = k > .8 ? (1 - k) / .2 : 1;
    if (f.t > .8) ell(ctx, isoX(f.x, f.y), isoY(f.x, f.y) + 1, 9, 3.2, 'rgba(70,20,12,' + Math.min(.35, (f.t - .8) * .5) + ')');
    drawSprFrame(S, 'death', f.dir, Math.min(n - 1, Math.floor(f.t / .9 * n)), isoX(f.x, f.y), isoY(f.x, f.y), f.o);
    ctx.restore(); return;
  }
  const k = f.t / f.life, ix = isoX(f.x, f.y), iy = isoY(f.x, f.y);
  ctx.save(); ctx.translate(ix, iy); ctx.globalAlpha = k > .8 ? (1 - k) / .2 : 1;
  ell(ctx, 0, 1, 10, 3.5, 'rgba(70,20,12,.35)');
  const fall = Math.min(1, f.t / .45);
  ctx.rotate(-f.fx * fall * 1.45); ctx.scale(1.05, 1.05);
  drawPerson(ctx, { lk: f.lk, o: f.o, era: f.era, type: f.type === 'jinete' ? 'lancero' : f.type, dx: f.fx * .9, dy: .3, walk: 0, moving: false, act: null, actT: 0, carry: 0, t: 0, cd: 1 });
  ctx.restore(); ctx.globalAlpha = 1;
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
  drawTerrain(vx0, vy0, vx1, vy1);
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
    if (mob(e)) { ctx.beginPath(); ctx.arc(e.x, e.y, e.type === 'jinete' || e.type === 'catapulta' ? 12 : 9, 0, 7); ctx.stroke(); }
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
  for (const f of G.fx) if (f.k === 'fall' && isExplored({ owner: -1, tx: Math.floor(f.x / T), ty: Math.floor(f.y / T), size: 1 })) {
    const s = buildingSprite(f.type, f.o, f.era), k = f.t / f.life, ix = isoX(f.x, f.y), iy = isoY(f.x, f.y);
    ctx.save(); ctx.beginPath(); ctx.rect(ix - s.ox - 10, iy - s.oy - 10, s.w + 20, s.oy + 14); ctx.clip();
    ctx.globalAlpha = 1 - k * k; ctx.drawImage(s.c, ix - s.ox + Math.sin(f.t * 47) * 2.5 * (1 - k), iy - s.oy + k * k * s.oy * .8, s.w, s.h); ctx.restore();
  }
  for (const f of G.fx) if (f.k === 'corpse') { const p = worldToScreen(f.x, f.y); if (p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40 && G.vis[Math.floor(f.y / T) * MW + Math.floor(f.x / T)]) drawCorpse(f); }
  const list = [];
  for (const e of G.ents) {
    if (e.dead) continue;
    const ix = isoX(e.x, e.y), iy = isoY(e.x, e.y), m = e.kind === 'building' ? e.size * T * 1.2 : 50;
    if (ix < vx0 - m || ix > vx1 + m || iy < vy0 - m || iy > vy1 + m * 2.5) continue;
    if (e.kind === 'unit') { if (e.owner === 1 && !canSee(0, e)) continue; }
    else if (e.kind === 'animal') { if (!canSee(0, e)) continue; }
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
      if (e.type === 'carne') { drawCarcass(e); continue; }
      if (SPR.ok && drawSprItem(floraName(e, e.amount / D[e.type].amount), ix, iy)) continue;
      const s = resSprite(e, e.amount / D[e.type].amount);
      if (e.type === 'arbol') { ctx.save(); ctx.translate(ix, iy); ctx.transform(1, 0, Math.sin(G.t * 1.1 + e.id * 1.7) * .035 + Math.sin(G.t * 2.7 + e.id) * .01, 1, 0, 0); ctx.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); ctx.restore(); }
      else ctx.drawImage(s.c, ix - s.ox, iy - s.oy, s.w, s.h);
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
      } else { ctx.drawImage(s.c, bx, by, s.w, s.h); if (e.hp < e.maxHp * .66) drawFire(e, ix, iy); }
      if (e.type === 'hogar' && e.built && G.era[e.owner] === 1) { // humo
        for (let i = 0; i < 3; i++) { const k = (G.t * .4 + i / 3) % 1; ctx.globalAlpha = .35 * (1 - k); ell(ctx, ix + 4 + k * 10, iy - 70 - k * 30, 4 + k * 6, 3 + k * 5, '#d8d4cc'); }
        ctx.globalAlpha = 1;
      }
    } else if (e.kind === 'animal') drawAnimal(e);
    else drawUnit(e);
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
    if (p.stone) { const r = p.big ? 4 : 2.2; ell(ctx, ix, iy - zz, r, r, '#6d6a64'); if (p.big) ell(ctx, ix - 1.2, iy - zz - 1.2, r * .45, r * .45, '#9a958c'); }
    else { const tx = isoX(p.target.x, p.target.y) - ix, ty = isoY(p.target.x, p.target.y) - iy, a = Math.atan2(ty, tx); line3g(ctx, ix - Math.cos(a) * 6, iy - zz - Math.sin(a) * 6, ix + Math.cos(a) * 4, iy - zz + Math.sin(a) * 4, '#3a2a1a', 1.4); }
  }
  // efectos
  for (const f of G.fx) {
    const k = f.t / f.life, ix = isoX(f.x, f.y), iy = isoY(f.x, f.y);
    if (f.k === 'chip') { ctx.globalAlpha = 1 - k; ctx.fillStyle = f.col; ctx.fillRect(f.ix + f.vx * f.t - 1, f.iy - f.z - (f.vz * f.t - 130 * f.t * f.t), 2, 1.6); ctx.globalAlpha = 1; }
    else if (f.k === 'dust') { if (f.t < 0) continue; const b = f.big || 1; ctx.globalAlpha = 1 - k; ell(ctx, ix, iy - (6 + k * 10) * b, (6 + k * 14) * b, (4 + k * 8) * b, 'rgba(200,180,140,.6)'); ctx.globalAlpha = 1; }
    else if (f.k === 'heal') { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#7dff8a'; const y = iy - 30 - k * 14; ctx.fillRect(ix - 1, y - 4, 2, 8); ctx.fillRect(ix - 4, y - 1, 8, 2); ctx.globalAlpha = 1; }
    else if (f.k === 'glory') {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4 + f.t * .8, kk = (k * 1.6 + i / 26) % 1, r = 30 + (i % 5) * 9;
        ctx.globalAlpha = (1 - k) * (1 - kk); ctx.fillStyle = i % 3 ? '#ffd76a' : '#fff6d0';
        ctx.fillRect(ix + Math.cos(a) * r - 1.2, iy + Math.sin(a) * r * .5 - kk * 90 - 10, 2.4, 2.4);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
  // sombras de nubes que cruzan el valle
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 977 + G.t * 9) % (ISO_W + 1400)) - ISO_OX - 700, cy = (i * 613) % ISO_H - 200;
    if (cx + 960 < vx0 || cx > vx1 || cy + 480 < vy0 || cy > vy1) continue;
    ctx.drawImage(cloudCv, cx, cy, 960, 480);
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
    if (e.kind === 'unit') hpBar(ix, iy - (e.type === 'jinete' ? 44 : e.type === 'catapulta' ? 40 : 38), 18, e.hp / e.maxHp, e.owner);
    else if (e.kind === 'animal') hpBar(ix, iy - 26, 14, e.hp / e.maxHp, -1);
    else hpBar(ix, iy - (D[e.type].farm ? 20 : SPR_H[e.type] * .75), e.size * T * .8, e.hp / e.maxHp, e.owner);
  }
  for (const f of G.fx) if (f.k === 'txt') {
    const k = f.t / f.life, ix = isoX(f.x, f.y), iy = isoY(f.x, f.y) - 30;
    ctx.globalAlpha = 1 - k; ctx.font = 'bold 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText(f.s, ix, iy - k * 16); ctx.fillText(f.s, ix, iy - k * 16); ctx.globalAlpha = 1;
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!vignette || vignette.w !== W || vignette.h !== H) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,0,.38)'); vignette = { g, w: W, h: H }; }
  ctx.fillStyle = vignette.g; ctx.fillRect(0, 0, W, H);
  if (inp.box) { const b = inp.box; ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(255,246,160,.12)'; const x = Math.min(b.x0, b.x1), y = Math.min(b.y0, b.y1), w = Math.abs(b.x1 - b.x0), h = Math.abs(b.y1 - b.y0); ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); }
}
let vignette = null;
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
    if (e.kind === 'res') { if (!G.exp[e.ty * MW + e.tx]) continue; mctx.fillStyle = e.type === 'arbol' ? '#1d4a1a' : e.type === 'piedra' ? '#c8c8d0' : '#c83545'; mctx.fillRect(e.tx, e.ty, 1, 1); continue; }
    if (e.kind === 'animal') { if (!canSee(0, e)) continue; mctx.fillStyle = '#f0e6c8'; mctx.fillRect(e.x / T - .7, e.y / T - .7, 1.4, 1.4); continue; }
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
function eraBanner(e) {
  const old = $('eraBan'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'eraBan'; d.innerHTML = `<b>ERA ${ROMAN[e]}</b><span>${ERA_NAME[e]}</span>`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 4300);
}
function wonderUI() {
  const el = $('wonder'), ws = G.ents.filter(e => !e.dead && D[e.type].wonder && (e.owner === 0 || isExplored(e) || e.built));
  if (!ws.length) { el.classList.add('hide'); return; }
  el.classList.remove('hide');
  el.innerHTML = ws.map(w => `<span class="${w.owner ? 'en' : 'me'}">${ico('maravilla', 18)} ${w.owner ? 'Maravilla enemiga' : 'Tu Maravilla'}: ${w.built ? fmtTime(Math.max(0, WONDER_TIME - w.wonderT)) : 'en obra ' + Math.floor(w.progress * 100) + '%'}</span>`).join('');
}
function toast(s) { const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', 2200); }
function show(id) {
  ['menu', 'help', 'credits', 'pause', 'end'].forEach(s => $(s).classList.toggle('hide', s !== id));
  if (id === 'menu') { $('mMain').classList.remove('hide'); $('mDiff').classList.add('hide'); } const game = id === null || id === 'pause'; ['top', 'side', 'panel', 'mini'].forEach(s => $(s).classList.toggle('hide', !game || !G)); if (!game || !G) $('wonder').classList.add('hide'); }
const fmtTime = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
let lastSig = '', homeEra = 0;
document.querySelectorAll('[data-ico]').forEach(el => { el.outerHTML = ico(el.dataset.ico, +(el.dataset.sz || 20)); });
function updateUI() {
  const r = G.res[0];
  $('rf').textContent = Math.floor(r.food); $('rw').textContent = Math.floor(r.wood); $('rs').textContent = Math.floor(r.stone);
  $('rp').textContent = popUsed(0) + '/' + popCap(0); $('rt').textContent = fmtTime(G.t); $('re').textContent = 'Era ' + ROMAN[G.era[0]];
  wonderUI();
  if (homeEra !== G.era[0]) { homeEra = G.era[0]; $('bHome').innerHTML = ico('hogar', 38); }
  const sel = G.sel.filter(alive);
  const sig = sel.map(e => e.id + (e.built ? 'b' : '')).join(',') + '|' + (G.place ? G.place.type + (G.place.tx !== undefined) : '') + '|' + (G.rallyMode ? 'r' : '') + '|' + G.era[0] + G.tech[0].size + Object.keys(RS).filter(k => researching(0, k)).join();
  if (sig !== lastSig) { lastSig = sig; buildActions(sel); }
  // información
  const info = $('info');
  if (G.place) { const d = D[G.place.type]; info.innerHTML = `<div class="nm">${ico(G.place.type, 24)} ${d.name}</div>${fmtCostH(d.cost)}<br>${G.place.tx === undefined ? 'Toca dónde construir' : 'Toca la obra o ✔ para confirmar'}`; return; }
  if (G.rallyMode) { info.innerHTML = '<div class="nm">Punto de reunión</div>Toca el mapa'; return; }
  if (!sel.length) { info.innerHTML = '<span class="small">Toca una unidad o edificio</span>'; return; }
  if (sel.length === 1) {
    const e = sel[0], d = D[e.type];
    let h = `<div class="nm">${e.kind === 'unit' ? unitIco(e, 26) : ico(e.type, 26)} ${d.name}${e.owner === 1 ? ' (enemigo)' : ''}</div>`;
    if (e.kind === 'res') h += `Quedan ${e.amount} de ${RES_NM[d.res]} ${ico(d.res, 15)}`;
    else if (e.kind === 'animal') h += `<div class="hp"><i style="width:${100 * e.hp / e.maxHp}%"></i></div>${Math.ceil(e.hp)}/${e.maxHp} ${ico('hp', 15)}` + (d.food ? `<br>Caza: ${d.food} de comida ${ico('food', 15)}${d.fights ? '<br>Se defiende: envía varios' : ''}` : '<br>Peligroso: ataca a quien se acerque');
    else {
      h += `<div class="hp"><i style="width:${100 * e.hp / e.maxHp}%"></i></div>${Math.ceil(e.hp)}/${e.maxHp} ${ico('hp', 15)}`;
      if (e.kind === 'unit') {
        h += ` · ${ico('atk', 15)}${atkOf(e)} ${ico('arm', 15)}${armorOf(e)}`;
        if (e.carry > 0) h += `<br>Lleva ${e.carry} ${ico(e.carryRes, 15)}`;
        else if (e.owner === 0) h += '<br>' + ({ gather: 'Recolectando', build: 'Construyendo', move: 'Caminando', amove: 'Avanzando', attack: 'Atacando', return: 'Entregando' }[e.order && e.order.t] || 'Sin tarea');
      } else if (!e.built) h += `<br>En obra: ${Math.floor(e.progress * 100)}%`;
      else if (e.queue.length) { const q = e.queue[0]; h += `<br>${q.blocked ? '⛔ Sin población' : isRS(q.type) ? 'Investigando' : 'Entrenando'} ${QD(q.type).name}: ${Math.floor(100 * q.t / qTime(q.type))}%`; }
      if (D[e.type].farm && e.built) h += `<br>Quedan ${e.amount} de comida ${ico('food', 15)}`;
    }
    info.innerHTML = h;
  } else {
    const c = {}; sel.forEach(e => c[e.type] = (c[e.type] || 0) + 1);
    info.innerHTML = `<div class="nm">${sel.length} unidades</div>` + Object.keys(c).map(k => `${ico(k, 18)} ${c[k]} ${D[k].name}`).join('<br>');
  }
  // cola
  const qd = $('qd');
  if (qd && sel.length === 1 && sel[0].queue) qd.innerHTML = sel[0].queue.map((q, i) => `<span class="q" data-qi="${i}">${ico(q.type, 22)}${i === 0 ? Math.floor(100 * q.t / qTime(q.type)) + '%' : ''}</span>`).join('');
}
function btn(html, fn, cls = 'act', title = '') {
  const b = document.createElement('button'); b.className = cls; b.innerHTML = html; if (title) b.title = title;
  b.addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); fn(); });
  return b;
}
function buildActions(sel) {
  const a = $('acts'); a.innerHTML = '';
  if (G.place) {
    if (G.place.tx !== undefined) a.appendChild(btn(ico('ok') + 'Construir', confirmPlace));
    a.appendChild(btn(ico('cancel') + 'Cancelar', () => { G.place = null; }));
    return;
  }
  if (G.rallyMode) { a.appendChild(btn(ico('cancel') + 'Cancelar', () => { G.rallyMode = false; })); return; }
  const mine = sel.filter(e => e.owner === 0);
  if (mine.length && mine.every(e => e.kind === 'unit')) {
    if (mine.some(e => e.type === 'recolector'))
      for (const t of BUILDABLE.filter(t => unlocked(0, t))) a.appendChild(btn(`${ico(t)}${D[t].name}<br>${fmtCostH(D[t].cost)}`, () => {
        if (!afford(0, D[t].cost)) { toast('Faltan recursos: ' + fmtCost(D[t].cost)); SFX.no(); return; }
        G.place = { type: t }; SFX.sel();
      }, 'act', D[t].desc));
    a.appendChild(btn(ico('stop') + 'Detener', () => { mine.forEach(u => { setOrder(u, null); u.held = 2; }); }));
  }
  if (mine.length === 1 && mine[0].kind === 'building') {
    const b = mine[0], d = D[b.type];
    if (b.built && d.trains) {
      for (const t of d.trains.filter(t => unlocked(0, t))) a.appendChild(btn(`${ico(t)}${D[t].name}<br>${fmtCostH(D[t].cost)}`, () => { if (train(b, t)) SFX.sel(); }, 'act', D[t].desc));
      addResearch(a, b);
      a.appendChild(btn(ico('rally') + 'Reunión', () => { G.rallyMode = true; }));
      const qd = document.createElement('div'); qd.id = 'qd'; qd.style.alignSelf = 'center';
      qd.addEventListener('pointerdown', ev => {
        ev.stopPropagation(); const s = ev.target.closest('[data-qi]'); if (!s) return;
        const i = +s.dataset.qi, q = b.queue[i]; if (q) { b.queue.splice(i, 1); refund(0, QD(q.type).cost); lastSig = ''; }
      });
      a.appendChild(qd);
    }
    if (b.built && !d.trains) addResearch(a, b);
    if (b.built && d.market) for (const [f, t] of [['food', 'stone'], ['wood', 'stone'], ['food', 'wood'], ['wood', 'food'], ['stone', 'food']])
      a.appendChild(btn(`${ico(t)}+100 ${RES_NM[t]}<br><span class="cst">${tradePrice(0, f, t)}${ico(f, 15)}</span>`, () => { if (trade(0, f, t)) lastSig = ''; }, 'act', 'Compra 100 de ' + RES_NM[t] + ' pagando con ' + RES_NM[f] + '. El precio sube con cada compra.'));
  }
  if (sel.length) a.appendChild(btn(ico('cancel') + 'Soltar', () => { G.sel = []; }));
}
function addResearch(a, b) {
  for (const k of Object.keys(RS).filter(k => RS[k].at === b.type && rsAvailable(0, k))) {
    const r = RS[k];
    a.appendChild(btn(`${ico(k)}${r.name}<br>${fmtCostH(r.cost)}`, () => { if (research(b, k)) SFX.sel(); }, 'act', r.desc));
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
    if (e.dead || !mob(e) || (ownOnly && e.owner !== 0)) continue;
    if (e.owner !== 0 && !canSee(0, e)) continue;
    const p = worldToScreen(e.x, e.y), z = cam.z, hh = (e.type === 'jinete' ? 40 : e.kind === 'animal' ? 20 : 34) * z;
    if (Math.abs(p.x - sp.x) > 11 * z + 5 || sp.y > p.y + 5 || sp.y < p.y - hh - 5) continue;
    const d = hyp(p.x - sp.x, (p.y - hh / 2 - sp.y) * .5); if (d < bd) { bd = d; best = e; }
  }
  if (best) return best;
  // rayo vertical: un punto alto en pantalla corresponde a un punto del suelo más al fondo
  for (let h = 0; h <= 96; h += 6) {
    const tx = Math.floor((wx + h) / T), ty = Math.floor((wy + h) / T);
    if (!inb(tx, ty)) continue;
    const e = G.byId.get(G.occ[ty * MW + tx]);
    if (!e || (ownOnly && e.owner !== 0) || !G.exp[ty * MW + tx]) continue;
    if (e.kind === 'building' && !isExplored(e)) continue;
    const maxH = e.kind === 'res' ? (e.type === 'arbol' ? (SPR.ok ? 62 : 50) : e.type === 'piedra' ? 20 : 16) : D[e.type].farm ? 6 : SPR_H[e.type] * .6;
    if (h <= maxH + 6) return e;
  }
  return null;
}
function selectOnly(e) { G.sel = e ? [e] : []; if (e) SFX.sel(); }
function groupGather(gs, r) {
  const rt = D[r.type].res, cap = Math.max(capOf(r), 2);
  gs.sort((a, b) => hyp(a.x - r.x, a.y - r.y) - hyp(b.x - r.x, b.y - r.y)).forEach((u, i) => {
    if (i < cap) { orderGather(u, r); return; }
    const alt = seekRes(u, rt, 8, r); orderGather(u, alt || r);
  });
}
function command(wx, wy) {
  const units = G.sel.filter(e => alive(e) && e.owner === 0 && e.kind === 'unit');
  if (!units.length) return false;
  const hit = pick(wx, wy, false);
  if (hit && (hit.owner === 1 || hit.kind === 'animal')) { units.forEach(u => orderAttack(u, hit)); G.mark = { x: hit.x, y: hit.y, t: G.t, c: '#ff5040' }; SFX.cmd(); return true; }
  if (hit && hit.kind === 'res') {
    groupGather(units.filter(u => u.type === 'recolector'), hit);
    units.forEach(u => { if (u.type !== 'recolector') orderMove(u, hit.x, hit.y + T); });
    G.mark = { x: hit.x, y: hit.y, t: G.t, c: '#a0ff80' }; SFX.cmd(); return true;
  }
  if (hit && hit.kind === 'building' && hit.owner === 0) {
    const gs = units.filter(u => u.type === 'recolector');
    if (!hit.built && gs.length) { gs.forEach(u => orderBuild(u, hit)); SFX.cmd(); return true; }
    if (hit.built && D[hit.type].farm && gs.length) { groupGather(gs, hit); SFX.cmd(); return true; }
    if (hit.built && gs.some(u => u.carry > 0) && D[hit.type].drop) { gs.forEach(u => { if (u.carry) setOrder(u, { t: 'return' }); }); SFX.cmd(); return true; }
  }
  // movimiento en formación
  const n = units.length, cols = Math.ceil(Math.sqrt(n));
  units.forEach((u, i) => {
    const ox = (i % cols - (cols - 1) / 2) * 16, oy = (Math.floor(i / cols) - (Math.ceil(n / cols) - 1) / 2) * 16;
    let x = wx + ox, y = wy + oy; if (!walkPx(x, y)) { x = wx; y = wy; }
    orderMove(u, x, y); u.held = true;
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
$('bSurr').addEventListener('click', () => { if (!G || G.over) return; G.paused = false; show(null); endGame(false, 'Te rendiste. El Clan de la Ceniza se queda con el valle.'); });
$('bAgain').addEventListener('click', () => { G = null; show('menu'); });
$('bSpeed').addEventListener('click', () => { G.speed = G.speed === 1 ? 1.5 : G.speed === 1.5 ? 2 : 1; $('bSpeed').textContent = 'x' + G.speed; });
$('bHelp').addEventListener('click', () => show('help'));
$('bPlay').addEventListener('click', () => { $('mMain').classList.add('hide'); $('mDiff').classList.remove('hide'); });
$('bDiffBack').addEventListener('click', () => { $('mDiff').classList.add('hide'); $('mMain').classList.remove('hide'); });
$('bCred').addEventListener('click', () => show('credits'));
$('bCredBack').addEventListener('click', () => show('menu'));
// "Salir" cierra la app en Android; en el navegador no hay nada que cerrar
if (window.AlborApp && window.AlborApp.exit) $('bExit').addEventListener('click', () => window.AlborApp.exit());
else $('bExit').classList.add('hide');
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
sprLoad();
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
window.__albor = { SPR, D, orderAttack, orderMove, orderAMove, orderGather, setOrder, owned, placeBuilding, get G() { return G; }, newGame, update, aiTick, cam, command, tapAt, mkAnimal, damage, pick, show, worldToScreen: (x, y) => worldToScreen(x, y), mkBuilding, mkUnit, centerOn: e => centerOn(e), reveal: () => { G.noFog = true; G.exp.fill(1); G.vis.fill(1); fogCtx.clearRect(0, 0, MW, MH); } };
})();
