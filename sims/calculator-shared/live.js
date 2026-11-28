// The calculator teardown for children. Each key's depth is the one input: the story's script, a tap on a keytop,
// the on-screen keypad or the slider set it. The carbon pill meets the comb pads at 1.2 mm; the chip finds the key on
// its 4 x 4 matrix (at once, or column by column in slow motion), does the arithmetic in calc.js and lights the
// LCD's segments. The panel shows every displayed digit as the chip keeps it: four bits, 8 4 2 1.
import {createKidPage} from '../kit/kidpage.js';
import {createKidStage} from '../kit/kidstage.js';
import {buildBody} from './body.js';
import {bcd, cells, createCalc, depthAt, DOME, gramsAt, HERO, KEYS, kind, PRESS, pressLength, SCAN_SLOW_HZ} from './calc.js';

const THEME = {bg: '#eef4ee', panel: '#ffffff', chip: 'rgba(255,255,255,.9)', ink: '#1b2330', mute: '#66707d', line: '#d5e0d6', accent: '#ff7a1a'};
const TAGS = {case: '外壳', cap: '按键', dome: '橡胶小帽子', pill: '黑色导电炭粒', comb: '两把金色小梳子', rubber: '橡胶垫', pcb: '电路板', chip: '芯片（黑色小圆包）', lcd: '显示屏', zebra: '斑马条', solar: '太阳能板', battery: '纽扣电池 1.5 伏', row: '横线：第 3 行', col: '竖线：第 2 列'};
const VIEWS_ZH = {overview: '总览', explode: '拆成一层层', cut: '剖开按键', pcb: '电路板', chip: '芯片', lcd: '显示屏', power: '电从哪来'};
// where each label sits from its point, so neighbours never overlap (px)
const OFF = {cap: [46, -64], dome: [52, -26], pill: [-64, -46], comb: [34, 44]};
const SAY = {'+': '加', '−': '减', '×': '乘', '÷': '除', '=': '等于', AC: '清除'};

const loopPress = (t) => depthAt(PRESS.slow, (t - 0.6) % (pressLength(PRESS.slow) + 0.8));
const STEPS = [
  {title: '这是一个计算器', say: '它能帮我们算数。按 3、加号、4、等号，它马上告诉我们：答案是 7！我们一起把它拆开看看吧。', dur: 10, view: 'overview', tags: ['lcd', 'cap'], type: [[0.4, 'AC'], [1.6, '3'], [2.3, '+'], [3.0, '4'], [3.7, '=']]},
  {title: '像一块多层三明治', say: '计算器是一层一层叠起来的：外壳、按键、橡胶垫、显示屏、电路板，最下面还有电池。', dur: 11, view: 'explode', explode: 1, tags: ['case', 'cap', 'rubber', 'lcd', 'pcb', 'battery']},
  {title: '软软的橡胶小帽子', say: '每个按键下面，都有一个软软的橡胶小帽子。帽子里面藏着一颗黑色的小炭粒，它能让电通过。', dur: 10, view: 'cut', cut: true, hide: {top: true}, tags: ['cap', 'dome', 'pill', 'comb']},
  {title: '啪，按下去了', say: '手指按下去，橡胶帽「啪」地一下塌下去。黑色炭粒碰到电路板上两把金色的小梳子，电就从一把梳子跑到另一把梳子。', dur: 11, view: 'cut', cut: true, hide: {top: true}, hero: loopPress, tags: ['pill', 'comb', 'dome']},
  {title: '4 条横线，4 条竖线', say: '16 个按键，只用 4 条横线和 4 条竖线就全连起来了。芯片一列一列地点名，看哪条横线通了电，就知道你按的是哪个键。', dur: 12, view: 'pcb', hide: {top: true, caps: true, rubber: true}, scan: 'slow', type: [[0.3, 'AC'], [0.9, '5', 'scan']], tags: ['row', 'col', 'chip']},
  {title: '黑色小圆包是大脑', say: '电路板上那个黑色的小圆包，里面藏着芯片，它是计算器的大脑。芯片只认识「开」和「关」，它用 4 盏小灯记住一个数字。看下面的小灯：7 就是 关、开、开、开。', dur: 13, view: 'chip', hide: {top: true}, type: [[0.4, 'AC'], [1.2, '7']], tags: ['chip']},
  {title: '算一算', say: '我们按 1、2、加号、9、等号。芯片一下子就把两个数加在一起：21！', dur: 10, view: 'overview', type: [[0.4, 'AC'], [1.4, '1'], [2.0, '2'], [2.8, '+'], [3.6, '9'], [4.4, '=']], tags: ['lcd', 'chip']},
  {title: '7 根小棍子', say: '显示屏上的每个数字，都由 7 根小棍子组成。芯片通过粉色的斑马条给小棍子通电，通了电的小棍子就变黑。8 就是 7 根小棍子全都变黑。', dur: 12, view: 'lcd', ghost: true, type: [[0.4, 'AC'], [1.4, '8'], [2.0, '8'], [2.6, '8'], [3.2, '8']], tags: ['lcd', 'zebra']},
  {title: '电从哪里来', say: '计算器的电，一部分来自上面的太阳能板，一部分来自下面的一颗纽扣电池。有光照着，太阳能板就能发电，黄色的小点就是电在跑。', dur: 11, view: 'power', explode: 0.55, power: true, tags: ['solar', 'battery', 'chip']},
];

export function runLive() {
  const S = {view: 'overview', explode: 0, cut: false, hide: {}, labels: true, scan: 'real', tags: [], hero: null, ghost: false, power: false};
  let T = 0;
  let manual = null;
  let explodeK = 0;
  let presses = [];
  const closed = {};
  const done = {};
  let focus = HERO;
  let lastKey = '';
  let thinkUntil = 0;
  let fired = new Set();
  const calc = createCalc();

  const page = createKidPage({
    theme: THEME,
    pageTitle: '电子计算器 · 给小朋友的拆解',
    eyebrow: '给小朋友的拆解 · 计算器',
    title: '电子计算器',
    sub: '按几个键，它怎么就知道答案了？',
    steps: STEPS,
    readouts: [
      {key: 'disp', label: '显示屏上', hot: true},
      {key: 'last', label: '刚按的键'},
      {key: 'pill', label: '按键下面的炭粒'},
      {key: 'grams', label: '手指要用的力'},
      {key: 'mem', label: '芯片记住了', wide: true},
      {key: 'scan', label: '芯片在点名', wide: true},
    ],
    extra: `<style>.cb{margin-top:16px;padding:12px 14px;border-radius:14px;background:#fff;border:1px solid ${THEME.line}}.cb h3{margin:0 0 8px;font-size:14px;color:${THEME.mute}}.cb-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}.cb-c{display:flex;flex-direction:column;align-items:center;gap:4px}.cb-c b{font-size:20px;line-height:1.2;height:24px}.cb-c i{display:block;width:14px;height:14px;border-radius:50%;background:#dfe5df;border:1px solid #c9d2ca}.cb-c i.on{background:${THEME.accent};border-color:${THEME.accent};box-shadow:0 0 6px ${THEME.accent}}.cb-k{margin:8px 0 0;font-size:13px;color:${THEME.mute};line-height:1.5}</style>
      <section class="cb"><h3>芯片里的小灯：每个数字 4 盏</h3><div class="cb-row" data-bcd></div><p class="cb-k">从上到下的 4 盏灯代表 8、4、2、1。把亮着的灯加起来，就是这个数字。</p></section>`,
    sliders: [{key: 'depth', label: `慢慢按下 ${HERO} 键`, min: 0, max: DOME.travel, step: 0.02}],
    groups: [
      {title: '按键：来算一算', grid: 4, items: KEYS.map((k) => [`k${k.k}`, k.k])},
      {title: '换个角度看', items: Object.entries(VIEWS_ZH).map(([k, l]) => [`v-${k}`, l])},
      {title: '显示', toggle: true, items: [['explode', '拆开'], ['cut', '剖开'], ['xray', '去掉外壳'], ['labels', '标签']]},
      {title: '芯片点名的速度', items: [['slow', '慢动作'], ['real', '真实速度']]},
    ],
    grown: `<p>这是一台普通的 8 位口袋计算器。按键是一整张硅橡胶垫，每个键下面有一个橡胶“小帽”（橡胶碗），帽顶内侧粘着一颗导电炭粒。按下时橡胶帽先变形，到峰值力（约 110 克）后突然塌陷，手指感到“咔”的一下；炭粒随后落在电路板上两组交错的梳状镀金触点上，把它们短接，电路接通。行程约 1.6 mm，约 1.2 mm 时接通。</p>
      <p>16 个键排成 4 × 4 矩阵，只用 8 根线。芯片逐列送出信号、逐行读取，找到被按下的键。芯片通常直接邦定在电路板上，再用黑色环氧树脂封住，就是那个“黑色小圆包”（COB）。芯片内部用 <b>BCD 码</b>保存数字：每个十进制数字占 4 位二进制，按 8-4-2-1 的权重表示，加减乘除都在这上面完成。</p>
      <p>显示屏是反射式液晶（LCD）。每一位由 7 段笔画加一个小数点组成，芯片在笔画电极上加交流电压，液晶分子转向，那一段就显得发黑。液晶和电路板之间靠两根“斑马条”导电橡胶连接：黑色导电层和绝缘层交替排列，每一层对准一个触点。供电来自非晶硅太阳能板和一颗 LR1130 纽扣电池（1.5 V）；液晶显示极省电，所以一点室内光就够用。</p>
      <dl><dt>按键</dt><dd>硅橡胶帽 + 导电炭粒，行程约 1.6 mm</dd><dt>峰值力</dt><dd>约 110 克</dd><dt>键盘矩阵</dt><dd>4 行 × 4 列，16 键</dd><dt>数字存储</dt><dd>BCD，每位 4 bit</dd><dt>显示</dt><dd>8 位七段 LCD + 斑马条</dd><dt>电源</dt><dd>太阳能板 + LR1130（1.5 V，11.6 × 3.1 mm）</dd></dl>`,
    onStep: (i) => {
      const s = STEPS[i];
      Object.assign(S, {view: s.view, explode: s.explode || 0, cut: !!s.cut, hide: s.hide || {}, scan: s.scan || 'real', tags: s.tags || [], hero: s.hero || null, ghost: !!s.ghost, power: !!s.power});
      manual = null;
      fired = new Set();
      st.resetOrbit();
    },
    onButton: (k) => {
      if (k.startsWith('k')) press(k.slice(1), S.scan === 'slow' ? 'scan' : 'tap');
      else if (k.startsWith('v-')) {
        S.view = k.slice(2);
        st.resetOrbit();
      } else if (k === 'explode') S.explode = S.explode ? 0 : 1;
      else if (k === 'cut') S.cut = !S.cut;
      else if (k === 'xray') S.hide = S.hide.top ? {} : {top: true};
      else if (k === 'labels') S.labels = !S.labels;
      else if (k === 'slow' || k === 'real') S.scan = k;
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
    extent: 110,
    onInput: () => page.takeOver(),
    onTap: (x, y) => {
      const hit = st.pick(x, y, body.picks);
      if (hit) {
        page.takeOver();
        press(hit.object.userData.key, S.scan === 'slow' ? 'scan' : 'tap');
      }
    },
  });
  const body = buildBody();
  st.scene.add(body.root);
  const H = body.hero;
  const VIEWS = {
    overview: {tx: 0, ty: 4, tz: 0, az: 0.32, el: 0.95, d: 330},
    explode: {tx: 0, ty: 12, tz: 0, az: 0.6, el: 0.42, d: 400},
    cut: {tx: H.x, ty: 3.2, tz: H.z, az: 0, el: 0.2, d: 66},
    pcb: {tx: 0, ty: 0, tz: 2, az: 0, el: 1.25, d: 280},
    chip: {tx: -8, ty: 0, tz: -22, az: 0.25, el: 0.95, d: 165},
    lcd: {tx: 0, ty: 4, tz: -36, az: 0, el: 1.05, d: 135},
    power: {tx: 10, ty: 2, tz: -30, az: 0.85, el: 0.3, d: 250},
  };
  const bcdEl = page.root.querySelector('[data-bcd]');
  let bcdShown = null;

  function press(k, how = 'tap') {
    presses.push({k, t0: T, p: PRESS[how]});
    focus = k;
  }
  const register = (k) => {
    lastKey = k;
    calc.key(k);
    if (kind(k) === 'eq' || kind(k) === 'op') thinkUntil = T + 0.7;
    page.sound(kind(k) === 'eq' ? 'ding' : 'thock');
  };

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    const age = page.age();
    const step = STEPS[page.step];
    for (const [i, [at, k, how]] of (step.type || []).entries())
      if (!fired.has(i) && age >= at) {
        fired.add(i);
        press(k, how || 'tap');
      }
    presses = presses.filter((p) => T - p.t0 < pressLength(p.p));
    const depth = {};
    for (const k of KEYS) depth[k.k] = 0;
    for (const p of presses) depth[p.k] = Math.max(depth[p.k], depthAt(p.p, T - p.t0));
    if (manual !== null) depth[HERO] = Math.max(depth[HERO], manual);
    else if (S.hero) depth[HERO] = Math.max(depth[HERO], S.hero(age));
    for (const k of KEYS) {
      const was = !!closed[k.k];
      closed[k.k] = was ? depth[k.k] > DOME.contact - 0.1 : depth[k.k] >= DOME.contact;
      if (closed[k.k] && !was) page.sound('click');
      if (!closed[k.k]) done[k.k] = false;
    }
    const down = KEYS.filter((k) => closed[k.k]);
    let scanCol = -1;
    if (S.scan === 'slow') scanCol = Math.floor(T * SCAN_SLOW_HZ) % 4;
    else if (down.length) scanCol = down[down.length - 1].c;
    const rowLit = [false, false, false, false];
    for (const k of down)
      if (k.c === scanCol) {
        rowLit[k.r] = true;
        if (!done[k.k]) {
          done[k.k] = true;
          register(k.k);
        }
      }

    explodeK += (S.explode - explodeK) * (1 - Math.exp(-dt / 0.4));
    const think = T < thinkUntil ? 0.5 + 0.5 * Math.sin((thinkUntil - T) * 18) : 0;
    const pose = {depth, explode: explodeK, cut: S.cut, hide: S.hide, scanCol, rowLit, think, disp: calc.st.disp, ghost: S.ghost, power: S.power, t: T};
    body.update(pose);
    st.frame(dt, VIEWS[S.view]);

    const A = body.anchors(pose);
    const hot = {pill: closed[HERO], comb: closed[HERO], chip: think > 0 || rowLit.some(Boolean), row: rowLit[2], col: scanCol === 1, solar: S.power, battery: S.power};
    page.labels(S.labels ? S.tags.map((id) => ({id, text: TAGS[id], at: st.project(A[id]), hot: !!hot[id], dx: OFF[id]?.[0], dy: OFF[id]?.[1]})) : []);

    // the chip's bits, one column per displayed digit
    if (calc.st.disp !== bcdShown) {
      bcdShown = calc.st.disp;
      bcdEl.innerHTML = cells(calc.st.disp)
        .map(({ch}) => {
          const b = bcd(ch);
          return `<div class="cb-c"><b>${ch === ' ' ? '' : ch}</b>${(b || [0, 0, 0, 0]).map((x) => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div>`;
        })
        .join('');
    }
    page.tick(T, () => {
      const active = {explode: S.explode > 0, cut: S.cut, xray: !!S.hide.top, labels: S.labels, slow: S.scan === 'slow', real: S.scan === 'real'};
      for (const v of Object.keys(VIEWS_ZH)) active[`v-${v}`] = S.view === v;
      for (const k of KEYS) active[`k${k.k}`] = depth[k.k] > 0.3;
      const fd = depth[focus] || 0;
      const m = calc.st;
      return {
        readouts: {
          disp: m.disp === 'E' ? 'E（出错了）' : m.disp,
          last: lastKey ? `${lastKey}${SAY[lastKey] ? `（${SAY[lastKey]}）` : ''}` : '—',
          pill: closed[focus] ? '碰到了，电通了' : '没碰到，没有电',
          grams: `约 ${Math.round(gramsAt(fd))} 克`,
          mem: m.op ? `${m.acc} ${m.op}，等你按下一个数` : m.acc !== null ? `${m.acc}` : '还没有记东西',
          scan: S.scan === 'slow' ? (scanCol >= 0 ? `第 ${scanCol + 1} 列有人按吗？` : '—') : down.length ? `找到 ${down[down.length - 1].k} 键` : '一直在飞快地点名',
        },
        active,
        sliders: {depth: [manual ?? depth[HERO], `${(manual ?? depth[HERO]).toFixed(2)} 毫米`]},
      };
    });
    requestAnimationFrame(loop);
  };
  page.start();
  requestAnimationFrame(loop);
  window.LIVE = {st, body, S, page, calc};
}
