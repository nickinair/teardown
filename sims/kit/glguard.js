// A blank-canvas guard for the live pages. Every stage paints an opaque background and keeps its drawing buffer, so a
// canvas whose sampled pixels are all fully transparent means the frame drew nothing: some GPUs (seen on a Mac in
// Chrome) cannot render the top tier's multisampled half-float targets or its AO pass, and fail silently while the
// HTML console keeps running. The guard reads a 3 x 3 grid of pixels a few frames after start and after every quality
// change; on a blank canvas it asks the page to step down a tier, and when none is left it shows a notice. A lost
// context steps down too once it is restored.
//
//   const guard = createGlGuard({renderer, canvas, step: () => (tier < LAST ? (tier++, applyTier(), true) : false)});
//   frame(): ... st.frame(...); guard.after();

export function createGlGuard({renderer, canvas, step}) {
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  let frames = 0;
  let failed = false;
  const note = document.createElement('div');
  note.setAttribute('role', 'alert');
  Object.assign(note.style, {
    position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 99, maxWidth: 'min(440px, calc(100vw - 32px))',
    padding: '18px 20px', borderRadius: '14px', background: 'rgba(255,255,255,.96)', color: '#16181b', boxShadow: '0 8px 30px rgba(0,0,0,.15)',
    font: '15px/1.7 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif', display: 'none',
  });
  const gpu = () => {
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    } catch {
      return '';
    }
  };
  const show = (msg) => {
    note.innerHTML = `<b style="display:block;font-size:16px;margin-bottom:4px">${msg}</b><span style="color:#5d636b">请换用最新版 Chrome、Edge 或 Safari，或在浏览器设置里打开“使用硬件加速”，然后刷新页面。</span><span style="display:block;margin-top:8px;font-size:12px;color:#8b8f95;overflow-wrap:anywhere"></span>`;
    note.lastChild.textContent = `显卡：${gpu() || '未知'}`;
    note.style.display = 'block';
    if (!note.isConnected) document.body.appendChild(note);
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    console.warn('[teardown] WebGL context lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    frames = 0;
    if (!step()) show('3D 画面无法恢复');
  });
  const blank = () => {
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    renderer.setRenderTarget(null);
    for (const fx of [0.2, 0.5, 0.8])
      for (const fy of [0.2, 0.5, 0.8]) {
        gl.readPixels(Math.floor(w * fx), Math.floor(h * fy), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (px[3] > 0) return false;
      }
    return true;
  };
  return {
    /** Starts the checks again, e.g. after the page changed quality on its own. */
    reset() {
      frames = 0;
    },
    /** Call once per frame, after the stage drew it. */
    after() {
      if (failed || gl.isContextLost()) return;
      frames++;
      if (frames !== 3 && frames !== 24) return;
      if (!blank()) return;
      console.warn(`[teardown] blank canvas on ${gpu()}, stepping quality down`);
      frames = 0;
      if (!step()) {
        failed = true;
        show('这台设备没能画出 3D 画面');
      }
    },
  };
}
