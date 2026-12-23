/* ==========================================================================
   HOSHI MART · CRISP LAB — squishy-shop.js
   Turns the shop shelves into a walk-in "crispy squishy" counter:
   pick a little fruit / veggie / dessert / drink off the shelf, press the
   exact spot you want to crack, hold to charge and release; the crisp shell
   tears open locally, flakes peel off and the soft filling swells through
   the holes (and gives when kneaded), then put it back or drop the broken
   core into the recycling bin by the door.
   ========================================================================== */

import * as THREE from 'three';
import { PRODUCTS, CATEGORY_INFO, SQUISH_FX, buildSquishyTemplate } from './squishy-products.js';

const STORE_KEY = 'hoshi-crisp-lab-v2';
const REACH = 2.5;
const COMBO_WINDOW = 2600; // ms
const CHARGE_MS = 900;
const CRIT_FROM = 0.58; // 0.58–0.82 of the charge = crisp timing window
const CRIT_TO = 0.82;
const MIN_HOLD = 0.045; // a quick tap still chips the exact pressed spot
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

function playCrunch(strength = 1, crit = false, cat = 'fruit') {
  const a = unlockAudio();
  if (!a) return;
  const high = cat === 'chill' ? 1.22 : cat === 'sweet' ? 0.9 : 1;
  noiseBurst(a, {
    dur: 0.085 + Math.random() * 0.05,
    vol: 0.22 * strength,
    freq: (1250 + Math.random() * 800) * high,
    q: 0.72,
    rate: 1.25 + Math.random() * 0.35,
  });
  noiseBurst(a, {
    when: 0.015, dur: 0.07, vol: 0.12 * strength,
    freq: (2700 + Math.random() * 1100) * high, q: 0.9, rate: 1.45,
  });
  // shell pieces letting go a beat after the first snap
  const ticks = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < ticks; i++) {
    noiseBurst(a, {
      when: 0.04 + i * (0.028 + Math.random() * 0.026),
      dur: 0.032 + Math.random() * 0.03,
      vol: Math.max(0.025, 0.09 - i * 0.02) * strength,
      freq: (2100 + Math.random() * 1500) * high, q: 1.1, rate: 1.5 + Math.random() * 0.4,
    });
  }
  const bodyFreq = cat === 'chill' ? 205 : cat === 'sweet' ? 112 : 146;
  ping(a, { dur: 0.1, freq: bodyFreq, freq2: bodyFreq * 0.42, vol: 0.09 * strength, type: 'sine' });
  if (crit) {
    noiseBurst(a, { dur: 0.22, vol: 0.2, freq: 3800 * high, q: 1.3, rate: 1.6 });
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

function playSquish(kind = 'cream', strength = 1) {
  const a = unlockAudio();
  if (!a) return;
  const wet = kind === 'juice' || kind === 'jam' || kind === 'milk';
  ping(a, { dur: 0.19, freq: wet ? 210 : 148, freq2: wet ? 74 : 58, vol: 0.065 * strength, type: 'sine' });
  noiseBurst(a, { dur: 0.16, vol: 0.045 * strength, freq: wet ? 740 : 390, q: 0.6, type: 'lowpass', rate: wet ? 1.1 : 0.55 });
  if (kind === 'fizz') noiseBurst(a, { when: 0.03, dur: 0.24, vol: 0.045, freq: 3200, q: 0.45, rate: 1.7 });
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
  setLookLock: applyLookLock,
}) {
  if (!model) throw new Error('createSquishyShop needs the loaded model');

  // While a product is in hand the pointer is released so its exact pressed
  // spot can be clicked; on put-back / discard the viewer re-locks the look.
  const setLookLock = (on) => {
    if (typeof applyLookLock === 'function') applyLookLock(!!on);
  };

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
  const flakeGeo = new THREE.OctahedronGeometry(1, 0);
  const crumbPool = [];
  for (let i = 0; i < 84; i++) {
    const flake = i % 3 === 2;
    const m = new THREE.Mesh(flake ? flakeGeo : crumbGeo, crumbMats.fruit);
    m.visible = false;
    m.castShadow = false;
    m.receiveShadow = false;
    scene.add(m);
    crumbPool.push({
      mesh: m, flake, vel: new THREE.Vector3(), life: 0, age: 0, size: 0.01, spin: 0,
      aspect: new THREE.Vector3(1, 1, 1),
    });
  }
  let crumbNext = 0;

  /* `opt.normal` throws the chips off the torn skin instead of an omni burst;
     the pool mixes chunky crumbs with flat octahedral flakes so a local tear
     reads as pieces of shell peeling away. */
  function spawnCrumbs(point, count, category = 'fruit', palette = null, opt = {}) {
    const spread = opt.spread ?? 0.06;
    const energy = opt.energy ?? 1;
    const sizeMul = opt.sizeMul ?? 1;
    const normal = opt.normal || null;
    for (let i = 0; i < count; i++) {
      const c = crumbPool[crumbNext++ % crumbPool.length];
      c.mesh.material = palette
        ? flatMat(palette[i % palette.length], { rough: c.flake ? 0.42 : 0.62 })
        : crumbMats[category] || crumbMats.fruit;
      c.mesh.position.copy(point);
      c.mesh.position.x += (Math.random() - 0.5) * spread;
      c.mesh.position.y += (Math.random() - 0.5) * spread * 0.7;
      c.mesh.position.z += (Math.random() - 0.5) * spread;
      if (normal) {
        const a = Math.random() * Math.PI * 2;
        const lateral = (0.14 + Math.random() * 0.34) * energy;
        const lift = (0.08 + Math.random() * 0.24) * energy;
        c.vel.set(
          Math.cos(a) * lateral + normal.x * (0.04 + Math.random() * 0.1) * energy,
          Math.sin(a) * lateral * 0.55,
          normal.z * (0.03 + Math.random() * 0.08) * energy,
        );
        c.vel.y += lift + Math.sin(a) * lateral * 0.4;
        c.vel.x += normal.x * 0;
      } else {
        const a = Math.random() * Math.PI * 2;
        const speed = (0.25 + Math.random() * 0.85) * energy;
        c.vel.set(Math.cos(a) * speed, (0.45 + Math.random() * 0.9) * energy, Math.sin(a) * speed);
      }
      c.life = 0.55 + Math.random() * 0.4;
      c.age = 0;
      c.size = (c.flake ? 0.0058 + Math.random() * 0.0052 : 0.004 + Math.random() * 0.0046) * sizeMul;
      c.spin = Math.random() * 6;
      if (c.flake) c.aspect.set(0.8 + Math.random() * 0.55, 0.2 + Math.random() * 0.14, 0.55 + Math.random() * 0.35);
      else c.aspect.set(0.65 + Math.random() * 0.7, 0.55 + Math.random() * 0.55, 0.65 + Math.random() * 0.7);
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
    juice: { gravity: -3.1, speed: [0.12, 0.42], up: [0.22, 0.72], size: [0.0055, 0.011], life: [0.4, 0.68], stretch: [1.15, 1.5] },
    jam: { gravity: -2.2, speed: [0.07, 0.28], up: [0.16, 0.5], size: [0.0055, 0.0115], life: [0.44, 0.72], stretch: [1.15, 1.42] },
    cream: { gravity: -1.0, speed: [0.035, 0.18], up: [0.03, 0.24], size: [0.006, 0.0125], life: [0.42, 0.72], stretch: [1.35, 1.9] },
    custard: { gravity: -1.7, speed: [0.045, 0.22], up: [0.1, 0.34], size: [0.0055, 0.0115], life: [0.42, 0.7], stretch: [1.3, 1.75] },
    milk: { gravity: -2.5, speed: [0.07, 0.27], up: [0.16, 0.48], size: [0.005, 0.0105], life: [0.36, 0.66], stretch: [1.15, 1.5] },
    fizz: { gravity: -2.8, speed: [0.09, 0.38], up: [0.2, 0.66], size: [0.0045, 0.0095], life: [0.38, 0.7], stretch: [1.05, 1.35] },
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
    if (mode === 'hit') { speed *= 0.62; up *= 0.74; }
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

  /* ---------- Localized shell tearing + soft filling body ----------
     A press opens an irregular hole exactly where the product was pressed.
     The hole is cut in the fragment shader (discard inside each tear disc),
     so it stays round and ragged even on low-poly cylinders and lathes, and
     the rest of the original product keeps rendering untouched.  The same
     tear discs are mirrored in JS so a second press falls through the hole
     onto the soft filling instead of hitting dead skin. */
  const MAX_TEARS = 10;
  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  const RIGHT_AXIS = new THREE.Vector3(1, 0, 0);

  const tearRagged = (t, ang) => t.r * (
    0.88 + 0.085 * Math.sin(ang * 5 + t.phase) + 0.055 * Math.sin(ang * 9 - t.phase * 1.3)
    + 0.035 * Math.sin(ang * 15 + t.phase * 0.7)
  );

  function tangentBasis(n) {
    const t = new THREE.Vector3();
    if (Math.abs(n.y) < 0.9) t.crossVectors(n, UP_AXIS).normalize();
    else t.crossVectors(n, RIGHT_AXIS).normalize();
    const b = new THREE.Vector3().crossVectors(n, t);
    return { t, b };
  }

  function insideTears(tears, local) {
    for (const t of tears) {
      const dx = local.x - t.p.x, dy = local.y - t.p.y, dz = local.z - t.p.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > t.r * 1.05) continue;
      const ang = Math.atan2(
        dx * t.b.x + dy * t.b.y + dz * t.b.z,
        dx * t.t.x + dy * t.t.y + dz * t.t.z,
      );
      if (d < tearRagged(t, ang)) return true;
    }
    return false;
  }

  function pushTearUniform(p) {
    const uni = p.tearUni;
    if (!uni) return;
    uni.uTearCount.value = p.tears.length;
    for (let i = 0; i < MAX_TEARS; i++) {
      const t = p.tears[i];
      if (t) {
        uni.uTearDisc.value[i].set(t.p.x, t.p.y, t.p.z, t.r);
        uni.uTearAxis.value[i].set(t.n.x, t.n.y, t.n.z, t.phase);
      } else {
        uni.uTearDisc.value[i].set(0, 0, 0, 0);
        uni.uTearAxis.value[i].set(0, 0, 1, 0);
      }
    }
  }

  /* Clone the shell materials for one placement and inject the tear cut.
     All clones of a placement share one uniform block, so each product on the
     shelf keeps its own holes without touching the shared template. */
  function ensureTearUniforms(p) {
    if (p.tearUni) return p.tearUni;
    const uni = {
      uTearInv: { value: new THREE.Matrix4() },
      uTearDisc: { value: Array.from({ length: MAX_TEARS }, () => new THREE.Vector4(0, 0, 0, 0)) },
      uTearAxis: { value: Array.from({ length: MAX_TEARS }, () => new THREE.Vector4(0, 0, 1, 0)) },
      uTearCount: { value: 0 },
    };
    const clones = new Map();
    const restore = [];
    const maxDim = Math.max(...measurements.get(p.id).size.toArray());
    const boxTmp = new THREE.Box3();
    const sizeTmp = new THREE.Vector3();
    const decoCentre = new THREE.Vector3();
    p.root.updateWorldMatrix(true, true);
    p.decor = [];
    p.detached = [];
    p.shell.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      // seeds, leaves, stems and crust pearls are decorations: they are never
      // sliced by the tear shader; instead one falls off when a tear reaches it
      boxTmp.setFromObject(o);
      boxTmp.getSize(sizeTmp);
      if (sizeTmp.length() < maxDim * 0.4) {
        boxTmp.getCenter(decoCentre).applyMatrix4(uni.uTearInv.value);
        p.decor.push({ mesh: o, p: decoCentre.clone(), r: sizeTmp.length() * 0.5 });
        return;
      }
      const key = `${o.material.uuid}|big`;
      let mat = clones.get(key);
      if (!mat) {
        restore.push({ mesh: o, material: o.material });
        mat = o.material.clone();
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uTearInv = uni.uTearInv;
          shader.uniforms.uTearDisc = uni.uTearDisc;
          shader.uniforms.uTearAxis = uni.uTearAxis;
          shader.uniforms.uTearCount = uni.uTearCount;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vTearWorld;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTearWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
varying vec3 vTearWorld;
uniform mat4 uTearInv;
uniform vec4 uTearDisc[${MAX_TEARS}];
uniform vec4 uTearAxis[${MAX_TEARS}];
uniform int uTearCount;`)
            .replace('#include <color_fragment>', `#include <color_fragment>
{
  // pale inner crisp layer showing in a thin band around every tear
  vec3 rp = (uTearInv * vec4(vTearWorld, 1.0)).xyz;
  float rim = 0.0;
  for (int i = 0; i < ${MAX_TEARS}; i++) {
    if (i >= uTearCount) break;
    vec4 disc = uTearDisc[i];
    vec3 rel = rp - disc.xyz;
    if (dot(rel, rel) > disc.w * disc.w * 1.6) continue;
    vec3 nrm = normalize(uTearAxis[i].xyz);
    vec3 tng = abs(nrm.y) < 0.9 ? normalize(cross(nrm, vec3(0.0, 1.0, 0.0))) : normalize(cross(nrm, vec3(1.0, 0.0, 0.0)));
    vec3 bin = cross(nrm, tng);
    float ang = atan(dot(rel, bin), dot(rel, tng) + 1e-5);
    float ph = uTearAxis[i].w;
    float rr = disc.w * (0.88 + 0.085 * sin(ang * 5.0 + ph) + 0.055 * sin(ang * 9.0 - ph * 1.3) + 0.035 * sin(ang * 15.0 + ph * 0.7));
    float d = length(rel);
    rim = max(rim, 1.0 - smoothstep(rr, rr + 0.0052, d));
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.945, 0.85), rim * 0.86);
}`)
            .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{
  vec3 tp = (uTearInv * vec4(vTearWorld, 1.0)).xyz;
  for (int i = 0; i < ${MAX_TEARS}; i++) {
    if (i >= uTearCount) break;
    vec4 disc = uTearDisc[i];
    vec3 rel = tp - disc.xyz;
    if (dot(rel, rel) > disc.w * disc.w * 1.15) continue;
    vec3 nrm = normalize(uTearAxis[i].xyz);
    vec3 tng = abs(nrm.y) < 0.9 ? normalize(cross(nrm, vec3(0.0, 1.0, 0.0))) : normalize(cross(nrm, vec3(1.0, 0.0, 0.0)));
    vec3 bin = cross(nrm, tng);
    float ang = atan(dot(rel, bin), dot(rel, tng) + 1e-5);
    float ph = uTearAxis[i].w;
    float rr = disc.w * (0.88 + 0.085 * sin(ang * 5.0 + ph) + 0.055 * sin(ang * 9.0 - ph * 1.3) + 0.035 * sin(ang * 15.0 + ph * 0.7));
    if (length(rel) < rr) discard;
  }
}`);
        };
        mat.customProgramCacheKey = () => 'crisp-tear-v1';
        mat.needsUpdate = true;
        clones.set(key, mat);
      }
      o.material = mat;
    });
    p.tearUni = uni;
    p.tearMats = [...clones.values()];
    p.tearRestore = restore;
    p.root.updateWorldMatrix(true, true);
    uni.uTearInv.value.copy(p.root.matrixWorld).invert();
    return uni;
  }

  /* Surface area of the shell (root-local units) so a tear can be measured as
     a share of the whole skin regardless of product size. */
  const surfaceAreaCache = new Map();
  function shellAreaOf(p) {
    const cached = surfaceAreaCache.get(p.id);
    if (cached !== undefined) return cached;
    p.root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(p.root.matrixWorld).invert();
    const mat = new THREE.Matrix4();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3();
    let total = 0;
    p.shell.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const pos = o.geometry.getAttribute('position');
      if (!pos) return;
      mat.multiplyMatrices(inv, o.matrixWorld);
      const idx = o.geometry.index;
      const count = idx ? idx.count : pos.count;
      for (let k = 0; k + 2 < count; k += 3) {
        a.fromBufferAttribute(pos, idx ? idx.getX(k) : k).applyMatrix4(mat);
        b.fromBufferAttribute(pos, idx ? idx.getX(k + 1) : k + 1).applyMatrix4(mat);
        c.fromBufferAttribute(pos, idx ? idx.getX(k + 2) : k + 2).applyMatrix4(mat);
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        total += ab.cross(ac).length() * 0.5;
      }
    });
    surfaceAreaCache.set(p.id, total);
    return total;
  }

  /* ---------- Soft filling body (local bulge through tears + kneading dent) */
  const softBodies = new WeakMap();

  function ensureSoftBody(p) {
    const had = softBodies.get(p);
    if (had) return had;
    p.root.updateWorldMatrix(true, true);
    const rootInv = new THREE.Matrix4().copy(p.root.matrixWorld).invert();
    if (!p.coreBox) {
      // measured through rootInv × mesh so the boxes are pose independent
      // (a press lands while the product is still squashed by the charge)
      const sbBox = new THREE.Box3();
      const cbBox = new THREE.Box3();
      const m4 = new THREE.Matrix4();
      const gb = new THREE.Box3();
      const collect = (group, target) => {
        group.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          m4.multiplyMatrices(rootInv, o.matrixWorld);
          gb.copy(o.geometry.boundingBox).applyMatrix4(m4);
          target.union(gb);
        });
      };
      collect(p.shell, sbBox);
      collect(p.core, cbBox);
      const sc = sbBox.getCenter(new THREE.Vector3());
      const cc = cbBox.getCenter(new THREE.Vector3());
      const cs = cbBox.getSize(new THREE.Vector3());
      p.coreBox = { half: cs.multiplyScalar(0.5), off: cc.sub(sc) };
    }
    const meshes = [];
    p.core.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.getAttribute('position')) return;
      const orig = o.geometry;
      const geo = orig.clone();
      o.geometry = geo;
      const pos = geo.getAttribute('position');
      const rel = new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld);
      const invRel = rel.clone().invert();
      const baseRoot = new Float32Array(pos.count * 3);
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(rel);
        baseRoot[i * 3] = v.x;
        baseRoot[i * 3 + 1] = v.y;
        baseRoot[i * 3 + 2] = v.z;
      }
      geo.computeBoundingSphere();
      if (geo.boundingSphere) geo.boundingSphere.radius *= 1.35;
      meshes.push({ mesh: o, orig, geo, pos, baseRoot, invRel, count: pos.count });
    });
    const sb = { meshes };
    softBodies.set(p, sb);
    return sb;
  }

  function applySoftField(p, now) {
    const sb = softBodies.get(p);
    if (!sb) return;
    const k = p.knead;
    const tears = p.bulges || [];
    const kneadOn = !!k && (Math.abs(k.depth) > 2e-5 || Math.abs(k.vel) > 1e-4);
    if (!tears.length && !kneadOn) return;
    for (const b of tears) {
      const age = (now - b.t0) / 1000;
      b._g = age >= 0.8 ? 1 : Math.max(0, 1 - Math.exp(-age * 18) * Math.cos(age * 20));
    }
    for (const rec of sb.meshes) {
      const arr = rec.pos.array;
      const br = rec.baseRoot;
      const ie = rec.invRel.elements;
      for (let i = 0; i < rec.count; i++) {
        const x = br[i * 3], y = br[i * 3 + 1], z = br[i * 3 + 2];
        let dx = 0, dy = 0, dz = 0;
        for (let j = 0; j < tears.length; j++) {
          const b = tears[j];
          const ex = x - b.p.x, ey = y - b.p.y, ez = z - b.p.z;
          const d2 = ex * ex + ey * ey + ez * ez;
          const s2 = b.sigma * b.sigma;
          if (d2 > s2 * 7.5) continue;
          const w = Math.exp(-d2 / (2 * s2)) * b.amp * b._g;
          dx += b.n.x * w;
          dy += b.n.y * w;
          dz += b.n.z * w;
        }
        if (kneadOn) {
          const ex = x - k.p.x, ey = y - k.p.y, ez = z - k.p.z;
          const d2 = ex * ex + ey * ey + ez * ez;
          const s2 = k.sigma * k.sigma;
          if (d2 < s2 * 8) {
            const w = Math.exp(-d2 / (2 * s2));
            const push = k.depth * w;
            dx -= k.n.x * push;
            dy -= k.n.y * push;
            dz -= k.n.z * push;
            const along = ex * k.n.x + ey * k.n.y + ez * k.n.z;
            const lip = k.depth * 0.62 * w / k.sigma;
            dx += (ex - k.n.x * along) * lip;
            dy += (ey - k.n.y * along) * lip;
            dz += (ez - k.n.z * along) * lip;
          }
        }
        const vx = x + dx, vy = y + dy, vz = z + dz;
        arr[i * 3] = ie[0] * vx + ie[4] * vy + ie[8] * vz + ie[12];
        arr[i * 3 + 1] = ie[1] * vx + ie[5] * vy + ie[9] * vz + ie[13];
        arr[i * 3 + 2] = ie[2] * vx + ie[6] * vy + ie[10] * vz + ie[14];
      }
      rec.pos.needsUpdate = true;
    }
  }

  function updateSoftBodies(dt, now) {
    for (const p of placements) {
      const k = p.knead;
      if (!k && !(p.bulges && p.bulges.length)) continue;
      if (k) {
        const acc = (k.target - k.depth) * k.K - k.vel * k.C;
        k.vel += acc * dt;
        k.depth += k.vel * dt;
        if (k.target === 0 && Math.abs(k.depth) < 0.0003 && Math.abs(k.vel) < 0.006) {
          k.depth = 0;
          k.vel = 0;
        }
      }
      const growing = p.bulges && p.bulges.some((b) => now - b.t0 < 820);
      if (k || growing) applySoftField(p, now);
    }
  }

  function beginKnead(p, hit) {
    const m = measurements.get(p.id);
    const minSide = Math.min(m.size.x, m.size.y, m.size.z);
    const local = hit ? hit.local.clone() : m.center.clone();
    const n = hit && hit.normal ? hit.normal.clone().normalize() : new THREE.Vector3(0, 0, 1);
    ensureSoftBody(p);
    const sigma = minSide * 0.22;
    if (!p.knead) {
      p.knead = {
        p: local, n, sigma, maxDepth: minSide * 0.26,
        depth: 0, vel: 0, target: 0, K: 175, C: 11.5,
      };
    } else {
      p.knead.p.copy(local);
      p.knead.n.copy(n);
      p.knead.sigma = sigma;
      p.knead.maxDepth = minSide * 0.26;
    }
  }

  /* ---------- Tears & hit probing ---------- */
  const probeInv = new THREE.Matrix4();
  const probeN = new THREE.Matrix3();
  const probeV = new THREE.Vector3();

  function probeHeld(p, rc) {
    p.root.updateWorldMatrix(true, true);
    probeInv.copy(p.root.matrixWorld).invert();
    let best = null;
    const shellHits = rc.intersectObject(p.shell, true);
    for (const h of shellHits) {
      if (!h.object.isMesh || !h.object.visible) continue;
      const local = probeV.copy(h.point).applyMatrix4(probeInv).clone();
      if (p.tears && p.tears.length && insideTears(p.tears, local)) continue;
      let nrm;
      if (h.face) {
        probeN.getNormalMatrix(h.object.matrixWorld);
        nrm = h.face.normal.clone().applyMatrix3(probeN).normalize().transformDirection(probeInv).normalize();
      } else {
        nrm = rc.ray.direction.clone().negate().transformDirection(probeInv).normalize();
      }
      best = { type: 'shell', local, normal: nrm, point: h.point.clone(), distance: h.distance };
      break;
    }
    if (p.core.visible) {
      const coreHits = rc.intersectObject(p.core, true);
      for (const h of coreHits) {
        if (!h.object.isMesh) continue;
        if (best && best.distance <= h.distance) break;
        const local = probeV.copy(h.point).applyMatrix4(probeInv).clone();
        let nrm;
        if (h.face) {
          probeN.getNormalMatrix(h.object.matrixWorld);
          nrm = h.face.normal.clone().applyMatrix3(probeN).normalize().transformDirection(probeInv).normalize();
        } else {
          nrm = new THREE.Vector3(0, 0, 1);
        }
        if (nrm.dot(rc.ray.direction) > 0) nrm.negate();
        best = { type: 'core', local, normal: nrm, point: h.point.clone(), distance: h.distance };
        break;
      }
    }
    return best;
  }

  function defaultHeldHit(p) {
    p.root.updateWorldMatrix(true, true);
    const m = measurements.get(p.id);
    const centre = m.center.clone().applyMatrix4(p.root.matrixWorld);
    const dir = centre.sub(camera.position).normalize();
    raycaster.set(camera.position, dir);
    raycaster.far = REACH;
    const hit = probeHeld(p, raycaster);
    if (hit) return hit;
    return { type: 'shell', local: m.center.clone(), normal: new THREE.Vector3(0, 0, 1), point: centre };
  }

  function nearestShellRim(p, local) {
    if (!p.tears || !p.tears.length) return null;
    let near = null, best = Infinity;
    for (const t of p.tears) {
      const d = t.p.distanceToSquared(local);
      if (d < best) { best = d; near = t; }
    }
    const dx = local.x - near.p.x, dy = local.y - near.p.y, dz = local.z - near.p.z;
    const along = dx * near.n.x + dy * near.n.y + dz * near.n.z;
    const dir = new THREE.Vector3(dx - near.n.x * along, dy - near.n.y * along, dz - near.n.z * along);
    if (dir.lengthSq() < 1e-9) dir.copy(near.t);
    dir.normalize();
    return {
      p: near.p.clone().addScaledVector(dir, near.r * 1.16),
      n: near.n.clone(),
    };
  }

  /* Tall bottles, cans and carrots wrap a round tear all the way around the
     body; flat tarts and doughnuts read badly when a tear reaches the fluted
     rim. Both get a tighter cap, measured from the filling footprint. */
  function tearLimit(p, m) {
    const wide = Math.max(m.size.x, m.size.z);
    const tall = m.size.y > 1.35 * wide;
    const flat = !tall && m.size.y < 0.55 * wide;
    const foot = Math.max(p.coreBox.half.x, p.coreBox.half.z);
    return { tall, flat, radius: foot * (tall ? 0.45 : flat ? 0.58 : 0.8) };
  }

  function addLocalTear(p, local, normal, radius, now) {
    ensureTearUniforms(p);
    ensureSoftBody(p);
    if (!p.tears) p.tears = [];
    const n = normal.clone().normalize();
    let T = null, deltaArea = 0;
    if (p.tears.length >= MAX_TEARS) {
      // list is full: grow the tear closest to this press instead of adding one
      let best = Infinity;
      for (const q of p.tears) {
        const d = q.p.distanceToSquared(local);
        if (d < best) { best = d; T = q; }
      }
      const r0 = T.r;
      T.r = Math.min(r0 * 1.4, radius * 1.3);
      deltaArea = Math.PI * (T.r * T.r - r0 * r0) * 0.9;
    } else {
      const { t, b } = tangentBasis(n);
      T = { p: local.clone(), n, t, b, r: radius, phase: p.hits * 1.7 + p.index * 0.618 };
      p.tears.push(T);
      deltaArea = Math.PI * radius * radius * 0.9;
    }
    p.removedArea = (p.removedArea || 0) + Math.max(0, deltaArea);
    pushTearUniform(p);

    // seeds, leaves, stems and crust pearls inside the tear come off with it
    if (p.decor) {
      for (const d of p.decor) {
        if (!d.mesh.visible) continue;
        const dx = d.p.x - T.p.x, dy = d.p.y - T.p.y, dz = d.p.z - T.p.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < T.r * 1.3 + d.r * 0.85) {
          d.mesh.visible = false;
          p.detached.push({ p: d.p.clone(), size: d.r });
        }
      }
    }

    // the soft filling swells up through the fresh hole
    const m = measurements.get(p.id);
    const half = p.coreBox.half, off = p.coreBox.off;
    const gap = Math.max(0.004,
      Math.abs(n.x) * (m.size.x * 0.5 - half.x)
      + Math.abs(n.y) * (m.size.y * 0.5 - half.y)
      + Math.abs(n.z) * (m.size.z * 0.5 - half.z)
      - n.dot(off));
    // keep the swelling local: the filling peeks out of the tear as a soft
    // mound but must never balloon in front of the peel that is still intact
    const sigma = Math.max(radius * 0.72, 0.01);
    const amp = gap * 0.34;
    if (!p.bulges) p.bulges = [];
    p.bulges.push({ p: local.clone().addScaledVector(n, -gap), n, sigma, amp, t0: now });
    if (p.bulges.length > 10) p.bulges.shift();
    p.core.visible = true;
    p.tearCount = (p.tearCount || 0) + 1;
    p.lastTear = local.clone();
    return T;
  }

  function updateCrackState(p) {
    const area = shellAreaOf(p);
    p.openedArea = clamp((p.removedArea || 0) / area, 0, 1);
    const progress = clamp(p.progress || 0, 0, 1);
    if (progress >= 0.999) {
      p.crisp = 0;
      p.state = 'broken';
      return;
    }
    p.crisp = clamp(100 * (1 - progress), 1, 100);
    p.state = !p.tears || p.tears.length === 0 ? 'intact'
      : progress < 0.53 ? 'cracked'
        : 'critical';
  }

  function disposeTears(p) {
    if (p.tearRestore) {
      for (const r of p.tearRestore) r.mesh.material = r.material;
    }
    p.tearRestore = null;
    if (p.tearMats) {
      for (const m of p.tearMats) m.dispose();
      p.tearMats = null;
    }
    p.tearUni = null;
    const sb = softBodies.get(p);
    if (sb) {
      for (const rec of sb.meshes) {
        rec.mesh.geometry = rec.orig;
        rec.geo.dispose();
      }
      softBodies.delete(p);
    }
    if (p.decor) {
      for (const d of p.decor) d.mesh.visible = true;
    }
    p.decor = null;
    p.detached = [];
    p.progress = 0;
    p.core.visible = false;
    p.core.scale.setScalar(1);
    p.tears = [];
    p.bulges = [];
    p.knead = null;
    p.removedArea = 0;
    p.openedArea = 0;
    p.tearCount = 0;
    p.lastTear = null;
    p.coreBox = null;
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
    aimNdc: new THREE.Vector2(0, 0),
    heldHit: null,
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
      el.note.textContent = '走近货架，对准一样东西，按左键把它拿起来。拿在手里点哪捏哪，壳会从指下的地方裂开；碎开后丢进门口的脆屑回收桶。';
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
        el.hint.textContent = touch ? '点住软心按住揉 · 松手回弹' : '点住软心 · 按住揉一揉 · E 丢进回收桶';
      } else {
        el.hint.textContent = touch
          ? '点住要捏的地方按住 · 松手开脆'
          : '点住要捏的地方 · 松手开脆 · E 放回';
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
  function aimIsLocked() {
    return document.pointerLockElement === canvas;
  }

  function updateAimNdc(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
    state.aimNdc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  function castAim(ndc = null) {
    const locked = aimIsLocked();
    const useNdc = ndc || (state.held && !locked ? state.aimNdc : centreNdc);
    raycaster.setFromCamera(useNdc, camera);
    raycaster.far = REACH;

    if (state.held) {
      const p = state.held;
      state.heldHit = probeHeld(p, raycaster);
      state.aimBin = false;
      if (p.state === 'broken') {
        // only finite filling may be thrown away, so the bin is aimed at
        // while a broken piece is being carried
        const toBin = tmpV.copy(binCenter).sub(camera.position);
        const binDist = toBin.length();
        if (binDist < 2.6 && toBin.dot(raycaster.ray.direction) > 0) {
          if (!locked) {
            state.aimBin = raycaster.ray.distanceToPoint(binCenter) < 0.25;
          } else {
            const dot = raycaster.ray.direction.dot(toBin.clone().normalize());
            state.aimBin = raycaster.ray.distanceToPoint(binCenter) < 0.23 || dot > 0.965;
          }
        }
      }
      state.hovered = null;
      return;
    }

    const toBin = tmpV.copy(binCenter).sub(camera.position);
    const binDist = toBin.length();
    let aimBin = false;
    if (binDist < 2.6 && toBin.dot(raycaster.ray.direction) > 0) {
      aimBin = raycaster.ray.distanceToPoint(binCenter) < 0.23;
    }
    state.aimBin = aimBin;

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

  /* Ray from the active cursor (or the camera-facing front of the product in
     locked mode) onto the held item: shell skin first, soft filling through
     any existing hole. */
  function pressAtCurrentAim() {
    const p = state.held;
    if (!p) return null;
    p.root.updateWorldMatrix(true, true);
    const ndc = aimIsLocked() ? centreNdc : state.aimNdc;
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = REACH;
    return probeHeld(p, raycaster) || defaultHeldHit(p);
  }

  function pressHitAtCursor() {
    const p = state.held;
    if (!p) return null;
    p.root.updateWorldMatrix(true, true);
    raycaster.setFromCamera(state.aimNdc, camera);
    raycaster.far = REACH;
    return probeHeld(p, raycaster);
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
    state.heldHit = null;
    state.aimNdc.set(0, 0);
    setLookLock(false);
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
    p.root.updateWorldMatrix(true, true);
    if (p.tearUni) {
      applySoftField(p, nowMs());
      p.tearUni.uTearInv.value.copy(p.root.matrixWorld).invert();
    }
    p.mode = 'shelf';
    state.held = null;
    state.hovered = null;
    state.aimBin = false;
    state.heldHit = null;
    setLookLock(true);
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
    state.heldHit = null;
    if (p.knead) p.knead.target = 0;
    setLookLock(true);
    unlockAudio();
    playUi();
    refreshUI();
    return true;
  }

  function resetPlacement(p) {
    disposeTears(p);
    p.crisp = 100;
    p.hits = 0;
    p.state = 'intact';
    p.shell.visible = true;
    if (p.rupture) {
      p.rupture.visible = false;
      p.rupture.scale.setScalar(1);
    }
    p.rebound = null;
    p.breakAnim = null;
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

  /* ---------- Charge / release ---------- */
  function beginCharge(p, kind = 'crack', hit = null) {
    if (!p || p.mode !== 'held' || state.charging) return;
    p.rebound = null;
    let press = hit;
    if (!press) press = state.heldHit || defaultHeldHit(p);
    state.charging = { kind, start: nowMs(), p, hit: press };
    state.chargingStart = nowMs();
    if (kind === 'knead') {
      beginKnead(p, press);
    } else if (p.knead) {
      p.knead.target = 0;
    }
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
    if (ch.kind === 'knead' && ch.p.knead) ch.p.knead.target = 0;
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
    if (ch.kind === 'knead' && p.knead) p.knead.target = 0;
    if (cancelled || p !== state.held) { updateHint(); return; }

    const d = p.def;
    const fxDef = SQUISH_FX[d.id] || FALLBACK_FX;

    if (ch.kind === 'knead' || p.state === 'broken') {
      // Pressing the exposed filling: the dent itself is driven live while the
      // button is held; letting go splashes a few drops as the jelly wobbles back.
      if (t > 0.02) {
        playSquish(fxDef.kind, 0.8 + t * 0.3);
        vibrate(18);
        state.brokenSquish = (state.brokenSquish || 0) + 1;
        const m = measurements.get(p.id);
        const local = ch.hit ? ch.hit.local.clone() : m.center.clone();
        if (!ch.hit) local.y -= m.size.y * 0.26;
        p.root.updateWorldMatrix(true, true);
        spawnLiquid(p, p.root.localToWorld(local), 6, 'knead');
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
    p.hits += 1;

    const m = measurements.get(p.id);
    p.root.updateWorldMatrix(true, true);
    ensureTearUniforms(p);
    ensureSoftBody(p);

    const hit = ch.hit || defaultHeldHit(p);
    let target = hit.local.clone();
    let normal = hit.normal.clone();
    if (hit.type === 'core') {
      // the finger fell through an existing hole onto the filling: spread the
      // tear outward from the nearest rim instead of teleporting it elsewhere
      const rim = nearestShellRim(p, target);
      if (rim) { target.copy(rim.p); normal.copy(rim.n); }
    }

    // Pacing is counted per press (progress), while the visible hole is sized
    // from the skin's own area and capped to the filling's footprint, so a
    // flat tart, a tall can and a round fruit all open locally in ~6 presses
    // without a single tear wrapping around a narrow body.
    const comboBoost = 1 + Math.min(0.3, 0.05 * (state.combo - 1));
    const area = shellAreaOf(p);
    const frac = (0.10 + 0.08 * Math.pow(t, 0.8) + (crit ? 0.03 : 0)) * (0.92 + 0.08 * Math.min(1.6, comboBoost));
    const limit = tearLimit(p, m);
    const coreFoot = Math.max(p.coreBox.half.x, p.coreBox.half.z);
    const radius = Math.max(0.0105, Math.min(Math.sqrt((frac * area) / (0.9 * Math.PI)), limit.radius));
    if (limit.flat && Math.abs(normal.y) > 0.5) {
      // keep flat-top tears on the filling disk, away from the fluted rim
      const lim = coreFoot * 0.7;
      const dxc = target.x - m.center.x, dzc = target.z - m.center.z;
      const rr = Math.hypot(dxc, dzc);
      if (rr > lim) {
        target.x = m.center.x + (dxc / rr) * lim;
        target.z = m.center.z + (dzc / rr) * lim;
      }
    }
    p.progress = clamp((p.progress || 0) + frac, 0, 1);
    const tear = addLocalTear(p, target, normal, radius, now);
    updateCrackState(p);

    // flakes, crumbs and a few drops fly off the exact tear
    p.root.updateWorldMatrix(true, true);
    const worldPoint = p.root.localToWorld(tear.p.clone());
    const worldNormal = normal.clone().transformDirection(p.root.matrixWorld).normalize();
    const chipPalette = [fxDef.light, fxDef.color, '#fff3e0', fxDef.color];
    const chips = Math.round(10 + (radius / Math.max(0.012, coreFoot)) * 14 + (crit ? 4 : 0));
    spawnCrumbs(worldPoint, chips, d.cat, chipPalette, {
      normal: worldNormal, spread: radius * 0.55, energy: 0.85 + t * 0.35 + (crit ? 0.2 : 0), sizeMul: 1.22,
    });
    // seeds, leaves, stems and pearls that the tear reached drop as chips too
    if (p.detached && p.detached.length) {
      for (const dd of p.detached) {
        const wp2 = p.root.localToWorld(dd.p.clone());
        spawnCrumbs(wp2, 6, d.cat, chipPalette, {
          normal: worldNormal, spread: dd.size * 0.6, energy: 1.0, sizeMul: 1.5,
        });
      }
      p.detached.length = 0;
    }
    spawnLiquid(p, worldPoint, crit ? 8 : 5, 'hit');

    if (p.state === 'broken') {
      p.crisp = 0;
      spawnCrumbs(worldPoint, 26, d.cat, chipPalette, { normal: worldNormal, spread: radius * 0.9, energy: 1.45, sizeMul: 1.35 });
      const fx = spawnLiquid(p, worldPoint, 16, 'burst');
      p.leakUntil = now + 1500;
      p.leakNext = now + 70;
      playBreak();
      playCrunch(1.1, true, d.cat);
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
      const strength = (crit ? 1.15 : 0.78 + t * 0.25) * (0.9 + 0.1 * Math.min(3, state.combo));
      playCrunch(strength, crit, d.cat);
      vibrate(crit ? [35, 25, 55] : 22);
      toast(
        `${crit ? '咔——！黄金脆响' : '咔嚓！'} 脆度 ${Math.ceil(p.crisp)}%${state.combo > 1 ? ` · ×${state.combo} 连击` : ''}`,
        1500,
      );
    }
    refreshUI();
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
        event.stopPropagation();
        toss();
        return;
      }
      // Click the exact spot on the held product you want to crack. A click
      // that misses the product falls through to the viewer's drag-look, so
      // the scene can still be turned while carrying something.
      const locked = aimIsLocked();
      let hit = null;
      if (locked) {
        hit = pressAtCurrentAim();
      } else {
        updateAimNdc(event);
        hit = pressHitAtCursor();
      }
      if (!hit) return;
      event.stopPropagation();
      event.preventDefault();
      state.heldHit = hit;
      state.pointerDrag = event.pointerId;
      beginCharge(state.held, state.held.state === 'broken' ? 'knead' : 'crack', hit);
      return;
    }
    if (state.hovered) {
      state.pointerDrag = event.pointerId;
      pickUp();
    }
  }

  function onCanvasPointerMove(event) {
    if (aimIsLocked()) return;
    updateAimNdc(event);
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
  canvas.addEventListener('pointermove', onCanvasPointerMove);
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
      beginCharge(
        state.held,
        state.held.state === 'broken' ? 'knead' : 'crack',
        state.heldHit || defaultHeldHit(state.held),
      );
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
      if (state.charging.kind === 'knead' && p.knead) {
        p.knead.target = (t * (2 - t)) * p.knead.maxDepth;
      }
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
      c.vel.y -= 3.4 * dt;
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
    updateSoftBodies(Math.min(0.05, dt), now);

    if (!isWalking()) {
      return;
    }
    snapCombo(now);

    // Keep the shader's world->product matrix in step with the held pose.
    const heldNow = state.held;
    if (heldNow && heldNow.tearUni) {
      heldNow.root.updateWorldMatrix(true, true);
      heldNow.tearUni.uTearInv.value.copy(heldNow.root.matrixWorld).invert();
    }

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
        resetPlacement(p);
      }
    }
    state.combo = 0;
    state.heldHit = null;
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
        openedArea: p ? +(p.openedArea || 0).toFixed(3) : 0,
        tears: p && p.tears ? p.tears.length : 0,
        tearCentres: p && p.tears ? p.tears.map((t) => [+t.p.x.toFixed(3), +t.p.y.toFixed(3), +t.p.z.toFixed(3), +t.r.toFixed(3)]) : [],
        kneadDepth: p && p.knead ? +p.knead.depth.toFixed(4) : 0,
        heldHit: state.heldHit ? { type: state.heldHit.type, local: state.heldHit.local.toArray().map((v) => +v.toFixed(3)) } : null,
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
        openedArea: +(p.openedArea || 0).toFixed(3), tears: p.tears ? p.tears.length : 0,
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
    // directly damage an item (for QA only) — opens local tears the same way
    // repeated presses would and advances crispness by `amount`
    damage: (index, amount) => {
      const p = placements[index];
      if (!p || !(amount > 0)) return false;
      const now = nowMs();
      const m = measurements.get(p.id);
      const minSide = Math.min(m.size.x, m.size.y, m.size.z);
      const area = shellAreaOf(p);
      const step = clamp(amount, 0, 100) / 100;
      p.root.updateWorldMatrix(true, true);
      ensureTearUniforms(p);
      ensureSoftBody(p);
      const coreFoot = Math.max(p.coreBox.half.x, p.coreBox.half.z);
      const limit = tearLimit(p, m);
      const radius = Math.max(0.0105, Math.min(Math.sqrt((0.08 * area) / (0.9 * Math.PI)), limit.radius));
      const tears = Math.max(1, Math.round(step * 6));
      let made = 0, guard = 0;
      while (made < tears && guard++ < 40) {
        p.hits += 1;
        const a = p.hits * 2.399 + p.index * 0.71;
        const dz = 0.42 + 0.34 * Math.sin(p.hits * 1.31);
        const dir = new THREE.Vector3(Math.cos(a) * 0.78, Math.sin(a) * 0.72, dz).normalize();
        raycaster.set(
          p.root.localToWorld(dir.clone().multiplyScalar(minSide * 2.4)),
          dir.clone().negate().transformDirection(p.root.matrixWorld),
        );
        raycaster.far = minSide * 5;
        const hit = probeHeld(p, raycaster);
        if (hit && hit.type === 'shell') {
          const tgt = hit.local.clone();
          if (limit.flat && Math.abs(hit.normal.y) > 0.5) {
            const lim = coreFoot * 0.7;
            const dxc = tgt.x - m.center.x, dzc = tgt.z - m.center.z;
            const rr = Math.hypot(dxc, dzc);
            if (rr > lim) {
              tgt.x = m.center.x + (dxc / rr) * lim;
              tgt.z = m.center.z + (dzc / rr) * lim;
            }
          }
          addLocalTear(p, tgt, hit.normal, radius, now);
          made += 1;
        }
      }
      p.progress = clamp((p.progress || 0) + step, 0, 1);
      updateCrackState(p);
      if (p.state === 'broken') {
        crushes += 1;
        brokenIds.add(p.id);
        saveMemory();
        updateCounters();
      }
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
