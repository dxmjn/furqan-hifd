'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('click', (e) => { for (const d of $$('.lang[open]')) if (!d.contains(e.target)) d.open = false; });
  $$('.lang a').forEach((a) => a.addEventListener('click', () => { try { localStorage.setItem('site-lang', a.hreflang); } catch { /* fine */ } }));

  /* the hero page: read it, follow it, or say it from memory */
  const show = $('.show'); if (show) demo(show).catch(() => {});
  async function demo(box) {
    const caps = JSON.parse(box.dataset.caps), cap = $('.cap', box), tabs = $$('[role=tab]', box), W = 1290, H = 1740; let run = 0;
    const label = (m) => { tabs.forEach((t) => { t.setAttribute('aria-selected', t.dataset.m === m); t.tabIndex = t.dataset.m === m ? 0 : -1; }); cap.textContent = caps[m]; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let kit = null;
    const load = async () => {
      if (kit) return kit; const [d, r] = await Promise.all([fetch('/assets/demo.json').then((x) => x.json()), fetch('/pages/368.m')]), lab = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); for (let k = W; k < lab.length; k++) lab[k] ^= lab[k - W];
      const im = $('img', box); await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); const full = g.getImageData(0, 0, W, H), bare = new ImageData(new Uint8ClampedArray(full.data), W, H), B = [];
      for (let k = 0; k < lab.length; k++) { const w = lab[k]; if (!w) continue; const j = k * 4; bare.data[j] = bare.data[j + 1] = bare.data[j + 2] = 255; const x = k % W, y = (k / W) | 0, b = B[w] || (B[w] = [x, y, x, y]); if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
      const word = (w, red) => { const b = B[w]; if (!b) return; const ww = b[2] - b[0] + 1, hh = b[3] - b[1] + 1, o = g.getImageData(b[0], b[1], ww, hh); for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) { const k = (y + b[1]) * W + x + b[0]; if (lab[k] !== w) continue; const j = (y * ww + x) * 4; for (let q = 0; q < 3; q++) o.data[j + q] = red ? 255 - (255 - full.data[k * 4 + q]) * [0.35, 1.1, 1.15][q] : full.data[k * 4 + q]; } g.putImageData(o, b[0], b[1]); };
      c.setAttribute('aria-hidden', 'true'); $('.sheet', box).insertBefore(c, cap); return (kit = { g, full, bare, word, d, B });
    };
    async function play(m) {
      const id = ++run; label(m); const k = await load(); if (id !== run) return;
      if (m === 'read' || calm) { k.g.putImageData(k.full, 0, 0); return; }
      if (m === 'listen') { for (let v = 0; v < 5 && id === run; v++) { k.g.putImageData(k.full, 0, 0); k.g.fillStyle = 'rgba(19,74,51,.2)'; k.g.globalCompositeOperation = 'multiply'; for (const [n, c, h, a, b] of k.d.v) if (n === v) k.g.fillRect(a - 6, c - h, b - a + 12, 2 * h); k.g.globalCompositeOperation = 'source-over'; await wait(2300); } if (id === run) k.g.putImageData(k.full, 0, 0); return; }
      k.g.putImageData(k.bare, 0, 0); await wait(600); const last = Math.min(k.d.n, 52); for (let w = 1; w <= last && id === run; w++) { if (w === 9) { k.word(w, true); cap.textContent = caps.wrong; await wait(1900); if (id !== run) return; cap.textContent = caps.hifd; } k.word(w); await wait(330); }
    }
    tabs.forEach((t, i) => { t.onclick = () => play(t.dataset.m); t.onkeydown = (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; const n = tabs[(i + (document.dir === 'rtl' ? d : -d) + tabs.length) % tabs.length]; n.focus(); n.click(); }; });
    if (!calm) { const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); setTimeout(() => { if (!run) play('hifd'); }, 900); } }, { threshold: 0.35 }); io.observe(box); }
  }

  /* download page: the app and the device decide what is shown */
  const pick = $('.pick:not(.guide)'); if (pick) {
    const ua = navigator.userAgent, q = new URLSearchParams(location.search), h = location.hash.slice(1).split('-'), dev = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc';
    const set = (n, v) => { const i = $(`input[name=${n}][value=${v}]`, pick); if (i) i.checked = true; }; set('app', q.get('app') || h[0] || 'furqan'); set('os', q.get('os') || h[1] || dev);
    const draw = (e) => { const a = $('input[name=app]:checked', pick).value, o = $('input[name=os]:checked', pick).value; $$('.res', pick).forEach((r) => { r.hidden = r.dataset.k !== `${a}-${o}`; }); if (e) history.replaceState(null, '', `#${a}-${o}`); }; pick.addEventListener('change', draw); draw();
  }
  /* the guide: what to do and on which device */
  const guide = $('.guide'); if (guide) {
    const ua = navigator.userAgent, q = new URLSearchParams(location.search), h = location.hash.slice(1).split('-'), dev = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc';
    const set = (n, v) => { const i = $(`input[name=${n}][value=${/^[a-z]+$/.test(v) ? v : 'x'}]`, guide); if (i) i.checked = true; }; set('app', h[0] || q.get('app') || 'read'); set('os', h[1] || q.get('os') || dev);
    const draw = (e) => { const a = $('input[name=app]:checked', guide).value, o = $('input[name=os]:checked', guide).value; $$('.how', guide).forEach((r) => { r.hidden = r.dataset.k !== a; }); $$('[data-on]', guide).forEach((r) => { r.hidden = !r.dataset.on.split(' ').includes(o); }); if (e) history.replaceState(null, '', `#${a}-${o}`); }; guide.addEventListener('change', draw); draw();
  }
})();
