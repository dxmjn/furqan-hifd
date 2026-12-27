'use strict';
/* Recitation: queue, repeats, listen and repeat, sleep timer, verse by verse highlighting. */
const AU = { el: new Audio(), item: null, cur: null, v: null, queue: [], tim: null, src: '', wait: null, sleep: null, have: {}, jobs: [], busy: 0, done: new Set() };
/* a recording: the timed Warsh ones, then the full mp3quran list, then what a listening khatm remembers */
const rec = (id = S.reciter) => RECITERS.find((r) => r.id === id) || CAT.by.get(id) || (D.last?.info?.id === id ? D.last.info : null) || RECITERS[0], now = () => rec(AU.item?.r ?? S.reciter), rname = (r) => L(r.en, r.ar);
const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + C.pad(m) : m) + ':' + C.pad(s % 60); };
AU.playing = () => !AU.el.paused || !!AU.wait;
const at = (a) => (AU.tim ? AU.tim[a - 1] : null);
const isFrom1 = (it, c) => c.v === 1 && c.loop === 1 && c.rep === 1 && it.from === 1 && it.to > 1;
const startOf = (it, c) => (!AU.tim || isFrom1(it, c) ? 0 : Math.max(0, at(c.v)[0] - 60) / 1000);
/* where this verse's turn finishes: straight into the next one when the recitation simply goes on */
function endOf(it, c) { if (!AU.tim) return Infinity; const n = C.next(it, c); if (n && !n.jump && !it.echo) return at(n.v)[0] / 1000 - 0.02; if (!n && it.to === AU.tim.length) return Infinity; const e = at(c.v)[1], nx = at(c.v + 1); return Math.min(e + 120, nx ? Math.max(e, nx[0] - 30) : Infinity) / 1000; }
async function getTim(r, s) { if (!r.t) return null; const l = await desk.timings(r.id, s), n = SU(s).count; if (!l) return null; const o = Array(n).fill(null); for (const [a, b, e] of l) if (a >= 1 && a <= n) o[a - 1] = [b, e]; return l.length === n && o.every(Boolean) && o.every((x, i) => !i || x[0] >= o[i - 1][0]) ? o : null; }
AU.play = async (item, resume = null) => {
  const r = rec(item.r ?? S.reciter), id = ++AU.busy; stopWait(); if (!r.list.includes(item.s)) { note(L(`${r.en} has no recording of ${SU(item.s).tr}. Choose another reciter.`, `لا يوجد تسجيل لسورة ${SU(item.s).ar} بصوت ${r.ar}. اختر قارئا آخر.`)); AU.stop(); if (!item.r) P.show('listen'); return; }
  const off = (AU.have[r.id]?.list || []).includes(item.s), n = String(item.s).padStart(3, '0'), src = off ? `../audio/${r.id}/${n}.mp3` : `${r.url}${n}.mp3`; AU.el.pause();
  if (AU.src !== src || !AU.tim) { AU.tim = null; const t = await getTim(r, item.s); if (id !== AU.busy) return; AU.tim = t; }
  if (!AU.tim && !(item.from === 1 && item.to === SU(item.s).count && (item.each || 1) === 1 && !item.echo)) { note(r.t ? L('Verse timings could not be loaded, so the whole surah will play. Check your connection.', 'تعذر تحميل مواقيت الآيات، ستُتلى السورة كاملة. تحقق من الاتصال.') : L('This recording has no verse timings, so it plays the whole surah.', 'لا توجد مواقيت آيات لهذا التسجيل، ستُتلى السورة كاملة.')); item = { ...(item.r ? { r: item.r } : {}), s: item.s, from: 1, to: SU(item.s).count, each: 1, times: item.times === 0 ? 0 : 1, whole: true }; resume = null; }
  AU.item = item; AU.cur = C.begin(item); const e = AU.el; if (AU.src !== src) { AU.src = src; e.src = src; } e.playbackRate = S.speed; e.volume = S.vol / 100; const t = resume ?? startOf(item, AU.cur); if (resume != null && AU.tim) AU.cur.v = verseAt(t);
  try { e.currentTime = t; await e.play(); if (t > 1 && id === AU.busy && Math.abs(e.currentTime - t) > 1.5) e.currentTime = t; } catch (x) { if (id === AU.busy && x.name !== 'AbortError') fail(); } if (id === AU.busy) { saveLast(); if (item.r) trail(item); changed(); }
};
const fail = () => { note(L('The recitation could not be played. Check your connection.', 'تعذر تشغيل التلاوة. تحقق من الاتصال.')); AU.src = ''; };
const verseAt = (t) => { const { from, to } = AU.item, ms = t * 1000 + 80; let v = from; for (let a = from; a <= to; a++) if (at(a)[0] <= ms) v = a; return v; };
function changed() {
  AU.v = AU.item && AU.tim ? gid(AU.item.s, AU.cur.v) : null; marks(); player(); cast(); if (AU.item && AU.tim && S.follow && !VW) follow(true);
  if (AU.item && 'mediaSession' in navigator) { const s = SU(AU.item.s); navigator.mediaSession.metadata = new MediaMetadata({ title: S.lang === 'ar' ? `سورة ${s.ar}${AU.tim ? ' - الآية ' + AU.cur.v : ''}` : `${s.tr}${AU.tim ? ', verse ' + AU.cur.v : ''}`, artist: rname(now()), album: L('Furqan, riwayat Warsh', 'الفرقان، رواية ورش'), artwork: [{ src: new URL('icon.png', location).href, sizes: '256x256', type: 'image/png' }] }); navigator.mediaSession.playbackState = AU.playing() ? 'playing' : 'paused'; }
  P.touch('listen'); P.touch('today');
}
/* turn the page with the reciter, also in the middle of a verse that runs onto the next page */
let lastFollow = ''; function follow(force) { const v = AU.v; if (v == null || R.view === 'x') return; const ps = pagesOfVerse(v); let p = ps[0][0]; if (ps.length > 1) { const w = ps.map(([, g]) => g.reduce((a, x) => a + x[4] - x[3], 0)), tot = w.reduce((a, b) => a + b, 0), [a, b] = at(AU.cur.v), f = (AU.el.currentTime * 1000 - a) / (b - a); let acc = 0; for (let i = 0; i < ps.length; i++) { acc += w[i] / tot; p = ps[i][0]; if (f < acc) break; } if (S.view !== 'page') p = ps[0][0]; } const k = v + ':' + p; if (k === lastFollow) return; lastFollow = k; if (!visible().includes(p)) go(p, { v, jump: false, quiet: true }); else if (force || ps.length > 1) reveal(v); }
function stopWait() { if (AU.wait) { clearTimeout(AU.wait.t); AU.wait = null; } }
AU.stop = () => { AU.busy++; stopWait(); AU.el.pause(); AU.item = null; AU.cur = null; AU.v = null; marks(); player(); cast(); };
AU.toggle = () => { if (AU.wait) { stopWait(); step(true); return; } if (!AU.item) return resumeLast(); if (AU.el.paused) { if (!AU.src) return AU.play(AU.item); AU.el.play().catch(fail); } else AU.el.pause(); };
const resumeLast = () => { const l = D.last; if (l && l.item && rec(l.r).id === l.r) { if (!l.item.r && l.r !== S.reciter) set({ reciter: l.r }); AU.play(l.item, l.t || 0); } else { const v = R.sel ?? firstOn(R.p); act('here', v); } };
function jumpTo(a) { const it = AU.item; if (!it || !AU.tim) return; a = Math.min(SU(it.s).count, Math.max(1, a)); stopWait(); if (a < it.from || a > it.to) AU.item = { ...it, s: it.s, from: a, to: SU(it.s).count, each: 1, times: 1, whole: true }; AU.cur = { v: a, rep: 1, loop: AU.cur.loop }; AU.el.currentTime = Math.max(0, at(a)[0] - 60) / 1000; if (AU.el.paused) AU.el.play().catch(fail); changed(); }
const saveLast = () => { const r = now(); D.last = { item: AU.item, t: AU.el.currentTime, r: r.id, info: { id: r.id, rid: r.rid, en: r.en, ar: r.ar, url: r.url, list: r.list, t: r.t, ren: r.ren, rar: r.rar } }; save('last'); };
AU.next = () => AU.item?.r ? skip(1) : AU.cur && jumpTo(AU.cur.v + 1); AU.prev = () => AU.item?.r ? skip(-1) : AU.cur && jumpTo(AU.el.currentTime * 1000 - (at(AU.cur.v)?.[0] || 0) > 2500 ? AU.cur.v : AU.cur.v - 1);
function step(afterWait) {
  const it = AU.item; if (!it) return;
  if (it.echo && !afterWait && AU.tim) { const [a, b] = at(AU.cur.v), ms = Math.max(1500, (b - a) / S.speed * S.gap); AU.el.pause(); AU.wait = { until: Date.now() + ms, t: setTimeout(() => { AU.wait = null; step(true); }, ms) }; player(); return; }
  if (AU.sleep?.at === 'verse') return slept(); const n = C.next(it, AU.cur); if (!n) return done(); AU.cur = n; if (n.jump || afterWait) { AU.el.currentTime = startOf(it, n); } if (AU.el.paused) AU.el.play().catch(fail); changed();
}
function done() {
  if (AU.sleep?.at === 'surah') return slept(); const q = AU.queue.shift(); if (q) { D.queue = AU.queue; save('queue'); return AU.play(q); }
  if (AU.item.r) { if (S.autoNext) return skip(1); AU.el.pause(); AU.el.currentTime = 0; changed(); return; }
  if (AU.item.whole && S.autoNext) { let s = AU.item.s + 1; while (s <= 114 && !rec().list.includes(s)) s++; if (s <= 114) return AU.play({ s, from: 1, to: SU(s).count, each: 1, times: 1, whole: true }); } AU.el.pause(); if (AU.item && AU.tim) AU.el.currentTime = startOf(AU.item, C.begin(AU.item)); AU.cur = C.begin(AU.item); changed();
}
function slept() { AU.sleep = null; AU.el.pause(); AU.el.volume = S.vol / 100; note(L('Sleep timer: recitation paused', 'مؤقت النوم: توقفت التلاوة')); player(); cast(); }
AU.setSleep = (x) => { AU.sleep = !x ? null : /^\d+$/.test(x) ? { at: Date.now() + x * 60000 } : { at: x }; AU.el.volume = S.vol / 100; player(); };
let savedAt = 0;
function tick() {
  const e = AU.el, it = AU.item; if (typeof AU.sleep?.at === 'number') { const left = AU.sleep.at - Date.now(); if (left <= 0) slept(); else if (left < 8000) e.volume = S.vol / 100 * left / 8000; }
  if (!it || e.paused || e.seeking) return; if (AU.tim && e.currentTime >= endOf(it, AU.cur)) step(); if (S.follow && AU.tim && !VW) follow(); if (Date.now() - savedAt > 4000) { savedAt = Date.now(); saveLast(); }
}
function audioInit() {
  const e = AU.el; e.preload = 'auto'; e.preservesPitch = true; setInterval(tick, 25); setInterval(() => { if (AU.item) prog(); }, 250); setInterval(() => { if (AU.item && !AU.el.paused) cast(); }, 1000);
  e.addEventListener('ended', () => { if (AU.item) { if (AU.tim) { if (C.next(AU.item, AU.cur) && AU.cur.v < AU.item.to && !AU.item.echo && AU.item.each === 1) AU.cur = { ...AU.cur, v: AU.item.to }; step(); } else if (AU.item.times === 0) { e.currentTime = 0; e.play(); } else done(); } });
  e.addEventListener('error', () => { if (AU.item && e.getAttribute('src')) fail(); player(); }); for (const x of ['play', 'pause']) e.addEventListener(x, () => { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = AU.playing() ? 'playing' : 'paused'; player(); cast(); if (VW) { P.touch('listen'); P.touch('today'); } });
  if ('mediaSession' in navigator) for (const [k, f] of Object.entries({ play: AU.toggle, pause: AU.toggle, nexttrack: AU.next, previoustrack: AU.prev, stop: AU.stop, seekto: (d) => seek(d.seekTime) })) try { navigator.mediaSession.setActionHandler(k, f); } catch { /* not offered here */ }
  AU.queue = D.queue || [];
}
function seek(t) { if (!AU.item) return; stopWait(); AU.el.currentTime = t; if (AU.tim) { const ms = t * 1000; let a = 1; AU.tim.forEach((x, i) => { if (x[0] <= ms) a = i + 1; }); if (a < AU.item.from || a > AU.item.to) AU.item = { ...AU.item, from: 1, to: AU.tim.length, each: 1, times: 1, whole: true }; AU.cur = { v: a, rep: 1, loop: 1 }; } changed(); }
/* ---------- the bar at the bottom ---------- */
let pk = '';
function player() {
  const n = $('player'), it = AU.item; n.hidden = !it; const was = document.body.classList.contains('play'); document.body.classList.toggle('play', !!it); if (was !== !!it) draw(); if (!it) { pk = ''; return; }
  const k = [it.s, S.lang, now().id, S.speed, AU.sleep?.at].join(); if (k !== pk) {
    pk = k; n.innerHTML = `<button class="now" title="${L('Go to the verse', 'الذهاب إلى الآية')}">${cal(it.s)}<span><b></b><small></small></span></button><div class="mid"><div><button class="ic" data-a="prev" aria-label="${L('Previous', 'السابق')}">${IC.prevv}</button><button class="ic big" data-a="toggle"></button><button class="ic" data-a="next" aria-label="${L('Next', 'التالي')}">${IC.nextv}</button></div><div class="tl"><span class="a"></span><input type="range" min="0" step="0.1" aria-label="${L('Position in the surah', 'الموضع في السورة')}"><span class="z"></span></div></div><div class="r"><select class="opt" data-s="speed" aria-label="${L('Speed', 'السرعة')}">${[0.5, 0.75, 0.85, 1, 1.15, 1.25, 1.5, 1.75, 2].map((x) => `<option ${x === S.speed ? 'selected' : ''} value="${x}">${x}x</option>`).join('')}</select><button class="ic" data-a="panel" aria-label="${L('Listening options', 'خيارات الاستماع')}" title="${L('Listening options', 'خيارات الاستماع')}">${IC.listen}</button><button class="ic" data-a="stop" aria-label="${L('Close player', 'إغلاق المشغل')}">${IC.x}</button></div>`;
    tap(n, '[data-a]', (b) => { const a = b.dataset.a; if (a === 'panel') AU.item.r ? openReciter(AU.item.r) : P.show('listen'); else AU[a](); }); n.querySelector('.now').onclick = () => it.r && !AU.tim ? openReciter(it.r) : goV(AU.v ?? gid(AU.item.s, 1), false); n.querySelector('select').onchange = (e) => set({ speed: +e.target.value }); n.querySelector('input').oninput = (e) => seek(+e.target.value);
  }
  n.querySelector('.now b').textContent = AU.wait ? L('Your turn', 'دورك') : `${sname(it.s)} ${AU.tim ? AU.cur.v : ''}`; n.querySelector('.now b').className = AU.wait ? 'turnyou' : ''; const bits = [rname(now()) + (it.r && !now().t ? ' · ' + L(now().ren || '', now().rar || '') : '')]; if ((it.each || 1) > 1) bits.push(`${AU.cur.rep}/${it.each}`); if (it.times !== 1) bits.push(L('round ', 'الدور ') + AU.cur.loop + (it.times ? '/' + it.times : '')); n.querySelector('.now small').textContent = bits.join(' · ');
  const g = n.querySelector('.big'); g.innerHTML = AU.playing() ? IC.pause : IC.play; g.setAttribute('aria-label', AU.playing() ? L('Pause', 'إيقاف') : L('Play', 'تشغيل')); prog();
}
function prog() { const n = $('player'), i = n.querySelector('input'); if (!i) return; const d = AU.el.duration || 0; i.max = d || 1; if (document.activeElement !== i || !i.matches(':active')) i.value = AU.el.currentTime; n.querySelector('.a').textContent = clock(AU.el.currentTime); n.querySelector('.z').textContent = typeof AU.sleep?.at === 'number' ? L('sleep ', 'نوم ') + clock((AU.sleep.at - Date.now()) / 1000) : clock(d); }
