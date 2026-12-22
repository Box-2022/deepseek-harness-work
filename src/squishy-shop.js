/* ==========================================================================
   HOSHI MART · CRISP LAB — squishy-shop.js
   Turns the shop shelves into a walk-in "crispy squishy" counter:
   pick a little fruit / veggie / dessert / drink off the shelf, hold to
   charge, release to crack the crisp shell, then put it back or drop the
   broken core into the recycling bin by the door.
   ========================================================================== */

import * as THREE from 'three';
import { PRODUCTS, CATEGORY_INFO, SQUISH_FX, buildSquishyTemplate } from './squishy-products.js';

const STORE_KEY = 'hoshi-crisp-lab-v2';
const REACH = 2.5;
const COMBO_WINDOW = 2600; // ms
const CHARGE_MS = 900;
const CRIT_FROM = 0.58; // 0.58–0.82 of the charge = crisp timing window
const CRIT_TO = 0.82;
const MIN_HOLD = 0.12;
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
const SERIF = '"Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
const SANS = '"Avenir Next Condensed", "Avenir Next", "Helvetica Neue", "PingFang SC", sans-serif';
const MONO = '"SF Mono", "JetBrains Mono", Menlo, Consolas, monospace';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pad2 = (n) => String(n).padStart(2, '0');
const TAU = Math.PI * 2;

/* --------------------------------------------------------------------------
   Canvas helpers for the shop signage
   -------------------------------------------------------------------------- */

function signTexture({ eyebrow, title, english, sub, accent = '#f0b56d' }) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d');
  const r = 28;
  ctx.clearRect(0, 0, 768, 192);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(5, 5, 758, 182, r);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 768, 192);
  g.addColorStop(0, '#15251f');
  g.addColorStop(0.55, '#1b2c24');
  g.addColorStop(1, '#0e1d18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 192);
  ctx.fillStyle = 'rgba(240,181,109,0.08)';
  ctx.beginPath();
  ctx.arc(690, 28, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,181,109,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(690, 28, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(5, 5, 758, 182, r);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText(eyebrow, 38, 38);

  ctx.fillStyle = '#f4ecdc';
  ctx.font = `600 76px ${SERIF}`;
  ctx.fillText(title, 36, 100);

  ctx.fillStyle = 'rgba(244,236,220,0.62)';
  ctx.textAlign = 'right';
  ctx.font = `700 22px ${SANS}`;
  ctx.fillText(english, 730, 88);
  ctx.fillStyle = 'rgba(244,236,220,0.4)';
  ctx.font = `600 14px ${SANS}`;
  ctx.fillText(sub, 730, 118);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(240,181,109,0.55)';
  ctx.font = `600 13px ${MONO}`;
  ctx.fillText('CRISP LAB · HOSHI MART · 24H', 38, 158);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function signPanel(tex, w, h) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.15,
    toneMapped: false,
    side: THREE.FrontSide,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

/* --------------------------------------------------------------------------
   Audio: tiny crisp crackles, generated live (copied spirit from the
   original standalone 脆皮捏捏 page; no samples are loaded)
   -------------------------------------------------------------------------- */

let audio = null;

function getAudio() {
  if (audio) return audio;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    const ac = new AC({ latencyHint: 'interactive' });
    const master = ac.createGain();
    master.gain.value = 0.82;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ac.destination);
    const noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 1.1), ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    audio = { ctx: ac, master, noise };
    return audio;
  } catch (error) {
    return null;
  }
}

function unlockAudio() {
  const a = getAudio();
  if (!a) return null;
  if (a.ctx.state !== 'running') a.ctx.resume().catch(() => {});
  return a;
}

function noiseBurst(a, opt = {}) {
  const t = a.ctx.currentTime + (opt.when || 0);
  const dur = opt.dur ?? 0.12;
  const src = a.ctx.createBufferSource();
  src.buffer = a.noise;
  src.playbackRate.value = opt.rate ?? 1;
  const filter = a.ctx.createBiquadFilter();
  filter.type = opt.type ?? 'bandpass';
  filter.frequency.value = opt.freq ?? 1800;
  filter.Q.value = opt.q ?? 0.8;
  const gain = a.ctx.createGain();
  const peak = Math.max(0.0002, opt.vol ?? 0.2);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(a.master);
  src.start(t);
  src.stop(t + dur + 0.03);
}

function ping(a, opt = {}) {
  const t = a.ctx.currentTime + (opt.when || 0);
  const dur = opt.dur ?? 0.1;
  const osc = a.ctx.createOscillator();
  const gain = a.ctx.createGain();
  osc.type = opt.type ?? 'sine';
  osc.frequency.setValueAtTime(opt.freq ?? 140, t);
  if (opt.freq2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, opt.freq2), t + dur);
  const peak = Math.max(0.0002, opt.vol ?? 0.1);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(a.master);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

function playUi() {
  const a = unlockAudio();
  if (!a) return;
  ping(a, { dur: 0.06, freq: 520, freq2: 700, vol: 0.028, type: 'triangle' });
}

function playCrunch(strength = 1, crit = false) {
  const a = unlockAudio();
  if (!a) return;
  noiseBurst(a, {
    dur: 0.11 + Math.random() * 0.05,
    vol: 0.21 * strength,
    freq: 1300 + Math.random() * 850,
    q: 0.72,
    rate: 1.25 + Math.random() * 0.35,
  });
  noiseBurst(a, {
    when: 0.017, dur: 0.08, vol: 0.11 * strength,
    freq: 2800 + Math.random() * 1100, q: 0.88, rate: 1.45,
  });
  ping(a, { dur: 0.1, freq: 126, freq2: 52, vol: 0.11 * strength, type: 'sine' });
  if (crit) {
    noiseBurst(a, { dur: 0.22, vol: 0.2, freq: 3800, q: 1.3, rate: 1.6 });
    ping(a, { dur: 0.11, freq: 1180, freq2: 1620, vol: 0.045, type: 'triangle' });
  }
}

function playBreak() {
  const a = unlockAudio();
  if (!a) return;
  for (let i = 0; i < 5; i++) {
    noiseBurst(a, {
      when: i * 0.046, dur: 0.09 + Math.random() * 0.08,
      vol: 0.22 * Math.pow(0.8, i), freq: 850 + Math.random() * 1900,
      q: 0.75, rate: 1.05 + Math.random() * 0.45,
    });
  }
  noiseBurst(a, { dur: 0.42, vol: 0.1, freq: 520, q: 0.4, rate: 0.6, type: 'lowpass' });
  ping(a, { dur: 0.36, freq: 98, freq2: 39, vol: 0.19, type: 'sine' });
  ping(a, { when: 0.04, dur: 0.15, freq: 1650, freq2: 680, vol: 0.035, type: 'triangle' });
}

function playSquish() {
  const a = unlockAudio();
  if (!a) return;
  ping(a, { dur: 0.16, freq: 165, freq2: 78, vol: 0.075, type: 'sine' });
  noiseBurst(a, { dur: 0.1, vol: 0.05, freq: 520, q: 0.5, type: 'lowpass', rate: 0.7 });
}

function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (error) { /* ignore */ }
}

/* --------------------------------------------------------------------------
   Style helpers for the in-store squishy fits
   -------------------------------------------------------------------------- */

const matCache = new Map();
function flatMat(hex, opt = {}) {
  const key = `${hex}|${opt.rough ?? 0.6}|${opt.metal ?? 0}|${opt.side ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: opt.rough ?? 0.6,
      metalness: opt.metal ?? 0,
      side: opt.side === 2 ? THREE.DoubleSide : THREE.FrontSide,
    });
    matCache.set(key, m);
  }
  return m;
}

/* --------------------------------------------------------------------------
   Main factory
   -------------------------------------------------------------------------- */

export function createSquishyShop({
  scene,
  camera,
  model,
  canvas,
  body,
  isWalking,
  onExitWalk,
}) {
  if (!model) throw new Error('createSquishyShop needs the loaded model');

  /* ---------- DOM handles ---------- */
  const $ = (id) => document.getElementById(id);
  const el = {
    found: $('crispFound'), broken: $('crispBroken'),
    card: $('crispCard'), cat: $('crispCat'), code: $('crispCode'),
    name: $('crispName'), en: $('crispEn'), spec: $('crispSpec'), note: $('crispNote'),
    score: $('crispScore'), cracks: $('crispCracks'), combo: $('crispCombo'),
    meter: $('crispMeterFill'),
    hint: $('crispHint'), charge: $('crispCharge'), chargeFill: $('crispChargeFill'),
    chargeLabel: $('crispChargeLabel'), toast: $('crispToast'),
    primary: $('crispPrimary'), primaryLabel: $('crispPrimaryLabel'),
    sendBack: $('crispReturn'),
  };

  /* ---------- Save file ---------- */
  const memory = { v: 2, seen: [], brokenIds: [], crushes: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.seen)) memory.seen = raw.seen.filter((id) => byId.has(id));
      if (Array.isArray(raw.brokenIds)) memory.brokenIds = raw.brokenIds.filter((id) => byId.has(id));
      if (Number.isFinite(raw.crushes)) memory.crushes = Math.max(0, Math.round(raw.crushes));
      if (raw.v !== 2) memory.crushes = memory.crushes || 0;
    }
  } catch (error) { /* private browsing: keep everything in memory */ }
  let seen = new Set(memory.seen);
  let brokenIds = new Set(memory.brokenIds);
  let crushes = memory.crushes;

  function saveMemory() {
    memory.seen = [...seen];
    memory.brokenIds = [...brokenIds];
    memory.crushes = crushes;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(memory)); } catch (error) { /* ignore */ }
  }

  /* ---------- Scene groups ---------- */
  // The camera is not normally a scene child in the viewer. It needs to be one
  // for a picked-up product (parented to the camera) to render.
  if (!camera.parent) scene.add(camera);
  const shelfGroup = new THREE.Group();
  shelfGroup.name = 'crisp_shop_shelf';
  scene.add(shelfGroup);
  const signGroup = new THREE.Group();
  signGroup.name = 'crisp_shop_signs';
  scene.add(signGroup);

  /* ---------- Hide the old supermarket goods on the four displays ---------- */
  const hideNames = new Set([
    'int_gondola_marker',
    'int_gondola_marker_text',
    'int_freezer_label',
    'int_freezer_text',
  ]);
  const fridgeBox = new THREE.Box3();
  const fridgeCenter = new THREE.Vector3();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name || '';
    if (
      name.startsWith('wall_shelf_items_') ||
      name.startsWith('gondola_items_') ||
      name.startsWith('freezer_items_')
    ) {
      o.visible = false;
      return;
    }
    if (name.startsWith('fridge_cans_') || name.startsWith('fridge_bottles_')) {
      fridgeBox.setFromObject(o);
      fridgeBox.getCenter(fridgeCenter);
      if (fridgeCenter.x > -3.12 && fridgeCenter.x < -1.9) o.visible = false;
      return;
    }
    if (hideNames.has(name)) o.visible = false;
  });

  /* ---------- Shop signs over the four displays ---------- */
  const signs = [
    {
      tex: signTexture({
        eyebrow: 'CRISP LAB · 01 / FRUIT',
        title: '捏捏果园',
        english: 'CRISP ORCHARD',
        sub: '薄衣鲜果 · 捏一下，满是果汁',
        accent: '#f3a47f',
      }),
      w: 1.5, h: 0.375,
      pos: [-5.205, 2.45, -3.57],
      rot: [0, Math.PI / 2, 0],
    },
    {
      tex: signTexture({
        eyebrow: 'CRISP LAB · 02 / VEGGIE',
        title: '捏捏菜园',
        english: 'CRISP GARDEN',
        sub: '脆壳蔬菜 · 咔嚓一声，鲜脆爆汁',
        accent: '#a8cd88',
      }),
      w: 1.6, h: 0.4,
      pos: [-1.7, 2.6, -2.27],
      rot: [0, 0, 0],
    },
    {
      tex: signTexture({
        eyebrow: 'CRISP LAB · 03 / SWEET',
        title: '捏捏甜品屋',
        english: 'CRISP DESSERT',
        sub: '软心甜点 · 温柔一点，再温柔一点',
        accent: '#f0a4b6',
      }),
      w: 1.65, h: 0.33,
      pos: [-1.05, 0.99, -0.655],
      rot: [0, 0, 0],
    },
    {
      tex: signTexture({
        eyebrow: 'CRISP LAB · 04 / CHILL',
        title: '捏捏冰饮',
        english: 'CRISP CHILL',
        sub: '冰镇汽水 · 一口泡沫，一颗夏天',
        accent: '#8fd0dd',
      }),
      w: 1.02, h: 0.27,
      pos: [-2.49, 2.805, -5.63],
      rot: [0, 0, 0],
    },
  ];
  for (const s of signs) {
    const mesh = signPanel(s.tex, s.w, s.h);
    mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
    mesh.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
    signGroup.add(mesh);
  }

  /* ---------- Recycling bin by the door ---------- */
  const bin = new THREE.Group();
  bin.name = 'crisp_bin';
  bin.position.set(4.02, 0.46, 0.24);
  const binW = 0.34, binD = 0.30, binH = 0.30;
  const binCream = flatMat('#e8dbc2', { rough: 0.68 });
  const binGreen = flatMat('#294f43', { rough: 0.6 });
  const binDark = flatMat('#0e1d19', { rough: 0.5 });
  const binAdd = (geo, mat, x, y, z, sx, sy, sz, ry = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    bin.add(m);
    return m;
  };
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  // slatted sides (four walls)
  const slatGT = new THREE.BoxGeometry(1, 1, 1);
  binAdd(slatGT, binCream, 0, binH / 2, binD / 2, binW, binH, 0.022);
  binAdd(slatGT, binCream, 0, binH / 2, -binD / 2, binW, binH, 0.022);
  binAdd(slatGT, binCream, binW / 2, binH / 2, 0, 0.022, binH, binD);
  binAdd(slatGT, binCream, -binW / 2, binH / 2, 0, 0.022, binH, binD);
  // green bottom band
  binAdd(slatGT, binGreen, 0, 0.025, 0, binW + 0.012, 0.05, binD + 0.012);
  // dark mouth / inside
  binAdd(slatGT, binDark, 0, binH - 0.055, 0, binW - 0.045, 0.02, binD - 0.045);
  // green rim bars
  binAdd(slatGT, binGreen, 0, binH, binD / 2, binW + 0.03, 0.03, 0.03);
  binAdd(slatGT, binGreen, 0, binH, -binD / 2, binW + 0.03, 0.03, 0.03);
  binAdd(slatGT, binGreen, binW / 2, binH, 0, 0.03, 0.03, binD + 0.03);
  binAdd(slatGT, binGreen, -binW / 2, binH, 0, 0.03, 0.03, binD + 0.03);

  const binLabel = document.createElement('canvas');
  binLabel.width = 256;
  binLabel.height = 128;
  {
    const c = binLabel.getContext('2d');
    c.fillStyle = '#e8dbc2';
    c.fillRect(0, 0, 256, 128);
    c.strokeStyle = '#294f43';
    c.lineWidth = 6;
    c.strokeRect(4, 4, 248, 120);
    c.fillStyle = '#294f43';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 42px ${SERIF}`;
    c.fillText('脆屑回收', 128, 48);
    c.font = `700 15px ${SANS}`;
    c.fillText('CRISP BIN · 捏碎以后，请丢这里', 128, 92);
  }
  const binLabelTex = new THREE.CanvasTexture(binLabel);
  binLabelTex.colorSpace = THREE.SRGBColorSpace;
  binLabelTex.anisotropy = 4;
  const binLabelMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.14),
    new THREE.MeshBasicMaterial({ map: binLabelTex, toneMapped: false }),
  );
  binLabelMesh.position.set(0, 0.18, binD / 2 + 0.013);
  bin.add(binLabelMesh);

  // two soft old cores sitting inside the bin (a little hint at its purpose)
  const scrap1 = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), flatMat('#f0dcb9', { rough: 0.5 }));
  scrap1.position.set(-0.06, binH - 0.02, 0.02);
  scrap1.scale.set(0.06, 0.035, 0.05);
  bin.add(scrap1);
  const scrap2 = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), flatMat('#8fc073', { rough: 0.5 }));
  scrap2.position.set(0.055, binH - 0.045, -0.025);
  scrap2.scale.set(0.05, 0.03, 0.04);
  bin.add(scrap2);

  scene.add(bin);
  const binCenter = new THREE.Vector3(4.02, 0.46 + binH + 0.02, 0.24);
  // [minX, maxX, minZ, maxZ]
  const colliders = [[3.81, 4.23, 0.05, 0.43]];

  /* ---------- Product placements ---------- */
  const templates = new Map();
  const measurements = new Map();

  function getTemplate(def) {
    if (templates.has(def.id)) return templates.get(def.id);
    const t = buildSquishyTemplate(def);
    t.updateMatrixWorld(true);
    // Measure only the untouched outer skin. The hidden fracture layer has
    // deliberately ragged chips that must not change the held scale or aim.
    const box = new THREE.Box3().setFromObject(t.getObjectByName('squishy_shell'));
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    templates.set(def.id, t);
    measurements.set(def.id, { box, center, size });
    return t;
  }

  const placements = [];
  const pickRoots = [];

  function addPlacement(id, x, y, z, rotY = 0, extra = {}) {
    const def = byId.get(id);
    const template = getTemplate(def);
    const root = template.clone(true);
    root.name = `crisp_${id}_${placements.length}`;
    root.position.set(x, y, z);
    root.rotation.y = rotY;
    root.userData.type = 'crisp';
    const p = {
      index: placements.length,
      id, def,
      root,
      shell: root.getObjectByName('squishy_shell'),
      core: root.getObjectByName('squishy_core'),
      rupture: root.getObjectByName('squishy_rupture'),
      mode: 'shelf', // shelf | held | toss | respawn
      state: 'intact',
      crisp: 100,
      hits: 0,
      cracks: null,
      crackLocal: null,
      rebound: null,
      breakAnim: null,
      homePos: new THREE.Vector3(x, y, z),
      homeQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
      ...extra,
    };
    root.userData.crispPlacement = p;
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    shelfGroup.add(root);
    placements.push(p);
    pickRoots.push(root);
    return p;
  }

  const jitter = (i) => ((Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1) * 0.16 - 0.08;

  // Fruit — left wall shelf (faces +x). 8 columns × 4 levels = 32.
  {
    const ids = ['mandarin', 'peach', 'strawberry', 'grapes', 'greenapple', 'lemon'];
    const levels = [1.012, 1.36, 1.711, 2.058];
    let n = 0;
    for (let lv = 0; lv < levels.length; lv++) {
      for (let c = 0; c < 8; c++) {
        const z = -4.5 + c * 0.27;
        const id = ids[(c + lv) % ids.length];
        addPlacement(id, -5.225, levels[lv], z, Math.PI / 2 + jitter(n++), { layout: 'orchard' });
      }
    }
  }

  // Veg — central gondola, both sides. 8 columns × 3 levels × 2 = 48.
  {
    const ids = ['tomato', 'lettuce', 'cucumber', 'carrot', 'onion', 'corn'];
    const levels = [1.023, 1.372, 1.714];
    let n = 0;
    for (let side = 0; side < 2; side++) {
      const z = side === 0 ? -2.51 : -3.03;
      const baseRot = side === 0 ? 0 : Math.PI;
      for (let lv = 0; lv < levels.length; lv++) {
        for (let c = 0; c < 8; c++) {
          const x = -4.12 + c * 0.7;
          const id = ids[(c + lv * 2 + side) % ids.length];
          addPlacement(id, x, levels[lv], z, baseRot + jitter(n++), { layout: 'garden' });
        }
      }
    }
  }

  // Sweets — freezer island. 7 columns × 2 rows = 14.
  {
    const ids = ['creamcup', 'pudding', 'sandwich', 'donut', 'eggtart', 'daifuku'];
    const xs = [-1.85, -1.59, -1.33, -1.07, -0.81, -0.55, -0.29];
    const zs = [-1.39, -0.97];
    let n = 0;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 7; c++) {
        const id = ids[(c + r * 3) % ids.length];
        addPlacement(id, xs[c], 1.2, zs[r], jitter(n++), { layout: 'dessert' });
      }
    }
  }

  // Chilled — one bay of the glass fridge. 7 columns × 4 levels = 28.
  {
    const ids = ['peachsoda', 'seasalt', 'matchamilk', 'icedcoffee', 'berrysoda', 'lacto'];
    const xs = [-2.94, -2.79, -2.64, -2.49, -2.34, -2.19, -2.04];
    const levels = [1.16, 1.58, 2.0, 2.42];
    let n = 0;
    for (let lv = 0; lv < levels.length; lv++) {
      for (let c = 0; c < 7; c++) {
        const id = ids[(c + lv * 2) % ids.length];
        addPlacement(id, xs[c], levels[lv], -5.9, jitter(n++), { layout: 'chill' });
      }
    }
  }

  scene.updateMatrixWorld(true);

  /* ---------- Crumb particles ---------- */
  const crumbMats = {
    fruit: flatMat('#ffd2bb', { rough: 0.8 }),
    veg: flatMat('#d8e7b3', { rough: 0.8 }),
    sweet: flatMat('#f6e2c4', { rough: 0.8 }),
    chill: flatMat('#e6f3ef', { rough: 0.6 }),
  };
  const crumbGeo = new THREE.TetrahedronGeometry(1, 0);
  const crumbPool = [];
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(crumbGeo, crumbMats.fruit);
    m.visible = false;
    m.castShadow = false;
    m.receiveShadow = false;
    scene.add(m);
    crumbPool.push({
      mesh: m, vel: new THREE.Vector3(), life: 0, age: 0, size: 0.01, spin: 0,
      aspect: new THREE.Vector3(1, 1, 1),
    });
  }
  let crumbNext = 0;

  function spawnCrumbs(point, count, category = 'fruit', palette = null) {
    for (let i = 0; i < count; i++) {
      const c = crumbPool[crumbNext++ % crumbPool.length];
      c.mesh.material = palette
        ? flatMat(palette[i % palette.length], { rough: 0.62 })
        : crumbMats[category] || crumbMats.fruit;
      c.mesh.position.copy(point);
      c.mesh.position.x += (Math.random() - 0.5) * 0.06;
      c.mesh.position.y += (Math.random() - 0.5) * 0.04;
      c.mesh.position.z += (Math.random() - 0.5) * 0.06;
      const a = Math.random() * Math.PI * 2;
      const speed = 0.25 + Math.random() * 0.85;
      c.vel.set(Math.cos(a) * speed, 0.45 + Math.random() * 0.9, Math.sin(a) * speed);
      c.life = 0.48 + Math.random() * 0.38;
      c.age = 0;
      c.size = 0.006 + Math.random() * 0.009;
      c.spin = Math.random() * 4;
      c.aspect.set(0.65 + Math.random() * 0.8, 0.55 + Math.random() * 0.65, 0.65 + Math.random() * 0.8);
      c.mesh.visible = true;
      c.mesh.scale.copy(c.aspect).multiplyScalar(c.size);
      c.mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    }
  }

  /* ---------- Juice / filling splashes ---------- */
  const liquidMats = new Map();
  function liquidMat(hex, bubble) {
    const key = `${hex}|${bubble ? 'b' : 'd'}`;
    let mat = liquidMats.get(key);
    if (!mat) {
      mat = bubble
        ? new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.42, depthWrite: false })
        : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.16, metalness: 0.02 });
      liquidMats.set(key, mat);
    }
    return mat;
  }

  const liquidGeo = new THREE.SphereGeometry(1, 7, 5);
  const liquidPool = [];
  for (let i = 0; i < 84; i++) {
    const mesh = new THREE.Mesh(liquidGeo, liquidMat('#ffd2bb', false));
    mesh.visible = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    liquidPool.push({
      mesh, vel: new THREE.Vector3(), gravity: -3.1, life: 0, age: 0,
      size: 0.01, stretch: 1.3, bubble: false,
    });
  }
  let liquidNext = 0;
  let liquidTotal = 0;

  const LIQUID_PHYSICS = {
    juice: { gravity: -3.1, speed: [0.14, 0.52], up: [0.28, 0.9], size: [0.008, 0.016], life: [0.45, 0.8], stretch: [1.2, 1.65] },
    jam: { gravity: -2.2, speed: [0.08, 0.34], up: [0.2, 0.62], size: [0.008, 0.017], life: [0.5, 0.86], stretch: [1.2, 1.55] },
    cream: { gravity: -1.0, speed: [0.04, 0.22], up: [0.04, 0.3], size: [0.009, 0.019], life: [0.48, 0.88], stretch: [1.5, 2.2] },
    custard: { gravity: -1.7, speed: [0.05, 0.26], up: [0.12, 0.42], size: [0.008, 0.017], life: [0.48, 0.84], stretch: [1.4, 2.0] },
    milk: { gravity: -2.5, speed: [0.08, 0.32], up: [0.2, 0.6], size: [0.007, 0.015], life: [0.4, 0.78], stretch: [1.2, 1.7] },
    fizz: { gravity: -2.8, speed: [0.1, 0.45], up: [0.25, 0.82], size: [0.006, 0.014], life: [0.42, 0.82], stretch: [1.05, 1.45] },
  };
  const FALLBACK_FX = { kind: 'juice', color: '#ffd2bb', light: '#fff0e6', label: '汁水' };

  function spawnLiquidDrop(origin, hex, bubble, cfg, mode) {
    const c = liquidPool[liquidNext++ % liquidPool.length];
    c.mesh.material = liquidMat(hex, bubble);
    c.mesh.visible = true;
    c.bubble = bubble;
    const a = Math.random() * TAU;
    let speed = cfg.speed[0] + Math.random() * (cfg.speed[1] - cfg.speed[0]);
    let up = cfg.up[0] + Math.random() * (cfg.up[1] - cfg.up[0]);
    if (mode === 'hit') { speed *= 0.72; up *= 0.8; }
    else if (mode === 'knead') { speed *= 0.7; up *= 0.65; }
    else if (mode === 'leak') { speed *= 0.18; up = -0.03 - Math.random() * 0.12; }
    if (bubble) { speed *= 0.6; up = 0.16 + Math.random() * 0.5; }
    c.vel.set(Math.cos(a) * speed, up, Math.sin(a) * speed);
    c.mesh.position.copy(origin);
    c.mesh.position.x += (Math.random() - 0.5) * 0.07;
    c.mesh.position.y += (Math.random() - 0.6) * 0.05;
    c.mesh.position.z += (Math.random() - 0.5) * 0.07;
    c.gravity = bubble ? 0.42 : cfg.gravity;
    c.life = cfg.life[0] + Math.random() * (cfg.life[1] - cfg.life[0]);
    c.age = 0;
    c.size = (cfg.size[0] + Math.random() * (cfg.size[1] - cfg.size[0])) * (bubble ? 0.85 : 1);
    c.stretch = bubble ? 1 : cfg.stretch[0] + Math.random() * (cfg.stretch[1] - cfg.stretch[0]);
    c.mesh.scale.set(c.size, c.size * c.stretch, c.size);
    c.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    liquidTotal += 1;
    return c;
  }

  function spawnLiquid(p, origin, count = 10, mode = 'hit') {
    const fx = SQUISH_FX[p.def.id] || FALLBACK_FX;
    const cfg = LIQUID_PHYSICS[fx.kind] || LIQUID_PHYSICS.juice;
    for (let i = 0; i < count; i++) {
      const bubble = !!fx.bubble && Math.random() < 0.6;
      spawnLiquidDrop(origin, Math.random() < 0.34 ? fx.light : fx.color, bubble, cfg, mode);
    }
    if (fx.seed && mode !== 'leak') {
      const seeds = Math.max(2, Math.round(count * 0.28));
      for (let i = 0; i < seeds; i++) {
        const c = spawnLiquidDrop(origin, fx.seed, false, cfg, mode);
        c.size *= 0.46;
        c.stretch = 1.05;
        c.mesh.scale.set(c.size, c.size * c.stretch, c.size);
      }
    }
    return fx;
  }

  function updateLiquids(dt) {
    for (const c of liquidPool) {
      if (!c.mesh.visible) continue;
      c.age += dt;
      if (c.age >= c.life) {
        c.mesh.visible = false;
        continue;
      }
      c.vel.y += c.gravity * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      if (!c.bubble && c.mesh.position.y < 0.44) {
        c.mesh.position.y = 0.44;
        c.vel.y *= -0.18;
        c.vel.x *= 0.5;
        c.vel.z *= 0.5;
      }
      const k = Math.max(0, 1 - c.age / c.life);
      const s = c.size * (0.3 + k * 0.7);
      c.mesh.scale.set(s, s * c.stretch, s);
    }
  }

  function updateLeaks(now) {
    for (const p of placements) {
      if (p.mode !== 'held' || p.state !== 'broken' || !p.leakUntil) continue;
      if (now >= p.leakUntil) {
        p.leakUntil = 0;
        continue;
      }
      if (now < p.leakNext) continue;
      p.leakNext = now + 90 + Math.random() * 60;
      const m = measurements.get(p.id);
      const local = m.center.clone();
      local.y -= m.size.y * 0.3;
      local.x += (Math.random() - 0.5) * m.size.x * 0.38;
      local.z += (Math.random() - 0.5) * m.size.z * 0.38;
      p.root.updateWorldMatrix(true, false);
      spawnLiquid(p, p.root.localToWorld(local), 1, 'leak');
    }
  }

  /* ---------- Crack decals ---------- */
  const crackMat = new THREE.MeshBasicMaterial({
    color: 0x26140d,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const crackEdgeMat = new THREE.MeshBasicMaterial({
    color: 0xfff3d6,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  function addCracks(p, local) {
    const m = measurements.get(p.id);
    if (!p.cracks) {
      p.cracks = new THREE.Group();
      p.cracks.name = 'crisp_cracks';
      p.root.add(p.cracks);
    }
    while (p.cracks.children.length) {
      const old = p.cracks.children.pop();
      if (old.geometry) old.geometry.dispose();
    }
    const centre = local || m.center;
    const count = Math.min(3 + p.hits * 2, 11);
    const minSide = Math.min(m.size.x, m.size.y, m.size.z);
    const baseZ = centre.z + 0.004;
    // deterministic-ish scatter from the hit position (fingerprint of the fall)
    let seed = p.index * 97 + p.hits * 13 + 7;
    const rnd = () => {
      seed = (seed * 16807 + 11) % 2147483647;
      return (seed % 10000) / 10000;
    };
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (rnd() - 0.5) * 0.7;
      const len = minSide * (0.24 + rnd() * 0.5);
      let x = centre.x;
      let y = centre.y;
      let ang = a;
      const segs = 3;
      for (let s = 0; s < segs; s++) {
        ang += (rnd() - 0.5) * 0.8;
        const step = len / segs;
        const nx = x + Math.cos(ang) * step;
        const ny = y + Math.sin(ang) * step;
        const mx = (x + nx) / 2;
        const my = (y + ny) / 2;
        const quad = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.hypot(nx - x, ny - y), s === 0 ? 0.0035 : 0.0026),
          crackMat,
        );
        quad.position.set(mx, my, baseZ + s * 0.0003);
        quad.rotation.z = Math.atan2(ny - y, nx - x);
        p.cracks.add(quad);
        // A hair-thin bright edge makes the dark fissure read as a split
        // through a crisp skin instead of a drawn-on black line.
        const edge = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.hypot(nx - x, ny - y), 0.0009),
          crackEdgeMat,
        );
        edge.position.set(mx, my - 0.0008, baseZ + s * 0.0003 + 0.0005);
        edge.rotation.z = quad.rotation.z;
        p.cracks.add(edge);
        x = nx;
        y = ny;
      }
    }
    p.cracks.visible = true;
  }

  /* ---------- State ---------- */
  const state = {
    held: null,
    hovered: null,
    charging: null,
    chargingStart: 0,
    combo: 0,
    comboAt: -Infinity,
    lastHitAt: -Infinity,
    aimBin: false,
    toastUntil: 0,
    lastHoverAt: 0,
    pointerDrag: null,
  };
  let toastTimer = 0;
  let uiTimer = 0;

  const raycaster = new THREE.Raycaster();
  const centreNdc = new THREE.Vector2(0, 0);
  const tmpV = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();

  function toast(text, ms = 1800) {
    if (!el.toast) return;
    el.toast.textContent = text;
    el.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-show'), ms);
  }

  function currentSupport() {
    return body.classList.contains('has-touch');
  }

  function updateCounters() {
    if (el.found) el.found.textContent = pad2(seen.size);
    if (el.broken) el.broken.textContent = String(crushes);
  }

  function applyCard(p) {
    if (!el.card) return;
    if (!p) {
      el.cat.textContent = 'CRISP LAB · 脆皮小铺';
      el.code.textContent = '24 FLAVOURS';
      el.name.textContent = '货架上的小东西';
      el.en.textContent = 'PICK · HOLD · RELEASE';
      el.spec.textContent = '24 款脆皮捏捏 · 全部可以捏';
      el.note.textContent = '走近货架，对准一样东西，按左键把它拿起来。捏碎以后可以丢进门口的脆屑回收桶。';
      el.score.textContent = '—';
      el.cracks.textContent = '—';
      el.combo.textContent = '×0';
      if (el.meter) el.meter.style.width = '0%';
      el.card.dataset.state = 'idle';
      return;
    }
    const d = p.def;
    el.cat.textContent = `CRISP LAB · ${CATEGORY_INFO[d.cat].en}`;
    el.code.textContent = `NO. ${pad2(PRODUCTS.indexOf(d) + 1)} / 24`;
    el.name.textContent = d.name;
    el.en.textContent = d.en;
    el.spec.textContent = `薄衣 ${d.thin.toFixed(1)} mm · 硬度 ${d.hard} / 5`;
    const noteFx = SQUISH_FX[d.id];
    el.note.textContent = noteFx ? `${d.note} 内里：${noteFx.label}。` : d.note;
    el.score.textContent = String(Math.ceil(p.crisp));
    el.cracks.textContent = String(p.hits);
    el.combo.textContent = `×${p.mode === 'held' && nowMs() < state.comboAt + COMBO_WINDOW ? state.combo : 0}`;
    if (el.meter) el.meter.style.width = `${Math.ceil(p.crisp)}%`;
    el.card.dataset.state = p.state;
  }

  function nowMs() {
    return performance.now();
  }

  function updateHint() {
    if (!el.hint) return;
    const touch = currentSupport();
    const prefix = touch ? '' : '';
    if (state.charging) {
      const t = clamp((nowMs() - state.chargingStart) / CHARGE_MS, 0, 1);
      if (state.charging.kind === 'knead') {
        el.hint.textContent = touch ? '松手 · 再揉一会儿' : '松手 · 揉一揉';
      } else if (t >= CRIT_FROM && t <= CRIT_TO) {
        el.hint.textContent = '就是现在 · 松手会脆响！';
      } else if (t < CRIT_FROM) {
        el.hint.textContent = touch ? '继续按住…' : '按住蓄力…';
      } else {
        el.hint.textContent = touch ? '松手 · 啪！' : '松手 · 啪！';
      }
      return;
    }
    const held = state.held;
    if (held) {
      if (state.aimBin) {
        el.hint.textContent = touch ? '按「丢掉」 · 投进脆屑回收桶' : '左键 · 丢进脆屑回收桶';
      } else if (held.state === 'broken') {
        el.hint.textContent = touch ? '按住「揉一揉」 · 软乎乎' : '按住左键 · 揉一揉软心 · E 丢进回收桶';
      } else {
        el.hint.textContent = touch
          ? '按住「捏」蓄力 · 松手开脆'
          : '按住左键蓄力 · 松手捏碎 · E 放回';
      }
      return;
    }
    if (state.hovered) {
      el.hint.textContent = touch
        ? `已对准 ${state.hovered.def.name} · 按「拿起」`
        : `左键拿起 · ${state.hovered.def.name}${state.hovered.crisp < 100 ? ` · 脆度 ${Math.ceil(state.hovered.crisp)}%` : ''}`;
      return;
    }
    if (state.aimBin) {
      el.hint.textContent = touch ? '脆屑回收桶 · 捏碎的商品丢这里' : '脆屑回收桶 · 捏碎的商品丢这里';
      return;
    }
    el.hint.textContent = touch
      ? '走近货架 · 对准脆皮捏捏 · 点「拿起」'
      : prefix + '走近货架，对准脆皮捏捏 · 左键拿起';
  }

  function updateActionButtons() {
    const held = state.held;
    if (el.primary) {
      if (held) {
        el.primary.disabled = false;
        const label = state.aimBin ? '丢掉' : held.state === 'broken' ? '按住揉' : '按住捏';
        if (el.primaryLabel) el.primaryLabel.textContent = label;
      } else {
        el.primary.disabled = !state.hovered;
        if (el.primaryLabel) el.primaryLabel.textContent = state.hovered ? '拿起' : '找一找';
      }
    }
    if (el.sendBack) {
      el.sendBack.disabled = !held || state.aimBin;
    }
  }

  function refreshUI() {
    const p = state.held || state.hovered;
    applyCard(p);
    updateHint();
    updateActionButtons();
    updateCounters();
  }

  function setChargeVisible(on) {
    if (!el.charge) return;
    el.charge.classList.toggle('is-visible', !!on);
    if (!on) {
      el.charge.classList.remove('is-critical', 'is-knead');
      if (el.chargeFill) el.chargeFill.style.width = '0%';
    }
  }

  /* ---------- Hover / aim ---------- */
  function castAim() {
    raycaster.setFromCamera(centreNdc, camera);
    raycaster.far = REACH;

    const toBin = tmpV.copy(binCenter).sub(camera.position);
    const binDist = toBin.length();
    let aimBin = false;
    if (binDist < 2.6 && toBin.dot(raycaster.ray.direction) > 0) {
      aimBin = raycaster.ray.distanceToPoint(binCenter) < 0.23;
    } else if (state.held) {
      // When holding something, a generous angular aim at the bin reads better
      // than the hard 0.2 m radius, since the held item fills the view center.
      const d = raycaster.ray.direction;
      const dot = d.dot(toBin.clone().normalize());
      if (dot > 0.965 && binDist < 2.6) aimBin = true;
    }
    state.aimBin = aimBin;

    if (state.held) {
      // Only an already-broken core may be thrown away. While the crisp shell
      // is still intact, looking at the bin must not offer the "throw" action.
      if (state.held.state !== 'broken') state.aimBin = false;
      state.hovered = null;
      return;
    }
    const hits = raycaster.intersectObjects(pickRoots, true);
    let found = null;
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.crispPlacement) o = o.parent;
      if (!o) continue;
      const p = o.userData.crispPlacement;
      if (p.mode !== 'shelf') continue;
      found = { p, point: h.point.clone(), local: o.worldToLocal(h.point.clone()) };
      break;
    }
    state.hovered = found ? found.p : null;
    state.hoverLocal = found ? found.local : null;
  }

  /* ---------- Pick up / put back / discard ---------- */
  const HELD_POS = new THREE.Vector3(0.27, -0.255, -0.63);
  const HELD_EULER = new THREE.Euler(-0.09, -0.35, 0.11, 'YXZ');
  const HELD_QUAT = new THREE.Quaternion().setFromEuler(HELD_EULER);

  function heldScaleFor(p) {
    const m = measurements.get(p.id);
    const longest = Math.max(m.size.x, m.size.y, m.size.z);
    return clamp(0.18 / longest, 0.95, 1.35);
  }

  function resetHeldTransform(p) {
    const s = heldScaleFor(p);
    p.root.position.copy(HELD_POS);
    p.root.quaternion.copy(HELD_QUAT);
    p.root.scale.setScalar(s);
  }

  function pickUp() {
    const p = state.hovered;
    if (!p || state.held || !isWalking()) return false;
    state.held = p;
    p.mode = 'held';
    p.crackLocal = state.hoverLocal ? state.hoverLocal.clone() : null;
    p.heldScale = heldScaleFor(p);
    p.rebound = null;
    p.breakAnim = null;
    // a small new discovery moment
    const isNew = !seen.has(p.id);
    if (isNew) {
      seen.add(p.id);
      saveMemory();
    }
    camera.add(p.root);
    resetHeldTransform(p);
    p.root.updateWorldMatrix(true, false);
    state.hovered = null;
    state.charging = null;
    unlockAudio();
    playUi();
    updateCounters();
    refreshUI();
    toast(
      isNew
        ? `新发现 ${pad2(seen.size)} / 24 · ${p.def.name} · 薄衣 ${p.def.thin.toFixed(1)} mm`
        : `${p.def.name} · 薄衣 ${p.def.thin.toFixed(1)} mm · 硬度 ${p.def.hard}/5`,
      1600,
    );
    return true;
  }

  function putBack() {
    const p = state.held;
    if (!p) return false;
    if (p.state === 'broken') {
      toast('已经碎开了，丢进门口的脆屑回收桶吧');
      return false;
    }
    state.charging = null;
    setChargeVisible(false);
    p.rebound = null;
    p.breakAnim = null;
    shelfGroup.add(p.root);
    p.root.position.copy(p.homePos);
    p.root.quaternion.copy(p.homeQuat);
    p.root.scale.setScalar(1);
    p.root.updateWorldMatrix(true, false);
    p.mode = 'shelf';
    state.held = null;
    state.hovered = null;
    state.aimBin = false;
    playUi();
    refreshUI();
    return true;
  }

  function detachToWorld(p) {
    const wp = p.root.getWorldPosition(new THREE.Vector3());
    const wq = p.root.getWorldQuaternion(new THREE.Quaternion());
    scene.add(p.root);
    p.root.position.copy(wp);
    p.root.quaternion.copy(wq);
    p.root.updateWorldMatrix(true, false);
    return { wp, wq };
  }

  function toss() {
    const p = state.held;
    if (!p) return false;
    if (p.state !== 'broken') {
      toast('还没捏碎呢，不能丢 · 先捏一捏');
      return false;
    }
    state.charging = null;
    setChargeVisible(false);
    const { wp, wq } = detachToWorld(p);
    p.rebound = null;
    p.breakAnim = null;
    p.mode = 'toss';
    p.toss = {
      from: wp.clone(),
      fromQ: wq.clone(),
      fromScale: p.root.scale.clone(),
      start: nowMs(),
      dur: 460,
      hit: false,
    };
    state.held = null;
    state.hovered = null;
    state.aimBin = false;
    unlockAudio();
    playUi();
    refreshUI();
    return true;
  }

  function resetPlacement(p) {
    if (p.cracks) {
      while (p.cracks.children.length) {
        const c = p.cracks.children.pop();
        if (c.geometry) c.geometry.dispose();
      }
      p.root.remove(p.cracks);
      p.cracks = null;
    }
    p.crisp = 100;
    p.hits = 0;
    p.state = 'intact';
    p.shell.visible = true;
    p.core.visible = false;
    p.core.scale.setScalar(1);
    if (p.rupture) {
      p.rupture.visible = false;
      p.rupture.scale.setScalar(1);
    }
    p.rebound = null;
    p.breakAnim = null;
    p.crackLocal = null;
    p.root.scale.setScalar(1);
    p.root.position.copy(p.homePos);
    p.root.quaternion.copy(p.homeQuat);
    p.root.visible = true;
    p.mode = 'shelf';
    p.root.updateWorldMatrix(true, true);
    p.leakUntil = 0;
    p.leakNext = 0;
  }

  function finishToss(p, now) {
    p.root.visible = false;
    p.mode = 'respawn';
    p.respawnAt = now + 1500;
    spawnCrumbs(binCenter, 9, p.def.cat);
    spawnLiquid(p, binCenter, 10, 'hit');
  }

  /* ---------- Squish & fracture feel ---------- */
  // The charge deforms the whole original model (still its own meshes). On
  // release the squash is handed to a damped spring, so even after the shell
  // opens the filling and remaining skin settle back with a wobbly overshoot.
  function squeezeFor(p, t, kind, now) {
    const ramp = t * (2 - t);
    if (kind === 'knead') {
      const wob = Math.sin(now * 0.032) * t * 0.022;
      return { xz: ramp * 0.155 + Math.abs(wob), y: ramp * 0.29 + wob };
    }
    const soft = 1 - clamp((p.def.hard - 1) / 4, 0, 1); // hard 1: softer shell
    const wob = Math.sin(now * 0.033) * t * 0.021;
    const y = ramp * (0.255 + soft * 0.045) + wob;
    return { xz: y * 0.52 + Math.abs(wob) * 0.55, y };
  }

  function applySpring(p, now) {
    const r = p.rebound;
    const age = Math.max(0, (now - r.start) / 1000);
    const freq = r.kind === 'knead' ? 17.2 : 15.4;
    const damp = r.kind === 'knead' ? 5.1 : 5.7;
    // Starts at 1 with zero velocity, then swings below zero (the overshoot)
    // and dies away: a small underdamped jelly response.
    const response = Math.exp(-damp * age) * (Math.cos(freq * age) + (damp / freq) * Math.sin(freq * age));
    const s = p.heldScale;
    p.root.scale.set(
      s * (1 + r.xz * response),
      s * (1 - r.y * response),
      s * (1 + r.xz * response),
    );
    p.root.position.copy(HELD_POS);
    p.root.position.y -= r.y * 0.036 * response;
    p.root.position.x += Math.sin(age * freq * 0.72 + (p.index % 7)) * 0.008 * response;
    tmpE.set(
      HELD_EULER.x + Math.sin(age * freq) * 0.025 * response,
      HELD_EULER.y + Math.sin(age * freq * 0.5) * 0.03 * response,
      HELD_EULER.z + Math.sin(age * freq * 0.85) * 0.045 * response,
    );
    tmpQ.setFromEuler(tmpE);
    p.root.quaternion.copy(HELD_QUAT).multiply(tmpQ);
    if (age > 1.25) {
      p.rebound = null;
      resetHeldTransform(p);
    }
  }

  function startRebound(p, now, xz, y, kind = 'crack') {
    if (!p || p.mode !== 'held') return;
    p.rebound = { start: now, xz: Math.max(0, xz), y: Math.max(0, y), kind };
    // Start the spring from the exact compressed pose at release (no pop).
    applySpring(p, now);
  }

  function updateRebound(now) {
    for (const p of placements) {
      if (!p.rebound || p.mode !== 'held') continue;
      if (state.charging && state.charging.p === p) continue;
      applySpring(p, now);
    }
  }

  function openShell(p, now) {
    p.shell.visible = false;
    if (p.cracks) p.cracks.visible = false;
    p.core.visible = true;
    p.core.scale.setScalar(1);
    if (p.rupture) {
      p.rupture.visible = true;
      p.rupture.scale.setScalar(1);
    }
    p.breakAnim = { start: now };
  }

  /* ---------- Charge / release ---------- */
  function beginCharge(p, kind = 'crack') {
    if (!p || p.mode !== 'held' || state.charging) return;
    p.rebound = null;
    state.charging = { kind, start: nowMs(), p };
    state.chargingStart = nowMs();
    unlockAudio();
    setChargeVisible(true);
    if (el.charge) {
      el.charge.classList.toggle('is-knead', kind === 'knead');
    }
    updateHint();
  }

  function cancelCharge() {
    if (!state.charging) return;
    const ch = state.charging;
    const now = nowMs();
    const t = clamp((now - ch.start) / CHARGE_MS, 0, 1);
    state.charging = null;
    setChargeVisible(false);
    if (state.held === ch.p && ch.p.mode === 'held') {
      const sq = squeezeFor(ch.p, t, ch.kind, now);
      startRebound(ch.p, now, sq.xz, sq.y, ch.kind);
    } else if (state.held) resetHeldTransform(state.held);
    updateHint();
  }

  function finishCharge(cancelled = false) {
    const ch = state.charging;
    if (!ch) return;
    const p = ch.p;
    const now = nowMs();
    state.charging = null;
    setChargeVisible(false);
    const t = clamp((now - ch.start) / CHARGE_MS, 0, 1);
    const sq = squeezeFor(p, t, ch.kind, now);
    if (state.held === p && p.mode === 'held') {
      startRebound(p, now, sq.xz, sq.y, ch.kind);
    }
    if (cancelled || p !== state.held) { updateHint(); return; }

    if (ch.kind === 'knead' || p.state === 'broken') {
      if (t > MIN_HOLD) {
        playSquish();
        vibrate(18);
        state.brokenSquish = (state.brokenSquish || 0) + 1;
        const m = measurements.get(p.id);
        const local = m.center.clone();
        local.y -= m.size.y * 0.26;
        p.root.updateWorldMatrix(true, false);
        spawnLiquid(p, p.root.localToWorld(local), 10, 'knead');
        if (p.state === 'broken') {
          p.leakUntil = Math.max(p.leakUntil || 0, now + 700);
          p.leakNext = Math.min(p.leakNext || Infinity, now + 50);
        }
      }
      refreshUI();
      return;
    }
    if (t < MIN_HOLD) {
      updateHint();
      return;
    }

    const crit = t >= CRIT_FROM && t <= CRIT_TO;
    if (now - state.lastHitAt <= COMBO_WINDOW) state.combo += 1;
    else state.combo = 1;
    state.lastHitAt = now;
    state.comboAt = now;

    const comboBoost = 1 + Math.min(0.3, 0.05 * (state.combo - 1));
    const d = p.def;
    const fxDef = SQUISH_FX[d.id] || FALLBACK_FX;
    const damage = Math.round(
      (15 + 24 * Math.pow(t, 0.85)) * comboBoost * (crit ? 1.28 : 1) * (1 - (d.hard - 1) * 0.035),
    );
    p.crisp = Math.max(0, p.crisp - damage);
    p.hits += 1;

    const local = p.crackLocal || measurements.get(p.id).center.clone();
    // localToWorld needs the freshly reset scale/matrix of the held object
    p.root.updateWorldMatrix(true, false);
    const worldPoint = p.root.localToWorld(local.clone());

    if (p.crisp <= 0) {
      p.state = 'broken';
      openShell(p, now);
      spawnCrumbs(worldPoint, 28, d.cat, [fxDef.color, fxDef.light, fxDef.color]);
      const fx = spawnLiquid(p, worldPoint, 24, 'burst');
      p.leakUntil = now + 1500;
      p.leakNext = now + 70;
      playBreak();
      vibrate([35, 30, 70]);
      crushes += 1;
      brokenIds.add(p.id);
      saveMemory();
      updateCounters();
      toast(
        `${crit ? '咔——！' : '啪！'} ${d.name}碎开了 · ${d.verdict} · ${fx.label}${fx.kind === 'fizz' ? '冒出来了' : '流出来了'}`,
        2500,
      );
    } else {
      p.state = p.crisp > 74 ? 'intact' : p.crisp > 42 ? 'cracked' : 'critical';
      addCracks(p, local);
      spawnCrumbs(worldPoint, crit ? 15 : 9, d.cat, [fxDef.light, fxDef.color]);
      spawnLiquid(p, worldPoint, crit ? 10 : 6, 'hit');
      playCrunch(crit ? 1.15 : 0.85 + t * 0.2, crit);
      vibrate(crit ? [35, 25, 55] : 26);
      toast(
        `${crit ? '咔——！黄金脆响' : '咔嚓！'} 脆度 ${Math.ceil(p.crisp)}%${state.combo > 1 ? ` · ×${state.combo} 连击` : ''}`,
        1500,
      );
    }
    refreshUI();
    return;
  }

  /* ---------- Pointer & touch input ---------- */
  function isCanvasEvent(event) {
    return event.target === canvas;
  }

  function onCanvasPointerDown(event) {
    if (!isWalking()) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (!isCanvasEvent(event)) return;
    if (state.pointerDrag) return;
    if (state.charging) return;
    if (state.held) {
      if (state.aimBin) {
        toss();
        return;
      }
      // Pointer lock / mouse presses: hold-to-charge. Touch presses on the
      // canvas are reserved for drag-looking (viewer handles those).
      if (event.pointerType !== 'touch') {
        state.pointerDrag = event.pointerId;
        beginCharge(state.held, state.held.state === 'broken' ? 'knead' : 'crack');
      }
      return;
    }
    if (state.hovered) {
      state.pointerDrag = event.pointerId;
      pickUp();
    }
  }

  function onPointerUp(event) {
    if (state.charging && state.pointerDrag === event.pointerId) {
      state.pointerDrag = null;
      finishCharge(false);
      return;
    }
    if (state.pointerDrag === event.pointerId) state.pointerDrag = null;
  }

  function onPointerCancel(event) {
    if (state.charging && state.pointerDrag === event.pointerId) {
      state.pointerDrag = null;
      cancelCharge();
    }
    if (state.pointerDrag === event.pointerId) state.pointerDrag = null;
  }

  canvas.addEventListener('pointerdown', onCanvasPointerDown, { capture: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('contextmenu', (event) => {
    if (!isWalking() || !state.held) return;
    event.preventDefault();
    putBack();
  });

  window.addEventListener('keydown', (event) => {
    if (!isWalking()) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (event.target && event.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (event.code === 'KeyE') {
      if (state.held) {
        if (state.aimBin) toss();
        else putBack();
      }
      event.preventDefault();
    } else if (event.code === 'KeyG') {
      if (state.held) toss();
    }
  });

  // Touch buttons. Pointer-down starts the hold; pointer-up releases it.
  if (el.primary) {
    el.primary.addEventListener('pointerdown', (event) => {
      if (!isWalking()) return;
      event.preventDefault();
      event.stopPropagation();
      if (state.charging) return;
      if (!state.held) {
        pickUp();
        return;
      }
      if (state.aimBin) {
        toss();
        return;
      }
      state.pointerDrag = event.pointerId;
      beginCharge(state.held, state.held.state === 'broken' ? 'knead' : 'crack');
    });
    el.primary.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  if (el.sendBack) {
    el.sendBack.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    el.sendBack.addEventListener('click', (event) => {
      event.preventDefault();
      if (state.held) {
        if (state.aimBin) toss();
        else putBack();
      }
    });
  }

  /* ---------- Per-frame ---------- */
  function updateCharging(now) {
    if (!state.charging) {
      setChargeVisible(false);
      return;
    }
    const p = state.charging.p;
    const t = clamp((now - state.charging.start) / CHARGE_MS, 0, 1);
    if (el.chargeFill) el.chargeFill.style.width = `${Math.round(t * 100)}%`;
    if (el.chargeLabel) {
      if (state.charging.kind === 'knead') {
        el.chargeLabel.textContent = t > 0.3 ? '软乎乎…' : '揉一揉';
      } else if (t >= CRIT_FROM && t <= CRIT_TO) {
        el.chargeLabel.textContent = '就是现在 · 松手！';
      } else if (t < CRIT_FROM) {
        el.chargeLabel.textContent = '蓄力中…';
      } else {
        el.chargeLabel.textContent = '松手 · 啪！';
      }
    }
    if (el.charge) {
      el.charge.classList.toggle('is-critical', t >= CRIT_FROM && t <= CRIT_TO);
      el.charge.classList.toggle('is-over', t > CRIT_TO && state.charging.kind === 'crack');
    }
    if (state.held === p) {
      const s = p.heldScale;
      const sq = squeezeFor(p, t, state.charging.kind, now);
      p.root.scale.set(s * (1 + sq.xz), s * (1 - sq.y), s * (1 + sq.xz));
      p.root.position.set(
        HELD_POS.x + Math.sin(now * 0.06) * 0.005 * t,
        HELD_POS.y - t * 0.022,
        HELD_POS.z + t * 0.012,
      );
      tmpE.set(
        HELD_EULER.x + Math.sin(now * 0.045) * 0.03 * t,
        HELD_EULER.y - t * 0.12,
        HELD_EULER.z + Math.sin(now * 0.052) * 0.04 * t,
      );
      p.root.quaternion.copy(HELD_QUAT).multiply(tmpQ.setFromEuler(tmpE));
    }
    // live hint text while charging (tick from normal→golden→late)
    if (++uiTimer % 6 === 0) updateHint();
  }

  function updateCrumbs(dt) {
    for (const c of crumbPool) {
      if (!c.mesh.visible) continue;
      c.age += dt;
      if (c.age >= c.life) {
        c.mesh.visible = false;
        continue;
      }
      c.vel.y -= 2.6 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.spin * dt;
      c.mesh.rotation.z += c.spin * 0.7 * dt;
      const k = Math.max(0, 1 - c.age / c.life);
      c.mesh.scale.copy(c.aspect).multiplyScalar(c.size * (0.35 + k * 0.65));
    }
  }

  function updateTosses(now) {
    for (const p of placements) {
      if (p.mode === 'toss') {
        const ts = p.toss;
        const k = clamp((now - ts.start) / ts.dur, 0, 1);
        const e = k * k * (3 - 2 * k);
        p.root.position.lerpVectors(ts.from, binCenter, e);
        p.root.position.y += Math.sin(Math.PI * e) * 0.38;
        p.root.quaternion.slerpQuaternions(ts.fromQ, tmpQ.setFromEuler(tmpE.set(0.7, 1.4, 0.6)), e);
        p.root.scale.copy(ts.fromScale || tmpV.set(1, 1, 1)).multiplyScalar(1 - e * 0.25);
        if (k >= 1) {
          if (!ts.hit) {
            ts.hit = true;
            playUi();
          }
          finishToss(p, now);
        }
      } else if (p.mode === 'respawn' && now >= p.respawnAt) {
        resetPlacement(p);
        p.mode = 'shelf';
        p.popAt = now;
      } else if (p.mode === 'shelf' && p.popAt) {
        const k = clamp((now - p.popAt) / 260, 0, 1);
        const s = 1 - Math.pow(1 - k, 3);
        p.root.scale.setScalar(0.05 + 0.95 * s);
        p.root.position.y = p.homePos.y + (1 - s) * 0.04;
        if (k >= 1) {
          p.root.scale.setScalar(1);
          p.root.position.copy(p.homePos);
          p.popAt = 0;
        }
      }
    }
  }

  function snapCombo(now) {
    if (state.combo > 0 && now > state.comboAt + COMBO_WINDOW) {
      state.combo = 0;
    }
  }

  let lastUiCardKey = '';

  function update(dt, now = performance.now()) {
    updateCrumbs(dt);
    updateLiquids(dt);
    updateLeaks(now);
    updateTosses(now);
    updateCharging(now);
    updateRebound(now);

    if (!isWalking()) {
      return;
    }
    snapCombo(now);

    // aim at most ~20Hz to keep the frame budget for the rainy street
    if (now - state.lastHoverAt > 45) {
      state.lastHoverAt = now;
      camera.updateMatrixWorld();
      castAim();
    }

    // Light card refresh if a value changed while holding (crisp/combo/time).
    const p = state.held || state.hovered;
    if (p) {
      const comboNow = state.held && now < state.comboAt + COMBO_WINDOW ? state.combo : 0;
      const key = `${p.index}|${p.crisp}|${p.hits}|${p.state}|${comboNow}|${state.hovered ? 'h' : 'x'}`;
      if (key !== lastUiCardKey) {
        lastUiCardKey = key;
        applyCard(p);
        updateHint();
        updateActionButtons();
      }
    } else if (lastUiCardKey !== 'none') {
      lastUiCardKey = 'none';
      applyCard(null);
      updateHint();
      updateActionButtons();
    }

    if (uiTimer++ % 20 === 0) updateHint();
    if (uiTimer % 24 === 0) updateActionButtons();
  }

  function onLeaveWalk() {
    state.charging = null;
    state.hovered = null;
    state.aimBin = false;
    setChargeVisible(false);
    if (state.held) {
      const p = state.held;
      state.held = null;
      p.rebound = null;
      p.breakAnim = null;
      if (p.state === 'broken') {
        // leave it in the bin
        const { wp } = detachToWorld(p);
        p.root.visible = false;
        p.mode = 'respawn';
        p.respawnAt = nowMs() + 1500;
      } else {
        shelfGroup.add(p.root);
        p.root.position.copy(p.homePos);
        p.root.quaternion.copy(p.homeQuat);
        p.root.scale.setScalar(1);
        p.root.updateWorldMatrix(true, false);
        p.mode = 'shelf';
      }
    }
    state.combo = 0;
    if (el.toast) el.toast.classList.remove('is-show');
    updateCharging(performance.now());
  }

  window.addEventListener('blur', () => {
    if (state.charging) cancelCharge();
  });

  updateCounters();
  applyCard(null);
  updateHint();

  /* ---------- Debug / test API ---------- */
  const api = {
    get state() {
      const p = state.held || state.hovered;
      return {
        count: placements.length,
        seen: seen.size,
        brokenKinds: brokenIds.size,
        crushes,
        held: state.held ? state.held.id : null,
        hovered: state.hovered ? state.hovered.id : null,
        hoveredIndex: state.hovered ? state.hovered.index : -1,
        aim: state.aimBin ? 'bin' : state.hovered ? 'item' : 'none',
        charging: state.charging ? state.charging.kind : null,
        charge: state.charging ? clamp((nowMs() - state.charging.start) / CHARGE_MS, 0, 1) : 0,
        crisp: p ? p.crisp : null,
        hits: p ? p.hits : 0,
        itemState: p ? p.state : null,
        combo: state.combo,
        counts: { shelf: placements.filter((p) => p.mode === 'shelf').length },
        liquidCount: liquidPool.filter((c) => c.mesh.visible).length,
        liquidTotal,
        win: window === window.top,
      };
    },
    get placements() {
      return placements.map((p) => ({
        index: p.index, id: p.id, layout: p.layout,
        x: +p.homePos.x.toFixed(3), y: +p.homePos.y.toFixed(3), z: +p.homePos.z.toFixed(3),
        state: p.mode, crisp: p.crisp, hits: p.hits, itemState: p.state,
      }));
    },
    pickUp,
    putBack,
    toss,
    place: (index) => {
      const p = placements[index];
      if (!p || p.mode !== 'shelf' || state.held) return false;
      state.hovered = p;
      return pickUp();
    },
    // directly set an item's crispness (for QA only)
    damage: (index, amount) => {
      const p = placements[index];
      if (!p) return false;
      p.crisp = clamp(p.crisp - amount, 0, 100);
      p.hits += 1;
      p.state = p.crisp > 74 ? 'intact' : p.crisp > 42 ? 'cracked' : p.crisp > 0 ? 'critical' : 'broken';
      if (p.state === 'broken' && p.shell.visible) openShell(p, nowMs());
      refreshUI();
      return true;
    },
    binCenter: binCenter.toArray(),
    colliders,
    resetMemory: () => {
      seen = new Set(); brokenIds = new Set(); crushes = 0; saveMemory(); updateCounters(); refreshUI();
    },
    setCharge: (t) => {
      if (!state.charging) return;
      state.charging.start = nowMs() - t * CHARGE_MS;
      state.chargingStart = state.charging.start;
    },
    releaseCharge: () => finishCharge(false),
    _state: state,
  };

  return { api, update, onLeaveWalk, colliders };
}
