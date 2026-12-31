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
const TOSS_AT = 10; // crisp % at or below which the rest may be thrown away
const TOSS_WINDUP = 170; // ms of back-swing before the throw
const CLAY_OPEN_FROM = 0.34; // kneading clay past this share of the charge parts it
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

function playWhoosh() {
  const a = unlockAudio();
  if (!a) return;
  noiseBurst(a, { dur: 0.24, vol: 0.075, freq: 640, q: 0.55, rate: 1.6, type: 'bandpass' });
  ping(a, { dur: 0.18, freq: 300, freq2: 640, vol: 0.03, type: 'triangle' });
}

function playBinHit() {
  const a = unlockAudio();
  if (!a) return;
  ping(a, { dur: 0.2, freq: 148, freq2: 60, vol: 0.16, type: 'sine' });
  noiseBurst(a, { dur: 0.16, vol: 0.12, freq: 430, q: 0.5, type: 'lowpass', rate: 0.7 });
  noiseBurst(a, { when: 0.03, dur: 0.09, vol: 0.07, freq: 2400, q: 0.9, rate: 1.4 });
  for (let i = 0; i < 3; i++) {
    noiseBurst(a, {
      when: 0.08 + i * 0.05, dur: 0.05,
      vol: Math.max(0.015, 0.05 - i * 0.012),
      freq: 1600 + Math.random() * 1200, q: 1.1, rate: 1.3,
    });
  }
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
    // lift the closed glass lid off the dessert chest so the sweets sit in an
    // open chilled tray instead of being hidden under a glowing pane
    'int_freezer_glass',
    'int_freezer_glow',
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
      clay: root.getObjectByName('squishy_clay'),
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
    const ids = ['mandarin', 'peach', 'strawberry', 'grapes', 'greenapple', 'lemon', 'watermelon', 'pineapple', 'banana', 'avocado', 'cherry'];
    const levels = [1.012, 1.36, 1.711, 2.058];
    let n = 0;
    for (let lv = 0; lv < levels.length; lv++) {
      for (let c = 0; c < 8; c++) {
        const z = -4.5 + c * 0.27;
        const id = ids[(lv * 8 + c) % ids.length];
        addPlacement(id, -5.225, levels[lv], z, Math.PI / 2 + jitter(n++), { layout: 'orchard' });
      }
    }
  }

  // Veg — central gondola, both sides. 8 columns × 3 levels × 2 = 48.
  {
    const ids = ['tomato', 'lettuce', 'cucumber', 'carrot', 'onion', 'corn', 'pumpkin', 'eggplant', 'mushroom', 'bellpepper', 'broccoli'];
    const levels = [1.023, 1.372, 1.714];
    let n = 0;
    for (let side = 0; side < 2; side++) {
      const z = side === 0 ? -2.51 : -3.03;
      const baseRot = side === 0 ? 0 : Math.PI;
      for (let lv = 0; lv < levels.length; lv++) {
        for (let c = 0; c < 8; c++) {
          const x = -4.12 + c * 0.7;
          const id = ids[(side * 24 + lv * 8 + c) % ids.length];
          addPlacement(id, x, levels[lv], z, baseRot + jitter(n++), { layout: 'garden' });
        }
      }
    }
  }

  // Sweets — freezer island. 7 columns × 2 rows = 14.
  {
    const ids = ['creamcup', 'pudding', 'sandwich', 'donut', 'eggtart', 'daifuku', 'toast', 'croissant', 'onigiri', 'takoyaki', 'cupcake', 'waffle'];
    const xs = [-1.85, -1.59, -1.33, -1.07, -0.81, -0.55, -0.29];
    const zs = [-1.39, -0.97];
    let n = 0;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 7; c++) {
        const id = ids[(r * 7 + c) % ids.length];
        addPlacement(id, xs[c], 1.228, zs[r], jitter(n++), { layout: 'dessert' });
      }
    }
  }

  // Chilled — one bay of the glass fridge. 7 columns × 4 levels = 28.
  {
    const ids = ['peachsoda', 'seasalt', 'matchamilk', 'icedcoffee', 'berrysoda', 'lacto', 'boba', 'icecream', 'orangejuice', 'coconut'];
    const xs = [-2.94, -2.79, -2.64, -2.49, -2.34, -2.19, -2.04];
    const levels = [1.16, 1.58, 2.0, 2.42];
    let n = 0;
    for (let lv = 0; lv < levels.length; lv++) {
      for (let c = 0; c < 7; c++) {
        const id = ids[(lv * 7 + c) % ids.length];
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
    // thick oil drops: slow, heavy, stretchy, and they spread into puddles on landing
    const oil = mode === 'oil' && !bubble;
    c.oil = oil;
    c.hex = hex;
    const a = Math.random() * TAU;
    let speed = cfg.speed[0] + Math.random() * (cfg.speed[1] - cfg.speed[0]);
    let up = cfg.up[0] + Math.random() * (cfg.up[1] - cfg.up[0]);
    if (mode === 'hit') { speed *= 0.62; up *= 0.74; }
    else if (mode === 'knead') { speed *= 0.7; up *= 0.65; }
    else if (mode === 'leak') { speed *= 0.18; up = -0.03 - Math.random() * 0.12; }
    else if (mode === 'oil') { speed *= 0.3; up *= 0.42; }
    if (bubble) { speed *= 0.6; up = 0.16 + Math.random() * 0.5; }
    c.vel.set(Math.cos(a) * speed, up, Math.sin(a) * speed);
    c.mesh.position.copy(origin);
    c.mesh.position.x += (Math.random() - 0.5) * 0.07;
    c.mesh.position.y += (Math.random() - 0.6) * 0.05;
    c.mesh.position.z += (Math.random() - 0.5) * 0.07;
    c.gravity = bubble ? 0.42 : oil ? cfg.gravity * 0.85 : cfg.gravity;
    // oil drops must survive the fall from the hand to the floor (and spread there)
    c.life = (cfg.life[0] + Math.random() * (cfg.life[1] - cfg.life[0])) * (oil ? 3.6 : 1);
    c.age = 0;
    c.size = (cfg.size[0] + Math.random() * (cfg.size[1] - cfg.size[0])) * (bubble ? 0.85 : oil ? 1.5 : 1);
    c.stretch = bubble ? 1 : (cfg.stretch[0] + Math.random() * (cfg.stretch[1] - cfg.stretch[0])) * (oil ? 1.2 : 1);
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
        if (c.oil) {
          // thick oil sticks where it lands and spreads into a glossy puddle
          if (c.vel.y < -0.32) addPuddle(c.mesh.position.x, c.mesh.position.z, c.size * (2.6 + Math.random() * 2.0), c.hex);
          c.vel.set(0, 0, 0);
          c.life = Math.min(c.life, c.age + 0.05);
        } else {
          c.vel.y *= -0.18;
          c.vel.x *= 0.5;
          c.vel.z *= 0.5;
        }
      }
      const k = Math.max(0, 1 - c.age / c.life);
      const s = c.size * (0.3 + k * 0.7);
      c.mesh.scale.set(s, s * c.stretch, s);
    }
  }

  function updateLeaks(now) {
    for (const p of placements) {
      if (p.mode !== 'held' || !p.leakUntil) continue;
      if (now >= p.leakUntil) {
        p.leakUntil = 0;
        continue;
      }
      if (now < p.leakNext) continue;
      p.leakNext = now + 90 + Math.random() * 60;
      const m = measurements.get(p.id);
      let local;
      if (p.clayHoles && p.clayHoles.length) {
        // ooze straight out of a parted clay opening
        const h = p.clayHoles[Math.floor(Math.random() * p.clayHoles.length)];
        local = h.p.clone().addScaledVector(h.n, 0.004);
      } else {
        local = m.center.clone();
        local.y -= m.size.y * 0.3;
        local.x += (Math.random() - 0.5) * m.size.x * 0.38;
        local.z += (Math.random() - 0.5) * m.size.z * 0.38;
      }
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
  const MAX_TEARS = 32;
  const TEAR_SAMPLES = 1600;
  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  const RIGHT_AXIS = new THREE.Vector3(1, 0, 0);

  /* A cracked crisp shell breaks along faceted shard edges, not soft waves:
     a triangle wave gives each hole a few straight sides (the same formula
     runs in the tear shader, so the shader cut and the JS hit test agree). */
  const triWave = (x) => Math.abs((x - Math.floor(x)) - 0.5) * 2 - 0.5;
  const tearRagged = (t, ang) => t.r * (
    0.9 + 0.1 * triWave(ang * 0.6366 + t.phase) + 0.055 * triWave(ang * 1.114 - t.phase * 1.7)
    + 0.03 * Math.sin(ang * 13 + t.phase)
  );

  function tangentBasis(n) {
    const t = new THREE.Vector3();
    if (Math.abs(n.y) < 0.9) t.crossVectors(n, UP_AXIS).normalize();
    else t.crossVectors(n, RIGHT_AXIS).normalize();
    const b = new THREE.Vector3().crossVectors(n, t);
    return { t, b };
  }

  /* Tears are ellipses on the skin: `e` stretches the hole along the product's
     long axis (root-local unit vector `g`) so a bottle, can or carrot opens a
     tall oval window instead of a band wrapping around its narrow body.
     e = 1 is a plain disc. The same warp runs in the shader and in JS. */
  const TMP_REL = new THREE.Vector3();
  function tearRel(t, local, out) {
    out.set(local.x - t.p.x, local.y - t.p.y, local.z - t.p.z);
    if (t.e > 1.0001) {
      const along = out.x * t.g.x + out.y * t.g.y + out.z * t.g.z;
      const k = 1 / t.e - 1;
      out.x += k * along * t.g.x;
      out.y += k * along * t.g.y;
      out.z += k * along * t.g.z;
    }
    return out;
  }

  function insideTears(tears, local) {
    for (const t of tears) {
      const rel = tearRel(t, local, TMP_REL);
      const d = rel.length();
      if (d > t.r * 1.05) continue;
      const ang = Math.atan2(
        rel.x * t.b.x + rel.y * t.b.y + rel.z * t.b.z,
        rel.x * t.t.x + rel.y * t.t.y + rel.z * t.t.z,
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
        uni.uTearBasis.value[i].set(t.g.x, t.g.y, t.g.z, t.e);
      } else {
        uni.uTearDisc.value[i].set(0, 0, 0, 0);
        uni.uTearAxis.value[i].set(0, 0, 1, 0);
        uni.uTearBasis.value[i].set(1, 0, 0, 1);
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
      uTearBasis: { value: Array.from({ length: MAX_TEARS }, () => new THREE.Vector4(1, 0, 0, 1)) },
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
    p.tearMeshes = [];
    p.decorSet = new WeakSet();
    const warp = `vec4 bs = uTearBasis[i];
    rel += ((1.0 / bs.w) - 1.0) * dot(rel, bs.xyz) * bs.xyz;`;
    const raggedExpr = 'disc.w * (0.9 + 0.1 * tri(ang * 0.6366 + ph) + 0.055 * tri(ang * 1.114 - ph * 1.7) + 0.03 * sin(ang * 13.0 + ph))';
    const triFn = 'float tri(float x) { return abs(fract(x) - 0.5) * 2.0 - 0.5; }';
    p.shell.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      // seeds, leaves, stems and crust pearls are decorations: they are never
      // sliced by the tear shader; instead one falls off when a tear reaches it
      boxTmp.setFromObject(o);
      boxTmp.getSize(sizeTmp);
      if (sizeTmp.length() < maxDim * 0.4) {
        boxTmp.getCenter(decoCentre).applyMatrix4(uni.uTearInv.value);
        p.decor.push({ mesh: o, p: decoCentre.clone(), r: sizeTmp.length() * 0.5 });
        p.decorSet.add(o);
        return;
      }
      p.tearMeshes.push(o);
      const cloneOf = (src) => {
        const key = `${src.uuid}|big`;
        let mat = clones.get(key);
        if (mat) return mat;
        mat = src.clone();
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uTearInv = uni.uTearInv;
          shader.uniforms.uTearDisc = uni.uTearDisc;
          shader.uniforms.uTearAxis = uni.uTearAxis;
          shader.uniforms.uTearBasis = uni.uTearBasis;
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
uniform vec4 uTearBasis[${MAX_TEARS}];
uniform int uTearCount;
${triFn}`)
            .replace('#include <color_fragment>', `#include <color_fragment>
{
  // pale inner crisp layer showing in a thin band around every tear
  vec3 rp = (uTearInv * vec4(vTearWorld, 1.0)).xyz;
  float rim = 0.0;
  for (int i = 0; i < ${MAX_TEARS}; i++) {
    if (i >= uTearCount) break;
    vec4 disc = uTearDisc[i];
    vec3 rel = rp - disc.xyz;
    ${warp}
    if (dot(rel, rel) > disc.w * disc.w * 1.6) continue;
    vec3 nrm = normalize(uTearAxis[i].xyz);
    vec3 tng = abs(nrm.y) < 0.9 ? normalize(cross(nrm, vec3(0.0, 1.0, 0.0))) : normalize(cross(nrm, vec3(1.0, 0.0, 0.0)));
    vec3 bin = cross(nrm, tng);
    float ang = atan(dot(rel, bin), dot(rel, tng) + 1e-5);
    float ph = uTearAxis[i].w;
    float rr = ${raggedExpr};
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
    ${warp}
    if (dot(rel, rel) > disc.w * disc.w * 1.15) continue;
    vec3 nrm = normalize(uTearAxis[i].xyz);
    vec3 tng = abs(nrm.y) < 0.9 ? normalize(cross(nrm, vec3(0.0, 1.0, 0.0))) : normalize(cross(nrm, vec3(1.0, 0.0, 0.0)));
    vec3 bin = cross(nrm, tng);
    float ang = atan(dot(rel, bin), dot(rel, tng) + 1e-5);
    float ph = uTearAxis[i].w;
    float rr = ${raggedExpr};
    if (length(rel) < rr) discard;
  }
}`);
        };
        mat.customProgramCacheKey = () => 'crisp-tear-v2';
        mat.needsUpdate = true;
        clones.set(key, mat);
        return mat;
      };
      restore.push({ mesh: o, material: o.material });
      // some shells use a material array (e.g. a watermelon slice: rind + flesh faces)
      o.material = Array.isArray(o.material) ? o.material.map(cloneOf) : cloneOf(o.material);
    });
    p.tearUni = uni;
    p.tearMats = [...clones.values()];
    p.tearRestore = restore;
    p.root.updateWorldMatrix(true, true);
    uni.uTearInv.value.copy(p.root.matrixWorld).invert();
    return uni;
  }

  /* How much crisp skin is left is measured, not guessed: the tearable shell
     surface is sampled with TEAR_SAMPLES area-weighted points, and a skin
     share counts as gone only when a tear actually covers it. `crisp` is the
     share of points still covered by skin, so the HUD readout matches what is
     still visible (and can be bitten off) until nothing is left. */
  function buildSamples(p) {
    if (p.samples) return p.samples;
    p.root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(p.root.matrixWorld).invert();
    const mat = new THREE.Matrix4();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), ac = new THREE.Vector3();
    const tris = [];
    let total = 0;
    for (const o of p.tearMeshes || []) {
      const pos = o.geometry && o.geometry.getAttribute('position');
      if (!pos) continue;
      mat.multiplyMatrices(inv, o.matrixWorld);
      const idx = o.geometry.index;
      const count = idx ? idx.count : pos.count;
      for (let k = 0; k + 2 < count; k += 3) {
        a.fromBufferAttribute(pos, idx ? idx.getX(k) : k).applyMatrix4(mat);
        b.fromBufferAttribute(pos, idx ? idx.getX(k + 1) : k + 1).applyMatrix4(mat);
        c.fromBufferAttribute(pos, idx ? idx.getX(k + 2) : k + 2).applyMatrix4(mat);
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        const area = ab.cross(ac).length() * 0.5;
        if (area < 1e-10) continue;
        total += area;
        tris.push({ a: a.clone(), b: b.clone(), c: c.clone(), acc: total });
      }
    }
    const samples = new Float32Array(TEAR_SAMPLES * 3);
    if (tris.length && total > 0) {
      let seed = (0x9e3779b1 ^ ((p.index + 1) * 2654435761)) >>> 0;
      const rnd = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < TEAR_SAMPLES; i++) {
        const target = rnd() * total;
        let lo = 0, hi = tris.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (tris[mid].acc < target) lo = mid + 1; else hi = mid;
        }
        const tr = tris[lo];
        let u = rnd(), v = rnd();
        if (u + v > 1) { u = 1 - u; v = 1 - v; }
        samples[i * 3] = tr.a.x + (tr.b.x - tr.a.x) * u + (tr.c.x - tr.a.x) * v;
        samples[i * 3 + 1] = tr.a.y + (tr.b.y - tr.a.y) * u + (tr.c.y - tr.a.y) * v;
        samples[i * 3 + 2] = tr.a.z + (tr.b.z - tr.a.z) * u + (tr.c.z - tr.a.z) * v;
      }
    }
    p.shellArea = total;
    p.samples = samples;
    return samples;
  }

  const COV_P = new THREE.Vector3();
  function updateCoverage(p) {
    const samples = buildSamples(p);
    const tears = p.tears || [];
    let left = 0;
    if (!tears.length) {
      left = TEAR_SAMPLES;
    } else {
      for (let i = 0; i < TEAR_SAMPLES; i++) {
        COV_P.set(samples[i * 3], samples[i * 3 + 1], samples[i * 3 + 2]);
        if (!insideTears(tears, COV_P)) left++;
      }
    }
    const remaining = left / TEAR_SAMPLES;
    p.openedArea = clamp(1 - remaining, 0, 1);
    p.remaining = remaining;
    if (remaining <= 0.01) {
      p.crisp = 0;
      p.state = 'broken';
      // anything still hanging on the last skin falls off with it
      if (p.decor) {
        for (const d of p.decor) {
          if (!d.mesh.visible) continue;
          d.mesh.visible = false;
          p.detached.push({ p: d.p.clone(), size: d.r });
        }
      }
      return;
    }
    p.crisp = clamp(100 * remaining, 1, 100);
    p.state = !tears.length ? 'intact'
      : p.crisp <= TOSS_AT ? 'broken'
        : remaining > 0.55 ? 'cracked' : 'critical';
  }

  /* ---------- Matte soft-clay layer: kneading parts it and the flow oozes out */
  const MAX_CLAY_HOLES = 16;
  const clayRagged = (t, ang) => t.r * (
    0.9 + 0.09 * triWave(ang * 0.6366 + t.phase) + 0.05 * triWave(ang * 1.114 - t.phase * 1.9)
  );

  function insideClayHoles(p, local) {
    const holes = p.clayHoles;
    if (!holes || !holes.length) return false;
    for (const t of holes) {
      const dx = local.x - t.p.x, dy = local.y - t.p.y, dz = local.z - t.p.z;
      // elongated openings (folded-in filling bands) are ovals along `g`
      let rx = dx, ry = dy, rz = dz;
      if (t.e > 1.0001) {
        const al = dx * t.g.x + dy * t.g.y + dz * t.g.z;
        const kk = 1 / t.e - 1;
        rx += kk * al * t.g.x;
        ry += kk * al * t.g.y;
        rz += kk * al * t.g.z;
      }
      const d = Math.hypot(rx, ry, rz);
      if (d > t.r * 1.08) continue;
      const ang = Math.atan2(rx * t.b.x + ry * t.b.y + rz * t.b.z, rx * t.t.x + ry * t.t.y + rz * t.t.z);
      if (d < clayRagged(t, ang)) return true;
    }
    return false;
  }

  function pushClayUniform(p) {
    const uni = p.clayUni;
    if (!uni) return;
    uni.uClayCount.value = p.clayHoles.length;
    for (let i = 0; i < MAX_CLAY_HOLES; i++) {
      const t = p.clayHoles[i];
      if (t) {
        uni.uClayDisc.value[i].set(t.p.x, t.p.y, t.p.z, t.r);
        uni.uClayAxis.value[i].set(t.n.x, t.n.y, t.n.z, t.phase);
        uni.uClayBasis.value[i].set(t.g.x, t.g.y, t.g.z, t.e);
      } else {
        uni.uClayDisc.value[i].set(0, 0, 0, 0);
        uni.uClayAxis.value[i].set(0, 0, 1, 0);
        uni.uClayBasis.value[i].set(1, 0, 0, 1);
      }
    }
  }

  /* Clone the clay materials for one placement and inject a soft parting cut:
     kneading deep enough parts the clay like thumbed plasticine and the glossy
     flowing filling underneath shows through. */
  function ensureClayUniforms(p) {
    if (p.clayUni || !p.clay) return p.clayUni;
    const uni = {
      uClayInv: { value: new THREE.Matrix4() },
      uClayDisc: { value: Array.from({ length: MAX_CLAY_HOLES }, () => new THREE.Vector4(0, 0, 0, 0)) },
      uClayAxis: { value: Array.from({ length: MAX_CLAY_HOLES }, () => new THREE.Vector4(0, 0, 1, 0)) },
      uClayBasis: { value: Array.from({ length: MAX_CLAY_HOLES }, () => new THREE.Vector4(1, 0, 0, 1)) },
      uClayCount: { value: 0 },
    };
    const clones = new Map();
    const restore = [];
    p.root.updateWorldMatrix(true, true);
    uni.uClayInv.value.copy(p.root.matrixWorld).invert();
    p.clay.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const src = o.material;
      let mat = clones.get(src.uuid);
      if (!mat) {
        mat = src.clone();
        mat.userData.baseColor = mat.color.clone();
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uClayInv = uni.uClayInv;
          shader.uniforms.uClayDisc = uni.uClayDisc;
          shader.uniforms.uClayAxis = uni.uClayAxis;
          shader.uniforms.uClayBasis = uni.uClayBasis;
          shader.uniforms.uClayCount = uni.uClayCount;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vClayWorld;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClayWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
varying vec3 vClayWorld;
uniform mat4 uClayInv;
uniform vec4 uClayDisc[${MAX_CLAY_HOLES}];
uniform vec4 uClayAxis[${MAX_CLAY_HOLES}];
uniform vec4 uClayBasis[${MAX_CLAY_HOLES}];
uniform int uClayCount;
float tri(float x) { return abs(fract(x) - 0.5) * 2.0 - 0.5; }`)
            .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{
  vec3 cp = (uClayInv * vec4(vClayWorld, 1.0)).xyz;
  for (int i = 0; i < ${MAX_CLAY_HOLES}; i++) {
    if (i >= uClayCount) break;
    vec4 disc = uClayDisc[i];
    vec3 rel = cp - disc.xyz;
    vec4 bs = uClayBasis[i];
    rel += ((1.0 / bs.w) - 1.0) * dot(rel, bs.xyz) * bs.xyz;
    if (dot(rel, rel) > disc.w * disc.w * 1.15) continue;
    vec3 nrm = normalize(uClayAxis[i].xyz);
    vec3 tng = abs(nrm.y) < 0.9 ? normalize(cross(nrm, vec3(0.0, 1.0, 0.0))) : normalize(cross(nrm, vec3(1.0, 0.0, 0.0)));
    vec3 bin = cross(nrm, tng);
    float ang = atan(dot(rel, bin), dot(rel, tng) + 1e-5);
    float ph = uClayAxis[i].w;
    float rr = disc.w * (0.9 + 0.09 * tri(ang * 0.6366 + ph) + 0.05 * tri(ang * 1.114 - ph * 1.9));
    if (length(rel) < rr) discard;
  }
}`);
        };
        mat.customProgramCacheKey = () => 'clay-open-v1';
        mat.needsUpdate = true;
        clones.set(src.uuid, mat);
      }
      restore.push({ mesh: o, material: src });
      o.material = mat;
    });
    p.clayUni = uni;
    p.clayMats = [...clones.values()];
    p.clayRestore = restore;
    applyOil(p);
    return uni;
  }

  /* Box estimate of how far the flowing core sits behind the clay in
     direction `n`; used as a fallback when the flow raycast finds nothing. */
  function clayGapAt(p, n) {
    const clayB = p.coreBox, flowB = p.flowBox;
    if (!clayB || !flowB) return 0.01;
    return Math.max(0.003,
      Math.abs(n.x) * (clayB.half.x - flowB.half.x)
      + Math.abs(n.y) * (clayB.half.y - flowB.half.y)
      + Math.abs(n.z) * (clayB.half.z - flowB.half.z)
      - n.dot(flowB.off.clone().sub(clayB.off)));
  }

  /* How far the flowing centre actually sits behind the clay surface at a
     spot. Measured by raycasting the (already bulged/dented) flow itself, so
     the opening and its plug are sized to the real layers at that point. */
  const flowRay = new THREE.Raycaster();
  const flowInv = new THREE.Matrix4();
  function flowDepthAt(p, local, n) {
    if (!p.core) return clayGapAt(p, n);
    p.root.updateWorldMatrix(true, true);
    const oW = local.clone().addScaledVector(n, 0.004).applyMatrix4(p.root.matrixWorld);
    const dW = n.clone().negate().transformDirection(p.root.matrixWorld).normalize();
    flowRay.set(oW, dW);
    flowRay.near = 0;
    flowRay.far = 0.8;
    const hits = flowRay.intersectObject(p.core, true);
    if (hits.length) {
      flowInv.copy(p.root.matrixWorld).invert();
      const d = hits[0].point.clone().applyMatrix4(flowInv).sub(local).dot(n);
      if (d > 0.003) return d;
    }
    return clayGapAt(p, n);
  }

  /* Part the clay at a thumbed spot; `frac` is how much of the local flow
     depth the opening takes (0.3 at first parting → 0.52 fully kneaded).
     Returns { hole, fresh, grew }. */
  function addClayOpening(p, local, normal, frac, now, opt = null) {
    if (!p.clay) return null;
    ensureSoftBody(p);
    ensureClayUniforms(p);
    if (!p.clayHoles) p.clayHoles = [];
    const n = normal.clone().normalize();
    const centre = local.clone();
    const elong = opt && opt.e > 1.05 ? opt.e : 1;
    // the hole is sized to the real flow depth under this spot, but never so
    // wide that it could look past the narrow flow of a tall cup or bottle,
    // and never thicker than the clay itself
    const depth = flowDepthAt(p, centre, n);
    const fb = p.flowBox;
    const minF = fb ? Math.min(fb.half.x, fb.half.z) : depth;
    const rCap = Math.max(0.004, Math.min(0.62 * minF, depth * 1.5));
    const growK = clamp((frac - 0.3) / 0.22, 0, 1);
    let radius = Math.min(rCap, Math.max(depth * frac, rCap * (0.5 + 0.5 * growK)));
    // an elongated opening (a folded-in band of filling) may not reach past
    // the flow's silhouette at its ends
    if (elong > 1.05) radius = Math.min(radius, (0.92 * minF) / elong);
    // grow a nearby opening instead of piling holes on top of each other
    // (elongated bands are always their own opening)
    let near = null, best = Infinity;
    if (elong <= 1.05) {
      for (const q of p.clayHoles) {
        const d = q.p.distanceTo(centre);
        if (d < q.r * 0.9 + radius && d < best) { best = d; near = q; }
      }
    }
    let T = near, fresh = false, grew = false;
    if (near) {
      if (radius > near.r * 1.06) {
        near.r = Math.min(radius, near.r * 1.5 + 0.002);
        grew = true;
      }
    } else if (p.clayHoles.length >= MAX_CLAY_HOLES) {
      let bd = Infinity;
      for (const q of p.clayHoles) {
        const d = q.p.distanceToSquared(centre);
        if (d < bd) { bd = d; T = q; }
      }
      if (radius > T.r * 1.06) {
        T.r = Math.min(radius, T.r * 1.4 + 0.001);
        grew = true;
      }
    } else {
      const { t, b } = tangentBasis(n);
      let g = t;
      if (elong > 1.05) {
        // project the band direction into the opening's tangent plane
        g = opt.g.clone().addScaledVector(n, -opt.g.dot(n));
        if (g.lengthSq() < 1e-8) g = t;
        g.normalize();
      }
      T = { p: centre.clone(), n, t, b, r: radius, phase: p.hits * 1.3 + p.index * 0.7, restDepth: depth, bulge: null, g, e: elong };
      p.clayHoles.push(T);
      fresh = true;
      grew = true;
    }
    p.clay.visible = true;
    p.core.visible = true;
    if (!grew) return { hole: T, fresh, grew };
    pushClayUniform(p);
    if (fresh) {
      // oil seeps out around the freshly parted clay
      addOil(p, T.e > 1.05 ? 0.03 : 0.07);
      const smears = T.e > 1.05 ? (opt && opt.smear ? 1 : 0) : 1 + (Math.random() < 0.5 ? 1 : 0);
      if (smears) smearAround(p, T.p, n, T.r, smears);
    }
    // The glossy flow wells up into the parted clay as one soft plug per
    // opening. Its lift is an absolute target measured from the rest depth
    // taken when the opening first appeared, so growing the opening just tops
    // the same plug up: a touch below the clay surface when first parted,
    // crowning it flush as the knead deepens.
    const d0 = T.restDepth || depth;
    const sigma = Math.max(T.r * (1.2 + 0.3 * (T.e - 1)), 0.008);
    const amp = d0 * (0.9 + 0.1 * growK) + T.r * 0.1;
    if (!p.bulges) p.bulges = [];
    if (T.bulge) {
      T.bulge.p.copy(T.p).addScaledVector(n, -d0);
      T.bulge.n.copy(n);
      T.bulge.sigma = sigma;
      T.bulge.amp = amp;
      T.bulge.t0 = now;
    } else {
      T.bulge = {
        p: T.p.clone().addScaledVector(n, -d0), n, sigma, amp, t0: now,
        e: 1, g: new THREE.Vector3(0, 1, 0), target: 'flow',
      };
      p.bulges.push(T.bulge);
    }
    while (p.bulges.length > 40) {
      const old = p.bulges.shift();
      for (const q of p.clayHoles) if (q.bulge === old) q.bulge = null;
    }
    return { hole: T, fresh, grew };
  }

  /* ---------- Soft filling body (local bulge through tears + kneading dent) */
  const softBodies = new WeakMap();

  /* Register a group of meshes (clay, flow, stuck shards, oil smears) as part
     of the soft body: each mesh gets its own geometry copy and a rest pose in
     root-local space, so every field (bulge / dent / roll) moves them together.
     Later additions (shards and smears appear as the shell breaks) reuse it. */
  const softRootInv = new THREE.Matrix4();
  function registerSoftRecords(p, group, layer) {
    const sb = softBodies.get(p);
    if (!sb || !group) return;
    p.root.updateWorldMatrix(true, true);
    softRootInv.copy(p.root.matrixWorld).invert();
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.getAttribute('position')) return;
      if (sb.meshes.some((r) => r.mesh === o)) return;
      const orig = o.geometry;
      const geo = orig.clone();
      o.geometry = geo;
      const pos = geo.getAttribute('position');
      const rel = new THREE.Matrix4().multiplyMatrices(softRootInv, o.matrixWorld);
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
      sb.meshes.push({ mesh: o, orig, geo, pos, baseRoot, invRel, count: pos.count, layer });
    });
  }

  function ensureSoftBody(p) {
    const had = softBodies.get(p);
    if (had) return had;
    p.root.updateWorldMatrix(true, true);
    const rootInv = new THREE.Matrix4().copy(p.root.matrixWorld).invert();
    const boxOf = (group) => {
      const b = new THREE.Box3();
      const m4 = new THREE.Matrix4();
      const gb = new THREE.Box3();
      group.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        m4.multiplyMatrices(rootInv, o.matrixWorld);
        gb.copy(o.geometry.boundingBox).applyMatrix4(m4);
        b.union(gb);
      });
      return b;
    };
    if (!p.coreBox) {
      // measured through rootInv × mesh so the boxes are pose independent
      // (a press lands while the product is still squashed by the charge)
      const sbBox = boxOf(p.shell);
      const clayGroup = p.clay || p.core;
      const clBox = boxOf(clayGroup);
      const flBox = boxOf(p.core);
      const sc = sbBox.getCenter(new THREE.Vector3());
      const clc = clBox.getCenter(new THREE.Vector3());
      const flc = flBox.getCenter(new THREE.Vector3());
      const cls = clBox.getSize(new THREE.Vector3());
      const fls = flBox.getSize(new THREE.Vector3());
      // coreBox = the layer right under the shell (matte clay); flowBox = the innermost filling
      p.coreBox = { half: cls.multiplyScalar(0.5), off: clc.clone().sub(sc) };
      p.flowBox = { half: fls.multiplyScalar(0.5), off: flc.clone().sub(sc) };
    }
    const sb = { meshes: [] };
    softBodies.set(p, sb);
    registerSoftRecords(p, p.clay, 'clay');
    registerSoftRecords(p, p.core, 'flow');
    return sb;
  }

  const sstep = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function applySoftField(p, now) {
    const sb = softBodies.get(p);
    if (!sb) return;
    const k = p.knead;
    const tears = p.bulges || [];
    const kneadOn = !!k && (Math.abs(k.depth) > 2e-5 || Math.abs(k.vel) > 1e-4);
    const roll = p.roll || null;
    const rollOn = !!roll && roll.amt > 0.002;
    if (!tears.length && !kneadOn && !rollOn) return;
    for (const b of tears) {
      const age = (now - b.t0) / 1000;
      b._g = age >= 0.8 ? 1 : Math.max(0, 1 - Math.exp(-age * 18) * Math.cos(age * 20));
    }
    // roll constants hoisted out of the vertex loop
    const rc = rollOn ? roll.c : null, ra = rollOn ? roll.a : null;
    const ru = rollOn ? roll.u : null, rw2 = rollOn ? roll.w : null;
    const Rsw = rollOn ? roll.Rsw : 0, Rsw2 = Rsw * Rsw;
    const kLambda = rollOn ? TAU / roll.lambda : 0;
    const tipS2 = rollOn ? 2 * (0.17 * Rsw) * (0.17 * Rsw) : 1;
    const rollAmp = rollOn ? roll.A * roll.amt : 0;
    const rollTw = rollOn ? roll.twist : 0;
    for (const rec of sb.meshes) {
      const arr = rec.pos.array;
      const br = rec.baseRoot;
      const ie = rec.invRel.elements;
      const flowLayer = rec.layer === 'flow';
      for (let i = 0; i < rec.count; i++) {
        const x = br[i * 3], y = br[i * 3 + 1], z = br[i * 3 + 2];
        let dx = 0, dy = 0, dz = 0;
        for (let j = 0; j < tears.length; j++) {
          const b = tears[j];
          // flow-targeted bulges only move the filling; clay bulges mostly move the clay
          const bw = b.target === 'flow' ? (flowLayer ? 1.0 : 0) : (flowLayer ? 0.4 : 1);
          if (bw === 0) continue;
          let ex = x - b.p.x, ey = y - b.p.y, ez = z - b.p.z;
          if (b.e > 1.0001) {
            const along = ex * b.g.x + ey * b.g.y + ez * b.g.z;
            const kk = 1 / b.e - 1;
            ex += kk * along * b.g.x;
            ey += kk * along * b.g.y;
            ez += kk * along * b.g.z;
          }
          const d2 = ex * ex + ey * ey + ez * ez;
          const s2 = b.sigma * b.sigma;
          if (d2 > s2 * 7.5) continue;
          const w = Math.exp(-d2 / (2 * s2)) * b.amp * b._g * bw;
          dx += b.n.x * w;
          dy += b.n.y * w;
          dz += b.n.z * w;
        }
        if (rollOn) {
          // rolled filling: a spiral ridge winds around the pressed side and
          // rises into a tip (泥尖) at its centre; the flow follows the clay
          const ex = x - rc.x, ey = y - rc.y, ez = z - rc.z;
          const h = ex * ra.x + ey * ra.y + ez * ra.z;
          const rx = ex - ra.x * h, ry = ey - ra.y * h, rz = ez - ra.z * h;
          const rho2 = rx * rx + ry * ry + rz * rz;
          if (rho2 < Rsw2) {
            const hf = sstep(h / (0.5 * roll.R));
            if (hf > 0.001) {
              const rho = Math.sqrt(rho2);
              const rn = rho / Rsw;
              const win = Math.pow(1 - rn * rn, 0.85) * hf;
              let ridge = 0;
              if (rho > 1e-5) {
                const ct = (rx * ru.x + ry * ru.y + rz * ru.z) / rho;
                const st = (rx * rw2.x + ry * rw2.y + rz * rw2.z) / rho;
                const ph = Math.atan2(st, ct) - kLambda * rho + rollTw;
                ridge = Math.pow(0.5 + 0.5 * Math.cos(ph), 2.2) * sstep(rho / (0.2 * Rsw));
              }
              const tip = 1.45 * Math.exp(-rho2 / tipS2) * sstep(h / (0.55 * roll.R));
              // ridge crests rise, the valleys between them sink a little, and
              // the centre swells into the tip (泥尖)
              const lift = rollAmp * (flowLayer ? 0.93 : 1) * (win * (0.86 * ridge - 0.12 * (1 - ridge)) + tip);
              dx += ra.x * lift;
              dy += ra.y * lift;
              dz += ra.z * lift;
              // winding: the middle turns around the axis more than the rim,
              // so the surface (and the shards and oil on it) visibly swirls
              const tw = rollTw * 0.32 * (1 - rn) * (1 - rn);
              if (tw > 0.002) {
                const cs = Math.cos(tw) - 1, sn = Math.sin(tw);
                // a × r  (a is unit, r ⟂ a)
                const cx2 = ra.y * rz - ra.z * ry;
                const cy2 = ra.z * rx - ra.x * rz;
                const cz2 = ra.x * ry - ra.y * rx;
                dx += rx * cs + cx2 * sn;
                dy += ry * cs + cy2 * sn;
                dz += rz * cs + cz2 * sn;
              }
            }
          }
        }
        // The kneading dent is aimed at the already-bulged / already-rolled
        // position (k.p is a point on the deformed surface the finger touched),
        // so poking the tip of a rolled swirl dents exactly where you press.
        if (kneadOn) {
          const dentW = flowLayer ? (k.onFlow ? 1.0 : 0.42) : 1;
          const ex = x + dx - k.p.x, ey = y + dy - k.p.y, ez = z + dz - k.p.z;
          const d2 = ex * ex + ey * ey + ez * ez;
          const s2 = k.sigma * k.sigma;
          if (d2 < s2 * 8) {
            const w = Math.exp(-d2 / (2 * s2)) * dentW;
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
      // re-shade the deformed surface so dents, bulges and the rolled swirl
      // catch the light instead of keeping the rest-pose normals
      rec.geo.computeVertexNormals();
    }
  }

  function updateSoftBodies(dt, now) {
    for (const p of placements) {
      const k = p.knead;
      const roll = p.roll;
      if (!k && !(p.bulges && p.bulges.length) && !roll) continue;
      if (k) {
        const acc = (k.target - k.depth) * k.K - k.vel * k.C;
        k.vel += acc * dt;
        k.depth += k.vel * dt;
        if (k.target === 0 && Math.abs(k.depth) < 0.0003 && Math.abs(k.vel) < 0.006) {
          k.depth = 0;
          k.vel = 0;
        }
      }
      let rollDirty = false;
      if (roll) {
        // the rolled shape eases in as the finger circles, so it visibly winds up
        const d = roll.target - roll.amt;
        if (Math.abs(d) > 0.0006) {
          roll.amt += d * Math.min(1, dt * 7.5);
          rollDirty = true;
        } else if (roll.amt !== roll.target) {
          roll.amt = roll.target;
          rollDirty = true;
        }
        const tw = roll.amt * 2.6;
        if (tw !== roll.twist) {
          roll.twist = tw;
          rollDirty = true;
        }
      }
      const growing = p.bulges && p.bulges.some((b) => now - b.t0 < 820);
      if (k || growing || rollDirty) applySoftField(p, now);
    }
  }

  /* ---------- Broken-shell shards: crisp flakes left stuck on the soft insides ----------
     Like the reference salted-egg toy, a cracked shell does not vanish: it
     breaks into faceted flakes that cling to the clay (and stay stuck there
     after the rest of the skin is peeled), moving with the soft body. */
  const MAX_SHARDS = 30;
  const MAX_SMEARS = 18;
  const shardMatCache = new Map();

  function makeShardGeometry(rnd) {
    const sides = 3 + Math.floor(rnd() * 3); // 3..5 straight edges
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU + (rnd() - 0.5) * 0.7;
      const rr = 0.62 + rnd() * 0.48;
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    // fan around a slightly bent centre: facets catch the light differently
    const bend = 0.12 + rnd() * 0.22;
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const a = pts[i], b = pts[(i + 1) % sides];
      verts.push(0, 0, bend, a[0], a[1], 0, b[0], b[1], 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function makeSplatGeometry(rnd, sides = 9) {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU + (rnd() - 0.5) * 0.35;
      const rr = 0.76 + rnd() * 0.36;
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    const verts = [0, 0, 0.03];
    const norms = [0, 0, 1];
    for (let i = 0; i < sides; i++) {
      const a = pts[i], b = pts[(i + 1) % sides];
      verts.push(a[0], a[1], 0, b[0], b[1], 0);
      norms.push(0, 0, 1, 0, 0, 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    return geo;
  }

  /* The flakes wear the product's own shell colour (the biggest skin mesh). */
  function shellColorOf(p) {
    if (p.shardHex) return p.shardHex;
    let hex = '#e8c9a0';
    let best = 0;
    const tb = new THREE.Box3(), ts = new THREE.Vector3();
    p.shell.updateWorldMatrix(true, true);
    p.shell.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mat || !mat.color) return;
      tb.setFromObject(o).getSize(ts);
      const s = ts.length();
      if (s > best) { best = s; hex = '#' + mat.color.getHexString(); }
    });
    p.shardHex = hex;
    return hex;
  }

  function shardMat(hex) {
    let m = shardMatCache.get(hex);
    if (!m) {
      m = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.07),
        roughness: 0.56, metalness: 0, clearcoat: 0.16, clearcoatRoughness: 0.5,
        flatShading: true, side: THREE.DoubleSide,
      });
      shardMatCache.set(hex, m);
    }
    return m;
  }

  /* Glossy, slightly see-through oil / filling material for smears and puddles. */
  const oilMats = new Map();
  function oilMat(hex) {
    let m = oilMats.get(hex);
    if (!m) {
      m = new THREE.MeshPhysicalMaterial({
        color: hex, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
        transparent: true, opacity: 0.86, depthWrite: false, envMapIntensity: 1.4,
        side: THREE.DoubleSide,
      });
      oilMats.set(hex, m);
    }
    return m;
  }

  /* Flakes stuck around a fresh tear, sitting on the clay that swells into it. */
  function spawnShards(p, local, n, t, b, radius, gap) {
    if (!p.clay) return 0;
    ensureSoftBody(p);
    const ch = p.coreBox.half;
    const Rc = Math.max(0.012, ((ch.x + ch.y + ch.z) / 3) * 0.92);
    if (!p.shardGroup) {
      p.shardGroup = new THREE.Group();
      p.shardGroup.name = 'squishy_shards';
      p.root.add(p.shardGroup);
      p.shardCount = 0;
    }
    if (p.shardCount >= MAX_SHARDS) return 0;
    const mat = shardMat(shellColorOf(p));
    const sigma = Math.max(radius * 0.8, 0.01);
    const want = 2 + Math.floor(Math.random() * 2);
    const qBasis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, b, n));
    const axis = new THREE.Vector3();
    const qTilt = new THREE.Quaternion();
    let made = 0;
    for (let i = 0; i < want && p.shardCount < MAX_SHARDS; i++) {
      const d = radius * (0.28 + Math.random() * 0.52);
      const ang = Math.random() * TAU;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const tx = t.x * ca + b.x * sa, ty = t.y * ca + b.y * sa, tz = t.z * ca + b.z * sa;
      const w = Math.exp(-(d * d) / (2 * sigma * sigma));
      const hgt = gap * (0.55 * w - 1) - (d * d) / (2 * Rc) + 0.0045 + Math.random() * 0.002;
      const mesh = new THREE.Mesh(makeShardGeometry(Math.random), mat);
      mesh.position.set(
        local.x + tx * d + n.x * hgt,
        local.y + ty * d + n.y * hgt,
        local.z + tz * d + n.z * hgt,
      );
      // lay the flake in the tear's tangent plane, then tip it like a lifted shard
      const a2 = Math.random() * TAU;
      axis.set(t.x * Math.cos(a2) + b.x * Math.sin(a2), t.y * Math.cos(a2) + b.y * Math.sin(a2), t.z * Math.cos(a2) + b.z * Math.sin(a2)).normalize();
      qTilt.setFromAxisAngle(axis, (Math.random() - 0.3) * 0.95);
      mesh.quaternion.copy(qTilt).multiply(qBasis);
      const s = radius * (0.15 + Math.random() * 0.17);
      mesh.scale.set(s * (0.8 + Math.random() * 0.5), s * (0.55 + Math.random() * 0.5), s);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 1;
      p.shardGroup.add(mesh);
      p.shardCount++;
      made++;
    }
    if (made) registerSoftRecords(p, p.shardGroup, 'clay');
    return made;
  }

  /* ---------- Oiliness: the more the filling is worked, the glossier it gets ---------- */
  function applyOil(p) {
    const o = clamp(p.oil || 0, 0, 1);
    if (!p.clayMats) return;
    for (const m of p.clayMats) {
      // dewy plasticine rather than mirror: glossy enough to read as oily
      m.roughness = 0.82 - 0.24 * o;
      m.clearcoat = 0.03 + 0.3 * o;
      m.clearcoatRoughness = 0.55 - 0.24 * o;
      m.envMapIntensity = 0.74 + 0.2 * o;
      if (m.userData.baseColor) m.color.copy(m.userData.baseColor).multiplyScalar(1 - 0.13 * o);
    }
  }

  function addOil(p, amount) {
    if (!p.clay) return;
    const before = p.oil || 0;
    p.oil = clamp(before + amount, 0, 1);
    if (p.oil !== before) applyOil(p);
  }

  function smearRadius(p) {
    const ch = p.coreBox ? p.coreBox.half : null;
    return ch ? Math.max(0.02, (ch.x + ch.y + ch.z) / 3 * 0.9) : 0.05;
  }

  /* One glossy oil patch on the clay, `d` away from `centre` along the
     tangent plane and tilted to follow the body's curvature. */
  function spawnOilSmear(p, centre, n, d, ang, size, hex) {
    if (!p.clay) return null;
    ensureSoftBody(p);
    if (!p.smearGroup) {
      p.smearGroup = new THREE.Group();
      p.smearGroup.name = 'squishy_oil';
      p.root.add(p.smearGroup);
      p.smearCount = 0;
    }
    if (p.smearCount >= MAX_SMEARS) return null;
    const fx = SQUISH_FX[p.def.id] || FALLBACK_FX;
    const { t, b } = tangentBasis(n);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const dir = new THREE.Vector3(t.x * ca + b.x * sa, t.y * ca + b.y * sa, t.z * ca + b.z * sa);
    const side = new THREE.Vector3().crossVectors(n, dir).normalize();
    const Reff = smearRadius(p);
    const drop = (d * d) / (2 * Reff);
    const qBasis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, b, n));
    const qTilt = new THREE.Quaternion().setFromAxisAngle(side, Math.atan2(d, Reff));
    const mesh = new THREE.Mesh(makeSplatGeometry(Math.random), oilMat(hex || fx.color));
    mesh.quaternion.copy(qTilt).multiply(qBasis);
    mesh.position.copy(centre).addScaledVector(dir, d).addScaledVector(n, 0.0038 - drop);
    mesh.scale.set(size, size * (0.72 + Math.random() * 0.36), size);
    mesh.rotateZ(Math.random() * TAU);
    mesh.renderOrder = 2;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    p.smearGroup.add(mesh);
    p.smearCount++;
    registerSoftRecords(p, p.smearGroup, 'clay');
    return mesh;
  }

  function smearAround(p, centre, n, r0, count = 1, hex = null) {
    let made = 0;
    for (let i = 0; i < count; i++) {
      const size = Math.max(0.0052, r0 * (0.85 + Math.random() * 0.55));
      const d = r0 * (1.05 + Math.random() * 0.9) + size * 0.35;
      if (spawnOilSmear(p, centre, n, d, Math.random() * TAU, size, hex)) made++;
    }
    return made;
  }

  /* ---------- Oil puddles: thick drops land on the floor and spread ---------- */
  const puddlePool = [];
  const puddleGeos = [];
  let puddleNext = 0;
  let puddleTotal = 0;
  function initPuddles() {
    for (let i = 0; i < 3; i++) puddleGeos.push(makeSplatGeometry(Math.random, 10));
    for (let i = 0; i < 22; i++) {
      const mesh = new THREE.Mesh(puddleGeos[i % 3], oilMat('#ffb347'));
      mesh.visible = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 1;
      scene.add(mesh);
      puddlePool.push({ mesh, life: 0, age: 0, size: 0.04, aspect: 1 });
    }
  }
  initPuddles();

  function addPuddle(x, z, size, hex) {
    const mat = oilMat(hex);
    for (const q of puddlePool) {
      if (!q.mesh.visible || q.mesh.material !== mat) continue;
      const dx = q.mesh.position.x - x, dz = q.mesh.position.z - z;
      if (Math.hypot(dx, dz) < q.size * 1.05) {
        // a drop landing in an existing puddle just makes it spread
        q.size = Math.min(0.17, q.size * 1.05 + 0.004);
        q.mesh.scale.set(q.size, q.size * q.aspect, 1);
        q.mesh.position.x += (x - q.mesh.position.x) * 0.15;
        q.mesh.position.z += (z - q.mesh.position.z) * 0.15;
        q.age = 0;
        q.life = Math.max(q.life, 30);
        return q;
      }
    }
    const q = puddlePool[puddleNext++ % puddlePool.length];
    puddleTotal += 1;
    q.mesh.material = mat;
    q.mesh.visible = true;
    q.mesh.position.set(x, 0.4415 + (puddleNext % 9) * 0.0002, z);
    q.size = Math.max(0.018, Math.min(0.1, size));
    q.aspect = 0.72 + Math.random() * 0.42;
    q.life = 26 + Math.random() * 9;
    q.age = 0;
    q.mesh.rotation.set(-Math.PI / 2, 0, Math.random() * TAU);
    q.mesh.scale.set(q.size, q.size * q.aspect, 1);
    return q;
  }

  function updatePuddles(dt) {
    for (const q of puddlePool) {
      if (!q.mesh.visible) continue;
      q.age += dt;
      const left = q.life - q.age;
      if (left <= 0) {
        q.mesh.visible = false;
        continue;
      }
      const k = left < 3 ? 0.3 + 0.7 * (left / 3) : 1; // shrinks away at the end
      q.mesh.scale.set(q.size * k, q.size * q.aspect * k, 1);
    }
  }

  /* ---------- Circle-to-roll: the reference toy's signature move ----------
     With the crisp shell gone, drawing circles over the soft body rolls the
     filling up: a spiral ridge winds around the pressed side and ends in a
     raised tip (泥尖), the flow is folded in along the spiral, and the rolled
     dough gets softer so poking the tip leaves a slow dent. */
  const ROLL_TURNS = 1.5; // finger circles needed to roll it fully
  const ROLL_SEAMS = [0.42, 0.66, 0.88];

  function wrapAngle(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
  }

  function softCentre(p) {
    const m = measurements.get(p.id);
    return m.center.clone().add(p.coreBox.off);
  }

  function ensureRoll(p, local) {
    if (p.roll) return p.roll;
    ensureSoftBody(p);
    const c = softCentre(p);
    const a = local.clone().sub(c);
    if (a.lengthSq() < 1e-8) a.set(0, 0, 1);
    a.normalize();
    const { t: u, b: w } = tangentBasis(a);
    const ch = p.coreBox.half;
    const ext = (d) => 1 / Math.sqrt((d.x / ch.x) ** 2 + (d.y / ch.y) ** 2 + (d.z / ch.z) ** 2);
    const R = ext(a);
    const Rl = Math.min(ext(u), ext(w));
    p.roll = {
      c, a, u, w, R, Rl, Rsw: Rl * 0.9, A: R * 0.56,
      lambda: Rl * 0.68, amt: 0, target: 0, twist: 0, seams: 0, dirty: true,
      ax: 0, ay: 0, an: 0,
    };
    return p.roll;
  }

  /* Aim the swirl under the middle of the circling finger (the centroid of
     the stroke) instead of the first touch point, so it usually faces you. */
  function reaimRoll(p, local) {
    const roll = p.roll;
    const a = local.clone().sub(roll.c);
    if (a.lengthSq() < 1e-8) return;
    a.normalize();
    if (a.dot(roll.a) > 0.985) return;
    const { t: u, b: w } = tangentBasis(a);
    const ch = p.coreBox.half;
    const ext = (d) => 1 / Math.sqrt((d.x / ch.x) ** 2 + (d.y / ch.y) ** 2 + (d.z / ch.z) ** 2);
    roll.a.copy(a);
    roll.u.copy(u);
    roll.w.copy(w);
    roll.R = ext(a);
    roll.Rl = Math.min(ext(u), ext(w));
    roll.Rsw = roll.Rl * 0.9;
    roll.A = roll.R * 0.56;
    roll.lambda = roll.Rl * 0.68;
    roll.dirty = true;
  }

  /* Part the clay along the spiral ridge so the flow shows folded into the swirl. */
  function openSwirlSeams(p, now) {
    const roll = p.roll;
    if (!roll || !p.clay) return 0;
    ensureSoftBody(p);
    ensureClayUniforms(p);
    p.root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(p.root.matrixWorld).invert();
    const rc = new THREE.Raycaster();
    const aW = roll.a.clone().transformDirection(p.root.matrixWorld).normalize();
    const m = measurements.get(p.id);
    const span = Math.max(m.size.x, m.size.y, m.size.z);
    let made = 0;
    for (let k = 0; k < 3; k++) {
      // three windows along one arm of the spiral coil: together they read as
      // the filling band wound up inside the clay (the tip stays clay)
      const rho = roll.Rsw * (0.42 + 0.19 * k + 0.05 * Math.random());
      const th = (TAU / roll.lambda) * rho - roll.twist + 0.7;
      const ct = Math.cos(th), st = Math.sin(th);
      const rx = roll.u.x * ct + roll.w.x * st, ry = roll.u.y * ct + roll.w.y * st, rz = roll.u.z * ct + roll.w.z * st;
      // tangent of the spiral at this radius: the filling band runs along it
      const kk = (rho * TAU) / roll.lambda;
      const g = new THREE.Vector3(
        rx - kk * (roll.u.x * st - roll.w.x * ct),
        ry - kk * (roll.u.y * st - roll.w.y * ct),
        rz - kk * (roll.u.z * st - roll.w.z * ct),
      ).normalize();
      // ray down the roll axis, just outside the body, onto the rolled surface
      const oL = roll.c.clone().addScaledVector(roll.a, roll.R * 1.75);
      oL.x += rx * rho; oL.y += ry * rho; oL.z += rz * rho;
      rc.set(oL.applyMatrix4(p.root.matrixWorld), aW.clone().negate());
      rc.near = 0;
      rc.far = span * 3.2;
      const hits = rc.intersectObject(p.clay, true);
      let ok = null;
      for (const h of hits) {
        if (!h.object.isMesh || !h.object.visible) continue;
        const loc = h.point.clone().applyMatrix4(inv);
        if (insideClayHoles(p, loc)) continue;
        const wn = h.face
          ? h.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(h.object.matrixWorld)).normalize()
          : aW.clone();
        if (wn.dot(aW) <= 0.05) continue; // only the front of the rolled dough
        ok = { local: loc, n: wn.transformDirection(inv).normalize() };
        break;
      }
      if (!ok) continue;
      // an elongated window that follows the coil, so the filling reads as a
      // band folded into the rolled clay
      const res = addClayOpening(p, ok.local, ok.n, 0.3, now, { e: 2.8, g, smear: k === 0 });
      if (res) made++;
    }
    return made;
  }

  /* Advance the roll while the finger circles; `dAng` is the swept angle (rad). */
  function rollAdvance(p, dAng, event) {
    const ps = state.pressStart;
    const local = ps && ps.hit ? ps.hit.local : measurements.get(p.id).center;
    const roll = ensureRoll(p, local);
    const now = nowMs();
    if (roll.target < 1) {
      const before = roll.target;
      roll.target = clamp(roll.target + dAng / (TAU * ROLL_TURNS), 0, 1);
      addOil(p, (roll.target - before) * 0.14);
      for (const th of ROLL_SEAMS) {
        if (before < th && roll.target >= th) {
          roll.seams++;
          openSwirlSeams(p, now);
          playSquish((SQUISH_FX[p.def.id] || FALLBACK_FX).kind, 0.62);
          vibrate(12);
        }
      }
      if (Math.floor(before * 4) !== Math.floor(roll.target * 4)) {
        playSquish((SQUISH_FX[p.def.id] || FALLBACK_FX).kind, 0.4 + 0.18 * roll.target);
        vibrate(8);
      }
      roll.dirty = true;
    }
    // the finger keeps a shallow dent wherever it circles
    if (event) {
      updateAimNdc(event);
      const hit = pressHitAtCursor();
      if (hit && (hit.type === 'clay' || hit.type === 'core')) {
        if (roll.target < 0.55) {
          // steer the swirl toward the centre of the circling stroke
          roll.ax += event.clientX;
          roll.ay += event.clientY;
          roll.an += 1;
          if (roll.an >= 3 && roll.an % 2 === 0) {
            const rect = canvas.getBoundingClientRect();
            const cx = roll.ax / roll.an, cy = roll.ay / roll.an;
            if (rect.width && rect.height) {
              raycaster.setFromCamera(new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1), camera);
              raycaster.far = REACH;
              const ch2 = probeHeld(p, raycaster);
              if (ch2 && (ch2.type === 'clay' || ch2.type === 'core')) reaimRoll(p, ch2.local);
            }
          }
        }
        beginKnead(p, hit, 0.5);
        p.knead.target = p.knead.maxDepth * 0.6;
      } else if (p.knead) {
        p.knead.target = 0;
      }
    }
    refreshUI();
  }

  function startRoll(p, event, tr) {
    if (state.charging) cancelCharge();
    const ps = state.pressStart;
    const fresh = !p.roll;
    state.rotating = null;
    state.rolling = {
      id: event.pointerId, cx: tr.x0, cy: tr.y0,
      ang: Math.atan2(event.clientY - tr.y0, event.clientX - tr.x0),
    };
    if (ps) ps.track = null;
    ensureRoll(p, ps && ps.hit ? ps.hit.local : measurements.get(p.id).center);
    if (fresh) toast('手指画圈，把夹心卷起来', 1500);
    refreshUI();
  }

  function beginKnead(p, hit, depthScale = 1) {
    const m = measurements.get(p.id);
    const minSide = Math.min(m.size.x, m.size.y, m.size.z);
    const local = hit ? hit.local.clone() : m.center.clone();
    const n = hit && hit.normal ? hit.normal.clone().normalize() : new THREE.Vector3(0, 0, 1);
    ensureSoftBody(p);
    const sigma = minSide * 0.22;
    const onFlow = !!(hit && hit.type === 'core');
    const onClay = !!(hit && hit.type === 'clay');
    // a rolled filling is softer still: poking its tip leaves a slow dent
    const rolled = !!(p.roll && p.roll.target > 0.05);
    const K = rolled ? 118 : 175;
    const C = rolled ? 8.4 : 11.5;
    const maxDepth = minSide * 0.26 * depthScale * (rolled ? 1.18 : 1);
    if (!p.knead) {
      p.knead = {
        p: local, n, sigma, maxDepth,
        depth: 0, vel: 0, target: 0, K, C, onFlow, onClay,
      };
    } else {
      p.knead.p.copy(local);
      p.knead.n.copy(n);
      p.knead.sigma = sigma;
      p.knead.maxDepth = maxDepth;
      p.knead.K = K;
      p.knead.C = C;
      p.knead.onFlow = onFlow;
      p.knead.onClay = onClay;
    }
  }

  /* ---------- Tears & hit probing ---------- */
  const probeInv = new THREE.Matrix4();
  const probeN = new THREE.Matrix3();
  const probeV = new THREE.Vector3();

  function probeHeld(p, rc) {
    p.root.updateWorldMatrix(true, true);
    probeInv.copy(p.root.matrixWorld).invert();
    // every layer the ray crosses is a candidate: crisp skin, soft clay and
    // the flowing centre. Holes are only cut in the shader, so a hit inside a
    // tear (skin) or a parted clay opening is skipped and the ray falls
    // through to the layer underneath.
    const cand = [];
    const collect = (group, layer) => {
      for (const h of rc.intersectObject(group, true)) {
        if (!h.object.isMesh || !h.object.visible) continue;
        cand.push({ h, layer });
      }
    };
    if (p.shell.visible) collect(p.shell, 'shell');
    if (p.clay && p.clay.visible) collect(p.clay, 'clay');
    if (p.core && p.core.visible) collect(p.core, 'core');
    cand.sort((a, b) => a.h.distance - b.h.distance);
    for (const { h, layer } of cand) {
      if (layer === 'shell' && p.decorSet && p.decorSet.has(h.object)) continue;
      const local = probeV.copy(h.point).applyMatrix4(probeInv).clone();
      if (layer === 'shell') {
        if (p.tears && p.tears.length && insideTears(p.tears, local)) continue;
      } else if (layer === 'clay') {
        // parted clay is cut in the shader only: the ray falls through it
        if (insideClayHoles(p, local)) continue;
      }
      // the flowing centre is only visible where it wells out of an opening
      // (or bulges through one), and it is then the first front face hit
      let nrm;
      if (h.face) {
        probeN.getNormalMatrix(h.object.matrixWorld);
        const wn = h.face.normal.clone().applyMatrix3(probeN).normalize();
        // soft layers: a back face means the ray came in through a hole
        if (layer !== 'shell' && wn.dot(rc.ray.direction) > 0) continue;
        nrm = wn.transformDirection(probeInv).normalize();
      } else {
        nrm = layer === 'shell'
          ? rc.ray.direction.clone().negate().transformDirection(probeInv).normalize()
          : new THREE.Vector3(0, 0, 1);
      }
      return {
        type: layer === 'core' ? 'core' : layer, layer, local, normal: nrm,
        point: h.point.clone(), distance: h.distance,
      };
    }
    return null;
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

  /* Tall bottles, cans, carrots and cucumbers get a tall oval tear (e > 1)
     so the hole never wraps around their narrow body; flat tarts/doughnuts
     keep their tears on the filling disk; round products use round tears.
     Every tear is sized to remove `frac` of the remaining tearable skin. */
  function tearShape(p, m, frac) {
    const sz = [m.size.x, m.size.y, m.size.z];
    const wide = Math.max(sz[0], sz[2]);
    const narrow = Math.min(sz[0], sz[2]);
    const tall = sz[1] > 1.3 * wide;
    let minAxis = 0;
    if (sz[1] < sz[minAxis]) minAxis = 1;
    if (sz[2] < sz[minAxis]) minAxis = 2;
    const maxS = Math.max(sz[0], sz[1], sz[2]);
    // flat = one thin axis (could be y for tarts, z for upright slices / onigiri)
    const flat = !tall && sz[minAxis] < 0.55 * maxS;
    const ch = p.coreBox.half;
    const cv = [ch.x, ch.y, ch.z];
    let foot;
    if (flat) {
      const others = [0, 1, 2].filter((i) => i !== minAxis);
      foot = Math.max(cv[others[0]], cv[others[1]]);
    } else {
      foot = Math.max(cv[0], cv[2]);
    }
    const area = Math.max(1e-6, p.shellArea || 0.05);
    const e = tall ? clamp((0.9 * sz[1]) / wide, 1.0, 2.2) : 1;
    const g = new THREE.Vector3(0, tall ? 1 : 0, 0);
    const rArea = Math.sqrt((frac * area) / (0.9 * Math.PI * e));
    const cap = tall ? 0.4 * narrow : flat ? 0.85 * foot : 0.34 * narrow;
    return { tall, flat, thinAxis: flat ? minAxis : -1, e, g, foot, r: Math.max(0.008, Math.min(rArea, cap)) };
  }

  /* Keep flat-top tears on the filling disk: the two axes in the thin plane
     are clamped around the product centre so a tear never reaches a fluted
     rim or a slice's green rind. */
  function clampFlatTarget(shape, m, target, normal) {
    if (!shape.flat) return;
    const a = shape.thinAxis;
    const nrm = a === 0 ? normal.x : a === 1 ? normal.y : normal.z;
    if (Math.abs(nrm) <= 0.5) return;
    const c = [m.center.x, m.center.y, m.center.z];
    const t = [target.x, target.y, target.z];
    const others = [0, 1, 2].filter((i) => i !== a);
    const i0 = others[0], i1 = others[1];
    const lim = shape.foot * 0.8;
    const d0 = t[i0] - c[i0], d1 = t[i1] - c[i1];
    const rr = Math.hypot(d0, d1);
    if (rr > lim) {
      t[i0] = c[i0] + (d0 / rr) * lim;
      t[i1] = c[i1] + (d1 / rr) * lim;
      target.set(t[0], t[1], t[2]);
    }
  }

  function addLocalTear(p, local, normal, radius, now, shape = null) {
    ensureTearUniforms(p);
    ensureSoftBody(p);
    if (!p.tears) p.tears = [];
    const n = normal.clone().normalize();
    const e = shape ? shape.e : 1;
    const g = shape ? shape.g.clone() : new THREE.Vector3(0, 1, 0);
    let T = null;
    if (p.tears.length >= MAX_TEARS) {
      // list is full: grow the tear closest to this press instead of adding one
      let best = Infinity;
      for (const q of p.tears) {
        const d = q.p.distanceToSquared(local);
        if (d < best) { best = d; T = q; }
      }
      T.r = Math.min(T.r * 1.35, radius * 1.25);
    } else {
      const { t, b } = tangentBasis(n);
      T = { p: local.clone(), n, t, b, r: radius, e, g, phase: p.hits * 1.7 + p.index * 0.618 };
      p.tears.push(T);
    }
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
    const sigma = Math.max(radius * 0.8, 0.01);
    const amp = gap * 0.62;
    if (!p.bulges) p.bulges = [];
    p.bulges.push({ p: local.clone().addScaledVector(n, -gap), n, sigma, amp, t0: now, e, g, target: 'clay' });
    while (p.bulges.length > 40) {
      const old = p.bulges.shift();
      if (p.clayHoles) for (const q of p.clayHoles) if (q.bulge === old) q.bulge = null;
    }
    if (p.clay) {
      p.clay.visible = true;
      // crisp flakes left clinging around the fresh break
      const { t: st, b: sb } = tangentBasis(n);
      spawnShards(p, local, n, st, sb, radius, gap);
    }
    p.tearCount = (p.tearCount || 0) + 1;
    p.lastTear = local.clone();
    return T;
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
    p.decorSet = null;
    p.detached = [];
    p.tearMeshes = null;
    p.samples = null;
    p.shellArea = 0;
    p.progress = 0;
    p.remaining = 1;
    p.brokenCounted = false;
    // soft clay + flowing centre: back to the template's pristine hidden state
    // (the flow keeps its shrunken place inside the clay; never rescale it)
    if (p.clayRestore) {
      for (const r of p.clayRestore) r.mesh.material = r.material;
    }
    p.clayRestore = null;
    if (p.clayMats) {
      for (const m of p.clayMats) m.dispose();
      p.clayMats = null;
    }
    // stuck crisp flakes and oil smears belong to the broken state: remove
    // them (their geometry copies were restored / disposed with the soft body)
    for (const grp of [p.shardGroup, p.smearGroup]) {
      if (!grp) continue;
      p.root.remove(grp);
      grp.traverse((o) => {
        if (o.isMesh && o.geometry) o.geometry.dispose();
      });
    }
    p.shardGroup = null;
    p.smearGroup = null;
    p.shardCount = 0;
    p.smearCount = 0;
    p.roll = null;
    p.oil = 0;
    p.clayUni = null;
    p.clayHoles = [];
    p.flowBox = null;
    if (p.clay) p.clay.visible = false;
    p.core.visible = false;
    p.tears = [];
    p.bulges = [];
    p.knead = null;
    p.openedArea = 0;
    p.tearCount = 0;
    p.lastTear = null;
    p.coreBox = null;
    p.holdRot = { yaw: 0, pitch: 0 };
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
    pressStart: null,
    rotating: null,
    rolling: null,
    binKick: null,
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
      el.code.textContent = `${PRODUCTS.length} FLAVOURS`;
      el.name.textContent = '货架上的小东西';
      el.en.textContent = 'PICK · HOLD · RELEASE';
      el.spec.textContent = `${PRODUCTS.length} 款脆皮捏捏 · 全部可以捏`;
      el.note.textContent = '走近货架，对准一样东西，按左键把它拿起来。拿在手里点哪捏哪：最外层脆壳从指下碎开，碎壳片会粘在露出来的软泥上，像橡皮泥一样的软泥按住揉深一点就会被揉开，最里面的流心涌出来、越揉越油亮，油滴还会在地上积成油洼。拖住商品可以旋转，把每一面都捏到；脆皮剥光后用手指在软泥上画圈，能把夹心卷成漩涡、卷出泥尖，再戳戳泥尖。脆度降到 10% 左右就能丢：按 G / 右键 / 点「丢掉」，站在原地直接把它抛进门口的脆屑回收桶。';
      el.score.textContent = '—';
      el.cracks.textContent = '—';
      el.combo.textContent = '×0';
      if (el.meter) el.meter.style.width = '0%';
      el.card.dataset.state = 'idle';
      return;
    }
    const d = p.def;
    el.cat.textContent = `CRISP LAB · ${CATEGORY_INFO[d.cat].en}`;
    el.code.textContent = `NO. ${pad2(PRODUCTS.indexOf(d) + 1)} / ${PRODUCTS.length}`;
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
        const kh = state.charging.hit;
        el.hint.textContent = kh && kh.type === 'core'
          ? '按住揉流心 · 越揉越流油 · 拖动可旋转'
          : '按住揉软泥 · 揉深一点流心就涌出来';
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
        const peeled = !held.shell.visible;
        const rolled = !!(held.roll && held.roll.target >= 0.999);
        if (peeled && rolled) {
          el.hint.textContent = touch
            ? '戳戳刚卷起来的泥尖 · 按「丢掉」扔进回收桶'
            : '戳戳刚卷起来的泥尖 · 按住戳 · G / 右键 扔进回收桶';
        } else if (peeled) {
          el.hint.textContent = touch
            ? '手指画圈，把夹心卷起来 · 按住揉 · 按「丢掉」丢'
            : '手指画圈，把夹心卷起来 · 直线拖动旋转 · G / 右键 丢掉';
        } else {
          el.hint.textContent = touch
            ? '拖商品旋转 · 按住揉软泥或流心 · 按「丢掉」扔进回收桶'
            : '按住揉软泥 · 揉开见流心 · 拖动旋转 · G / 右键 扔进回收桶';
        }
      } else {
        el.hint.textContent = touch
          ? '点住脆皮按住 · 松手开脆 · 拖商品旋转'
          : '点住脆皮 · 松手开脆 · 拖动旋转 · E 放回';
      }
      return;
    }
    if (state.hovered) {
      el.hint.textContent = touch
        ? `已对准 ${state.hovered.def.name} · 按「拿起」`
        : `左键拿起 · ${state.hovered.def.name}${state.hovered.crisp < 100 ? ` · 还剩脆皮 ${Math.ceil(state.hovered.crisp)}%` : ''}`;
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
      el.sendBack.disabled = !held;
      const discard = !!held && held.state === 'broken';
      const mode = discard ? 'toss' : 'back';
      if (el.sendBack.dataset.mode !== mode) {
        el.sendBack.dataset.mode = mode;
        el.sendBack.innerHTML = discard ? '丢掉 <small>G</small>' : '放回 <small>E</small>';
      }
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

  /* The product can be turned freely in the hand: `p.holdRot` adds a yaw
     around the vertical and a pitch around the horizontal on top of the
     resting hold pose, so top, bottom and both ends are all reachable. */
  function heldOrientation(p, wobX = 0, wobY = 0, wobZ = 0) {
    const rot = p.holdRot || (p.holdRot = { yaw: 0, pitch: 0 });
    tmpE.set(
      HELD_EULER.x + wobX + rot.pitch,
      HELD_EULER.y + wobY + rot.yaw,
      HELD_EULER.z + wobZ,
    );
    return tmpQ.setFromEuler(tmpE);
  }

  const heldScratch = new THREE.Vector3();
  /* Put the product's visual centre back on the resting anchor whatever its
     rotation is, so turning it in the hand spins it in place instead of
     swinging it around its base. */
  function placeHeld(p, offX = 0, offY = 0, offZ = 0) {
    const m = measurements.get(p.id);
    const s = p.heldScale;
    if (!p.heldAnchor) p.heldAnchor = m.center.clone().applyQuaternion(HELD_QUAT).multiplyScalar(s);
    const c = heldScratch.copy(m.center).applyQuaternion(p.root.quaternion).multiplyScalar(s);
    p.root.position.set(
      HELD_POS.x + offX + p.heldAnchor.x - c.x,
      HELD_POS.y + offY + p.heldAnchor.y - c.y,
      HELD_POS.z + offZ + p.heldAnchor.z - c.z,
    );
  }

  function resetHeldTransform(p) {
    const s = heldScaleFor(p);
    p.root.quaternion.copy(HELD_QUAT).multiply(heldOrientation(p));
    p.root.scale.setScalar(s);
    placeHeld(p);
  }

  function pickUp() {
    const p = state.hovered;
    if (!p || state.held || !isWalking()) return false;
    state.held = p;
    p.mode = 'held';
    p.heldScale = heldScaleFor(p);
    p.holdRot = { yaw: 0, pitch: 0 };
    p.heldAnchor = null;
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
    p.root.updateWorldMatrix(true, true);
    ensureTearUniforms(p);
    if (p.clayUni) p.clayUni.uClayInv.value.copy(p.root.matrixWorld).invert();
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
        ? `新发现 ${pad2(seen.size)} / ${PRODUCTS.length} · ${p.def.name} · 薄衣 ${p.def.thin.toFixed(1)} mm`
        : `${p.def.name} · 薄衣 ${p.def.thin.toFixed(1)} mm · 硬度 ${p.def.hard}/5`,
      1600,
    );
    return true;
  }

  function putBack() {
    const p = state.held;
    if (!p) return false;
    if (p.state === 'broken') {
      toast('脆度已经见底了 · 按 G / 右键 / 点「丢掉」直接扔进回收桶');
      return false;
    }
    state.charging = null;
    state.rolling = null;
    state.rotating = null;
    state.pressStart = null;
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
    if (p.clayUni) p.clayUni.uClayInv.value.copy(p.root.matrixWorld).invert();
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
      toast(`脆皮还剩 ${Math.ceil(p.crisp)}% · 捏到 ${TOSS_AT}% 以下就能丢了`);
      return false;
    }
    state.charging = null;
    state.rolling = null;
    state.rotating = null;
    state.pressStart = null;
    setChargeVisible(false);
    const { wp, wq } = detachToWorld(p);
    p.rebound = null;
    p.breakAnim = null;
    p.mode = 'toss';
    const toBin = binCenter.clone().sub(wp);
    const dist = toBin.length();
    const dir = toBin.clone().normalize();
    // horizontal axis perpendicular to the flight so the item tumbles end over end
    const axis = new THREE.Vector3().crossVectors(dir, UP_AXIS);
    if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0);
    axis.normalize();
    p.toss = {
      from: wp.clone(),
      fromQ: wq.clone(),
      fromScale: p.root.scale.clone(),
      wind: wp.clone().addScaledVector(dir, -0.075).addScaledVector(UP_AXIS, 0.085),
      start: nowMs(),
      windup: TOSS_WINDUP,
      dur: clamp(dist * 95, 460, 980),
      arc: clamp(dist * 0.3, 0.32, 1.25),
      axis,
      spin: 2.2,
    };
    state.held = null;
    state.hovered = null;
    state.aimBin = false;
    state.heldHit = null;
    if (p.knead) p.knead.target = 0;
    setLookLock(true);
    unlockAudio();
    playWhoosh();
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
    state.binKick = { start: now };
    playBinHit();
    spawnCrumbs(binCenter, 16, p.def.cat);
    spawnLiquid(p, binCenter, 12, 'hit');
    toast('丢进脆屑回收桶 · 1.5 秒后补货', 1400);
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
    p.root.quaternion.copy(HELD_QUAT).multiply(heldOrientation(
      p,
      Math.sin(age * freq) * 0.025 * response,
      Math.sin(age * freq * 0.5) * 0.03 * response,
      Math.sin(age * freq * 0.85) * 0.045 * response,
    ));
    placeHeld(p, Math.sin(age * freq * 0.72 + (p.index % 7)) * 0.008 * response, -r.y * 0.036 * response, 0);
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

    if (ch.kind === 'knead') {
      // Kneading the soft layer. Clay gives like plasticine (a dent, and a
      // parted opening with the flow showing through once pressed deep
      // enough); the exposed flowing centre splashes a few drops as the
      // jelly wobbles back.
      if (t > 0.02) {
        const onFlow = !!(ch.hit && ch.hit.type === 'core');
        const opened = !!ch.opened;
        playSquish(fxDef.kind, onFlow || opened ? 0.8 + t * 0.3 : 0.56 + t * 0.26);
        vibrate(onFlow ? 18 : 12);
        state.brokenSquish = (state.brokenSquish || 0) + 1;
        const m = measurements.get(p.id);
        const local = ch.hit ? ch.hit.local.clone() : m.center.clone();
        if (!ch.hit) local.y -= m.size.y * 0.26;
        p.root.updateWorldMatrix(true, true);
        if (onFlow || opened) {
          const at = local.clone();
          if (ch.hit && ch.hit.normal) at.addScaledVector(ch.hit.normal, 0.006);
          spawnLiquid(p, p.root.localToWorld(at), onFlow ? 6 + Math.round(t * 3) : 3, 'knead');
          // the more the filling is worked, the oilier and glossier it gets:
          // thick oil drops squeeze out, and oil smears spread over the clay
          addOil(p, (onFlow ? 0.11 : 0.06) + 0.05 * t);
          if (onFlow) {
            spawnLiquid(p, p.root.localToWorld(at.clone().addScaledVector(ch.hit.normal, 0.004)), 2 + Math.round(t * 2), 'oil');
            // oil smears spread on the clay right around the opening being pressed
            let hNear = null, hBest = Infinity;
            for (const h of p.clayHoles || []) {
              const d = h.p.distanceTo(local);
              if (d < hBest) { hBest = d; hNear = h; }
            }
            if (hNear) smearAround(p, hNear.p, hNear.n, hNear.r, 1 + (Math.random() < 0.5 ? 1 : 0));
          } else if (ch.opened && p.clayHoles && p.clayHoles.length) {
            const h = p.clayHoles[p.clayHoles.length - 1];
            smearAround(p, h.p, h.n, h.r, 1);
          }
        }
        if (p.state === 'broken' && (onFlow || opened)) {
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
    buildSamples(p);

    const hit = ch.hit || defaultHeldHit(p);
    let target = hit.local.clone();
    let normal = hit.normal.clone();
    if (hit.type === 'core') {
      // the finger fell through an existing hole onto the filling: spread the
      // tear outward from the nearest rim instead of teleporting it elsewhere
      const rim = nearestShellRim(p, target);
      if (rim) { target.copy(rim.p); normal.copy(rim.n); }
    }

    // Each press bites `frac` of the remaining tearable skin; the visible hole
    // is shaped by tearShape (round / tall oval / flat-top on the filling).
    const comboBoost = 1 + Math.min(0.3, 0.05 * (state.combo - 1));
    const frac = (0.085 + 0.065 * Math.pow(t, 0.8) + (crit ? 0.025 : 0)) * (0.92 + 0.08 * Math.min(1.6, comboBoost));
    const shape = tearShape(p, m, frac);
    clampFlatTarget(shape, m, target, normal);
    const radius = shape.r;
    const prevCrisp = p.crisp;
    const tear = addLocalTear(p, target, normal, radius, now, shape);
    updateCoverage(p);
    if (p.crisp <= 0) p.shell.visible = false;

    // flakes, crumbs and a few drops fly off the exact tear
    p.root.updateWorldMatrix(true, true);
    const worldPoint = p.root.localToWorld(tear.p.clone());
    const worldNormal = normal.clone().transformDirection(p.root.matrixWorld).normalize();
    const chipPalette = [fxDef.light, fxDef.color, '#fff3e0', fxDef.color];
    const chips = Math.round(10 + (radius / Math.max(0.012, shape.foot)) * 10 + (crit ? 4 : 0));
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

    if (p.state === 'broken' && !p.brokenCounted) {
      // crispness has dropped to the discardable line (or all the way to 0)
      p.brokenCounted = true;
      const peeled = p.crisp <= 0;
      spawnCrumbs(worldPoint, peeled ? 26 : 16, d.cat, chipPalette, {
        normal: worldNormal, spread: radius * 0.9, energy: peeled ? 1.45 : 1.2, sizeMul: 1.35,
      });
      const fx = spawnLiquid(p, worldPoint, peeled ? 16 : 10, 'burst');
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
        peeled
          ? `${crit ? '咔——！' : '啪！'} ${d.name}脆皮剥光了 · 软泥裹着${fx.label}流心，手指画圈把夹心卷起来，或按住揉开 / 丢掉`
          : `脆度见底（${Math.ceil(p.crisp)}%）· 可以丢了：G / 右键 / 点「丢掉」直接扔进回收桶`,
        2800,
      );
    } else if (p.crisp <= 0 && prevCrisp > 0) {
      // last sliver of skin after it was already discardable
      spawnCrumbs(worldPoint, 22, d.cat, chipPalette, { normal: worldNormal, spread: radius * 0.9, energy: 1.4, sizeMul: 1.3 });
      playCrunch(1.1, true, d.cat);
      toast(`${d.name}脆皮剥光了 · 软泥裹着${fxDef.label}流心，画圈把夹心卷起来`, 2200);
    } else {
      const strength = (crit ? 1.15 : 0.78 + t * 0.25) * (0.9 + 0.1 * Math.min(3, state.combo));
      playCrunch(strength, crit, d.cat);
      vibrate(crit ? [35, 25, 55] : 22);
      toast(
        `${crit ? '咔——！黄金脆响' : '咔嚓！'} ${p.state === 'broken' ? '可以丢了 · ' : ''}还剩脆皮 ${Math.ceil(p.crisp)}%${state.combo > 1 ? ` · ×${state.combo} 连击` : ''}`,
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
    if (state.pointerDrag !== null) return;
    if (state.charging) return;
    if (state.held) {
      if (state.aimBin) {
        event.stopPropagation();
        toss();
        return;
      }
      // Press the exact spot on the held product: hold still to crack it,
      // drag to turn it around, click empty space to look around.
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
      const sx = Number.isFinite(event.clientX) ? event.clientX : 0;
      const sy = Number.isFinite(event.clientY) ? event.clientY : 0;
      state.pressStart = {
        id: event.pointerId,
        x: sx, y: sy,
        hit,
        // with the crisp shell peeled away, circling the soft body rolls the
        // filling instead of turning the product in the hand
        track: {
          canRoll: !state.held.shell.visible && (hit.type === 'clay' || hit.type === 'core'),
          x0: sx, y0: sy, px: sx, py: sy, lpx: sx, lpy: sy, turn: 0, hasDir: false, maxR: 0,
        },
      };
      state.rotating = null;
      state.rolling = null;
      const kind = hit.type === 'core' || hit.type === 'clay' ? 'knead' : 'crack';
      beginCharge(state.held, kind, hit);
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
    // keep the hovered spot on the held product immediate (no 20 Hz lag)
    if (state.held && !state.rotating && state.pointerDrag === null) {
      state.heldHit = pressHitAtCursor();
    }
  }

  /* Dragging a held product spins it (full yaw, ±90° pitch) so every side of
     the shell can be reached; the press that started on the product is
     cancelled as soon as the pointer travels past a small dead-zone.
     With the crisp shell peeled away, a circling stroke on the soft body
     instead rolls its filling (「手指画圈，把夹心卷起来」), while a straight
     drag still turns the product. */
  function onWindowPointerMove(event) {
    const p = state.held;
    if (!p || state.pointerDrag === null || event.pointerId !== state.pointerDrag) return;
    if (state.rolling && state.rolling.id === event.pointerId) {
      const r = state.rolling;
      const ang = Math.atan2(event.clientY - r.cy, event.clientX - r.cx);
      const da = wrapAngle(ang - r.ang);
      r.ang = ang;
      const rad = Math.hypot(event.clientX - r.cx, event.clientY - r.cy);
      // fast strokes (or coalesced pointer events) jump far: cap the step
      // instead of dropping it so every circle still winds the roll forward
      if (rad < 190) rollAdvance(p, clamp(Math.abs(da), 0, 0.45), event);
      if (event.cancelable) event.preventDefault();
      return;
    }
    if (!state.rotating && state.pressStart && state.pressStart.id === event.pointerId) {
      const ps = state.pressStart;
      const tr = ps.track;
      if (tr) {
        const x = event.clientX, y = event.clientY;
        const sdx = x - tr.px, sdy = y - tr.py;
        if (Math.hypot(sdx, sdy) > 0.4) {
          if (tr.hasDir) tr.turn += wrapAngle(Math.atan2(sdy, sdx) - Math.atan2(tr.py - tr.lpy, tr.px - tr.lpx));
          tr.lpx = tr.px; tr.lpy = tr.py; tr.px = x; tr.py = y; tr.hasDir = true;
        }
        const moved = Math.hypot(x - tr.x0, y - tr.y0);
        tr.maxR = Math.max(tr.maxR, moved);
        const turn = Math.abs(tr.turn);
        if (tr.canRoll) {
          if ((turn > 0.6 && tr.maxR < 150) || (moved > 46 && turn > 0.3)) {
            startRoll(p, event, tr);
            return;
          }
          if (moved > 14 && turn < 0.12) {
            if (state.charging) cancelCharge();
            state.rotating = { id: event.pointerId, x, y };
            state.heldHit = null;
            ps.track = null;
            return;
          }
          return; // still deciding between rolling and turning
        }
        if (moved > 7) {
          if (state.charging) cancelCharge();
          state.rotating = { id: event.pointerId, x, y };
          state.heldHit = null;
          ps.track = null;
        }
      }
    }
    if (state.rotating && state.rotating.id === event.pointerId) {
      const rot = p.holdRot || (p.holdRot = { yaw: 0, pitch: 0 });
      const dx = event.clientX - state.rotating.x;
      const dy = event.clientY - state.rotating.y;
      state.rotating.x = event.clientX;
      state.rotating.y = event.clientY;
      rot.yaw += dx * 0.011;
      rot.pitch = clamp(rot.pitch + dy * 0.011, -1.6, 1.6);
      if (!p.rebound) resetHeldTransform(p);
      if (event.cancelable) event.preventDefault();
    }
  }

  function endRoll(p) {
    state.rolling = null;
    if (p && p.knead) p.knead.target = 0;
  }

  function onPointerUp(event) {
    if (state.rolling && state.rolling.id === event.pointerId) {
      endRoll(state.held);
      state.pressStart = null;
      state.pointerDrag = null;
      refreshUI();
      return;
    }
    if (state.rotating && state.rotating.id === event.pointerId) {
      state.rotating = null;
      state.pressStart = null;
      state.pointerDrag = null;
      return;
    }
    if (state.charging && state.pointerDrag === event.pointerId) {
      state.pointerDrag = null;
      state.pressStart = null;
      finishCharge(false);
      return;
    }
    if (state.pointerDrag === event.pointerId) state.pointerDrag = null;
    state.pressStart = null;
  }

  function onPointerCancel(event) {
    if (state.rolling && state.rolling.id === event.pointerId) {
      endRoll(state.held);
      state.pressStart = null;
      state.pointerDrag = null;
      return;
    }
    if (state.rotating && state.rotating.id === event.pointerId) {
      state.rotating = null;
      state.pressStart = null;
      state.pointerDrag = null;
      return;
    }
    if (state.charging && state.pointerDrag === event.pointerId) {
      state.pointerDrag = null;
      state.pressStart = null;
      cancelCharge();
    }
    if (state.pointerDrag === event.pointerId) state.pointerDrag = null;
    state.pressStart = null;
  }

  canvas.addEventListener('pointerdown', onCanvasPointerDown, { capture: true });
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  window.addEventListener('pointermove', onWindowPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('contextmenu', (event) => {
    if (!isWalking() || !state.held) return;
    event.preventDefault();
    if (state.held.state === 'broken') toss();
    else putBack();
  });

  window.addEventListener('keydown', (event) => {
    if (!isWalking()) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (event.target && event.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (event.code === 'KeyE') {
      if (state.held) {
        if (state.held.state === 'broken') toss();
        else putBack();
      }
      event.preventDefault();
    } else if (event.code === 'KeyG') {
      if (state.held) toss();
      event.preventDefault();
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
      state.pressStart = null;
      state.rotating = null;
      const hit = state.heldHit || defaultHeldHit(state.held);
      beginCharge(state.held, hit.type === 'core' || hit.type === 'clay' ? 'knead' : 'crack', hit);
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
        if (state.held.state === 'broken') toss();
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
        // thumbing the matte clay deep enough parts it: the opening grows
        // with the press and the flowing centre wells up through it
        if (p.knead.onClay && t > CLAY_OPEN_FROM) {
          const ch = state.charging;
          if (!ch.lastOpenAt || now - ch.lastOpenAt > 66) {
            ch.lastOpenAt = now;
            const k = clamp((t - CLAY_OPEN_FROM) / (1 - CLAY_OPEN_FROM), 0, 1);
            const grow = k * (2 - k);
            const res = addClayOpening(p, p.knead.p, p.knead.n, 0.3 + 0.22 * grow, now);
            if (res && res.grew && !ch.opened) {
              ch.opened = true;
              playSquish((SQUISH_FX[p.def.id] || FALLBACK_FX).kind, 0.72);
              vibrate(14);
              p.root.updateWorldMatrix(true, true);
              const wp = p.root.localToWorld(p.knead.p.clone().addScaledVector(p.knead.n, res.hole.r * 0.1));
              spawnLiquid(p, wp, 4, 'knead');
              toast(`${p.def.name}的软泥被揉开了 · ${(SQUISH_FX[p.def.id] || FALLBACK_FX).label}流心涌出来`, 1500);
            }
          }
        }
      }
      p.root.scale.set(s * (1 + sq.xz), s * (1 - sq.y), s * (1 + sq.xz));
      p.root.quaternion.copy(HELD_QUAT).multiply(heldOrientation(
        p,
        Math.sin(now * 0.045) * 0.03 * t,
        -t * 0.12,
        Math.sin(now * 0.052) * 0.04 * t,
      ));
      placeHeld(p, Math.sin(now * 0.06) * 0.005 * t, -t * 0.022, t * 0.012);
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
        const age = now - ts.start;
        if (age < ts.windup) {
          // back-swing: pull the item toward the shoulder before letting go
          const w = age / ts.windup;
          const e = w * w * (3 - 2 * w);
          p.root.position.lerpVectors(ts.from, ts.wind, e);
          tmpQ.setFromAxisAngle(ts.axis, -0.35 * e);
          p.root.quaternion.copy(tmpQ).multiply(ts.fromQ);
          p.root.scale.copy(ts.fromScale).multiplyScalar(1 + 0.07 * e);
        } else {
          const k = clamp((age - ts.windup) / ts.dur, 0, 1);
          tmpV.lerpVectors(ts.wind, binCenter, k);
          tmpV.y += 4 * ts.arc * k * (1 - k);
          p.root.position.copy(tmpV);
          tmpQ.setFromAxisAngle(ts.axis, k * Math.PI * 2 * ts.spin);
          p.root.quaternion.copy(tmpQ).multiply(ts.fromQ);
          p.root.scale.copy(ts.fromScale).multiplyScalar(1.07 - 0.5 * k);
          if (k >= 1) finishToss(p, now);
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
    updatePuddles(dt);
    updateLeaks(now);
    updateTosses(now);
    updateCharging(now);
    updateRebound(now);
    updateSoftBodies(Math.min(0.05, dt), now);

    // recycling bin rattles when a product lands in it
    if (state.binKick) {
      const age = (now - state.binKick.start) / 1000;
      if (age > 0.65) {
        state.binKick = null;
        bin.rotation.set(0, 0, 0);
        bin.scale.setScalar(1);
      } else {
        const damp = Math.exp(-age * 9);
        bin.rotation.x = Math.sin(age * 42) * 0.075 * damp;
        bin.rotation.z = Math.sin(age * 34 + 1) * 0.055 * damp;
        bin.scale.y = 1 - 0.07 * damp * Math.cos(age * 30);
      }
    }

    if (!isWalking()) {
      return;
    }
    snapCombo(now);

    // Keep the shader's world->product matrices in step with the held pose.
    const heldNow = state.held;
    if (heldNow && (heldNow.tearUni || heldNow.clayUni)) {
      heldNow.root.updateWorldMatrix(true, true);
      if (heldNow.tearUni) heldNow.tearUni.uTearInv.value.copy(heldNow.root.matrixWorld).invert();
      if (heldNow.clayUni) heldNow.clayUni.uClayInv.value.copy(heldNow.root.matrixWorld).invert();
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
    state.rolling = null;
    state.rotating = null;
    state.pressStart = null;
    state.pointerDrag = null;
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
        remainingSkin: p ? +(((p.crisp ?? 0) / 100)).toFixed(3) : 0,
        discardable: p ? p.crisp <= TOSS_AT : false,
        shellVisible: p ? !!p.shell.visible : false,
        binKick: !!state.binKick,
        tossing: placements.filter((q) => q.mode === 'toss').map((q) => ({
          id: q.id,
          pos: q.root.position.toArray().map((v) => +v.toFixed(3)),
          scale: +q.root.scale.x.toFixed(3),
          rot: [+q.root.rotation.x.toFixed(2), +q.root.rotation.y.toFixed(2), +q.root.rotation.z.toFixed(2)],
          visible: q.root.visible,
        })),
        heldRot: state.held && state.held.holdRot ? { yaw: +state.held.holdRot.yaw.toFixed(3), pitch: +state.held.holdRot.pitch.toFixed(3) } : null,
        rotating: !!state.rotating,
        tears: p && p.tears ? p.tears.length : 0,
        tearCentres: p && p.tears ? p.tears.map((t) => [+t.p.x.toFixed(3), +t.p.y.toFixed(3), +t.p.z.toFixed(3), +t.r.toFixed(3)]) : [],
        kneadDepth: p && p.knead ? +p.knead.depth.toFixed(4) : 0,
        kneadLayer: p && p.knead ? (p.knead.onFlow ? 'flow' : p.knead.onClay ? 'clay' : null) : null,
        clayVisible: p ? !!(p.clay && p.clay.visible) : false,
        flowVisible: p ? !!(p.core && p.core.visible) : false,
        clayHoles: p && p.clayHoles ? p.clayHoles.length : 0,
        clayCentres: p && p.clayHoles ? p.clayHoles.map((t) => [+t.p.x.toFixed(3), +t.p.y.toFixed(3), +t.p.z.toFixed(3), +t.r.toFixed(4)]) : [],
        heldHit: state.heldHit ? { type: state.heldHit.type, local: state.heldHit.local.toArray().map((v) => +v.toFixed(3)) } : null,
        combo: state.combo,
        counts: { shelf: placements.filter((p) => p.mode === 'shelf').length },
        liquidCount: liquidPool.filter((c) => c.mesh.visible).length,
        liquidTotal,
        rolling: !!state.rolling,
        oil: p ? +(p.oil || 0).toFixed(3) : 0,
        smears: p && p.smearCount ? p.smearCount : 0,
        shards: p && p.shardCount ? p.shardCount : 0,
        roll: p && p.roll
          ? { target: +p.roll.target.toFixed(3), amt: +p.roll.amt.toFixed(3), seams: p.roll.seams, axis: p.roll.a.toArray().map((v) => +v.toFixed(2)) }
          : null,
        puddles: puddlePool.filter((q) => q.mesh.visible).length,
        puddleTotal,
        win: window === window.top,
      };
    },
    get placements() {
      return placements.map((p) => ({
        index: p.index, id: p.id, layout: p.layout,
        x: +p.homePos.x.toFixed(3), y: +p.homePos.y.toFixed(3), z: +p.homePos.z.toFixed(3),
        state: p.mode, crisp: p.crisp, hits: p.hits, itemState: p.state,
        openedArea: +(p.openedArea || 0).toFixed(3), tears: p.tears ? p.tears.length : 0,
        clayHoles: p.clayHoles ? p.clayHoles.length : 0,
        shards: p.shardCount || 0, smears: p.smearCount || 0,
        oil: +(p.oil || 0).toFixed(2), roll: p.roll ? +p.roll.target.toFixed(2) : 0,
      }));
    },
    pickUp,
    putBack,
    toss,
    // QA: where a product-local point of a placement currently sits on screen
    screenOf: (index, local) => {
      const p = placements[index];
      if (!p) return null;
      p.root.updateWorldMatrix(true, true);
      const v = new THREE.Vector3(local[0], local[1], local[2]).applyMatrix4(p.root.matrixWorld).project(camera);
      const rect = canvas.getBoundingClientRect();
      return {
        x: +(rect.left + (v.x * 0.5 + 0.5) * rect.width).toFixed(1),
        y: +(rect.top + (-v.y * 0.5 + 0.5) * rect.height).toFixed(1),
        z: +v.z.toFixed(4),
      };
    },
    // QA: part the clay at up to `count` spread-out spots (as deep kneading does)
    openClay: (index, count = 1) => {
      const p = placements[index];
      if (!p || !p.clay) return 0;
      ensureSoftBody(p);
      ensureClayUniforms(p);
      p.root.updateWorldMatrix(true, true);
      p.clay.visible = true;
      p.core.visible = true;
      const m = measurements.get(p.id);
      const now = nowMs();
      const rc = new THREE.Raycaster();
      const inv = new THREE.Matrix4().copy(p.root.matrixWorld).invert();
      const centreW = m.center.clone().applyMatrix4(p.root.matrixWorld);
      const dirW = new THREE.Vector3();
      const dirL = new THREE.Vector3();
      const span = Math.max(m.size.x, m.size.y, m.size.z);
      let made = 0;
      for (let i = 0; i < count * 9 && made < count; i++) {
        const a = i * 2.399963 + p.index * 0.71 + p.hits * 0.37;
        const zc = 1 - 2 * (((i * 0.6180339 + p.index * 0.37 + p.hits * 0.11 + 0.2) % 1));
        const rr = Math.sqrt(Math.max(0, 1 - zc * zc));
        dirL.set(rr * Math.cos(a), zc, rr * Math.sin(a));
        dirW.copy(dirL).transformDirection(p.root.matrixWorld).normalize();
        rc.set(centreW.clone().addScaledVector(dirW, span * 2), dirW.clone().negate());
        rc.far = span * 2;
        const hits = rc.intersectObject(p.clay, true);
        if (!hits.length) continue;
        const local = hits[0].point.clone().applyMatrix4(inv);
        if (insideClayHoles(p, local)) continue;
        const n = dirL.clone().normalize();
        const res = addClayOpening(p, local, n, 0.52, now);
        if (res && res.fresh) made++;
      }
      applySoftField(p, now);
      refreshUI();
      return made;
    },
    place: (index) => {
      const p = placements[index];
      if (!p || p.mode !== 'shelf' || state.held) return false;
      state.hovered = p;
      return pickUp();
    },
    // directly damage an item (for QA only) — peels `amount` percent of the
    // remaining crisp skin by biting tears around uncovered surface samples
    damage: (index, amount) => {
      const p = placements[index];
      if (!p || !(amount > 0)) return false;
      const now = nowMs();
      const m = measurements.get(p.id);
      p.root.updateWorldMatrix(true, true);
      ensureTearUniforms(p);
      ensureSoftBody(p);
      const samples = buildSamples(p);
      updateCoverage(p);
      if (p.state === 'broken') return true;
      const target = clamp(p.crisp - clamp(amount, 0, 100), 0, 100);
      const shape = tearShape(p, m, 0.1);
      let guard = 0;
      while (p.crisp > target + 0.4 && guard++ < 160) {
        const start = (guard * 137 + p.hits * 53 + p.index * 17) % TEAR_SAMPLES;
        let found = null;
        for (let k = 0; k < TEAR_SAMPLES; k++) {
          const i = (start + k * 97) % TEAR_SAMPLES;
          COV_P.set(samples[i * 3], samples[i * 3 + 1], samples[i * 3 + 2]);
          if (p.tears && p.tears.length && insideTears(p.tears, COV_P)) continue;
          found = COV_P.clone();
          break;
        }
        if (!found) break;
        p.hits += 1;
        const nrm = found.clone().sub(m.center);
        if (shape.flat) {
          const a = shape.thinAxis;
          const halfThin = (a === 0 ? m.size.x : a === 1 ? m.size.y : m.size.z) * 0.5;
          const off = (found.x - m.center.x) * (a === 0 ? 1 : 0)
            + (found.y - m.center.y) * (a === 1 ? 1 : 0)
            + (found.z - m.center.z) * (a === 2 ? 1 : 0);
          if (Math.abs(off) > halfThin * 0.55) {
            // on the broad face: push straight through the thin axis so the
            // clamp keeps this bite on the filling
            nrm.set(a === 0 ? Math.sign(off) : 0, a === 1 ? Math.sign(off) : 0, a === 2 ? Math.sign(off) : 0);
          }
        }
        if (nrm.lengthSq() < 1e-10) nrm.set(0, 1, 0);
        nrm.normalize();
        const tgt = found.clone();
        clampFlatTarget(shape, m, tgt, nrm);
        addLocalTear(p, tgt, nrm, shape.r, now, shape);
        updateCoverage(p);
      }
      if (p.crisp <= 0) p.shell.visible = false;
      if (p.state === 'broken' && !p.brokenCounted) {
        p.brokenCounted = true;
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
