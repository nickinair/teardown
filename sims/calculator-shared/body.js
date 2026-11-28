// The pocket calculator, layer by layer, from calc.js: back case and LR1130 coin cell, the PCB with a pair of gold
// comb pads under every key and the 4 x 4 matrix running to the chip-on-board blob, two zebra strips, the LCD with
// eight 7-segment digits, the solar cell, the rubber keypad (a dome and a carbon pill per key), the keytops and the
// top case. update(s) poses it from each key's depth, the display string and the step's highlights.
import * as THREE from 'three';
import {boxGeo, CJK, legend, mat, mesh, plateGeo, taperGeo, textTex, trace, V3} from '../kit/kidparts.js';
import {cells, DOME, HERO, KEYS, kind, SEG} from './calc.js';

export const COL = {top: '#2f6fd6', back: '#2558ad', pcb: '#1f7a4d', gold: '#e2b44a', rubber: '#a7b0b9', pill: '#1c1d20', lcd: '#c9d2bd', seg: '#1a201b', zebra: '#e7a3b2', solar: '#4a2f3a', blob: '#121315', row: '#2f7de1', col: '#ff8a00', hot: '#ff4d2e'};
const Y = {pcb: 0, rubber: 0.8, domeTop: 3.6, capH: 4.5, case: 5.0, caseT: 1.6, zebra: 2.4, lcd: 1.6, solar: 3.6};
const BLOB = new V3(-18, 0, -18);
const LCD_Z = -36;
const ROW_Z = (r) => -8 + r * 15 - 6.5;
const COL_X = (c) => (c - 1.5) * 15 + 6.2;

export function buildBody() {
  const root = new THREE.Group();
  const cut = new THREE.Plane(new V3(0, 0, -1), 1e5);
  const M = (color, o) => {
    const m = mat(color, o);
    m.clippingPlanes = [cut];
    return m;
  };
  const L = {top: new THREE.Group(), caps: new THREE.Group(), rubber: new THREE.Group(), lcd: new THREE.Group(), zebra: new THREE.Group(), pcb: new THREE.Group(), battery: new THREE.Group(), back: new THREE.Group(), solar: new THREE.Group()};
  for (const g of Object.values(L)) root.add(g);

  // ------------------------------------------------------------ back case and coin cell
  const backM = M(COL.back, {r: 0.55, side: THREE.DoubleSide});
  L.back.add(mesh(boxGeo(72, 1.5, 120), backM, {y: -5.5, z: -2}));
  for (const z of [-61, 57]) L.back.add(mesh(boxGeo(72, 5.5, 2), backM, {y: -5.5, z}));
  for (const x of [-35, 35]) L.back.add(mesh(boxGeo(2, 5.5, 116), backM, {y: -5.5, x, z: -2}));
  const metal = M('#d7dadf', {r: 0.28, m: 0.85});
  L.battery.add(mesh(new THREE.CylinderGeometry(5.8, 5.8, 3.1, 40).translate(0, 1.55, 0), metal, {x: 20, y: -4, z: -20}));
  const bt = legend('1.5V', 8, '#5b6068', `800 40px ${CJK}`);
  bt.position.set(20, -0.88, -20);
  L.battery.add(bt);

  // ------------------------------------------------------------ PCB: comb pads, the matrix, the blob
  const pcbM = M(COL.pcb, {r: 0.5, side: THREE.DoubleSide});
  L.pcb.add(mesh(boxGeo(68, 0.8, 114), pcbM, {y: -0.8, z: -2}));
  const rowM = [0, 1, 2, 3].map(() => M(COL.gold, {r: 0.3, m: 0.75}));
  const colM = [0, 1, 2, 3].map(() => M(COL.gold, {r: 0.3, m: 0.75}));
  for (const k of KEYS) {
    // comb A (the row side): a spine at the left and three fingers; comb B (the column side) interleaves two
    const a = rowM[k.r];
    const b = colM[k.c];
    L.pcb.add(trace([[k.x - 3.4, k.z - 3], [k.x - 3.4, k.z + 3]], 0.7, 0, a));
    for (const dz of [-2.4, 0, 2.4]) L.pcb.add(trace([[k.x - 3.4, k.z + dz], [k.x + 2.0, k.z + dz]], 0.6, 0, a));
    L.pcb.add(trace([[k.x + 3.4, k.z - 2], [k.x + 3.4, k.z + 2]], 0.7, 0, b));
    for (const dz of [-1.2, 1.2]) L.pcb.add(trace([[k.x - 2.0, k.z + dz], [k.x + 3.4, k.z + dz]], 0.6, 0, b));
    L.pcb.add(trace([[k.x - 3.4, k.z - 3], [k.x - 3.4, ROW_Z(k.r)]], 0.5, 0, a));
    L.pcb.add(trace([[k.x + 3.4, k.z], [COL_X(k.c), k.z]], 0.5, 0, b));
  }
  for (let r = 0; r < 4; r++) L.pcb.add(trace([[27, ROW_Z(r)], [-30 - 1.2 * r, ROW_Z(r)], [-30 - 1.2 * r, -20 + 1.3 * r], [-24, -20 + 1.3 * r]], 0.6, 0, rowM[r]));
  for (let c = 0; c < 4; c++) L.pcb.add(trace([[COL_X(c), 44], [COL_X(c), -10 - 1.2 * c], [-16, -10 - 1.2 * c]], 0.6, 0, colM[c]));
  const padM = M(COL.gold, {r: 0.3, m: 0.75});
  for (const z of [-43.5, -28.5]) for (let i = 0; i < 24; i++) L.pcb.add(mesh(boxGeo(1.1, 0.07, 1.8), padM, {x: -26.5 + i * 2.3, z, cast: false}));
  for (let i = 0; i < 6; i++) L.pcb.add(trace([[-22 + i * 1.6, -22], [-22 + i * 1.6, -27.5]], 0.45, 0, padM));
  const blobM = M(COL.blob, {r: 0.25, em: '#000000'});
  const blob = mesh(new THREE.SphereGeometry(6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.38, 1), blobM, {x: BLOB.x, z: BLOB.z});
  L.pcb.add(blob);

  // ------------------------------------------------------------ zebra strips and the LCD
  const {tex: zt} = textTex((g, w, h) => {
    g.fillStyle = COL.zebra;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#4b3a40';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h);
  }, 256, 16);
  const zebraM = new THREE.MeshStandardMaterial({map: zt, roughness: 0.8, clippingPlanes: [cut]});
  for (const z of [-43.5, -28.5]) L.zebra.add(mesh(boxGeo(56, Y.zebra, 1.8), zebraM, {z}));
  const lcdY = Y.zebra;
  L.lcd.add(mesh(boxGeo(58, Y.lcd, 18), M(COL.lcd, {r: 0.22}), {y: lcdY, z: LCD_Z}));
  // the eight digits: seven segments and a point each, plus faint ghosts of every segment
  const segOn = new THREE.MeshBasicMaterial({color: COL.seg, clippingPlanes: [cut]});
  const ghostM = new THREE.MeshBasicMaterial({color: '#aeb79f', clippingPlanes: [cut]});
  const SY = lcdY + Y.lcd + 0.02;
  const S = {h: [4.0, 0.9], v: [0.9, 3.6]};
  const segPos = {a: [0, -4.4, 'h'], g: [0, 0, 'h'], d: [0, 4.4, 'h'], f: [-2.3, -2.2, 'v'], b: [2.3, -2.2, 'v'], e: [-2.3, 2.2, 'v'], c: [2.3, 2.2, 'v']};
  const digits = [];
  for (let i = 0; i < 8; i++) {
    const cx = -25 + i * 7;
    const d = {seg: {}, ghost: [], dp: null};
    for (const [s, [x, z, o]] of Object.entries(segPos)) {
      const [w, dd] = S[o];
      const geo = new THREE.BoxGeometry(w, 0.04, dd);
      const on = new THREE.Mesh(geo, segOn);
      on.position.set(cx + x + (o === 'v' ? 0 : 0) - z * 0.08, SY + 0.01, LCD_Z + z);
      const gh = new THREE.Mesh(geo, ghostM);
      gh.position.copy(on.position);
      gh.position.y -= 0.005;
      L.lcd.add(on, gh);
      d.seg[s] = on;
      d.ghost.push(gh);
    }
    d.dp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), segOn);
    d.dp.position.set(cx + 3.3, SY + 0.01, LCD_Z + 4.6);
    L.lcd.add(d.dp);
    digits.push(d);
  }

  // ------------------------------------------------------------ solar cell
  const {tex: st} = textTex((g, w, h) => {
    g.fillStyle = COL.solar;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(200,170,180,.45)';
    g.lineWidth = 2;
    for (let x = 0; x < w; x += w / 4) g.strokeRect(x + 2, 3, w / 4 - 4, h - 6);
  }, 256, 64);
  L.solar.add(mesh(boxGeo(34, 1.0, 9), new THREE.MeshStandardMaterial({map: st, roughness: 0.25, metalness: 0.3, clippingPlanes: [cut]}), {x: 12, y: Y.solar, z: -54}));
  for (const x of [-3, 27]) L.solar.add(mesh(boxGeo(1.2, Y.solar, 1.2), M('#8d9198', {r: 0.4}), {x, z: -54}));

  // ------------------------------------------------------------ rubber keypad: sheet, domes, pills
  const rubM = M(COL.rubber, {r: 0.8, side: THREE.DoubleSide});
  L.rubber.add(mesh(boxGeo(64, Y.rubber, 62), rubM, {z: 14.5}));
  const outer = new THREE.LatheGeometry([[4.6, 0], [5.4, 0], [4.8, 0.8], [4.0, 2.2], [3.6, 2.8], [0.01, 2.8]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  const inner = new THREE.LatheGeometry([[0.01, 2.1], [3.0, 2.1], [4.2, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  const pillM = M(COL.pill, {r: 0.6});

  // ------------------------------------------------------------ keytops and their legends
  const capM = {digit: M('#fbfbf8', {r: 0.5}), op: M('#ff9f1c', {r: 0.5}), eq: M('#ff9f1c', {r: 0.5}), ac: M('#ef476f', {r: 0.5})};
  const capGeo = taperGeo(12, 11, 10.6, 9.6, Y.capH, 1.5, 3);
  const keys = KEYS.map((k) => {
    const dome = new THREE.Group();
    dome.position.set(k.x, Y.rubber, k.z);
    dome.add(mesh(outer, rubM, {cast: false}), mesh(inner, rubM, {cast: false}));
    L.rubber.add(dome);
    const pill = mesh(new THREE.CylinderGeometry(2.0, 2.0, 1.6, 24).translate(0, -0.8, 0), pillM, {x: k.x, y: Y.rubber + 2.1, z: k.z});
    L.rubber.add(pill);
    const cap = new THREE.Group();
    cap.position.set(k.x, 0, k.z);
    const cm = mesh(capGeo, capM[kind(k.k)], {y: Y.domeTop});
    cm.userData.key = k.k;
    cap.add(cm);
    const lg = legend(k.k, k.k === 'AC' ? 9 : 8, kind(k.k) === 'digit' ? '#23262d' : '#ffffff', `800 ${k.k === 'AC' ? 54 : 80}px ui-rounded,${CJK}`);
    lg.position.y = Y.domeTop + Y.capH + 0.06;
    lg.material.clippingPlanes = [cut];
    cap.add(lg);
    L.caps.add(cap);
    return {...k, dome, pill, cap, cm};
  });
  const hero = keys.find((k) => k.k === HERO);

  // ------------------------------------------------------------ top case with its windows
  const holes = [[-30, -46, 30, -26, 2], [-6, -59.5, 30, -48.5, 1.5], ...KEYS.map((k) => [k.x - 6.7, k.z - 6.2, k.x + 6.7, k.z + 6.2, 1.6])];
  const topM = M(COL.top, {r: 0.5, side: THREE.DoubleSide});
  L.top.add(mesh(plateGeo([-36, -62, 36, 58], holes, Y.caseT, 6), topM, {y: Y.case}));
  for (const z of [-61, 57]) L.top.add(mesh(boxGeo(72, Y.case, 2), topM, {z}));
  for (const x of [-35, 35]) L.top.add(mesh(boxGeo(2, Y.case, 116), topM, {x, z: -2}));
  const brand = legend('CALC-8', 26, '#ffffff', `800 30px ${CJK}`);
  brand.position.set(-18, Y.case + Y.caseT + 0.05, -54);
  L.top.add(brand);

  // ------------------------------------------------------------ power: dots running from the cell and the battery to the chip
  const powerPaths = [
    new THREE.CatmullRomCurve3([new V3(12, Y.solar, -54), new V3(-3, 1.5, -54), new V3(-3, 0.3, -40), new V3(-14, 0.3, -24), BLOB.clone().setY(1.5)]),
    new THREE.CatmullRomCurve3([new V3(20, -1, -20), new V3(14, 0.3, -17), new V3(-6, 0.3, -16), BLOB.clone().setY(1.5)]),
  ];
  const dotM = new THREE.MeshBasicMaterial({color: '#ffcc33'});
  const dots = [];
  for (const p of powerPaths)
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), dotM);
      dots.push({d, p, i});
      root.add(d);
    }

  // ------------------------------------------------------------ pose
  let shownDisp = null;
  let shownGhost = null;
  const update = (s) => {
    const e = s.explode;
    cut.constant = s.cut ? hero.z : 1e5;
    L.top.position.y = 44 * e;
    L.caps.position.y = 34 * e;
    L.rubber.position.y = 24 * e;
    L.solar.position.y = 30 * e;
    L.lcd.position.y = 16 * e;
    L.zebra.position.y = 8 * e;
    L.battery.position.y = -12 * e;
    L.back.position.y = -22 * e;
    L.top.visible = !s.hide.top;
    L.caps.visible = !s.hide.caps;
    L.rubber.visible = !s.hide.rubber;
    for (const k of keys) {
      const d = s.depth[k.k] || 0;
      k.cap.position.y = -d;
      // the dome folds down under the keytop; the pill rides with it until it lands on the pads
      k.dome.scale.y = (2.8 - Math.min(d, DOME.travel) * 0.85) / 2.8;
      k.pill.position.y = Y.rubber + 2.1 - Math.min(d, DOME.contact + 0.03);
    }
    for (let r = 0; r < 4; r++) {
      const on = !!s.rowLit[r];
      rowM[r].color.set(on ? COL.row : COL.gold);
      rowM[r].emissive.set(on ? COL.row : '#000000');
      rowM[r].emissiveIntensity = on ? 0.9 : 0;
    }
    for (let c = 0; c < 4; c++) {
      const on = s.scanCol === c;
      colM[c].color.set(on ? COL.col : COL.gold);
      colM[c].emissive.set(on ? COL.col : '#000000');
      colM[c].emissiveIntensity = on ? 0.9 : 0;
    }
    blobM.emissive.set(COL.hot);
    blobM.emissiveIntensity = s.think * 0.9;
    if (s.disp !== shownDisp) {
      shownDisp = s.disp;
      cells(s.disp).forEach((cl, i) => {
        const lit = SEG[cl.ch] ?? '';
        for (const [n, m] of Object.entries(digits[i].seg)) m.visible = lit.includes(n);
        digits[i].dp.visible = cl.dp;
      });
    }
    if (s.ghost !== shownGhost) {
      shownGhost = s.ghost;
      for (const d of digits) for (const g of d.ghost) g.visible = s.ghost;
    }
    for (const {d, p, i} of dots) {
      d.visible = s.power;
      if (s.power) d.position.copy(p.getPointAt((s.t * 0.35 + i / 4) % 1));
    }
  };

  const anchors = (s) => {
    const e = s.explode;
    const d = s.depth[HERO] || 0;
    const w = (x, y, z) => new V3(x, y, z);
    return {
      case: w(28, Y.case + Y.caseT + 44 * e, 44),
      cap: w(hero.x + 4, Y.domeTop + Y.capH - d + 34 * e, hero.z - 3),
      dome: w(hero.x + 4.6, Y.rubber + 1.2 + 24 * e, hero.z),
      pill: w(hero.x - 1, Y.rubber + 1.0 - Math.min(d, DOME.contact) + 24 * e, hero.z),
      comb: w(hero.x + 2, 0.1, hero.z - 2.4),
      rubber: w(-28, Y.rubber + 24 * e, 40),
      pcb: w(30, 0, 50),
      chip: w(BLOB.x, 2.2, BLOB.z),
      lcd: w(-27, Y.zebra + Y.lcd + 16 * e, LCD_Z - 6),
      zebra: w(-28, Y.zebra + 8 * e, -28.5),
      solar: w(22, Y.solar + 1 + 30 * e, -54),
      battery: w(24, -0.9 - 12 * e, -16),
      row: w(14, 0.1, ROW_Z(2)),
      col: w(COL_X(1), 0.1, 40),
    };
  };

  return {root, keys, hero, update, anchors, picks: keys.map((k) => k.cm)};
}
