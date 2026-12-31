/* ==========================================================================
   HOSHI MART · CRISP LAB — squishy-products.js
   The 44 "crispy squishy" products that live on the shop shelves.
   Every product is built from tiny Three.js primitives at runtime: outer
   crisp shell, soft core, and a few readable details (calyx, glaze, label).
   No external models or textures are used.

   Surface design system: "Warm Confection × Macro Realism" (design system v1).
   Silhouette and chibi proportions are unchanged; realism comes from surface
   micro-structure in three layers, in order of importance —
   roughness mottling > bump relief > colour noise.  Colour is carried by the
   base colour (H ±4°, S +6–10%, L −3–6% against the old values so ACES keeps
   the saturation), and the confectionery sweetness comes from a clearcoat
   glaze rather than from the albedo.  Eleven procedural detail maps are shared
   by all 24 products and by every clone on the shelves.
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
  { id: 'watermelon', name: '西瓜切片', en: 'WATERMELON', cat: 'fruit', thin: 0.4, hard: 2, verdict: '沙瓤爆汁', note: '一块立着的西瓜，红瓤里嵌着黑籽，绿皮是薄薄的脆衣。' },
  { id: 'pineapple', name: '小菠萝', en: 'PINEAPPLE', cat: 'fruit', thin: 0.6, hard: 3, verdict: '酸甜多汁', note: '菱形果眼一颗挨一颗，头顶还带着一簇绿冠。' },
  { id: 'banana', name: '香蕉', en: 'BANANA', cat: 'fruit', thin: 0.5, hard: 2, verdict: '绵软香甜', note: '弯弯的一根，黄皮上带着一点青涩的尖。' },
  { id: 'avocado', name: '牛油果', en: 'AVOCADO', cat: 'fruit', thin: 0.5, hard: 2, verdict: '绵密油润', note: '切开的一半，淡绿果肉中间卧着一颗圆滚滚的果核。' },
  { id: 'cherry', name: '双樱桃', en: 'CHERRIES', cat: 'fruit', thin: 0.3, hard: 1, verdict: '脆弹爆浆', note: '两颗连蒂的红樱桃，亮得能照出灯光。' },

  // ---- VEGGIE -------------------------------------------------------------
  { id: 'tomato', name: '番茄', en: 'TOMATO', cat: 'veg', thin: 0.4, hard: 2, verdict: '爆浆绵密', note: '番茄薄衣，底下藏着一整颗流心。' },
  { id: 'lettuce', name: '奶油生菜', en: 'BUTTER LETTUCE', cat: 'veg', thin: 0.3, hard: 1, verdict: '脆嫩清甜', note: '一层一层剥开，越往心里越甜。' },
  { id: 'cucumber', name: '水果黄瓜', en: 'CUCUMBER', cat: 'veg', thin: 0.5, hard: 2, verdict: '水润清脆', note: '拍拍它，能听见夏天清脆的回声。' },
  { id: 'carrot', name: '胡萝卜', en: 'CARROT', cat: 'veg', thin: 0.8, hard: 4, verdict: '硬脆扎实', note: '胡萝卜的硬壳要攒够一口气。' },
  { id: 'onion', name: '紫皮洋葱', en: 'RED ONION', cat: 'veg', thin: 0.7, hard: 3, verdict: '辛辣酥脆', note: '紫色外衣真的会让人掉眼泪吗？' },
  { id: 'corn', name: '甜玉米', en: 'SWEET CORN', cat: 'veg', thin: 0.9, hard: 4, verdict: '颗粒爆脆', note: '一粒一粒的脆壳，黄得发亮。' },
  { id: 'pumpkin', name: '小南瓜', en: 'PUMPKIN', cat: 'veg', thin: 0.8, hard: 3, verdict: '粉糯香甜', note: '一瓣一瓣的橙皮，顶部一截青藤还没摘掉。' },
  { id: 'eggplant', name: '紫茄子', en: 'EGGPLANT', cat: 'veg', thin: 0.5, hard: 2, verdict: '软糯细嫩', note: '紫得发亮的茄子，绿萼像一顶小帽子。' },
  { id: 'mushroom', name: '褐蘑菇', en: 'MUSHROOM', cat: 'veg', thin: 0.6, hard: 2, verdict: '鲜嫩弹牙', note: '圆滚滚的褐色菇伞，翻过来能看见浅色菌褶。' },
  { id: 'bellpepper', name: '青甜椒', en: 'BELL PEPPER', cat: 'veg', thin: 0.6, hard: 3, verdict: '清脆多汁', note: '四个鼓鼓的瓣，切开满是清甜的汁水。' },
  { id: 'broccoli', name: '西兰花', en: 'BROCCOLI', cat: 'veg', thin: 0.5, hard: 2, verdict: '脆嫩爽口', note: '一簇深绿的小花球，捏碎后是清甜的菜心。' },

  // ---- SWEET --------------------------------------------------------------
  { id: 'creamcup', name: '草莓奶油杯', en: 'BERRY CREAM CUP', cat: 'sweet', thin: 0.5, hard: 2, verdict: '绵密奶香', note: '奶油和草莓一层一层叠起来的小甜杯。' },
  { id: 'pudding', name: '月见布丁', en: 'MOON PUDDING', cat: 'sweet', thin: 1.2, hard: 4, verdict: '浓稠焦糖', note: '焦糖脆壳下面，是月亮一样的浅黄色。' },
  { id: 'sandwich', name: '奶油夹心面包', en: 'CREAM BREAD', cat: 'sweet', thin: 0.8, hard: 3, verdict: '松软奶香', note: '热乎乎的面包，中间夹着凉凉的奶油。' },
  { id: 'donut', name: '草莓糖霜甜甜圈', en: 'STRAWBERRY DONUT', cat: 'sweet', thin: 0.6, hard: 2, verdict: '甜脆糖衣', note: '粉红糖霜上撒着彩糖，一捏就碎成小星星。' },
  { id: 'eggtart', name: '葡式蛋挞', en: 'EGG TART', cat: 'sweet', thin: 0.9, hard: 3, verdict: '层层酥皮', note: '酥皮簌簌落下，中间的蛋奶还是软的。' },
  { id: 'daifuku', name: '抹茶大福', en: 'MATCHA DAIFUKU', cat: 'sweet', thin: 0.5, hard: 1, verdict: '糯叽叽', note: '糯米外皮软软的，抹茶馅带着一点苦。' },
  { id: 'toast', name: '黄油吐司', en: 'BUTTER TOAST', cat: 'sweet', thin: 0.7, hard: 3, verdict: '松软拉丝', note: '烤得微焦的厚吐司，顶上化着一小块黄油。' },
  { id: 'croissant', name: '焦糖可颂', en: 'CROISSANT', cat: 'sweet', thin: 0.7, hard: 3, verdict: '层层酥脆', note: '弯弯的牛角包，一捏就簌簌掉酥皮。' },
  { id: 'onigiri', name: '三角饭团', en: 'ONIGIRI', cat: 'sweet', thin: 0.5, hard: 2, verdict: '米香扎实', note: '裹着海苔的三角饭团，米粒颗颗分明。' },
  { id: 'takoyaki', name: '章鱼小丸子', en: 'TAKOYAKI', cat: 'sweet', thin: 0.4, hard: 1, verdict: '外脆内糯', note: '刷了照烧汁和蛋黄酱的小丸子，还在冒热气。' },
  { id: 'cupcake', name: '草莓纸杯蛋糕', en: 'CUPCAKE', cat: 'sweet', thin: 0.5, hard: 2, verdict: '奶油绵密', note: '纸杯里挤满奶油霜，撒着彩糖和一颗樱桃。' },
  { id: 'waffle', name: '枫糖华夫饼', en: 'WAFFLE', cat: 'sweet', thin: 0.8, hard: 3, verdict: '格子酥香', note: '格子间淋满枫糖浆，黄油正慢慢化开。' },

  // ---- CHILL --------------------------------------------------------------
  { id: 'peachsoda', name: '蜜桃汽水罐', en: 'PEACH SODA', cat: 'chill', thin: 0.7, hard: 2, verdict: '沁凉起泡', note: '白桃味的泡泡在舌尖噼里啪啦散开。' },
  { id: 'seasalt', name: '海盐苏打', en: 'SEA SALT SODA', cat: 'chill', thin: 0.5, hard: 1, verdict: '清爽咸甜', note: '浅蓝色的罐身，像一块会说话的夏天。' },
  { id: 'matchamilk', name: '抹茶牛奶', en: 'MATCHA MILK', cat: 'chill', thin: 1.0, hard: 3, verdict: '茶香绵长', note: '拧开瓶盖之前，记得先捏一捏。' },
  { id: 'icedcoffee', name: '星屑冰咖啡', en: 'STAR COFFEE', cat: 'chill', thin: 0.8, hard: 2, verdict: '微苦回甘', note: '深夜值班人的咖啡，罐子上有一粒小星星。' },
  { id: 'berrysoda', name: '草莓气泡水', en: 'BERRY SPARKLING', cat: 'chill', thin: 0.5, hard: 1, verdict: '酸甜气泡', note: '粉红色的气泡水，捏破之后会冒甜甜的泡。' },
  { id: 'lacto', name: '乳酸菌小饮', en: 'YOGURT DRINK', cat: 'chill', thin: 0.6, hard: 2, verdict: '酸甜顺滑', note: '凉凉的乳酸菌，一口就回到小时候。' },
  { id: 'boba', name: '珍珠奶茶', en: 'BOBA MILK TEA', cat: 'chill', thin: 0.5, hard: 2, verdict: '茶香弹糯', note: '透明杯底沉着黑珍珠，插着吸管的冰奶茶。' },
  { id: 'icecream', name: '脆皮雪糕', en: 'CHOCO BAR', cat: 'chill', thin: 0.6, hard: 3, verdict: '脆壳奶心', note: '巧克力脆壳咬开，里面是冰凉的香草雪糕。' },
  { id: 'orangejuice', name: '鲜橙果汁', en: 'ORANGE JUICE', cat: 'chill', thin: 0.4, hard: 2, verdict: '酸甜鲜榨', note: '屋顶盒装的鲜橙汁，插上吸管就能喝。' },
  { id: 'coconut', name: '椰青', en: 'YOUNG COCONUT', cat: 'chill', thin: 0.7, hard: 3, verdict: '清甜椰水', note: '削平了顶的嫩椰子，插着一根粉色吸管。' },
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
  watermelon: { kind: 'juice', color: '#ef3b47', light: '#ff8a86', label: '西瓜汁', seed: '#2a1a12' },
  pineapple: { kind: 'juice', color: '#ffcf3e', light: '#fff0a0', label: '菠萝汁' },
  banana: { kind: 'cream', color: '#fff0bf', light: '#fffbe4', label: '香蕉果肉' },
  avocado: { kind: 'cream', color: '#d7e58f', light: '#f2f8c8', label: '牛油果泥' },
  cherry: { kind: 'jam', color: '#b3162a', light: '#ff7a86', label: '樱桃果酱' },
  pumpkin: { kind: 'custard', color: '#ffa63a', light: '#ffd58a', label: '南瓜泥', seed: '#fff1c8' },
  eggplant: { kind: 'cream', color: '#efe4cc', light: '#fbf4e2', label: '茄肉', seed: '#e6d2a2' },
  mushroom: { kind: 'cream', color: '#e8d8bc', light: '#fbf2e0', label: '蘑菇汁' },
  bellpepper: { kind: 'juice', color: '#8fc45a', light: '#d9efae', label: '青椒汁', seed: '#f5f0c4' },
  broccoli: { kind: 'juice', color: '#8fbf5c', light: '#dcf0b8', label: '菜汁' },
  toast: { kind: 'cream', color: '#ffd873', light: '#fff2c0', label: '黄油奶心' },
  croissant: { kind: 'custard', color: '#e8b45c', light: '#ffe2a4', label: '焦糖奶心' },
  onigiri: { kind: 'cream', color: '#fff5e2', light: '#fffdf5', label: '米饭心', seed: '#f7c6c0' },
  takoyaki: { kind: 'custard', color: '#f0c070', light: '#ffe6b0', label: '章鱼烧心', seed: '#d8563e' },
  cupcake: { kind: 'cream', color: '#ffe9d8', light: '#fff8ef', label: '奶油霜', seed: '#f6a0ac' },
  waffle: { kind: 'custard', color: '#e8b050', light: '#ffe2a0', label: '枫糖奶心' },
  boba: { kind: 'milk', color: '#c99a6b', light: '#efd4b4', label: '珍珠奶茶', seed: '#3a2318' },
  icecream: { kind: 'cream', color: '#fff1d6', light: '#fffaf0', label: '香草雪糕' },
  orangejuice: { kind: 'juice', color: '#ff9c2e', light: '#ffd684', label: '鲜橙汁' },
  coconut: { kind: 'milk', color: '#f3faf2', light: '#ffffff', label: '椰青水' },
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
  // Higher-resolution variants added for the macro-detail pass. The original
  // entries above are left untouched so nothing that already referenced them
  // changes shape.
  sphereHi: new THREE.SphereGeometry(1, 20, 14),
  sphereMid: new THREE.SphereGeometry(1, 12, 8),
  rounded4: new RoundedBoxGeometry(1, 1, 1, 4, 0.16),
};

/* --------------------------------------------------------------------------
   Material factory
   One cache for every surface in the catalogue.  The key concatenates every
   parameter in a fixed order (missing values become '-'), so asking twice for
   the same look always returns the exact same instance — which matters because
   the shop clones one template into ~120 shelf items and all of them share
   geometry and materials.

   `opt` understands:
     rough / metal / side / opacity / transparent / emissive / envMapIntensity
     map / bumpMap / bumpScale / roughnessMap      (Texture objects)
     clearcoat / clearcoatRoughness / sheen / sheenColor / sheenRoughness
   A material becomes MeshPhysicalMaterial only when a clearcoat or sheen term
   is requested; everything else stays a cheaper MeshStandardMaterial.
   -------------------------------------------------------------------------- */

const matCache = new Map();

function texKey(t) {
  if (!t) return '-';
  return typeof t === 'string' ? t : t.uuid;
}

function paint(hex, opt = {}) {
  const key = [
    hex,
    opt.rough ?? 0.6,
    opt.metal ?? 0,
    opt.side ?? 0,
    opt.opacity ?? 1,
    opt.transparent ? 1 : 0,
    texKey(opt.map),
    texKey(opt.bumpMap),
    opt.bumpScale ?? '-',
    texKey(opt.roughnessMap),
    opt.clearcoat ?? '-',
    opt.clearcoatRoughness ?? '-',
    opt.sheen ?? '-',
    opt.sheenColor ?? '-',
    opt.sheenRoughness ?? '-',
    opt.envMapIntensity ?? '-',
    opt.emissive ?? '-',
  ].join('|');
  let m = matCache.get(key);
  if (!m) {
    const params = {
      color: hex,
      roughness: opt.rough ?? 0.6,
      metalness: opt.metal ?? 0,
      transparent: !!opt.transparent || (opt.opacity != null && opt.opacity < 1),
      opacity: opt.opacity ?? 1,
      side: opt.side === 2 ? THREE.DoubleSide : THREE.FrontSide,
    };
    if (opt.map) params.map = opt.map;
    if (opt.bumpMap) {
      params.bumpMap = opt.bumpMap;
      params.bumpScale = opt.bumpScale ?? 0.3;
    }
    if (opt.roughnessMap) params.roughnessMap = opt.roughnessMap;
    if (opt.envMapIntensity != null) params.envMapIntensity = opt.envMapIntensity;
    if (opt.emissive != null) params.emissive = new THREE.Color(opt.emissive);
    if (opt.clearcoat != null || opt.sheen != null) {
      params.clearcoat = opt.clearcoat ?? 0;
      params.clearcoatRoughness = opt.clearcoatRoughness ?? 0.1;
      if (opt.sheen != null) {
        params.sheen = opt.sheen;
        params.sheenColor = new THREE.Color(opt.sheenColor ?? '#ffffff');
        params.sheenRoughness = opt.sheenRoughness ?? 0.88;
      }
      m = new THREE.MeshPhysicalMaterial(params);
    } else {
      m = new THREE.MeshStandardMaterial(params);
    }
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
   Shared detail textures — "Warm Confection × Macro Realism"

   Eleven patterns, thirteen Texture views, nothing larger than 512².  Each
   pattern is painted once into a canvas and then wrapped in one Texture (value
   maps) or two (crumb / veins are read as both sRGB colour and as linear
   bump+roughness, so the same pixels are never painted twice).  Every pattern
   tiles seamlessly: blobs are stamped at 9 offsets (0 / ±size) and the
   amplitude is windowed so the sphere poles stay quiet — the poles are where
   UVs pinch, and high-frequency noise there turns into streaks.

   Value maps (bump + roughness) are authored light with darker pits; their
   measured means are pore 0.85, fuzz 0.89, drops 0.86, crumb 0.92, brushed
   0.79, veins 0.93 (kernel 0.65 is bump-only and carries the deeper corn
   relief).  The roughness maps therefore land inside 0.8–0.95 of the
   requested roughness while still carrying real contrast.
   Colour maps stay inside 0.88–1.00 luminance (measured minima: citrus 0.95,
   peach 0.90, berry 0.93, stripe 0.91, crumb 0.90, veins 0.91): the colour of
   a squishy is carried by the base colour, the texture only adds the
   mottling that keeps a surface from looking injection-moulded.
   -------------------------------------------------------------------------- */

const DETAIL_SIZE = {
  pore: 256, fuzz: 256, drops: 256, crumb: 256, brushed: 256, veins: 256,
  citrus: 512, peach: 512, berry: 512, stripe: 512, kernel: 256,
};

const detailCanvases = new Map();
const detailViews = new Map();

function texRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* Stamp a drawing routine at the 8 wrap offsets plus the original. */
function tile9(ctx, w, h, fn) {
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      ctx.save();
      ctx.translate(ox * w, oy * h);
      fn(ctx);
      ctx.restore();
    }
  }
}

/* Radial blob. The outer stop fades the SAME hue to alpha 0 — canvas
   gradients interpolate non-premultiplied, so fading to `rgba(0,0,0,0)`
   would dim the hue at mid radius and paint a grey ring around every blob
   (which is what pushed the colour maps under their 0.88 luminance floor). */
function softDot(ctx, x, y, r, inner) {
  const m = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(inner);
  const fade = m ? `rgba(${m[1]},${m[2]},${m[3]},0)` : inner;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, fade);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/* 0 at the poles, 1 across the equator band — also periodic in v. */
function poleAmp(y, h) {
  return 0.10 + 0.90 * Math.pow(Math.max(0, Math.sin(Math.PI * y / h)), 1.1);
}

const DETAIL_DRAW = {
  /* citrus oil glands / skin pores / sugar grains — bump + roughness */
  pore(ctx, S) {
    ctx.fillStyle = '#e6e6e6';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0x51a1);
    const clouds = [];
    for (let i = 0; i < 14; i++) {
      clouds.push({
        x: rnd() * S, y: rnd() * S, r: S * (0.16 + rnd() * 0.22),
        up: rnd() > 0.45, a: 0.05 + rnd() * 0.05,
      });
    }
    const pits = [];
    for (let i = 0; i < 320; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const amp = poleAmp(y, S);
      pits.push({ x, y, r: 2 + rnd() * 4.4, a: (0.14 + rnd() * 0.22) * amp, amp });
    }
    tile9(ctx, S, S, (c) => {
      for (const b of clouds) {
        softDot(c, b.x, b.y, b.r, b.up ? `rgba(255,255,255,${b.a})` : `rgba(110,110,110,${b.a})`);
      }
      for (const p of pits) {
        const r = p.r * (0.55 + p.amp * 0.55);
        softDot(c, p.x, p.y, r, `rgba(96,96,96,${p.a})`);
        softDot(c, p.x - r * 0.2, p.y - r * 0.2, r * 0.4, `rgba(255,255,255,${p.a * 0.85})`);
      }
    });
  },

  /* peach fuzz / onion paper / mochi starch — fine, very low amplitude */
  fuzz(ctx, S) {
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0x7a3b);
    const fibres = [];
    for (let i = 0; i < 780; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      fibres.push({
        x, y, len: 2 + rnd() * 7, ang: rnd() * TAU,
        up: rnd() > 0.4, a: (0.05 + rnd() * 0.16) * poleAmp(y, S),
      });
    }
    const dust = [];
    for (let i = 0; i < 240; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      dust.push({ x, y, r: 1 + rnd() * 2.2, a: (0.08 + rnd() * 0.14) * poleAmp(y, S) });
    }
    tile9(ctx, S, S, (c) => {
      c.lineWidth = 1;
      for (const f of fibres) {
        c.strokeStyle = f.up ? `rgba(255,255,255,${f.a})` : `rgba(122,122,122,${f.a})`;
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.lineTo(f.x + Math.cos(f.ang) * f.len, f.y + Math.sin(f.ang) * f.len);
        c.stroke();
      }
      for (const d of dust) softDot(c, d.x, d.y, d.r, `rgba(255,255,255,${d.a})`);
    });
  },

  /* condensation beads — bright = convex = rougher edge.
     Authored around 0.86 mean so a bottle's authored roughness survives the
     multiply (0.32 × 0.86 ≈ 0.28) instead of collapsing to a mirror. */
  drops(ctx, S) {
    ctx.fillStyle = '#e6e6e6';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0xd309);
    const clouds = [];
    for (let i = 0; i < 10; i++) {
      clouds.push({
        x: rnd() * S, y: rnd() * S, r: S * (0.18 + rnd() * 0.2),
        up: rnd() > 0.5, a: 0.03 + rnd() * 0.04,
      });
    }
    const beads = [];
    for (let i = 0; i < 34; i++) {
      beads.push({ x: rnd() * S, y: rnd() * S, r: 5 + rnd() * 10, a: 0.72 + rnd() * 0.26 });
    }
    for (let i = 0; i < 120; i++) {
      beads.push({ x: rnd() * S, y: rnd() * S, r: 1 + rnd() * 2.6, a: 0.5 + rnd() * 0.4 });
    }
    tile9(ctx, S, S, (c) => {
      for (const b of clouds) {
        softDot(c, b.x, b.y, b.r, b.up ? `rgba(250,250,250,${b.a})` : `rgba(158,158,158,${b.a})`);
      }
      for (const d of beads) {
        softDot(c, d.x, d.y + d.r * 0.16, d.r * 1.1, `rgba(158,158,158,${0.1 * d.a})`);
        const g = c.createRadialGradient(d.x - d.r * 0.24, d.y - d.r * 0.3, 0, d.x, d.y, d.r);
        g.addColorStop(0, `rgba(252,252,252,${d.a})`);
        g.addColorStop(0.6, `rgba(238,238,238,${d.a * 0.8})`);
        g.addColorStop(1, `rgba(230,230,230,0)`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(d.x, d.y, d.r, 0, TAU);
        c.fill();
      }
    });
  },

  /* bread crumb / tart flakes / caramel spots — colour, bump and roughness.
     Authored near-white with a fine grain: at 0.88–1.00 luminance it reads as
     a colour map, and the grain's short wavelength gives the bump map its
     slope even though the total range is small. */
  crumb(ctx, S) {
    ctx.fillStyle = '#f4efe4';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0xc0b1);
    const lumps = [];
    for (let i = 0; i < 44; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      lumps.push({
        x, y, r: 6 + rnd() * 22, dark: rnd() > 0.42,
        a: (0.035 + rnd() * 0.045) * poleAmp(y, S),
      });
    }
    const grains = [];
    for (let i = 0; i < 620; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      grains.push({
        x, y, r: 0.8 + rnd() * 2, dark: rnd() > 0.38,
        a: (0.06 + rnd() * 0.11) * poleAmp(y, S),
      });
    }
    tile9(ctx, S, S, (c) => {
      for (const l of lumps) {
        softDot(c, l.x, l.y, l.r, l.dark ? `rgba(212,199,178,${l.a})` : `rgba(255,252,244,${l.a})`);
      }
      for (const g of grains) {
        softDot(c, g.x, g.y, g.r, g.dark ? `rgba(198,184,162,${g.a})` : `rgba(255,253,246,${g.a})`);
      }
    });
  },

  /* can brushing / glaze flow marks — vertical, seamless in v */
  brushed(ctx, S) {
    ctx.fillStyle = '#e2e2e2';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0xb205);
    const bands = [];
    for (let i = 0; i < 26; i++) {
      bands.push({
        x: rnd() * S, w: 6 + rnd() * 30,
        up: rnd() > 0.5, a: 0.03 + rnd() * 0.06,
      });
    }
    const lines = [];
    for (let i = 0; i < 260; i++) {
      lines.push({
        x: rnd() * S, w: 0.6 + rnd() * 2.4,
        up: rnd() > 0.46, a: 0.05 + rnd() * 0.16,
      });
    }
    tile9(ctx, S, S, (c) => {
      for (const b of bands) {
        const g = c.createLinearGradient(b.x - b.w, 0, b.x + b.w, 0);
        const col = b.up ? '255,255,255' : '120,120,120';
        g.addColorStop(0, `rgba(${col},0)`);
        g.addColorStop(0.5, `rgba(${col},${b.a})`);
        g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g;
        c.fillRect(b.x - b.w, 0, b.w * 2, S);
      }
      for (const l of lines) {
        c.fillStyle = l.up ? `rgba(255,255,255,${l.a})` : `rgba(118,118,118,${l.a})`;
        c.fillRect(l.x, 0, l.w, S);
      }
    });
  },

  /* butter-lettuce veins — colour (pale ribs), bump (raised), roughness */
  veins(ctx, S) {
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0x5e1a);
    const stems = [];
    for (let i = 0; i < 7; i++) {
      stems.push({
        x: rnd() * S, drift: (rnd() - 0.5) * S * 0.55, w: 2.4 + rnd() * 2.6,
        ph: rnd() * TAU, wob: 0.1 + rnd() * 0.16, a: 0.55 + rnd() * 0.35,
        twigs: 5,
      });
    }
    tile9(ctx, S, S, (c) => {
      c.lineCap = 'round';
      for (const s of stems) {
        c.beginPath();
        for (let k = 0; k <= 24; k++) {
          const t = k / 24;
          const y = t * S;
          const x = s.x + s.drift * t + Math.sin(t * Math.PI * 3 + s.ph) * S * s.wob * 0.5;
          if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.lineWidth = s.w * 1.6;
        c.strokeStyle = `rgba(190,190,190,${s.a * 0.11})`;
        c.stroke();
        c.lineWidth = s.w;
        c.strokeStyle = `rgba(250,250,250,${s.a})`;
        c.stroke();
        for (let j = 0; j < s.twigs; j++) {
          const t = 0.12 + j * 0.17 + rnd() * 0.06;
          const y = t * S;
          const x = s.x + s.drift * t + Math.sin(t * Math.PI * 3 + s.ph) * S * s.wob * 0.5;
          const dir = j % 2 ? 1 : -1;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x + dir * S * 0.1, y - S * 0.05, x + dir * S * 0.19, y - S * 0.12);
          c.lineWidth = s.w * 0.5;
          c.strokeStyle = `rgba(250,250,250,${s.a * 0.8})`;
          c.stroke();
        }
      }
    });
  },

  /* citrus peel — 512, colour only (mandarin / lemon share it, tinted) */
  citrus(ctx, S) {
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0xc17b);
    const clouds = [];
    for (let i = 0; i < 22; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      clouds.push({
        x, y, r: S * (0.08 + rnd() * 0.16), dark: rnd() > 0.4,
        a: (0.03 + rnd() * 0.045) * poleAmp(y, S),
      });
    }
    const dimples = [];
    for (let i = 0; i < 460; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      dimples.push({
        x, y, r: 1.6 + rnd() * 3.4, dark: rnd() > 0.3,
        a: (0.03 + rnd() * 0.075) * poleAmp(y, S),
      });
    }
    tile9(ctx, S, S, (c) => {
      for (const b of clouds) {
        softDot(c, b.x, b.y, b.r, b.dark ? `rgba(232,222,204,${b.a})` : `rgba(255,253,247,${b.a})`);
      }
      for (const d of dimples) {
        softDot(c, d.x, d.y, d.r, d.dark ? `rgba(228,216,196,${d.a})` : `rgba(255,254,250,${d.a})`);
      }
    });
  },

  /* peach blush + suture shadow — 512, colour */
  peach(ctx, S) {
    ctx.fillStyle = '#faf3ec';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0x9eac);
    const blush = [];
    for (let i = 0; i < 5; i++) {
      blush.push({ x: rnd() * S, y: rnd() * S, r: S * (0.14 + rnd() * 0.14), a: 0.15 + rnd() * 0.13 });
    }
    const flecks = [];
    for (let i = 0; i < 380; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      flecks.push({
        x, y, r: 1.2 + rnd() * 2.6, dark: rnd() > 0.5,
        a: (0.02 + rnd() * 0.05) * poleAmp(y, S),
      });
    }
    tile9(ctx, S, S, (c) => {
      for (const b of blush) softDot(c, b.x, b.y, b.r, `rgba(250,224,212,${b.a})`);
      for (const f of flecks) {
        softDot(c, f.x, f.y, f.r, f.dark ? `rgba(234,212,202,${f.a})` : `rgba(255,250,244,${f.a})`);
      }
    });
    // one soft suture running pole to pole (wraps in v, so it stays seamless)
    tile9(ctx, S, S, (c) => {
      c.beginPath();
      for (let k = 0; k <= 32; k++) {
        const t = k / 32;
        const y = t * S;
        const x = S * 0.56 + Math.sin(t * Math.PI * 1.2) * S * 0.06;
        if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.lineCap = 'round';
      c.lineWidth = S * 0.075;
      c.strokeStyle = 'rgba(244,224,214,0.34)';
      c.stroke();
      c.lineWidth = S * 0.028;
      c.strokeStyle = 'rgba(238,212,202,0.26)';
      c.stroke();
    });
  },

  /* strawberry / tomato — 512, colour: blush, seed pits, yellow shoulder */
  berry(ctx, S) {
    ctx.fillStyle = '#f9f4ec';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0xb377);
    const blush = [];
    for (let i = 0; i < 4; i++) {
      blush.push({ x: rnd() * S, y: rnd() * S, r: S * (0.14 + rnd() * 0.14), a: 0.16 + rnd() * 0.13 });
    }
    const pits = [];
    for (let i = 0; i < 190; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      pits.push({ x, y, r: 1.6 + rnd() * 2.6, a: (0.06 + rnd() * 0.1) * poleAmp(y, S) });
    }
    const glints = [];
    for (let i = 0; i < 22; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      glints.push({ x, y, r: 6 + rnd() * 16, a: (0.1 + rnd() * 0.14) * poleAmp(y, S) });
    }
    tile9(ctx, S, S, (c) => {
      for (const b of blush) softDot(c, b.x, b.y, b.r, `rgba(250,224,212,${b.a})`);
      for (const g of glints) softDot(c, g.x, g.y, g.r, `rgba(255,253,247,${g.a})`);
      for (const p of pits) {
        softDot(c, p.x, p.y, p.r * 1.5, `rgba(232,214,198,${p.a})`);
        softDot(c, p.x, p.y, p.r * 0.7, `rgba(252,242,228,${p.a * 0.9})`);
      }
    });
    // shoulder: soft yellow-green under the calyx (top of the UV sphere/lathe)
    const g2 = ctx.createLinearGradient(0, 0, 0, S * 0.42);
    g2.addColorStop(0, 'rgba(238,246,216,0.5)');
    g2.addColorStop(1, 'rgba(238,246,216,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, S, S * 0.42);
  },

  /* green-apple russet streaks / cucumber wart bands / onion paper layers */
  stripe(ctx, S) {
    ctx.fillStyle = '#faf7ef';
    ctx.fillRect(0, 0, S, S);
    const rnd = texRng(0x57b1);
    const bands = [];
    for (let i = 0; i < 40; i++) {
      bands.push({
        x: rnd() * S, w: S * (0.012 + rnd() * 0.06),
        warm: rnd() > 0.5, a: 0.06 + rnd() * 0.13,
        wob: S * (0.004 + rnd() * 0.016), ph: rnd() * TAU,
      });
    }
    const warts = [];
    for (let i = 0; i < 90; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      warts.push({ x, y, r: 2 + rnd() * 5, a: (0.07 + rnd() * 0.1) * poleAmp(y, S) });
    }
    const layers = [];
    for (let i = 0; i < 9; i++) {
      layers.push({ y: rnd() * S, h: S * (0.01 + rnd() * 0.03), a: 0.04 + rnd() * 0.05 });
    }
    tile9(ctx, S, S, (c) => {
      for (const l of layers) {
        const g = c.createLinearGradient(0, l.y - l.h, 0, l.y + l.h);
        g.addColorStop(0, 'rgba(240,232,214,0)');
        g.addColorStop(0.5, `rgba(240,232,214,${l.a})`);
        g.addColorStop(1, 'rgba(240,232,214,0)');
        c.fillStyle = g;
        c.fillRect(0, l.y - l.h, S, l.h * 2);
      }
      c.lineCap = 'round';
      for (const b of bands) {
        c.beginPath();
        for (let k = 0; k <= 20; k++) {
          const t = k / 20;
          const y = t * S;
          const x = b.x + Math.sin(t * Math.PI * 2 + b.ph) * b.wob;
          if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.lineWidth = b.w;
        c.strokeStyle = b.warm ? `rgba(238,228,198,${b.a})` : `rgba(228,238,208,${b.a})`;
        c.stroke();
      }
      for (const w of warts) {
        softDot(c, w.x, w.y, w.r * 1.6, `rgba(222,232,200,${w.a})`);
        softDot(c, w.x, w.y, w.r * 0.8, `rgba(250,252,236,${w.a * 0.8})`);
      }
    });
  },

  /* corn kernels — same 10×12 grid and repeat(2,1) as cornTexture() so the
     relief lands exactly on the painted kernels */
  kernel(ctx, S) {
    ctx.fillStyle = '#787878';
    ctx.fillRect(0, 0, S, S);
    const cols = 10;
    const rows = 12;
    const cw = S / cols;
    const ch = S / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + (r % 2) * 0.5) * cw;
        const y = r * ch;
        for (let k = -1; k <= 1; k++) {
          const px = x + k * S;
          const g = ctx.createRadialGradient(
            px + cw * 0.42, y + ch * 0.38, 1,
            px + cw * 0.5, y + ch * 0.5, cw * 0.72,
          );
          g.addColorStop(0, 'rgba(250,250,250,0.96)');
          g.addColorStop(0.55, 'rgba(212,212,212,0.88)');
          g.addColorStop(1, 'rgba(140,140,140,0)');
          ctx.fillStyle = g;
          roundRect(ctx, px + 2, y + 2, cw - 4, ch - 4, 7);
          ctx.fill();
        }
      }
    }
  },
};

/* `srgb` picks the colour-space of the view: colour maps are sRGB, bump and
   roughness maps must stay linear (NoColorSpace) or the roughness multiplier
   is decoded twice. */
function detailTex(name, srgb = false) {
  const key = `${name}|${srgb ? 'srgb' : 'lin'}`;
  const hit = detailViews.get(key);
  if (hit) return hit;
  const draw = DETAIL_DRAW[name];
  if (!draw) throw new Error(`Unknown detail texture: ${name}`);
  let canvas = detailCanvases.get(name);
  if (!canvas) {
    const size = DETAIL_SIZE[name] || 256;
    canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    draw(ctx, size);
    detailCanvases.set(name, canvas);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.name = `detail_${name}_${srgb ? 'srgb' : 'lin'}`;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  if (name === 'kernel') t.repeat.set(2, 1); // must match cornTexture()
  t.needsUpdate = true;
  detailViews.set(key, t);
  return t;
}

/* --------------------------------------------------------------------------
   Tiny hand-made textures: drink wraps, bottle labels, corn kernels
   -------------------------------------------------------------------------- */

const canMats = new Map();
function canMaterial(def) {
  if (canMats.has(def.id)) return canMats.get(def.id);
  const T = {
    peachsoda: ['#f09a94', '#ffe7d7', '#8e3d40', '#ffd2b6'],
    seasalt: ['#6fc6ce', '#effbf6', '#235c65', '#b3f0ea'],
    matchamilk: ['#9bb985', '#f3efde', '#3f5932', '#c9e2aa'],
    icedcoffee: ['#6b4734', '#f0dcbd', '#3a2014', '#d9a26a'],
    berrysoda: ['#e56f93', '#fff0f3', '#852447', '#ffb6c7'],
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
  // G family — printed aluminium: warm lacquer, vertical brushing relief and
  // condensation beads over the whole wrap. The dark coffee can leans on
  // clearcoat instead of diffuse brightness.
  const dark = def.id === 'icedcoffee';
  const m = paint(T[0], {
    map: tex,
    rough: dark ? 0.30 : 0.32,
    metal: dark ? 0.28 : 0.30,
    clearcoat: dark ? 0.58 : 0.55,
    clearcoatRoughness: dark ? 0.10 : 0.12,
    bumpMap: detailTex('brushed'),
    bumpScale: 0.0016 * BUMP_GAIN,
    roughnessMap: detailTex('drops'),
    envMapIntensity: dark ? 1.9 : 1.7,
  });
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
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 });
  bottleLabelMats.set(def.id, m);
  return m;
}

let cornTexCache = null;
function cornTexture() {
  if (cornTexCache) return cornTexCache;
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
  cornTexCache = tex;
  return tex;
}

/* The two small printed labels on the sweets used to be painted per build.
   Memoising them keeps the material cache key stable across template builds. */
let creamCupLabelTex = null;
function creamCupLabel() {
  if (creamCupLabelTex) return creamCupLabelTex;
  creamCupLabelTex = canvasTex(256, 128, (c) => {
    c.fillStyle = '#fff3dc'; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = '#e0a4ab'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 120);
    c.fillStyle = '#b2525e'; c.textAlign = 'center'; c.font = `700 45px ${SERIF}`; c.fillText('草莓', 128, 60);
    c.font = `700 17px ${SANS}`; c.fillText('BERRY CUP', 128, 100);
  });
  return creamCupLabelTex;
}

let creamBreadLabelTex = null;
function creamBreadLabel() {
  if (creamBreadLabelTex) return creamBreadLabelTex;
  creamBreadLabelTex = canvasTex(160, 160, (c) => {
    c.fillStyle = '#f9ead0'; c.beginPath(); c.arc(80, 80, 62, 0, TAU); c.fill();
    c.strokeStyle = '#c78e4a'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#a77038'; c.font = `700 42px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('奶', 80, 85);
  });
  return creamBreadLabelTex;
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
   Skin recipes — the crisp shell of each product, by material family.

     A  waxy citrus peel      rough .44–.54  cc .28–.36  ccR .36–.44
     B  glossy berry / nightshade  rough .30–.40  cc .45–.55  ccR .14–.22
     C  stone-fruit fuzz      rough .50–.66  cc .08–.28  sheen .40–.70
     D  leaf                  rough .66–.72  cc .12  sheen .32
     E  baked                 rough .56–.82  cc 0–.14
     F  sugar glaze / jelly   rough .14–.28  cc .85–1.0  ccR .05–.12
     G  aluminium can (+ lid) rough .30–.36  metal .26–.34  cc .50–.60
     H  bottle + condensation rough .10–.20  cc .85–1.0  ccR .04–.08

   `bumpScale` is authored in millimetres, which is how the relief was
   specified (0.0022 = a 2.2 mm pore).  three r170 multiplies bumpScale straight
   onto the texel height and compares it against the *screen-space* UV step, so
   a millimetre value is ~200× too small to register — a calibration render at
   shelf distance (40 px) and held distance (100 px) showed 0.0022 is identical
   to no bump at all.  Because the perturbation is a screen-space derivative,
   the strength also falls as an item gets bigger on screen: 0.4 reads at 100 px
   but is gone by 300 px, where 3–4 is needed.  BUMP_GAIN converts, so the
   recipe table below still carries the specified millimetre numbers; 300 lands
   the pores in the visible band at both the 40 px shelf and the 180 px
   held-in-hand view.
   -------------------------------------------------------------------------- */

const BUMP_GAIN = 300;

const SKIN = {
  // A — waxy citrus peel
  mandarin: { map: 'citrus', bump: 'pore', roughMap: 'pore', rough: 0.50, cc: 0.32, ccR: 0.40, bumpScale: 0.0030, env: 1.02 },
  lemon: { map: 'citrus', bump: 'pore', roughMap: 'pore', rough: 0.44, cc: 0.30, ccR: 0.42, bumpScale: 0.0030, env: 1.05 },
  greenapple: { map: 'stripe', bump: 'pore', roughMap: 'pore', rough: 0.48, cc: 0.36, ccR: 0.36, bumpScale: 0.0020, env: 1.02 },
  // B — glossy berry / nightshade
  strawberry: { map: 'berry', bump: 'pore', roughMap: 'pore', rough: 0.34, cc: 0.50, ccR: 0.20, bumpScale: 0.0016, env: 1.20 },
  tomato: { map: 'berry', bump: 'pore', roughMap: 'pore', rough: 0.34, cc: 0.55, ccR: 0.16, bumpScale: 0.0014, env: 1.22 },
  grapes: { map: 'berry', bump: 'pore', roughMap: 'pore', rough: 0.44, cc: 0.38, ccR: 0.28, bumpScale: 0.0014, env: 1.18 },
  // C — stone fruit / paper skin / mochi
  peach: { map: 'peach', bump: 'fuzz', roughMap: 'fuzz', rough: 0.64, cc: 0.08, ccR: 0.46, bumpScale: 0.0060, env: 0.90, sheen: 0.70, sheenColor: '#ffe6d8' },
  onion: { map: 'stripe', bump: 'fuzz', roughMap: 'fuzz', rough: 0.50, cc: 0.28, ccR: 0.44, bumpScale: 0.0060, env: 0.90, sheen: 0.40, sheenColor: '#e8d6ee' },
  daifuku: { bump: 'fuzz', roughMap: 'pore', rough: 0.62, cc: 0.10, ccR: 0.46, bumpScale: 0.0045, env: 0.88, sheen: 0.52, sheenColor: '#f4f8e2' },
  // D — leaf
  lettuce: { map: 'veins', bump: 'veins', roughMap: 'veins', rough: 0.70, cc: 0.12, ccR: 0.45, bumpScale: 0.0060, env: 0.80, sheen: 0.32, sheenColor: '#e6f4d4' },
  // E — baked
  cucumber: { map: 'stripe', bump: 'pore', roughMap: 'pore', rough: 0.48, cc: 0.30, ccR: 0.30, bumpScale: 0.0024, env: 1.00 },
  carrot: { bump: 'crumb', roughMap: 'brushed', rough: 0.56, cc: 0.14, ccR: 0.42, bumpScale: 0.0090, env: 0.80 },
  sandwich: { map: 'crumb', bump: 'crumb', roughMap: 'crumb', rough: 0.78, cc: 0.06, ccR: 0.42, bumpScale: 0.0110, env: 0.78 },
  // ---- second wave: real squishy-shop flavours ----------------------------
  pineapple: { map: 'stripe', bump: 'kernel', roughMap: 'kernel', rough: 0.50, cc: 0.30, ccR: 0.34, bumpScale: 0.0045, env: 0.95 },
  banana: { map: 'stripe', bump: 'fuzz', roughMap: 'fuzz', rough: 0.55, cc: 0.22, ccR: 0.40, bumpScale: 0.0035, env: 0.92, sheen: 0.35, sheenColor: '#fff2b0' },
  avocado: { map: 'stripe', bump: 'pore', roughMap: 'pore', rough: 0.60, cc: 0.18, ccR: 0.42, bumpScale: 0.0038, env: 0.88 },
  cherry: { map: 'berry', bump: 'pore', roughMap: 'pore', rough: 0.30, cc: 0.62, ccR: 0.14, bumpScale: 0.0012, env: 1.26 },
  pumpkin: { map: 'stripe', bump: 'fuzz', roughMap: 'fuzz', rough: 0.58, cc: 0.14, ccR: 0.42, bumpScale: 0.0050, env: 0.88, sheen: 0.28, sheenColor: '#ffe0b0' },
  eggplant: { map: 'berry', bump: 'pore', roughMap: 'pore', rough: 0.28, cc: 0.66, ccR: 0.14, bumpScale: 0.0012, env: 1.28 },
  mushroom: { map: 'fuzz', bump: 'fuzz', roughMap: 'fuzz', rough: 0.60, cc: 0.16, ccR: 0.44, bumpScale: 0.0050, env: 0.86, sheen: 0.30, sheenColor: '#f4e6d4' },
  bellpepper: { map: 'stripe', bump: 'pore', roughMap: 'pore', rough: 0.30, cc: 0.62, ccR: 0.16, bumpScale: 0.0016, env: 1.24 },
  broccoli: { map: 'veins', bump: 'veins', roughMap: 'veins', rough: 0.72, cc: 0.08, ccR: 0.46, bumpScale: 0.0060, env: 0.82, sheen: 0.30, sheenColor: '#dff0cc' },
  toast: { map: 'crumb', bump: 'crumb', roughMap: 'crumb', rough: 0.80, cc: 0.05, ccR: 0.44, bumpScale: 0.0095, env: 0.78 },
  croissant: { map: 'crumb', bump: 'crumb', roughMap: 'crumb', rough: 0.58, cc: 0.28, ccR: 0.32, bumpScale: 0.0085, env: 0.92 },
  onigiri: { bump: 'fuzz', roughMap: 'pore', rough: 0.74, cc: 0.05, ccR: 0.46, bumpScale: 0.0045, env: 0.80, sheen: 0.30, sheenColor: '#ffffff' },
  takoyaki: { map: 'crumb', bump: 'crumb', roughMap: 'crumb', rough: 0.42, cc: 0.55, ccR: 0.18, bumpScale: 0.0045, env: 1.10 },
  cupcake: { map: 'crumb', bump: 'crumb', roughMap: 'crumb', rough: 0.72, cc: 0.08, ccR: 0.44, bumpScale: 0.0075, env: 0.82 },
  waffle: { map: 'crumb', bump: 'crumb', roughMap: 'crumb', rough: 0.66, cc: 0.16, ccR: 0.38, bumpScale: 0.0090, env: 0.86 },
};

const skinCache = new Map();

function skin(id) {
  const hit = skinCache.get(id);
  if (hit) return hit;
  const s = SKIN[id];
  if (!s) throw new Error(`No skin recipe for ${id}`);
  const o = {
    rough: s.rough,
    metal: s.metal ?? 0,
    clearcoat: s.cc,
    clearcoatRoughness: s.ccR,
    envMapIntensity: s.env,
  };
  if (s.map) o.map = detailTex(s.map, true);
  if (s.bump) {
    o.bumpMap = detailTex(s.bump, false);
    o.bumpScale = s.bumpScale * BUMP_GAIN;
  }
  if (s.roughMap) o.roughnessMap = detailTex(s.roughMap, false);
  if (s.sheen != null) {
    o.sheen = s.sheen;
    o.sheenRoughness = s.sheenRoughness ?? 0.88;
    o.sheenColor = s.sheenColor ?? '#ffffff';
  }
  skinCache.set(id, o);
  return o;
}

/* A recipe variant: same family, one or two terms swapped. */
function skinVar(id, patch) {
  const tag = Object.keys(patch).sort().map((k) => {
    const v = patch[k];
    return `${k}:${v && v.isTexture ? v.uuid : v}`;
  }).join(',');
  const key = `${id}~${tag}`;
  const hit = skinCache.get(key);
  if (hit) return hit;
  const o = { ...skin(id), ...patch };
  skinCache.set(key, o);
  return o;
}

/* --------------------------------------------------------------------------
   Each builder returns { outer, core } — both in local coordinates where
   y = 0 is the shelf and the front faces +z.
   -------------------------------------------------------------------------- */

const BUILDERS = {};

/* ---- fruit --------------------------------------------------------------- */

BUILDERS.mandarin = () => {
  const outer = new THREE.Group();
  const S = skin('mandarin');
  put(outer, G.sphereHi, paint('#ef9a30', S), [0, 0.072, 0], [0.085, 0.07, 0.082]);
  put(outer, G.cyl, paint('#66452a'), [0, 0.143, 0], [0.0045, 0.018, 0.0045]);
  leaf(outer, 0.032, 0.151, 0, 0.037, '#4d8a45', -0.3, -0.4);
  leaf(outer, -0.026, 0.148, 0.007, 0.025, '#5d9b4c', 0.26, 0.4);
  const core = coreBlob('#ffd18a', '#fff1c1', 0.06, 0.055, 0.06, 0.063, [{ x: 0.024, y: 0.022, z: 0.035, s: 0.013, color: '#ffe7ae' }]);
  return { outer, core };
};

BUILDERS.peach = () => {
  const outer = new THREE.Group();
  const S = skin('peach');
  put(outer, G.sphere, paint('#f19b95', S), [0, 0.076, 0], [0.082, 0.074, 0.078]);
  put(outer, G.sphere, paint('#f39a94', S), [-0.036, 0.102, 0], [0.052, 0.046, 0.058]);
  put(outer, G.sphere, paint('#f5a9a2', S), [0.036, 0.102, 0], [0.052, 0.046, 0.058]);
  // soft crease
  put(outer, G.cyl, paint('#ca7479', { rough: 0.58 }), [0, 0.105, 0.071], [0.003, 0.095, 0.003], [0.11, 0, 0]);
  put(outer, G.cyl, paint('#674a2c'), [0, 0.155, 0], [0.0045, 0.021, 0.0045]);
  leaf(outer, 0.042, 0.16, 0, 0.036, '#4e8a45', -0.45, 0.2);
  const core = coreBlob('#ffdba5', '#fff0cf', 0.06, 0.054, 0.061, 0.068, [{ x: 0.0, y: 0.0, z: 0.046, s: 0.012, color: '#ffe7b9' }]);
  return { outer, core };
};

BUILDERS.strawberry = () => {
  const outer = new THREE.Group();
  const S = skin('strawberry');
  const pts = [
    [0, 0], [0.036, 0.006], [0.062, 0.03], [0.074, 0.06], [0.071, 0.095],
    [0.058, 0.125], [0.036, 0.147], [0.012, 0.16], [0, 0.162],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  put(outer, new THREE.LatheGeometry(pts, 20), paint('#e33f4c', S), [0, 0, 0]);
  // 14 achenes spread over the front hemisphere (z ≥ 0.038) so the face of the
  // berry is dotted the way a real one is; the berry map carries the pits.
  const seeds = [
    [0.028, 0.042, 0.064], [-0.030, 0.05, 0.062], [0.050, 0.066, 0.045], [-0.052, 0.072, 0.043],
    [0.012, 0.058, 0.069], [-0.012, 0.082, 0.062], [0.036, 0.096, 0.052], [-0.036, 0.10, 0.048],
    [0.0, 0.112, 0.055], [0.020, 0.124, 0.048], [-0.020, 0.032, 0.068], [0.046, 0.04, 0.048],
    [-0.046, 0.115, 0.038], [0.008, 0.148, 0.038],
  ];
  for (const [x, y, z] of seeds) {
    put(outer, G.sphereLo, paint('#e2bf85', { rough: 0.5 }), [x, y, z], [0.0038, 0.0054, 0.0029]);
  }
  // three sepals instead of five — the berry map carries the calyx shadow
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.3;
    put(outer, G.sphere, paint(i % 2 ? '#4f8f45' : '#5fa14f', { rough: 0.7 }),
      [Math.sin(a) * 0.036, 0.158, Math.cos(a) * 0.036], [0.031, 0.005, 0.015], [-0.35, a, 0]);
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
  const S = skin('grapes');
  const balls = [
    [0, 0.19, 0], [-0.038, 0.163, 0], [0.038, 0.163, 0], [0, 0.142, 0.022],
    [-0.073, 0.126, 0], [0.073, 0.126, 0], [0, 0.102, 0], [-0.037, 0.074, 0],
    [0.037, 0.074, 0], [0, 0.042, 0], [-0.043, 0.108, 0.045], [0.038, 0.109, 0.043],
  ];
  // three tones within 5% lightness; the glossy blobs they used to carry are
  // now in the berry map (soft glints + pits)
  const tones = ['#885cc2', '#8d63c7', '#8457bd'];
  balls.forEach(([x, y, z], i) => {
    put(outer, G.sphereMid, paint(tones[i % 3], S), [x, y, z], [0.041, 0.039, 0.04]);
  });
  put(outer, G.cyl, paint('#5f4a2e'), [0, 0.235, 0], [0.0045, 0.044, 0.0045], [0.18, 0, 0]);
  leaf(outer, 0.043, 0.237, 0, 0.04, '#528e43', -0.4, 0.5);
  const core = coreBlob('#d2b0eb', '#f3e3ff', 0.062, 0.068, 0.055, 0.086);
  return { outer, core };
};

BUILDERS.greenapple = () => {
  const outer = new THREE.Group();
  const S = skin('greenapple');
  put(outer, G.sphereHi, paint('#85c25d', S), [0, 0.08, 0], [0.082, 0.077, 0.08]);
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
  const S = skin('lemon');
  put(outer, G.sphereHi, paint('#ecc63a', S), [0, 0.068, 0], [0.086, 0.058, 0.06], [0, 0, 0.13]);
  put(outer, G.sphereLo, paint('#ecc63a', S), [0.083, 0.079, 0], [0.011, 0.012, 0.012]);
  put(outer, G.sphereLo, paint('#ecc63a', S), [-0.083, 0.058, 0], [0.011, 0.012, 0.012]);
  leaf(outer, 0.015, 0.132, 0, 0.03, '#4e8a45', 0.25, 0.2);
  const core = coreBlob('#ffeb9e', '#fffbd3', 0.065, 0.044, 0.045, 0.068);
  return { outer, core };
};

/* ---- veggies ------------------------------------------------------------- */

BUILDERS.tomato = () => {
  const outer = new THREE.Group();
  const S = skin('tomato');
  put(outer, G.sphereHi, paint('#e34934', S), [0, 0.073, 0], [0.084, 0.071, 0.082]);
  put(outer, G.sphereMid, paint('#ec5a44', S), [-0.04, 0.082, 0.012], [0.046, 0.045, 0.052]);
  put(outer, G.sphereMid, paint('#ec5a44', S), [0.042, 0.079, 0.008], [0.045, 0.043, 0.05]);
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
  const S = skin('lettuce');
  put(outer, G.sphere, paint('#8abd6a', S), [0, 0.07, 0], [0.082, 0.062, 0.082]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.12;
    put(outer, G.sphere, paint(i % 2 ? '#9fd07f' : '#93c673', S),
      [Math.sin(a) * 0.064, 0.105, Math.cos(a) * 0.064], [0.066, 0.032, 0.041], [0.38, a - Math.PI / 2, 0]);
    put(outer, G.sphere, paint('#c0e296', S),
      [Math.sin(a + 0.45) * 0.047, 0.125, Math.cos(a + 0.45) * 0.047], [0.047, 0.027, 0.03],
      [0.2, a + 0.45 - Math.PI / 2, 0.15]);
  }
  put(outer, G.sphere, paint('#cfe8a4', S), [0, 0.112, 0], [0.044, 0.04, 0.044]);
  const core = coreBlob('#e6f0b5', '#fbffd1', 0.054, 0.047, 0.054, 0.07);
  return { outer, core };
};

BUILDERS.cucumber = () => {
  const outer = new THREE.Group();
  const S = skin('cucumber');
  // the seven wart spheres now live in the stripe map (wart bands + dots)
  put(outer, new THREE.CapsuleGeometry(0.036, 0.115, 6, 16), paint('#4e8a51', S), [0, 0.098, 0]);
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
  const S = skin('carrot');
  put(outer, new THREE.ConeGeometry(0.046, 0.17, 12), paint('#e98328', S), [0, 0.086, 0]);
  // two rings kept (the widest at its original size, so the bounding box is
  // unchanged) and spread up the taper so the stack still reads as a carrot;
  // the finer growth rings moved into the crumb relief
  for (let i = 0; i < 2; i++) {
    const y = i === 0 ? 0.045 : 0.108;
    const s = i === 0 ? 0.039 : 0.025;
    put(outer, G.torus, paint('#c96f21', skinVar('carrot', { bumpScale: 0.0016 * BUMP_GAIN })), [0, y, 0], [s, s, s], [Math.PI / 2, 0, 0]);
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
  const S = skin('onion');
  put(outer, G.sphere, paint('#8a5499', S), [0, 0.079, 0], [0.08, 0.077, 0.08]);
  put(outer, G.sphere, paint('#9962a4', S), [-0.034, 0.06, 0.036], [0.05, 0.06, 0.045]);
  put(outer, G.sphere, paint('#774683', S), [0.032, 0.118, 0.02], [0.046, 0.04, 0.05]);
  put(outer, new THREE.ConeGeometry(0.03, 0.055, 10), paint('#8a5499', S), [0, 0.166, 0], [1, 1, 1]);
  put(outer, G.cyl, paint('#63402c'), [0.005, 0.204, 0], [0.0045, 0.03, 0.0045], [0.18, 0, 0.2]);
  for (let i = 0; i < 3; i++) {
    put(outer, G.cyl, paint('#e0d0b9'), [(i - 1) * 0.01, 0.008, 0], [0.002, 0.018, 0.002], [i * 0.3, 0, 0]);
  }
  const core = coreBlob('#f1e1c9', '#fff6e2', 0.06, 0.056, 0.06, 0.07);
  return { outer, core };
};

BUILDERS.corn = () => {
  const outer = new THREE.Group();
  // the painted kernel map is kept; the relief comes from the kernel bump map
  // (same 10×12 grid, same repeat) and the pores from the pore map
  const cornMat = paint('#ffffff', {
    map: cornTexture(),
    rough: 0.45,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    bumpMap: detailTex('kernel'),
    bumpScale: 0.0026 * BUMP_GAIN,
    roughnessMap: detailTex('pore'),
    envMapIntensity: 1.0,
  });
  put(outer, new THREE.CylinderGeometry(0.043, 0.05, 0.15, 24, 1, true), cornMat, [0, 0.086, 0]);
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
  // E family paper cup: matte crumb relief, brushed flow marks in the roughness
  const cup = {
    rough: 0.62,
    clearcoat: 0.08,
    clearcoatRoughness: 0.44,
    envMapIntensity: 0.85,
    bumpMap: detailTex('crumb'),
    bumpScale: 0.0016 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  // F family cream: tight glaze highlight
  const cream = {
    rough: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.10,
    envMapIntensity: 1.35,
    bumpMap: detailTex('crumb'),
    bumpScale: 0.0012 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  put(outer, new THREE.CylinderGeometry(0.049, 0.037, 0.095, 20), paint('#f8edda', cup), [0, 0.05, 0]);
  put(outer, new THREE.CylinderGeometry(0.0505, 0.046, 0.023, 20), paint('#f5afb7', cup), [0, 0.08, 0]);
  put(outer, G.cyl, paint('#f4e2c8', cup), [0, 0.101, 0], [0.044, 0.012, 0.044]);
  put(outer, G.sphere, paint('#fff7ea', cream), [0, 0.113, 0], [0.036, 0.018, 0.036]);
  put(outer, G.sphere, paint('#fffaef', cream), [0.004, 0.126, 0.004], [0.025, 0.017, 0.025]);
  put(outer, G.sphere, paint('#fffbf2', cream), [0.0, 0.139, 0.0], [0.013, 0.018, 0.013]);
  for (const [x, y, z, s] of [[0.02, 0.11, 0.025, 0.014], [-0.022, 0.11, 0.02, 0.013], [0.0, 0.112, -0.024, 0.012]]) {
    put(outer, G.sphere, paint('#e64b58', { rough: 0.30, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 1.2 }), [x, y, z], [s, s * 0.92, s]);
  }
  leaf(outer, 0.016, 0.148, 0.0, 0.024, '#538d49', -0.25, 0.5);
  put(outer, G.plane, new THREE.MeshStandardMaterial({ map: creamCupLabel(), roughness: 0.7 }), [0, 0.043, 0.0455], [0.06, 0.032, 1]);
  const core = coreBlob('#ffd8d0', '#fff2e8', 0.044, 0.052, 0.044, 0.056, [{ x: 0.01, y: 0.01, z: 0.03, s: 0.008, color: '#f8a3ac' }]);
  return { outer, core };
};

BUILDERS.pudding = () => {
  const outer = new THREE.Group();
  // body: caramel-spotted custard under a glossy glaze
  const body = {
    rough: 0.26,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.25,
    map: detailTex('crumb', true),
    bumpMap: detailTex('crumb'),
    bumpScale: 0.0014 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  // caramel cap: the wettest thing on the shelf
  const caramel = {
    rough: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.4,
    map: detailTex('crumb', true),
    bumpMap: detailTex('crumb'),
    bumpScale: 0.0010 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  put(outer, new THREE.CylinderGeometry(0.067, 0.072, 0.008, 24), paint('#f4e4c6', { rough: 0.5, envMapIntensity: 0.9 }), [0, 0.004, 0]);
  put(outer, new THREE.CylinderGeometry(0.044, 0.057, 0.085, 24), paint('#f5cd76', body), [0, 0.049, 0]);
  // the four caramel drips are gone; the brushed roughness map carries the flow
  put(outer, new THREE.CylinderGeometry(0.041, 0.044, 0.014, 24), paint('#8a4722', caramel), [0, 0.097, 0]);
  put(outer, G.sphere, paint('#fff3d7', { rough: 0.35 }), [0.012, 0.107, 0.006], [0.02, 0.014, 0.02]);
  put(outer, G.sphere, paint('#f3a65e', { rough: 0.4 }), [0.021, 0.112, 0.015], [0.008, 0.008, 0.008]);
  const core = coreBlob('#ffe2a0', '#fff6ce', 0.05, 0.045, 0.05, 0.06);
  return { outer, core };
};

BUILDERS.sandwich = () => {
  const outer = new THREE.Group();
  const bread = skin('sandwich');
  const cream = {
    rough: 0.46,
    clearcoat: 0.26,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.05,
    bumpMap: detailTex('crumb'),
    bumpScale: 0.0022 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  put(outer, G.rounded4, paint('#d9a45f', bread), [0, 0.026, 0], [0.118, 0.052, 0.074]);
  put(outer, G.rounded4, paint('#ddab6a', bread), [0, 0.115, 0], [0.118, 0.052, 0.074]);
  put(outer, G.rounded4, paint('#bd8a4c', skinVar('sandwich', { rough: 0.70 })), [0, 0.012, 0], [0.106, 0.018, 0.065]);
  put(outer, G.rounded4, paint('#fff3d7', cream), [0, 0.07, 0], [0.108, 0.046, 0.063]);
  // gentle cream bulges
  put(outer, G.sphere, paint('#fff3d7', cream), [-0.03, 0.068, 0.05], [0.036, 0.019, 0.012]);
  put(outer, G.sphere, paint('#fff3d7', cream), [0.034, 0.072, 0.047], [0.026, 0.016, 0.012]);
  for (let i = 0; i < 5; i++) {
    put(outer, G.sphereLo, paint('#fff5de', { rough: 0.7 }), [(-0.04 + i * 0.02), 0.143, 0.01 + (i % 2) * 0.015], [0.004, 0.003, 0.004]);
  }
  put(outer, G.plane, new THREE.MeshStandardMaterial({ map: creamBreadLabel(), roughness: 0.75, transparent: true }), [0, 0.113, 0.038], [0.034, 0.034, 1]);
  const core = coreBlob('#fff2d0', '#fffbea', 0.052, 0.04, 0.052, 0.063);
  return { outer, core };
};

BUILDERS.donut = () => {
  const outer = new THREE.Group();
  const dough = {
    rough: 0.66,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.82,
    bumpMap: detailTex('pore'),
    bumpScale: 0.0032 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  const icing = {
    rough: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.42,
    bumpMap: detailTex('pore'),
    bumpScale: 0.0010 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  put(outer, new THREE.TorusGeometry(0.046, 0.024, 12, 26), paint('#d89c58', dough), [0, 0.026, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  put(outer, new THREE.TorusGeometry(0.047, 0.014, 10, 26), paint('#ec94b2', icing), [0, 0.038, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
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
  const pastry = {
    rough: 0.80,
    clearcoat: 0.06,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.80,
    bumpMap: detailTex('crumb'),
    bumpScale: 0.0100 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  const custard = {
    rough: 0.19,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.42,
    bumpMap: detailTex('crumb'),
    bumpScale: 0.0011 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  put(outer, new THREE.CylinderGeometry(0.056, 0.043, 0.048, 20), paint('#d1995a', pastry), [0, 0.027, 0]);
  put(outer, G.torus, paint('#e9b877', pastry), [0, 0.049, 0], [0.053, 0.053, 0.022], [Math.PI / 2, 0, 0]);
  put(outer, new THREE.CylinderGeometry(0.047, 0.048, 0.012, 20), paint('#ffd066', custard), [0, 0.051, 0]);
  for (const [x, z, s] of [[0.018, 0.02, 0.013], [-0.022, 0.012, 0.01], [0.004, -0.026, 0.009], [-0.012, -0.014, 0.007], [0.03, -0.012, 0.007]]) {
    put(outer, G.sphereLo, paint('#7c421e', { rough: 0.5 }), [x, 0.057, z], [s, 0.0035, s]);
  }
  // fluted pastry edge
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    put(outer, G.sphere, paint(i % 2 ? '#dda765' : '#c48c4f', pastry),
      [Math.sin(a) * 0.052, 0.032, Math.cos(a) * 0.052], [0.01, 0.026, 0.011], [0, a, 0]);
  }
  const core = coreBlob('#ffe2a3', '#fff7d0', 0.047, 0.026, 0.047, 0.036);
  return { outer, core };
};

BUILDERS.daifuku = () => {
  const outer = new THREE.Group();
  // mochi: fuzz bump on the big body, the starch (pore) grains on the upper lobe
  const S = skin('daifuku');
  put(outer, G.sphere, paint('#98c384', S), [0, 0.06, 0], [0.075, 0.057, 0.075]);
  put(outer, G.sphere, paint('#a6cf92', skinVar('daifuku', {
    bumpMap: detailTex('pore'),
    bumpScale: 0.0018 * BUMP_GAIN,
  })), [-0.026, 0.075, 0.02], [0.052, 0.04, 0.05]);
  // the seven dusting dots are gone — the pore map dusts the whole skin now
  leaf(outer, 0.014, 0.122, 0, 0.023, '#5a914a', -0.2, 0.4);
  const core = coreBlob('#edf1c8', '#fbfedc', 0.052, 0.04, 0.052, 0.055);
  return { outer, core };
};

/* ---- chilled drinks ------------------------------------------------------ */

function buildCan(outer, core, def, colors) {
  const r = 0.033;
  const h = 0.112;
  put(outer, new THREE.CylinderGeometry(r, r, h, 24, 1, true), canMaterial(def), [0, h / 2 + 0.004, 0]);
  // G family lid: bare aluminium, brushed, beaded with condensation
  const metal = paint('#d6d4cf', {
    rough: 0.24,
    metal: 0.74,
    clearcoat: 0.30,
    clearcoatRoughness: 0.10,
    roughnessMap: detailTex('drops'),
    envMapIntensity: 1.8,
  });
  put(outer, G.cyl, metal, [0, 0.006, 0], [r * 1.02, 0.008, r * 1.02]);
  put(outer, G.cyl, metal, [0, h + 0.003, 0], [r * 1.02, 0.008, r * 1.02]);
  put(outer, G.cyl, paint('#e6e4de', {
    rough: 0.26,
    metal: 0.72,
    clearcoat: 0.30,
    clearcoatRoughness: 0.10,
    roughnessMap: detailTex('drops'),
    envMapIntensity: 1.8,
  }), [0, h + 0.007, 0], [r * 0.9, 0.004, r * 0.9]);
  put(outer, G.box, paint('#9aa0a0', { metal: 0.55, rough: 0.28 }), [0.006, h + 0.0095, 0], [0.014, 0.0012, 0.005]);
  put(core, G.cyl, paint(colors[0], { rough: 0.24 }), [0, h * 0.5, 0], [r * 0.82, h * 0.9, r * 0.82]);
  put(core, G.sphere, paint(colors[1], { rough: 0.24 }), [0, h * 0.95, 0], [r * 0.82, r * 0.5, r * 0.82]);
  put(core, G.sphere, paint(colors[1], { rough: 0.24 }), [0, h * 0.05, 0], [r * 0.82, r * 0.5, r * 0.82]);
  put(core, G.sphereLo, paint('#fdfbf4', { rough: 0.25 }), [-0.01, h * 0.62, 0.026], [0.007, 0.02, 0.004]);
}

/* H family — cold bottle: wet glaze over condensation beads. */
const BOTTLE_SKIN = {
  matchamilk: { rough: 0.18, cc: 0.90, ccR: 0.08, env: 1.5, bump: 'drops', bumpScale: 0.0018 },
  icedcoffee: { rough: 0.20, cc: 0.85, ccR: 0.06, env: 1.6, bump: 'drops', bumpScale: 0.0018 },
  lacto: { rough: 0.20, cc: 0.85, ccR: 0.10, env: 1.45, bump: 'fuzz', bumpScale: 0.0006 },
};

function buildBottle(outer, core, def) {
  const pts = [
    [0, 0], [0.025, 0], [0.031, 0.011], [0.031, 0.063], [0.026, 0.076],
    [0.014, 0.086], [0.011, 0.089], [0.011, 0.101], [0.014, 0.103], [0.014, 0.112], [0, 0.112],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = new THREE.LatheGeometry(pts, 20);
  const liquid = { matchamilk: '#97b57f', icedcoffee: '#6b4734', lacto: '#e9f2f3' }[def.id] || '#ecdcb8';
  const s = BOTTLE_SKIN[def.id] || BOTTLE_SKIN.matchamilk;
  put(outer, lathe, paint(liquid, {
    rough: s.rough,
    clearcoat: s.cc,
    clearcoatRoughness: s.ccR,
    envMapIntensity: s.env,
    bumpMap: detailTex(s.bump),
    bumpScale: s.bumpScale * BUMP_GAIN,
    roughnessMap: detailTex('drops'),
  }), [0, 0, 0]);
  put(outer, G.cyl, paint(def.id === 'lacto' ? '#6aaed2' : '#e9e6d5', {
    rough: 0.34,
    clearcoat: 0.5,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.3,
  }), [0, 0.119, 0], [0.0155, 0.018, 0.0155]);
  put(outer, G.cyl, paint('#e7e5db', {
    rough: 0.36,
    clearcoat: 0.4,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.25,
  }), [0, 0.108, 0], [0.0145, 0.004, 0.0145]);
  put(outer, G.plane, bottleLabelMaterial(def), [0, 0.045, 0.0315], [0.05, 0.045, 1]);
  put(core, G.cyl, paint(liquid, { rough: 0.25 }), [0, 0.052, 0], [0.024, 0.083, 0.024]);
  put(core, G.sphere, paint(liquid, { rough: 0.25 }), [0, 0.094, 0], [0.021, 0.014, 0.021]);
  put(core, G.sphereLo, paint('#fdfbf4', { rough: 0.3 }), [-0.007, 0.065, 0.021], [0.006, 0.018, 0.003]);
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
  buildCan(outer, core, PRODUCTS.find((p) => p.id === 'icedcoffee'), ['#7d5439', '#c19468']);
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
   Second wave — 20 more flavours modelled after the food-shaped squishy toys
   sold on shopping sites (仿真食物慢回弹捏捏: 西瓜切片、菠萝、香蕉、牛油果、双樱桃、
   南瓜、茄子、蘑菇、青甜椒、西兰花、黄油吐司、焦糖可颂、三角饭团、章鱼小丸子、
   草莓纸杯蛋糕、枫糖华夫饼、珍珠奶茶、脆皮雪糕、鲜橙果汁、椰青).
   Same rules as the first 24: every product is built from primitives, y = 0 is
   the shelf, front faces +z, and { outer, core } is returned.
   -------------------------------------------------------------------------- */

let bobaLabelTex = null;
function bobaLabel() {
  if (bobaLabelTex) return bobaLabelTex;
  bobaLabelTex = canvasTex(512, 160, (c) => {
    c.fillStyle = '#f6ead6';
    c.fillRect(0, 0, 512, 160);
    c.fillStyle = '#8a5a34';
    c.fillRect(0, 0, 512, 14);
    c.fillRect(0, 146, 512, 14);
    c.fillStyle = '#5b3a22';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 58px ${SERIF}`;
    c.fillText('珍珠奶茶', 256, 62);
    c.font = `700 20px ${SANS}`;
    c.fillText('BOBA MILK TEA', 256, 108);
    c.fillStyle = '#3a2318';
    for (const [x, y, r] of [[96, 124, 8], [120, 130, 6], [416, 124, 8], [438, 130, 6], [256, 134, 6], [36, 124, 6], [478, 126, 6]]) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
  });
  bobaLabelTex.wrapS = THREE.RepeatWrapping;
  return bobaLabelTex;
}

let ojLabelTex = null;
function orangeJuiceLabel() {
  if (ojLabelTex) return ojLabelTex;
  ojLabelTex = canvasTex(256, 320, (c) => {
    c.fillStyle = '#ffb13c';
    c.fillRect(0, 0, 256, 320);
    c.fillStyle = '#fff6e2';
    c.beginPath();
    c.arc(128, 138, 86, 0, TAU);
    c.fill();
    c.fillStyle = '#ff8a1e';
    c.beginPath();
    c.arc(128, 138, 62, 0, TAU);
    c.fill();
    c.strokeStyle = '#ffe1a6';
    c.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      c.beginPath();
      c.moveTo(128, 138);
      c.lineTo(128 + Math.cos(a) * 60, 138 + Math.sin(a) * 60);
      c.stroke();
    }
    c.fillStyle = '#fff6e2';
    c.beginPath();
    c.arc(128, 138, 10, 0, TAU);
    c.fill();
    c.fillStyle = '#7a3f0c';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 46px ${SERIF}`;
    c.fillText('鲜橙', 128, 256);
    c.font = `700 16px ${SANS}`;
    c.fillText('ORANGE JUICE · 100%', 128, 294);
  });
  return ojLabelTex;
}

/* ---- new fruit ----------------------------------------------------------- */

BUILDERS.watermelon = () => {
  const outer = new THREE.Group();
  const R = 0.1, th = 0.036;
  const rind = {
    rough: 0.42, clearcoat: 0.36, clearcoatRoughness: 0.32, envMapIntensity: 1.04,
    map: detailTex('stripe', true), bumpMap: detailTex('pore'), bumpScale: 0.0022 * BUMP_GAIN,
    roughnessMap: detailTex('pore'),
  };
  const flesh = {
    rough: 0.30, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 1.2,
    map: detailTex('berry', true), bumpMap: detailTex('pore'), bumpScale: 0.0014 * BUMP_GAIN,
    roughnessMap: detailTex('pore'),
  };
  const sector = new THREE.CylinderGeometry(R, R, th, 24, 1, false, -0.95, 1.9);
  const slice = new THREE.Mesh(sector, [
    paint('#3f8a45', rind),
    paint('#e8454c', flesh),
    paint('#e8454c', flesh),
  ]);
  slice.position.set(0, R, 0);
  slice.rotation.x = Math.PI / 2;
  slice.castShadow = true;
  slice.receiveShadow = true;
  outer.add(slice);
  // two radial cut walls closing the wedge
  for (const sgn of [-1, 1]) {
    const a = 0.95 * sgn;
    put(outer, G.box, paint('#dd3c44', flesh),
      [Math.sin(a) * R * 0.5, R - Math.cos(a) * R * 0.5, 0],
      [R, 0.004, th], [0, 0, a - Math.PI / 2]);
  }
  // pale inner rind arc on both faces
  const band = paint('#dcefc4', { rough: 0.52, bumpMap: detailTex('pore'), bumpScale: 0.0014 * BUMP_GAIN });
  for (const z of [th / 2 + 0.0008, -th / 2 - 0.0008]) {
    put(outer, new THREE.TorusGeometry(R * 0.84, 0.0055, 6, 24, 1.9), band,
      [0, R, z], [1, 1, 1], [0, 0, -Math.PI / 2 - 0.95]);
  }
  // seeds on the red faces
  const seedMat = paint('#2a1a12', { rough: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.18 });
  const seeds = [[-0.03, 0.07], [0.028, 0.064], [0.0, 0.05], [-0.05, 0.044], [0.048, 0.042], [0.018, 0.03], [-0.02, 0.026]];
  for (const z of [th / 2 + 0.0012, -th / 2 - 0.0012]) {
    for (const [x, y] of seeds) put(outer, G.sphereLo, seedMat, [x, y, z], [0.004, 0.0062, 0.0016], [0, 0, x * 3]);
  }
  const core = coreBlob('#ef4a50', '#ff9a95', 0.05, 0.044, 0.017, 0.052, [
    { x: 0.016, y: 0.012, z: 0.012, s: 0.006, color: '#2a1a12' },
    { x: -0.018, y: -0.006, z: 0.012, s: 0.0055, color: '#2a1a12' },
  ]);
  return { outer, core };
};

BUILDERS.pineapple = () => {
  const outer = new THREE.Group();
  const S = skin('pineapple');
  put(outer, G.sphereHi, paint('#e0a63a', S), [0, 0.088, 0], [0.066, 0.078, 0.066]);
  const greens = ['#3f7d3a', '#4f9144', '#5da04c', '#3a7236'];
  const blade = (a, tilt, L, col, w = 0.012) => {
    const dir = new THREE.Vector3(Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt));
    const m = put(outer, G.sphere, paint(col, { rough: 0.68, sheen: 0.25, sheenColor: '#cfe8b0', sheenRoughness: 0.9 }),
      [Math.sin(a) * 0.012 + dir.x * L * 0.46, 0.166 + dir.y * L * 0.46, Math.cos(a) * 0.012 + dir.z * L * 0.46],
      [w, L * 0.5, 0.006]);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    return m;
  };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.25;
    blade(a, 0.52 + (i % 3) * 0.17, 0.062 - (i % 2) * 0.012, greens[i % 4], i % 2 ? 0.013 : 0.011);
  }
  blade(0, 0.06, 0.06, '#5da04c', 0.013);
  blade(2.1, 0.2, 0.052, '#4f9144', 0.011);
  blade(4.2, 0.22, 0.05, '#4f9144', 0.011);
  const core = coreBlob('#ffd95a', '#fff2a8', 0.052, 0.062, 0.052, 0.09, [
    { x: 0.02, y: 0.02, z: 0.03, s: 0.01, color: '#ffe98a' },
    { x: -0.022, y: -0.01, z: 0.032, s: 0.009, color: '#ffe98a' },
  ]);
  return { outer, core };
};

BUILDERS.banana = () => {
  const outer = new THREE.Group();
  const S = skin('banana');
  const R = 0.095, cz = -0.07, cy = 0.034;
  for (let i = 0; i < 11; i++) {
    const u = i / 10;
    const t = -0.82 + u * 1.64;
    const x = R * Math.sin(t), z = cz + R * Math.cos(t);
    const rad = 0.012 + 0.0175 * Math.sin(Math.PI * Math.pow(u, 0.92));
    const col = i === 0 || i === 10 ? '#d2ad38' : i <= 2 || i >= 8 ? '#efd04c' : '#f7dc5c';
    put(outer, G.sphereHi, paint(col, S), [x, cy, z], [rad * 0.92, rad, rad]);
  }
  // longitudinal ridges: three faint darker streaks along the body
  for (const dy of [-0.014, 0.0, 0.015]) {
    const pts = [];
    for (let i = 1; i <= 9; i++) {
      const u = i / 10;
      const t = -0.82 + u * 1.64;
      const rad = 0.012 + 0.0175 * Math.sin(Math.PI * Math.pow(u, 0.92));
      pts.push(new THREE.Vector3(R * Math.sin(t) * 0.98, cy + dy * (rad / 0.03), cz + R * Math.cos(t) * 0.98));
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.0022, 5, false),
      paint('#d9b23a', { rough: 0.58, bumpMap: detailTex('fuzz'), bumpScale: 0.0015 * BUMP_GAIN }));
    outer.add(m);
  }
  put(outer, G.cyl, paint('#7a5a2a', { rough: 0.7 }), [R * Math.sin(-0.86) - 0.006, cy + 0.006, cz + R * Math.cos(-0.86) + 0.004], [0.005, 0.018, 0.005], [0.5, 0, 0.7]);
  put(outer, G.sphereLo, paint('#3d2a16', { rough: 0.6 }), [R * Math.sin(0.86), cy, cz + R * Math.cos(0.86)], [0.005, 0.005, 0.005]);
  const core = coreBlob('#fff2c6', '#fffbe8', 0.05, 0.03, 0.034, 0.036);
  return { outer, core };
};

BUILDERS.avocado = () => {
  const outer = new THREE.Group();
  const S = skin('avocado');
  put(outer, G.sphereHi, paint('#3c6a30', S), [0, 0.07, 0], [0.06, 0.07, 0.036]);
  put(outer, G.sphereHi, paint('#427236', S), [0, 0.118, 0], [0.042, 0.044, 0.03]);
  const fleshMat = {
    rough: 0.42, clearcoat: 0.32, clearcoatRoughness: 0.3, envMapIntensity: 0.95,
    map: detailTex('peach', true), bumpMap: detailTex('fuzz'), bumpScale: 0.0018 * BUMP_GAIN,
    roughnessMap: detailTex('fuzz'),
  };
  put(outer, G.sphereHi, paint('#cfe084', fleshMat), [0, 0.076, 0.022], [0.053, 0.064, 0.014]);
  put(outer, G.sphereHi, paint('#cfe084', fleshMat), [0, 0.116, 0.02], [0.034, 0.038, 0.011]);
  put(outer, G.sphereHi, paint('#6b4526', {
    rough: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 1.1,
    bumpMap: detailTex('pore'), bumpScale: 0.0012 * BUMP_GAIN,
  }), [0, 0.072, 0.034], [0.024, 0.028, 0.015]);
  put(outer, G.cyl, paint('#5a4a2a', { rough: 0.7 }), [0, 0.162, 0], [0.005, 0.012, 0.005]);
  const core = coreBlob('#e2ecaa', '#f6fad4', 0.048, 0.056, 0.024, 0.082, [
    { x: 0.004, y: -0.006, z: 0.02, s: 0.014, color: '#7a4f2a' },
  ]);
  return { outer, core };
};

BUILDERS.cherry = () => {
  const outer = new THREE.Group();
  const S = skin('cherry');
  put(outer, G.sphereHi, paint('#9c1526', S), [-0.036, 0.04, 0.008], [0.036, 0.034, 0.036]);
  put(outer, G.sphereHi, paint('#a81a2c', S), [0.038, 0.044, 0], [0.034, 0.033, 0.034]);
  put(outer, G.sphereLo, paint('#5c0d16', { rough: 0.4 }), [-0.036, 0.072, 0.008], [0.007, 0.003, 0.007]);
  put(outer, G.sphereLo, paint('#5c0d16', { rough: 0.4 }), [0.038, 0.075, 0], [0.007, 0.003, 0.007]);
  const stemMat = paint('#5d7d34', { rough: 0.62, bumpMap: detailTex('fuzz'), bumpScale: 0.0012 * BUMP_GAIN });
  put(outer, G.cyl, stemMat, [-0.018, 0.103, 0.004], [0.0035, 0.068, 0.0035], [0, 0, -0.556]);
  put(outer, G.cyl, stemMat, [0.019, 0.1045, 0], [0.0035, 0.067, 0.0035], [0, 0, 0.605]);
  put(outer, G.sphereLo, paint('#6b4a26', { rough: 0.7 }), [0, 0.133, 0.003], [0.007, 0.006, 0.007]);
  leaf(outer, 0.03, 0.143, 0.004, 0.03, '#4d8a45', 0.5, 0.5);
  const core = coreBlob('#d82a3e', '#ff8a98', 0.04, 0.04, 0.04, 0.042);
  return { outer, core };
};

/* ---- new veggies --------------------------------------------------------- */

BUILDERS.pumpkin = () => {
  const outer = new THREE.Group();
  const S = skin('pumpkin');
  put(outer, G.sphereHi, paint('#e8862c', S), [0, 0.066, 0], [0.07, 0.06, 0.07]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    put(outer, G.sphereHi, paint(i % 2 ? '#ee8f32' : '#e27c26', S),
      [Math.sin(a) * 0.05, 0.066, Math.cos(a) * 0.05], [0.028, 0.058, 0.03], [0, a, 0]);
  }
  put(outer, G.cyl, paint('#6b7a3a', { rough: 0.66, bumpMap: detailTex('fuzz'), bumpScale: 0.002 * BUMP_GAIN }),
    [0.004, 0.138, 0], [0.011, 0.036, 0.011], [0.12, 0.3, -0.22]);
  const core = coreBlob('#ffb347', '#ffe0a0', 0.05, 0.045, 0.05, 0.066, [
    { x: 0.012, y: 0.012, z: 0.026, s: 0.009, color: '#fff0c4' },
    { x: -0.016, y: 0.006, z: 0.024, s: 0.008, color: '#fff0c4' },
  ]);
  return { outer, core };
};

BUILDERS.eggplant = () => {
  const outer = new THREE.Group();
  const S = skin('eggplant');
  put(outer, G.sphereHi, paint('#4b2362', S), [0.004, 0.086, 0], [0.046, 0.08, 0.046], [0.05, 0, -0.12]);
  put(outer, G.sphereHi, paint('#552a70', S), [0.018, 0.15, 0], [0.03, 0.04, 0.03], [0.05, 0, -0.22]);
  const calyx = paint('#4f7f3a', { rough: 0.62, bumpMap: detailTex('fuzz'), bumpScale: 0.0016 * BUMP_GAIN });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    put(outer, G.sphere, calyx, [0.028 + Math.sin(a) * 0.02, 0.17, Math.cos(a) * 0.02], [0.026, 0.008, 0.012], [0.25, a, 0.2]);
  }
  put(outer, G.cyl, paint('#5a7a3c', { rough: 0.6 }), [0.036, 0.192, 0], [0.006, 0.03, 0.006], [0.1, 0, -0.35]);
  const core = coreBlob('#f2e6cc', '#fff8e8', 0.036, 0.064, 0.036, 0.09, [
    { x: 0.008, y: 0.014, z: 0.022, s: 0.005, color: '#e8d4a8' },
  ]);
  return { outer, core };
};

BUILDERS.mushroom = () => {
  const outer = new THREE.Group();
  const S = skin('mushroom');
  put(outer, new THREE.CylinderGeometry(0.024, 0.03, 0.06, 18),
    paint('#efe2cc', { rough: 0.62, bumpMap: detailTex('fuzz'), bumpScale: 0.003 * BUMP_GAIN, roughnessMap: detailTex('fuzz') }), [0, 0.036, 0]);
  put(outer, G.sphereHi, paint('#8a583a', S), [0, 0.088, 0], [0.074, 0.048, 0.074]);
  put(outer, new THREE.TorusGeometry(0.058, 0.014, 8, 22), paint('#9a6844', skinVar('mushroom', { rough: 0.64 })), [0, 0.086, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  put(outer, G.cyl, paint('#e6d6b8', { rough: 0.72 }), [0, 0.078, 0], [0.06, 0.006, 0.06]);
  for (const [x, y, z, s] of [[0.024, 0.122, 0.03, 0.009], [-0.03, 0.116, 0.022, 0.007], [0.004, 0.128, -0.028, 0.008]]) {
    put(outer, G.sphereLo, paint('#c79a70', { rough: 0.6 }), [x, y, z], [s, s * 0.35, s]);
  }
  const core = coreBlob('#f4e6ce', '#fffaf0', 0.05, 0.04, 0.05, 0.075);
  return { outer, core };
};

BUILDERS.bellpepper = () => {
  const outer = new THREE.Group();
  const S = skin('bellpepper');
  put(outer, G.sphereHi, paint('#3f8c3c', S), [0, 0.07, 0], [0.062, 0.064, 0.056]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    put(outer, G.sphereHi, paint(i % 2 ? '#469644' : '#398435', S),
      [Math.sin(a) * 0.032, 0.072, Math.cos(a) * 0.028], [0.034, 0.06, 0.032], [0, a, 0]);
  }
  const calyx = paint('#4c8f3c', { rough: 0.64 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    put(outer, G.sphere, calyx, [Math.sin(a) * 0.014, 0.134, Math.cos(a) * 0.014], [0.022, 0.008, 0.012], [0.2, a, 0]);
  }
  put(outer, G.cyl, paint('#3f7a36', { rough: 0.6 }), [0.002, 0.154, 0], [0.008, 0.03, 0.008], [0.06, 0.4, -0.14]);
  const core = coreBlob('#cfe6a4', '#f0f9d8', 0.048, 0.048, 0.044, 0.072, [
    { x: 0.012, y: 0.01, z: 0.026, s: 0.007, color: '#f8f2c8' },
  ]);
  return { outer, core };
};

BUILDERS.broccoli = () => {
  const outer = new THREE.Group();
  const S = skin('broccoli');
  put(outer, new THREE.CylinderGeometry(0.022, 0.03, 0.07, 16),
    paint('#9dc27a', skinVar('broccoli', { rough: 0.66 })), [0, 0.04, 0]);
  const buds = [
    [0, 0.118, 0, 0.034], [0.034, 0.105, 0.014, 0.028], [-0.034, 0.106, 0.01, 0.028],
    [0.012, 0.104, 0.034, 0.026], [-0.012, 0.105, -0.034, 0.026], [0.03, 0.092, -0.026, 0.024],
    [-0.03, 0.094, -0.024, 0.024], [0.016, 0.134, -0.008, 0.024], [-0.018, 0.132, 0.014, 0.024],
  ];
  buds.forEach(([x, y, z, r], i) => {
    put(outer, G.sphereHi, paint(i % 2 ? '#4f8f43' : '#3f7d38', S), [x, y, z], [r, r * 0.85, r]);
  });
  const core = coreBlob('#e4f0c4', '#f8fce0', 0.05, 0.048, 0.05, 0.1);
  return { outer, core };
};

/* ---- new sweets ---------------------------------------------------------- */

BUILDERS.toast = () => {
  const outer = new THREE.Group();
  const S = skin('toast');
  const crust = skinVar('toast', { rough: 0.62, clearcoat: 0.18 });
  put(outer, G.rounded4, paint('#b87a3c', crust), [0, 0.052, 0], [0.108, 0.092, 0.04]);
  put(outer, G.rounded4, paint('#f6e4bc', S), [0, 0.052, 0.012], [0.098, 0.08, 0.026]);
  put(outer, G.rounded4, paint('#f3dfb4', S), [0, 0.052, -0.012], [0.098, 0.08, 0.026]);
  const butter = {
    rough: 0.28, clearcoat: 0.55, clearcoatRoughness: 0.14, envMapIntensity: 1.3,
    bumpMap: detailTex('brushed'), bumpScale: 0.0008 * BUMP_GAIN, roughnessMap: detailTex('brushed'),
  };
  put(outer, G.rounded, paint('#ffd35c', butter), [0.006, 0.1, 0.004], [0.044, 0.014, 0.03], [0.02, 0.2, -0.06]);
  put(outer, G.sphereLo, paint('#ffe48a', butter), [-0.024, 0.094, 0.012], [0.012, 0.006, 0.012]);
  const core = coreBlob('#fff0c8', '#fffbe8', 0.05, 0.046, 0.022, 0.054);
  return { outer, core };
};

BUILDERS.croissant = () => {
  const outer = new THREE.Group();
  const S = skin('croissant');
  const cg = new THREE.Group();
  cg.position.set(0, 0.03, 0);
  cg.rotation.y = 0.3;
  outer.add(cg);
  const R = 0.056, tube = 0.022, arc = Math.PI * 1.32;
  const body = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 10, 30, arc), paint('#c98a44', S));
  body.rotation.set(Math.PI / 2, 0, 1.57 - arc / 2);
  body.castShadow = true;
  body.receiveShadow = true;
  cg.add(body);
  // rolled-dough ridges along the crescent, fatter in the middle
  const roll = paint('#d1924a', skinVar('croissant', { rough: 0.52 }));
  const ridgeMat = paint('#b97b3a', skinVar('croissant', { rough: 0.6 }));
  const N = 7;
  for (let i = 0; i < N; i++) {
    const phi = 1.57 - arc / 2 + ((i + 0.5) / N) * arc;
    const x = Math.cos(phi) * R, z = Math.sin(phi) * R;
    const mid = 1 - Math.abs((i + 0.5) / N - 0.5) * 2;
    const rr = 0.0225 + mid * 0.0065;
    put(cg, G.sphereHi, paint(i % 2 ? '#d1924a' : '#c98a44', i % 2 ? roll : S), [x, 0, z], [rr * 1.04, rr * 0.92, rr * 1.12], [0, -phi, 0]);
  }
  // tapered tips curling in
  for (const phi of [1.57 - arc / 2, 1.57 + arc / 2]) {
    put(cg, G.sphere, ridgeMat, [Math.cos(phi) * R * 0.97, -0.003, Math.sin(phi) * R * 0.97], [0.0125, 0.012, 0.014]);
  }
  const core = coreBlob('#f6d48c', '#fff0c4', 0.05, 0.028, 0.036, 0.034, [
    { x: 0.014, y: 0.004, z: 0.014, s: 0.007, color: '#e0a04a' },
  ]);
  return { outer, core };
};

BUILDERS.onigiri = () => {
  const outer = new THREE.Group();
  const S = skin('onigiri');
  const rice = {
    rough: 0.72, clearcoat: 0.06, clearcoatRoughness: 0.46, envMapIntensity: 0.86,
    map: detailTex('crumb', true), bumpMap: detailTex('pore'), bumpScale: 0.0035 * BUMP_GAIN,
    roughnessMap: detailTex('pore'), sheen: 0.35, sheenColor: '#ffffff',
  };
  const shape = new THREE.Shape();
  shape.moveTo(-0.05, 0.012);
  shape.lineTo(0, 0.094);
  shape.lineTo(0.05, 0.012);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026, bevelEnabled: true, bevelSize: 0.011, bevelThickness: 0.011,
    bevelSegments: 3, curveSegments: 2, steps: 1,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(0, -bb.min.y, -(bb.max.z + bb.min.z) / 2);
  const body = new THREE.Mesh(geo, paint('#f7f1e4', rice));
  body.castShadow = true;
  body.receiveShadow = true;
  outer.add(body);
  // nori band wrapped around the bottom
  put(outer, G.rounded4, paint('#20342a', {
    rough: 0.36, clearcoat: 0.34, clearcoatRoughness: 0.24, envMapIntensity: 1.05,
    map: detailTex('crumb', true), bumpMap: detailTex('fuzz'), bumpScale: 0.0016 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  }), [0, 0.033, 0], [0.036, 0.068, 0.051]);
  // sesame seeds on the rice face
  const ses = [[-0.022, 0.036], [0.024, 0.05], [0.002, 0.068], [-0.008, 0.024], [0.016, 0.022], [0.03, 0.03], [-0.03, 0.052]];
  ses.forEach(([x, y], i) => {
    put(outer, G.sphereLo, paint(i % 3 === 0 ? '#2b2118' : '#f3ead2', { rough: 0.5 }), [x, y, 0.0244], [0.0028, 0.0042, 0.0014], [0, 0, i * 0.5]);
  });
  const core = coreBlob('#fff6e6', '#ffffff', 0.044, 0.044, 0.022, 0.052, [
    { x: 0, y: -0.004, z: 0.02, s: 0.012, color: '#e88a8a' },
  ]);
  return { outer, core };
};

BUILDERS.takoyaki = () => {
  const outer = new THREE.Group();
  const S = skin('takoyaki');
  put(outer, G.sphereHi, paint('#c98a45', S), [0, 0.054, 0], [0.056, 0.052, 0.056]);
  const sauce = paint('#4a2618', { rough: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 1.45 });
  const mk = (pts, r, mat) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => (q.isVector3 ? q : new THREE.Vector3(q[0], q[1], q[2]))));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, r, 6, false), mat);
    m.castShadow = true;
    outer.add(m);
    return m;
  };
  mk([[-0.03, 0.092, 0.008], [-0.012, 0.103, 0.026], [0.014, 0.102, 0.022], [0.03, 0.092, 0.002]], 0.006, sauce);
  mk([[-0.024, 0.098, -0.02], [-0.004, 0.105, -0.004], [0.02, 0.1, -0.016], [0.03, 0.086, -0.03]], 0.006, sauce);
  const mayo = paint('#fff6e4', { rough: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.16, envMapIntensity: 1.2 });
  const zig = [];
  for (let i = 0; i <= 10; i++) {
    const u = -0.034 + (i / 10) * 0.068;
    zig.push(new THREE.Vector3(u, 0.106 - Math.abs(u) * 0.22, (i % 2 ? 1 : -1) * 0.013 + Math.sin(i) * 0.004));
  }
  mk(zig, 0.0032, mayo);
  for (const [x, y, z, r] of [[0.004, 0.114, 0.004, 0.4], [-0.014, 0.112, -0.006, -0.3], [0.016, 0.11, -0.008, 0.9]]) {
    put(outer, G.sphereLo, paint('#d8a882', { rough: 0.72 }), [x, y, z], [0.014, 0.0022, 0.008], [0.3, r, 0.2]);
  }
  for (const [x, z] of [[-0.02, 0.016], [0.024, 0.012], [0.002, 0.03]]) {
    put(outer, G.sphereLo, paint('#3f6b34', { rough: 0.7 }), [x, 0.099, z], [0.005, 0.0015, 0.004]);
  }
  const core = coreBlob('#f6d48a', '#fff0c0', 0.046, 0.042, 0.046, 0.054, [
    { x: 0.008, y: -0.004, z: 0.022, s: 0.011, color: '#d8563e' },
  ]);
  return { outer, core };
};

BUILDERS.cupcake = () => {
  const outer = new THREE.Group();
  const paper = {
    rough: 0.66, clearcoat: 0.06, clearcoatRoughness: 0.46, envMapIntensity: 0.82,
    map: detailTex('stripe', true), bumpMap: detailTex('brushed'), bumpScale: 0.0014 * BUMP_GAIN,
    roughnessMap: detailTex('brushed'),
  };
  put(outer, new THREE.CylinderGeometry(0.047, 0.036, 0.052, 22), paint('#f2c9b4', paper), [0, 0.028, 0]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    put(outer, G.box, paint('#e8b8a0', { rough: 0.7 }), [Math.sin(a) * 0.041, 0.028, Math.cos(a) * 0.041], [0.003, 0.05, 0.006], [0, a, 0.05]);
  }
  const cream = {
    rough: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.16, envMapIntensity: 1.3,
    bumpMap: detailTex('crumb'), bumpScale: 0.0012 * BUMP_GAIN, roughnessMap: detailTex('brushed'),
  };
  put(outer, G.sphereHi, paint('#fff1e6', cream), [0, 0.066, 0], [0.049, 0.024, 0.049]);
  put(outer, G.sphereHi, paint('#ffe9dc', cream), [0.002, 0.086, 0.002], [0.039, 0.022, 0.039]);
  put(outer, G.sphereHi, paint('#fff2e8', cream), [-0.001, 0.104, 0], [0.027, 0.019, 0.027]);
  put(outer, G.sphere, paint('#fff4ec', cream), [0, 0.12, 0], [0.013, 0.016, 0.013]);
  const cols = ['#ff7b8f', '#ffd35c', '#7fd0d8', '#b58fe0', '#8fce7c'];
  const layers = [[0.044, 0.07], [0.032, 0.088], [0.02, 0.106]];
  for (let i = 0; i < 15; i++) {
    const [rr, yy] = layers[i % 3];
    const a = i * 2.4 + 0.4;
    put(outer, G.box, paint(cols[i % 5], { rough: 0.45 }),
      [Math.cos(a) * rr, yy, Math.sin(a) * rr], [0.008, 0.0026, 0.0026], [a, a * 1.7, 0.6]);
  }
  put(outer, G.sphereHi, paint('#c2172c', { rough: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.1, envMapIntensity: 1.4 }),
    [0.002, 0.148, 0.002], [0.015, 0.014, 0.015]);
  put(outer, G.cyl, paint('#5d7a35', { rough: 0.6 }), [0.004, 0.168, 0.002], [0.0022, 0.022, 0.0022], [0.1, 0, 0.2]);
  const core = coreBlob('#ffe7d2', '#fff8ee', 0.04, 0.05, 0.04, 0.062, [
    { x: 0.01, y: 0.012, z: 0.024, s: 0.009, color: '#f6a0ac' },
  ]);
  return { outer, core };
};

BUILDERS.waffle = () => {
  const outer = new THREE.Group();
  const S = skin('waffle');
  put(outer, G.rounded4, paint('#d9a04e', S), [0, 0.022, 0], [0.112, 0.036, 0.112]);
  const dim = { rough: 0.62, bumpMap: detailTex('crumb'), bumpScale: 0.004 * BUMP_GAIN, roughnessMap: detailTex('brushed') };
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = -0.036 + c * 0.024, z = -0.036 + r * 0.024;
      put(outer, G.sphereLo, paint('#a8702c', dim), [x, 0.0392, z], [0.0085, 0.0035, 0.0085]);
    }
  }
  const syrup = paint('#c47a1e', { rough: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.45 });
  const pts = [[-0.042, 0.042, 0.02], [-0.02, 0.045, -0.014], [0.006, 0.045, 0.018], [0.03, 0.045, -0.016], [0.046, 0.042, 0.01]]
    .map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const drz = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.0045, 6, false), syrup);
  drz.castShadow = true;
  outer.add(drz);
  put(outer, G.rounded, paint('#ffd35c', {
    rough: 0.26, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 1.35,
    bumpMap: detailTex('brushed'), bumpScale: 0.0008 * BUMP_GAIN, roughnessMap: detailTex('brushed'),
  }), [0.012, 0.05, 0.014], [0.036, 0.013, 0.026], [0.02, 0.35, -0.05]);
  const core = coreBlob('#f6dca0', '#fff4cc', 0.052, 0.03, 0.052, 0.03);
  return { outer, core };
};

/* ---- new chilled drinks -------------------------------------------------- */

BUILDERS.boba = () => {
  const outer = new THREE.Group();
  const cup = {
    rough: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.55,
    bumpMap: detailTex('drops'), bumpScale: 0.0008 * BUMP_GAIN, roughnessMap: detailTex('brushed'),
  };
  // clear bottom section with tapioca pearls
  put(outer, new THREE.CylinderGeometry(0.033, 0.028, 0.032, 22, 1, true), paint('#efe4d2', {
    rough: 0.10, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.6,
    transparent: true, opacity: 0.62, side: 2,
  }), [0, 0.017, 0]);
  const pearl = paint('#3a2318', { rough: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.14, envMapIntensity: 1.3 });
  for (const [x, z, y, s] of [
    [-0.012, 0.01, 0.013, 0.0075], [0.003, 0.016, 0.011, 0.007], [0.016, 0.004, 0.014, 0.0075],
    [-0.005, -0.004, 0.012, 0.007], [-0.017, -0.007, 0.014, 0.0068], [0.01, -0.012, 0.013, 0.007],
    [0.0, 0.005, 0.023, 0.0068], [-0.01, 0.003, 0.025, 0.0068], [0.007, 0.0, 0.025, 0.0065],
  ]) put(outer, G.sphereLo, pearl, [x, y, z], [s, s, s]);
  put(outer, new THREE.CylinderGeometry(0.038, 0.033, 0.086, 24), paint('#c8956a', cup), [0, 0.075, 0]);
  put(outer, new THREE.CylinderGeometry(0.0392, 0.0374, 0.05, 24, 1, true),
    new THREE.MeshStandardMaterial({ map: bobaLabel(), roughness: 0.58 }), [0, 0.082, 0]);
  const lidMat = paint('#e9f1f2', {
    rough: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.6,
    transparent: true, opacity: 0.55, side: 2,
  });
  put(outer, G.cyl, paint('#eef4f4', { rough: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.5 }), [0, 0.121, 0], [0.040, 0.006, 0.040]);
  put(outer, new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, Math.PI / 2), lidMat, [0, 0.124, 0], [0.038, 0.018, 0.038]);
  put(outer, G.cyl, paint('#e8665f', { rough: 0.34, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.2 }),
    [0.011, 0.155, 0.004], [0.005, 0.082, 0.005], [0.08, 0, -0.22]);
  const core = coreBlob('#d9b38c', '#f3dcc2', 0.032, 0.06, 0.032, 0.072, [
    { x: 0.007, y: -0.03, z: 0.018, s: 0.008, color: '#3a2318' },
  ]);
  return { outer, core };
};

BUILDERS.icecream = () => {
  const outer = new THREE.Group();
  const choc = {
    rough: 0.26, clearcoat: 0.62, clearcoatRoughness: 0.16, envMapIntensity: 1.28,
    map: detailTex('crumb', true), bumpMap: detailTex('pore'), bumpScale: 0.0022 * BUMP_GAIN,
    roughnessMap: detailTex('pore'),
  };
  put(outer, G.rounded, paint('#d9b98a', {
    rough: 0.72, bumpMap: detailTex('fuzz'), bumpScale: 0.0018 * BUMP_GAIN, roughnessMap: detailTex('fuzz'),
  }), [0, 0.03, 0], [0.018, 0.062, 0.008]);
  put(outer, G.rounded4, paint('#4e2c1c', choc), [0, 0.115, 0], [0.066, 0.118, 0.034]);
  const dz = paint('#7a4a2a', { rough: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.4 });
  const mk = (pts) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), 20, 0.0042, 6, false), dz);
    m.castShadow = true;
    outer.add(m);
  };
  mk([[-0.026, 0.16, 0.018], [-0.008, 0.14, 0.02], [0.012, 0.122, 0.02], [0.026, 0.1, 0.018]]);
  mk([[-0.026, 0.115, 0.019], [-0.006, 0.1, 0.02], [0.014, 0.088, 0.019], [0.028, 0.072, 0.017]]);
  for (const [x, y, z, r] of [[-0.02, 0.168, 0.018, 0.3], [0.018, 0.17, 0.018, -0.4], [0.004, 0.075, 0.019, 0.7]]) {
    put(outer, G.sphereLo, paint('#e6c48a', { rough: 0.6 }), [x, y, z], [0.008, 0.004, 0.005], [0, 0, r]);
  }
  const core = coreBlob('#fff2d8', '#fffbea', 0.04, 0.056, 0.022, 0.115);
  return { outer, core };
};

BUILDERS.orangejuice = () => {
  const outer = new THREE.Group();
  const paper = {
    rough: 0.42, clearcoat: 0.32, clearcoatRoughness: 0.24, envMapIntensity: 1.05,
    bumpMap: detailTex('crumb'), bumpScale: 0.0010 * BUMP_GAIN, roughnessMap: detailTex('brushed'),
  };
  put(outer, G.rounded4, paint('#ffb13c', paper), [0, 0.056, 0], [0.064, 0.104, 0.064]);
  put(outer, G.plane, new THREE.MeshStandardMaterial({ map: orangeJuiceLabel(), roughness: 0.5 }), [0, 0.056, 0.0326], [0.056, 0.084, 1]);
  // gable roof: two panels meeting at a ridge
  put(outer, G.box, paint('#ffc45c', paper), [-0.016, 0.127, 0], [0.05, 0.004, 0.066], [0, 0, -0.87]);
  put(outer, G.box, paint('#ffc45c', paper), [0.016, 0.127, 0], [0.05, 0.004, 0.066], [0, 0, 0.87]);
  put(outer, G.box, paint('#f0a232', paper), [0, 0.146, 0], [0.008, 0.008, 0.068]);
  // screw cap and a short straw
  put(outer, G.cyl, paint('#f7f3ea', { rough: 0.4, clearcoat: 0.3 }), [0.0, 0.152, 0.024], [0.011, 0.007, 0.011]);
  put(outer, G.cyl, paint('#f5f0e6', { rough: 0.42, clearcoat: 0.35 }), [0.016, 0.18, 0.006], [0.0032, 0.07, 0.0032], [0.12, 0, -0.3]);
  const core = coreBlob('#ffb347', '#ffe0a0', 0.03, 0.05, 0.03, 0.06);
  return { outer, core };
};

BUILDERS.coconut = () => {
  const outer = new THREE.Group();
  const S = {
    rough: 0.5, clearcoat: 0.26, clearcoatRoughness: 0.36, envMapIntensity: 0.98,
    map: detailTex('stripe', true), bumpMap: detailTex('fuzz'), bumpScale: 0.0035 * BUMP_GAIN,
    roughnessMap: detailTex('fuzz'), sheen: 0.30, sheenColor: '#eef6d8',
  };
  put(outer, G.sphereHi, paint('#cfe0b0', S), [0, 0.06, 0], [0.06, 0.062, 0.06]);
  put(outer, G.cyl, paint('#f4f0dc', { rough: 0.55, bumpMap: detailTex('brushed'), bumpScale: 0.002 * BUMP_GAIN }), [0, 0.118, 0], [0.03, 0.014, 0.03]);
  put(outer, G.cyl, paint('#e4dcc0', { rough: 0.6 }), [0, 0.126, 0], [0.026, 0.005, 0.026]);
  put(outer, G.cyl, paint('#fbf8ea', { rough: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.2 }), [0, 0.13, 0], [0.019, 0.004, 0.019]);
  put(outer, new THREE.TorusGeometry(0.031, 0.005, 6, 20), paint('#b8cf96', { rough: 0.55 }), [0, 0.112, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  put(outer, G.cyl, paint('#ff9fb0', { rough: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.18, envMapIntensity: 1.2 }),
    [0.008, 0.17, 0.004], [0.0045, 0.078, 0.0045], [0.08, 0, -0.16]);
  const core = coreBlob('#f7fbf2', '#ffffff', 0.048, 0.05, 0.048, 0.062, [
    { x: 0.01, y: 0.01, z: 0.028, s: 0.008, color: '#e6f2e0' },
  ]);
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
  // The lip and the flakes are torn crisp skin, not plastic film: they carry
  // the same order of clearcoat / roughness as the shell they came from.
  const lip = new THREE.Mesh(lipGeo, paint(topTear ? (def.id === 'eggtart' ? '#e6b16f' : '#f0a0b8') : fx.light, {
    rough: 0.32,
    clearcoat: 0.6,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.2,
  }));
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
    const chip = new THREE.Mesh(chipGeo, paint(chipColours[i % 3], {
      rough: 0.34,
      clearcoat: 0.5,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.15,
    }));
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
  // The shell's roughness mottle is carried over so the exposed filling is
  // still unevenly wet; the bump map is copied but held at zero so the core's
  // own detail never fights the shell's relief.  Filling materials carry no
  // maps of their own, so the shared pore map supplies the wet mottle.
  core.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const src = o.material;
    if (!src.isMeshStandardMaterial) return;
    const mat = new THREE.MeshPhysicalMaterial({
      color: src.color.clone(),
      map: src.map || null,
      bumpMap: src.bumpMap || null,
      bumpScale: 0,
      roughnessMap: src.roughnessMap || detailTex('pore'),
      roughness: Math.min(0.20, (src.roughness ?? 0.6) * 0.56),
      metalness: src.metalness ?? 0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.3,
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
      addDrop(dx, dy, Math.min(cs.x, cs.y) * (0.035 + rnd() * 0.035), i % 3 === 0 ? '#fdfbf4' : fx.light, 0.5, 1);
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

/* --------------------------------------------------------------------------
   Three-layer interior — crisp shell (untouched builders above), a matte
   hand-pressed soft-clay layer right under it, and the product's own glossy
   flowing filling innermost.  `core` from the builders is shrunk into the
   flowing centre; the clay is generated here as a lumpy plasticine mass that
   fills the space under the shell.
   -------------------------------------------------------------------------- */

function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* A sphere with soft hand-pressed lumps and dents (deterministic per seed). */
function lumpyGeo(seed, segW = 44, segH = 28) {
  const g = new THREE.SphereGeometry(1, segW, segH);
  const pos = g.getAttribute('position');
  let s = (seed >>> 0) || 1;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const a1 = rnd() * TAU, a2 = rnd() * TAU, a3 = rnd() * TAU;
  const f1 = 1.7 + rnd() * 0.9, f2 = 2.6 + rnd() * 1.0, f3 = 4.0 + rnd() * 1.3;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const d = 1
      + 0.105 * Math.sin(v.x * f1 * 2.1 + a1) * Math.cos(v.y * f2 * 2.0 + a2)
      + 0.075 * Math.sin(v.y * f3 * 1.9 + a3) * Math.cos(v.z * f1 * 2.1 + a1)
      + 0.055 * Math.sin(v.z * f2 * 2.0 + a2) * Math.cos(v.x * f3 * 1.8 + a3);
    pos.setXYZ(i, v.x * d, v.y * d, v.z * d);
  }
  g.computeVertexNormals();
  return g;
}

/* Matte plasticine skin: no glaze, soft sheen, kneaded-grain relief. */
function clayMaterial(def, baseHex) {
  const c = new THREE.Color(baseHex);
  const hsl = {};
  c.getHSL(hsl);
  const clay = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 0.86), Math.min(0.82, hsl.l * 0.95 + 0.055));
  const sheen = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 0.55), 0.93);
  const baked = ['toast', 'croissant', 'waffle', 'cupcake', 'onigiri', 'sandwich', 'eggtart', 'takoyaki', 'donut', 'pudding'].includes(def.id);
  const grain = baked ? 'crumb' : 'fuzz';
  return paint('#' + clay.getHexString(), {
    rough: 0.82,
    clearcoat: 0.03,
    clearcoatRoughness: 0.55,
    envMapIntensity: 0.74,
    map: detailTex(grain, true),
    bumpMap: detailTex(grain),
    bumpScale: 0.0072 * BUMP_GAIN,
    roughnessMap: detailTex('fuzz'),
    sheen: 0.42,
    sheenColor: '#' + sheen.getHexString(),
    sheenRoughness: 0.92,
  });
}

function addClayAndFlow(root, box, core, def) {
  root.updateMatrixWorld(true);
  const cBox = new THREE.Box3().setFromObject(core);
  const cc = cBox.getCenter(new THREE.Vector3());
  const cs = cBox.getSize(new THREE.Vector3());
  // Three nested layers: crisp shell (unchanged) → matte soft clay hugging
  // the inside of the shell → the product's own filling shrunk into a flowing
  // core. The clay must stay hidden inside the shell until a tear opens, yet
  // sit close enough behind it that torn skin reveals clay, never a gap.
  const ss = box.getSize(new THREE.Vector3());
  const sc = box.getCenter(new THREE.Vector3());
  const k = 0.68; // how far the product's filling shrinks into the flow core
  const maxDim = Math.max(ss.x, ss.y, ss.z);
  const AX = ['x', 'y', 'z'];
  // Allowed room for the clay, as offsets from the shell box centre. A box
  // does not see dimples, waists or a hollow underside, so the six axis
  // rays probe the real skin first (gaps in an open shell fall back to the box).
  const loA = new THREE.Vector3(0.004 - ss.x * 0.5, 0.004 - ss.y * 0.5, 0.004 - ss.z * 0.5);
  const hiA = new THREE.Vector3(ss.x * 0.5 - 0.004, ss.y * 0.5 - 0.004, ss.z * 0.5 - 0.004);
  const big = [];
  let rc = null;
  const L = maxDim * 1.6;
  const outer = root.getObjectByName('squishy_shell');
  if (outer) {
    outer.updateMatrixWorld(true);
    const tb = new THREE.Box3(), ts = new THREE.Vector3();
    outer.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      tb.setFromObject(o).getSize(ts);
      if (ts.length() >= maxDim * 0.4) big.push(o); // skip stems, leaves, crumbs
    });
  }
  const probeShell = (from, dir) => {
    if (!rc || !big.length) return Infinity;
    rc.ray.origin.copy(from).addScaledVector(dir, L);
    rc.ray.direction.copy(dir).negate();
    rc.near = 0;
    rc.far = L * 1.7;
    let far = Infinity;
    for (const h of rc.intersectObjects(big, false)) {
      const dist = L - h.distance;
      if (dist > 0.005) { far = dist; break; }
    }
    return far;
  };
  if (outer) rc = new THREE.Raycaster();
  const axisDir = new THREE.Vector3();
  if (rc) {
    for (let a = 0; a < 3; a++) {
      axisDir.set(0, 0, 0).setComponent(a, 1);
      const up = probeShell(sc, axisDir);
      const dn = probeShell(sc, axisDir.clone().negate());
      if (isFinite(up)) hiA[AX[a]] = Math.min(hiA[AX[a]], up - 0.004);
      if (isFinite(dn)) loA[AX[a]] = Math.max(loA[AX[a]], -(dn - 0.004));
    }
  }
  const roomX = hiA.x - loA.x, roomY = hiA.y - loA.y, roomZ = hiA.z - loA.z;
  const half = new THREE.Vector3(
    Math.max(0.008, Math.min(cs.x * 0.6, roomX * 0.42)),
    Math.max(0.008, Math.min(cs.y * 0.6, roomY * 0.42)),
    Math.max(0.008, Math.min(cs.z * 0.6, roomZ * 0.42)),
  );
  const cl = new THREE.Vector3();
  const flowC = new THREE.Vector3();
  const flowS = new THREE.Vector3(k, k, k);
  // place the clay as close to the filling as the measured room allows, and
  // slide (and if need be gently squeeze) the filling with it so the flow
  // never pokes out of the clay
  const layout = () => {
    for (let a = 0; a < 3; a++) {
      const name = AX[a];
      const e = 1.08 * half[name] + 0.0045 * ss[name] + 0.0012;
      const lo = sc[name] + loA[name] + e, hi = sc[name] + hiA[name] - e;
      cl[name] = lo <= hi ? Math.min(hi, Math.max(lo, cc[name])) : sc[name] + (loA[name] + hiA[name]) * 0.5;
    }
    for (let a = 0; a < 3; a++) {
      const name = AX[a];
      // the lumpy surface can dip ~10% below the ellipsoid radius locally;
      // a clay flatter than the full flow squeezes the flow on that axis
      flowS[name] = Math.min(k, (0.88 * half[name]) / Math.max(1e-5, cs[name] * 0.5));
      const room = Math.max(0, 0.9 * half[name] - flowS[name] * cs[name] * 0.5);
      flowC[name] = Math.min(cl[name] + room, Math.max(cl[name] - room, cc[name]));
    }
  };
  layout();
  // Shrink the clay until its lumpy envelope (~1.08x) also fits the rounded
  // shell along the 18 diagonal directions (a box-shaped ellipsoid would not).
  if (rc && big.length) {
    const dirs = [];
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      if ((x ? 1 : 0) + (y ? 1 : 0) + (z ? 1 : 0) > 1) dirs.push(new THREE.Vector3(x, y, z).normalize());
    }
    for (let pass = 0; pass < 4; pass++) {
      let f = 1;
      for (const dir of dirs) {
        const R = probeShell(cl, dir);
        if (!isFinite(R) || R < maxDim * 0.3) continue;
        const ur = 1 / Math.sqrt((dir.x / half.x) ** 2 + (dir.y / half.y) ** 2 + (dir.z / half.z) ** 2);
        const need = 1.08 * ur + 0.0025;
        if (need > R) f = Math.min(f, Math.max(0.7, (R - 0.0025) / (1.08 * ur)));
      }
      if (f >= 0.994) break;
      half.multiplyScalar(f);
      layout();
    }
  }
  let baseHex = '#f1c27c';
  core.traverse((o) => {
    if (o.isMesh && o.material && o.material.color) baseHex = '#' + o.material.color.getHexString();
  });
  // shrink the product's own filling into the innermost flowing core
  core.scale.copy(flowS);
  core.position.set(flowC.x - flowS.x * cc.x, flowC.y - flowS.y * cc.y, flowC.z - flowS.z * cc.z);
  const clay = new THREE.Group();
  clay.name = 'squishy_clay';
  clay.visible = false;
  const mat = clayMaterial(def, baseHex);
  const base = hashId(def.id + '-clay');
  put(clay, lumpyGeo(base), mat, [cl.x, cl.y, cl.z], [half.x, half.y, half.z]);
  const rnd = seededRandom({ id: def.id + '-lumps' });
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU;
    const ph = Math.acos(rnd() * 2 - 1);
    const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a));
    // (reach + 1.03 * size) stays below 1.0 so a lump never leaves the base lump's envelope
    const reach = 0.24 + rnd() * 0.2;
    const size = 0.34 + rnd() * 0.14;
    put(clay, lumpyGeo((base + 7919 * (i + 1)) >>> 0), mat,
      [cl.x + dir.x * half.x * reach, cl.y + dir.y * half.y * reach, cl.z + dir.z * half.z * reach],
      [half.x * size, half.y * size, half.z * size]);
  }
  root.add(clay);
  return clay;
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
  // three layers inside the crisp shell: clay (matte) wraps the flowing centre
  const clay = addClayAndFlow(root, box, core, def);
  clay.visible = false;
  core.visible = false;
  root.userData.defId = def.id;
  root.userData.fractureCentre = rupture.centre.clone();
  root.userData.fractureRadius = rupture.radius;
  root.userData.fractureFrontZ = rupture.frontZ;
  return root;
}
