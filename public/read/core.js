'use strict';
/* Pure logic: dates, plans, streaks, search, playback order. Used by the app and by the tests. */
(function (root) {
  const pad = (n) => String(n).padStart(2, '0');
  const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return day(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };

  /* ---------- plans ----------
     counted in thumns, the eighths of a hizb: 0 to 479 */
  const FIRST = 2, LAST = 639;
  function readingDays(p, from) { let n = 0; const end = add(p.start, p.days - 1); for (let d = from; d <= end; d = add(d, 1)) if (!(p.off || []).includes(parse(d).getDay())) n++; return n; }
  /* what the plan asks for today; base = first unread page when the day began */
  function target(p, today) {
    if (p.done) return { from: p.to, to: p.to, need: 0, left: 0, done: true, rest: false };
    if (today < p.start) return { from: p.at, to: p.at - 1, need: 0, left: p.to - p.at + 1, done: true, rest: true, soon: true };
    const base = p.baseDay === today ? p.base : p.at, left = p.to - base + 1, rest = (p.off || []).includes(parse(today).getDay()), over = add(p.start, p.days - 1) < today;
    if (rest && !over) return { from: base, to: base - 1, need: 0, left, done: true, rest: true };
    const n = Math.max(1, readingDays(p, today)), need = Math.min(left, over ? Math.max(1, Math.ceil((p.to - p.from + 1) / p.days)) : Math.ceil(left / n)), to = base + need - 1;
    return { from: base, to, need, left, done: p.at > to, rest: false, over };
  }
  /* fewest calendar days from `start` that hold `n` thumns at `per` a day, rest days left out; a khatm never takes more than 30 */
  function daysFor(n, per, start, off = [], max = 30) { for (let d = 1; d < max; d++) if (readingDays({ start, days: d, off }, start) * per >= n) return d; return max; }
  /* pages ahead (+) or behind (-) an even pace, judged at the start of today */
  function pace(p, today) { const total = p.to - p.from + 1, all = Math.max(1, readingDays(p, p.start)), left = today > add(p.start, p.days - 1) ? 0 : today <= p.start ? all : readingDays(p, today), at = p.baseDay === today ? p.base : p.at; return at - p.from - Math.round(total * (all - left) / all); }
  /* the portions of the coming days if each one is read */
  function schedule(p, today, n = 7) {
    const out = []; if (p.done) return out; const q = { ...p }; let d = today < p.start ? p.start : today; const t0 = target(q, d);
    for (let i = 0; i < 400 && out.length < n && q.at <= q.to; i++, d = add(d, 1)) { const g = i === 0 ? t0 : target({ ...q, baseDay: null }, d); if (g.rest) { out.push({ d, rest: true }); continue; } out.push({ d, from: g.from, to: g.to, done: i === 0 && g.done }); q.at = Math.max(q.at, g.to + 1); q.baseDay = null; } return out;
  }
  function touchDay(p, today) { if (p.baseDay !== today) { p.baseDay = today; p.base = p.at; } return p; }
  /* pages: Set of pages read today. Returns true when the plan has just been completed */
  function advance(p, pages, today) { if (p.done || today < p.start) return false; touchDay(p, today); while (p.at <= p.to && pages.has(p.at)) p.at++; if (p.at > p.to) { p.done = today; return true; } return false; }

  /* ---------- goal and streak ---------- */
  const goalMet = (L, S) => !!L && (S.goalType === 'min' ? (L.sec || 0) / 60 >= S.goal : (L.t || []).length >= S.goal);
  /* counts days that met the goal, walking back; up to S.rest missed days in any 7 are forgiven, days off never count against you */
  function streak(log, S, today) {
    let n = 0, d = today, miss = [], start = null; if (!goalMet(log[d], S)) d = add(d, -1);
    for (let i = 0; i < 4000; i++, d = add(d, -1)) {
      if (goalMet(log[d], S)) { n++; start = d; continue; }
      if ((S.offDays || []).includes(parse(d).getDay())) { if (!Object.keys(log).some((k) => k < d)) break; continue; }
      miss = miss.filter((m) => diff(d, m) < 7); if (miss.length >= S.rest) break; miss.push(d);
    }
    return { n, start };
  }
  function bestStreak(log, S, today) { let best = 0; for (const d of Object.keys(log)) if (goalMet(log[d], S) && !goalMet(log[add(d, 1)], S)) best = Math.max(best, streak(log, S, d).n); return Math.max(best, streak(log, S, today).n); }
  function week(log, today, firstDay = 1) { const w = parse(today).getDay(), a = add(today, -((w - firstDay + 7) % 7)); return Array.from({ length: 7 }, (_, i) => { const d = add(a, i); return { d, n: (log[d]?.t || []).length, min: Math.round((log[d]?.sec || 0) / 60) }; }); }

  /* ---------- reminders ---------- */
  const inQuiet = (S, m) => { if (!S.remQuiet) return false; const a = toMin(S.quietFrom), b = toMin(S.quietTo); return a === b ? false : a < b ? m >= a && m < b : m >= a || m < b; };
  /* returns a key when a reminder is due now (each time fires once a day, up to 10 minutes late), else null */
  function dueReminder(S, now, last, today) {
    if (!S.remOn || !S.remDays.includes(now.getDay()) || (S.remSkip && today && today.done && today.date === day(now))) return null;
    const m = now.getHours() * 60 + now.getMinutes(); if (inQuiet(S, m)) return null;
    for (const t of S.remTimes) { const k = day(now) + ' ' + t, x = toMin(t); if (m >= x && m < x + 10 && k > last) return k; } return null;
  }

  /* ---------- search ---------- */
  const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u08ca-\u08ff\u200c-\u200f]/g;
  const ar = (t) => t.replace(MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/[ىےی]/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').replace(/ک/g, 'ك').replace(/[^\u0621-\u064a0-9]+/g, ' ').trim();
  const en = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[‘’ʿʾ'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const digits = (t) => t.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660);
  const isAr = (t) => /[\u0600-\u06ff]/.test(t);
  /* 0 = no match, 3 = whole-word phrase, 2 = phrase, 1 = every word somewhere */
  function score(hay, q, words) { if (hay.includes(q)) return (' ' + hay + ' ').includes(' ' + q + ' ') ? 3 : 2; return words.length > 1 && words.every((w) => (' ' + hay).includes(' ' + w)) ? 1 : 0; }
  function find(index, query, norm, max = 300) {
    const q = norm(query); if (q.length < 2) return { total: 0, hits: [] }; const words = q.split(' '), out = [];
    for (let i = 0; i < index.length; i++) { let b = 0; for (const h of index[i]) b = Math.max(b, score(h, q, words)); if (b) out.push([b, i]); }
    out.sort((a, b) => b[0] - a[0] || a[1] - b[1]); return { total: out.length, hits: out.slice(0, max).map((x) => x[1]) };
  }

  /* ---------- playback order ----------
     item: { s, from, to, each, times }  each = plays per verse, times = plays of the whole range (0 = without end) */
  const begin = (it) => ({ v: it.from, rep: 1, loop: 1 });
  function next(it, c) {
    if (c.rep < (it.each || 1)) return { ...c, rep: c.rep + 1, jump: true };
    if (c.v < it.to) return { v: c.v + 1, rep: 1, loop: c.loop, jump: false };
    if (!it.times || c.loop < it.times) return { v: it.from, rep: 1, loop: c.loop + 1, jump: true };
    return null;
  }

  const api = { pad, day, parse, add, diff, toMin, FIRST, LAST, readingDays, target, daysFor, pace, schedule, touchDay, advance, goalMet, streak, bestStreak, week, inQuiet, dueReminder, ar, en, digits, isAr, score, find, begin, next };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.C = api;
})(typeof window !== 'undefined' ? window : globalThis);
