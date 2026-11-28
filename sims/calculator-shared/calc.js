// The numbers and the logic of a basic 8-digit pocket calculator. Millimetres, grams, seconds.
// One input per key: its depth d (0 .. 1.6 mm). The rubber dome buckles on the way down, the carbon pill under it
// meets the gold comb pads at 1.2 mm, and the chip reads the 4 x 4 matrix, does the sum and drives the 7-segment LCD.
export const DOME = {
  travel: 1.6, // keytop travel
  contact: 1.2, // the carbon pill meets the pads here
  peak: [0.7, 110], // the dome's peak force: (mm, g)
  snap: [1.1, 55], // and where it has collapsed
  bottom: 150, // pill squeezed on the pads
};
/** Finger force over depth: up to the peak, the snap as the dome buckles, then the pill pressing on the pads. */
export function gramsAt(d) {
  const [pd, pf] = DOME.peak;
  const [sd, sf] = DOME.snap;
  if (d <= 0) return 0;
  if (d < pd) return (pf * d) / pd;
  if (d < sd) return pf + ((sf - pf) * (d - pd)) / (sd - pd);
  if (d < DOME.contact) return sf;
  return sf + ((DOME.bottom - sf) * Math.min(1, (d - DOME.contact) / (DOME.travel - DOME.contact)));
}

export const LAYOUT = [
  ['AC', '÷', '×', '−'],
  ['7', '8', '9', '+'],
  ['4', '5', '6', '='],
  ['1', '2', '3', '0'],
];
export const PITCH = {x: 15, z: 15};
export const KEYS = LAYOUT.flatMap((row, r) => row.map((k, c) => ({k, r, c, x: (c - 1.5) * PITCH.x, z: -8 + r * PITCH.z})));
export const HERO = '5';
export const kind = (k) => (k === 'AC' ? 'ac' : /^[0-9]$/.test(k) ? 'digit' : k === '=' ? 'eq' : 'op');

export const PRESS = {
  tap: {down: 0.06, hold: 0.09, up: 0.08},
  slow: {down: 1.4, hold: 0.8, up: 1.1},
  scan: {down: 0.25, hold: 1.5, up: 0.3},
};
const io = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
export function depthAt(p, t) {
  const D = DOME.travel;
  if (t < 0) return 0;
  if (t < p.down) return D * io(t / p.down);
  if (t < p.down + p.hold) return D;
  if (t < p.down + p.hold + p.up) return D * (1 - io((t - p.down - p.hold) / p.up));
  return 0;
}
export const pressLength = (p) => p.down + p.hold + p.up;
export const SCAN_SLOW_HZ = 2.5;

// ------------------------------------------------------------ the arithmetic, as the chip does it
const DIGITS = 8;
function format(v) {
  if (!Number.isFinite(v) || Math.abs(v) >= 10 ** DIGITS) return 'E';
  const neg = v < 0;
  const a = Math.abs(v);
  const int = Math.floor(a).toString().length;
  let s = a.toFixed(Math.max(0, DIGITS - int));
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s.replace('.', '').length > DIGITS) s = s.slice(0, DIGITS + (s.includes('.') ? 1 : 0)).replace(/\.$/, '');
  if (/^0\.?0*$/.test(s)) s = '0';
  return (neg && s !== '0' ? '-' : '') + s;
}
export function createCalc() {
  const st = {disp: '0', acc: null, op: null, fresh: true};
  const num = () => Number(st.disp);
  const run = () => {
    const a = st.acc;
    const b = num();
    const r = st.op === '+' ? a + b : st.op === '−' ? a - b : st.op === '×' ? a * b : b === 0 ? NaN : a / b;
    st.disp = format(r);
    st.acc = st.disp === 'E' ? null : Number(st.disp);
  };
  return {
    st,
    key(k) {
      const t = kind(k);
      if (t === 'ac') return Object.assign(st, {disp: '0', acc: null, op: null, fresh: true});
      if (st.disp === 'E') return st;
      if (t === 'digit') {
        if (st.fresh) st.disp = k;
        else if (st.disp.replace(/[-.]/g, '').length < DIGITS) st.disp = st.disp === '0' ? k : st.disp + k;
        st.fresh = false;
      } else if (t === 'op') {
        if (st.op && !st.fresh) run();
        else st.acc = num();
        st.op = k;
        st.fresh = true;
      } else if (t === 'eq' && st.op) {
        run();
        st.op = null;
        st.fresh = true;
      }
      return st;
    },
  };
}

/** The display as 8 cells: a character for each, and whether its decimal point is lit. Right-aligned like the LCD. */
export function cells(disp) {
  const out = [];
  for (const ch of disp) {
    if (ch === '.') {
      if (out.length) out[out.length - 1].dp = true;
    } else out.push({ch, dp: false});
  }
  while (out.length < DIGITS) out.unshift({ch: ' ', dp: false});
  return out.slice(-DIGITS);
}
// which of the seven segments a, b, c, d, e, f, g each character lights
export const SEG = {
  0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', E: 'adefg', ' ': '',
};
/** A digit as the chip keeps it: four bits, 8 4 2 1 (binary-coded decimal). */
export const bcd = (ch) => (/[0-9]/.test(ch) ? [8, 4, 2, 1].map((b) => (Number(ch) & b ? 1 : 0)) : null);
