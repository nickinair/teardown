// Small geometry helpers for the children's teardowns (keyboard, calculator). Units are millimetres, y up.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V3 = THREE.Vector3;

export const mat = (color, o = {}) =>
  new THREE.MeshStandardMaterial({color, roughness: o.r ?? 0.55, metalness: o.m ?? 0, side: o.side ?? THREE.FrontSide, transparent: !!o.op, opacity: o.op ?? 1, depthWrite: o.op ? false : true, emissive: o.em ?? '#000000', emissiveIntensity: o.ei ?? 1});

export const mesh = (geo, material, {x = 0, y = 0, z = 0, cast = true, receive = true} = {}) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
};

/** A box resting on y = 0 (its base), centred in x and z. */
export const boxGeo = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);

/** A rounded box resting on y = 0 whose top face shrinks to (wt, dt): keycaps, calculator buttons, tapered housings. */
export function taperGeo(wb, db, wt, dt, h, r = 1, seg = 3) {
  const g = new RoundedBoxGeometry(wb, h, db, seg, Math.min(r, h / 2 - 0.01, wb / 2 - 0.01));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getY(i) + h / 2) / h;
    p.setX(i, p.getX(i) * (1 + (wt / wb - 1) * u));
    p.setZ(i, p.getZ(i) * (1 + (dt / db - 1) * u));
    p.setY(i, p.getY(i) + h / 2);
  }
  g.computeVertexNormals();
  return g;
}

/** A coil spring from y0 to y1 about the y axis. */
export function springGeo(r, wire, turns, y0, y1, seg = 14) {
  const pts = [];
  const n = Math.round(turns * seg);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = u * turns * Math.PI * 2;
    // closed ends: the first and last half turn lie flat, the active coils in between share the length
    const f = clamp((u * turns - 0.5) / (turns - 1), 0, 1);
    const yy = y0 + wire / 2 + (y1 - y0 - wire) * f;
    pts.push(new V3(Math.cos(a) * r, yy, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, wire / 2, 6, false);
}

/** A flat copper trace through points [[x, z], ...] at height y: one thin box per segment. */
export function trace(points, width, y, material) {
  const g = new THREE.Group();
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const len = Math.hypot(bx - ax, bz - az) + width;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, width), material);
    m.position.set((ax + bx) / 2, y + 0.035, (az + bz) / 2);
    m.rotation.y = -Math.atan2(bz - az, bx - ax);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/** A flat plate (in x/z) with rectangular holes, from y to y + t. outline and holes are [x0, z0, x1, z1]. */
export function plateGeo([x0, z0, x1, z1], holes, t, r = 2) {
  const s = new THREE.Shape();
  // shape y is -z, so the extrusion rotated onto the floor lands the right way round
  const R = (sh, a, b, c, d, rr) => {
    sh.moveTo(a + rr, -b);
    sh.lineTo(c - rr, -b);
    sh.quadraticCurveTo(c, -b, c, -b - rr);
    sh.lineTo(c, -d + rr);
    sh.quadraticCurveTo(c, -d, c - rr, -d);
    sh.lineTo(a + rr, -d);
    sh.quadraticCurveTo(a, -d, a, -d + rr);
    sh.lineTo(a, -b - rr);
    sh.quadraticCurveTo(a, -b, a + rr, -b);
  };
  R(s, x0, z0, x1, z1, r);
  for (const [a, b, c, d, rr = 0.6] of holes) {
    const h = new THREE.Path();
    R(h, a, b, c, d, rr);
    s.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(s, {depth: t, bevelEnabled: false, curveSegments: 4}).rotateX(-Math.PI / 2);
}

/** A canvas texture with centred text (legends, screens). */
export function textTex(draw, w = 128, h = 128) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const redraw = (...a) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, w, h);
    draw(g, w, h, ...a);
    tex.needsUpdate = true;
  };
  redraw();
  return {tex, redraw};
}

export const CJK = `-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif`;

/** A legend decal: a plane lying on top of a key. */
export function legend(text, size, color, font = `700 72px ${CJK}`) {
  const {tex} = textTex((g, w, h) => {
    g.fillStyle = color;
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2}));
  return m;
}

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
export const ease = (x) => {
  const u = clamp(x, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
};
