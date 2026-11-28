// The keyboard teardown for children. One input per key, its depth: the story's script, a tap on a keycap, the
// buttons or the slider set it, and everything else follows from it through switch.js. The leaves close at 2 mm and
// open again at 1.8 mm; the controller scans the columns (slowed to 2.5 a second for the story, or at its real speed,
// where a closed key is found at once), lights the row it reads, and sends the key's USB code down the cable to the
// screen.
import {ease} from '../kit/kidparts.js';
import {createKidPage} from '../kit/kidpage.js';
import {createKidStage} from '../kit/kidstage.js';
import {buildBoard} from './board.js';
import {coinsAt, depthAt, gramsAt, hex, HERO, hid, KEYS, MX, PRESS, pressLength, SCAN_SLOW_HZ} from './switch.js';

const THEME = {bg: '#f6f1e7', panel: '#ffffff', chip: 'rgba(255,255,255,.9)', ink: '#1d2230', mute: '#6b7080', line: '#e2dacb', accent: '#ff5a36'};
const TAGS = {cap: '键帽', stem: '轴芯（红色十字柱）', spring: '弹簧', leaf: '两片铜片', housing: '透明外壳', plate: '钢板', pcb: '电路板', diode: '二极管（单行道）', row: '横线：第 2 行', col: '竖线：第 1 列', chip: '芯片（小大脑）', xtal: '晶振（芯片的心跳）', cable: 'USB 线', screen: '电脑屏幕'};
const VIEWS_ZH = {overview: '总览', key: '一个按键', cut: '剖开看', leaf: '看铜片', pcb: '电路板', chip: '芯片', usb: '连到电脑'};

// the slow press, looped, and a press that stops just past the leaves
const loopPress = (t) => depthAt(PRESS.slow, (t - 0.6) % (pressLength(PRESS.slow) + 0.6));
const holdPast = (t) => MX.travel * 0.62 * ease((t - 0.8) / 2.2) * (t < 7.4 ? 1 : 1 - ease((t - 7.4) / 1));

const STEPS = [
  {title: '这是一块机械键盘', say: '我们用它来打字。每个按键下面都藏着一个小机关，我们一起把它拆开看看吧！', dur: 9, view: 'overview', tags: ['cap', 'screen'], clear: true, type: [[1.4, 'C'], [2.1, 'A'], [2.8, 'R']]},
  {title: '拔下键帽', say: '键帽就像一顶小帽子，戴在一根红色的十字小柱子上。这根小柱子叫「轴芯」。', dur: 9, view: 'key', explode: 1, tags: ['cap', 'stem', 'housing']},
  {title: '透明的小房子', say: '轴芯住在一个透明的小房子里。房子里还有一根弹簧，和两片金色的铜片。', dur: 9, view: 'cut', cut: true, tags: ['stem', 'spring', 'leaf', 'housing']},
  {title: '弹簧像蹦床', say: '手指按下去，弹簧被压扁了。松开手，弹簧又把按键弹回来，就像蹦床一样。', dur: 10, view: 'cut', cut: true, hero: loopPress, tags: ['spring', 'stem']},
  {title: '铜片碰一碰，电就通了', say: '按到一半，也就是 2 毫米的时候，两片铜片碰在一起，电就能流过去了，像打开了一扇小门。', dur: 10, view: 'leaf', hero: holdPast, tags: ['leaf', 'stem']},
  {title: '电路板像一张棋盘', say: '键盘下面是绿色的电路板。铜线排成横着的「行」和竖着的「列」，像一张棋盘。每个按键旁边有一个小二极管，像单行道，电只能朝一个方向走。', dur: 12, view: 'pcb', xray: true, mark: {row: 1, col: 0}, tags: ['row', 'col', 'diode', 'chip']},
  {title: '芯片在点名', say: '小芯片一列一列地点名：第 1 列有人按吗？第 2 列呢？找到啦！第 2 行、第 1 列，就是 A 键！真正的键盘，每秒能点名 1000 次。', dur: 12, view: 'chip', xray: true, scan: 'slow', type: [[0.8, 'A', 'scan']], tags: ['chip', 'xtal', 'row', 'col']},
  {title: '告诉电脑', say: '芯片顺着 USB 线告诉电脑：「我按了 A！」A 的暗号是 4 号。电脑收到暗号，屏幕上就出现了 A。', dur: 10, view: 'usb', slowSend: true, type: [[0.9, 'A']], tags: ['cable', 'screen', 'chip']},
  {title: '一起来打字', say: '从按下到屏幕出字，只要几毫秒，比眨一下眼睛还快。我们来打 C、A、R，小汽车！', dur: 10, view: 'overview', clear: true, type: [[1.2, 'C'], [1.8, 'A'], [2.4, 'R']], tags: ['screen', 'cap']},
];

export function runLive() {
  // ------------------------------------------------------------ state
  const S = {view: 'overview', explode: 0, cut: false, xray: false, labels: true, scan: 'real', tags: [], mark: null, hero: null, slowSend: false};
  let T = 0;
  let manual = null;
  let explodeK = 0;
  let presses = [];
  const closed = {};
  const sent = {};
  let packets = [];
  let screen = '';
  let hotUntil = 0;
  let focus = HERO;
  let lastCode = '';
  let fired = new Set();

  const page = createKidPage({
    theme: THEME,
    pageTitle: '机械键盘 · 给小朋友的拆解',
    eyebrow: '给小朋友的拆解 · 键盘',
    title: '机械键盘',
    sub: '按下一个键，字母是怎么跑到屏幕上的？',
    steps: STEPS,
    readouts: [
      {key: 'depth', label: '按下去多深（最深 4 毫米）', hot: true},
      {key: 'grams', label: '手指要用多大的力'},
      {key: 'leaf', label: '两片铜片'},
      {key: 'scan', label: '芯片在点名'},
      {key: 'coins', label: '这么大的力，差不多是', wide: true},
      {key: 'code', label: 'USB 线上发出的暗号', wide: true},
      {key: 'screen', label: '屏幕上打出了', wide: true},
    ],
    sliders: [{key: 'depth', label: `慢慢按下 ${HERO} 键`, min: 0, max: MX.travel, step: 0.05}],
    groups: [
      {title: '打字：点一个键', grid: 4, items: KEYS.map((k) => [`k${k.ch}`, k.ch])},
      {title: '换个角度看', items: Object.entries(VIEWS_ZH).map(([k, l]) => [`v-${k}`, l])},
      {title: '显示', toggle: true, items: [['explode', '拆开'], ['cut', '剖开'], ['xray', '透视'], ['labels', '标签']]},
      {title: '芯片点名的速度', items: [['slow', '慢动作'], ['real', '真实速度'], ['clear', '清空屏幕']]},
    ],
    grown: `<p>这是一块 12 键的小键盘，开关按 Cherry MX 红轴（线性轴）的公开参数建模。键帽装在十字轴芯上；按下时轴芯压缩弹簧，轴芯背面的推杆让开动片，动片弹回去贴上静片，电路接通。总行程 4 mm，<b>按到 2 mm 触发</b>，回弹到约 1.8 mm 断开。弹簧预压约 30 cN，触发时 45 cN，按到底约 60 cN。</p>
      <p>按键排成 3 行 × 4 列的矩阵，12 个键只用 7 根线。主控芯片逐列输出信号，同时读各行：哪一行读到信号，交叉点上的键就是被按下的那个。每个键串一个二极管，同时按多个键时电流不会绕路，避免误判（俗称“鬼键”）。真实键盘每秒扫描约 1000 次，还会做约 5 ms 的消抖，防止铜片接触时的抖动被当成好几次按键。</p>
      <p>认出按键后，芯片通过 USB HID 协议把<b>键码</b>发给电脑：A 是 0x04，B 是 0x05，依次类推。电脑再把键码变成字母显示出来。慢动作只是为了让孩子看清楚，真实过程只要几毫秒。</p>
      <dl><dt>键距</dt><dd>19.05 mm</dd><dt>定位板</dt><dd>钢板 1.5 mm，开孔 14 × 14 mm</dd><dt>行程 / 触发点</dt><dd>4.0 mm / 2.0 mm</dd><dt>触发力</dt><dd>约 45 cN（≈ 46 克）</dd><dt>扫描</dt><dd>约 1000 次 / 秒</dd><dt>键码</dt><dd>A = 0x04（USB HID）</dd></dl>`,
    onStep: (i) => {
      const s = STEPS[i];
      Object.assign(S, {view: s.view, explode: s.explode || 0, cut: !!s.cut, xray: !!s.xray, scan: s.scan || 'real', tags: s.tags || [], mark: s.mark || null, hero: s.hero || null, slowSend: !!s.slowSend});
      manual = null;
      fired = new Set();
      if (s.clear) screen = '';
      st.resetOrbit();
    },
    onButton: (k) => {
      if (k[0] === 'k' && k.length === 2) press(k[1], S.scan === 'slow' ? 'scan' : 'tap');
      else if (k.startsWith('v-')) {
        S.view = k.slice(2);
        st.resetOrbit();
      } else if (k === 'explode') S.explode = S.explode ? 0 : 1;
      else if (k === 'cut') S.cut = !S.cut;
      else if (k === 'xray') S.xray = !S.xray;
      else if (k === 'labels') S.labels = !S.labels;
      else if (k === 'slow' || k === 'real') S.scan = k;
      else if (k === 'clear') screen = '';
    },
    onSlider: (k, v) => {
      manual = v;
      focus = HERO;
      S.hero = null;
    },
  });
  const st = createKidStage({
    box: page.stage,
    bg: THEME.bg,
    extent: 130,
    onInput: () => page.takeOver(),
    onTap: (x, y) => {
      const hit = st.pick(x, y, board.picks);
      if (hit) {
        page.takeOver();
        press(hit.object.userData.key, S.scan === 'slow' ? 'scan' : 'tap');
      }
    },
  });
  const board = buildBoard();
  st.scene.add(board.root);
  const H = board.hero;
  const VIEWS = {
    overview: {tx: 8, ty: 10, tz: -30, az: 0.42, el: 0.62, d: 380},
    key: {tx: H.x, ty: 22, tz: 0, az: 0.6, el: 0.36, d: 165},
    cut: {tx: H.x, ty: 8, tz: 0, az: 0.0, el: 0.34, d: 100},
    leaf: {tx: H.x, ty: 4.5, tz: -4.6, az: -Math.PI / 2, el: 0.12, d: 62},
    pcb: {tx: 10, ty: 0, tz: 0, az: 0, el: 1.2, d: 270},
    chip: {tx: 26, ty: 0, tz: 0, az: 0.15, el: 1.05, d: 220},
    usb: {tx: 26, ty: 22, tz: -56, az: 0.62, el: 0.42, d: 290},
  };

  function press(ch, kind = 'tap') {
    presses.push({ch, t0: T, p: PRESS[kind]});
    focus = ch;
  }

  // ------------------------------------------------------------ the frame
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    const age = page.age();
    // the step's own script: timed key presses
    const step = STEPS[page.step];
    for (const [i, [at, ch, kind]] of (step.type || []).entries())
      if (!fired.has(i) && age >= at) {
        fired.add(i);
        press(ch, kind || 'tap');
      }
    // depth of every key
    presses = presses.filter((p) => T - p.t0 < pressLength(p.p));
    const depth = {};
    for (const k of KEYS) depth[k.ch] = 0;
    for (const p of presses) depth[p.ch] = Math.max(depth[p.ch], depthAt(p.p, T - p.t0));
    if (manual !== null) depth[HERO] = Math.max(depth[HERO], manual);
    else if (S.hero) depth[HERO] = Math.max(depth[HERO], S.hero(age));
    // the leaves: close at 2.0 mm, open at 1.8 mm
    for (const k of KEYS) {
      const d = depth[k.ch];
      const was = !!closed[k.ch];
      closed[k.ch] = was ? d > MX.reset : d >= MX.act;
      if (closed[k.ch] && !was) page.sound('click');
      if (!closed[k.ch]) sent[k.ch] = false;
    }
    // the scan: one column at a time
    const down = KEYS.filter((k) => closed[k.ch]);
    let scanCol = -1;
    if (S.scan === 'slow') scanCol = Math.floor(T * SCAN_SLOW_HZ) % 4;
    else if (down.length) scanCol = down[down.length - 1].c;
    const rowLit = [false, false, false];
    for (const k of down)
      if (k.c === scanCol) {
        rowLit[k.r] = true;
        if (!sent[k.ch]) {
          sent[k.ch] = true;
          packets.push({ch: k.ch, t0: T, dur: S.slowSend || S.scan === 'slow' ? 2.2 : 0.35});
          lastCode = `${k.ch} → 暗号 ${hid(k.ch)} 号（${hex(hid(k.ch))}）`;
        }
      }
    if (S.mark && scanCol < 0) {
      scanCol = S.mark.col;
      rowLit[S.mark.row] = true;
    }
    // packets on their way down the cable
    let pk = -1;
    packets = packets.filter((p) => {
      const u = (T - p.t0) / p.dur;
      if (u >= 1) {
        screen = (screen + p.ch).slice(-12);
        hotUntil = T + 1.2;
        page.sound('ding');
        return false;
      }
      pk = Math.max(pk, u);
      return true;
    });
    const screenHot = T < hotUntil;

    explodeK += (S.explode - explodeK) * (1 - Math.exp(-dt / 0.35));
    const pose = {depth, explode: explodeK, cut: S.cut, xray: S.xray, scanCol, rowLit, packet: pk, screen, screenHot};
    board.update(pose);
    st.frame(dt, VIEWS[S.view]);

    // labels
    const A = board.anchors(pose);
    const fd = depth[focus] || 0;
    const hot = {leaf: closed[HERO], spring: depth[HERO] > 0.2, row: rowLit[1], col: scanCol === 0, chip: rowLit.some(Boolean), screen: pk >= 0};
    page.labels(S.labels ? S.tags.map((id) => ({id, text: TAGS[id], at: st.project(A[id]), hot: !!hot[id]})) : []);

    page.tick(T, () => {
      const active = {explode: S.explode > 0, cut: S.cut, xray: S.xray, labels: S.labels, slow: S.scan === 'slow', real: S.scan === 'real'};
      for (const v of Object.keys(VIEWS_ZH)) active[`v-${v}`] = S.view === v;
      for (const k of KEYS) active[`k${k.ch}`] = depth[k.ch] > 0.3;
      return {
        readouts: {
          depth: `${focus} 键 ${fd.toFixed(1)} 毫米`,
          grams: `约 ${Math.round(gramsAt(fd))} 克`,
          leaf: closed[focus] ? '碰上了，电通了' : '分开，没有电',
          scan: S.scan === 'slow' ? (scanCol >= 0 ? `第 ${scanCol + 1} 列` : '—') : down.length ? `找到 ${down[down.length - 1].ch} 键` : '每秒 1000 次',
          coins: `${Math.round(coinsAt(fd))} 枚一元硬币压在键上`,
          code: lastCode || '还没有按键',
          screen: screen || '（空的）',
        },
        active,
        sliders: {depth: [manual ?? depth[HERO], `${(manual ?? depth[HERO]).toFixed(1)} 毫米`]},
      };
    });
    requestAnimationFrame(loop);
  };
  page.start();
  requestAnimationFrame(loop);
  window.LIVE = {st, board, S, page};
}
