'use strict';
/* In a browser this stands in for the Android side that phone.js talks to. Everything is kept on the device. */
const Droid = (() => {
  const KEY = 'furqan', BIG = 'mushaf-1', V = document.currentScript.dataset.v, LAST = 639, SILENT = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  const get_ = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { console.error(e); return false; } }, answer = (id, v) => Phone.answer(id, v);
  const go = new URLSearchParams(location.search).get('go'), standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const framed = window.top !== window; if (framed) document.body.dataset.framed = 1; else if (!standalone) location.replace('./' + (go ? '?go=' + go : ''));
  /* Arabic, or the language of the site page around it, until someone picks one in the settings */
  const ui = get_('lang-chosen') ? '' : new URLSearchParams(location.search).get('ui') === 'en' ? 'en' : 'ar';
  let lock = null, want = false; const wake = async () => { try { if (want && !lock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; if (!want) lock.release(); } } catch { /* the screen may turn off */ } };
  const blob = (type, b64) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type }); };
  const saveAs = (name, b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  const files = () => Array.from({ length: LAST - 1 }, (_, i) => `/pages/${i + 2}.webp`), D = { n: 0, on: false, err: false }; let box = null;
  const missing = async () => { const c = await caches.open(BIG), have = new Set((await c.keys()).map((r) => new URL(r.url).pathname)); return files().filter((f) => !have.has(f)); };
  const draw = () => { if (!box?.isConnected) return; const all = files().length; box.innerHTML = D.n >= all ? `<p>${L('The whole mushaf is on this device. Only the recitations need internet.', 'المصحف كامل محفوظ على هذا الجهاز. التلاوات فقط تحتاج إلى الإنترنت.')}</p>` : `<button class="bt wide" ${D.on ? 'disabled' : ''}>${D.on ? L('Saving… ', 'جار الحفظ… ') + Math.floor(D.n / all * 100) + '%' : L('Save the whole mushaf (170 MB)', 'احفظ المصحف كاملا (170 م.ب)')}</button><p>${D.err ? L('The connection stopped. Press again to continue.', 'انقطع الاتصال. اضغط مرة أخرى للمتابعة.') : L('Pages you have opened are already kept.', 'الصفحات التي فتحتها محفوظة.')}</p>`; const b = box.querySelector('button'); if (b) b.onclick = save; };
  async function save() { if (D.on) return; D.on = true; D.err = false; draw(); try { const l = await missing(), c = await caches.open(BIG); D.n = files().length - l.length; const one = async () => { while (l.length) { const f = l.shift(), r = await fetch(f, { cache: 'no-store' }); if (!r.ok) throw new Error(f); await c.put(f, r); D.n++; draw(); } }; await Promise.all([one(), one(), one(), one()]); } catch (e) { console.error(e); D.err = true; } D.on = false; draw(); }
  document.addEventListener('visibilitychange', () => { Phone.active(!document.hidden); if (!document.hidden) wake(); }); addEventListener('pagehide', () => Phone.active(false));
  /* iPhone lets sound start only from a tap, so the player is woken by the first one */
  document.addEventListener('click', () => { if (AU.src || AU.item) return; AU.el.src = SILENT; AU.el.play().then(() => { if (!AU.src) AU.el.pause(); }).catch(() => {}); }, { once: true, capture: true });
  return {
    web: true, wide: innerWidth >= 760 && innerHeight >= 400, go, ui, chose: () => { put('lang-chosen', '1'); Droid.ui = ''; },
    boot: () => JSON.stringify({ db: JSON.parse(get_(KEY) || get_(KEY + '.bak') || 'null'), have: {}, version: V, cmd: null }),
    save: (t) => { const old = get_(KEY); if (put(KEY, t) && old && Date.now() - (Droid.at || 0) > 60000) { Droid.at = Date.now(); put(KEY + '.bak', old); } },
    get: async (id, u) => { try { const r = await fetch(u.replace('https://mp3quran.net/', 'https://www.mp3quran.net/'), { signal: AbortSignal.timeout(30000) }); answer(id, r.ok ? await r.text() : null); } catch { answer(id, null); } },
    cache: (k) => get_(KEY + ':' + k), keep: (k, v) => put(KEY + ':' + k, v), askNotify() {}, download() {}, stopDownloads() {}, removeAudio() {}, reminders() {}, testReminder() {}, now() {},
    copy: (t) => navigator.clipboard.writeText(t).catch(() => {}),
    share: async (name, b64) => { const f = new File([blob('image/png', b64)], name, { type: 'image/png' }); try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else if (navigator.clipboard && window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'image/png': f })]); else saveAs(name, f); } catch (e) { if (e.name !== 'AbortError') saveAs(name, f); } },
    saveFile: (id, name, type, b64) => { saveAs(name, blob(type, b64)); answer(id, true); },
    openFile: (id) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => answer(id, i.files[0] ? await i.files[0].text() : null); i.oncancel = () => answer(id, null); i.click(); },
    link: (u) => window.open(u, '_blank', 'noopener'), bar: (bg) => { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = bg; }, keepOn: (on) => { want = !!on; if (on) wake(); else lock?.release(); },
    offline: async (el) => { box = el; draw(); if (!D.on && 'caches' in window) { D.n = files().length - (await missing()).length; draw(); } },
    ready: () => {
      if (framed) { const p0 = place; place = (k) => { p0(k); window.parent.furqanPlace?.(k); }; }
      if (go) { place(go === 'room' ? 'room' : null); history.replaceState(null, '', location.pathname); }
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e)); navigator.storage?.persist?.().catch(() => {});
      if (!PHONE) { const d0 = desk.do; desk.do = async (n, a) => { if (n === 'full' || n === 'unfull') { if (document.fullscreenElement) document.exitFullscreen(); else if (n === 'full') document.documentElement.requestFullscreen?.().catch(() => {}); } else return d0(n, a); }; document.addEventListener('fullscreenchange', () => { full = !!document.fullscreenElement; document.body.classList.toggle('full', full); setTimeout(redraw, 50); }); }
      if (ios && !standalone && !get_(KEY + ':tip')) { const n = document.createElement('div'); n.id = 'add'; n.innerHTML = `<span><b>${L('Put it on your Home Screen first', 'ابدأ بإضافته إلى الشاشة الرئيسية')}</b><small>${L('Press Share, then "Add to Home Screen", and open it from there. Your bookmarks and khatms are kept in that copy.', 'اضغط زر المشاركة ثم "إضافة إلى الشاشة الرئيسية"، وافتحه من هناك. علاماتك وختماتك تُحفظ في تلك النسخة.')}</small></span><button aria-label="${L('Close', 'إغلاق')}">✕</button>`; n.querySelector('button').onclick = () => { put(KEY + ':tip', 1); n.remove(); }; document.body.append(n); }
    },
  };
})();
