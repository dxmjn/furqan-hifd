'use strict';
/* On the phone: stands in for the desktop bridge (desk) and answers the Android side. */
const DEFAULTS = {
  lang: /^en/.test(navigator.language) ? 'en' : 'ar', theme: 'light', warmth: 0, dim: 100, view: 'page', spread: 'auto', fit: 'page', zoom: 1, crop: 'full', verseScript: 'mushaf', showEn: /^en/.test(navigator.language), textSize: 100, readSecs: 15, follow: true,
  goalType: 'thumn', goal: 8, order: 'seq', mix: 'one', rest: 1, offDays: [], remOn: false, remTimes: ['20:30'], remDays: [0, 1, 2, 3, 4, 5, 6], remQuiet: false, quietFrom: '22:30', quietTo: '07:00', remSkip: true, remSound: false,
  startAt: 'home', reciter: 16, speed: 1, vol: 100, gap: 1, autoNext: true,
};
const Phone = window.Phone = (() => {
  const on = {}, wait = new Map(); let n = 0, db = { settings: {}, data: {} }, timer = null, have = {}, version = '', first = null, last = '', at = 0, posAt = 0, rem = '';
  const flush = () => { clearTimeout(timer); timer = null; Droid.save(JSON.stringify(db)); }, later = () => { if (!timer) timer = setTimeout(flush, 700); };
  const ask = (f) => new Promise((ok) => { const id = ++n; wait.set(id, ok); f(id); }), json = (t) => { try { return JSON.parse(t); } catch { return null; } };
  const get = async (u) => json(await ask((id) => Droid.get(id, 'https://mp3quran.net/api/v3/' + u)) || 'null');
  const b64 = (buf) => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); }, text64 = (t) => b64(new TextEncoder().encode(t));
  const S_ = () => { const s = { ...DEFAULTS, ...db.settings }; if (!['full', 'frame', 'text'].includes(s.crop)) s.crop = 'full'; return s; };
  async function timings(id, s) { const k = `t-${id}-${s}`, c = json(Droid.cache(k) || 'null'); if (c) return c; const j = await get(`ayat_timing?surah=${s}&read=${id}`); if (!Array.isArray(j)) return null; const l = j.filter((x) => x.ayah > 0 && x.end_time > x.start_time).map((x) => [x.ayah, x.start_time, x.end_time]); if (l.length) Droid.keep(k, JSON.stringify(l)); return l; }
  async function fetchCat() {
    const [a, e] = await Promise.all([get('reciters?language=ar'), get('reciters?language=eng')]), ar = Array.isArray(a) ? a : a?.reciters, en = Array.isArray(e) ? e : e?.reciters; if (!Array.isArray(ar)) return null; const E = new Map((en || []).map((r) => [r.id, r])), list = [];
    for (const r of ar) { const x = E.get(r.id), m = []; for (const y of r.moshaf || []) { let u; try { u = new URL(y.server); } catch { continue; } if (u.protocol !== 'https:' || !u.hostname.endsWith('.mp3quran.net')) continue; const l = [...new Set(String(y.surah_list).split(',').map(Number))].filter((k) => k >= 1 && k <= 114).sort((p, q) => p - q); if (l.length) m.push({ id: +y.id, ar: String(y.name), en: String(x?.moshaf?.find((z) => z.id === y.id)?.name || y.name), url: u.href.endsWith('/') ? u.href : u.href + '/', list: l, warsh: /ورش/.test(y.name) }); } if (m.length) list.push({ id: +r.id, ar: String(r.name).trim(), en: String(x?.name || r.name).trim(), m }); }
    if (list.length < 20) return null; Droid.keep('reciters', JSON.stringify({ at: Date.now(), list })); return list;
  }
  async function catalog(force) { const c = json(Droid.cache('reciters') || 'null'); if (c && !force) { if (Date.now() - c.at > 7 * 864e5) fetchCat(); return c.list; } return (await fetchCat()) || (c ? c.list : null); }
  const cmd = (name, arg) => (on.cmd ? on.cmd({ name, arg }) : (first = name));
  window.desk = {
    boot: async () => { const b = JSON.parse(Droid.boot()); if (b.db && b.db.settings) db = b.db; db.data = db.data || {}; have = b.have || {}; version = b.version; first = b.cmd; return { settings: S_(), defaults: DEFAULTS, data: db.data, cast: null, badKeys: [], version, have, full: false }; },
    set: async (p) => { db.settings = { ...db.settings, ...p }; later(); }, data: async (k, v) => { if (v == null) delete db.data[k]; else db.data[k] = v; later(); }, timings, catalog,
    download: async (id, l) => { Droid.askNotify(); Droid.download(id, JSON.stringify(l)); }, stopDownloads: async () => Droid.stopDownloads(), removeAudio: async (id, s) => Droid.removeAudio(id, s || 0), copyText: async (t) => Droid.copy(t), copyImage: async (b) => Droid.share('furqan.png', b64(b)), saveImage: (name, b) => ask((id) => Droid.saveFile(id, name, 'image/png', b64(b))), link: async (u) => Droid.link(u),
    backup: async () => ((await ask((id) => Droid.saveFile(id, 'Furqan backup.json', 'application/json', text64(JSON.stringify({ app: 'app.ismai.furqan', settings: S_(), data: db.data }, null, 1))))) ? 'saved' : null),
    restore: async () => { const t = await ask((id) => Droid.openFile(id)); if (t == null) return null; const o = json(t); if (!o) return 'unreadable'; if (o.app !== 'app.ismai.furqan' || !o.settings || !o.data) return 'wrong'; const s = {}; for (const k in DEFAULTS) if (k in o.settings && !['spread', 'fit', 'zoom', 'crop', 'dim', 'vol'].includes(k)) s[k] = o.settings[k]; db = { settings: { ...db.settings, ...s }, data: o.data }; flush(); setTimeout(() => location.reload(), 400); return 'restored'; },
    do: async (name, arg) => { if (name === 'bar') Droid.bar(arg.bg, document.documentElement.classList.contains('dark'), full); else if (name === 'full' || name === 'unfull') { const f = name === 'full' && !full; if (f !== full) { on.full?.(f); applyTheme(); } } else if (name === 'testAlert') { Droid.askNotify(); Droid.testReminder(); } },
    cmd: async (name, arg) => cmd(name, arg),
    /* tell the lock screen when something changed, not every second */
    cast: (c) => {
      const p = c.play && c.play.on ? c.play : null, k = p ? [p.s, p.name, p.who, p.playing, Math.round(p.d), S.speed, S.lang].join('|') : ''; const drift = p && p.playing ? Math.abs(p.t - (at + (Date.now() - posAt) / 1000 * S.speed)) > 2 : p && p.t !== at;
      if (k !== last || drift) { if (p && !last) Droid.askNotify(); last = k; at = p ? p.t : 0; posAt = Date.now(); Droid.now(JSON.stringify(p ? { on: true, playing: p.playing, s: p.s, title: S.lang === 'ar' ? 'سورة ' + p.name : p.name, who: p.who, pos: p.t, dur: p.d, speed: S.speed, ar: S.lang === 'ar' } : { on: false })); }
      const r = JSON.stringify({ on: S.remOn, times: S.remTimes, days: S.remDays, quiet: S.remQuiet, from: S.quietFrom, to: S.quietTo, skip: S.remSkip, sound: S.remSound, ar: S.lang === 'ar', today: { date: c.today.date, done: c.today.done, line: c.today.line } }); if (r !== rem) { rem = r; Droid.reminders(r); }
    },
    drag() {}, onSettings() {}, onCast() {}, onBadKeys() {}, onCmd: (f) => { on.cmd = f; }, onFull: (f) => { on.full = f; }, onDl: (f) => { on.dl = f; }, onDlError: (f) => { on.err = f; }, onFlush: (f) => { on.flush = f; },
  };
  return {
    on: true, cmd, answer: (id, v) => { const f = wait.get(id); wait.delete(id); f?.(v); }, dl: (d) => { have = d.have; on.dl?.(d); }, dlError: (d) => on.err?.(d),
    active(v) { this.on = v; if (!v) { on.flush?.(); flush(); } else H.lastMove = Date.now(); }, start: () => { if (first) { const f = first; first = null; cmd(f); } },
    /* the Back button: close what is open first; false lets Android put the app away */
    back: () => { if (!$('modal').hidden) closeModal(); else if (!$('pop').hidden) closePop(); else if (full) desk.do('unfull'); else if (P.open) P.close(); else if (VW === 'room' && RM.open) { RM.open = false; drawRoom(); } else if (VW !== 'home') place('home'); else return false; return true; },
  };
})();
