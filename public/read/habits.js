'use strict';
/* Reading time, page log, goal, plans, khatms, and what the widget and reminders are told. */
const H = { acc: {}, lastMove: Date.now() };
const dayLog = (d = today()) => { const l = (D.log[d] = D.log[d] || { p: [], sec: 0 }); l.t = l.t || []; return l; };
const WD = () => (S.lang === 'ar' ? ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
/* thumns: 0 to 479, eight to a hizb */
const NT = 480, tV = (t) => Q.thumn[t], tEnd = (t) => (t + 1 < NT ? Q.thumn[t + 1] : V.length) - 1, tP0 = (t) => pageOf(tV(t)), tP1 = (t) => { const x = pagesOfVerse(tEnd(t)); return x[x.length - 1][0]; };
const hz = (t) => (t >> 3) + 1, th = (t) => (t & 7) + 1, whole8 = (a, b) => a % 8 === 0 && b % 8 === 7;
const tName = (t) => L(`Hizb ${hz(t)}` + (th(t) > 1 ? `, thumn ${th(t)}` : ''), `الحزب ${hz(t)}` + (th(t) > 1 ? `، الثمن ${th(t)}` : ''));
const tSpan = (a, b) => (whole8(a, b) ? (hz(a) === hz(b) ? L(`hizb ${hz(a)}`, `الحزب ${hz(a)}`) : L(`hizb ${hz(a)} to ${hz(b)}`, `من الحزب ${hz(a)} إلى ${hz(b)}`)) : a === b ? L(`hizb ${hz(a)}, thumn ${th(a)}`, `الحزب ${hz(a)}، الثمن ${th(a)}`) : L(`hizb ${hz(a)}, thumn ${th(a)} to hizb ${hz(b)}, thumn ${th(b)}`, `من الحزب ${hz(a)} الثمن ${th(a)} إلى الحزب ${hz(b)} الثمن ${th(b)}`));
const tShort = (a, b) => (whole8(a, b) ? (hz(a) === hz(b) ? `${hz(a)}` : `${hz(a)}-${hz(b)}`) : `${hz(a)}/${th(a)} - ${hz(b)}/${th(b)}`);
const thTxt = (n) => (S.lang === 'ar' ? (n === 1 ? 'ثمن واحد' : n === 2 ? 'ثمنان' : n < 11 && n > 0 ? n + ' أثمان' : n + ' ثمنا') : n + ' thumn'), hzTxt = (n) => (S.lang === 'ar' ? (n === 1 ? 'حزب واحد' : n === 2 ? 'حزبان' : n < 11 ? n + ' أحزاب' : n + ' حزبا') : n + ' hizb');
const amount = (n) => (n < 8 ? thTxt(n) : hzTxt(n >> 3) + (n & 7 ? L(' ', ' و') + thTxt(n & 7) : ''));
const daysTxt = (n) => (S.lang === 'ar' ? (n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n < 11 ? n + ' أيام' : n + ' يوما') : n + (n === 1 ? ' day' : ' days'));
/* a page that has been read counts towards every thumn it completes */
function markPages(list) {
  const l = dayLog(), nw = list.filter((p) => !l.p.includes(p)); if (!nw.length) return; l.p.push(...nw); save('log'); const t = today(), y = [1, 2].map((n) => D.log[C.add(t, -n)]).filter(Boolean), now_ = new Set(l.p), near = new Set([...l.p, ...y.flatMap((x) => x.p || [])]), old = new Set(y.flatMap((x) => x.t || [])), out = [];
  for (let k = 0; k < NT; k++) { const a = tP0(k), z = tP1(k); if (l.t.includes(k) || !nw.some((p) => p >= a && p <= z)) continue; let all = true, fresh = true; for (let p = a; p <= z; p++) { if (!near.has(p)) all = false; if (!now_.has(p)) fresh = false; } if (all && (fresh || !old.has(k))) out.push(k); } if (out.length) markThumns(out);
}
function markThumns(list) {
  const l = dayLog(), nw = list.filter((k) => !l.t.includes(k)); if (!nw.length) return; l.t.push(...nw); save('log'); const t = today();
  for (const p of D.plans) { const s = new Set(); for (const d in D.log) if (d >= p.start) for (const k of D.log[d].t || []) s.add(k); if (C.advance(p, s, t)) finished(p); } save('plans'); P.touch('today'); where(); cast();
}
/* the thumn the "read" button is about: the verse you chose, else your plan's place, else the first unread one in view */
function curThumn() { const vis = visible(), on = (k) => vis.some((p) => p >= tP0(k) && p <= tP1(k)), l = D.log[today()]?.t || [], pl = mainPlan(); if (R.sel != null && vis.includes(pageOf(R.sel))) return thumnOf(R.sel); if (pl && on(pl.at)) return pl.at; const a = thumnOf(firstOn(vis[0])); let z = a; for (let k = Math.max(0, a - 1); k < Math.min(NT, a + 6); k++) if (on(k)) { if (!l.includes(k)) return k; z = k; } return z; }
function markCur() { const k = curThumn(); markThumns([k]); const s = todayState(); note(`${tName(k)}${th(k) === 1 ? L(', thumn 1', '، الثمن 1') : ''}: ${L('read', 'مقروء')}. ${L(`Today ${s.have} of ${s.need}`, `اليوم ${s.have} من ${s.need}`)}`); if (R.sel != null) { R.sel = null; marks(); where(); } }
function finished(p) { if (p.from === 0 && p.to === NT - 1) { D.khatms.unshift({ d: today(), from: p.start, name: p.name }); save('khatms'); note(L('You have completed the Quran. May Allah accept it from you.', 'ختمت القرآن الكريم. تقبل الله منك.')); } else note(L('Plan completed: ', 'اكتملت الخطة: ') + p.name); }
function readingTick() {
  if (VW || (PHONE ? !Phone.on || !!P.open : document.hidden || !document.hasFocus()) || Date.now() - H.lastMove > 240000 || !$('modal').hidden) return; const l = dayLog(); l.sec++; const a = visible(); const done = [];
  for (const p of a) { H.acc[p] = (H.acc[p] || 0) + 1; if (H.acc[p] >= S.readSecs * a.length) done.push(p); } if (done.length) markPages(done); if (l.sec % 15 === 0) { save('log'); if (l.sec % 60 === 0) { P.touch('today'); cast(); } }
}
const mainPlan = () => { const t = today(), l = D.plans.filter((p) => !p.done && p.start <= t); return l.find((p) => !C.target(p, t).done) || l[0] || null; };
function todayState() {
  const t = today(), l = D.log[t] || { p: [], sec: 0 }, pl = mainPlan(); let need, have, title, line;
  if (pl) { const g = C.target(pl, t); if (g.rest) { need = 1; have = 1; title = pl.name; line = L('Rest day', 'يوم راحة'); } else { need = g.need; have = Math.min(need, pl.at - g.from); title = pl.name; line = g.done ? L("Today's reading is done", 'أتممت ورد اليوم') : L(tSpan(pl.at, g.to).replace(/^h/, 'H'), tSpan(pl.at, g.to)); } }
  else { const min = S.goalType === 'min'; need = S.goal; have = min ? Math.floor(l.sec / 60) : (l.t || []).length; title = L('Daily goal', 'الهدف اليومي'); line = min ? L(`${have} of ${need} minutes`, `${have} من ${need} دقيقة`) : L(`${have} of ${need} thumn`, `${have} من ${need} أثمان`); }
  return { date: t, need, have, title, line, done: have >= need, streak: C.streak(D.log, S, t).n, goalMet: C.goalMet(l, S) };
}
function cast() {
  if (!Q) return; const it = AU.item, lt = !it && D.last?.item ? D.last : null, x = it || lt?.item, r = it ? now() : lt && rec(lt.r);
  desk.cast({ today: todayState(), audio: it ? { playing: AU.playing(), line: `${sname(it.s)}${AU.tim ? ' ' + AU.cur.v : ''}, ${rname(r)}` } : null, play: x ? { s: x.s, name: sname(x.s) + (it && AU.tim && !it.r ? ' ' + AU.cur.v : ''), who: rname(r), t: it ? AU.el.currentTime : lt.t || 0, d: it ? AU.el.duration || 0 : 0, on: !!it, playing: !!it && AU.playing(), room: !!x.r } : null, order: S.order, mix: S.mix });
}
const continueReading = () => { const p = mainPlan(), t = p && C.target(p, today()); P.close(); if (p && t && !t.done) goV(tV(p.at), false); else if (D.pos) go(D.pos.p, { v: D.pos.v }); if (VW) place(null); };
function finishToday(p) { const t = today(), g = C.target(C.touchDay(p, t), t), l = []; for (let x = p.at; x <= g.to; x++) l.push(x); markThumns(l.filter((k) => !dayLog().t.includes(k))); if (!p.done && p.at <= g.to) { p.at = g.to + 1; if (p.at > p.to) { p.done = t; finished(p); } save('plans'); P.touch('today'); cast(); } }
/* 1.0 and 1.1 counted pages; turn what was saved into thumns */
function toThumns() {
  if (D.v === 2) return; for (const d in D.log) { const l = D.log[d], h = new Set(l.p || []); l.t = l.t || []; if (h.size) for (let k = 0; k < NT; k++) { let all = true; for (let p = tP0(k); p <= tP1(k) && all; p++) all = h.has(p); if (all && !l.t.includes(k)) l.t.push(k); } }
  for (const p of D.plans) { const at = p.at; let a = 0, z = NT - 1, k = 0; while (a < NT - 1 && tP0(a) < p.from) a++; while (z > a && tP1(z) > p.to) z--; while (k < NT && tP1(k) < at) k++; if (p.from <= C.FIRST) a = 0; if (p.to >= C.LAST) z = NT - 1; Object.assign(p, { from: a, to: z, at: p.done ? z + 1 : Math.min(z, Math.max(a, k)), days: Math.min(30, p.days), baseDay: null }); }
  if (S.goalType === 'pages') set({ goalType: 'thumn', goal: Math.max(1, Math.round(S.goal * NT / 638)) }); delete D.lk; D.khatms = D.khatms.filter((k) => k.kind !== 'listen'); D.v = 2; for (const k of ['log', 'plans', 'khatms', 'v']) save(k); desk.data('lk', null);
}
