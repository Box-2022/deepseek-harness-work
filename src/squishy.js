/* ==========================================================================
   HOSHI MART · CRISP LAB — squishy.js
   A tiny “crispy squishy” cabinet inspired by Douyin 兴趣卡 / 脆皮捏捏.
   Every product, crack, shell fragment, droplet and sound is generated here:
   no images, no libraries, no audio files.
   ========================================================================== */

const TAU = Math.PI * 2;
const DESIGN_W = 600;
const DESIGN_H = 560;
const CX = 300;
const CY = 282;
const SOUND_KEY = 'hoshi-crispy-sound';
const MEMORY_KEY = 'hoshi-crispy-lab-v1';
const CHARGE_MS = 880;
const CRIT_FROM = 600;
const CRIT_TO = 900;
const MIN_HOLD_MS = 120;
const COMBO_WINDOW = 2400;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeOutBack = (t) => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const easeInCubic = (t) => Math.pow(clamp(t), 3);
const TAU4 = Math.PI / 4;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(hex, alpha) {
  const raw = String(hex).replace('#', '');
  const s = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const n = parseInt(s, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* --------------------------------------------------------------------------
   The six samples on HOSHI MART's night shelf
   -------------------------------------------------------------------------- */

const PRODUCTS = [
  {
    id: 'coffee', no: '01', name: '星屑咖啡罐', short: '咖啡罐',
    kind: 'can', w: 88, top: -148, bottom: 152, ry: 19,
    tagline: '焦糖薄壳', shell: 0.8, hardness: 2, quick: 5, slow: 8,
    tone: '#b9773d', toneHi: '#f2b871', toneLo: '#5c3317',
    lid: '#e8d2ae', lidDark: '#9d6a3d', cap: '#f3dcb6', capLo: '#b28a62',
    labelBg: '#301b10', labelInk: '#f8d9a5', accent: '#f0ae5d',
    core: '#75492b', coreHi: '#c68b59', coreLo: '#3f2310', speck: '#f4c98a',
    coreRx: 82, coreRy: 112, seed: 11,
  },
  {
    id: 'peach', no: '02', name: '蜜桃汽水罐', short: '蜜桃汽水',
    kind: 'can', w: 88, top: -148, bottom: 152, ry: 19,
    tagline: '白桃糖衣', shell: 0.7, hardness: 2, quick: 5, slow: 8,
    tone: '#e9827d', toneHi: '#ffb8a0', toneLo: '#873b45',
    lid: '#fbe8d7', lidDark: '#ae5c59', cap: '#fbe8d7', capLo: '#c48e83',
    labelBg: '#ffe5d1', labelInk: '#9a3b43', accent: '#ffb49a',
    core: '#ffb49c', coreHi: '#fff0d3', coreLo: '#e87d78', speck: '#ffe4a0',
    coreRx: 86, coreRy: 112, seed: 22,
  },
  {
    id: 'soda', no: '03', name: '海盐苏打', short: '海盐苏打',
    kind: 'can', w: 66, top: -158, bottom: 158, ry: 15,
    tagline: '青柠盐粒', shell: 0.5, hardness: 1, quick: 5, slow: 8,
    tone: '#74bdc8', toneHi: '#c4f4ee', toneLo: '#2a6373',
    lid: '#e6f4ef', lidDark: '#5b979e', cap: '#e6f4ef', capLo: '#7fa8a7',
    labelBg: '#e6f8f1', labelInk: '#28616c', accent: '#8fdde4',
    core: '#a9ebe5', coreHi: '#f3ffff', coreLo: '#52b5c7', speck: '#ffffff',
    coreRx: 72, coreRy: 106, seed: 33,
  },
  {
    id: 'matcha', no: '04', name: '抹茶牛奶', short: '抹茶牛奶',
    kind: 'bottle', w: 86, top: -190, bottom: 158,
    tagline: '茶沫软衣', shell: 1.0, hardness: 3, quick: 5, slow: 8,
    tone: '#719b67', toneHi: '#b9dfa1', toneLo: '#304d37',
    lid: '#e7ecd9', lidDark: '#a0b88f', cap: '#e9ebd5', capLo: '#9ca88b',
    labelBg: '#f0ebd5', labelInk: '#33582f', accent: '#a8d18f',
    core: '#a1c47f', coreHi: '#e9f1c2', coreLo: '#5b7e3c', speck: '#f6eed1',
    coreRx: 80, coreRy: 120, seed: 44,
  },
  {
    id: 'pudding', no: '05', name: '月见布丁', short: '月见布丁',
    kind: 'cup', w: 102, wb: 84, top: -104, bottom: 158,
    tagline: '焦糖脆壳', shell: 1.2, hardness: 4, quick: 6, slow: 9,
    tone: '#d8ad62', toneHi: '#ffecae', toneLo: '#7b5323',
    lid: '#f9eecf', lidDark: '#bea26f', cap: '#f9eecf', capLo: '#b7a374',
    labelBg: '#40251d', labelInk: '#ffe3aa', accent: '#f0c773',
    core: '#ffd889', coreHi: '#fff3c4', coreLo: '#ca9032', speck: '#8e4f1c',
    coreRx: 96, coreRy: 93, seed: 55,
  },
  {
    id: 'grape', no: '06', name: '葡萄软糖', short: '葡萄软糖',
    kind: 'pouch', w: 104, top: -150, bottom: 152,
    tagline: '糯糯外衣', shell: 0.6, hardness: 2, quick: 5, slow: 8,
    tone: '#8a62ad', toneHi: '#c9aae7', toneLo: '#402655',
    lid: '#eadbf7', lidDark: '#9678b4', cap: '#eadbf7', capLo: '#8c70aa',
    labelBg: '#f2e5ff', labelInk: '#563377', accent: '#c5a3e8',
    core: '#c09cdf', coreHi: '#f2e4ff', coreLo: '#745097', speck: '#f8e9c8',
    coreRx: 96, coreRy: 96, seed: 66,
  },
];

/* --------------------------------------------------------------------------
   DOM
   -------------------------------------------------------------------------- */

const $ = (id) => document.getElementById(id);
const els = {
  name: $('sqName'), state: $('sqState'), stateText: $('sqStateText'), spec: $('sqSpec'),
  strip: $('sqStrip'), stage: $('sqStage'), canvas: $('squishCanvas'), no: $('sqNo'),
  crisp: $('sqCrisp'), cracks: $('sqCracks'), combo: $('sqCombo'), hint: $('sqHint'),
  result: $('sqResult'), verdict: $('sqVerdict'), resultDetail: $('sqResultDetail'),
  again: $('sqAgain'), nextProduct: $('sqNextProduct'),
  albumCount: $('sqAlbumCount'), album: $('sqAlbum'), albumNote: $('sqAlbumNote'),
  log: $('sqLog'), clear: $('sqClear'), toast: $('sqToast'), live: $('sqLive'),
  sound: $('sqSound'), soundState: $('sqSoundState'),
};
const ctx = els.canvas.getContext('2d');

/* --------------------------------------------------------------------------
   Persistent notebook (localStorage)
   -------------------------------------------------------------------------- */

let memory = { done: {}, log: [] };
try {
  const saved = JSON.parse(localStorage.getItem(MEMORY_KEY) || 'null');
  if (saved && typeof saved === 'object') {
    memory.done = saved.done && typeof saved.done === 'object' ? saved.done : {};
    memory.log = Array.isArray(saved.log) ? saved.log.slice(0, 20) : [];
  }
} catch (err) { /* private mode / blocked storage: just run in memory */ }
const validIds = new Set(PRODUCTS.map((p) => p.id));
memory.log = memory.log.filter((entry) => entry && validIds.has(entry.id)).slice(0, 20);

function saveMemory() {
  try { localStorage.setItem(MEMORY_KEY, JSON.stringify(memory)); } catch (err) { /* ignore */ }
}

let soundOn = true;
try { soundOn = localStorage.getItem(SOUND_KEY) !== '0'; } catch (err) { /* default on */ }

/* --------------------------------------------------------------------------
   Sound lab — synthesized crackles, thumps and squelches (Web Audio)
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
  } catch (err) { return null; }
}

function unlockAudio() {
  if (!soundOn) return null;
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
    when: 0.017,
    dur: 0.08,
    vol: 0.11 * strength,
    freq: 2800 + Math.random() * 1100,
    q: 0.88,
    rate: 1.45,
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
      when: i * 0.046,
      dur: 0.09 + Math.random() * 0.08,
      vol: 0.22 * Math.pow(0.8, i),
      freq: 850 + Math.random() * 1900,
      q: 0.75,
      rate: 1.05 + Math.random() * 0.45,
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
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (err) { /* ignore */ }
}

/* --------------------------------------------------------------------------
   Canvas helpers
   -------------------------------------------------------------------------- */

function text(ctx2, str, x, y, size, color, opt = {}) {
  ctx2.save();
  ctx2.fillStyle = color;
  ctx2.font = `${opt.weight ?? 700} ${size}px ${opt.family ?? '"Avenir Next Condensed", "Avenir Next", "Helvetica Neue", "PingFang SC", sans-serif'}`;
  ctx2.textAlign = opt.align ?? 'center';
  ctx2.textBaseline = 'middle';
  if (opt.spacing != null) ctx2.letterSpacing = `${opt.spacing}px`;
  if (opt.rot) {
    ctx2.translate(x, y);
    ctx2.rotate(opt.rot);
    ctx2.fillText(str, 0, 0);
  } else ctx2.fillText(str, x, y);
  ctx2.restore();
}

function sparkle(ctx2, x, y, r, color, rot = 0) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.rotate(rot);
  ctx2.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.3;
    const a = -Math.PI / 2 + i * TAU4;
    if (i === 0) ctx2.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx2.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx2.closePath();
  ctx2.fillStyle = color;
  ctx2.fill();
  ctx2.restore();
}

function leaf(ctx2, x, y, w, h, ang, color) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.rotate(ang);
  ctx2.beginPath();
  ctx2.moveTo(0, 0);
  ctx2.quadraticCurveTo(w * 0.32, -h * 0.95, w, 0);
  ctx2.quadraticCurveTo(w * 0.32, h * 0.95, 0, 0);
  ctx2.closePath();
  ctx2.fillStyle = color;
  ctx2.fill();
  ctx2.restore();
}

function peachIcon(ctx2, x, y, r) {
  ctx2.save();
  ctx2.translate(x, y);
  const g = ctx2.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#ffe6c4');
  g.addColorStop(0.48, '#ffa99d');
  g.addColorStop(1, '#ec7e82');
  ctx2.beginPath();
  ctx2.arc(0, 0, r, 0, TAU);
  ctx2.fillStyle = g;
  ctx2.fill();
  ctx2.strokeStyle = 'rgba(158, 61, 70, 0.45)';
  ctx2.lineWidth = Math.max(1, r * 0.065);
  ctx2.beginPath();
  ctx2.moveTo(0, -r * 0.92);
  ctx2.quadraticCurveTo(r * 0.16, 0, 0, r * 0.8);
  ctx2.stroke();
  leaf(ctx2, r * 0.1, -r * 0.92, r * 0.76, r * 0.36, -0.52, '#6f9759');
  ctx2.restore();
}

function bean(ctx2, x, y, s, rot) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.rotate(rot);
  ctx2.scale(s, s);
  ctx2.beginPath();
  ctx2.ellipse(0, 0, 11, 7, 0, 0, TAU);
  ctx2.fillStyle = '#5a3118';
  ctx2.fill();
  ctx2.strokeStyle = 'rgba(255, 214, 157, 0.55)';
  ctx2.lineWidth = 1.5;
  ctx2.beginPath();
  ctx2.moveTo(-7, 0.5);
  ctx2.quadraticCurveTo(0, -3.5, 7, 0.5);
  ctx2.stroke();
  ctx2.restore();
}

function crescent(ctx2, x, y, r, color, cutColor) {
  ctx2.save();
  ctx2.beginPath();
  ctx2.arc(x, y, r, 0, TAU);
  ctx2.fillStyle = color;
  ctx2.fill();
  ctx2.beginPath();
  ctx2.arc(x + r * 0.43, y - r * 0.12, r * 0.85, 0, TAU);
  ctx2.fillStyle = cutColor;
  ctx2.fill();
  ctx2.restore();
}

function waveLines(ctx2, x, y, w, color) {
  ctx2.save();
  ctx2.strokeStyle = color;
  ctx2.lineWidth = 2;
  ctx2.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    ctx2.beginPath();
    for (let i = 0; i <= 24; i++) {
      const xx = x - w / 2 + (i / 24) * w;
      const yy = y + k * 7 + Math.sin((i / 24) * Math.PI * 4 + k * 1.3) * 2.2;
      if (i === 0) ctx2.moveTo(xx, yy);
      else ctx2.lineTo(xx, yy);
    }
    ctx2.stroke();
  }
  ctx2.restore();
}

function grapeIcon(ctx2, x, y, ink, leafColor) {
  ctx2.save();
  ctx2.translate(x, y);
  const circles = [[-11, -11, 7.5], [2, -14, 7.5], [14, -5, 7], [2, -1, 7.2], [-8, 3, 7], [9, 8, 7], [0, 17, 7.6]];
  for (const [gx, gy, gr] of circles) {
    ctx2.beginPath();
    ctx2.arc(gx, gy, gr, 0, TAU);
    ctx2.fillStyle = 'rgba(133, 91, 172, 0.92)';
    ctx2.fill();
    ctx2.strokeStyle = 'rgba(86, 51, 119, 0.4)';
    ctx2.lineWidth = 1;
    ctx2.stroke();
    ctx2.beginPath();
    ctx2.arc(gx - gr * 0.26, gy - gr * 0.3, gr * 0.22, 0, TAU);
    ctx2.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx2.fill();
  }
  ctx2.strokeStyle = 'rgba(111, 82, 62, 0.9)';
  ctx2.lineWidth = 2;
  ctx2.lineCap = 'round';
  ctx2.beginPath();
  ctx2.moveTo(0, -15);
  ctx2.quadraticCurveTo(-2, -23, 3, -27);
  ctx2.stroke();
  leaf(ctx2, 2, -24, 16, 7, -0.6, leafColor);
  ctx2.restore();
}

/* Geometry of each product silhouette. All drawing is in stage design pixels
   (600 × 560), product local origin = (CX, CY). */

function silhouette(ctx2, p) {
  ctx2.beginPath();
  if (p.kind === 'can') {
    ctx2.roundRect(-p.w, p.top, p.w * 2, p.bottom - p.top, 22);
    ctx2.ellipse(0, p.top, p.w, p.ry, 0, 0, TAU);
  } else if (p.kind === 'bottle') {
    ctx2.moveTo(-58, p.bottom);
    ctx2.bezierCurveTo(-p.w, p.bottom, -p.w, p.bottom - 26, -p.w, p.bottom - 46);
    ctx2.lineTo(-p.w, -96);
    ctx2.bezierCurveTo(-p.w, -126, -72, -138, -48, -150);
    ctx2.bezierCurveTo(-38, -156, -31, -164, -30, -178);
    ctx2.lineTo(-30, -190);
    ctx2.lineTo(30, -190);
    ctx2.lineTo(30, -178);
    ctx2.bezierCurveTo(31, -164, 38, -156, 48, -150);
    ctx2.bezierCurveTo(72, -138, p.w, -126, p.w, -96);
    ctx2.lineTo(p.w, p.bottom - 46);
    ctx2.bezierCurveTo(p.w, p.bottom - 26, p.w, p.bottom, 58, p.bottom);
    ctx2.closePath();
  } else if (p.kind === 'cup') {
    const wt = p.w;
    const wb = p.wb;
    ctx2.moveTo(-wt, p.top);
    ctx2.quadraticCurveTo(-wt + 2, p.top + 50, -wb, p.bottom);
    ctx2.quadraticCurveTo(-wb + 2, p.bottom + 8, -wb + 12, p.bottom + 8);
    ctx2.lineTo(wb - 12, p.bottom + 8);
    ctx2.quadraticCurveTo(wb - 2, p.bottom + 8, wb, p.bottom);
    ctx2.quadraticCurveTo(wt - 2, p.top + 50, wt, p.top);
    ctx2.closePath();
    ctx2.ellipse(0, p.top, wt, 19, 0, 0, TAU);
  } else {
    ctx2.roundRect(-p.w, p.top, p.w * 2, p.bottom - p.top + 2, 22);
  }
}

function hitShape(lx, ly, p) {
  const ax = Math.abs(lx);
  if (p.kind === 'can') {
    return ax <= p.w - 3 && ly >= p.top - p.ry * 0.35 && ly <= p.bottom;
  }
  if (p.kind === 'bottle') {
    if (ly < -196) return ax <= 42;
    if (ly < -150) return ax <= lerp(34, 70, clamp((ly + 196) / 46));
    return ax <= p.w - 4 && ly <= p.bottom;
  }
  if (p.kind === 'cup') {
    if (ly < p.top - 14) return ax <= 94;
    const k = clamp((ly - p.top) / (p.bottom - p.top));
    return ax <= lerp(p.w - 6, p.wb - 4, k) && ly <= p.bottom + 8;
  }
  if (ly < p.top || ly > p.bottom) return false;
  return ax <= p.w - 5;
}

function shapeGradient(ctx2, p) {
  const g = ctx2.createLinearGradient(0, p.top - 20, 0, p.bottom + 20);
  g.addColorStop(0, p.toneHi);
  g.addColorStop(0.26, p.tone);
  g.addColorStop(0.76, p.tone);
  g.addColorStop(1, p.toneLo);
  return g;
}

/* --------------------------------------------------------------------------
   Labels & packaging graphics
   -------------------------------------------------------------------------- */

function drawLabel(ctx2, p) {
  const w = p.w;

  if (p.id === 'coffee') {
    ctx2.fillStyle = p.labelBg;
    ctx2.fillRect(-w, -76, w * 2, 150);
    ctx2.fillStyle = rgba(p.labelInk, 0.25);
    ctx2.fillRect(-w, -76, w * 2, 1.5);
    ctx2.fillRect(-w, 72.5, w * 2, 1.5);
    sparkle(ctx2, 0, -55, 7, p.accent);
    text(ctx2, 'HOSHI MART', 0, -36, 8.5, rgba(p.labelInk, 0.82), { weight: 600, spacing: 1.6 });
    text(ctx2, 'BLEND', 0, -5, 30, p.labelInk, { weight: 800, spacing: 2 });
    text(ctx2, '珈琲', 0, 26, 19, p.labelInk, { weight: 600, family: '"Hiragino Mincho ProN", "Songti SC", serif' });
    text(ctx2, 'CAN COFFEE · 190ml', 0, 54, 8, rgba(p.labelInk, 0.62), { weight: 500, spacing: 1 });
    bean(ctx2, -w + 20, -53, 0.7, -0.5);
    bean(ctx2, w - 20, 47, 0.6, 0.6);
    return;
  }

  if (p.id === 'peach') {
    ctx2.fillStyle = p.labelBg;
    ctx2.fillRect(-w, -69, w * 2, 139);
    ctx2.fillStyle = rgba(p.labelInk, 0.16);
    ctx2.fillRect(-w, -69, w * 2, 1.5);
    ctx2.fillRect(-w, 68.5, w * 2, 1.5);
    peachIcon(ctx2, 0, -28, 21);
    text(ctx2, 'PEACH', 0, 14, 27, p.labelInk, { weight: 800, spacing: 2.6 });
    text(ctx2, 'FIZZY SODA', 0, 36, 8.5, rgba(p.labelInk, 0.74), { weight: 600, spacing: 1.8 });
    text(ctx2, '白桃汽水 · 350ml', 0, 56, 9, rgba(p.labelInk, 0.82), { weight: 500, spacing: 0.7 });
    return;
  }

  if (p.id === 'soda') {
    ctx2.fillStyle = rgba(p.labelBg, 0.94);
    ctx2.fillRect(-w, -89, w * 2, 179);
    ctx2.fillStyle = rgba(p.labelInk, 0.28);
    ctx2.fillRect(-w, -89, w * 2, 1.4);
    ctx2.fillRect(-w, 88.6, w * 2, 1.4);
    text(ctx2, 'HOSHI MART', 0, -73, 7.3, rgba(p.labelInk, 0.78), { weight: 600, spacing: 1.3 });
    waveLines(ctx2, 0, -51, 76, rgba(p.labelInk, 0.72));
    text(ctx2, 'SODA', 0, -13, 28, p.labelInk, { weight: 800, spacing: 2.4 });
    text(ctx2, 'SEA SALT', 0, 15, 9.5, rgba(p.labelInk, 0.8), { weight: 600, spacing: 1.8 });
    text(ctx2, '海盐苏打', 0, 39, 15, p.labelInk, { weight: 600, spacing: 1.2 });
    text(ctx2, '330ml', 0, 62, 7.5, rgba(p.labelInk, 0.64), { weight: 500, spacing: 0.8 });
    sparkle(ctx2, -43, -61, 4.5, p.accent, 0.3);
    sparkle(ctx2, 44, -42, 3.5, p.accent, -0.3);
    return;
  }

  if (p.id === 'matcha') {
    ctx2.fillStyle = p.labelBg;
    ctx2.fillRect(-w, -82, w * 2, 176);
    ctx2.fillStyle = rgba(p.labelInk, 0.28);
    ctx2.fillRect(-w, -82, w * 2, 1.4);
    ctx2.fillRect(-w, 92.6, w * 2, 1.4);
    text(ctx2, 'HOSHI MART', 0, -65, 7.8, rgba(p.labelInk, 0.78), { weight: 600, spacing: 1.4 });
    leaf(ctx2, -59, -39, 21, 9, -0.9, rgba(p.labelInk, 0.62));
    leaf(ctx2, 59, -39, -21, 9, 0.9, rgba(p.labelInk, 0.62));
    text(ctx2, '抹茶', 0, -22, 33, p.labelInk, { weight: 600, family: '"Hiragino Mincho ProN", "Songti SC", serif' });
    text(ctx2, '牛乳', 0, 16, 33, p.labelInk, { weight: 600, family: '"Hiragino Mincho ProN", "Songti SC", serif' });
    text(ctx2, 'MATCHA MILK', 0, 48, 8.6, rgba(p.labelInk, 0.8), { weight: 600, spacing: 1.6 });
    text(ctx2, '300ml', 0, 64, 7.5, rgba(p.labelInk, 0.58), { weight: 500, spacing: 0.8 });
    return;
  }

  if (p.id === 'pudding') {
    ctx2.fillStyle = p.labelBg;
    ctx2.fillRect(-p.w, -80, p.w * 2, 172);
    ctx2.fillStyle = rgba(p.labelInk, 0.3);
    ctx2.fillRect(-p.w, -80, p.w * 2, 1.5);
    ctx2.fillRect(-p.w, 90.5, p.w * 2, 1.5);
    crescent(ctx2, 0, -47, 19, p.labelInk, p.labelBg);
    sparkle(ctx2, -38, -56, 4.5, p.accent, 0.2);
    sparkle(ctx2, 39, -34, 3.5, p.accent, -0.4);
    text(ctx2, '月見', 0, -3, 31, p.labelInk, { weight: 600, family: '"Hiragino Mincho ProN", "Songti SC", serif' });
    text(ctx2, 'PUDDING', 0, 29, 18, p.labelInk, { weight: 800, spacing: 2.2 });
    text(ctx2, '月见布丁 · 焦糖', 0, 55, 9.5, rgba(p.labelInk, 0.8), { weight: 500, spacing: 0.8 });
    text(ctx2, '120g', 0, 73, 7, rgba(p.labelInk, 0.5), { weight: 500 });
    return;
  }

  if (p.id === 'grape') {
    // crimped top & bottom seals
    ctx2.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx2.lineWidth = 1;
    for (let x = -97; x <= 97; x += 8) {
      ctx2.beginPath();
      ctx2.moveTo(x, -148);
      ctx2.lineTo(x, -121);
      ctx2.stroke();
      ctx2.beginPath();
      ctx2.moveTo(x, 123);
      ctx2.lineTo(x, 149);
      ctx2.stroke();
    }
    ctx2.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx2.fillRect(-p.w, -118, p.w * 2, 3);
    ctx2.fillRect(-p.w, 116, p.w * 2, 3);
    text(ctx2, 'HOSHI MART · GUMMY', 0, -132, 7.6, rgba(p.labelInk, 0.66), { weight: 700, spacing: 1.4 });

    ctx2.fillStyle = p.labelBg;
    ctx2.beginPath();
    ctx2.roundRect(-84, -93, 168, 177, 16);
    ctx2.fill();
    ctx2.strokeStyle = rgba(p.labelInk, 0.28);
    ctx2.lineWidth = 1.2;
    ctx2.stroke();

    text(ctx2, 'HOSHI MART', 0, -78, 7.4, rgba(p.labelInk, 0.72), { weight: 600, spacing: 1.4 });
    grapeIcon(ctx2, 0, -23, p.labelInk, '#7da06a');
    text(ctx2, '葡萄软糖', 0, 28, 25, p.labelInk, { weight: 700, spacing: 1.4 });
    text(ctx2, 'KYOHO GRAPE · 60g', 0, 55, 7.4, rgba(p.labelInk, 0.78), { weight: 600, spacing: 1 });
    text(ctx2, 'GUMMY', 0, 68, 6.6, rgba(p.labelInk, 0.52), { weight: 500, spacing: 1.4 });
  }
}

function gloss(ctx2, p) {
  ctx2.save();
  const g = ctx2.createLinearGradient(-p.w, 0, -p.w * 0.2, 0);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.015)');
  g.addColorStop(0.36, 'rgba(255, 255, 255, 0.16)');
  g.addColorStop(0.75, 'rgba(255, 255, 255, 0.045)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx2.fillStyle = g;
  ctx2.beginPath();
  const h = Math.max(90, p.bottom - p.top - 60);
  ctx2.roundRect(-p.w * 0.72, p.top + 24, p.w * 0.35, h * 0.54, 999);
  ctx2.fill();

  ctx2.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx2.beginPath();
  ctx2.ellipse(-p.w * 0.32, p.top + (p.bottom - p.top) * 0.25, p.w * 0.1, p.w * 0.19, -0.42, 0, TAU);
  ctx2.fill();

  ctx2.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx2.lineWidth = 2.4;
  ctx2.lineCap = 'round';
  ctx2.beginPath();
  ctx2.moveTo(p.w - 8, p.top + 46);
  ctx2.lineTo(p.w - 8, p.bottom - 52);
  ctx2.stroke();
  ctx2.restore();
}

function drawCanLid(ctx2, p) {
  const { w, top, ry } = p;
  ctx2.save();
  ctx2.beginPath();
  ctx2.ellipse(0, top, w - 5, ry - 3, 0, 0, TAU);
  ctx2.fillStyle = p.lid;
  ctx2.fill();
  ctx2.strokeStyle = rgba(p.lidDark, 0.8);
  ctx2.lineWidth = 1.3;
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.ellipse(0, top, w - 15, ry - 7.5, 0, 0, TAU);
  ctx2.strokeStyle = rgba(p.lidDark, 0.45);
  ctx2.lineWidth = 1;
  ctx2.stroke();
  ctx2.save();
  ctx2.translate(6, top - 1);
  ctx2.rotate(-0.15);
  ctx2.beginPath();
  ctx2.ellipse(0, 0, 13, 5.5, 0, 0, TAU);
  ctx2.fillStyle = rgba(p.lidDark, 0.5);
  ctx2.fill();
  ctx2.beginPath();
  ctx2.ellipse(2, 0, 7, 3.3, 0, 0, TAU);
  ctx2.fillStyle = p.lid;
  ctx2.fill();
  ctx2.restore();
  ctx2.beginPath();
  ctx2.ellipse(-w * 0.25, top - ry * 0.25, w * 0.32, ry * 0.18, -0.1, 0, TAU);
  ctx2.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx2.fill();
  ctx2.restore();
}

function drawBottleCap(ctx2, p) {
  ctx2.save();
  ctx2.beginPath();
  ctx2.rect(-30, -190, 60, 12);
  ctx2.fillStyle = rgba(p.toneLo, 0.55);
  ctx2.fill();

  const g = ctx2.createLinearGradient(-42, 0, 42, 0);
  g.addColorStop(0, p.capLo);
  g.addColorStop(0.35, p.cap);
  g.addColorStop(0.68, p.cap);
  g.addColorStop(1, p.capLo);
  ctx2.beginPath();
  ctx2.roundRect(-40, -222, 80, 46, 11);
  ctx2.fillStyle = g;
  ctx2.fill();
  ctx2.strokeStyle = 'rgba(35, 25, 16, 0.36)';
  ctx2.lineWidth = 1.3;
  ctx2.stroke();

  ctx2.strokeStyle = rgba(p.capLo, 0.55);
  ctx2.lineWidth = 1.2;
  for (let x = -28; x <= 28; x += 7) {
    ctx2.beginPath();
    ctx2.moveTo(x, -215);
    ctx2.lineTo(x, -191);
    ctx2.stroke();
  }
  ctx2.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx2.beginPath();
  ctx2.ellipse(-20, -208, 7, 16, 0.04, 0, TAU);
  ctx2.fill();
  ctx2.restore();
}

function drawCupLid(ctx2, p) {
  ctx2.save();
  ctx2.beginPath();
  ctx2.ellipse(0, p.top, p.w - 2, 20, 0, 0, TAU);
  ctx2.fillStyle = p.lid;
  ctx2.fill();
  ctx2.strokeStyle = rgba(p.lidDark, 0.75);
  ctx2.lineWidth = 1.4;
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.ellipse(0, p.top - 1, p.w - 13, 13.5, 0, 0, TAU);
  ctx2.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx2.fill();
  ctx2.strokeStyle = rgba(p.lidDark, 0.28);
  ctx2.lineWidth = 1;
  ctx2.stroke();

  ctx2.save();
  ctx2.translate(37, p.top - 4);
  ctx2.beginPath();
  ctx2.roundRect(-22, -8, 44, 17, 8);
  ctx2.fillStyle = rgba(p.lidDark, 0.5);
  ctx2.fill();
  text(ctx2, 'OPEN', 0, 0.5, 6.4, rgba('#ffffff', 0.8), { weight: 700, spacing: 0.8 });
  ctx2.restore();

  ctx2.beginPath();
  ctx2.ellipse(-p.w * 0.35, p.top - 6, p.w * 0.27, 6, -0.1, 0, TAU);
  ctx2.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx2.fill();
  ctx2.restore();
}

function drawIntact(ctx2, p, now) {
  // body colour, clipped to the silhouette
  ctx2.save();
  silhouette(ctx2, p);
  ctx2.clip();
  ctx2.fillStyle = shapeGradient(ctx2, p);
  ctx2.fillRect(-220, -260, 440, 540);

  // cylindrical/vertical shading: dark both sides, light left-of-centre
  const sh = ctx2.createLinearGradient(-p.w, 0, p.w, 0);
  sh.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
  sh.addColorStop(0.14, 'rgba(0, 0, 0, 0.06)');
  sh.addColorStop(0.36, 'rgba(255, 255, 255, 0.1)');
  sh.addColorStop(0.56, 'rgba(255, 255, 255, 0)');
  sh.addColorStop(0.82, 'rgba(0, 0, 0, 0.05)');
  sh.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
  ctx2.fillStyle = sh;
  ctx2.fillRect(-220, -260, 440, 540);

  drawLabel(ctx2, p);
  gloss(ctx2, p);
  ctx2.restore();

  // outline and the visible top face
  silhouette(ctx2, p);
  ctx2.strokeStyle = 'rgba(24, 12, 5, 0.52)';
  ctx2.lineWidth = 1.5;
  ctx2.stroke();
  if (p.kind === 'can') drawCanLid(ctx2, p);
  else if (p.kind === 'bottle') drawBottleCap(ctx2, p);
  else if (p.kind === 'cup') drawCupLid(ctx2, p);

  drawCracks(ctx2, p, now);
}

/* --------------------------------------------------------------------------
   Cracks — every hull gets a unique fracture geometry from the touch point
   -------------------------------------------------------------------------- */

function buildCrack(p, ox, oy, seed) {
  const rnd = mulberry32(seed);
  const paths = [];
  const baseCount = 3 + (rnd() < 0.55 ? 1 : 0);
  const baseAngle = rnd() * TAU;
  const step = p.w * 0.24;
  for (let b = 0; b < baseCount; b++) {
    let ang = baseAngle + (b / baseCount) * TAU + (rnd() - 0.5) * 0.65;
    let px = ox + Math.cos(ang) * 4;
    let py = oy + Math.sin(ang) * 4;
    const main = [[ox, oy], [px, py]];
    const segs = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < segs; i++) {
      ang += (rnd() - 0.5) * 1.2;
      const s = step * (0.72 + rnd() * 0.6);
      px += Math.cos(ang) * s;
      py += Math.sin(ang) * s;
      main.push([px, py]);
      if (i > 0 && rnd() < 0.5) {
        let sa = ang + (rnd() < 0.5 ? 1 : -1) * (0.55 + rnd() * 0.45);
        let sx = px;
        let sy = py;
        const side = [[sx, sy]];
        const sn = 2 + Math.floor(rnd() * 2);
        for (let j = 0; j < sn; j++) {
          sa += (rnd() - 0.5) * 0.95;
          sx += Math.cos(sa) * s * 0.56;
          sy += Math.sin(sa) * s * 0.56;
          side.push([sx, sy]);
        }
        paths.push(side);
      }
    }
    paths.push(main);
  }
  // tiny splinters right at the pressure point
  for (let i = 0; i < 5; i++) {
    const a = rnd() * TAU;
    const l = 7 + rnd() * 17;
    paths.push([[ox, oy], [ox + Math.cos(a) * l, oy + Math.sin(a) * l]]);
  }
  return paths;
}

function drawCracks(ctx2, p, now) {
  if (!state.cracks.length) return;
  ctx2.save();
  silhouette(ctx2, p);
  ctx2.clip();
  ctx2.lineCap = 'round';
  ctx2.lineJoin = 'round';
  for (const crack of state.cracks) {
    for (const path of crack.paths) {
      ctx2.beginPath();
      ctx2.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) ctx2.lineTo(path[i][0], path[i][1]);
      ctx2.strokeStyle = 'rgba(26, 12, 5, 0.62)';
      ctx2.lineWidth = 2.15;
      ctx2.stroke();
      ctx2.strokeStyle = 'rgba(255, 237, 205, 0.23)';
      ctx2.lineWidth = 0.85;
      ctx2.stroke();
    }
  }
  // the freshest crack glows gold for a moment
  const newest = state.cracks[state.cracks.length - 1];
  const age = now - newest.at;
  if (age < 280) {
    const a = (1 - age / 280) * 0.55;
    ctx2.strokeStyle = `rgba(255, 214, 142, ${a})`;
    ctx2.shadowColor = '#ffc478';
    ctx2.shadowBlur = 14;
    ctx2.lineWidth = 2.2;
    for (const path of newest.paths) {
      ctx2.beginPath();
      ctx2.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) ctx2.lineTo(path[i][0], path[i][1]);
      ctx2.stroke();
    }
  }
  ctx2.restore();
}

/* --------------------------------------------------------------------------
   Broken soft core
   -------------------------------------------------------------------------- */

function makeSpecks(p) {
  const rnd = mulberry32(p.seed * 101 + 7);
  const list = [];
  let guard = 0;
  while (list.length < 26 && guard++ < 300) {
    const a = rnd() * TAU;
    const r = Math.sqrt(rnd());
    const x = Math.cos(a) * r * p.coreRx * 0.78;
    const y = Math.sin(a) * r * p.coreRy * 0.78;
    list.push({
      x, y,
      size: 1.3 + rnd() * (p.id === 'pudding' ? 4 : 3),
      ring: rnd() < 0.24,
      alpha: 0.22 + rnd() * 0.45,
      rot: rnd() * TAU,
      kind: rnd() < 0.3 ? 'crystal' : rnd() < 0.45 ? 'ring' : 'dot',
    });
  }
  return list;
}
for (const p of PRODUCTS) p.specks = makeSpecks(p);

function blobPath(ctx2, rx, ry, wobble, phase, t, grow = 1) {
  const N = 46;
  ctx2.beginPath();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const n = 1
      + wobble * Math.sin(a * 3 + phase)
      + wobble * 0.5 * Math.sin(a * 5 - phase * 1.7 + Math.sin(t * 0.0011) * 0.5)
      + wobble * 0.32 * Math.sin(a * 8 + phase * 2);
    const x = Math.cos(a) * rx * n * grow;
    const y = Math.sin(a) * ry * n * grow;
    if (i === 0) ctx2.moveTo(x, y);
    else ctx2.lineTo(x, y);
  }
  ctx2.closePath();
}

function drawBroken(ctx2, p, now) {
  const t = clamp((now - state.brokenAt) / 520);
  const grow = easeOutBack(t);
  const age = now - state.brokenAt;

  // faint ghost of the old shell
  ctx2.save();
  ctx2.globalAlpha = 0.18 * (1 - t * 0.7);
  silhouette(ctx2, p);
  ctx2.setLineDash([5, 7]);
  ctx2.strokeStyle = 'rgba(255, 235, 205, 0.7)';
  ctx2.lineWidth = 1.4;
  ctx2.stroke();
  ctx2.restore();

  ctx2.save();
  ctx2.scale(grow, grow);
  // soft core blob with a pearly rim
  blobPath(ctx2, p.coreRx, p.coreRy, 0.045, p.seed * 1.3, now, 1);
  const g = ctx2.createRadialGradient(-p.coreRx * 0.3, -p.coreRy * 0.4, p.coreRx * 0.1, 0, 0, Math.max(p.coreRx, p.coreRy) * 1.16);
  g.addColorStop(0, p.coreHi);
  g.addColorStop(0.44, p.core);
  g.addColorStop(1, p.coreLo);
  ctx2.fillStyle = g;
  ctx2.fill();
  ctx2.strokeStyle = rgba(p.coreLo, 0.72);
  ctx2.lineWidth = 2.1;
  ctx2.stroke();

  // inner texture is clipped to the blob
  ctx2.save();
  blobPath(ctx2, p.coreRx, p.coreRy, 0.045, p.seed * 1.3, now, 1);
  ctx2.clip();

  // top-left sheen
  const sheen = ctx2.createRadialGradient(-p.coreRx * 0.28, -p.coreRy * 0.45, 0, -p.coreRx * 0.28, -p.coreRy * 0.45, p.coreRx * 0.85);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.07)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx2.fillStyle = sheen;
  ctx2.fillRect(-p.coreRx * 1.3, -p.coreRy * 1.3, p.coreRx * 2.6, p.coreRy * 2.6);

  // bottom shading
  const foot = ctx2.createLinearGradient(0, p.coreRy * 0.2, 0, p.coreRy * 1.1);
  foot.addColorStop(0, 'rgba(0, 0, 0, 0)');
  foot.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
  ctx2.fillStyle = foot;
  ctx2.fillRect(-p.coreRx * 1.3, 0, p.coreRx * 2.6, p.coreRy * 1.3);

  for (const sp of p.specks) {
    ctx2.save();
    ctx2.translate(sp.x, sp.y);
    ctx2.rotate(sp.rot);
    ctx2.globalAlpha = sp.alpha;
    if (sp.kind === 'ring') {
      ctx2.beginPath();
      ctx2.arc(0, 0, sp.size, 0, TAU);
      ctx2.strokeStyle = p.speck;
      ctx2.lineWidth = 1.1;
      ctx2.stroke();
    } else if (sp.kind === 'crystal') {
      ctx2.fillStyle = p.speck;
      ctx2.beginPath();
      ctx2.moveTo(-sp.size, 0);
      ctx2.lineTo(0, -sp.size * 0.75);
      ctx2.lineTo(sp.size, 0);
      ctx2.lineTo(0, sp.size * 0.75);
      ctx2.closePath();
      ctx2.fill();
    } else {
      ctx2.fillStyle = p.speck;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, sp.size * 0.9, sp.size * 0.6, 0, 0, TAU);
      ctx2.fill();
    }
    ctx2.restore();
  }

  // a cream-soft inner highlight
  ctx2.beginPath();
  ctx2.ellipse(-p.coreRx * 0.3, -p.coreRy * 0.4, p.coreRx * 0.32, p.coreRy * 0.19, -0.42, 0, TAU);
  ctx2.fillStyle = 'rgba(255, 255, 255, 0.23)';
  ctx2.fill();
  ctx2.restore();

  // thin rim light around the blob top-left
  ctx2.save();
  blobPath(ctx2, p.coreRx, p.coreRy, 0.045, p.seed * 1.3, now, 1);
  ctx2.clip();
  ctx2.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx2.lineWidth = 4;
  ctx2.beginPath();
  ctx2.ellipse(0, 0, p.coreRx * 0.93, p.coreRy * 0.95, 0, 3.35, 4.8);
  ctx2.stroke();
  ctx2.restore();

  // small happy crack lines around the opening on the first moments
  if (age < 400) {
    const k = 1 - age / 400;
    ctx2.save();
    ctx2.strokeStyle = `rgba(255, 208, 138, ${0.55 * k})`;
    ctx2.lineWidth = 2;
    ctx2.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + p.seed;
      const r0 = Math.max(p.coreRx, p.coreRy) * 0.86 + (1 - k) * 22;
      const r1 = r0 + 16 + Math.sin(i * 2.1) * 8;
      ctx2.beginPath();
      ctx2.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx2.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx2.stroke();
    }
    ctx2.restore();
  }

  ctx2.restore();
}

/* --------------------------------------------------------------------------
   State
   -------------------------------------------------------------------------- */

const state = {
  active: 0,
  crisp: 100,
  cracks: [],
  hits: 0,
  crits: 0,
  combo: 0,
  bestCombo: 0,
  lastHitAt: -1e9,
  broken: false,
  brokenAt: 0,
  verdict: '',
  squeezes: 0,
  hold: null,
  coreHold: null,
  sq: 0,
  sqV: 0,
  coreSq: 0,
  coreSqV: 0,
  shake: 0,
  tipFlash: null,
  particles: [],
  ripples: [],
  flyingCap: null,
  seed: 1,
  ready: false,
};

const nowMs = () => performance.now();

/* --------------------------------------------------------------------------
   HUD helpers
   -------------------------------------------------------------------------- */

const STATE_LABEL = { intact: '完好', cracked: '已裂壳', critical: '快碎了', broken: '已爆壳' };

let lastReadout = '';
function syncReadouts(now = nowMs()) {
  const c = Math.round(state.crisp);
  const shownCombo = (state.combo > 0 && now - state.lastHitAt <= COMBO_WINDOW) ? state.combo : 0;
  const values = [c, state.cracks.length, shownCombo];
  const stamp = values.join('|');
  if (stamp !== lastReadout) {
    lastReadout = stamp;
    els.crisp.textContent = String(c);
    els.cracks.textContent = String(values[1]);
    els.combo.textContent = `×${values[2]}`;
  }
  const st = state.broken ? 'broken' : (state.crisp <= 40 ? 'critical' : (state.cracks.length ? 'cracked' : 'intact'));
  if (els.state.dataset.state !== st) {
    els.state.dataset.state = st;
    els.stateText.textContent = STATE_LABEL[st];
  }
}

let lastHint = '';
function syncHint(now = nowMs()) {
  let text = '按住不同位置 · 裂点跟着落点';
  let tone = '';
  if (state.hold) {
    const elapsed = now - state.hold.startAt;
    if (elapsed >= CRIT_FROM && elapsed <= CRIT_TO) {
      text = '脆响窗口！现在松手，这一下最香。';
      tone = 'crit';
    } else if (elapsed > CRIT_TO) {
      text = '蓄太久了，脆壳会累。松手再说。';
    } else {
      text = '按住蓄力 · 到 0.6 秒松手最脆。';
    }
  } else if (state.coreHold) {
    text = '揉软芯 · 舒服了就松手吧。';
  } else if (state.tipFlash && now < state.tipFlash.until) {
    text = state.tipFlash.text;
    tone = state.tipFlash.tone || '';
  } else if (state.broken) {
    text = '再按软芯揉两下 · 或者「再捏一颗」';
  } else if (state.cracks.length) {
    text = '换个位置继续按 · 裂纹会从落点长出来';
  }
  if (text !== lastHint) {
    lastHint = text;
    els.hint.textContent = text;
  }
  if (els.hint.dataset.tone !== tone) els.hint.dataset.tone = tone;
}

let toastTimer = 0;
function toast(text, ms = 1600) {
  els.toast.textContent = text;
  els.toast.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('is-show'), ms);
}

function announce(text) {
  els.live.textContent = '';
  // a tiny delay makes screen readers repeat identical messages
  setTimeout(() => { els.live.textContent = text; }, 30);
}

function tipFlash(text, tone = '', duration = 1400) {
  state.tipFlash = { text, tone, until: nowMs() + duration };
}

/* --------------------------------------------------------------------------
   Selection + session reset
   -------------------------------------------------------------------------- */

function currentProduct() { return PRODUCTS[state.active]; }

function resetSession() {
  state.crisp = 100;
  state.cracks = [];
  state.hits = 0;
  state.crits = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.lastHitAt = -1e9;
  state.broken = false;
  state.brokenAt = 0;
  state.verdict = '';
  state.squeezes = 0;
  state.hold = null;
  state.coreHold = null;
  state.sq = 0;
  state.sqV = 0;
  state.coreSq = 0;
  state.coreSqV = 0;
  state.shake = 0;
  state.tipFlash = null;
  state.particles = [];
  state.ripples = [];
  state.flyingCap = null;
  state.chargeAnnounced = false;
  state.chargeCritAnnounced = false;
  els.result.hidden = true;
  lastReadout = '';
  lastHint = '';
  syncReadouts();
  syncHint();
}

function applyProductInfo() {
  const p = currentProduct();
  els.name.textContent = p.name;
  els.spec.textContent = `${p.tagline} · ${p.shell.toFixed(1)} mm`;
  els.no.textContent = p.no;
  els.stage.setAttribute('aria-label', `脆皮捏捏操作台：${p.name}，${p.tagline}，${p.shell.toFixed(1)} 毫米薄壳。按住蓄力，松手裂壳。也支持空格键按住与松开。`);
  [...els.strip.children].forEach((btn, idx) => btn.setAttribute('aria-pressed', String(idx === state.active)));
}

function selectProduct(idx, source = 'chip') {
  if (idx < 0 || idx >= PRODUCTS.length) return;
  state.active = idx;
  resetSession();
  applyProductInfo();
  renderArchive();
  if (source !== 'init') playUi();
}

function renderArchive() {
  const doneCount = Object.keys(memory.done).filter((id) => validIds.has(id)).length;
  els.albumCount.textContent = String(doneCount);

  els.album.innerHTML = PRODUCTS.map((p, i) => {
    const rec = memory.done[p.id];
    const verdict = rec && typeof rec.verdict === 'string' ? rec.verdict : '';
    const cls = `sq-album__item${verdict ? ' is-done' : ''}${i === state.active ? ' is-active' : ''}`;
    const label = verdict ? `${p.name}，已记录：${verdict}，点选重新捏` : `${p.name}，尚未捏过，点选开始`;
    return `<li><button type="button" class="${cls}" data-pick="${i}" aria-label="${escapeHTML(label)}">`
      + `<span class="sq-album__swatch" style="--tone:${p.tone};--tone-hi:${p.toneHi};--tone-lo:${p.toneLo}"></span>`
      + `<span class="sq-album__no">${p.no}</span>`
      + `<span class="sq-album__name">${escapeHTML(p.name)}</span>`
      + `<span class="sq-album__verdict">${verdict ? escapeHTML(verdict) : '未捏'}</span>`
      + '</button></li>';
  }).join('');

  if (doneCount === 0) els.albumNote.textContent = '捏爆一件，点亮一件。';
  else if (doneCount >= PRODUCTS.length) els.albumNote.textContent = '六件都捏过了。夜班结束前，再来一轮？';
  else els.albumNote.textContent = `还差 ${PRODUCTS.length - doneCount} 件，夜班还没结束。`;

  const rows = memory.log.slice(0, 8).map((entry) => {
    const p = PRODUCTS.find((x) => x.id === entry.id);
    if (!p) return '';
    const d = new Date(entry.at || Date.now());
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const verdict = typeof entry.verdict === 'string' ? entry.verdict : '';
    return `<li><time>${hh}:${mm}</time><span class="sq-log__name">${escapeHTML(p.name)}</span><span class="sq-log__verdict">${escapeHTML(verdict)}</span></li>`;
  }).filter(Boolean).join('');
  els.log.innerHTML = rows || '<li class="is-empty">还没有记录 · 去捏第一颗</li>';
}

/* --------------------------------------------------------------------------
   Chips
   -------------------------------------------------------------------------- */

function buildChips() {
  for (let i = 0; i < PRODUCTS.length; i++) {
    const p = PRODUCTS[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sq-chip';
    btn.dataset.idx = String(i);
    btn.setAttribute('aria-pressed', 'false');
    btn.title = `${p.name} · ${p.tagline}`;
    btn.style.setProperty('--tone', p.tone);
    btn.style.setProperty('--tone-hi', p.toneHi);
    btn.style.setProperty('--tone-lo', p.toneLo);
    btn.innerHTML = `<span class="sq-chip__thumb" aria-hidden="true"></span>`
      + `<span class="sq-chip__text"><span class="sq-chip__no">${p.no}</span>`
      + `<span class="sq-chip__name">${escapeHTML(p.name)}</span></span>`;
    btn.addEventListener('click', () => selectProduct(i, 'chip'));
    els.strip.appendChild(btn);
  }
}

/* --------------------------------------------------------------------------
   Press → charge → release → crack
   -------------------------------------------------------------------------- */

function setPointerDesign(ev) {
  const r = els.canvas.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return { x: CX, y: CY };
  return {
    x: ((ev.clientX - r.left) / r.width) * DESIGN_W,
    y: ((ev.clientY - r.top) / r.height) * DESIGN_H,
  };
}

function beginPress(x, y, pointerId = 'pointer') {
  if (state.broken) {
    state.coreHold = { startAt: nowMs(), x, y, pointerId };
    playSquish();
    return true;
  }
  if (!hitShape(x - CX, y - CY, currentProduct())) return false;
  state.hold = { startAt: nowMs(), x, y, pointerId };
  state.chargeAnnounced = false;
  state.chargeCritAnnounced = false;
  return true;
}

function releasePress(now = nowMs()) {
  if (state.coreHold) { releaseCore(now); return; }
  const h = state.hold;
  if (!h) return;
  state.hold = null;
  const p = currentProduct();
  const elapsed = now - h.startAt;
  if (elapsed < MIN_HOLD_MS) {
    tipFlash('轻点不算 · 按住蓄力，0.6 秒后会脆响', '', 1300);
    return;
  }

  const depth = clamp(elapsed / CHARGE_MS);
  const crit = elapsed >= CRIT_FROM && elapsed <= CRIT_TO && depth >= 0.7;
  const stamp = now - state.lastHitAt;
  state.combo = stamp <= COMBO_WINDOW ? state.combo + 1 : 1;
  state.lastHitAt = now;
  state.bestCombo = Math.max(state.bestCombo, state.combo);

  const base = Math.max(14, 24 - 4 * p.shell - 0.6 * p.hardness);
  const holdStrain = clamp((elapsed - 300) / 1800, 0, 0.45);
  const comboBoost = 1 + Math.min(0.3, 0.05 * (state.combo - 1));
  const raw = (Math.pow(depth, 0.6) * base * 1.3 + 34 * holdStrain) * comboBoost * (crit ? 1.32 : 1) * 0.55;
  const damage = Math.max(3, Math.round(raw));

  state.crisp = Math.max(0, state.crisp - damage);
  state.hits += 1;
  if (crit) state.crits += 1;

  const lx = h.x - CX;
  const ly = h.y - CY;
  const crack = {
    x: lx, y: ly, at: now, crit,
    paths: buildCrack(p, lx, ly, (state.seed++ * 7349 + state.hits * 101 + state.active * 17) >>> 0),
  };
  state.cracks.push(crack);
  state.shake = Math.min(2.2, (state.shake || 0) * 0.35 + (crit ? 1.25 : 0.85));
  state.ripples.push({ x: h.x, y: h.y, at: now, crit });
  spawnFlakes(h.x, h.y, crit ? 11 : 6, crit ? 1.25 : 1, p);
  playCrunch(crit ? 1.25 : 1, crit);
  vibrate(crit ? [10, 18, 14] : 9);

  if (crit) {
    tipFlash('脆响！这一下多 32% 伤害。', 'crit', 1300);
  } else if (elapsed > CRIT_TO) {
    tipFlash(`蓄过头了 · −${damage} 脆度`, '', 1200);
  } else {
    tipFlash(`−${damage} 脆度 · 连击 ×${state.combo}`, '', 1000);
  }

  if (state.crisp <= 0) breakProduct(now);
  syncReadouts(now);
  syncHint(now);
}

function releaseCore(now = nowMs()) {
  const h = state.coreHold;
  if (!h) return;
  state.coreHold = null;
  const elapsed = now - h.startAt;
  if (elapsed < 60) return;
  state.squeezes += 1;
  const power = clamp(elapsed / 900);
  state.coreSqV += 0.25 + power * 0.3;
  spawnDrops(h.x, h.y, 4 + Math.floor(power * 5), currentProduct());
  playSquish();
  vibrate(6);
  tipFlash('软芯回弹 · 甜味 +1', '', 1100);
}

function decideVerdict(p) {
  if (state.hits <= p.quick) return '爆汁型';
  if (state.crits >= 2) return '脆响型';
  if (state.hits >= p.slow) return '绵密型';
  if (p.kind === 'bottle' || p.kind === 'cup') return '爆浆型';
  return '糯叽型';
}

function breakProduct(now) {
  if (state.broken) return;
  const p = currentProduct();
  state.broken = true;
  state.brokenAt = now;
  state.verdict = decideVerdict(p);
  state.coreSq = 0;
  state.coreSqV = 0.35;
  state.shake = 2.4;
  state.hold = null;
  state.coreHold = null;

  // the top cap / lid flies away with the final crunch
  const capY = p.kind === 'bottle' ? -211 : p.kind === 'cup' ? p.top - 6 : p.top - 4;
  state.flyingCap = {
    x: (Math.random() - 0.5) * 40,
    y: capY,
    vx: (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 100),
    vy: -290 - Math.random() * 90,
    vr: (Math.random() - 0.5) * 4,
    rot: 0,
    age: 0,
    life: 1.35,
    width: p.kind === 'bottle' ? 76 : p.kind === 'cup' ? p.w * 1.8 : p.w * 1.85,
    height: p.kind === 'bottle' ? 38 : 27,
  };
  spawnShells(CX + (Math.random() - 0.5) * 60, CY + p.top * 0.45, p);
  spawnDrops(CX, CY - 30, 7, p);
  playBreak();
  vibrate([16, 26, 32]);

  const rec = {
    verdict: state.verdict,
    hits: state.hits,
    crits: state.crits,
    bestCombo: state.bestCombo,
    at: Date.now(),
  };
  if (!memory.done[p.id] || (memory.done[p.id].hits || 999) >= state.hits) memory.done[p.id] = rec;
  memory.log.unshift({ id: p.id, verdict: state.verdict, at: Date.now() });
  memory.log = memory.log.slice(0, 20);
  saveMemory();

  els.verdict.textContent = state.verdict;
  els.resultDetail.textContent = `${state.hits} 下 · 连击 ×${state.bestCombo} · 脆响 ${state.crits}`;
  els.result.hidden = false;
  // The verdict banner lives just below the fold on shorter laptops —
  // bring it into view without stealing focus or jumping to the page top.
  requestAnimationFrame(() => {
    if (!els.result.hidden) els.result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  renderArchive();
  syncReadouts(now);
  syncHint(now);
  announce(`${p.name}已爆壳，手感鉴定：${state.verdict}。${state.hits} 下，连击 ${state.bestCombo}，脆响 ${state.crits} 次。`);
}

/* --------------------------------------------------------------------------
   Particles, shell fragments, drops & ripples
   -------------------------------------------------------------------------- */

function spawnFlakes(x, y, count, power, p) {
  const rnd = Math.random;
  for (let i = 0; i < count; i++) {
    const a = rnd() * TAU;
    const sp = 50 + rnd() * 190 * power;
    state.particles.push({
      type: rnd() < 0.68 ? 'flake' : 'drop',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60 - rnd() * 90,
      rot: rnd() * TAU,
      vr: (rnd() - 0.5) * 9,
      size: 2 + rnd() * 4.6,
      age: 0,
      life: 0.45 + rnd() * 0.55,
      color: rnd() < 0.5 ? p.toneHi : p.tone,
      gravity: 720,
    });
  }
}

function spawnShells(x, y, p) {
  const rnd = Math.random;
  for (let i = 0; i < 13; i++) {
    const a = rnd() * TAU;
    const sp = 80 + rnd() * 280;
    state.particles.push({
      type: 'shell',
      x: x + (rnd() - 0.5) * 80,
      y: y + (rnd() - 0.5) * 50,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 140 - rnd() * 150,
      rot: rnd() * TAU,
      vr: (rnd() - 0.5) * 10,
      size: 5 + rnd() * 11,
      age: 0,
      life: 0.8 + rnd() * 0.8,
      color: rnd() < 0.5 ? p.tone : p.toneHi,
      gravity: 960,
    });
  }
}

function spawnDrops(x, y, count, p) {
  const rnd = Math.random;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.6;
    const sp = 65 + rnd() * 135;
    state.particles.push({
      type: 'drop',
      x: x + (rnd() - 0.5) * 66,
      y: y + (rnd() - 0.5) * 30,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 30,
      rot: 0,
      vr: 0,
      size: 2 + rnd() * 3.2,
      age: 0,
      life: 0.5 + rnd() * 0.45,
      color: p.coreHi,
      gravity: 560,
    });
  }
}

function updateParticles(dt) {
  if (state.particles.length) {
    for (const p of state.particles) {
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life && p.y < DESIGN_H + 40);
  }
  if (state.flyingCap) {
    const cap = state.flyingCap;
    cap.age += dt;
    cap.x += cap.vx * dt;
    cap.y += cap.vy * dt;
    cap.vy += 810 * dt;
    cap.rot += cap.vr * dt;
    if (cap.age > cap.life) state.flyingCap = null;
  }
  if (state.ripples.length) {
    const now = nowMs();
    state.ripples = state.ripples.filter((r) => now - r.at < 520);
  }
}

function drawParticles(ctx2) {
  for (const p of state.particles) {
    const k = p.age / p.life;
    const a = 1 - easeInCubic(k);
    ctx2.save();
    ctx2.translate(p.x, p.y);
    ctx2.rotate(p.rot);
    ctx2.globalAlpha = clamp(a);
    if (p.type === 'flake') {
      ctx2.fillStyle = p.color;
      ctx2.beginPath();
      ctx2.moveTo(-p.size, 0);
      ctx2.lineTo(p.size * 0.25, -p.size * 0.65);
      ctx2.lineTo(p.size, p.size * 0.25);
      ctx2.lineTo(-p.size * 0.2, p.size * 0.55);
      ctx2.closePath();
      ctx2.fill();
    } else if (p.type === 'shell') {
      ctx2.fillStyle = p.color;
      ctx2.beginPath();
      ctx2.roundRect(-p.size, -p.size * 0.58, p.size * 2, p.size * 1.16, p.size * 0.34);
      ctx2.fill();
      ctx2.strokeStyle = 'rgba(30, 16, 8, 0.35)';
      ctx2.lineWidth = 1;
      ctx2.stroke();
    } else {
      ctx2.fillStyle = p.color;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, p.size * 0.78, p.size, 0, 0, TAU);
      ctx2.fill();
      ctx2.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx2.beginPath();
      ctx2.arc(-p.size * 0.25, -p.size * 0.32, p.size * 0.2, 0, TAU);
      ctx2.fill();
    }
    ctx2.restore();
  }
}

function drawFlyingCap(ctx2) {
  const c = state.flyingCap;
  if (!c) return;
  const p = currentProduct();
  ctx2.save();
  ctx2.translate(CX + c.x, CY + c.y);
  ctx2.rotate(c.rot);
  ctx2.globalAlpha = clamp(1 - Math.max(0, (c.age - c.life + 0.28) / 0.28));
  ctx2.beginPath();
  ctx2.ellipse(0, 0, c.width / 2, c.height / 2, 0, 0, TAU);
  ctx2.fillStyle = p.kind === 'bottle' ? p.cap : p.lid;
  ctx2.fill();
  ctx2.strokeStyle = rgba(p.lidDark, 0.7);
  ctx2.lineWidth = 1.4;
  ctx2.stroke();
  ctx2.beginPath();
  ctx2.ellipse(0, 0, c.width / 2 - 10, c.height / 2 - 6, 0, 0, TAU);
  ctx2.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx2.fill();
  ctx2.restore();
}

function drawRipples(ctx2, now) {
  for (const r of state.ripples) {
    const k = clamp((now - r.at) / 500);
    if (k >= 1) continue;
    const rad = 12 + easeOutCubic(k) * 48;
    ctx2.save();
    ctx2.globalAlpha = (1 - k) * 0.55;
    ctx2.strokeStyle = r.crit ? '#ffe4a4' : '#f4b467';
    ctx2.lineWidth = 2.4 * (1 - k * 0.55);
    ctx2.beginPath();
    ctx2.arc(r.x, r.y, rad, 0, TAU);
    ctx2.stroke();
    ctx2.beginPath();
    ctx2.arc(r.x, r.y, rad * 0.55, 0, TAU);
    ctx2.globalAlpha *= 0.5;
    ctx2.stroke();
    ctx2.restore();
  }
}

function drawChargeRing(ctx2, now) {
  const h = state.hold;
  if (!h) return;
  const elapsed = now - h.startAt;
  const frac = clamp(elapsed / CHARGE_MS);
  const crit = elapsed >= CRIT_FROM && elapsed <= CRIT_TO;
  const col = crit ? '#ffe5a0' : (elapsed > CRIT_TO ? '#ff9d86' : '#f4bc74');
  const x = h.x;
  const y = h.y;
  ctx2.save();
  ctx2.lineCap = 'round';
  ctx2.strokeStyle = 'rgba(255, 240, 215, 0.16)';
  ctx2.lineWidth = 3.2;
  ctx2.beginPath();
  ctx2.arc(x, y, 36, 0, TAU);
  ctx2.stroke();
  ctx2.strokeStyle = col;
  ctx2.lineWidth = 3.4;
  ctx2.shadowColor = col;
  ctx2.shadowBlur = crit ? 16 : 7;
  ctx2.beginPath();
  ctx2.arc(x, y, 36, -Math.PI / 2, -Math.PI / 2 + TAU * frac);
  ctx2.stroke();
  ctx2.shadowBlur = 0;
  const label = crit ? '脆响窗口' : (elapsed > CRIT_TO ? '蓄太久了' : '蓄力');
  const ly = y > 84 ? y - 55 : y + 56;
  text(ctx2, label, x, ly, 12, col, { weight: 600, spacing: 1.5 });
  ctx2.restore();
}

function drawShadow(ctx2, p, squishAmount) {
  const sy = CY + p.bottom + 11;
  const rx = p.w * 1.3 * (1 - Math.min(0.18, Math.max(0, squishAmount)));
  ctx2.save();
  ctx2.translate(CX, sy);
  ctx2.scale(1, 0.22);
  const g = ctx2.createRadialGradient(0, 0, 8, 0, 0, rx);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.23)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx2.fillStyle = g;
  ctx2.beginPath();
  ctx2.arc(0, 0, rx, 0, TAU);
  ctx2.fill();
  ctx2.restore();
}

/* --------------------------------------------------------------------------
   Frame
   -------------------------------------------------------------------------- */

function stepPhysics(now, dt) {
  let target = 0;
  if (state.hold) {
    const e = clamp((now - state.hold.startAt) / CHARGE_MS);
    target = 0.018 + e * 0.137;
  }
  const k = 255;
  const c = 17;
  state.sqV += (-(state.sq - target) * k - state.sqV * c) * dt;
  state.sq += state.sqV * dt;
  if (state.sq > 0.32) { state.sq = 0.32; state.sqV = Math.min(0, state.sqV); }
  if (state.sq < -0.07) { state.sq = -0.07; state.sqV = Math.max(0, state.sqV); }

  let coreTarget = 0;
  if (state.coreHold) {
    const e = clamp((now - state.coreHold.startAt) / 1000);
    coreTarget = 0.018 + e * 0.115;
  }
  state.coreSqV += (-(state.coreSq - coreTarget) * 225 - state.coreSqV * 16) * dt;
  state.coreSq += state.coreSqV * dt;
  if (state.coreSq > 0.24) { state.coreSq = 0.24; state.coreSqV = Math.min(0, state.coreSqV); }
  if (state.coreSq < -0.07) { state.coreSq = -0.07; state.coreSqV = Math.max(0, state.coreSqV); }

  state.shake *= Math.exp(-dt * 8);

  // tiny audio cues when the charge crosses the two interesting moments
  if (state.hold) {
    const elapsed = now - state.hold.startAt;
    if (!state.chargeAnnounced && elapsed >= CRIT_FROM) {
      state.chargeAnnounced = true;
      state.chargeCritAnnounced = true;
      const a = unlockAudio();
      if (a) ping(a, { dur: 0.06, freq: 1150, freq2: 1520, vol: 0.022, type: 'triangle' });
      vibrate(5);
    }
  }
}

function frame(now) {
  const dt = Math.min(0.04, Math.max(0.001, (now - (frame.last || now)) / 1000));
  frame.last = now;

  stepPhysics(now, dt);
  updateParticles(dt);

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const r = els.stage.getBoundingClientRect();
  const wantW = Math.round(r.width * dpr);
  const wantH = Math.round(r.height * dpr);
  if (els.canvas.width !== wantW || els.canvas.height !== wantH) {
    els.canvas.width = Math.max(1, wantW);
    els.canvas.height = Math.max(1, wantH);
  }
  const k = els.canvas.width / DESIGN_W;
  const ky = els.canvas.height / DESIGN_H;
  ctx.setTransform(k, 0, 0, ky, 0, 0);
  ctx.clearRect(0, 0, DESIGN_W, DESIGN_H);

  const p = currentProduct();

  // soft halo behind the thing
  ctx.save();
  const halo = ctx.createRadialGradient(CX, CY - 34, 10, CX, CY - 34, 280);
  halo.addColorStop(0, rgba(p.toneHi, 0.12));
  halo.addColorStop(0.45, rgba(p.tone, 0.05));
  halo.addColorStop(1, rgba(p.tone, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);
  ctx.restore();

  if (!state.broken) {
    drawShadow(ctx, p, state.sq);
    const sx = Math.sin(now * 0.07) * state.shake * 1.5;
    const sy = Math.cos(now * 0.057) * state.shake * 1.1;
    ctx.save();
    ctx.translate(CX + sx, CY + sy + state.sq * 150);
    ctx.scale(1 + state.sq * 0.5, 1 - state.sq);
    drawIntact(ctx, p, now);
    ctx.restore();
    drawRipples(ctx, now);
    drawParticles(ctx);
  } else {
    drawShadow(ctx, p, state.coreSq);
    const sx = Math.sin(now * 0.07) * state.shake * 1.5;
    const sy = Math.cos(now * 0.057) * state.shake * 1.1;
    ctx.save();
    ctx.translate(CX + sx, CY + sy + state.coreSq * 88);
    ctx.scale(1 + state.coreSq * 0.46, 1 - state.coreSq);
    drawBroken(ctx, p, now);
    ctx.restore();
    drawParticles(ctx);
    drawFlyingCap(ctx);
    drawRipples(ctx, now);
  }

  drawChargeRing(ctx, now);

  syncReadouts(now);
  syncHint(now);

  if (!state.ready) {
    state.ready = true;
    window.__SQUISHY_READY__ = true;
    document.body.dataset.rendered = '1';
  }
  requestAnimationFrame(frame);
}

/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */

let activePointerId = null;

function onStagePointerDown(ev) {
  if (ev.button != null && ev.button !== 0) return;
  if (state.hold || state.coreHold) return;
  ev.preventDefault();
  unlockAudio();
  const pt = setPointerDesign(ev);
  const wasBroken = state.broken;

  if (wasBroken) {
    beginPress(pt.x, pt.y, ev.pointerId);
    activePointerId = ev.pointerId;
    try { els.stage.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    return;
  }

  if (beginPress(pt.x, pt.y, ev.pointerId)) {
    activePointerId = ev.pointerId;
    try { els.stage.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
  } else {
    toast('要按在商品上才能蓄力哦');
    tipFlash('按在商品上 · 空白处不算', '', 1200);
  }
}

function onStagePointerMove(ev) {
  if (ev.pointerId !== activePointerId) return;
  if (!state.hold && !state.coreHold) return;
  const pt = setPointerDesign(ev);
  if (state.hold) {
    state.hold.x = pt.x;
    state.hold.y = pt.y;
  } else if (state.coreHold) {
    state.coreHold.x = pt.x;
    state.coreHold.y = pt.y;
  }
}

function onStagePointerUp(ev) {
  if (ev.pointerId !== activePointerId) return;
  activePointerId = null;
  const pt = setPointerDesign(ev);
  if (state.hold) {
    state.hold.x = pt.x;
    state.hold.y = pt.y;
  } else if (state.coreHold) {
    state.coreHold.x = pt.x;
    state.coreHold.y = pt.y;
  }
  releasePress(nowMs());
  try { if (els.stage.hasPointerCapture(ev.pointerId)) els.stage.releasePointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
}

function onStageKeyDown(ev) {
  if (ev.code !== 'Space' && ev.code !== 'Enter') return;
  if (ev.repeat) return;
  ev.preventDefault();
  if (state.hold || state.coreHold) return;
  unlockAudio();
  const x = CX;
  const y = CY - 30;
  if (state.broken) beginPress(x, y, 'keyboard');
  else if (beginPress(x, y, 'keyboard')) activePointerId = null;
}

function onStageKeyUp(ev) {
  if (ev.code !== 'Space' && ev.code !== 'Enter') return;
  ev.preventDefault();
  if (state.hold || state.coreHold) releasePress(nowMs());
}

function syncSoundButton() {
  if (!els.sound) return;
  els.sound.setAttribute('aria-pressed', String(soundOn));
  els.soundState.textContent = soundOn ? '开' : '关';
}

function toggleSound() {
  soundOn = !soundOn;
  try { localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); } catch (err) { /* ignore */ }
  syncSoundButton();
  if (soundOn) {
    unlockAudio();
    playUi();
    toast('音效：开');
  } else {
    toast('音效：关');
  }
}

function onClearArchive() {
  memory = { done: {}, log: [] };
  try { localStorage.removeItem(MEMORY_KEY); } catch (err) { /* ignore */ }
  state.active = 0;
  resetSession();
  applyProductInfo();
  renderArchive();
  playUi();
  toast('图鉴已清空，重新开捏');
  announce('夜班图鉴已清空，当前商品已复位。');
}

function onKeyGlobal(ev) {
  if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
  if (ev.code === 'KeyM') { toggleSound(); }
  if (ev.code === 'KeyR' && !ev.metaKey && !ev.ctrlKey) {
    selectProduct((state.active + 1) % PRODUCTS.length, 'key');
    toast(`换了一件 · ${currentProduct().name}`);
  }
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

function boot() {
  buildChips();
  syncSoundButton();
  renderArchive();
  resetSession();
  applyProductInfo();

  els.stage.addEventListener('pointerdown', onStagePointerDown);
  els.stage.addEventListener('pointermove', onStagePointerMove);
  els.stage.addEventListener('pointerup', onStagePointerUp);
  els.stage.addEventListener('pointercancel', onStagePointerUp);
  els.stage.addEventListener('lostpointercapture', () => {
    if (activePointerId != null) {
      activePointerId = null;
      if (state.hold || state.coreHold) releasePress(nowMs());
    }
  });
  els.stage.addEventListener('keydown', onStageKeyDown);
  els.stage.addEventListener('keyup', onStageKeyUp);
  els.stage.addEventListener('blur', () => {
    if (state.hold || state.coreHold) releasePress(nowMs());
  });

  els.sound.addEventListener('click', toggleSound);
  els.again.addEventListener('click', () => {
    resetSession();
    applyProductInfo();
    renderArchive();
    playUi();
    els.stage.focus({ preventScroll: true });
  });
  els.nextProduct.addEventListener('click', () => {
    selectProduct((state.active + 1) % PRODUCTS.length, 'button');
    els.stage.focus({ preventScroll: true });
  });

  els.album.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-pick]');
    if (!btn) return;
    const idx = Number(btn.dataset.pick);
    if (Number.isInteger(idx)) selectProduct(idx, 'album');
  });

  els.clear.addEventListener('click', onClearArchive);
  window.addEventListener('keydown', onKeyGlobal);
  window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { capture: true });
  document.addEventListener('visibilitychange', () => { frame.last = performance.now(); });

  // ResizeObserver isn't strictly needed because frame() checks the rect
  // every RAF, but observing it lets us wake the canvas instantly on layout.
  if (window.ResizeObserver) new ResizeObserver(() => { frame.last = performance.now(); }).observe(els.stage);

  window.__squishy = {
    get state() {
      const p = currentProduct();
      return {
        ready: state.ready, active: state.active, id: p.id, name: p.name,
        crisp: state.crisp, cracks: state.cracks.length, hits: state.hits,
        crits: state.crits, combo: state.combo, bestCombo: state.bestCombo,
        holding: !!state.hold, coreHolding: !!state.coreHold,
        broken: state.broken, verdict: state.verdict, squeezes: state.squeezes,
        squish: state.sq, coreSquish: state.coreSq,
        done: Object.keys(memory.done).filter((id) => validIds.has(id)).length,
        sound: soundOn, log: memory.log.length,
      };
    },
    album: () => JSON.parse(JSON.stringify(memory)),
    select: (i) => selectProduct(i, 'api'),
    reset: () => { resetSession(); applyProductInfo(); renderArchive(); },
    clear: () => onClearArchive(),
    press: (x = CX, y = CY - 30) => beginPress(x, y, 'api'),
    release: () => releasePress(nowMs()),
    corePress: (x = CX, y = CY) => beginPress(x, y, 'api'),
    pressFor: (ms = 700, x = CX, y = CY - 30) => {
      if (state.hold || state.coreHold) return false;
      if (!beginPress(x, y, 'api')) return false;
      const hold = state.hold || state.coreHold;
      if (hold) hold.startAt = nowMs() - ms;
      if (state.hold) { state.chargeAnnounced = ms >= CRIT_FROM; }
      return true;
    },
    hitAt: (x, y, ms = 700) => {
      if (state.broken) return false;
      const ok = beginPress(x, y, 'api');
      if (!ok) return false;
      state.hold.startAt = nowMs() - ms;
      state.chargeAnnounced = ms >= CRIT_FROM;
      releasePress(nowMs());
      return true;
    },
    forceBreak: () => {
      if (state.broken) return false;
      state.crisp = 0.01;
      state.cracks.push({
        x: 0, y: -10, at: nowMs(), crit: false,
        paths: buildCrack(currentProduct(), 0, -10, 991),
      });
      state.hits = Math.max(1, state.hits);
      breakProduct(nowMs());
      return true;
    },
    toggleSound: () => toggleSound(),
  };

  requestAnimationFrame(frame);
}

boot();
