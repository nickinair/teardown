// The numbers of an MX-style linear switch (Cherry MX Red) and the little 12-key board around it. Millimetres,
// centinewtons, seconds. Every pose, readout and label reads from here: one input per key, its depth d (0 .. 4 mm).
export const MX = {
  pitch: 19.05, // key to key, the 0.75 inch grid every keyboard uses
  travel: 4.0, // total travel
  act: 2.0, // the leaves touch here (actuation point)
  reset: 1.8, // and part again here on the way up
  f0: 30, // spring preload at rest, cN
  fAct: 45, // operating force at the actuation point, cN
  cutout: 14.0, // plate hole
  housing: 15.6, // top housing at its base
  plateGap: 3.5, // PCB top to plate bottom
  plate: 1.5, // steel plate
};
/** Spring force at depth d: linear from the preload, 45 cN at actuation, 60 cN at the bottom. */
export const forceAt = (d) => MX.f0 + ((MX.fAct - MX.f0) / MX.act) * Math.min(MX.travel, Math.max(0, d));
/** The same force as grams on a scale (1 cN = 1.02 g), and as one-yuan coins (6.1 g each) for a child. */
export const gramsAt = (d) => forceAt(d) * 1.0197;
export const coinsAt = (d) => gramsAt(d) / 6.1;

export const LAYOUT = [
  ['Q', 'W', 'E', 'R'],
  ['A', 'S', 'D', 'F'],
  ['Z', 'X', 'C', 'V'],
];
export const KEYS = LAYOUT.flatMap((row, r) => row.map((ch, c) => ({ch, r, c, x: (c - 1.5) * MX.pitch, z: (r - 1) * MX.pitch})));
export const HERO = 'A';
/** USB HID usage code of a letter: A = 0x04 ... Z = 0x1D. */
export const hid = (ch) => 0x04 + ch.charCodeAt(0) - 65;
export const hex = (v) => `0x${v.toString(16).toUpperCase().padStart(2, '0')}`;

// one press of a key, as depth over time since it started: a quick tap, a slow demonstration, a press held long enough
// for the slowed-down scan to find it
export const PRESS = {
  tap: {down: 0.06, hold: 0.08, up: 0.09},
  slow: {down: 1.3, hold: 0.9, up: 1.1},
  scan: {down: 0.25, hold: 1.5, up: 0.3},
};
const io = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
export function depthAt(p, t) {
  if (t < 0) return 0;
  if (t < p.down) return MX.travel * io(t / p.down);
  if (t < p.down + p.hold) return MX.travel;
  if (t < p.down + p.hold + p.up) return MX.travel * (1 - io((t - p.down - p.hold) / p.up));
  return 0;
}
export const pressLength = (p) => p.down + p.hold + p.up;

// the controller scans one column at a time; a real one visits every column about a thousand times a second
export const SCAN_REAL_HZ = 1000;
export const SCAN_SLOW_HZ = 2.5; // columns per second in the slowed-down demonstration
