'use strict';
/* the page around Read, Listen and Memorise: the bar and footer stay, the tool works in between */
(() => {
  const f = document.getElementById('tool'), nav = [...document.querySelectorAll('.top [data-tool]')], root = document.documentElement;
  if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) { location.replace(new URL(f.src).pathname + (/go=room/.test(f.src) ? '?go=room' : '')); return; }
  const here = nav.find((a) => a.hasAttribute('aria-current')).dataset.tool, titles = { [here]: document.title };
  const mark = (k) => { nav.forEach((a) => { if (a.dataset.tool === k) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); };
  /* Read and Listen are one app: moving between them keeps the recitation going */
  if (here !== 'hifd') {
    let now = here; const link = (k) => nav.find((a) => a.dataset.tool === k);
    const at = (k, push) => { if (k === now) return; now = k; mark(k); if (push) history.pushState(null, '', link(k).href); document.title = titles[k] || `${link(k).textContent} | ${document.title.split(' | ')[1]}`; };
    nav.forEach((a) => a.addEventListener('click', (e) => { const k = a.dataset.tool, w = f.contentWindow; if (k === 'hifd' || e.ctrlKey || e.metaKey || e.shiftKey || !w.place || !f.contentDocument.body.dataset.ready) return; e.preventDefault(); w.place(k === 'listen' ? 'room' : null); at(k, true); f.focus(); }));
    window.furqanPlace = (k) => at(k === 'room' ? 'listen' : 'read', true);
    addEventListener('popstate', () => { const k = /\/listen\/$/.test(location.pathname) ? 'listen' : 'read'; if (k === now) return; now = k; mark(k); const keep = window.furqanPlace; window.furqanPlace = null; f.contentWindow.place?.(k === 'listen' ? 'room' : null); window.furqanPlace = keep; });
  }
  /* the bar takes the colours of the theme chosen in the tool */
  const VARS = { '--paper': '--bg', '--ink': '--ink', '--mut': '--mut', '--line': '--line', '--ground': '--soft', '--green': '--acc', '--on': '--on' };
  const dress = () => { const r = f.contentDocument.documentElement, plain = !/\b(dark|sepia|eye|pink)\b/.test(r.className), c = f.contentWindow.getComputedStyle(r); for (const k in VARS) if (plain) root.style.removeProperty(k); else root.style.setProperty(k, c.getPropertyValue(VARS[k]).trim()); document.querySelector('meta[name=theme-color]').content = plain ? '#fbfcf9' : c.getPropertyValue('--bg').trim(); };
  const ready = () => { const d = f.contentDocument; if (!d || !d.body || d.URL === 'about:blank') return; dress(); new MutationObserver(dress).observe(d.documentElement, { attributes: true, attributeFilter: ['class'] }); if (document.activeElement === document.body) f.focus(); d.addEventListener('pointerdown', () => { for (const x of document.querySelectorAll('.lang[open]')) x.open = false; }); };
  if (f.contentDocument?.readyState === 'complete' && f.contentDocument.URL !== 'about:blank') ready(); else f.addEventListener('load', ready);
})();
