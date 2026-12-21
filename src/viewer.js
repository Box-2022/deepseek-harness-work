/* ==========================================================================
   雨夜のコンビニ — Rainy Corner · Sculta Edition
   viewer.js — loads the Sculta-exported GLB and stages a rainy night diorama.

   URL parameters (handy for screenshots and links):
     ?view=corner|front|top   initial camera view
     ?still=1                 no intro camera move, no auto orbit, no assembly intro
     ?noanim=1                skip the staged assembly intro only
     ?ui=0                    hide all on-screen chrome (clean captures)
     ?rain=0|1|2              light / medium / heavy rainfall
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
const btnReplay = document.getElementById('btnReplay');
const btnFull = document.getElementById('btnFull');
const rainLabel = document.getElementById('rainLabel');
const viewButtons = Array.from(document.querySelectorAll('.view-btn'));
const statTris = document.getElementById('statTris');

const params = new URLSearchParams(window.location.search);
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const still = params.has('still') || prefersReduced;
const noAnim = params.has('noanim') || still;
if (params.get('ui') === '0') body.classList.add('ui-off');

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
for (const l of WARM_LIGHTS) {
  const light = new THREE.PointLight(l.color, l.intensity, l.distance, 2);
  light.position.set(l.x, l.y, l.z);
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
  { name: '细雨', count: 800, opacity: 0.24, speed: 0.9 },
  { name: '中雨', count: 1600, opacity: 0.32, speed: 1.0 },
  { name: '暴雨', count: 2800, opacity: 0.43, speed: 1.15 },
];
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

function applyRainLevel() {
  const level = RAIN_LEVELS[rainLevel];
  rainGeo.setDrawRange(0, level.count * 2);
  rainMaterial.opacity = level.opacity;
  rainLabel.textContent = level.name;
  btnRain.setAttribute('aria-label', `切换雨量（当前：${level.name}）`);
}
applyRainLevel();

function cycleRain() {
  rainLevel = (rainLevel + 1) % RAIN_LEVELS.length;
  applyRainLevel();
}

function updateRain(dt) {
  const level = RAIN_LEVELS[rainLevel];
  const active = level.count;
  const speedScale = level.speed;
  for (let i = 0; i < active; i++) {
    const d = drops[i];
    d.y -= d.speed * speedScale * dt;
    d.x += RAIN_WIND_X * dt;
    d.z += RAIN_WIND_Z * dt;
    if (d.y < -1.15) {
      d.y = 17 + Math.random() * 4;
      d.x = (Math.random() - 0.5) * 34;
      d.z = (Math.random() - 0.5) * 34;
    }
    const o = i * 6;
    const tTop = d.len / d.speed;
    /* keep the store footprint dry (rain should not fall through the roof) */
    const insideStore =
      d.x > -6.25 && d.x < 4.65 && d.z > -6.85 && d.z < 1.05;
    if (insideStore) {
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
   Puddle ripples
   -------------------------------------------------------------------------- */

const rippleGroup = new THREE.Group();
rippleGroup.name = 'ripples';
scene.add(rippleGroup);
const ripples = [];
let ripplesReady = false;

function setupRipples(model) {
  const puddles = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (o.isMesh && /^puddle_/.test(o.name || '')) {
      const box = new THREE.Box3().setFromObject(o);
      if (!box.isEmpty()) {
        puddles.push({
          x: (box.min.x + box.max.x) * 0.5,
          z: (box.min.z + box.max.z) * 0.5,
          y: box.max.y + 0.006,
          rx: (box.max.x - box.min.x) * 0.5,
          rz: (box.max.z - box.min.z) * 0.5,
        });
      }
    }
  });
  if (!puddles.length) return;

  const ringGeo = new THREE.RingGeometry(0.088, 0.102, 26);
  for (let i = 0; i < 18; i++) {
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
    const ripple = { mesh, material, t: 0, dur: 1.5, puddle: null };
    resetRipple(ripple, puddles);
    ripple.t = Math.random() * ripple.dur;
    ripples.push(ripple);
  }
  ripplesReady = true;
}

function resetRipple(ripple, puddles) {
  if (!puddles) puddles = ripple.__puddles;
  ripple.__puddles = puddles;
  const p = puddles[Math.floor(Math.random() * puddles.length)];
  const angle = Math.random() * Math.PI * 2;
  const rr = Math.sqrt(Math.random()) * 0.45;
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
  for (const r of ripples) {
    r.t += dt;
    if (r.t >= r.dur) resetRipple(r);
    const p = clamp(r.t / r.dur, 0, 1);
    const e = 1 - (1 - p) * (1 - p);
    r.mesh.visible = true;
    r.mesh.scale.setScalar(0.32 + e * 2.05);
    r.material.opacity = Math.sin(Math.PI * p) * 0.5;
  }
}

/* --------------------------------------------------------------------------
   Load the Sculta model
   -------------------------------------------------------------------------- */

let model = null;
let meshNodeCount = 0;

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
}

function startAssembly({ delay = 0.12 } = {}) {
  if (!assemblyItems.length) return;
  for (const it of assemblyItems) it.node.visible = false;
  rippleGroup.visible = false;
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

    if (statTris) statTris.textContent = `${(tris / 1000).toFixed(1)}k`;
    console.log(
      `[diorama] loaded ${meshes} meshes, ${materials.size} materials, ${Math.round(tris)} triangles`,
    );

    scene.add(model);
    setupRipples(model);
    prepareAssembly();

    if (noAnim) {
      restoreAssemblyTargets();
    } else {
      startAssembly({ delay: 0.8 });
    }

    pendingFirstFrame = true;

    if (requestedView !== 'corner' || still) {
      applyViewInstant(requestedView);
    }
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
btnReplay.addEventListener('click', replayAssembly);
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
    if (camTween) finishCameraTween();
  },
  { capture: true },
);
canvas.addEventListener(
  'wheel',
  () => {
    if (camTween) finishCameraTween();
  },
  { capture: true, passive: true },
);

canvas.addEventListener('dblclick', () => {
  if (model) setView('corner');
});

window.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
  const tag = (event.target && event.target.tagName) || '';
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;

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

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  const dpr = getDpr();
  camera.aspect = w / h;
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
  updateCamera(now);
  updateAssembly(now);
  updateRain(dt);
  updateRipples(dt);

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
  get model() {
    return model;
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
      assembling: !!assembly,
      camera: camera.position.toArray(),
      target: controls.target.toArray(),
    };
  },
  setView,
  setAutoRotate,
  cycleRain,
  replayAssembly,
};
