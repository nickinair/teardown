// The phone layout of a live page. In portrait the 1600 x 900 console cannot be read, so the stage is cropped
// around the machine and fills the top of the screen, and a native panel scrolls under it: the title, the live
// readouts, the same controls as the console, the sliders and a short explainer. Every console button is forwarded
// to the console's own button (ui.btn[k].click()), so the tour, the takeover and the state stay in one place.
// Landscape and desktop keep the full console untouched. Two fingers on the stage zoom (sent on as wheel events).
//
//   const mob = createMobile({app, canvas, ui, theme, crop: {cx, cy, w}, eyebrow, title, sub, readouts, groups,
//     sliders, about, toggleTour});
//   fit():   const s = mob.place(W, H); if (s) scale = s; else { ...the desktop fit }
//   frame(): mob.tick(T, () => ({tour, readouts: {k: text}, active: {k: bool}, labels: {k: text}, sliders: {k: [v, text]}}))

const CJK = `-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",Inter,system-ui,sans-serif`;

export const isPortraitPhone = () => innerHeight > innerWidth && innerWidth < 820;

const css = (c) => `
#app{position:fixed!important}
.mp-over,.mp-panel{display:none}
body.mp .ui,body.mp .turn{display:none!important}
body.mp .mp-over,body.mp .mp-panel{display:block}
.mp-over{position:fixed;left:0;right:0;top:0;height:var(--mp-h);pointer-events:none;z-index:20;font-family:${CJK}}
.mp-over>*{pointer-events:auto}
.mp-back{position:absolute;left:12px;top:calc(10px + env(safe-area-inset-top));height:32px;padding:0 12px;display:flex;align-items:center;gap:4px;border-radius:16px;background:${c.chip};color:${c.ink};font-size:13px;font-weight:600;text-decoration:none;border:1px solid ${c.line};-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.mp-tour{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);height:32px;padding:0 14px;display:flex;align-items:center;gap:8px;border-radius:16px;background:${c.chip};color:${c.ink};font:600 13px ${CJK};border:1px solid ${c.line};white-space:nowrap;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.mp-tour i{display:block;width:7px;height:7px;border-radius:50%;background:${c.accent}}
.mp-tour.on i{animation:mpblink 1.2s steps(2) infinite}
@keyframes mpblink{50%{opacity:.15}}
.mp-panel{position:fixed;left:0;right:0;top:var(--mp-h);bottom:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;z-index:10;background:${c.bg};color:${c.ink};font-family:${CJK};border-top:1px solid ${c.line};padding:0 16px calc(28px + env(safe-area-inset-bottom));box-shadow:0 -8px 24px rgba(0,0,0,.06)}
.mp-panel *{box-sizing:border-box}
.mp-head{padding:16px 0 12px}
.mp-eye{font-size:11px;font-weight:600;letter-spacing:.14em;color:${c.accent}}
.mp-head h1{margin:4px 0 0;font-size:22px;line-height:1.25;font-weight:700;letter-spacing:-.01em}
.mp-sub{margin:4px 0 0;font-size:13px;line-height:1.5;color:${c.mute}}
.mp-read{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 6px}
.mp-read>div{background:${c.panel};border:1px solid ${c.line};border-radius:10px;padding:10px 12px;min-width:0}
.mp-read>div.w{grid-column:1/-1}
.mp-read b{display:block;font:700 22px/1.15 Inter,${CJK};font-variant-numeric:tabular-nums;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-read>div.w b{font-size:16px;line-height:1.4;letter-spacing:0;white-space:normal}
.mp-read>div.hot b{color:${c.accent}}
.mp-read span{display:block;margin-top:3px;font-size:12px;color:${c.mute}}
.mp-g{margin-top:16px}
.mp-g h2,.mp-about h2{margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:.12em;color:${c.mute}}
.mp-btns{display:flex;flex-wrap:wrap;gap:8px}
.mp-btns button{min-height:40px;padding:0 14px;border-radius:20px;border:1px solid ${c.line};background:${c.panel};color:${c.ink};font:600 14px ${CJK};-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.mp-btns button.on{background:${c.ink};border-color:${c.ink};color:${c.bg}}
.mp-btns.tg button.on{background:${c.accent};border-color:${c.accent};color:#fff}
.mp-btns button:active{transform:scale(.96)}
.mp-btns.cp{gap:6px;flex-wrap:nowrap}
.mp-btns.cp button{flex:1 1 0;min-width:0;padding:0}
.mp-sl{margin-top:16px}
.mp-sl label{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;font-weight:600}
.mp-sl label span{font:600 13px Inter,${CJK};font-variant-numeric:tabular-nums;color:${c.accent}}
.mp-sl input{width:100%;height:36px;margin:2px 0 0;accent-color:${c.accent};touch-action:pan-x}
.mp-about{margin-top:22px;padding-top:16px;border-top:1px solid ${c.line}}
.mp-about p{margin:0 0 10px;font-size:14px;line-height:1.75}
.mp-about dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:12px 0 0;font-size:13px}
.mp-about dt{color:${c.mute}}
.mp-about dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}
.mp-hint{margin:18px 0 0;font-size:12px;line-height:1.6;color:${c.mute};text-align:center}
`;

export function createMobile(o) {
  const {app, canvas, ui, theme} = o;
  const style = document.createElement('style');
  style.textContent = css(theme);
  document.head.appendChild(style);
  document.documentElement.lang = 'zh-CN';
  if (o.pageTitle) document.title = o.pageTitle;

  // ------------------------------------------------------------ over the stage: back, tour
  const over = document.createElement('div');
  over.className = 'mp-over';
  over.innerHTML = `<a class="mp-back" href="${o.back || './'}">‹ 全部机器</a><button class="mp-tour" type="button"><i></i><span></span></button>`;
  document.body.appendChild(over);
  const tourBtn = over.querySelector('.mp-tour');
  over.addEventListener('pointerdown', (e) => e.stopPropagation());
  tourBtn.addEventListener('click', () => o.toggleTour());
  // back to the gallery: the browser's back when we came from it, else the link
  over.querySelector('.mp-back').addEventListener('click', (e) => {
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });

  // ------------------------------------------------------------ the panel
  const panel = document.createElement('div');
  panel.className = 'mp-panel';
  const esc = (s) => String(s);
  panel.innerHTML = `
    <header class="mp-head"><div class="mp-eye">${esc(o.eyebrow)}</div><h1>${esc(o.title)}</h1><p class="mp-sub">${esc(o.sub)}</p></header>
    <section class="mp-read">${o.readouts.map((r) => `<div class="${r.wide ? 'w' : ''} ${r.hot ? 'hot' : ''}"><b data-r="${r.key}">—</b><span>${r.label}</span></div>`).join('')}</section>
    ${(o.sliders || []).map((s) => `<div class="mp-sl"><label>${s.label}<span data-sv="${s.key}"></span></label><input type="range" data-s="${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" aria-label="${s.label}"></div>`).join('')}
    ${o.groups.map((g, gi) => `<section class="mp-g"><h2>${g.title}</h2><div class="mp-btns ${g.toggle ? 'tg' : ''} ${g.compact ? 'cp' : ''}">${g.items.map(([k, l]) => `<button type="button" data-g="${gi}" data-k="${k}">${l}</button>`).join('')}</div></section>`).join('')}
    <section class="mp-about"><h2>它是怎么工作的</h2>${o.about}</section>
    <p class="mp-hint">拖动画面旋转 · 双指缩放 · 横屏查看完整控制台<br>放着不动会自动导览，任意操作即可接管</p>`;
  document.body.appendChild(panel);
  // scrolling the panel is not a takeover; the buttons take over through the console's own handlers
  panel.addEventListener('pointerdown', (e) => e.stopPropagation());
  panel.addEventListener('keydown', (e) => e.stopPropagation());

  const R = Object.fromEntries([...panel.querySelectorAll('[data-r]')].map((n) => [n.dataset.r, n]));
  const B = {};
  for (const n of panel.querySelectorAll('button[data-k]')) {
    const g = o.groups[+n.dataset.g];
    const item = g.items.find(([k]) => k === n.dataset.k);
    B[n.dataset.k] = n;
    n.addEventListener('click', () => {
      if (item[2]) item[2]();
      else ui.btn[item[0]].click();
      last = -1;
    });
  }
  const SV = Object.fromEntries([...panel.querySelectorAll('[data-sv]')].map((n) => [n.dataset.sv, n]));
  const SI = {};
  const held = {};
  for (const s of o.sliders || []) {
    const n = panel.querySelector(`input[data-s="${s.key}"]`);
    SI[s.key] = n;
    n.addEventListener('input', () => {
      held[s.key] = true;
      s.set(Number(n.value));
      last = -1;
    });
    const release = () => (held[s.key] = false);
    n.addEventListener('change', release);
    n.addEventListener('pointerup', release);
    n.addEventListener('touchend', release);
  }

  // ------------------------------------------------------------ pinch to zoom on the stage
  const pts = new Map();
  let pd = 0;
  const spread = () => {
    const [a, b] = [...pts.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size >= 2) {
        pd = spread();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size < 2) return;
      e.stopImmediatePropagation();
      const d = spread();
      if (pd > 0 && d > 0) canvas.dispatchEvent(new WheelEvent('wheel', {deltaY: -Math.log(d / pd) / 0.0012, cancelable: true}));
      pd = d;
    },
    true,
  );
  const lift = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pd = 0;
  };
  canvas.addEventListener('pointerup', lift, true);
  canvas.addEventListener('pointercancel', lift, true);

  // ------------------------------------------------------------ layout and per-frame update
  let on = false;
  let last = -1;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  return {
    get on() {
      return on;
    },
    /** Lays the stage out for a portrait phone and returns its scale, or null when the desktop fit applies. */
    place(W, H) {
      on = isPortraitPhone();
      document.body.classList.toggle('mp', on);
      if (!on) return null;
      const {cx, cy, w} = o.crop;
      const s = innerWidth / w;
      const h = Math.round(Math.min(H * s, innerHeight * 0.58));
      document.documentElement.style.setProperty('--mp-h', `${h}px`);
      const tx = clamp(innerWidth / 2 - cx * s, innerWidth - W * s, 0);
      const ty = clamp(h / 2 - cy * s, h - H * s, 0);
      app.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s})`;
      last = -1;
      return s;
    },
    /** Redraws the panel about 8 times a second from get(), only while the phone layout is showing. */
    tick(T, get) {
      if (!on || (last >= 0 && T - last < 0.12)) return;
      last = T;
      const s = get();
      tourBtn.classList.toggle('on', !!s.tour);
      tourBtn.lastChild.textContent = s.tour ? '自动导览中 · 点按接管' : '▶ 继续自动导览';
      for (const [k, v] of Object.entries(s.readouts || {})) if (R[k] && R[k].textContent !== v) R[k].textContent = v;
      for (const [k, v] of Object.entries(s.active || {})) B[k]?.classList.toggle('on', !!v);
      for (const [k, v] of Object.entries(s.labels || {})) if (B[k] && B[k].textContent !== v) B[k].textContent = v;
      for (const [k, [v, text]] of Object.entries(s.sliders || {})) {
        if (SV[k]) SV[k].textContent = text;
        if (SI[k] && !held[k]) SI[k].value = String(v);
      }
    },
  };
}
