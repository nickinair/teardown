// The 3D stage of a children's teardown: a light studio with one soft sun, a shadow on the floor, a camera that eases
// between named views, and the visitor's hands: drag to orbit, pinch or wheel to zoom, tap to press a part. No post
// processing (no MSAA targets, no AO), so it draws on every GPU that has WebGL. Units are millimetres.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createKidStage({box, bg, extent = 140, onInput = () => {}, onTap = () => {}}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'kp-gl';
  box.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pm.dispose();
  const sun = new THREE.DirectionalLight('#ffffff', 2.1);
  sun.position.set(-0.45 * extent * 2, 2.2 * extent, 1.1 * extent);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: extent * 6});
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.35;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d9d4cc', 0.9));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(extent * 14, extent * 14).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({color: '#4b4f57', opacity: 0.17}));
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new THREE.PerspectiveCamera(28, 1, 1, extent * 30);
  let W = 1;
  let H = 1;
  const resize = () => {
    const r = box.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(box);
  resize();

  // ------------------------------------------------------------ camera: eased toward the view plus the visitor's orbit
  const cam = {tx: 0, ty: 0, tz: 0, az: 0, el: 0.6, d: extent * 3};
  const off = {az: 0, el: 0, k: 1};
  let snap = true;
  const frame = (dt, view) => {
    // a tall, narrow box (a phone) needs the camera further back to keep the machine's width in frame
    const fit = Math.max(1, 1.4 / camera.aspect) ** 0.85;
    const goal = {...view, az: view.az + off.az, el: clamp(view.el + off.el, -0.15, 1.5), d: view.d * off.k * fit};
    const k = snap ? 1 : 1 - Math.exp(-dt / 0.45);
    snap = false;
    cam.az += wrap(goal.az - cam.az) * k;
    for (const key of ['tx', 'ty', 'tz', 'el', 'd']) cam[key] += (goal[key] - cam[key]) * k;
    const {tx, ty, tz, az, el, d} = cam;
    camera.position.set(tx + d * Math.cos(el) * Math.sin(az), ty + d * Math.sin(el), tz + d * Math.cos(el) * Math.cos(az));
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
  };
  const pv = new THREE.Vector3();
  const project = (v) => {
    pv.copy(v).project(camera);
    if (pv.z > 1 || pv.z < -1) return null;
    return [(pv.x * 0.5 + 0.5) * W, (-pv.y * 0.5 + 0.5) * H];
  };
  const ray = new THREE.Raycaster();
  const pick = (cx, cy, objects) => {
    const r = box.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    return ray.intersectObjects(objects, true)[0] || null;
  };

  // ------------------------------------------------------------ hands: drag, pinch, wheel, tap
  const pts = new Map();
  let start = null;
  let moved = false;
  let spread = 0;
  const gap = () => {
    const [a, b] = [...pts.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size === 1) {
      start = {x: e.clientX, y: e.clientY, t: performance.now()};
      moved = false;
    } else {
      moved = true;
      spread = gap();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pts.size >= 2) {
      const g = gap();
      if (spread > 0 && g > 0) off.k = clamp(off.k * (spread / g), 0.35, 2.6);
      spread = g;
      onInput();
      return;
    }
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) moved = true;
    if (!moved) return;
    off.az -= dx * 0.008;
    off.el = clamp(off.el + dy * 0.006, -0.9, 0.9);
    onInput();
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 0 && !moved && start && performance.now() - start.t < 600) onTap(e.clientX, e.clientY);
    if (pts.size < 2) spread = 0;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      off.k = clamp(off.k * Math.exp(e.deltaY * 0.0012), 0.35, 2.6);
      onInput();
    },
    {passive: false},
  );

  return {
    scene,
    camera,
    renderer,
    sun,
    frame,
    project,
    pick,
    resetOrbit() {
      Object.assign(off, {az: 0, el: 0, k: 1});
    },
    get size() {
      return [W, H];
    },
  };
}
