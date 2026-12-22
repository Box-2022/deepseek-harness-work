/* ==========================================================================
   HOSHI MART · CRISP LAB — squishy-products.js
   The 24 "crispy squishy" products that live on the shop shelves.
   Every product is built from tiny Three.js primitives at runtime: outer
   crisp shell, soft core, and a few readable details (calyx, glaze, label).
   No external models or textures are used.
   ========================================================================== */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
const SERIF = '"Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
const SANS = '"Avenir Next Condensed", "Avenir Next", "Helvetica Neue", "PingFang SC", sans-serif';

/* --------------------------------------------------------------------------
   The catalogue. `thin` is the shell thickness in mm and `hard` is 1–5.
   -------------------------------------------------------------------------- */

export const PRODUCTS = [
  // ---- FRUIT --------------------------------------------------------------
  { id: 'mandarin', name: '蜜柑', en: 'MANDARIN', cat: 'fruit', thin: 0.5, hard: 2, verdict: '细嫩爆汁', note: '橘皮是薄薄的糖衣，按下去会渗出一点橘光。' },
  { id: 'peach', name: '蜜桃', en: 'PEACH', cat: 'fruit', thin: 0.4, hard: 2, verdict: '多汁绵密', note: '熟透的水蜜桃，轻轻一捏就软成一团。' },
  { id: 'strawberry', name: '草莓', en: 'STRAWBERRY', cat: 'fruit', thin: 0.3, hard: 1, verdict: '细碎爆籽', note: '薄薄的红衣，一碰就听见细小的咔嚓。' },
  { id: 'grapes', name: '葡萄串', en: 'GRAPES', cat: 'fruit', thin: 0.5, hard: 2, verdict: '弹韧爆汁', note: '一串紫葡萄，捏破之后是亮晶晶的果冻心。' },
  { id: 'greenapple', name: '青苹果', en: 'GREEN APPLE', cat: 'fruit', thin: 0.9, hard: 4, verdict: '清脆硬核', note: '硬硬的青苹果，要蓄力才咬得开。' },
  { id: 'lemon', name: '柠檬', en: 'LEMON', cat: 'fruit', thin: 0.6, hard: 3, verdict: '酸爽紧实', note: '黄油色的薄壳，酸得人眯起眼睛。' },

  // ---- VEGGIE -------------------------------------------------------------
  { id: 'tomato', name: '番茄', en: 'TOMATO', cat: 'veg', thin: 0.4, hard: 2, verdict: '爆浆绵密', note: '番茄薄衣，底下藏着一整颗流心。' },
  { id: 'lettuce', name: '奶油生菜', en: 'BUTTER LETTUCE', cat: 'veg', thin: 0.3, hard: 1, verdict: '脆嫩清甜', note: '一层一层剥开，越往心里越甜。' },
  { id: 'cucumber', name: '水果黄瓜', en: 'CUCUMBER', cat: 'veg', thin: 0.5, hard: 2, verdict: '水润清脆', note: '拍拍它，能听见夏天清脆的回声。' },
  { id: 'carrot', name: '胡萝卜', en: 'CARROT', cat: 'veg', thin: 0.8, hard: 4, verdict: '硬脆扎实', note: '胡萝卜的硬壳要攒够一口气。' },
  { id: 'onion', name: '紫皮洋葱', en: 'RED ONION', cat: 'veg', thin: 0.7, hard: 3, verdict: '辛辣酥脆', note: '紫色外衣真的会让人掉眼泪吗？' },
  { id: 'corn', name: '甜玉米', en: 'SWEET CORN', cat: 'veg', thin: 0.9, hard: 4, verdict: '颗粒爆脆', note: '一粒一粒的脆壳，黄得发亮。' },

  // ---- SWEET --------------------------------------------------------------
  { id: 'creamcup', name: '草莓奶油杯', en: 'BERRY CREAM CUP', cat: 'sweet', thin: 0.5, hard: 2, verdict: '绵密奶香', note: '奶油和草莓一层一层叠起来的小甜杯。' },
  { id: 'pudding', name: '月见布丁', en: 'MOON PUDDING', cat: 'sweet', thin: 1.2, hard: 4, verdict: '浓稠焦糖', note: '焦糖脆壳下面，是月亮一样的浅黄色。' },
  { id: 'sandwich', name: '奶油夹心面包', en: 'CREAM BREAD', cat: 'sweet', thin: 0.8, hard: 3, verdict: '松软奶香', note: '热乎乎的面包，中间夹着凉凉的奶油。' },
  { id: 'donut', name: '草莓糖霜甜甜圈', en: 'STRAWBERRY DONUT', cat: 'sweet', thin: 0.6, hard: 2, verdict: '甜脆糖衣', note: '粉红糖霜上撒着彩糖，一捏就碎成小星星。' },
  { id: 'eggtart', name: '葡式蛋挞', en: 'EGG TART', cat: 'sweet', thin: 0.9, hard: 3, verdict: '层层酥皮', note: '酥皮簌簌落下，中间的蛋奶还是软的。' },
  { id: 'daifuku', name: '抹茶大福', en: 'MATCHA DAIFUKU', cat: 'sweet', thin: 0.5, hard: 1, verdict: '糯叽叽', note: '糯米外皮软软的，抹茶馅带着一点苦。' },

  // ---- CHILL --------------------------------------------------------------
  { id: 'peachsoda', name: '蜜桃汽水罐', en: 'PEACH SODA', cat: 'chill', thin: 0.7, hard: 2, verdict: '沁凉起泡', note: '白桃味的泡泡在舌尖噼里啪啦散开。' },
  { id: 'seasalt', name: '海盐苏打', en: 'SEA SALT SODA', cat: 'chill', thin: 0.5, hard: 1, verdict: '清爽咸甜', note: '浅蓝色的罐身，像一块会说话的夏天。' },
  { id: 'matchamilk', name: '抹茶牛奶', en: 'MATCHA MILK', cat: 'chill', thin: 1.0, hard: 3, verdict: '茶香绵长', note: '拧开瓶盖之前，记得先捏一捏。' },
  { id: 'icedcoffee', name: '星屑冰咖啡', en: 'STAR COFFEE', cat: 'chill', thin: 0.8, hard: 2, verdict: '微苦回甘', note: '深夜值班人的咖啡，罐子上有一粒小星星。' },
  { id: 'berrysoda', name: '草莓气泡水', en: 'BERRY SPARKLING', cat: 'chill', thin: 0.5, hard: 1, verdict: '酸甜气泡', note: '粉红色的气泡水，捏破之后会冒甜甜的泡。' },
  { id: 'lacto', name: '乳酸菌小饮', en: 'YOGURT DRINK', cat: 'chill', thin: 0.6, hard: 2, verdict: '酸甜顺滑', note: '凉凉的乳酸菌，一口就回到小时候。' },
];

export const CATEGORY_INFO = {
  fruit: { name: '水果', en: 'FRUIT', sign: '捏捏果园', subtitle: 'FRUIT · CRISP SHELL' },
  veg: { name: '蔬菜', en: 'VEGGIE', sign: '捏捏菜园', subtitle: 'VEGGIE · CRISP SHELL' },
  sweet: { name: '甜点', en: 'SWEET', sign: '捏捏甜品屋', subtitle: 'SWEET · SOFT HEART' },
  chill: { name: '冰饮', en: 'CHILL', sign: '捏捏冰饮', subtitle: 'CHILL · CRISP SHELL' },
};

/* --------------------------------------------------------------------------
   What pours out when the crisp shell gives way.
   `kind` picks the droplet physics (juice splashes, cream plops, soda fizz),
   `seed` adds the little bits that make tomato / lemon / corn believable.
   -------------------------------------------------------------------------- */

export const SQUISH_FX = {
  mandarin: { kind: 'juice', color: '#ff9a3a', light: '#ffcf7a', label: '橘汁', seed: '#ffe2a3' },
  peach: { kind: 'juice', color: '#ff8c82', light: '#ffd2ad', label: '蜜桃汁' },
  strawberry: { kind: 'jam', color: '#e53344', light: '#ff96a0', label: '草莓果酱', seed: '#ffe5a0' },
  grapes: { kind: 'juice', color: '#7d4b9e', light: '#c69ae4', label: '葡萄汁' },
  greenapple: { kind: 'juice', color: '#c6dc70', light: '#eef5b6', label: '青苹果汁' },
  lemon: { kind: 'juice', color: '#ffd93e', light: '#fff29b', label: '柠檬汁', seed: '#fff9cc' },
  tomato: { kind: 'juice', color: '#e5382a', light: '#ff9570', label: '番茄汁', seed: '#ffe293' },
  lettuce: { kind: 'juice', color: '#9cc76d', light: '#dff0bf', label: '鲜脆菜汁' },
  cucumber: { kind: 'juice', color: '#a6d587', light: '#e3f3cc', label: '黄瓜汁', seed: '#f0f3cc' },
  carrot: { kind: 'juice', color: '#ff8a25', light: '#ffbf69', label: '胡萝卜汁' },
  onion: { kind: 'juice', color: '#d9b8e0', light: '#f6e8fa', label: '洋葱汁' },
  corn: { kind: 'juice', color: '#ffd648', light: '#fff1a8', label: '甜玉米浆', seed: '#ffe57f' },
  creamcup: { kind: 'cream', color: '#fff1e0', light: '#ffc3d0', label: '草莓奶油' },
  pudding: { kind: 'custard', color: '#e8b85f', light: '#ffe9ac', label: '焦糖蛋奶' },
  sandwich: { kind: 'cream', color: '#fff4de', light: '#f1d4a4', label: '奶油夹心' },
  donut: { kind: 'jam', color: '#ff87a1', light: '#ffc7d3', label: '草莓糖霜' },
  eggtart: { kind: 'custard', color: '#ffd058', light: '#ffedbb', label: '蛋奶流心' },
  daifuku: { kind: 'cream', color: '#b9d58d', light: '#e8f1ca', label: '抹茶奶油' },
  peachsoda: { kind: 'fizz', color: '#ffb2a2', light: '#ffe4d5', label: '蜜桃气泡', bubble: true },
  seasalt: { kind: 'fizz', color: '#9fe4eb', light: '#e6fcff', label: '海盐气泡', bubble: true },
  matchamilk: { kind: 'milk', color: '#a9c789', light: '#dbe9c4', label: '抹茶奶' },
  icedcoffee: { kind: 'milk', color: '#7e5235', light: '#cda379', label: '冰咖啡' },
  berrysoda: { kind: 'fizz', color: '#ff95b5', light: '#ffd3df', label: '莓果气泡', bubble: true },
  lacto: { kind: 'milk', color: '#f6fcfc', light: '#dceff2', label: '乳酸菌' },
};

/* --------------------------------------------------------------------------
   Shared primitives & materials
   -------------------------------------------------------------------------- */

const G = {
  sphere: new THREE.SphereGeometry(1, 16, 10),
  sphereLo: new THREE.SphereGeometry(1, 10, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  cone: new THREE.ConeGeometry(1, 1, 14),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 1, 5, 20),
  rounded: new RoundedBoxGeometry(1, 1, 1, 3, 0.16),
  plane: new THREE.PlaneGeometry(1, 1),
};

const matCache = new Map();
function paint(hex, opt = {}) {
  const key = `${hex}|${opt.rough ?? 0.6}|${opt.metal ?? 0}|${opt.side ?? 0}|${opt.opacity ?? 1}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: opt.rough ?? 0.6,
      metalness: opt.metal ?? 0,
      transparent: opt.opacity != null && opt.opacity < 1,
      opacity: opt.opacity ?? 1,
      side: opt.side === 2 ? THREE.DoubleSide : THREE.FrontSide,
    });
    matCache.set(key, m);
  }
  return m;
}

function put(parent, geo, material, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (typeof scale === 'number') mesh.scale.setScalar(scale);
  else mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

/* --------------------------------------------------------------------------
   Tiny hand-made textures: drink wraps, bottle labels, corn kernels
   -------------------------------------------------------------------------- */

const canMats = new Map();
function canMaterial(def) {
  if (canMats.has(def.id)) return canMats.get(def.id);
  const T = {
    peachsoda: ['#f3a09a', '#ffe7d7', '#8e3d40', '#ffd2b6'],
    seasalt: ['#7acdd4', '#effbf6', '#235c65', '#b3f0ea'],
    matchamilk: ['#9bb985', '#f3efde', '#3f5932', '#c9e2aa'],
    icedcoffee: ['#6e4a36', '#f0dcbd', '#3a2014', '#d9a26a'],
    berrysoda: ['#e97699', '#fff0f3', '#852447', '#ffb6c7'],
    lacto: ['#eff6f5', '#d5eaf2', '#2e6077', '#9fd3e4'],
  }[def.id] || ['#e8d3a9', '#fff4dd', '#4d3b20', '#f9bd7c'];
  const tex = canvasTex(512, 256, (ctx) => {
    ctx.fillStyle = T[0];
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = T[3];
    ctx.fillRect(0, 176, 512, 80);
    ctx.fillStyle = T[1];
    ctx.fillRect(0, 16, 512, 18);
    for (let k = 0; k < 2; k++) {
      const cx = 128 + k * 256;
      ctx.fillStyle = T[2];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 42px ${SERIF}`;
      ctx.fillText(def.name, cx, 92);
      ctx.font = `700 17px ${SANS}`;
      ctx.fillText(def.en, cx, 132);
      ctx.font = `600 11px ${SANS}`;
      ctx.fillText('CRISP LAB · HOSHI MART', cx, 215);
    }
    ctx.strokeStyle = T[2];
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(512, 48);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.06 });
  canMats.set(def.id, m);
  return m;
}

const bottleLabelMats = new Map();
function bottleLabelMaterial(def) {
  if (bottleLabelMats.has(def.id)) return bottleLabelMats.get(def.id);
  const bg = { matchamilk: '#f3efd9', icedcoffee: '#efd9b7', lacto: '#d7eaf0' }[def.id] || '#f3ead2';
  const ink = { matchamilk: '#3d5730', icedcoffee: '#3a2014', lacto: '#2e5f78' }[def.id] || '#4c3820';
  const tex = canvasTex(256, 224, (ctx) => {
    ctx.fillStyle = bg;
    roundRect(ctx, 4, 4, 248, 216, 22);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 3;
    roundRect(ctx, 14, 14, 228, 196, 16);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 34px ${SERIF}`;
    ctx.fillText(def.name, 128, 86);
    ctx.font = `700 14px ${SANS}`;
    ctx.fillText(def.en, 128, 130);
    ctx.font = `600 11px ${SANS}`;
    ctx.fillText('CRISP LAB · 100ml', 128, 178);
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  bottleLabelMats.set(def.id, m);
  return m;
}

function cornTexture() {
  const tex = canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#b88224';
    ctx.fillRect(0, 0, 256, 256);
    const cols = 10, rows = 12;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + (r % 2) * 0.5) * (256 / cols);
        const y = r * (256 / rows);
        ctx.fillStyle = r % 3 === 0 ? '#f8d766' : r % 3 === 1 ? '#f0c646' : '#e9b93c';
        roundRect(ctx, x + 2, y + 2, 256 / cols - 4, 256 / rows - 4, 7);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,250,200,0.52)';
        ctx.beginPath();
        ctx.ellipse(x + 256 / cols * 0.37, y + 256 / rows * 0.35, 5, 3, -0.4, 0, TAU);
        ctx.fill();
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/* --------------------------------------------------------------------------
   Shared soft-core helpers
   -------------------------------------------------------------------------- */

function coreBlob(color, hi, sx, sy, sz, cy, extra = []) {
  const g = new THREE.Group();
  put(g, G.sphere, paint(color, { rough: 0.36 }), [0, cy, 0], [sx, sy, sz]);
  put(g, G.sphere, paint(hi, { rough: 0.28 }), [-sx * 0.3, cy + sy * 0.4, sz * 0.64], [sx * 0.3, sy * 0.22, sz * 0.16]);
  for (const e of extra) {
    put(g, G.sphereLo, paint(e.color, { rough: 0.4 }), [e.x, cy + e.y, e.z], [e.s, e.s * 0.65, e.s]);
  }
  return g;
}

function leaf(parent, x, y, z, len, color, rotZ = 0, rotY = 0) {
  return put(parent, G.sphere, paint(color, { rough: 0.7 }), [x, y, z], [len, 0.0055, len * 0.45], [0, rotY, rotZ]);
}

/* --------------------------------------------------------------------------
   Each builder returns { outer, core } — both in local coordinates where
   y = 0 is the shelf and the front faces +z.
   -------------------------------------------------------------------------- */

const BUILDERS = {};

/* ---- fruit --------------------------------------------------------------- */

BUILDERS.mandarin = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#f2a13e'), [0, 0.072, 0], [0.085, 0.07, 0.082]);
  put(outer, G.sphere, paint('#ffc15c', { rough: 0.5 }), [0.012, 0.104, 0.035], [0.04, 0.028, 0.035]);
  put(outer, G.cyl, paint('#66452a'), [0, 0.143, 0], [0.0045, 0.018, 0.0045]);
  leaf(outer, 0.032, 0.151, 0, 0.037, '#4d8a45', -0.3, -0.4);
  leaf(outer, -0.026, 0.148, 0.007, 0.025, '#5d9b4c', 0.26, 0.4);
  const core = coreBlob('#ffd18a', '#fff1c1', 0.06, 0.055, 0.06, 0.063, [{ x: 0.024, y: 0.022, z: 0.035, s: 0.013, color: '#ffe7ae' }]);
  return { outer, core };
};

BUILDERS.peach = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#f3a5a0'), [0, 0.076, 0], [0.082, 0.074, 0.078]);
  put(outer, G.sphere, paint('#f5aaa3'), [-0.036, 0.102, 0], [0.052, 0.046, 0.058]);
  put(outer, G.sphere, paint('#f7b4ad'), [0.036, 0.102, 0], [0.052, 0.046, 0.058]);
  put(outer, G.sphere, paint('#ffcec0', { rough: 0.42 }), [0.03, 0.12, 0.035], [0.035, 0.025, 0.022]);
  // soft crease
  put(outer, G.cyl, paint('#ca7479'), [0, 0.105, 0.071], [0.003, 0.095, 0.003], [0.11, 0, 0]);
  put(outer, G.cyl, paint('#674a2c'), [0, 0.155, 0], [0.0045, 0.021, 0.0045]);
  leaf(outer, 0.042, 0.16, 0, 0.036, '#4e8a45', -0.45, 0.2);
  const core = coreBlob('#ffdba5', '#fff0cf', 0.06, 0.054, 0.061, 0.068, [{ x: 0.0, y: 0.0, z: 0.046, s: 0.012, color: '#ffe7b9' }]);
  return { outer, core };
};

BUILDERS.strawberry = () => {
  const outer = new THREE.Group();
  const pts = [
    [0, 0], [0.036, 0.006], [0.062, 0.03], [0.074, 0.06], [0.071, 0.095],
    [0.058, 0.125], [0.036, 0.147], [0.012, 0.16], [0, 0.162],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  put(outer, new THREE.LatheGeometry(pts, 16), paint('#e84f5a'), [0, 0, 0]);
  const seeds = [
    [0.031, 0.05, 0.062], [-0.035, 0.065, 0.057], [0.052, 0.08, 0.038],
    [-0.018, 0.09, 0.065], [0.028, 0.108, 0.05], [-0.045, 0.105, 0.037],
    [0.0, 0.125, 0.051], [0.0, 0.031, 0.069],
  ];
  for (const [x, y, z] of seeds) {
    put(outer, G.sphereLo, paint('#ffe3a8', { rough: 0.5 }), [x, y, z], [0.0042, 0.006, 0.0032]);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    put(outer, G.sphere, paint(i % 2 ? '#4f8f45' : '#5fa14f', { rough: 0.7 }),
      [Math.sin(a) * 0.036, 0.158, Math.cos(a) * 0.036], [0.028, 0.005, 0.013], [-0.35, a, 0]);
  }
  put(outer, G.cyl, paint('#507e3e'), [0, 0.172, 0], [0.004, 0.022, 0.004]);
  const core = coreBlob('#ffd2c3', '#fff2e7', 0.055, 0.058, 0.055, 0.065, [
    { x: 0.018, y: -0.01, z: 0.04, s: 0.005, color: '#ffe6b3' },
    { x: -0.02, y: 0.018, z: 0.035, s: 0.004, color: '#ffe6b3' },
  ]);
  return { outer, core };
};

BUILDERS.grapes = () => {
  const outer = new THREE.Group();
  const balls = [
    [0, 0.19, 0], [-0.038, 0.163, 0], [0.038, 0.163, 0], [0, 0.142, 0.022],
    [-0.073, 0.126, 0], [0.073, 0.126, 0], [0, 0.102, 0], [-0.037, 0.074, 0],
    [0.037, 0.074, 0], [0, 0.042, 0], [-0.043, 0.108, 0.045], [0.038, 0.109, 0.043],
  ];
  balls.forEach(([x, y, z], i) => {
    const col = i % 3 === 0 ? '#8760c0' : i % 3 === 1 ? '#7c52b5' : '#9269c9';
    put(outer, G.sphere, paint(col, { rough: 0.42 }), [x, y, z], [0.041, 0.039, 0.04]);
    if (i < 4) put(outer, G.sphereLo, paint('#cbb2ee', { rough: 0.3 }), [x - 0.015, y + 0.018, z + 0.027], [0.011, 0.007, 0.008]);
  });
  put(outer, G.cyl, paint('#5f4a2e'), [0, 0.235, 0], [0.0045, 0.044, 0.0045], [0.18, 0, 0]);
  leaf(outer, 0.043, 0.237, 0, 0.04, '#528e43', -0.4, 0.5);
  const core = coreBlob('#d2b0eb', '#f3e3ff', 0.062, 0.068, 0.055, 0.086);
  return { outer, core };
};

BUILDERS.greenapple = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#8ec96b'), [0, 0.08, 0], [0.082, 0.077, 0.08]);
  put(outer, G.sphere, paint('#b5e28c', { rough: 0.4 }), [0.023, 0.11, 0.04], [0.036, 0.02, 0.03]);
  put(outer, G.cyl, paint('#60462c'), [0, 0.158, 0], [0.0045, 0.025, 0.0045]);
  leaf(outer, 0.038, 0.166, 0, 0.036, '#4e8a45', -0.4, 0.3);
  // small cream label on the skin
  put(outer, G.sphereLo, paint('#f5e7b9', { rough: 0.6 }), [0.012, 0.07, 0.077], [0.03, 0.024, 0.007]);
  put(outer, G.sphereLo, paint('#88b5aa'), [0.012, 0.077, 0.081], [0.013, 0.004, 0.004]);
  const core = coreBlob('#edf3bf', '#ffffdd', 0.06, 0.06, 0.06, 0.07, [{ x: 0.022, y: 0.02, z: 0.038, s: 0.01, color: '#f9ffd7' }]);
  return { outer, core };
};

BUILDERS.lemon = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#efcf4c'), [0, 0.068, 0], [0.086, 0.058, 0.06], [0, 0, 0.13]);
  put(outer, G.sphere, paint('#ffe473', { rough: 0.5 }), [0.034, 0.088, 0.022], [0.03, 0.016, 0.024]);
  put(outer, G.sphereLo, paint('#efcf4c'), [0.083, 0.079, 0], [0.011, 0.012, 0.012]);
  put(outer, G.sphereLo, paint('#efcf4c'), [-0.083, 0.058, 0], [0.011, 0.012, 0.012]);
  leaf(outer, 0.015, 0.132, 0, 0.03, '#4e8a45', 0.25, 0.2);
  const core = coreBlob('#ffeb9e', '#fffbd3', 0.065, 0.044, 0.045, 0.068);
  return { outer, core };
};

/* ---- veggies ------------------------------------------------------------- */

BUILDERS.tomato = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#e6543e'), [0, 0.073, 0], [0.084, 0.071, 0.082]);
  put(outer, G.sphere, paint('#f26b50', { rough: 0.5 }), [-0.04, 0.082, 0.012], [0.046, 0.045, 0.052]);
  put(outer, G.sphere, paint('#f26b50', { rough: 0.5 }), [0.042, 0.079, 0.008], [0.045, 0.043, 0.05]);
  put(outer, G.sphere, paint('#ff8a6a', { rough: 0.35 }), [0.022, 0.105, 0.054], [0.03, 0.017, 0.015]);
  put(outer, G.cyl, paint('#50753b'), [0, 0.15, 0], [0.005, 0.024, 0.005]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    put(outer, G.sphere, paint(i % 2 ? '#3e7f40' : '#4a8f49', { rough: 0.7 }),
      [Math.sin(a) * 0.036, 0.143, Math.cos(a) * 0.036], [0.028, 0.005, 0.012], [-0.3, a, 0]);
  }
  const core = coreBlob('#ff8b69', '#ffd2ad', 0.06, 0.052, 0.06, 0.066, [
    { x: 0.018, y: 0.005, z: 0.05, s: 0.008, color: '#ffe2a2' },
    { x: -0.022, y: -0.006, z: 0.045, s: 0.007, color: '#ffe2a2' },
    { x: 0.0, y: 0.024, z: 0.04, s: 0.006, color: '#ffdda0' },
  ]);
  return { outer, core };
};

BUILDERS.lettuce = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#8fc173'), [0, 0.07, 0], [0.082, 0.062, 0.082]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.12;
    put(outer, G.sphere, paint(i % 2 ? '#a3d585' : '#97ca79', { rough: 0.72 }),
      [Math.sin(a) * 0.064, 0.105, Math.cos(a) * 0.064], [0.066, 0.032, 0.041], [0.38, a - Math.PI / 2, 0]);
    put(outer, G.sphere, paint('#c5e69b', { rough: 0.68 }),
      [Math.sin(a + 0.45) * 0.047, 0.125, Math.cos(a + 0.45) * 0.047], [0.047, 0.027, 0.03],
      [0.2, a + 0.45 - Math.PI / 2, 0.15]);
  }
  put(outer, G.sphere, paint('#d2eca9', { rough: 0.65 }), [0, 0.112, 0], [0.044, 0.04, 0.044]);
  const core = coreBlob('#e6f0b5', '#fbffd1', 0.054, 0.047, 0.054, 0.07);
  return { outer, core };
};

BUILDERS.cucumber = () => {
  const outer = new THREE.Group();
  put(outer, new THREE.CapsuleGeometry(0.036, 0.115, 4, 12), paint('#528f55'), [0, 0.098, 0]);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    put(outer, G.sphereLo, paint('#86c180', { rough: 0.65 }),
      [Math.sin(a) * 0.032, 0.025 + i * 0.023, Math.cos(a) * 0.032], [0.006, 0.005, 0.005]);
  }
  put(outer, G.cyl, paint('#486f36'), [0.016, 0.2, 0], [0.0045, 0.022, 0.0045], [0.2, 0, -0.3]);
  leaf(outer, 0.05, 0.204, 0, 0.029, '#4a8745', -0.4, 0.4);
  put(outer, G.sphereLo, paint('#d7e9bb', { rough: 0.35 }), [0.02, 0.135, 0.03], [0.012, 0.031, 0.011], [0, 0, -0.1]);
  const core = new THREE.Group();
  put(core, G.cyl, paint('#cce7a5', { rough: 0.35 }), [0, 0.1, 0], [0.026, 0.15, 0.026]);
  put(core, G.sphere, paint('#cce7a5', { rough: 0.35 }), [0, 0.174, 0], [0.026, 0.015, 0.026]);
  put(core, G.sphere, paint('#efffd4', { rough: 0.3 }), [-0.008, 0.12, 0.019], [0.008, 0.035, 0.006]);
  return { outer, core };
};

BUILDERS.carrot = () => {
  const outer = new THREE.Group();
  put(outer, new THREE.ConeGeometry(0.046, 0.17, 12), paint('#ec8a30'), [0, 0.086, 0]);
  for (let i = 0; i < 4; i++) {
    put(outer, G.torus, paint('#c96f21', { rough: 0.65 }), [0, 0.045 + i * 0.032, 0], [0.039 - i * 0.008, 0.039 - i * 0.008, 0.039 - i * 0.008], [Math.PI / 2, 0, 0]);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5;
    leaf(outer, Math.sin(a) * 0.021, 0.192 + (i % 2) * 0.007, Math.cos(a) * 0.021, 0.041, i % 2 ? '#5a9b4c' : '#4d8a42', Math.sin(a) * 0.26, a);
  }
  put(outer, G.cyl, paint('#5f984f'), [0, 0.176, 0], [0.006, 0.035, 0.006]);
  const core = new THREE.Group();
  put(core, new THREE.ConeGeometry(0.032, 0.135, 10), paint('#ffc07e', { rough: 0.35 }), [0, 0.073, 0]);
  return { outer, core };
};

BUILDERS.onion = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#8e5a9c'), [0, 0.079, 0], [0.08, 0.077, 0.08]);
  put(outer, G.sphere, paint('#9d6aaa', { rough: 0.48 }), [-0.034, 0.06, 0.036], [0.05, 0.06, 0.045]);
  put(outer, G.sphere, paint('#7b4a8a', { rough: 0.6 }), [0.032, 0.118, 0.02], [0.046, 0.04, 0.05]);
  put(outer, new THREE.ConeGeometry(0.03, 0.055, 10), paint('#8e5a9c'), [0, 0.166, 0], [1, 1, 1]);
  put(outer, G.cyl, paint('#63402c'), [0.005, 0.204, 0], [0.0045, 0.03, 0.0045], [0.18, 0, 0.2]);
  for (let i = 0; i < 3; i++) {
    put(outer, G.cyl, paint('#e0d0b9'), [(i - 1) * 0.01, 0.008, 0], [0.002, 0.018, 0.002], [i * 0.3, 0, 0]);
  }
  put(outer, G.sphereLo, paint('#b890c2', { rough: 0.5 }), [0.025, 0.105, 0.058], [0.026, 0.018, 0.012]);
  const core = coreBlob('#f1e1c9', '#fff6e2', 0.06, 0.056, 0.06, 0.07);
  return { outer, core };
};

BUILDERS.corn = () => {
  const outer = new THREE.Group();
  const cornMat = new THREE.MeshStandardMaterial({ map: cornTexture(), roughness: 0.58 });
  put(outer, new THREE.CylinderGeometry(0.043, 0.05, 0.15, 20, 1, true), cornMat, [0, 0.086, 0]);
  put(outer, G.sphere, paint('#f2cc55'), [0, 0.16, 0], [0.043, 0.018, 0.043]);
  put(outer, G.sphere, paint('#e7b83f'), [0, 0.012, 0], [0.05, 0.018, 0.05]);
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1;
    put(outer, G.sphere, paint(i < 2 ? '#6d9f4d' : '#84b35f', { rough: 0.7 }),
      [s * 0.027, 0.042 + i * 0.01, (i < 2 ? 0.026 : -0.025)], [0.025, 0.075, 0.012],
      [i < 2 ? 0.28 : -0.25, i < 2 ? 0.3 : 3.4, s * 0.38]);
  }
  for (let i = 0; i < 3; i++) {
    put(outer, G.cyl, paint('#ffe9a0', { rough: 0.5 }), [(i - 1) * 0.012, 0.186, 0], [0.003, 0.035, 0.003], [0, 0, (i - 1) * 0.3]);
  }
  const core = coreBlob('#ffe6a0', '#fff7c5', 0.038, 0.07, 0.038, 0.09);
  return { outer, core };
};

/* ---- sweets -------------------------------------------------------------- */

BUILDERS.creamcup = () => {
  const outer = new THREE.Group();
  put(outer, new THREE.CylinderGeometry(0.049, 0.037, 0.095, 18), paint('#f8edda'), [0, 0.05, 0]);
  put(outer, new THREE.CylinderGeometry(0.0505, 0.046, 0.023, 18), paint('#f5afb7', { rough: 0.5 }), [0, 0.08, 0]);
  put(outer, G.cyl, paint('#f4e2c8'), [0, 0.101, 0], [0.044, 0.012, 0.044]);
  put(outer, G.sphere, paint('#fff6e7', { rough: 0.45 }), [0, 0.113, 0], [0.036, 0.018, 0.036]);
  put(outer, G.sphere, paint('#fff9ee', { rough: 0.4 }), [0.004, 0.126, 0.004], [0.025, 0.017, 0.025]);
  put(outer, G.sphere, paint('#fffaf0', { rough: 0.4 }), [0.0, 0.139, 0.0], [0.013, 0.018, 0.013]);
  for (const [x, y, z, s] of [[0.02, 0.11, 0.025, 0.014], [-0.022, 0.11, 0.02, 0.013], [0.0, 0.112, -0.024, 0.012]]) {
    put(outer, G.sphere, paint('#e7525e', { rough: 0.4 }), [x, y, z], [s, s * 0.92, s]);
  }
  leaf(outer, 0.016, 0.148, 0.0, 0.024, '#538d49', -0.25, 0.5);
  put(outer, G.plane, new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (c) => {
    c.fillStyle = '#fff3dc'; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = '#e0a4ab'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 120);
    c.fillStyle = '#b2525e'; c.textAlign = 'center'; c.font = `700 45px ${SERIF}`; c.fillText('草莓', 128, 60);
    c.font = `700 17px ${SANS}`; c.fillText('BERRY CUP', 128, 100);
  }), roughness: 0.7 }), [0, 0.043, 0.0455], [0.06, 0.032, 1]);
  const core = coreBlob('#ffd8d0', '#fff2e8', 0.044, 0.052, 0.044, 0.056, [{ x: 0.01, y: 0.01, z: 0.03, s: 0.008, color: '#f8a3ac' }]);
  return { outer, core };
};

BUILDERS.pudding = () => {
  const outer = new THREE.Group();
  put(outer, new THREE.CylinderGeometry(0.067, 0.072, 0.008, 20), paint('#f4e4c6'), [0, 0.004, 0]);
  put(outer, new THREE.CylinderGeometry(0.044, 0.057, 0.085, 20), paint('#f4cf7a'), [0, 0.049, 0]);
  put(outer, new THREE.CylinderGeometry(0.041, 0.044, 0.014, 20), paint('#8d4d27', { rough: 0.4 }), [0, 0.097, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    put(outer, G.sphere, paint('#8d4d27', { rough: 0.4 }), [Math.sin(a) * 0.04, 0.091, Math.cos(a) * 0.04], [0.012, 0.022, 0.01]);
  }
  put(outer, G.sphere, paint('#fff3d7', { rough: 0.35 }), [0.012, 0.107, 0.006], [0.02, 0.014, 0.02]);
  put(outer, G.sphere, paint('#f3a65e', { rough: 0.4 }), [0.021, 0.112, 0.015], [0.008, 0.008, 0.008]);
  const core = coreBlob('#ffe2a0', '#fff6ce', 0.05, 0.045, 0.05, 0.06);
  return { outer, core };
};

BUILDERS.sandwich = () => {
  const outer = new THREE.Group();
  put(outer, G.rounded, paint('#dbaa67'), [0, 0.026, 0], [0.118, 0.052, 0.074]);
  put(outer, G.rounded, paint('#e2b576', { rough: 0.62 }), [0, 0.115, 0], [0.118, 0.052, 0.074]);
  put(outer, G.rounded, paint('#c18f52'), [0, 0.012, 0], [0.106, 0.018, 0.065]);
  put(outer, G.rounded, paint('#fff3d7', { rough: 0.5 }), [0, 0.07, 0], [0.108, 0.046, 0.063]);
  // gentle cream bulges
  put(outer, G.sphere, paint('#fff3d7', { rough: 0.5 }), [-0.03, 0.068, 0.05], [0.036, 0.019, 0.012]);
  put(outer, G.sphere, paint('#fff3d7', { rough: 0.5 }), [0.034, 0.072, 0.047], [0.026, 0.016, 0.012]);
  for (let i = 0; i < 5; i++) {
    put(outer, G.sphereLo, paint('#fff5de', { rough: 0.7 }), [(-0.04 + i * 0.02), 0.143, 0.01 + (i % 2) * 0.015], [0.004, 0.003, 0.004]);
  }
  put(outer, G.plane, new THREE.MeshStandardMaterial({ map: canvasTex(160, 160, (c) => {
    c.fillStyle = '#f9ead0'; c.beginPath(); c.arc(80, 80, 62, 0, TAU); c.fill();
    c.strokeStyle = '#c78e4a'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#a77038'; c.font = `700 42px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('奶', 80, 85);
  }), roughness: 0.75, transparent: true }), [0, 0.113, 0.038], [0.034, 0.034, 1]);
  const core = coreBlob('#fff2d0', '#fffbea', 0.052, 0.04, 0.052, 0.063);
  return { outer, core };
};

BUILDERS.donut = () => {
  const outer = new THREE.Group();
  put(outer, new THREE.TorusGeometry(0.046, 0.024, 10, 22), paint('#dba25f'), [0, 0.026, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  put(outer, new THREE.TorusGeometry(0.047, 0.014, 8, 22), paint('#eb99b5', { rough: 0.35 }), [0, 0.038, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const colors = ['#fff3de', '#ffe28a', '#8fd3da', '#c9acec', '#f5f0e3'];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.35 + 0.2;
    put(outer, G.box, paint(colors[i % colors.length], { rough: 0.5 }), [Math.cos(a) * 0.046, 0.052 + (i % 3) * 0.002, Math.sin(a) * 0.046],
      [0.011, 0.0035, 0.0035], [0, a + i * 0.4, 0.2]);
  }
  const core = coreBlob('#ffe5d3', '#fff6e7', 0.047, 0.028, 0.047, 0.031, [{ x: 0, y: 0, z: 0.02, s: 0.007, color: '#f7bdc8' }]);
  return { outer, core };
};

BUILDERS.eggtart = () => {
  const outer = new THREE.Group();
  put(outer, new THREE.CylinderGeometry(0.056, 0.043, 0.048, 20), paint('#d39c5e'), [0, 0.027, 0]);
  put(outer, G.torus, paint('#edbd7d', { rough: 0.62 }), [0, 0.049, 0], [0.053, 0.053, 0.022], [Math.PI / 2, 0, 0]);
  put(outer, new THREE.CylinderGeometry(0.047, 0.048, 0.012, 20), paint('#ffd46b', { rough: 0.42 }), [0, 0.051, 0]);
  for (const [x, z, s] of [[0.018, 0.02, 0.013], [-0.022, 0.012, 0.01], [0.004, -0.026, 0.009], [-0.012, -0.014, 0.007], [0.03, -0.012, 0.007]]) {
    put(outer, G.sphereLo, paint('#7c421e', { rough: 0.5 }), [x, 0.057, z], [s, 0.0035, s]);
  }
  // fluted pastry edge
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    put(outer, G.sphere, paint(i % 2 ? '#e0ad6d' : '#c99253', { rough: 0.7 }),
      [Math.sin(a) * 0.052, 0.032, Math.cos(a) * 0.052], [0.01, 0.026, 0.011], [0, a, 0]);
  }
  const core = coreBlob('#ffe2a3', '#fff7d0', 0.047, 0.026, 0.047, 0.036);
  return { outer, core };
};

BUILDERS.daifuku = () => {
  const outer = new THREE.Group();
  put(outer, G.sphere, paint('#9bc787'), [0, 0.06, 0], [0.075, 0.057, 0.075]);
  put(outer, G.sphere, paint('#aad497', { rough: 0.48 }), [-0.026, 0.075, 0.02], [0.052, 0.04, 0.05]);
  const dots = [[-0.03, 0.104, 0.022], [0.034, 0.099, 0.012], [0.003, 0.112, 0.01], [-0.01, 0.088, 0.06], [0.044, 0.07, 0.038], [-0.045, 0.072, 0.031], [0.017, 0.108, 0.035]];
  for (const [x, y, z] of dots) put(outer, G.sphereLo, paint('#f6f8e8', { rough: 0.8 }), [x, y, z], [0.008, 0.003, 0.006]);
  leaf(outer, 0.014, 0.122, 0, 0.023, '#5a914a', -0.2, 0.4);
  const core = coreBlob('#edf1c8', '#fbfedc', 0.052, 0.04, 0.052, 0.055);
  return { outer, core };
};

/* ---- chilled drinks ------------------------------------------------------ */

function buildCan(outer, core, def, colors) {
  const r = 0.033;
  const h = 0.112;
  put(outer, new THREE.CylinderGeometry(r, r, h, 20, 1, true), canMaterial(def), [0, h / 2 + 0.004, 0]);
  const metal = paint('#c7c5c0', { rough: 0.28, metal: 0.55 });
  put(outer, G.cyl, metal, [0, 0.006, 0], [r * 1.02, 0.008, r * 1.02]);
  put(outer, G.cyl, metal, [0, h + 0.003, 0], [r * 1.02, 0.008, r * 1.02]);
  put(outer, G.cyl, paint('#dedcd6', { rough: 0.3, metal: 0.5 }), [0, h + 0.007, 0], [r * 0.9, 0.004, r * 0.9]);
  put(outer, G.box, paint('#8f9696', { metal: 0.45, rough: 0.3 }), [0.006, h + 0.0095, 0], [0.014, 0.0012, 0.005]);
  put(core, G.cyl, paint(colors[0], { rough: 0.24 }), [0, h * 0.5, 0], [r * 0.82, h * 0.9, r * 0.82]);
  put(core, G.sphere, paint(colors[1], { rough: 0.24 }), [0, h * 0.95, 0], [r * 0.82, r * 0.5, r * 0.82]);
  put(core, G.sphere, paint(colors[1], { rough: 0.24 }), [0, h * 0.05, 0], [r * 0.82, r * 0.5, r * 0.82]);
  put(core, G.sphereLo, paint('#ffffff', { rough: 0.25 }), [-0.01, h * 0.62, 0.026], [0.007, 0.02, 0.004]);
}

function buildBottle(outer, core, def) {
  const pts = [
    [0, 0], [0.025, 0], [0.031, 0.011], [0.031, 0.063], [0.026, 0.076],
    [0.014, 0.086], [0.011, 0.089], [0.011, 0.101], [0.014, 0.103], [0.014, 0.112], [0, 0.112],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = new THREE.LatheGeometry(pts, 16);
  const liquid = { matchamilk: '#9bb985', icedcoffee: '#6e4a36', lacto: '#e4f0f1' }[def.id] || '#ecdcb8';
  put(outer, lathe, paint(liquid, { rough: 0.38 }), [0, 0, 0]);
  put(outer, G.cyl, paint(def.id === 'lacto' ? '#6aaed2' : '#e9e6d5', { rough: 0.45 }), [0, 0.119, 0], [0.0155, 0.018, 0.0155]);
  put(outer, G.cyl, paint('#e7e5db', { rough: 0.5 }), [0, 0.108, 0], [0.0145, 0.004, 0.0145]);
  put(outer, G.plane, bottleLabelMaterial(def), [0, 0.045, 0.0315], [0.05, 0.045, 1]);
  put(core, G.cyl, paint(liquid, { rough: 0.25 }), [0, 0.052, 0], [0.024, 0.083, 0.024]);
  put(core, G.sphere, paint(liquid, { rough: 0.25 }), [0, 0.094, 0], [0.021, 0.014, 0.021]);
  put(core, G.sphereLo, paint('#ffffff', { rough: 0.3 }), [-0.007, 0.065, 0.021], [0.006, 0.018, 0.003]);
}

BUILDERS.peachsoda = () => {
  const outer = new THREE.Group(), core = new THREE.Group();
  buildCan(outer, core, PRODUCTS.find((p) => p.id === 'peachsoda'), ['#ffd2b6', '#ffe8d8']);
  return { outer, core };
};
BUILDERS.seasalt = () => {
  const outer = new THREE.Group(), core = new THREE.Group();
  buildCan(outer, core, PRODUCTS.find((p) => p.id === 'seasalt'), ['#b3f0ea', '#e3fbf7']);
  return { outer, core };
};
BUILDERS.matchamilk = () => {
  const outer = new THREE.Group(), core = new THREE.Group();
  buildBottle(outer, core, PRODUCTS.find((p) => p.id === 'matchamilk'));
  return { outer, core };
};
BUILDERS.icedcoffee = () => {
  const outer = new THREE.Group(), core = new THREE.Group();
  buildCan(outer, core, PRODUCTS.find((p) => p.id === 'icedcoffee'), ['#9a6b46', '#c19468']);
  return { outer, core };
};
BUILDERS.berrysoda = () => {
  const outer = new THREE.Group(), core = new THREE.Group();
  buildCan(outer, core, PRODUCTS.find((p) => p.id === 'berrysoda'), ['#ffc0cf', '#ffe1e9']);
  return { outer, core };
};
BUILDERS.lacto = () => {
  const outer = new THREE.Group(), core = new THREE.Group();
  buildBottle(outer, core, PRODUCTS.find((p) => p.id === 'lacto'));
  return { outer, core };
};

/* --------------------------------------------------------------------------
   Fracture layer
   The shop keeps the original 24 intact models. The helpers below only build
   what becomes visible *after* a shell gives way: the same crisp skin with an
   irregular bite missing, a thick folded lip around that opening, and a few
   lifted flakes. Keeping this layer separate means the shelf models and their
   silhouettes stay exactly as they were.
   -------------------------------------------------------------------------- */

function seededRandom(def) {
  let seed = 17;
  for (let i = 0; i < def.id.length; i++) seed = (seed * 31 + def.id.charCodeAt(i)) >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const gelCache = new Map();
function gelPaint(hex, opacity = 0.84, rough = 0.13) {
  const key = `${hex}|${opacity}|${rough}`;
  let mat = gelCache.get(key);
  if (!mat) {
    mat = new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: rough,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity > 0.72,
    });
    gelCache.set(key, mat);
  }
  return mat;
}

function bodyCentre(outer) {
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const add = new THREE.Vector3();
  let weight = 0;
  outer.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    box.setFromObject(o);
    box.getSize(size);
    add.copy(box.getCenter(new THREE.Vector3()));
    // Solid main forms dominate; thin stems, labels and highlight dots do not.
    const w = Math.max(0.00001, size.x * size.y * size.z);
    centre.addScaledVector(add, w);
    weight += w;
  });
  if (weight > 0) centre.multiplyScalar(1 / weight);
  return centre;
}

function buildRuptureLayer(outer, root, box, def, core) {
  root.updateMatrixWorld(true);
  const fx = SQUISH_FX[def.id] || { color: '#f1c27c', light: '#fff2d7', kind: 'juice' };
  const rnd = seededRandom(def);
  const size = box.getSize(new THREE.Vector3());
  // A round hole is wrong for a long carrot, a flat tart or a tall can.  Fit
  // the tear to the hidden filling that will actually be revealed: this keeps
  // the thick lip on the original body instead of floating around slim forms.
  core.updateWorldMatrix(true, false);
  const inv = root.matrixWorld.clone().invert();
  const cBox = new THREE.Box3().setFromObject(core).applyMatrix4(inv);
  const cSize = cBox.getSize(new THREE.Vector3());
  const centre = cBox.getCenter(new THREE.Vector3());
  const topTear = def.id === 'eggtart' || def.id === 'donut';
  const rx = clamp(Math.min(cSize.x * 0.40, Math.max(0.020, size.x * 0.255)), 0.018, 0.056);
  const depth = topTear ? cSize.z : cSize.y;
  const outerDepth = topTear ? size.z : size.y;
  const ry = clamp(Math.min(depth * 0.36, Math.max(0.020, outerDepth * 0.32)), 0.018, 0.054);
  const phaseA = rnd() * TAU;
  const phaseB = rnd() * TAU;
  const boundary = (a) => (
    1 + Math.sin(a * 3 + phaseA) * 0.12 + Math.sin(a * 7 + phaseB) * 0.075
    + Math.sin(a * 11 - phaseA) * 0.05 + Math.sin(a * 19 + phaseB) * 0.03
  );

  const rupture = new THREE.Group();
  rupture.name = 'squishy_rupture';
  rupture.visible = false;

  // The broken skin is cut from the real outer meshes, so colour, labels,
  // speckles and texture stay those of the original product.
  const skin = new THREE.Group();
  skin.name = 'rupture_shell';
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();
  let removedFrontZ = 0;
  let removedFrontCount = 0;

  outer.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.visible === false) return;
    const source = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const pos = source.getAttribute('position');
    const nor = source.getAttribute('normal');
    const uv = source.getAttribute('uv');
    if (!pos || !nor) return;
    normalMat.getNormalMatrix(o.matrixWorld);
    const keptPos = [];
    const keptNor = [];
    const keptUv = [];
    for (let i = 0; i < pos.count; i += 3) {
      p0.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      p1.fromBufferAttribute(pos, i + 1).applyMatrix4(o.matrixWorld);
      p2.fromBufferAttribute(pos, i + 2).applyMatrix4(o.matrixWorld);
      mid.copy(p0).add(p1).add(p2).multiplyScalar(1 / 3);
      n.fromBufferAttribute(nor, i).applyMatrix3(normalMat).normalize();
      const dx = (mid.x - centre.x) / rx;
      const dv = topTear ? (mid.z - centre.z) / ry : (mid.y - centre.y) / ry;
      const inside = Math.hypot(dx, dv) < boundary(Math.atan2(dv, dx));
      // Only the near/front-facing skin opens; the rear skin stays as a cup
      // behind the filling, which gives the hole real depth from any angle.
      if (inside && (topTear ? n.y > 0.1 : n.z > 0.02)) {
        // Sample the actual front surface so the thick torn lip sits on the
        // original product instead of hovering in front of it.
        removedFrontZ += topTear ? mid.y : mid.z;
        removedFrontCount += 1;
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const q = k === 0 ? p0 : k === 1 ? p1 : p2;
        keptPos.push(q.x, q.y, q.z);
        n.fromBufferAttribute(nor, i + k).applyMatrix3(normalMat).normalize();
        keptNor.push(n.x, n.y, n.z);
        if (uv) keptUv.push(uv.getX(i + k), uv.getY(i + k));
      }
    }
    if (!keptPos.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(keptPos, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(keptNor, 3));
    if (uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(keptUv, 2));
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, o.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    skin.add(mesh);
  });
  rupture.add(skin);

  const lipZ = removedFrontCount
    ? removedFrontZ / removedFrontCount - 0.0015
    : (topTear ? centre.y : centre.z + cSize.z * 0.32);
  // A thick, ragged, folded lip hides the paper edge of the cut triangles.
  const lipShape = new THREE.Shape();
  const N = 46;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const rr = boundary(a) + 0.19 + Math.sin(a * 9 + phaseA) * 0.035;
    const x = Math.cos(a) * rx * rr;
    const y = Math.sin(a) * ry * rr;
    if (i === 0) lipShape.moveTo(x, y); else lipShape.lineTo(x, y);
  }
  lipShape.closePath();
  const bore = new THREE.Path();
  for (let i = N - 1; i >= 0; i--) {
    const a = (i / N) * TAU;
    const rr = boundary(a) * 0.87;
    const x = Math.cos(a) * rx * rr;
    const y = Math.sin(a) * ry * rr;
    if (i === N - 1) bore.moveTo(x, y); else bore.lineTo(x, y);
  }
  bore.closePath();
  lipShape.holes.push(bore);
  const lipGeo = new THREE.ExtrudeGeometry(lipShape, {
    depth: Math.min(0.007, Math.max(0.004, Math.min(rx, ry) * 0.14)),
    bevelEnabled: true, bevelSize: 0.0017, bevelThickness: 0.0017,
    bevelSegments: 2, curveSegments: 1, steps: 1,
  });
  const lip = new THREE.Mesh(lipGeo, paint(topTear ? (def.id === 'eggtart' ? '#e6b16f' : '#f0a0b8') : fx.light, { rough: 0.32 }));
  if (topTear) {
    lip.position.set(centre.x, lipZ, centre.z);
    lip.rotation.x = -Math.PI / 2;
  } else {
    lip.position.set(centre.x, centre.y, lipZ);
  }
  lip.castShadow = true;
  lip.receiveShadow = true;
  rupture.add(lip);

  // A handful of lifted chips around the rim; some are the outer colour,
  // some catch the pale inside like torn crisp skin.
  const loose = new THREE.Group();
  loose.name = 'rupture_chips';
  const chipColours = [fx.color, fx.light, fx.color];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.35 + (rnd() - 0.5) * 0.25;
    const rr = 1.34 + rnd() * 0.2;
    const chipShape = new THREE.Shape();
    const sides = 5;
    const dim = Math.min(rx, ry) * (0.27 + rnd() * 0.16);
    for (let k = 0; k < sides; k++) {
      const b = (k / sides) * TAU + rnd() * 0.3;
      const d = dim * (0.65 + rnd() * 0.55);
      const x = Math.cos(b) * d;
      const y = Math.sin(b) * d;
      if (k === 0) chipShape.moveTo(x, y); else chipShape.lineTo(x, y);
    }
    chipShape.closePath();
    const chipGeo = new THREE.ExtrudeGeometry(chipShape, {
      depth: 0.004, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012,
      bevelSegments: 1, curveSegments: 1, steps: 1,
    });
    const chip = new THREE.Mesh(chipGeo, paint(chipColours[i % 3], { rough: 0.34 }));
    if (topTear) {
      chip.position.set(
        centre.x + Math.cos(a) * rx * rr,
        lipZ + 0.006 + i * 0.0012,
        centre.z + Math.sin(a) * ry * rr,
      );
    } else {
      chip.position.set(
        centre.x + Math.cos(a) * rx * rr,
        centre.y + Math.sin(a) * ry * rr,
        lipZ + 0.006 + i * 0.0012,
      );
    }
    chip.rotation.set((rnd() - 0.5) * 1.3, (rnd() - 0.5) * 1.3, rnd() * TAU);
    chip.castShadow = true;
    loose.add(chip);
  }
  rupture.add(loose);
  return { rupture, centre, radius: Math.max(rx, ry), frontZ: topTear ? centre.z : lipZ };
}

function enrichCore(core, def) {
  const fx = SQUISH_FX[def.id] || { color: '#f1c27c', light: '#fff2d7', kind: 'juice' };
  const rnd = seededRandom({ id: `${def.id}-filling` });
  // The original filling is kept, but wet things read best with a tight wet
  // highlight. These material clones are on the hidden core only.
  core.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const src = o.material;
    if (!src.isMeshStandardMaterial) return;
    const mat = new THREE.MeshPhysicalMaterial({
      color: src.color.clone(),
      map: src.map || null,
      roughness: Math.min(0.25, (src.roughness ?? 0.6) * 0.56),
      metalness: src.metalness ?? 0,
      clearcoat: 0.8,
      clearcoatRoughness: 0.16,
      emissive: src.color.clone().multiplyScalar(0.055),
    });
    o.material = mat;
  });
  core.updateMatrixWorld(true);
  const cbox = new THREE.Box3().setFromObject(core);
  const cs = cbox.getSize(new THREE.Vector3());
  const cc = cbox.getCenter(new THREE.Vector3());
  const detail = new THREE.Group();
  detail.name = 'filling_details';
  core.add(detail);

  const frontAt = (dx, dy) => {
    const u = dx / (cs.x * 0.5);
    const v = dy / (cs.y * 0.5);
    return cc.z + cs.z * 0.47 * Math.sqrt(Math.max(0.05, 1 - u * u - v * v)) + 0.0015;
  };
  const addDrop = (dx, dy, s, hex, opacity = 0.8, stretch = 1) => {
    return put(
      detail, G.sphereLo, gelPaint(hex, opacity),
      [cc.x + dx, cc.y + dy, frontAt(dx, dy)],
      [s, s * stretch, s * 0.58],
      [0, 0, (rnd() - 0.5) * 0.7],
    );
  };

  if (fx.kind === 'cream' || fx.kind === 'custard' || fx.kind === 'milk') {
    // A glossy ribbon of cream folded across the exposed centre.
    const w = cs.x * 0.28;
    const h = cs.y * 0.27;
    const curl = [
      [-0.82, 0.2], [-0.32, 0.38], [0.42, 0.22], [0.6, -0.03],
      [0.18, -0.24], [-0.32, -0.18], [-0.55, -0.32],
    ];
    const pts = curl.map(([u, v]) => {
      const dx = u * w;
      const dy = v * h;
      return new THREE.Vector3(cc.x + dx, cc.y + dy, frontAt(dx, dy) + 0.002);
    });
    const swirlHex = fx.kind === 'custard' ? '#b96d2c' : fx.light;
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, Math.min(cs.x, cs.y) * 0.055, 6, false),
      gelPaint(swirlHex, fx.kind === 'custard' ? 0.86 : 0.92, 0.17),
    );
    tube.castShadow = false;
    detail.add(tube);
  }

  const count = fx.kind === 'fizz' ? 16 : fx.seed ? 13 : 9;
  for (let i = 0; i < count; i++) {
    const a = i * 2.399 + rnd() * 0.45;
    const rr = Math.sqrt((i + 0.35) / count) * (fx.kind === 'fizz' ? 0.78 : 0.66);
    const dx = Math.cos(a) * cs.x * 0.46 * rr;
    const dy = Math.sin(a) * cs.y * 0.42 * rr;
    if (fx.kind === 'fizz') {
      addDrop(dx, dy, Math.min(cs.x, cs.y) * (0.035 + rnd() * 0.035), i % 3 === 0 ? '#ffffff' : fx.light, 0.5, 1);
    } else if (fx.seed && i % 2 === 0) {
      addDrop(dx, dy, Math.min(cs.x, cs.y) * (0.048 + rnd() * 0.026), fx.seed, 0.93, 0.68);
    } else {
      const hue = fx.kind === 'juice' || fx.kind === 'jam' ? fx.light : fx.light;
      addDrop(dx, dy, Math.min(cs.x, cs.y) * (0.048 + rnd() * 0.034), hue, 0.72, 1.05);
    }
  }

  if (def.id === 'eggtart') {
    // The tart opens upward, so its warm custard needs to catch the light on
    // top rather than on the front face hidden under the pastry rim.
    const topY = (dx, dz) => cc.y + cs.y * 0.47
      - (dx * dx + dz * dz) / (cs.x * cs.x) * cs.y * 0.82;
    put(
      detail, G.sphere, gelPaint('#ffd05a', 0.97, 0.17),
      [cc.x, cc.y + cs.y * 0.45, cc.z],
      [cs.x * 0.245, cs.y * 0.19, cs.z * 0.245],
    );
    const ribbon = [
      [-0.52, 0.08], [-0.27, 0.3], [0.04, 0.22], [0.31, 0.04], [0.16, -0.22], [-0.18, -0.28], [-0.4, -0.13],
    ].map(([u, v]) => {
      const dx = u * cs.x * 0.28;
      const dz = v * cs.z * 0.28;
      return new THREE.Vector3(cc.x + dx, topY(dx, dz) + 0.006, cc.z + dz);
    });
    const caramel = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribbon), 18, cs.x * 0.036, 6, false),
      gelPaint('#aa5728', 0.97, 0.16),
    );
    caramel.castShadow = false;
    detail.add(caramel);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.399 + 0.4;
      const rr = 0.22 + (i % 3) * 0.11;
      const dx = Math.cos(a) * cs.x * rr * 0.62;
      const dz = Math.sin(a) * cs.z * rr * 0.62;
      put(
        detail, G.sphereLo, gelPaint(i % 2 ? '#fff1a4' : '#ffb542', 0.93, 0.12),
        [cc.x + dx, topY(dx, dz) + 0.004, cc.z + dz],
        [cs.x * 0.043, cs.y * 0.022, cs.z * 0.043],
      );
    }
  }

  if (fx.kind === 'milk' || fx.kind === 'fizz' || fx.kind === 'cream') {
    // Little froth pearls around the upper lip of the filling.
    for (let i = 0; i < 5; i++) {
      const dx = (rnd() - 0.5) * cs.x * 0.44;
      const dy = cs.y * 0.18 + rnd() * cs.y * 0.15;
      addDrop(dx, dy, Math.min(cs.x, cs.y) * (0.055 + rnd() * 0.03), '#fffdf5', 0.86, 0.9);
    }
  }
  return core;
}

export function buildSquishyTemplate(def) {
  const builder = BUILDERS[def.id];
  if (!builder) throw new Error(`No squishy builder for ${def.id}`);
  const { outer, core } = builder();
  const root = new THREE.Group();
  root.name = `squishy_${def.id}`;
  outer.name = 'squishy_shell';
  core.name = 'squishy_core';
  root.add(outer, core);
  core.visible = false;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(outer);

  // Only the new fracture + filling-detail layers are added. The outer object
  // graph from BUILDERS is never rebuilt or replaced.
  enrichCore(core, def);
  // Measure the enriched filling so the tear is fitted to its final silhouette.
  const rupture = buildRuptureLayer(outer, root, box, def, core);
  root.add(rupture.rupture);
  core.visible = false;
  root.userData.defId = def.id;
  root.userData.fractureCentre = rupture.centre.clone();
  root.userData.fractureRadius = rupture.radius;
  root.userData.fractureFrontZ = rupture.frontZ;
  return root;
}
