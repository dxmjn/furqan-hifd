'use strict';
/* In a browser (iPhone, iPad) this stands in for the desktop bridge. Everything is kept on the device. */
(() => {
  const KEY = 'furqan-hifd', BIG = 'mushaf-1', LAST = 639, V = document.currentScript.dataset.v; let all = {}, T = null; for (const k of [KEY, KEY + '.bak']) try { const x = JSON.parse(localStorage.getItem(k)); if (x) { all = x; break; } } catch { /* next */ }
  const flush = () => { clearTimeout(T); T = null; try { const t = JSON.stringify(all), old = localStorage.getItem(KEY); localStorage.setItem(KEY, t); if (old && Date.now() - (flush.at || 0) > 60000) { flush.at = Date.now(); localStorage.setItem(KEY + '.bak', old); } } catch (e) { console.error(e); } };
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const SILENT = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  let lock = null, want = false; const wake = async () => { try { if (want && !lock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; if (!want) { lock.release(); } } } catch { /* the screen may turn off */ } };
  /* the whole mushaf kept on the device */
  const files = () => { const l = []; for (let p = 2; p <= LAST; p++) l.push(`/pages/${p}.webp`, `/pages/${p}.m`); return l; }, D = { n: 0, on: false, err: false }; let box = null, L0 = null;
  const count = async () => { const c = await caches.open(BIG), have = new Set((await c.keys()).map((r) => r.url)); return files().filter((f) => !have.has(new URL(f, location.href).href)); };
  const draw = () => { if (!box || !box.isConnected) return; const L = L0, all = files().length, pc = Math.floor(D.n / all * 100); box.innerHTML = D.n >= all ? `<p>${L('The whole mushaf is on this device. Only listening to a verse needs internet.', 'المصحف كامل محفوظ على هذا الجهاز. الاستماع إلى الآيات فقط يحتاج الإنترنت.')}</p>` : `<button class="bt wide" ${D.on ? 'disabled' : ''}>${D.on ? L(`Saving… ${pc}%`, `جارٍ الحفظ… ${pc}%`) : L('Save the whole mushaf (210 MB)', 'احفظ المصحف كاملًا (210 م.ب)')}</button><p>${D.err ? L('The connection stopped. Press again to continue.', 'انقطع الاتصال. اضغط مرة أخرى للمتابعة.') : L('Pages you have opened are already kept.', 'الصفحات التي فتحتها محفوظة.')}</p>`; const b = box.querySelector('button'); if (b) b.onclick = save; };
  async function save() { if (D.on) return; D.on = true; D.err = false; draw(); try { const l = await count(), c = await caches.open(BIG), tot = files().length; D.n = tot - l.length; const one = async () => { while (l.length) { const f = l.shift(), r = await fetch(f, { cache: 'no-store' }); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(f, r); D.n++; draw(); } }; await Promise.all([one(), one(), one(), one()]); } catch (e) { console.error(e); D.err = true; } D.on = false; draw(); }

  const framed = window.top !== window; if (framed) document.body.dataset.framed = 1; else if (!standalone) location.replace('./');
  const chosen = localStorage.getItem('lang-chosen'), ui = new URLSearchParams(location.search).get('ui'); if (!chosen) all.lang = ui === 'en' ? 'en' : 'ar';
  window.desk = {
    chose: () => { try { localStorage.setItem('lang-chosen', '1'); } catch { /* fine */ } },
    phone: true, web: true, version: V, get: async () => all, set: async (p) => { all = { ...all, ...p }; if (!T) T = setTimeout(flush, 400); },
    bar: (_ink, bg) => { let m = document.querySelector('meta[name=theme-color]'); if (m) m.content = bg; }, awake: (on) => { want = !!on; if (on) wake(); else if (lock) lock.release(); },
    /* which word every point of the page belongs to: rows are packed as the difference from the row above */
    mask: async (p, w, h) => { const r = await fetch(`/pages/${p}.m`); if (!r.ok) throw new Error('page ' + p); const l = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); if (l.length !== w * h) throw new Error('page ' + p); for (let k = w; k < l.length; k++) l[k] ^= l[k - w]; return l; },
    timings: async (r, s) => { const u = `https://www.mp3quran.net/api/v3/ayat_timing?surah=${s}&read=${r}`, c = await caches.open(BIG); let x = await c.match(u); if (!x) { x = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!x.ok) return null; const l = await x.clone().json(); if (Array.isArray(l) && l.length > 1) await c.put(u, x.clone()); } const b = await x.json(); return (Array.isArray(b) ? b : []).filter((v) => v.ayah > 0 && v.end_time > v.start_time).map((v) => [v.ayah, v.start_time, v.end_time]); },
    tapped: (A) => { if (A.first) return; A.first = true; A.el.src = SILENT; A.el.play().catch(() => {}); },
    offline: async (el, L) => { box = el; L0 = L; draw(); if (!D.on) { D.n = files().length - (await count()).length; draw(); } },
    ready: async (L) => {
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e)); navigator.storage?.persist?.().catch(() => {});
      if (ios && !standalone) { const n = document.createElement('div'); n.id = 'add'; n.innerHTML = `<span><b>${L('Put it on your Home Screen first', 'ابدأ بإضافته إلى الشاشة الرئيسية')}</b><small>${L('Press Share, then "Add to Home Screen", and open it from there. Your sessions are kept in that copy.', 'اضغط زر المشاركة ثم "إضافة إلى الشاشة الرئيسية"، وافتحه من هناك. جلساتك تُحفظ في تلك النسخة.')}</small></span><button aria-label="${L('Close', 'إغلاق')}">✕</button>`; n.querySelector('button').onclick = () => n.remove(); document.body.append(n); }
    },
  };
  if (document.documentElement.requestFullscreen && !ios) { window.desk.full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()); window.desk.onFull = (f) => document.addEventListener('fullscreenchange', () => f(!!document.fullscreenElement)); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { window.__pause?.(); if (T) flush(); } else wake(); }); addEventListener('pagehide', () => { if (T) flush(); }); document.documentElement.classList.add('phone');
})();
