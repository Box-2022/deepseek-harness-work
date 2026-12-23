/* ==========================================================================
   雨夜のコンビニ — Rainy Corner · Sculta Edition
   viewer.js — loads the Sculta-exported GLB and stages a rainy night diorama.

   URL parameters (handy for screenshots and links):
     ?view=corner|front|top   initial camera view
     ?still=1                 no intro camera move, no auto orbit, no assembly intro
     ?noanim=1                skip the staged assembly intro only
     ?ui=0                    hide all on-screen chrome (clean captures)
     ?rain=0|1|2              light / medium / heavy rainfall
     ?sound=0|1               initial rain sound preference (field recordings, on by default)
     ?walk=1                  start in first-person walk mode (no pointer lock)
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createSquishyShop } from './squishy-shop.js';

/* --------------------------------------------------------------------------
   DOM handles & flags
   -------------------------------------------------------------------------- */

const canvas = document.getElementById('scene');
const body = document.body;
const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loaderBar');
const loaderPct = document.getElementById('loaderPct');
const loaderStatus = document.getElementById('loaderStatus');
const btnAuto = document.getElementById('btnAuto');
const btnRain = document.getElementById('btnRain');
const btnSound = document.getElementById('btnSound');
const soundWake = document.getElementById('soundWake');
const btnReplay = document.getElementById('btnReplay');
const btnFull = document.getElementById('btnFull');
const btnWalk = document.getElementById('btnWalk');
const walkLabel = document.getElementById('walkLabel');
const walkStick = document.getElementById('walkStick');
const walkStickNub = document.getElementById('walkStickNub');
const rainLabel = document.getElementById('rainLabel');
const viewButtons = Array.from(document.querySelectorAll('.view-btn'));
const statTris = document.getElementById('statTris');

const params = new URLSearchParams(window.location.search);
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = params.has('still') || prefersReduced;
const noAnim = params.has('noanim') || still;
const autoWalk = params.get('walk') === '1';
if (params.get('ui') === '0') body.classList.add('ui-off');
const touchCapable =
  window.matchMedia('(any-pointer: coarse)').matches ||
  navigator.maxTouchPoints > 0 ||
  'ontouchstart' in window;
if (touchCapable) body.classList.add('has-touch');
// Hybrid laptops and browsers with only touch events exposed can miss the
// media query at load time; the first real finger contact upgrades the UI.
window.addEventListener(
  'pointerdown',
  (event) => {
    if (event.pointerType === 'touch') body.classList.add('has-touch');
  },
  { capture: true, passive: true },
);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/* --------------------------------------------------------------------------
   Views
   -------------------------------------------------------------------------- */

const VIEWS = {
  corner: {
    pos: new THREE.Vector3(24.15, 17.85, 29.09),
    target: new THREE.Vector3(-0.5, -1.5, -0.35),
  },
  front: {
    pos: new THREE.Vector3(-0.5, 8.6, 30.5),
    target: new THREE.Vector3(-0.5, 2.5, -0.8),
  },
  top: {
    pos: new THREE.Vector3(-0.5, 48, 9.5),
    target: new THREE.Vector3(-0.5, 0.0, -0.5),
  },
};
const INTRO = {
  pos: new THREE.Vector3(0.8, 15.4, 41),
  target: new THREE.Vector3(-0.5, 2.3, -0.5),
};
const requestedView = VIEWS[params.get('view')] ? params.get('view') : 'corner';

/* Phones in portrait have a very narrow field of view — pull the preset
   cameras back a little so the whole shop stays in frame. */
function viewPose(name) {
  const view = VIEWS[name];
  const scale = clamp(0.66 / camera.aspect, 1, 1.75);
  return {
    pos: view.target.clone().add(view.pos.clone().sub(view.target).multiplyScalar(scale)),
    target: view.target.clone(),
  };
}

/* --------------------------------------------------------------------------
   Renderer
   -------------------------------------------------------------------------- */

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
} catch (error) {
  loaderStatus.textContent = '无法启动 WebGL —— 请使用支持 WebGL 2 的浏览器。';
  loaderEl.classList.add('is-error');
  throw error;
}

renderer.setClearColor(0x050811, 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x050b15, 0.0155);

const camera = new THREE.PerspectiveCamera(
  35,
  window.innerWidth / Math.max(1, window.innerHeight),
  0.1,
  600,
);
camera.position.copy(VIEWS[requestedView].pos);

function getDpr() {
  return Math.min(window.devicePixelRatio || 1, 1.75);
}

renderer.setPixelRatio(getDpr());
renderer.setSize(window.innerWidth, window.innerHeight, false);

/* --------------------------------------------------------------------------
   Environment, sky & ground
   -------------------------------------------------------------------------- */

const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnvironment = new RoomEnvironment();
const envTarget = pmrem.fromScene(roomEnvironment, 0.045);
scene.environment = envTarget.texture;
scene.environmentIntensity = 0.14;
roomEnvironment.dispose?.();
pmrem.dispose();

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: {
    uZenith: { value: new THREE.Color(0x03060e) },
    uHorizon: { value: new THREE.Color(0x0a1624) },
    uLow: { value: new THREE.Color(0x1a3348) },
  },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vDir;
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uLow;
    void main() {
      vec3 d = normalize(vDir);
      float t = smoothstep(-0.06, 0.72, d.y);
      vec3 c = mix(uHorizon, uZenith, t);
      float glow = pow(max(0.0, 1.0 - abs(d.y)), 4.0);
      c += uLow * glow * 0.28;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 16), skyMaterial);
sky.frustumCulled = false;
sky.renderOrder = -10;
scene.add(sky);

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.38, 'rgba(255,255,255,0.46)');
  grad.addColorStop(0.72, 'rgba(255,255,255,0.1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const glowTexture = makeGlowTexture();

/* dark glossy plinth the diorama sits on */
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(90, 96),
  new THREE.MeshStandardMaterial({
    color: 0x060b13,
    roughness: 0.42,
    metalness: 0.32,
    envMapIntensity: 0.45,
  }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.3;
ground.receiveShadow = true;
scene.add(ground);

/* soft pool of night light around the plinth */
const underGlow = new THREE.Mesh(
  new THREE.PlaneGeometry(44, 44),
  new THREE.MeshBasicMaterial({
    map: glowTexture,
    color: 0x34506b,
    opacity: 0.16,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }),
);
underGlow.rotation.x = -Math.PI / 2;
underGlow.position.y = -1.294;
scene.add(underGlow);

/* --------------------------------------------------------------------------
   Lighting
   -------------------------------------------------------------------------- */

scene.add(new THREE.HemisphereLight(0x8aa4cf, 0x0a1019, 0.22));

const moon = new THREE.DirectionalLight(0xa8c1f0, 0.5);
moon.position.set(-13, 21, 13);
moon.target.position.set(-1, 0, 0);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.camera.near = 1;
moon.shadow.camera.far = 60;
moon.shadow.camera.left = -18;
moon.shadow.camera.right = 18;
moon.shadow.camera.top = 18;
moon.shadow.camera.bottom = -18;
moon.shadow.camera.updateProjectionMatrix();
moon.shadow.bias = -0.0007;
moon.shadow.normalBias = 0.035;
moon.shadow.radius = 2;
scene.add(moon, moon.target);

const WARM_LIGHTS = [
  // store interior — key, left, right
  { color: 0xffcf95, intensity: 26, distance: 15, x: -0.8, y: 2.52, z: -2.8 },
  { color: 0xffc282, intensity: 11, distance: 12, x: -3.9, y: 2.35, z: -3.8 },
  { color: 0xffe2b8, intensity: 8, distance: 11, x: 2.3, y: 2.35, z: -3.4 },
  // warm wash under the canopy
  { color: 0xffd7a2, intensity: 3.6, distance: 7, x: -0.8, y: 4.35, z: 1.6 },
  // warm spill from the shop window onto the forecourt
  { color: 0xffc98a, intensity: 9, distance: 10, x: -0.8, y: 1.9, z: 2.6 },
  // vending machines, side door, rear door, house windows, alley lamp
  { color: 0xb8dcff, intensity: 4, distance: 5, x: 5.4, y: 1.5, z: -3.25 },
  { color: 0xffbf7a, intensity: 2.8, distance: 4, x: 4.95, y: 2.4, z: -5.3 },
  { color: 0xffc37d, intensity: 2.8, distance: 4.5, x: -2.05, y: 2.3, z: -7.4 },
  { color: 0xffb163, intensity: 3.6, distance: 6, x: -8.85, y: 4.1, z: -1.7 },
  { color: 0xffc588, intensity: 2, distance: 3.2, x: -6.0, y: 2.2, z: -0.85 },
];
const warmLights = [];
for (const l of WARM_LIGHTS) {
  const light = new THREE.PointLight(l.color, l.intensity, l.distance, 2);
  light.position.set(l.x, l.y, l.z);
  warmLights.push(light);
  scene.add(light);
}

/* the tall corner street lamp */
const streetLamp = new THREE.SpotLight(0xffc07a, 68, 24, 0.63, 0.72, 1.8);
streetLamp.position.set(-6.55, 5.82, 7.55);
streetLamp.target.position.set(-6.35, 0.1, 6.9);
scene.add(streetLamp, streetLamp.target);

/* soft additive halos around practical lights */
function addHalo(x, y, z, sx, sy, color, opacity) {
  const material = new THREE.SpriteMaterial({
    map: glowTexture,
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.position.set(x, y, z);
  sprite.scale.set(sx, sy, 1);
  sprite.renderOrder = 3;
  scene.add(sprite);
  return sprite;
}
addHalo(-6.55, 5.9, 7.55, 3.6, 3.6, 0xffb565, 0.34);
addHalo(-0.8, 2.0, 0.82, 9.5, 4.6, 0xffc17a, 0.05);
addHalo(5.36, 1.45, -3.4, 2.0, 2.0, 0x9dccff, 0.12);
addHalo(-8.88, 4.05, -1.9, 2.4, 2.4, 0xffb267, 0.15);
addHalo(-2.05, 2.3, -7.35, 1.8, 1.8, 0xffb872, 0.2);
addHalo(4.75, 2.35, -5.3, 1.5, 1.5, 0xffb872, 0.15);
addHalo(-6.0, 2.25, -0.8, 1.2, 1.2, 0xffbe7f, 0.17);

/* --------------------------------------------------------------------------
   Post-processing
   -------------------------------------------------------------------------- */

const composer = new EffectComposer(renderer);
composer.renderTarget1.samples = 4;
composer.renderTarget2.samples = 4;

const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.46,
  0.5,
  0.9,
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

/* Approaching the shop on foot switches to a calmer lighting profile: the
   point lights, emissive strips and bloom are dialled down together so the
   shelves and products stay readable instead of clipping to white. The
   profile fades in by distance from the storefront and fades out when you
   back away or leave walk mode, so the street keeps its original lighting. */
const WALK_LIGHTING = {
  pointScale: 0.2,
  emissiveScale: 0.8,
  bloomStrength: 0.14,
  bloomRadius: 0.32,
  bloomThreshold: 1.02,
};
const walkLighting = {
  amount: 0,
  baseLights: warmLights.map((light) => light.intensity),
  baseBloom: {
    strength: bloomPass.strength,
    radius: bloomPass.radius,
    threshold: bloomPass.threshold,
  },
  emissives: [],
};

/* --------------------------------------------------------------------------
   Orbit controls
   -------------------------------------------------------------------------- */

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.minDistance = 9;
controls.maxDistance = 100;
controls.minPolarAngle = 0.08;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.78;
controls.autoRotateSpeed = 0.4;
controls.target.copy(VIEWS[requestedView].target);
controls.autoRotate = !still;
controls.update();

/* --------------------------------------------------------------------------
   Rain
   -------------------------------------------------------------------------- */

const RAIN_LEVELS = [
  { name: '细雨', count: 800, opacity: 0.24, speed: 0.9, rainRate: 0.18, wetTarget: 0.78, wetTau: 35, eaveFlow: 0.5, roofSplashes: 34 },
  { name: '中雨', count: 1600, opacity: 0.32, speed: 1.0, rainRate: 1.0, wetTarget: 1.0, wetTau: 10, eaveFlow: 0.8, roofSplashes: 68 },
  { name: '暴雨', count: 2800, opacity: 0.43, speed: 1.15, rainRate: 1.66, wetTarget: 1.0, wetTau: 7, eaveFlow: 1.0, roofSplashes: 120 },
];
/* Weather model: two separate reservoirs instead of one wetness scalar.
   - surfaceWet (0..1): how soaked the paving / roof surface is. Drizzle wets
     it slowly; heavier rain soaks it faster; it dries slowly when rain eases.
   - standingWater (0..2): water lying on the street. Rain pours in at a rate
     set by the (smoothed) rain level; the ground drains it at a base
     infiltration rate plus a head-dependent outflow. Drizzle never builds
     standing water (~0.06), medium rain fills every puddle (~1.08), and heavy
     rain floods the street with water surfaces well beyond them (~1.9).
     Switching levels moves both states smoothly because they follow
     exponential / ODE relaxation, never a direct assignment. */
const RAIN_VISUAL_TAU = 2.2; // s, crossfade for drop count / opacity / speed
const RAIN_DRY_TAU = 55; // s, surface drying time constant
const WATER_INFLOW = 0.062; // standing water inflow per unit rain rate (1/s)
const WATER_BASE_DRAIN = 0.008; // infiltration / gutter floor (1/s)
const WATER_DRAIN = 0.05; // head-driven drain coefficient (1/s)
const WATER_MAX = 2.0;
const WATER_OVERFLOW_START = 1.05; // above this, puddles brim over and spread
const WATER_OVERFLOW_FULL = 1.9;
const RAIN_MAX = Math.max(...RAIN_LEVELS.map((l) => l.count));
const rainGeo = new THREE.BufferGeometry();
const rainPositions = new Float32Array(RAIN_MAX * 6);
rainGeo.setAttribute(
  'position',
  new THREE.BufferAttribute(rainPositions, 3).setUsage(THREE.DynamicDrawUsage),
);
const rainMaterial = new THREE.LineBasicMaterial({
  color: 0xa9c4ea,
  transparent: true,
  opacity: RAIN_LEVELS[1].opacity,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  fog: true,
});
const rainMesh = new THREE.LineSegments(rainGeo, rainMaterial);
rainMesh.frustumCulled = false;
rainMesh.renderOrder = 5;
scene.add(rainMesh);

const RAIN_WIND_X = 1.05;
const RAIN_WIND_Z = 0.32;
const drops = [];
for (let i = 0; i < RAIN_MAX; i++) {
  drops.push({
    x: (Math.random() - 0.5) * 34,
    y: -1.15 + Math.random() * 20,
    z: (Math.random() - 0.5) * 34,
    len: 0.28 + Math.random() * 0.5,
    speed: 9 + Math.random() * 6,
  });
}
let rainLevel = (() => {
  const q = Number.parseInt(params.get('rain') ?? '1', 10);
  return Number.isFinite(q) ? clamp(q, 0, RAIN_LEVELS.length - 1) : 1;
})();
// Both the visual rain and the ground response are smoothed. rainLevel is the
// selected target; rainMix follows it continuously (0 = drizzle, 2 = downpour)
// so switching never snaps drops, splashes or the road state.
let rainMix = rainLevel;
let surfaceWet = 0.08;
let standingWater = 0;

function rainProfileAt(mix) {
  const m = clamp(mix, 0, RAIN_LEVELS.length - 1);
  const i = Math.min(Math.floor(m), RAIN_LEVELS.length - 2);
  const t = m - i;
  const a = RAIN_LEVELS[i];
  const b = RAIN_LEVELS[i + 1];
  const lerp = (key) => a[key] + (b[key] - a[key]) * t;
  const rainRate = lerp('rainRate');
  return {
    count: lerp('count'),
    opacity: lerp('opacity'),
    speed: lerp('speed'),
    rainRate,
    wetTarget: lerp('wetTarget'),
    wetTau: lerp('wetTau'),
    eaveFlow: lerp('eaveFlow'),
    roofSplashes: lerp('roofSplashes'),
    waterEq: (rainRate * WATER_INFLOW - WATER_BASE_DRAIN) / WATER_DRAIN,
  };
}

function applyRainLevel() {
  const level = RAIN_LEVELS[rainLevel];
  rainLabel.textContent = level.name;
  btnRain.setAttribute('aria-label', `切换雨量（当前：${level.name}）`);
}
applyRainLevel();

function setRain(next) {
  const index = Math.round(Number(next));
  if (!Number.isFinite(index)) return false;
  const clamped = clamp(index, 0, RAIN_LEVELS.length - 1);
  if (clamped === rainLevel) return false;
  rainLevel = clamped;
  applyRainLevel();
  applyRainSoundLevel();
  return true;
}

function cycleRain() {
  setRain((rainLevel + 1) % RAIN_LEVELS.length);
}

function resetRainDrop(d) {
  d.y = 17 + Math.random() * 4;
  d.x = (Math.random() - 0.5) * 34;
  d.z = (Math.random() - 0.5) * 34;
}

function updateRain(dt) {
  const profile = rainProfileAt(rainMix);
  const active = Math.min(RAIN_MAX, Math.round(profile.count));
  rainGeo.setDrawRange(0, active * 2);
  rainMaterial.opacity = profile.opacity;
  const speedScale = profile.speed;
  for (let i = 0; i < active; i++) {
    const d = drops[i];
    d.y -= d.speed * speedScale * dt;
    d.x += RAIN_WIND_X * dt;
    d.z += RAIN_WIND_Z * dt;
    if (d.y < -1.15) {
      resetRainDrop(d);
    }
    let roofY = roofSurfaceHeightAt(d.x, d.z);
    if (roofY !== null && d.y <= roofY) {
      resetRainDrop(d);
      roofY = roofSurfaceHeightAt(d.x, d.z);
    }
    const o = i * 6;
    const tTop = d.len / d.speed;
    /* Roof and canopy surfaces stop the drops; only areas without any overhead
       cover stay dry inside the store footprint. */
    const insideStore =
      d.x > -6.25 && d.x < 4.65 && d.z > -6.85 && d.z < 1.05;
    if (insideStore && roofY === null) {
      rainPositions[o] = rainPositions[o + 3] = d.x;
      rainPositions[o + 1] = rainPositions[o + 4] = -100;
      rainPositions[o + 2] = rainPositions[o + 5] = d.z;
      continue;
    }
    rainPositions[o] = d.x;
    rainPositions[o + 1] = d.y;
    rainPositions[o + 2] = d.z;
    rainPositions[o + 3] = d.x - RAIN_WIND_X * tTop;
    rainPositions[o + 4] = d.y + d.len;
    rainPositions[o + 5] = d.z - RAIN_WIND_Z * tTop;
  }
  rainGeo.attributes.position.needsUpdate = true;
}

/* --------------------------------------------------------------------------
   Rain soundscape — real CC0 field recordings mixed with Web Audio.

   Four loops cut from recordings made in the same courtyard (credits in
   assets/audio/README.md): rain-light / rain-medium / rain-heavy are the
   three beds, rain-detail is a quiet close-up spout layer. Each loop was
   RMS-normalised and cross-faded at its seam so it loops without a click.
   Changing the rain level cross-fades the three beds and scales the detail
   layer.

   The AudioContext is created at page load and a resume() is attempted
   straight away, so browsers that allow autoplay start the rain immediately.
   When the browser blocks it until a gesture, #soundWake asks for one click
   (anywhere); the first gesture only wakes audio and does not toggle the
   sound off.
   -------------------------------------------------------------------------- */

const SOUND_PREF_KEY = 'rainy-corner-sound';
const RAIN_AUDIO_FILES = {
  light: new URL('../assets/audio/rain-light.mp3', import.meta.url).href,
  medium: new URL('../assets/audio/rain-medium.mp3', import.meta.url).href,
  heavy: new URL('../assets/audio/rain-heavy.mp3', import.meta.url).href,
  detail: new URL('../assets/audio/rain-detail.mp3', import.meta.url).href,
};
const RAIN_SOUND_LEVELS = [
  { bed: 'light', detailGain: 0.36 },
  { bed: 'medium', detailGain: 0.58 },
  { bed: 'heavy', detailGain: 0.82 },
];

let soundEnabled = (() => {
  const q = params.get('sound');
  if (q === '0') return false;
  if (q === '1') return true;
  try {
    return window.localStorage.getItem(SOUND_PREF_KEY) !== 'off';
  } catch (error) {
    return true;
  }
})();
let rainAudio = null;
let soundWakeGuardUntil = 0;

function createRainAudio() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  let ctx;
  try {
    ctx = new AudioCtor({ latencyHint: 'playback' });
  } catch (error) {
    ctx = new AudioCtor();
  }
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  master.connect(analyser);
  return { ctx, master, analyser, layers: {}, ready: false, failed: false };
}

function glideAudioParam(param, value, ctx, timeConstant = 0.16) {
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, timeConstant);
}

function setLayerGain(key, value, timeConstant) {
  const layer = rainAudio.layers[key];
  if (layer) glideAudioParam(layer.gain, value, rainAudio.ctx, timeConstant);
}

function applyRainSoundLevel() {
  if (!rainAudio || !rainAudio.ready) return;
  const profile = RAIN_SOUND_LEVELS[rainLevel];
  for (const key of ['light', 'medium', 'heavy']) {
    setLayerGain(key, key === profile.bed ? 1 : 0, 0.38);
  }
  setLayerGain('detail', profile.detailGain, 0.3);
}

function soundIsWaiting() {
  return !!(
    soundEnabled &&
    rainAudio &&
    rainAudio.ready &&
    !rainAudio.failed &&
    rainAudio.ctx.state !== 'running'
  );
}

function syncSoundButton() {
  btnSound.setAttribute('aria-pressed', String(soundEnabled));
  const waiting = soundIsWaiting();
  btnSound.title = !soundEnabled
    ? '雨声：关（M）'
    : waiting
      ? '雨声：点击任意处开启（M）'
      : '雨声：开（M）';
  btnSound.setAttribute(
    'aria-label',
    !soundEnabled ? '雨声：关' : waiting ? '雨声：点击任意处开启' : '雨声：开',
  );
  soundWake.hidden = !waiting;
}

function failRainAudio(error) {
  console.warn('雨声素材加载失败：', error);
  if (rainAudio) rainAudio.failed = true;
  soundEnabled = false;
  btnSound.disabled = true;
  btnSound.title = '雨声加载失败';
  syncSoundButton();
}

async function loadRainAudio(audio) {
  const keys = Object.keys(RAIN_AUDIO_FILES);
  const entries = await Promise.all(
    keys.map(async (key) => {
      const response = await fetch(RAIN_AUDIO_FILES[key]);
      if (!response.ok) throw new Error(`rain audio ${key}: HTTP ${response.status}`);
      const data = await response.arrayBuffer();
      return [key, await audio.ctx.decodeAudioData(data)];
    }),
  );
  if (audio !== rainAudio) return;

  for (const [key, buffer] of entries) {
    const source = audio.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = audio.ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(audio.master);
    source.start();
    audio.layers[key] = gain;
  }

  audio.ready = true;
  applyRainSoundLevel();
  syncSoundButton();
  glideAudioParam(audio.master.gain, soundEnabled ? 1 : 0, audio.ctx, 0.24);
  if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
}

function ensureRainAudio() {
  if (!soundEnabled) return null;
  if (rainAudio) {
    if (rainAudio.ready && rainAudio.ctx.state === 'suspended') rainAudio.ctx.resume().catch(() => {});
    return rainAudio;
  }
  let audio = null;
  try {
    audio = createRainAudio();
  } catch (error) {
    console.warn('无法创建 AudioContext：', error);
  }
  if (!audio) {
    failRainAudio(new Error('Web Audio not available'));
    return null;
  }
  rainAudio = audio;
  audio.ctx.addEventListener('statechange', syncSoundButton);
  loadRainAudio(audio).catch(failRainAudio);
  audio.ctx.resume().catch(() => {});
  syncSoundButton();
  return rainAudio;
}

function toggleSound() {
  /* The click that wakes a suspended context is the first gesture — let it
     start the rain rather than toggling the sound straight back off. */
  if (soundEnabled && performance.now() < soundWakeGuardUntil) return;
  soundEnabled = !soundEnabled;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, soundEnabled ? 'on' : 'off');
  } catch (error) {
    /* private mode: the toggle still works for this visit */
  }
  syncSoundButton();
  if (soundEnabled) {
    ensureRainAudio();
    if (rainAudio && rainAudio.ctx.state === 'suspended') rainAudio.ctx.resume().catch(() => {});
    if (rainAudio) glideAudioParam(rainAudio.master.gain, 1, rainAudio.ctx, 0.14);
  } else if (rainAudio) {
    glideAudioParam(rainAudio.master.gain, 0, rainAudio.ctx, 0.1);
  }
}

function wakeRainAudio() {
  if (!soundEnabled || !rainAudio) return;
  if (rainAudio.ctx.state !== 'running') {
    soundWakeGuardUntil = performance.now() + 600;
    rainAudio.ctx.resume().catch(() => {});
  }
}

syncSoundButton();
if (soundEnabled) ensureRainAudio();
window.addEventListener('pointerdown', wakeRainAudio, { capture: true, passive: true });
window.addEventListener('keydown', wakeRainAudio, true);

/* --------------------------------------------------------------------------
   Puddle ripples
   -------------------------------------------------------------------------- */

const rippleGroup = new THREE.Group();
rippleGroup.name = 'ripples';
scene.add(rippleGroup);
const ripples = [];
let ripplesReady = false;
const RIPPLE_MAX = 44;

/* Each puddle sits in a slightly different depression: shallow ones brim over
   as soon as a little water collects, deeper ones need more. A puddle is only
   visible once standingWater passes its start level, so drizzle leaves the
   street wet but puddle-free, medium rain gradually fills every puddle, and a
   downpour pushes past the overflow threshold so they spread into much larger
   water surfaces. */
const PUDDLE_FILL = {
  puddle_6: { start: 0.14, span: 0.28 },
  puddle_5: { start: 0.18, span: 0.3 },
  puddle_4: { start: 0.24, span: 0.32 },
  puddle_3: { start: 0.33, span: 0.34 },
  puddle_2: { start: 0.42, span: 0.36 },
  puddle_1: { start: 0.52, span: 0.38 },
};
const PUDDLE_FILL_DEFAULT = { start: 0.3, span: 0.35 };

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function puddleFill(p, water = standingWater) {
  return smoothstep(p.start, p.start + p.span, water);
}

function setupRipples() {
  const puddles = [];
  model.updateMatrixWorld(true);
  for (const rec of weather.puddles) {
    const box = new THREE.Box3().setFromObject(rec.mesh);
    if (box.isEmpty()) continue;
    puddles.push({
      rec,
      x: (box.min.x + box.max.x) * 0.5,
      z: (box.min.z + box.max.z) * 0.5,
      y: box.max.y + 0.006,
      rx: (box.max.x - box.min.x) * 0.5,
      rz: (box.max.z - box.min.z) * 0.5,
    });
  }
  if (!puddles.length) return;

  const ringGeo = new THREE.RingGeometry(0.088, 0.102, 26);
  for (let i = 0; i < RIPPLE_MAX; i++) {
    const material = new THREE.MeshBasicMaterial({
      color: 0xa9c9ef,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(ringGeo, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 4;
    mesh.visible = false;
    rippleGroup.add(mesh);
    const ripple = { mesh, material, t: 0, dur: 1.5, puddle: null, fill: 0 };
    resetRipple(ripple, puddles);
    ripple.t = Math.random() * ripple.dur;
    ripples.push(ripple);
  }
  ripplesReady = true;
}

function resetRipple(ripple, puddles) {
  if (!puddles) puddles = ripple.__puddles;
  ripple.__puddles = puddles;
  const eligible = [];
  for (const p of puddles) {
    const fill = puddleFill(p.rec);
    if (fill > 0.22) eligible.push({ p, fill });
  }
  if (!eligible.length) {
    ripple.puddle = null;
    ripple.fill = 0;
    ripple.mesh.visible = false;
    return;
  }
  const pick = eligible[Math.floor(Math.random() * eligible.length)];
  const p = pick.p;
  const angle = Math.random() * Math.PI * 2;
  const rr = Math.sqrt(Math.random()) * 0.45 * (0.55 + 0.45 * pick.fill);
  ripple.puddle = p;
  ripple.fill = pick.fill;
  ripple.mesh.position.set(
    p.x + Math.cos(angle) * rr * p.rx,
    p.y,
    p.z + Math.sin(angle) * rr * p.rz,
  );
  ripple.dur = 1.25 + Math.random() * 1.1;
  ripple.t = 0;
}

function updateRipples(dt) {
  if (!ripplesReady) return;
  const profile = rainProfileAt(rainMix);
  const water = clamp(standingWater, 0, 1);
  const overflow = smoothstep(WATER_OVERFLOW_START, WATER_OVERFLOW_FULL, standingWater);
  // Ripples need both falling rain and water to land in. Medium rain fills the
  // puddles (up to 26 ripples); a downpour adds another 18 across the flood.
  const activity = clamp(profile.rainRate * (0.12 + 0.88 * water), 0, 1);
  const active = Math.min(ripples.length, Math.round(2 + 24 * activity + 18 * overflow));
  const opacityBase = 0.12 + 0.36 * water;
  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    if (i >= active) {
      r.mesh.visible = false;
      continue;
    }
    r.t += dt;
    if (r.t >= r.dur || !r.puddle) resetRipple(r);
    if (!r.puddle) {
      r.mesh.visible = false;
      continue;
    }
    const fill = puddleFill(r.puddle.rec);
    if (fill < 0.18) {
      r.mesh.visible = false;
      continue;
    }
    const p = clamp(r.t / r.dur, 0, 1);
    const e = 1 - (1 - p) * (1 - p);
    r.mesh.visible = true;
    r.mesh.scale.setScalar((0.32 + e * 2.05) * (0.62 + 0.38 * fill) * (1 + 0.12 * overflow));
    r.material.opacity = Math.sin(Math.PI * p) * opacityBase * (0.65 + 0.35 * fill);
  }
}

/* --------------------------------------------------------------------------
   Weather detail: wet surfaces, roof splashes and eave drips
   -------------------------------------------------------------------------- */

const weatherFxGroup = new THREE.Group();
weatherFxGroup.name = 'weather-fx';
scene.add(weatherFxGroup);

const weather = {
  ready: false,
  groundMaterials: [],
  roofMaterials: [],
  puddles: [],
};
const rainRoofZones = [];
const rainRoofSamples = [];
const roofSplashes = [];
let roofSplashMesh = null;
let roofSplashAccumulator = 0;
let roofSplashCursor = 0;
let roofSplashActive = 0;
const ROOF_SPLASH_MAX = 128;

const eaveSegments = [];
let eaveTotalLength = 0;
const eaveDrips = [];
let eaveLines = null;
let eaveMaterial = null;
let eaveActive = 0;
let eaveFlow = 0;
const EAVE_DRIP_MAX = 150;

const _weatherV1 = new THREE.Vector3();
const _weatherV2 = new THREE.Vector3();
const _weatherMatrix = new THREE.Matrix4();
const _weatherQuat = new THREE.Quaternion();
const _weatherColor = new THREE.Color();
const _splashColor = new THREE.Color(0.68, 0.82, 1.0);
const _splashZero = new THREE.Matrix4().makeScale(0, 0, 0);

function roofSurfaceHeightAt(x, z) {
  let best = null;
  for (const zone of rainRoofZones) {
    if (x < zone.x0 || x > zone.x1 || z < zone.z0 || z > zone.z1) continue;
    const h = zone.heightAt(x, z);
    if (h !== null && (best === null || h > best)) best = h;
  }
  return best;
}

function currentEaveFlow() {
  const profile = rainProfileAt(rainMix);
  return clamp(profile.eaveFlow * (0.5 + 0.5 * surfaceWet), 0, 1);
}

function setupWeather(model) {
  model.updateMatrixWorld(true);

  const groundNames = new Set([
    'asphalt',
    'pavement',
    'forecourt',
    'service_strip',
    'rear_alley',
    'curb',
    'tactile',
    'road_paint',
    'road_stopline',
    'parking_paint',
    'parking_stop',
    'stop_paint',
  ]);
  const groundSeen = new Set();
  const puddleMeshes = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (groundNames.has(m.name) && !groundSeen.has(m)) {
        groundSeen.add(m);
        weather.groundMaterials.push({
          material: m,
          color: m.color.clone(),
          roughness: m.roughness,
          metalness: m.metalness,
          envMapIntensity: m.envMapIntensity ?? 1,
        });
      }
    }
    if (/^puddle_/.test(o.name || '')) puddleMeshes.push(o);
  });

  for (const mesh of puddleMeshes) {
    mesh.geometry.computeBoundingBox();
    const center = mesh.geometry.boundingBox.getCenter(new THREE.Vector3());
    // Puddles share one source material in the GLB; clone it per mesh so each
    // puddle can fill, darken and recede on its own threshold.
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((m) => (m ? m.clone() : m))
      : mesh.material.clone();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const fill = PUDDLE_FILL[mesh.name] || PUDDLE_FILL_DEFAULT;
    weather.puddles.push({
      mesh,
      basePos: mesh.position.clone(),
      baseScale: mesh.scale.clone(),
      baseQuat: mesh.quaternion.clone(),
      center,
      start: fill.start,
      span: fill.span,
      materials: mats
        .filter(Boolean)
        .map((m) => ({
          material: m,
          color: m.color.clone(),
          opacity: m.opacity,
          roughness: m.roughness,
          metalness: m.metalness,
          envMapIntensity: m.envMapIntensity ?? 1,
        })),
    });
    mesh.visible = false;
  }

  // Roof meshes share materials with interior fixtures, so give the wet roof
  // its own material instances before touching their roughness/color.
  const roofMeshNames = [
    'store_roof_slab',
    'store_roof_parapet',
    'store_roof_ac_body',
    'store_roof_pipes',
    'store_canopy',
    'store_side_awning',
    'rear_door_canopy',
    'house_roof',
  ];
  for (const name of roofMeshNames) {
    const mesh = model.getObjectByName(name);
    if (!mesh || !mesh.isMesh) continue;
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((m) => (m ? m.clone() : m))
      : mesh.material.clone();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      weather.roofMaterials.push({
        material: m,
        color: m.color.clone(),
        roughness: m.roughness,
        metalness: m.metalness,
        envMapIntensity: m.envMapIntensity ?? 1,
      });
    }
  }

  const addFlatZone = (rectName, hitNames, sampleCount) => {
    const rect = model.getObjectByName(rectName);
    if (!rect) return;
    const box = new THREE.Box3().setFromObject(rect);
    if (box.isEmpty()) return;
    rainRoofZones.push({
      x0: box.min.x,
      x1: box.max.x,
      z0: box.min.z,
      z1: box.max.z,
      hitNames,
      sampleCount,
      heightAt: () => box.max.y,
    });
  };
  addFlatZone(
    'store_roof_slab',
    ['store_roof_slab', 'store_roof_parapet', 'store_roof_ac_body', 'store_roof_pipes'],
    260,
  );
  addFlatZone('store_canopy', ['store_canopy'], 90);
  addFlatZone('store_side_awning', ['store_side_awning'], 30);
  addFlatZone('rear_door_canopy', ['rear_door_canopy'], 8);

  const houseRoof = model.getObjectByName('house_roof');
  if (houseRoof) {
    const box = new THREE.Box3().setFromObject(houseRoof);
    if (!box.isEmpty()) {
      const peak = box.max.y;
      const base = box.min.y;
      const cx = (box.min.x + box.max.x) * 0.5;
      const cz = (box.min.z + box.max.z) * 0.5;
      const slopeX = (peak - base) / ((box.max.x - box.min.x) * 0.5);
      const slopeZ = (peak - base) / ((box.max.z - box.min.z) * 0.5);
      rainRoofZones.push({
        x0: box.min.x,
        x1: box.max.x,
        z0: box.min.z,
        z1: box.max.z,
        hitNames: ['house_roof'],
        sampleCount: 120,
        heightAt: (x, z) =>
          peak - Math.max(slopeX * Math.abs(x - cx), slopeZ * Math.abs(z - cz)),
      });
    }
  }

  const raycaster = new THREE.Raycaster();
  const rayOrigin = new THREE.Vector3();
  const rayDown = new THREE.Vector3(0, -1, 0);
  const upVec = new THREE.Vector3(0, 1, 0);
  for (const zone of rainRoofZones) {
    const meshes = zone.hitNames
      .map((name) => model.getObjectByName(name))
      .filter((o) => o && o.isMesh);
    if (!meshes.length) continue;
    let got = 0;
    let tries = 0;
    while (got < zone.sampleCount && tries < zone.sampleCount * 30) {
      tries++;
      rayOrigin.set(
        zone.x0 + Math.random() * (zone.x1 - zone.x0),
        14,
        zone.z0 + Math.random() * (zone.z1 - zone.z0),
      );
      raycaster.set(rayOrigin, rayDown);
      const hits = raycaster.intersectObjects(meshes, false);
      const hit = hits[0];
      if (!hit || !hit.face) continue;
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      if (normal.y < 0.25) continue;
      rainRoofSamples.push({
        point: hit.point.clone().addScaledVector(normal, 0.015),
        quat: new THREE.Quaternion().setFromUnitVectors(upVec, normal),
      });
      got++;
    }
  }

  if (rainRoofSamples.length) {
    const geo = new THREE.RingGeometry(0.06, 0.097, 20);
    geo.rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    roofSplashMesh = new THREE.InstancedMesh(geo, material, ROOF_SPLASH_MAX);
    roofSplashMesh.name = 'roof-splashes';
    roofSplashMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    roofSplashMesh.frustumCulled = false;
    roofSplashMesh.renderOrder = 5;
    weatherFxGroup.add(roofSplashMesh);
    _weatherColor.setRGB(0, 0, 0);
    for (let i = 0; i < ROOF_SPLASH_MAX; i++) {
      roofSplashes.push({ active: false, age: 0, dur: 1, size: 1, sample: 0 });
      roofSplashMesh.setMatrixAt(i, _splashZero);
      roofSplashMesh.setColorAt(i, _weatherColor);
    }
    roofSplashMesh.instanceMatrix.needsUpdate = true;
    roofSplashMesh.instanceColor.needsUpdate = true;
    for (let i = 0; i < ROOF_SPLASH_MAX; i++) {
      if (Math.random() < 0.55) spawnRoofSplash(true);
    }
  }

  const addEave = (ax, az, bx, bz, y) => {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.05) return;
    eaveSegments.push({ ax, az, bx, bz, y, len });
    eaveTotalLength += len;
  };
  const addBoxEaves = (name, sides, inset) => {
    const obj = model.getObjectByName(name);
    if (!obj) return;
    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return;
    const x0 = box.min.x + inset;
    const x1 = box.max.x - inset;
    const z0 = box.min.z + inset;
    const z1 = box.max.z - inset;
    const y = box.min.y;
    if (sides.includes('front')) addEave(x0, z1, x1, z1, y);
    if (sides.includes('back')) addEave(x0, z0, x1, z0, y);
    if (sides.includes('left')) addEave(x0, z0, x0, z1, y);
    if (sides.includes('right')) addEave(x1, z0, x1, z1, y);
  };
  addBoxEaves('store_canopy', ['front', 'left', 'right'], 0.18);
  addBoxEaves('store_side_awning', ['front', 'back', 'right'], 0.1);
  addBoxEaves('rear_door_canopy', ['back', 'left', 'right'], 0.08);
  addBoxEaves('house_roof', ['front', 'back', 'left', 'right'], 0.08);

  if (eaveTotalLength > 0) {
    const dropGeo = new THREE.CylinderGeometry(0.007, 0.012, 1, 5, 1, true);
    const fade = document.createElement('canvas');
    fade.width = 8;
    fade.height = 64;
    const fadeCtx = fade.getContext('2d');
    const fadeGradient = fadeCtx.createLinearGradient(0, 0, 0, 64);
    fadeGradient.addColorStop(0, 'rgb(0, 0, 0)');
    fadeGradient.addColorStop(0.15, 'rgb(120, 120, 120)');
    fadeGradient.addColorStop(0.5, 'rgb(255, 255, 255)');
    fadeGradient.addColorStop(0.82, 'rgb(230, 230, 230)');
    fadeGradient.addColorStop(1, 'rgb(20, 20, 20)');
    fadeCtx.fillStyle = fadeGradient;
    fadeCtx.fillRect(0, 0, 8, 64);
    const fadeMap = new THREE.CanvasTexture(fade);
    fadeMap.wrapS = THREE.ClampToEdgeWrapping;
    fadeMap.wrapT = THREE.ClampToEdgeWrapping;
    eaveMaterial = new THREE.MeshBasicMaterial({
      color: 0xb9d2f0,
      alphaMap: fadeMap,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
    });
    eaveLines = new THREE.InstancedMesh(dropGeo, eaveMaterial, EAVE_DRIP_MAX);
    eaveLines.name = 'eave-runoff';
    eaveLines.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    eaveLines.frustumCulled = false;
    eaveLines.renderOrder = 4;
    eaveLines.count = 0;
    weatherFxGroup.add(eaveLines);
    for (let i = 0; i < EAVE_DRIP_MAX; i++) {
      const drip = { x: 0, z: 0, y: 0, topY: 0, len: 0.2, speed: 9, floorY: 0.19 };
      eaveDrips.push(drip);
      resetEaveDrip(drip, true);
    }
  }

  weather.ready = true;
  updateWetness(0);
  updateEaveDrips(0);
}

function pickEaveSegment() {
  if (!eaveSegments.length) return null;
  let pick = Math.random() * eaveTotalLength;
  for (const seg of eaveSegments) {
    pick -= seg.len;
    if (pick <= 0) return seg;
  }
  return eaveSegments[eaveSegments.length - 1];
}

function resetEaveDrip(drip, scatter = false) {
  const seg = pickEaveSegment();
  if (!seg) return;
  const t = Math.random();
  drip.x = seg.ax + (seg.bx - seg.ax) * t;
  drip.z = seg.az + (seg.bz - seg.az) * t;
  drip.topY = seg.y;
  drip.floorY = 0.19;
  const flow = currentEaveFlow();
  drip.len = 0.12 + Math.random() * 0.2 + flow * 0.32;
  drip.speed = (7.5 + Math.random() * 3.5) * (0.85 + flow * 0.25);
  if (scatter) {
    const span = Math.max(0.05, seg.y - drip.len - drip.floorY);
    drip.y = drip.floorY + Math.random() * span;
  } else {
    drip.y = seg.y - drip.len;
  }
}

function spawnRoofSplash(prewarm = false) {
  if (!roofSplashMesh || !rainRoofSamples.length) return;
  const i = roofSplashCursor;
  roofSplashCursor = (roofSplashCursor + 1) % ROOF_SPLASH_MAX;
  const splash = roofSplashes[i];
  splash.sample = Math.floor(Math.random() * rainRoofSamples.length);
  splash.dur = 0.28 + Math.random() * 0.28;
  splash.size = 0.55 + Math.random() * 0.6;
  splash.age = prewarm ? Math.random() * splash.dur : 0;
  splash.active = true;
}

function updateWetness(dt) {
  const step = Math.max(0, dt);

  // Smoothly chase the selected rain level so drops, splashes and the ground
  // response ease into the new weather instead of snapping.
  rainMix += (rainLevel - rainMix) * (1 - Math.exp(-step / RAIN_VISUAL_TAU));
  if (Math.abs(rainLevel - rainMix) < 1e-4) rainMix = rainLevel;
  const profile = rainProfileAt(rainMix);

  // Surface wetness: exponential soak toward the current rain's target. Drizzle
  // soaks slowly (35 s), a downpour soaks fast (7 s); when the rain eases the
  // street dries on a slower 55 s constant so it stays damp for a while.
  const wetTarget = profile.wetTarget;
  const wetTau = wetTarget > surfaceWet ? profile.wetTau : RAIN_DRY_TAU;
  surfaceWet += (wetTarget - surfaceWet) * (1 - Math.exp(-step / wetTau));

  // Standing water: rain pours in at a rate set by the smoothed rain; the
  // ground drains it through a base infiltration rate plus head-dependent
  // outflow. Drizzle never builds a film (equilibrium ~0.06), medium rain
  // brims every puddle (~1.08, the old downpour look), heavy rain floods the
  // street and spreads the water surfaces well past them (~1.9).
  if (step > 0) {
    const inflow = profile.rainRate * WATER_INFLOW;
    const outflow = WATER_BASE_DRAIN + WATER_DRAIN * standingWater;
    standingWater = clamp(standingWater + (inflow - outflow) * step, 0, WATER_MAX);
  }

  if (!weather.ready) return;
  const w = surfaceWet;
  const water = clamp(standingWater, 0, 1);
  // Extra flooding that only a downpour reaches: medium rain settles at ~1.08
  // (every puddle brim-full), heavy rain climbs to ~1.9 and spreads beyond.
  const overflow = smoothstep(WATER_OVERFLOW_START, WATER_OVERFLOW_FULL, standingWater);

  for (const rec of weather.groundMaterials) {
    const m = rec.material;
    const gloss = clamp(0.55 * w + 0.25 * water + 0.12 * overflow, 0, 0.9);
    m.roughness = Math.max(0.05, rec.roughness * (1 - gloss));
    m.color.copy(rec.color).multiplyScalar(1 - 0.32 * w - 0.1 * water - 0.06 * overflow);
    m.metalness = rec.metalness + 0.06 * w + 0.1 * water + 0.05 * overflow;
    m.envMapIntensity = rec.envMapIntensity + 1.6 * w + 1.2 * water + 0.6 * overflow;
  }
  for (const rec of weather.roofMaterials) {
    const m = rec.material;
    m.roughness = rec.roughness * (1 - 0.48 * w);
    m.color.copy(rec.color).multiplyScalar(1 - 0.26 * w);
    m.metalness = rec.metalness + 0.04 * w;
    m.envMapIntensity = rec.envMapIntensity + w;
  }

  // Puddles only appear once standing water passes their own threshold, then
  // grow, deepen and turn more mirror-like as the street holds more water.
  // Above the overflow threshold (heavy rain only) they keep spreading well
  // past their normal size, so a downpour shows much larger water surfaces.
  for (const p of weather.puddles) {
    const fill = puddleFill(p);
    const visible = fill > 0.015;
    p.mesh.visible = visible;
    if (!visible) continue;
    const grow = fill * (0.8 + 0.55 * fill) * (1 + 0.55 * overflow);
    p.mesh.scale.copy(p.baseScale).multiplyScalar(grow);
    _weatherV1.copy(p.center).multiply(p.baseScale);
    _weatherV2.copy(p.center).multiply(p.mesh.scale);
    _weatherV1.sub(_weatherV2).applyQuaternion(p.baseQuat);
    p.mesh.position.copy(p.basePos).add(_weatherV1);
    for (const rec of p.materials) {
      const m = rec.material;
      m.opacity = clamp(rec.opacity * fill * (0.55 + 0.75 * water) + 0.12 * overflow * fill, 0, 0.95);
      m.roughness = Math.max(0.02, rec.roughness * (1 - 0.35 * fill) * (1 - 0.2 * overflow));
      m.metalness = rec.metalness + 0.15 * water + 0.08 * overflow;
      m.envMapIntensity = rec.envMapIntensity + 0.5 * fill + 0.9 * water + 0.8 * overflow;
    }
  }
}

function updateRoofSplashes(dt) {
  if (!roofSplashMesh || !rainRoofSamples.length) return;
  roofSplashAccumulator += dt * rainProfileAt(rainMix).roofSplashes;
  while (roofSplashAccumulator >= 1) {
    roofSplashAccumulator -= 1;
    spawnRoofSplash();
  }

  let active = 0;
  for (let i = 0; i < ROOF_SPLASH_MAX; i++) {
    const splash = roofSplashes[i];
    if (!splash.active) continue;
    splash.age += dt;
    if (splash.age >= splash.dur) {
      splash.active = false;
      roofSplashMesh.setMatrixAt(i, _splashZero);
      roofSplashMesh.setColorAt(i, _weatherColor.setRGB(0, 0, 0));
      continue;
    }
    active++;
    const sample = rainRoofSamples[splash.sample];
    const p = clamp(splash.age / splash.dur, 0, 1);
    const e = 1 - (1 - p) * (1 - p);
    _weatherV1.setScalar(splash.size * (0.38 + e * 1.5));
    _weatherMatrix.compose(sample.point, sample.quat, _weatherV1);
    roofSplashMesh.setMatrixAt(i, _weatherMatrix);
    _weatherColor.copy(_splashColor).multiplyScalar(Math.sin(Math.PI * p) * 0.95);
    roofSplashMesh.setColorAt(i, _weatherColor);
  }
  roofSplashActive = active;
  roofSplashMesh.instanceMatrix.needsUpdate = true;
  roofSplashMesh.instanceColor.needsUpdate = true;
}

function updateEaveDrips(dt) {
  if (!eaveLines) return;
  const flow = currentEaveFlow();
  eaveFlow = flow;
  const active = Math.round(4 + (EAVE_DRIP_MAX - 4) * Math.pow(flow, 1.25));
  eaveActive = active;
  for (let i = 0; i < EAVE_DRIP_MAX; i++) {
    const d = eaveDrips[i];
    d.y -= d.speed * dt;
    if (d.y < d.floorY) resetEaveDrip(d);
    const y = Math.max(d.floorY, d.y);
    const length = Math.max(0.001, Math.min(d.len, d.topY - y));
    _weatherV1.set(d.x, y + length * 0.5, d.z);
    _weatherV2.set(0.8 + flow * 0.7, length, 0.8 + flow * 0.7);
    _weatherMatrix.compose(_weatherV1, _weatherQuat, _weatherV2);
    eaveLines.setMatrixAt(i, _weatherMatrix);
  }
  eaveLines.count = active;
  eaveLines.instanceMatrix.needsUpdate = true;
  eaveMaterial.opacity = 0.36 + 0.32 * flow;
}

/* --------------------------------------------------------------------------
   Load the Sculta model
   -------------------------------------------------------------------------- */

let model = null;
let meshNodeCount = 0;
let crispShop = null;

const assemblyOrder = [
  'base',
  'street',
  'props/house',
  'store/shell',
  'store/glazing',
  'store/interior',
  'props/alley',
  'store/roof',
  'store/canopy',
  'store/signage',
  'store/details',
  'props/utility',
  'props/pylon',
  'props/lamp',
  'props/signs',
  'props/vending',
  'props/trash',
  'props/umbrella',
  'props/guardrail',
  'props/notice',
  'props/tree',
  'props/small',
  'props/rear',
  'props/bikes',
  'wire_01',
  'wire_02',
  'wire_03',
  'wire_04',
  'wire_05',
  'wire_06',
  'wire_07',
  'wire_08',
];
const assemblyItems = [];
let assembly = null;
const ASSEMBLY_HOLD = 0.12;
const ASSEMBLY_STAGGER = 0.052;
const ASSEMBLY_DURATION = 0.62;

function findPath(root, path) {
  return path.split('/').reduce((node, name) => {
    if (!node) return null;
    return node.getObjectByName(name) || null;
  }, root);
}

function prepareAssembly() {
  assemblyItems.length = 0;
  for (let i = 0; i < assemblyOrder.length; i++) {
    const node = findPath(model, assemblyOrder[i]);
    if (!node) {
      console.warn('[diorama] assembly target not found:', assemblyOrder[i]);
      continue;
    }
    assemblyItems.push({
      node,
      position: node.position.clone(),
      scale: node.scale.clone(),
      delay: ASSEMBLY_HOLD + i * ASSEMBLY_STAGGER,
    });
  }
}

function restoreAssemblyTargets() {
  for (const it of assemblyItems) {
    it.node.visible = true;
    it.node.position.copy(it.position);
    it.node.scale.copy(it.scale);
  }
  assembly = null;
  rippleGroup.visible = true;
  weatherFxGroup.visible = true;
}

function startAssembly({ delay = 0.12 } = {}) {
  if (!assemblyItems.length) return;
  for (const it of assemblyItems) it.node.visible = false;
  rippleGroup.visible = false;
  weatherFxGroup.visible = false;
  assembly = { start: performance.now() + delay * 1000 };
}

function updateAssembly(nowMs) {
  if (!assembly) return;
  const t = (nowMs - assembly.start) / 1000;
  if (t < 0) return;
  let done = true;
  for (const it of assemblyItems) {
    const lt = (t - it.delay) / ASSEMBLY_DURATION;
    if (lt <= 0) {
      it.node.visible = false;
      done = false;
      continue;
    }
    if (lt >= 1) {
      it.node.visible = true;
      it.node.position.copy(it.position);
      it.node.scale.copy(it.scale);
      continue;
    }
    done = false;
    const e = easeOutCubic(lt);
    it.node.visible = true;
    it.node.scale.copy(it.scale).multiplyScalar(0.001 + 0.999 * e);
    it.node.position.copy(it.position);
    it.node.position.y += (1 - e) * 0.85;
  }
  if (done) {
    restoreAssemblyTargets();
  }
}

function replayAssembly() {
  if (!model) return;
  if (walk.active) leaveWalk();
  restoreAssemblyTargets();
  startAssembly({ delay: 0.08 });
}

const loader = new GLTFLoader();

function setLoaderProgress(pct) {
  const value = clamp(Math.round(pct), 0, 100);
  loaderBar.style.width = `${value}%`;
  loaderPct.textContent = `${value}%`;
}

function showLoadError(error) {
  console.error('[diorama] failed to load dist/rainy-corner.glb', error);
  loaderEl.classList.add('is-error');
  loaderStatus.textContent =
    '模型加载失败 —— 请通过本地服务器打开（python3 server.py）并刷新。';
  loaderPct.textContent = 'ERR';
}

let pendingFirstFrame = false;
let ready = false;

loader.load(
  './dist/rainy-corner.glb',
  (gltf) => {
    model = gltf.scene;
    model.updateMatrixWorld(true);

    const materials = new Set();
    let tris = 0;
    let meshes = 0;
    model.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      meshNodeCount = meshes;
      const geo = o.geometry;
      if (geo) {
        const count = geo.index ? geo.index.count : geo.attributes.position.count;
        tris += count / 3;
      }
      const list = Array.isArray(o.material) ? o.material : [o.material];
      let transparent = false;
      for (const m of list) {
        if (!m) continue;
        materials.add(m);
        if (m.transparent || m.opacity < 1) transparent = true;
      }
      o.castShadow = !transparent;
      o.receiveShadow = true;
    });

    for (const m of materials) {
      if (m.transparent) {
        m.depthWrite = false;
      }
    }
    for (const m of materials) {
      if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.002) {
        walkLighting.emissives.push({
          material: m,
          intensity: m.emissiveIntensity ?? 1,
        });
      }
    }

    if (statTris) statTris.textContent = `${(tris / 1000).toFixed(1)}k`;
    console.log(
      `[diorama] loaded ${meshes} meshes, ${materials.size} materials, ${Math.round(tris)} triangles`,
    );

    scene.add(model);
    setupWeather(model);
    setupRipples();
    prepareAssembly();
    setupDoor();
    crispShop = createSquishyShop({
      scene,
      camera,
      model,
      canvas,
      body,
      isWalking: () => walk.active,
      onExitWalk: () => leaveWalk(),
      // Picking a product up releases the look lock so the real cursor can
      // press an exact spot on it; putting it down locks the look again.
      setLookLock: (on) => {
        if (!walk.active) return;
        if (on) {
          requestLookLock();
        } else {
          walk.locked = false;
          if (document.pointerLockElement === canvas) document.exitPointerLock?.();
        }
      },
    });
    for (const box of crispShop.colliders) WALK_COLLIDERS.push(box);
    btnWalk.disabled = false;

    if (noAnim) {
      restoreAssemblyTargets();
    } else {
      startAssembly({ delay: 0.8 });
    }

    pendingFirstFrame = true;

    if (requestedView !== 'corner' || still) {
      applyViewInstant(requestedView);
    }

    if (autoWalk) enterWalk({ lock: false });
  },
  (event) => {
    if (event && event.total) {
      setLoaderProgress(Math.min(99, (event.loaded / event.total) * 100));
    }
  },
  (error) => showLoadError(error),
);

/* --------------------------------------------------------------------------
   Camera transitions
   -------------------------------------------------------------------------- */

let camTween = null;
let introRunning = false;

function setActiveView(name) {
  for (const btn of viewButtons) {
    btn.classList.toggle('is-active', btn.dataset.view === name);
  }
}

function applyViewInstant(name) {
  if (!VIEWS[name]) return;
  const view = viewPose(name);
  camTween = null;
  introRunning = false;
  camera.position.copy(view.pos);
  controls.target.copy(view.target);
  camera.lookAt(view.target);
  controls.enabled = true;
  controls.update();
  setActiveView(name);
}

function finishCameraTween() {
  if (!camTween) return;
  const tween = camTween;
  camTween = null;
  introRunning = false;
  camera.position.copy(tween.toPos);
  controls.target.copy(tween.toTarget);
  camera.lookAt(tween.toTarget);
  controls.enabled = true;
  controls.update();
}

function animateCameraTo(name, options = {}) {
  if (!VIEWS[name]) return;
  const view = viewPose(name);
  const { duration = 1400, keepAuto = false, startDelay = 0 } = options;

  if (!keepAuto) setAutoRotate(false);
  setActiveView(name);

  camTween = {
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPos: view.pos,
    toTarget: view.target,
    start: performance.now() + startDelay,
    dur: duration,
  };
  controls.enabled = false;
}

function setView(name) {
  if (!VIEWS[name] || !model) return;
  introRunning = false;
  animateCameraTo(name, { duration: 1400 });
}

function updateCamera(nowMs) {
  if (camTween) {
    const t = clamp((nowMs - camTween.start) / camTween.dur, 0, 1);
    if (nowMs < camTween.start) return;
    const e = easeInOutCubic(t);
    camera.position.lerpVectors(camTween.fromPos, camTween.toPos, e);
    controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, e);
    camera.lookAt(controls.target);
    if (t >= 1) {
      const tween = camTween;
      camTween = null;
      introRunning = false;
      camera.position.copy(tween.toPos);
      controls.target.copy(tween.toTarget);
      controls.enabled = true;
      controls.update();
    }
    return;
  }
  if (controls.enabled) controls.update();
}

/* --------------------------------------------------------------------------
   First-person walk mode
   -------------------------------------------------------------------------- */

const WALK_EYE = 1.62;
const WALK_RADIUS = 0.21;
const WALK_BOUNDS = { minX: -5.93, maxX: 4.5, minZ: -6.3, maxZ: 5.7 };
const WALK_MOVE_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
]);

// AABB footprints [minX, maxX, minZ, maxZ]. Only low / blocking obstructions are
// listed — the store's wall shell and glazing enclose the interior, so their
// full bounds cannot be used as solid boxes.
const WALK_COLLIDERS = [
  [-6.4, 2.2, 0.45, 0.82], // front wall, left of the sliding doors
  [4.2, 4.7, 0.45, 0.82], // front wall, right of the sliding doors
  [4.3, 4.7, -6.7, 0.82], // right wall
  [-6.4, -5.9, -6.7, 0.82], // left wall
  [-6.4, 4.7, -6.65, -6.43], // back wall
  [0.87, 3.77, -4.82, -4.12], // checkout, front run
  [3.3, 3.96, -4.82, -2.27], // checkout, side run
  [-4.37, 1.0, -3.24, -2.3], // central gondola
  [-5.63, 0.64, -6.34, -5.66], // drinks fridge
  [-2.15, 0.05, -1.65, -0.64], // ice-cream freezer
  [-6.05, -3.49, -1.5, -0.86], // magazine rack
  [-5.8, -5.25, -4.74, -2.35], // wall shelf
  [3.58, 4.38, -1.7, -0.9], // ATM
  [3.74, 4.26, -0.43, -0.01], // basket stack
  [1.91, 2.45, 1.09, 1.64], // umbrella stand
  [1.26, 1.84, 1.3, 1.62], // A-frame menu board
  [-5.5, -5.06, 1.27, 3.06], // parked bicycle (left)
  [4.4, 5.9, 1.65, 2.25], // recycling bins
  [4.4, 5.45, -4.54, -2.56], // vending machines
];

const walk = {
  active: false,
  x: 3.2,
  z: 4.15,
  yaw: 0,
  pitch: -0.035,
  groundY: 0.19,
  vx: 0,
  vz: 0,
  bobT: 0,
  bobAmp: 0,
  keys: new Set(),
  stickX: 0,
  stickY: 0,
  look: null,
  saved: null,
  locked: false,
};
let resetWalkStick = () => {};

let doorOpen = 0;
const doorLeaves = [];

function walkFov() {
  return camera.aspect < 0.8 ? 74 : 68;
}

function groundHeightAt(z) {
  if (z <= 0.55) return 0.46;
  if (z >= 1.0) return 0.19;
  return 0.19 + ((1.0 - z) / 0.45) * (0.46 - 0.19);
}

function setupDoor() {
  doorLeaves.length = 0;
  doorOpen = 0;
  if (!model) return;
  const sides = [
    { shift: 0.96, z: 0, names: ['store_door_glass_l', 'store_door_metal_l', 'store_door_decal_l'] },
    { shift: 1.68, z: 0.03, names: ['store_door_glass_r', 'store_door_metal_r', 'store_door_decal_r'] },
  ];
  for (const side of sides) {
    for (const name of side.names) {
      const node = model.getObjectByName(name);
      if (!node) {
        console.warn('[diorama] sliding door part not found:', name);
        continue;
      }
      doorLeaves.push({
        node,
        baseX: node.position.x,
        baseZ: node.position.z,
        shift: side.shift,
        z: side.z,
      });
    }
  }
}

function updateDoor(dt) {
  if (!model) return;
  const nearDoor =
    walk.active && Math.abs(walk.x - 3.2) < 1.35 && walk.z > -1.15 && walk.z < 2.25;
  const target = nearDoor ? 1 : 0;
  doorOpen += (target - doorOpen) * (1 - Math.exp(-(nearDoor ? 6.8 : 4.6) * dt));
  if (nearDoor && doorOpen > 0.998) doorOpen = 1;
  if (!nearDoor && doorOpen < 0.002) doorOpen = 0;
  for (const leaf of doorLeaves) {
    leaf.node.position.x = leaf.baseX - leaf.shift * doorOpen;
    leaf.node.position.z = leaf.baseZ + leaf.z * doorOpen;
  }
}

function walkBlocked(x, z) {
  if (x < WALK_BOUNDS.minX || x > WALK_BOUNDS.maxX || z < WALK_BOUNDS.minZ || z > WALK_BOUNDS.maxZ) {
    return true;
  }
  for (const r of WALK_COLLIDERS) {
    if (
      x > r[0] - WALK_RADIUS &&
      x < r[1] + WALK_RADIUS &&
      z > r[2] - WALK_RADIUS &&
      z < r[3] + WALK_RADIUS
    ) {
      return true;
    }
  }
  // The entrance leaves slide away when the player approaches. Until they
  // have moved far enough, both leaves still count as solid.
  if (z + WALK_RADIUS > 0.61 && z - WALK_RADIUS < 0.81) {
    const leftX = 2.71 - 0.96 * doorOpen;
    const rightX = 3.71 - 1.68 * doorOpen;
    if (Math.abs(x - leftX) < 0.5 + WALK_RADIUS) return true;
    if (Math.abs(x - rightX) < 0.5 + WALK_RADIUS) return true;
  }
  return false;
}

function requestLookLock() {
  if (document.pointerLockElement === canvas) return;
  if (!window.matchMedia('(hover: hover)').matches) return;
  if (typeof canvas.requestPointerLock !== 'function') return;
  try {
    const result = canvas.requestPointerLock();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch (error) {
    /* drag-to-look still works when the browser refuses pointer lock */
  }
}

function enterWalk({ lock = true } = {}) {
  if (!model || walk.active) return;
  restoreAssemblyTargets();
  if (camTween) finishCameraTween();
  walk.saved = {
    pos: camera.position.clone(),
    target: controls.target.clone(),
    fov: camera.fov,
    autoRotate: controls.autoRotate,
    view: viewButtons.find((b) => b.classList.contains('is-active'))?.dataset.view ?? null,
  };
  camTween = null;
  introRunning = false;
  controls.enabled = false;
  setAutoRotate(false);
  setActiveView(null);

  walk.active = true;
  walk.x = 3.2;
  walk.z = 4.15;
  walk.yaw = 0;
  walk.pitch = -0.035;
  walk.groundY = groundHeightAt(walk.z);
  walk.vx = 0;
  walk.vz = 0;
  walk.bobT = 0;
  walk.bobAmp = 0;
  walk.keys.clear();
  walk.stickX = 0;
  walk.stickY = 0;
  walk.look = null;
  walk.locked = false;

  camera.fov = walkFov();
  camera.updateProjectionMatrix();
  camera.rotation.order = 'YXZ';
  camera.position.set(walk.x, walk.groundY + WALK_EYE, walk.z);
  camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');

  body.classList.add('walk-mode');
  btnWalk.setAttribute('aria-pressed', 'true');
  btnWalk.setAttribute('aria-label', '离开第一视角');
  btnWalk.title = '离开第一视角（V / Esc）';
  if (walkLabel) walkLabel.textContent = '离开';
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();

  if (lock) requestLookLock();
}

function leaveWalk() {
  if (!walk.active) return;
  walk.active = false;
  crispShop?.onLeaveWalk();
  walk.keys.clear();
  walk.look = null;
  walk.stickX = 0;
  walk.stickY = 0;
  resetWalkStick();
  if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  body.classList.remove('walk-mode');
  btnWalk.setAttribute('aria-pressed', 'false');
  btnWalk.setAttribute('aria-label', '进入第一视角');
  btnWalk.title = '进入第一视角（V）';
  if (walkLabel) walkLabel.textContent = '入店';
  walk.locked = false;

  const saved = walk.saved;
  walk.saved = null;
  if (saved) {
    camera.fov = saved.fov;
    camera.updateProjectionMatrix();
    camera.rotation.order = 'XYZ';
    camera.position.copy(saved.pos);
    controls.target.copy(saved.target);
    camera.lookAt(saved.target);
    controls.enabled = true;
    controls.update();
    setAutoRotate(saved.autoRotate);
    setActiveView(saved.view);
  } else {
    controls.enabled = true;
  }
}

function updateWalk(dt) {
  if (!walk.active) return;
  const k = walk.keys;
  let f = 0;
  let s = 0;
  if (k.has('KeyW') || k.has('ArrowUp')) f += 1;
  if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) s += 1;
  if (k.has('KeyA') || k.has('ArrowLeft')) s -= 1;
  f -= walk.stickY;
  s += walk.stickX;
  const mag = Math.hypot(f, s);
  if (mag > 1) {
    f /= mag;
    s /= mag;
  }
  const sprint = k.has('ShiftLeft') || k.has('ShiftRight');
  const speed = sprint ? 4.1 : 2.55;
  const sinY = Math.sin(walk.yaw);
  const cosY = Math.cos(walk.yaw);
  const tvx = (s * cosY - f * sinY) * speed;
  const tvz = (-s * sinY - f * cosY) * speed;
  const accel = 1 - Math.exp(-(mag > 0.01 ? 11 : 15) * dt);
  walk.vx += (tvx - walk.vx) * accel;
  walk.vz += (tvz - walk.vz) * accel;

  const dx = walk.vx * dt;
  const dz = walk.vz * dt;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  const sx = dx / steps;
  const sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    if (!walkBlocked(walk.x + sx, walk.z)) walk.x += sx;
    else walk.vx = 0;
    if (!walkBlocked(walk.x, walk.z + sz)) walk.z += sz;
    else walk.vz = 0;
  }

  const ground = groundHeightAt(walk.z);
  walk.groundY += (ground - walk.groundY) * (1 - Math.exp(-12 * dt));
  const moving = Math.hypot(walk.vx, walk.vz) > 0.25;
  walk.bobAmp += ((moving ? 1 : 0) - walk.bobAmp) * (1 - Math.exp(-9 * dt));
  if (moving) walk.bobT += dt * (sprint ? 12.5 : 9.2);
  const bob = Math.sin(walk.bobT) * 0.02 * walk.bobAmp;

  camera.position.set(walk.x, walk.groundY + WALK_EYE + bob, walk.z);
  camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
}

function updateWalkLighting(dt) {
  const lighting = walkLighting;
  // Start calming the shop down while you are crossing the forecourt, so the
  // glass door opens onto readable shelves instead of a wall of bloom. Far
  // out on the street the original diorama lighting stays untouched.
  const target = walk.active
    ? 1 - THREE.MathUtils.smoothstep(walk.z, 1.9, 3.0)
    : 0;
  if (lighting.amount === target) return;

  lighting.amount += (target - lighting.amount) * (1 - Math.exp(-7 * dt));
  if (Math.abs(target - lighting.amount) < 0.001) lighting.amount = target;
  const amount = lighting.amount;

  const pointMix = 1 - (1 - WALK_LIGHTING.pointScale) * amount;
  for (let i = 0; i < warmLights.length; i++) {
    warmLights[i].intensity = lighting.baseLights[i] * pointMix;
  }
  const bloom = lighting.baseBloom;
  bloomPass.strength = bloom.strength + (WALK_LIGHTING.bloomStrength - bloom.strength) * amount;
  bloomPass.radius = bloom.radius + (WALK_LIGHTING.bloomRadius - bloom.radius) * amount;
  bloomPass.threshold =
    bloom.threshold + (WALK_LIGHTING.bloomThreshold - bloom.threshold) * amount;
  const emissiveMix = 1 - (1 - WALK_LIGHTING.emissiveScale) * amount;
  for (const entry of lighting.emissives) {
    entry.material.emissiveIntensity = entry.intensity * emissiveMix;
  }
}

document.addEventListener('mousemove', (event) => {
  if (!walk.active || document.pointerLockElement !== canvas) return;
  const dx = clamp(event.movementX || 0, -80, 80);
  const dy = clamp(event.movementY || 0, -80, 80);
  walk.yaw -= dx * 0.0022;
  walk.pitch = clamp(walk.pitch - dy * 0.0022, -1.15, 1.15);
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) {
    walk.locked = true;
  } else if (walk.active && walk.locked) {
    walk.locked = false;
    leaveWalk();
  } else {
    walk.locked = false;
  }
});
document.addEventListener('pointerlockerror', () => {
  walk.locked = false;
});

canvas.addEventListener('pointerdown', (event) => {
  if (!walk.active || document.pointerLockElement === canvas || walk.look) return;
  walk.look = { id: event.pointerId, x: event.clientX, y: event.clientY };
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch (error) {
    /* ignore */
  }
  if (event.cancelable) event.preventDefault();
});
canvas.addEventListener('pointermove', (event) => {
  const look = walk.look;
  if (!walk.active || !look || look.id !== event.pointerId) return;
  const dx = event.clientX - look.x;
  const dy = event.clientY - look.y;
  look.x = event.clientX;
  look.y = event.clientY;
  const sens = event.pointerType === 'touch' ? 0.0042 : 0.003;
  walk.yaw -= dx * sens;
  walk.pitch = clamp(walk.pitch - dy * sens, -1.15, 1.15);
});
function endWalkLook(event) {
  if (walk.look && walk.look.id === event.pointerId) walk.look = null;
}
canvas.addEventListener('pointerup', endWalkLook);
canvas.addEventListener('pointercancel', endWalkLook);
canvas.addEventListener('lostpointercapture', endWalkLook);

if (walkStick && walkStickNub) {
  let stickPointer = null;
  const setStickFromEvent = (event) => {
    const rect = walkStick.getBoundingClientRect();
    const max = rect.width * 0.36;
    let dx = event.clientX - rect.left - rect.width / 2;
    let dy = event.clientY - rect.top - rect.height / 2;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    walk.stickX = dx / max;
    walk.stickY = dy / max;
    walkStickNub.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  resetWalkStick = () => {
    const pointerId = stickPointer;
    stickPointer = null;
    if (pointerId !== null) {
      try {
        walkStick.releasePointerCapture(pointerId);
      } catch (error) {
        /* ignore */
      }
    }
    walk.stickX = 0;
    walk.stickY = 0;
    walkStickNub.style.transform = '';
    walkStick.classList.remove('is-active');
  };
  const releaseStick = (event) => {
    if (stickPointer !== event.pointerId) return;
    resetWalkStick();
  };
  walkStick.addEventListener('pointerdown', (event) => {
    if (!walk.active || stickPointer !== null) return;
    if (event.pointerType === 'touch') body.classList.add('has-touch');
    event.preventDefault();
    stickPointer = event.pointerId;
    walkStick.classList.add('is-active');
    try {
      walkStick.setPointerCapture(event.pointerId);
    } catch (error) {
      /* ignore */
    }
    setStickFromEvent(event);
  });
  // Window-level fallbacks keep tracking when pointer capture is unavailable
  // or the finger leaves the ring; the pointer id guards other touches.
  window.addEventListener('pointermove', (event) => {
    if (stickPointer === event.pointerId) setStickFromEvent(event);
  });
  window.addEventListener('pointerup', releaseStick);
  window.addEventListener('pointercancel', releaseStick);
  walkStick.addEventListener('lostpointercapture', releaseStick);
  window.addEventListener('blur', resetWalkStick);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetWalkStick();
  });
}

/* --------------------------------------------------------------------------
   UI wiring
   -------------------------------------------------------------------------- */

function setAutoRotate(on) {
  controls.autoRotate = !!on;
  btnAuto.setAttribute('aria-pressed', String(!!on));
}
setAutoRotate(controls.autoRotate);

function toggleAuto() {
  setAutoRotate(!controls.autoRotate);
}

function setupIntro() {
  if (still) {
    applyViewInstant(requestedView);
    return;
  }
  if (requestedView !== 'corner') {
    applyViewInstant(requestedView);
    return;
  }
  camera.position.copy(INTRO.pos);
  controls.target.copy(INTRO.target);
  camera.lookAt(INTRO.target);
  controls.update();
  setActiveView('corner');
  introRunning = true;
  animateCameraTo('corner', { duration: 2600, keepAuto: true, startDelay: 650 });
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

for (const btn of viewButtons) {
  btn.addEventListener('click', () => setView(btn.dataset.view));
}
btnAuto.addEventListener('click', toggleAuto);
btnRain.addEventListener('click', cycleRain);
btnSound.addEventListener('click', toggleSound);
btnReplay.addEventListener('click', replayAssembly);
btnWalk.addEventListener('click', () => (walk.active ? leaveWalk() : enterWalk()));
btnFull.addEventListener('click', toggleFullscreen);
if (!document.documentElement.requestFullscreen) btnFull.hidden = true;

document.addEventListener('fullscreenchange', () => {
  btnFull.setAttribute('aria-label', document.fullscreenElement ? '退出全屏' : '全屏');
});

controls.addEventListener('start', () => {
  if (controls.autoRotate) setAutoRotate(false);
  setActiveView(null);
});

/* pressing into the scene while a camera move is playing picks the controls
   back up immediately */
canvas.addEventListener(
  'pointerdown',
  () => {
    if (!walk.active && camTween) finishCameraTween();
  },
  { capture: true },
);
canvas.addEventListener(
  'wheel',
  () => {
    if (!walk.active && camTween) finishCameraTween();
  },
  { capture: true, passive: true },
);

canvas.addEventListener('dblclick', () => {
  if (!walk.active && model) setView('corner');
});

window.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
  const tag = (event.target && event.target.tagName) || '';
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;

  if (event.code === 'KeyV') {
    if (event.repeat) return;
    if (model) {
      if (walk.active) leaveWalk();
      else enterWalk();
    }
    return;
  }

  if (walk.active) {
    if (event.code === 'Escape') {
      leaveWalk();
      return;
    }
    if (WALK_MOVE_KEYS.has(event.code)) {
      walk.keys.add(event.code);
      if (event.code.startsWith('Arrow')) event.preventDefault();
      return;
    }
    if (event.repeat) return;
    switch ((event.key || '').toLowerCase()) {
      case 'r':
        cycleRain();
        break;
      case 'm':
        toggleSound();
        break;
      case 'f':
        toggleFullscreen();
        break;
      default:
        break;
    }
    return;
  }

  if (event.code === 'Space') {
    if (tag === 'BUTTON') return;
    event.preventDefault();
    toggleAuto();
    return;
  }
  if (event.repeat) return;
  switch (event.key.toLowerCase()) {
    case '1':
      setView('corner');
      break;
    case '2':
      setView('front');
      break;
    case '3':
      setView('top');
      break;
    case 'r':
      cycleRain();
      break;
    case 'm':
      toggleSound();
      break;
    case 'a':
      replayAssembly();
      break;
    case 'f':
      toggleFullscreen();
      break;
    default:
      break;
  }
});

window.addEventListener('keyup', (event) => {
  walk.keys.delete(event.code);
});

window.addEventListener('blur', () => {
  walk.keys.clear();
  walk.look = null;
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  const dpr = getDpr();
  camera.aspect = w / h;
  if (walk.active) camera.fov = walkFov();
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
});

/* --------------------------------------------------------------------------
   Ready state
   -------------------------------------------------------------------------- */

function markReady() {
  if (ready) return;
  ready = true;
  setLoaderProgress(100);
  window.__DIORAMA_READY__ = true;
  body.dataset.rendered = '1';
  setTimeout(() => {
    loaderEl.classList.add('is-hidden');
    body.classList.add('is-ready');
  }, 200);
}

/* --------------------------------------------------------------------------
   Main loop
   -------------------------------------------------------------------------- */

const clock = new THREE.Clock();
let bootFrames = 0;

setupIntro();

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = performance.now();

  bootFrames++;
  if (walk.active) updateWalk(dt);
  else updateCamera(now);
  updateDoor(dt);
  updateWalkLighting(dt);
  if (crispShop) crispShop.update(dt, now);
  updateAssembly(now);
  updateRain(dt);
  updateWetness(dt);
  updateRipples(dt);
  updateRoofSplashes(dt);
  updateEaveDrips(dt);

  composer.render();
  if (pendingFirstFrame && bootFrames > 1) {
    pendingFirstFrame = false;
    markReady();
  }
}
frame();

/* handy for tests and the console */
window.__diorama = {
  THREE,
  scene,
  camera,
  renderer,
  composer,
  controls,
  bloomPass,
  get rainAudio() {
    return rainAudio;
  },
  get model() {
    return model;
  },
  get shop() {
    return crispShop ? crispShop.api : null;
  },
  get meshNodeCount() {
    return meshNodeCount;
  },
  get state() {
    return {
      ready,
      view: viewButtons.find((b) => b.classList.contains('is-active'))?.dataset.view ?? null,
      autoRotate: controls.autoRotate,
      rain: RAIN_LEVELS[rainLevel].name,
      rainMix: Number(rainMix.toFixed(3)),
      wetness: Number(surfaceWet.toFixed(3)),
      wetnessCap: Number(rainProfileAt(rainMix).wetTarget.toFixed(3)),
      water: Number(standingWater.toFixed(3)),
      waterEq: Number(rainProfileAt(rainMix).waterEq.toFixed(3)),
      puddles: weather.puddles.map((p) => Number(puddleFill(p).toFixed(2))),
      roofSplashes: roofSplashActive,
      eaveDrips: eaveActive,
      eaveFlow: Number(eaveFlow.toFixed(2)),
      sound: soundEnabled ? 'on' : 'off',
      soundContext: rainAudio ? rainAudio.ctx.state : 'none',
      assembling: !!assembly,
      walking: walk.active,
      walk: walk.active
        ? {
            x: walk.x,
            z: walk.z,
            yaw: walk.yaw,
            pitch: walk.pitch,
            door: doorOpen,
            stick: [walk.stickX, walk.stickY],
            speed: Math.hypot(walk.vx, walk.vz),
          }
        : null,
      camera: camera.position.toArray(),
      target: controls.target.toArray(),
    };
  },
  setView,
  setAutoRotate,
  cycleRain,
  setRain,
  advanceRain(seconds) {
    let left = clamp(Number(seconds) || 0, 0, 600);
    while (left > 0) {
      const step = Math.min(left, 0.25);
      updateWetness(step);
      left -= step;
    }
    updateEaveDrips(0);
  },
  toggleSound,
  replayAssembly,
  enterWalk,
  leaveWalk,
  setWalkPose({ x = walk.x, z = walk.z, yaw = walk.yaw, pitch = walk.pitch, lookAt = null } = {}) {
    if (!walk.active) return false;
    walk.x = clamp(Number(x) || 0, WALK_BOUNDS.minX, WALK_BOUNDS.maxX);
    walk.z = clamp(Number(z) || 0, WALK_BOUNDS.minZ, WALK_BOUNDS.maxZ);
    walk.vx = 0;
    walk.vz = 0;
    walk.groundY = groundHeightAt(walk.z);
    if (Array.isArray(lookAt) && lookAt.length === 3) {
      const dx = lookAt[0] - walk.x;
      const dy = lookAt[1] - (walk.groundY + WALK_EYE);
      const dz = lookAt[2] - walk.z;
      walk.yaw = Math.atan2(-dx, -dz);
      walk.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.15, 1.15);
    } else {
      walk.yaw = Number(yaw) || 0;
      walk.pitch = clamp(Number(pitch) || 0, -1.15, 1.15);
    }
    camera.position.set(walk.x, walk.groundY + WALK_EYE, walk.z);
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    return true;
  },
};
