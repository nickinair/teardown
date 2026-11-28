// The page of a children's teardown. A story of short steps drives the machine: each step names one thing, shows it
// (view, cutaway, the part working) and says it in a sentence a five-year-old can follow. Left alone the page plays
// the steps in a loop; any tap, drag or button hands control to the visitor, and 25 s of quiet hands it back.
// "读给我听" reads the step aloud (speechSynthesis), so a child who cannot read yet can still follow; taps make a
// small click. Layout: stage left and story right on a wide screen, stage on top and story below on a phone.
//
//   const page = createKidPage({theme, eyebrow, title, sub, steps: [{title, say, dur}], readouts, extra, groups,
//     sliders, grown, onStep(i), onButton(key), onSlider(key, v)});
//   frame(): page.tick(T, () => ({readouts, active, labels, sliders})); page.labels([{id, text, at: [x, y] | null}])
import {CJK} from './kidparts.js';

const IDLE = 25;
const css = (c) => `
html,body{margin:0;height:100%;overflow:hidden;background:${c.bg}}
#app{display:none!important}
*{box-sizing:border-box}
.kp{position:fixed;inset:0;display:grid;grid-template-columns:minmax(0,1fr) min(420px,38vw);font-family:${CJK};color:${c.ink};-webkit-font-smoothing:antialiased}
.kp-stage{position:relative;overflow:hidden;min-height:0}
.kp-gl{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}
.kp-gl:active{cursor:grabbing}
.kp-lab{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.kp-lab svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.kp-tag{position:absolute;left:0;top:0;padding:5px 11px;border-radius:14px;background:${c.panel};border:2px solid ${c.ink};font-size:15px;font-weight:700;white-space:nowrap;box-shadow:0 2px 0 ${c.ink};transition:opacity .25s}
.kp-tag.hot{background:${c.accent};border-color:${c.accent};color:#fff;box-shadow:0 2px 0 rgba(0,0,0,.25)}
.kp-top{position:absolute;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top));display:flex;gap:8px;align-items:center;pointer-events:none}
.kp-top>*{pointer-events:auto}
.kp-chip{height:36px;padding:0 14px;display:inline-flex;align-items:center;gap:6px;border-radius:18px;border:1px solid ${c.line};background:${c.chip};color:${c.ink};font:600 14px ${CJK};text-decoration:none;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);cursor:pointer;white-space:nowrap}
.kp-chip.on{background:${c.ink};color:${c.panel};border-color:${c.ink}}
.kp-sp{flex:1}
.kp-tour{position:absolute;left:50%;bottom:12px;transform:translateX(-50%)}
.kp-tour i{display:block;width:8px;height:8px;border-radius:50%;background:${c.accent}}
.kp-tour.on i{animation:kpblink 1.2s steps(2) infinite}
@keyframes kpblink{50%{opacity:.15}}
.kp-panel{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:${c.bg};border-left:1px solid ${c.line};padding:0 18px calc(28px + env(safe-area-inset-bottom))}
.kp-head{padding:18px 0 10px}
.kp-eye{font-size:13px;font-weight:700;color:${c.accent}}
.kp-head h1{margin:2px 0 0;font-size:26px;line-height:1.2;font-weight:900}
.kp-sub{margin:4px 0 0;font-size:14px;color:${c.mute};line-height:1.5}
.kp-step{position:sticky;top:0;z-index:2;margin:0 -18px;padding:12px 18px 14px;background:${c.bg};border-bottom:1px solid ${c.line}}
.kp-prog{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:${c.mute}}
.kp-dots{display:flex;gap:5px;flex:1;flex-wrap:wrap}
.kp-dots button{width:22px;height:22px;border-radius:50%;border:2px solid ${c.line};background:${c.panel};padding:0;font:700 11px ${CJK};color:${c.mute};cursor:pointer}
.kp-dots button.on{border-color:${c.accent};background:${c.accent};color:#fff}
.kp-dots button.done{border-color:${c.accent};color:${c.accent}}
.kp-card{margin-top:10px;padding:14px 16px;border-radius:16px;background:${c.panel};border:2px solid ${c.ink};box-shadow:0 3px 0 ${c.ink}}
.kp-card h2{margin:0;font-size:22px;line-height:1.3;font-weight:900}
.kp-card p{margin:6px 0 0;font-size:18px;line-height:1.7}
.kp-nav{display:flex;gap:8px;margin-top:10px}
.kp-nav button{flex:1;min-height:46px;border-radius:23px;border:2px solid ${c.ink};background:${c.panel};color:${c.ink};font:700 16px ${CJK};cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;touch-action:manipulation}
.kp-nav button.go{background:${c.ink};color:${c.panel}}
.kp-nav button.say{flex:1.25;background:${c.accent};border-color:${c.accent};color:#fff}
.kp-nav button:active{transform:translateY(1px)}
.kp-nav svg{width:20px;height:20px}
.kp-bar{height:4px;margin-top:10px;border-radius:2px;background:${c.line};overflow:hidden}
.kp-bar i{display:block;height:100%;width:0;background:${c.accent}}
.kp-read{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:16px 0 4px}
.kp-read>div{background:${c.panel};border:1px solid ${c.line};border-radius:12px;padding:10px 12px;min-width:0}
.kp-read>div.w{grid-column:1/-1}
.kp-read b{display:block;font:800 22px/1.2 ${CJK};font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kp-read>div.hot b{color:${c.accent}}
.kp-read span{display:block;margin-top:2px;font-size:13px;color:${c.mute}}
.kp-g{margin-top:16px}
.kp-g h3,.kp-grown h3{margin:0 0 8px;font-size:14px;font-weight:700;color:${c.mute}}
.kp-btns{display:flex;flex-wrap:wrap;gap:8px}
.kp-btns.grid{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}
.kp-btns button{min-height:44px;padding:0 14px;border-radius:22px;border:1px solid ${c.line};background:${c.panel};color:${c.ink};font:700 15px ${CJK};cursor:pointer;touch-action:manipulation}
.kp-btns.grid button{border-radius:12px;padding:0;font-size:18px;min-height:48px}
.kp-btns button.on{background:${c.ink};border-color:${c.ink};color:${c.panel}}
.kp-btns.tg button.on{background:${c.accent};border-color:${c.accent};color:#fff}
.kp-btns button:active{transform:scale(.96)}
.kp-sl{margin-top:16px}
.kp-sl label{display:flex;justify-content:space-between;font-size:14px;font-weight:700}
.kp-sl label span{color:${c.accent};font-variant-numeric:tabular-nums}
.kp-sl input{width:100%;height:38px;margin:0;accent-color:${c.accent}}
.kp-grown{margin-top:24px;padding-top:16px;border-top:1px solid ${c.line}}
.kp-grown p{margin:0 0 10px;font-size:15px;line-height:1.75}
.kp-grown dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:10px 0 0;font-size:14px}
.kp-grown dt{color:${c.mute}}
.kp-grown dd{margin:0;font-weight:700}
.kp-hint{margin:18px 0 0;font-size:13px;line-height:1.6;color:${c.mute};text-align:center}
@media (max-width:860px) and (orientation:portrait){.kp{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,46svh) minmax(0,1fr)}.kp-panel{border-left:0;border-top:1px solid ${c.line}}.kp-card p{font-size:17px}}
@media (orientation:landscape) and (max-height:560px){.kp{grid-template-columns:minmax(0,1fr) min(380px,46vw)}.kp-head{display:none}}
@media (prefers-reduced-motion:reduce){.kp-tour.on i{animation:none}}
`;
const SPK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

export function createKidPage(o) {
  const c = o.theme;
  const style = document.createElement('style');
  style.textContent = css(c);
  document.head.appendChild(style);
  document.documentElement.lang = 'zh-CN';
  document.title = o.pageTitle || o.title;
  const n = o.steps.length;

  const root = document.createElement('div');
  root.className = 'kp';
  root.innerHTML = `
  <div class="kp-stage">
    <div class="kp-lab"><svg></svg></div>
    <div class="kp-top"><a class="kp-chip" href="./" data-back>‹ 全部机器</a><span class="kp-sp"></span><button class="kp-chip" type="button" data-read>自动朗读：关</button><button class="kp-chip on" type="button" data-sound>声音：开</button></div>
    <button class="kp-chip kp-tour" type="button"><i></i><span></span></button>
  </div>
  <aside class="kp-panel">
    <header class="kp-head"><div class="kp-eye">${o.eyebrow}</div><h1>${o.title}</h1><p class="kp-sub">${o.sub}</p></header>
    <div class="kp-step">
      <div class="kp-prog"><span data-count></span><div class="kp-dots">${o.steps.map((_, i) => `<button type="button" data-step="${i}" aria-label="第 ${i + 1} 步">${i + 1}</button>`).join('')}</div></div>
      <div class="kp-card"><h2 data-st></h2><p data-say></p>
        <div class="kp-nav"><button type="button" data-prev aria-label="上一步">‹</button><button type="button" class="say" data-speak>${SPK}读给我听</button><button type="button" class="go" data-next>下一步 ›</button></div>
        <div class="kp-bar"><i></i></div></div>
    </div>
    <section class="kp-read">${o.readouts.map((r) => `<div class="${r.wide ? 'w' : ''} ${r.hot ? 'hot' : ''}"><b data-r="${r.key}">—</b><span>${r.label}</span></div>`).join('')}</section>
    ${o.extra || ''}
    ${(o.sliders || []).map((s) => `<div class="kp-sl"><label>${s.label}<span data-sv="${s.key}"></span></label><input type="range" data-s="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" aria-label="${s.label}"></div>`).join('')}
    ${o.groups.map((g) => `<section class="kp-g"><h3>${g.title}</h3><div class="kp-btns ${g.toggle ? 'tg' : ''} ${g.grid ? 'grid' : ''}" style="--n:${g.grid || 0}">${g.items.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('')}</div></section>`).join('')}
    <section class="kp-grown"><h3>给大人看的说明</h3>${o.grown}</section>
    <p class="kp-hint">点一下画面里的按键就能按它 · 拖动画面转着看 · 双指捏合放大<br>放着不动会自动讲解，随便点一下就交给你来玩</p>
  </aside>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const stage = $('.kp-stage');
  const labEl = $('.kp-lab');
  const labSvg = labEl.querySelector('svg');

  // ------------------------------------------------------------ sound: one shared context, opened by the first tap
  let ac = null;
  let muted = false;
  const wake = () => {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ac = null;
    }
  };
  addEventListener('pointerdown', wake, {capture: true});
  const sound = (kind) => {
    if (!ac || muted) return;
    try {
      const t = ac.currentTime;
      const g = ac.createGain();
      g.connect(ac.destination);
      if (kind === 'ding') {
        const os = ac.createOscillator();
        os.type = 'sine';
        os.frequency.setValueAtTime(1046, t);
        os.frequency.setValueAtTime(1318, t + 0.09);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        os.connect(g);
        os.start(t);
        os.stop(t + 0.52);
        return;
      }
      // a click or a soft thock: a short burst of filtered noise
      const len = kind === 'thock' ? 0.07 : 0.03;
      const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
      const src = ac.createBufferSource();
      src.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = kind === 'thock' ? 900 : 3200;
      bp.Q.value = 1.2;
      g.gain.value = kind === 'thock' ? 0.7 : 0.45;
      src.connect(bp).connect(g);
      src.start(t);
    } catch {
      /* no sound, no harm */
    }
  };

  // ------------------------------------------------------------ speech
  let autoRead = false;
  let speaking = false;
  const speak = (text) => {
    try {
      const ss = window.speechSynthesis;
      if (!ss) return;
      ss.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.9;
      u.pitch = 1.1;
      const vs = ss.getVoices();
      const v = vs.find((x) => /zh[-_]CN/i.test(x.lang)) || vs.find((x) => /^zh/i.test(x.lang));
      if (v) u.voice = v;
      speaking = true;
      const done = () => (speaking = false);
      u.onend = done;
      u.onerror = done;
      setTimeout(done, 25000);
      ss.speak(u);
    } catch {
      speaking = false;
    }
  };

  // ------------------------------------------------------------ the story
  let T = 0;
  let step = 0;
  let t0 = 0;
  let tour = true;
  let lastInput = -99;
  const card = {count: $('[data-count]'), st: $('[data-st]'), say: $('[data-say]'), bar: $('.kp-bar i')};
  const dots = [...root.querySelectorAll('[data-step]')];
  const go = (i, by) => {
    step = ((i % n) + n) % n;
    t0 = T;
    const s = o.steps[step];
    card.count.textContent = `第 ${step + 1} 步`;
    card.st.textContent = s.title;
    card.say.textContent = s.say;
    dots.forEach((d, j) => {
      d.classList.toggle('on', j === step);
      d.classList.toggle('done', j < step);
    });
    if (autoRead || by === 'speak') speak(`${s.title}。${s.say}`);
    o.onStep(step, by);
  };
  const takeOver = () => {
    lastInput = T;
    tour = false;
  };
  const tourBtn = $('.kp-tour');
  tourBtn.addEventListener('click', () => {
    if (tour) takeOver();
    else {
      tour = true;
      go(step, 'tour');
    }
  });
  $('[data-prev]').addEventListener('click', () => (takeOver(), go(step - 1, 'user')));
  $('[data-next]').addEventListener('click', () => (takeOver(), go(step + 1, 'user')));
  $('[data-speak]').addEventListener('click', () => {
    lastInput = T;
    const s = o.steps[step];
    speak(`${s.title}。${s.say}`);
  });
  for (const d of dots) d.addEventListener('click', () => (takeOver(), go(+d.dataset.step, 'user')));
  const readBtn = $('[data-read]');
  readBtn.addEventListener('click', () => {
    autoRead = !autoRead;
    readBtn.textContent = `自动朗读：${autoRead ? '开' : '关'}`;
    readBtn.classList.toggle('on', autoRead);
    if (autoRead) speak(`${o.steps[step].title}。${o.steps[step].say}`);
    else window.speechSynthesis?.cancel();
  });
  const soundBtn = $('[data-sound]');
  soundBtn.addEventListener('click', () => {
    muted = !muted;
    soundBtn.textContent = `声音：${muted ? '关' : '开'}`;
    soundBtn.classList.toggle('on', !muted);
  });
  $('[data-back]').addEventListener('click', (e) => {
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });

  // ------------------------------------------------------------ controls
  const R = Object.fromEntries([...root.querySelectorAll('[data-r]')].map((x) => [x.dataset.r, x]));
  const B = {};
  for (const b of root.querySelectorAll('.kp-g [data-k]')) {
    B[b.dataset.k] = b;
    b.addEventListener('click', () => {
      takeOver();
      o.onButton(b.dataset.k);
      last = -1;
    });
  }
  const SV = Object.fromEntries([...root.querySelectorAll('[data-sv]')].map((x) => [x.dataset.sv, x]));
  const SI = {};
  const held = {};
  for (const s of o.sliders || []) {
    const inp = root.querySelector(`input[data-s="${s.key}"]`);
    SI[s.key] = inp;
    inp.addEventListener('input', () => {
      takeOver();
      held[s.key] = true;
      o.onSlider(s.key, Number(inp.value));
      last = -1;
    });
    for (const ev of ['change', 'pointerup', 'touchend']) inp.addEventListener(ev, () => (held[s.key] = false));
  }

  // ------------------------------------------------------------ labels over the stage
  const tags = new Map();
  const labels = (list) => {
    const [W, H] = [stage.clientWidth, stage.clientHeight];
    let lines = '';
    const seen = new Set();
    const placed = [];
    // a narrow stage (a phone) shows at most three labels at once
    for (const l of W < 520 ? list.slice(0, 3) : list) {
      seen.add(l.id);
      let el = tags.get(l.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'kp-tag';
        labEl.appendChild(el);
        tags.set(l.id, el);
      }
      if (el.textContent !== l.text) el.textContent = l.text;
      el.classList.toggle('hot', !!l.hot);
      if (!l.at) {
        el.style.opacity = '0';
        continue;
      }
      const [x, y] = l.at;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const dx = l.dx ?? (x > W * 0.62 ? -1 : 1) * 34;
      const dy = l.dy ?? -38;
      let lx = dx < 0 ? x + dx - w : x + dx;
      let ly = y + dy - h / 2;
      lx = Math.min(W - w - 8, Math.max(8, lx));
      ly = Math.min(H - h - 54, Math.max(52, ly));
      // nudge clear of the labels already placed: down, then up, a step at a time
      const hit = (yy) => placed.some((r) => lx < r.x + r.w + 6 && lx + w + 6 > r.x && yy < r.y + r.h + 4 && yy + h + 4 > r.y);
      for (let k = 1, y0 = ly; hit(ly) && k < 9; k++) ly = Math.min(H - h - 10, Math.max(46, y0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (h + 6)));
      placed.push({x: lx, y: ly, w, h});
      el.style.opacity = '1';
      el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
      const ex = dx < 0 ? lx + w : lx;
      lines += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${(ly + h / 2).toFixed(1)}" stroke="${c.ink}" stroke-width="2"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${l.hot ? c.accent : c.ink}" stroke="#fff" stroke-width="2"/>`;
    }
    for (const [id, el] of tags) if (!seen.has(id)) el.style.opacity = '0';
    labSvg.innerHTML = lines;
  };

  // ------------------------------------------------------------ per frame
  let last = -1;
  const tick = (now, get) => {
    T = now;
    const s = o.steps[step];
    if (tour && !speaking && T - t0 > s.dur) go(step + 1, 'tour');
    if (!tour && T - lastInput > IDLE) {
      tour = true;
      go(step, 'tour');
    }
    card.bar.style.width = tour ? `${Math.min(100, ((T - t0) / s.dur) * 100).toFixed(1)}%` : '0%';
    if (last >= 0 && T - last < 0.12) return;
    last = T;
    const st = get();
    tourBtn.classList.toggle('on', tour);
    tourBtn.lastChild.textContent = tour ? '自动讲解中 · 点一下自己玩' : '▶ 继续自动讲解';
    for (const [k, v] of Object.entries(st.readouts || {})) if (R[k] && R[k].textContent !== v) R[k].textContent = v;
    for (const [k, v] of Object.entries(st.active || {})) B[k]?.classList.toggle('on', !!v);
    for (const [k, v] of Object.entries(st.labels || {})) if (B[k] && B[k].textContent !== v) B[k].textContent = v;
    for (const [k, [v, text]] of Object.entries(st.sliders || {})) {
      if (SV[k]) SV[k].textContent = text;
      if (SI[k] && !held[k]) SI[k].value = String(v);
    }
  };

  return {
    stage,
    root,
    go,
    tick,
    labels,
    sound,
    takeOver,
    get tour() {
      return tour;
    },
    get step() {
      return step;
    },
    age: () => T - t0,
    start: () => go(0, 'tour'),
  };
}
