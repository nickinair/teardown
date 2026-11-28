// The little keyboard, built from switch.js: case, steel plate with 14 mm cutouts, twelve clear-housing MX switches
// (cross stem, spring, the two copper leaves), keycaps, the PCB with its row and column traces and a diode per key,
// the controller chip and its crystal, a USB cable and a small screen the letters land on.
// update(s) poses everything from each key's depth and lights the traces the controller is reading.
import * as THREE from 'three';
import {boxGeo, CJK, legend, mat, mesh, plateGeo, smooth, springGeo, taperGeo, textTex, trace, V3} from '../kit/kidparts.js';
import {HERO, KEYS, MX} from './switch.js';

export const COL = {case: '#e3e7ec', plate: '#b4bcc6', pcb: '#1f7a4d', copper: '#d9a441', cap: '#f7f4ee', legend: '#2b2f36', stem: '#d8262f', housing: '#cfe6fb', spring: '#c3c8cf', leaf: '#e3a23c', chip: '#26292e', row: '#2f7de1', col: '#f08c00', hot: '#ff4d2e'};
// heights, PCB top = 0
const Y = {plateBot: MX.plateGap, plateTop: MX.plateGap + MX.plate, stem0: 8.0, housingTop: 11.6, capBot: 12.4, capH: 8.5};
const CHIP = new V3(50, 0, 0);
const ROW_Z = (r) => (r - 1) * MX.pitch + 9.5;
const COL_X = (c) => (c - 1.5) * MX.pitch - 8;
const LEAF_OPEN = 0.165;

export function buildBoard() {
  const root = new THREE.Group();
  const cut = new THREE.Plane(new V3(0, 0, -1), 1e5);
  const mats = [];
  const M = (color, o) => {
    const m = mat(color, o);
    m.clippingPlanes = [cut];
    mats.push(m);
    return m;
  };
  const caseM = M(COL.case, {r: 0.6, side: THREE.DoubleSide});
  const plateM = M(COL.plate, {r: 0.42, m: 0.6, side: THREE.DoubleSide});
  const pcbM = M(COL.pcb, {r: 0.5, side: THREE.DoubleSide});
  const copper = M(COL.copper, {r: 0.35, m: 0.7});
  const housM = M(COL.housing, {r: 0.12, op: 0.3, side: THREE.DoubleSide});
  const stemM = M(COL.stem, {r: 0.45, side: THREE.DoubleSide});
  const capM = M(COL.cap, {r: 0.62, side: THREE.DoubleSide});
  const springM = M(COL.spring, {r: 0.3, m: 0.85});
  const leafM = M(COL.leaf, {r: 0.3, m: 0.75});
  const blackM = M(COL.chip, {r: 0.5});
  const silverM = M('#d5d8dd', {r: 0.3, m: 0.8});
  const glowM = M(COL.hot, {em: COL.hot, ei: 2.2});

  // ------------------------------------------------------------ case, PCB, plate
  root.add(mesh(boxGeo(112, 3.4, 68), caseM, {x: 11, y: -5}));
  for (const z of [-32.5, 32.5]) root.add(mesh(boxGeo(112, 10, 3), caseM, {x: 11, y: -5, z}));
  for (const x of [-43.5, 65.5]) root.add(mesh(boxGeo(3, 10, 62), caseM, {x, y: -5}));
  root.add(mesh(boxGeo(106, 1.6, 62), pcbM, {x: 11, y: -1.6}));
  const plate = mesh(plateGeo([-42, -31, 64, 31], KEYS.map((k) => [k.x - MX.cutout / 2, k.z - MX.cutout / 2, k.x + MX.cutout / 2, k.z + MX.cutout / 2]), MX.plate, 2), plateM, {y: Y.plateBot});
  root.add(plate);

  // ------------------------------------------------------------ traces: rows (blue when read), columns (orange when driven)
  const rowM = [0, 1, 2].map(() => M(COL.copper, {r: 0.35, m: 0.6}));
  const colM = [0, 1, 2, 3].map(() => M(COL.copper, {r: 0.35, m: 0.6}));
  const turn = [41, 43, 45];
  for (let r = 0; r < 3; r++) root.add(trace([[-40, ROW_Z(r)], [turn[r], ROW_Z(r)], [turn[r], -2.4 + 2.4 * r], [CHIP.x - 3.5, -2.4 + 2.4 * r]], 0.8, 0, rowM[r]));
  for (let c = 0; c < 4; c++) root.add(trace([[COL_X(c), 26], [COL_X(c), -25 - 1.4 * c], [47.5 + 1.6 * c, -25 - 1.4 * c], [47.5 + 1.6 * c, -3.5]], 0.8, 0, colM[c]));

  // ------------------------------------------------------------ chip, crystal, USB
  const chip = mesh(boxGeo(7, 0.9, 7), blackM, {x: CHIP.x, z: CHIP.z});
  root.add(chip);
  for (let i = 0; i < 7; i++)
    for (const [dx, dz, w, d] of [[-3.7, 0, 0.8, 0.3], [3.7, 0, 0.8, 0.3], [0, -3.7, 0.3, 0.8], [0, 3.7, 0.3, 0.8]]) {
      const o = (i - 3) * 0.85;
      root.add(mesh(boxGeo(w, 0.25, d), silverM, {x: CHIP.x + dx + (dz ? o : 0), z: CHIP.z + dz + (dx ? o : 0), cast: false}));
    }
  const chipTag = legend('MCU', 6, '#c8cdd4', `700 40px ${CJK}`);
  chipTag.position.set(CHIP.x, 0.95, CHIP.z);
  root.add(chipTag);
  root.add(mesh(boxGeo(3.2, 0.9, 2.4), silverM, {x: CHIP.x, z: 11}));
  root.add(mesh(boxGeo(9, 3.3, 7.5), silverM, {x: CHIP.x, y: 0, z: -29}));

  // ------------------------------------------------------------ the screen and the cable
  const scr = {x: 6, z: -102};
  const monM = mat('#2d3138', {r: 0.5});
  root.add(mesh(boxGeo(34, 2, 16), monM, {x: scr.x, z: scr.z}));
  root.add(mesh(boxGeo(5, 22, 4), monM, {x: scr.x, z: scr.z - 2}));
  root.add(mesh(boxGeo(92, 56, 5), monM, {x: scr.x, y: 22, z: scr.z}));
  let shown = null;
  const screen = textTex(
    (g, w, h, text = '', hot = false) => {
      g.fillStyle = '#fbfbf8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8eaee';
      g.fillRect(0, 0, w, 34);
      for (const [i, cc] of ['#ff5f57', '#febc2e', '#28c840'].entries()) {
        g.fillStyle = cc;
        g.beginPath();
        g.arc(22 + i * 22, 17, 7, 0, 7);
        g.fill();
      }
      g.font = `700 112px ui-monospace,"JetBrains Mono",monospace`;
      g.textBaseline = 'middle';
      const t = text.slice(-7);
      const x0 = 34;
      for (let i = 0; i < t.length; i++) {
        g.fillStyle = hot && i === t.length - 1 ? COL.hot : '#1d2026';
        g.fillText(t[i], x0 + i * 66, 180);
      }
      g.fillStyle = COL.row;
      g.fillRect(x0 + t.length * 66 + 4, 120, 8, 120);
    },
    512,
    300,
  );
  const face = new THREE.Mesh(new THREE.PlaneGeometry(86, 50.4), new THREE.MeshBasicMaterial({map: screen.tex, toneMapped: false}));
  face.position.set(scr.x, 50, scr.z + 2.6);
  root.add(face);
  const path = new THREE.CatmullRomCurve3([new V3(CHIP.x, 1, CHIP.z - 3), new V3(CHIP.x, 1.6, -28), new V3(CHIP.x, 1.7, -37), new V3(CHIP.x - 2, 1.4, -52), new V3(34, 1.4, -76), new V3(14, 1.4, -90), new V3(scr.x, 7, scr.z - 4)]);
  const cablePath = new THREE.CatmullRomCurve3(path.points.slice(2));
  root.add(mesh(new THREE.TubeGeometry(cablePath, 80, 1.5, 8, false), mat('#3a3e45', {r: 0.6})));
  const packet = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), new THREE.MeshStandardMaterial({color: COL.hot, emissive: COL.hot, emissiveIntensity: 2}));
  root.add(packet);

  // ------------------------------------------------------------ the twelve switches
  const capGeo = taperGeo(18.2, 18.2, 12.7, 14.0, Y.capH, 1.6, 3);
  const keys = KEYS.map((k) => {
    const g = new THREE.Group();
    g.position.set(k.x, 0, k.z);
    root.add(g);
    const base = new THREE.Group();
    g.add(base);
    base.add(mesh(boxGeo(13.9, Y.plateTop, 13.9), housM, {cast: false}));
    base.add(mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.8, 20).translate(0, 1.9, 0), housM, {cast: false}));
    base.add(mesh(boxGeo(3.2, 6.5, 0.25), leafM, {z: -5.6}));
    const leafPivot = new THREE.Group();
    leafPivot.position.set(0, 0.5, -5.35);
    leafPivot.add(mesh(boxGeo(3.2, 6.0, 0.25), leafM));
    base.add(leafPivot);
    const glow = mesh(new THREE.SphereGeometry(0.95, 14, 10), glowM, {y: 6.0, z: -5.47, cast: false});
    base.add(glow);
    for (const [x, z] of [[1.4, -5.6], [-1.4, -4.6]]) base.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 4.6, 10).translate(0, -1.2, 0), copper, {x, z}));
    const top = mesh(taperGeo(MX.housing, MX.housing, 11.2, 11.6, Y.housingTop - Y.plateTop, 1.2, 2), housM, {y: Y.plateTop, cast: false});
    g.add(top);
    const stem = new THREE.Group();
    g.add(stem);
    stem.add(mesh(boxGeo(6.0, 3.6, 6.0), stemM, {y: Y.stem0}));
    stem.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.0, 14).translate(0, 2, 0), stemM, {y: 4.0}));
    stem.add(mesh(boxGeo(4.1, 3.6, 1.17), stemM, {y: Y.housingTop}));
    stem.add(mesh(boxGeo(1.17, 3.6, 4.1), stemM, {y: Y.housingTop}));
    stem.add(mesh(boxGeo(2.0, 4.5, 1.0), stemM, {y: 3.5, z: -3.6}));
    const cap = new THREE.Group();
    g.add(cap);
    const capMesh = mesh(capGeo, capM, {y: Y.capBot});
    capMesh.userData.key = k.ch;
    cap.add(capMesh);
    const lg = legend(k.ch, 9.5, COL.legend, `800 92px ui-rounded,${CJK}`);
    lg.position.y = Y.capBot + Y.capH + 0.06;
    lg.material.clippingPlanes = [cut];
    cap.add(lg);
    // diode: pin A -> diode -> row trace; pin B -> column trace
    const dio = new THREE.Group();
    dio.position.set(5.5, 0.9, 6.5);
    dio.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.6, 14).rotateZ(Math.PI / 2), blackM));
    dio.add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.6, 14).rotateZ(Math.PI / 2), silverM, {x: 1.3}));
    g.add(dio);
    g.add(trace([[1.4, -5.6], [1.4, 6.5], [3.4, 6.5]], 0.6, 0, rowM[k.r]));
    g.add(trace([[7.6, 6.5], [7.6, 9.5]], 0.6, 0, rowM[k.r]));
    g.add(trace([[-1.4, -4.6], [-8, -4.6]], 0.6, 0, colM[k.c]));
    const spring = mesh(springGeo(2.7, 0.45, 7, 0.6, Y.stem0), springM, {cast: false});
    base.add(spring);
    return {...k, g, base, top, stem, cap, capMesh, leafPivot, glow, spring, dio, sk: ''};
  });
  const hero = keys.find((k) => k.ch === HERO);

  // ------------------------------------------------------------ pose
  const update = (s) => {
    const e = s.explode;
    cut.constant = s.cut ? hero.z : 1e5;
    plate.visible = !s.xray;
    for (const k of keys) {
      const d = s.depth[k.ch] || 0;
      const isHero = k === hero;
      const ex = isHero ? e : 0;
      const bOff = 4 * ex;
      k.base.position.y = bOff;
      k.top.position.y = Y.plateTop + 12 * ex;
      k.stem.position.y = -d + 20 * ex;
      k.cap.position.y = -d + 32 * ex;
      k.cap.visible = !s.xray;
      const closed = smooth(MX.act - 0.3, MX.act, d) * (1 - smooth(0.02, 0.2, ex));
      k.leafPivot.rotation.x = LEAF_OPEN * (1 - closed);
      k.glow.scale.setScalar(Math.max(0.001, closed));
      const key = `${d.toFixed(2)}|${ex.toFixed(2)}`;
      if (key !== k.sk) {
        k.sk = key;
        k.spring.geometry.dispose();
        k.spring.geometry = springGeo(2.7, 0.45, 7, 0.6, Y.stem0 - d + 20 * ex - bOff);
      }
    }
    for (let c = 0; c < 4; c++) {
      const on = s.scanCol === c;
      colM[c].color.set(on ? COL.col : COL.copper);
      colM[c].emissive.set(on ? COL.col : '#000000');
      colM[c].emissiveIntensity = on ? 0.9 : 0;
    }
    for (let r = 0; r < 3; r++) {
      const on = !!s.rowLit[r];
      rowM[r].color.set(on ? COL.row : COL.copper);
      rowM[r].emissive.set(on ? COL.row : '#000000');
      rowM[r].emissiveIntensity = on ? 1.0 : 0;
    }
    packet.visible = s.packet >= 0;
    if (packet.visible) packet.position.copy(path.getPointAt(Math.min(1, s.packet)));
    const sk = `${s.screen}|${s.screenHot}`;
    if (sk !== shown) {
      shown = sk;
      screen.redraw(s.screen, s.screenHot);
    }
  };

  // ------------------------------------------------------------ where the labels point
  const anchors = (s) => {
    const d = s.depth[HERO] || 0;
    const e = s.explode;
    const w = (x, y, z) => new V3(x, y, z);
    return {
      cap: w(hero.x + 6, Y.capBot + Y.capH - d + 32 * e, hero.z - 4),
      stem: w(hero.x + 2, Y.housingTop + 2.4 - d + 20 * e, hero.z),
      spring: w(hero.x - 2.7, (0.6 + Y.stem0 - d) / 2 + 4 * e, hero.z + 1.2),
      leaf: w(hero.x, 5.4 + 4 * e, hero.z - 5.5),
      housing: w(hero.x + 7.2, Y.plateTop + 4 + 12 * e, hero.z + 4),
      plate: w(hero.x + 9.5, Y.plateTop, hero.z + 9.5),
      pcb: w(60, 0, 24),
      diode: w(hero.x + 5.5, 1.6, hero.z + 6.5),
      row: w(-8, 0.2, ROW_Z(1)),
      col: w(COL_X(0), 0.2, -18),
      chip: w(CHIP.x, 1, CHIP.z),
      xtal: w(CHIP.x, 1, 11),
      cable: cablePath.getPointAt(0.45),
      screen: w(scr.x + 30, 72, scr.z + 3),
    };
  };

  const picks = keys.map((k) => k.capMesh);
  return {root, keys, hero, update, anchors, picks, ROW_Z, COL_X};
}
