'use strict';
/* Page mode, verse mode, navigation, the verse menu. */
const R = { p: 2, sel: null, hist: [], fwd: [], pages: [], drawn: '' };
const isTwo = () => { if (S.view !== 'page' || PHONE) return false; if (S.spread === '2') return true; if (S.spread === '1') return false; const r = $('stage').getBoundingClientRect(); return S.fit === 'page' && r.width / r.height > 1.32; };
const pair = (p) => (p % 2 ? [p - 1, p] : [p, Math.min(C.LAST, p + 1)]);
const visible = () => (S.view === 'page' && isTwo() ? pair(R.p) : [R.p]);

function go(p, { v = null, jump = true, sel = false, quiet = false, stay = false } = {}) {
  if (!quiet && VW) place(null); if (PHONE && P.open && !stay && !quiet) P.close();
  p = clampP(p); if (jump && p !== R.p) { R.hist.push(R.p); if (R.hist.length > 60) R.hist.shift(); R.fwd = []; } const moved = p !== R.p; R.p = p; if (sel && v != null) R.sel = v;
  D.pos = { p, v: v ?? firstOn(p), t: Date.now() }; save('pos'); closePop(); draw(); if (moved && S.fit === 'page') $('scroll').scrollTop = 0; if (moved) $('scroll').scrollTop = 0; if (v != null) requestAnimationFrame(() => reveal(v));
}
const goV = (v, sel = true) => go(pageOf(v), { v, sel });
const turn = (d) => { if (PHONE) { const b = $('book'); setTimeout(() => { b.classList.remove('goL', 'goR'); void b.offsetWidth; b.classList.add(d > 0 ? 'goL' : 'goR'); }); } const n = isTwo() ? 2 : 1, a = visible(); const p = d > 0 ? a[a.length - 1] + 1 : a[0] - n; if (p > C.LAST || a[0] + d < C.FIRST) return; go(Math.max(C.FIRST, p), { jump: false }); };
const back = () => { const p = R.hist.pop(); if (p) { R.fwd.push(R.p); go(p, { jump: false }); } };
function reveal(v) { const n = S.view === 'page' ? document.querySelector(`#book [data-v="${v}"]`) : document.querySelector(`.vc[data-v="${v}"]`); if (!n) return; const a = n.getBoundingClientRect(), b = $('scroll').getBoundingClientRect(); if (a.top < b.top + 10 || a.bottom > b.bottom - 10) n.scrollIntoView({ block: S.view === 'page' ? 'center' : 'start', behavior: 'smooth' }); }

/* what part of the page picture is shown: on a phone the margins, or the frame too, can be left out */
const cropOf = (p) => (!PHONE || S.crop === 'full' || p < 4 ? [0, 0, 1290, 1740] : S.crop === 'frame' ? [92, 100, 1106, 1560] : [200, 198, 890, 1380]);
function sizeBook() {
  const r = $('scroll').getBoundingClientRect(), two = isTwo(), n = two ? 2 : 1; if (PHONE) { const c = cropOf(R.p), land = r.width > r.height, w = (land ? Math.min(r.width, 760) : Math.min(r.width, r.height * c[2] / c[3])) * S.zoom; $('book').style.setProperty('--pw', Math.floor(w) + 'px'); return; }
  let w = S.fit === 'width' ? Math.min(1250, (r.width - 40) / n) : Math.min((r.height - 18) * 1290 / 1740, (r.width - (r.width > 760 ? 104 : 16)) / n); w *= S.zoom; $('book').style.setProperty('--pw', Math.floor(w) + 'px');
}
function draw() {
  if (VW) { where(); return; }
  const pageMode = S.view === 'page'; $('book').hidden = !pageMode; $('verses').hidden = pageMode; const a = visible(), k = S.view + a.join() + (S.crop || '') + (pageMode ? '' : S.verseScript + S.showEn + S.lang);
  if (pageMode) {
    sizeBook(); if (k !== R.drawn) { const b = $('book'); b.className = a.length > 1 ? 'two' : 'one'; b.replaceChildren(...a.map(pageEl)); } [a[a.length - 1] + 1, a[a.length - 1] + 2, a[0] - 1].forEach((p) => p >= C.FIRST && p <= C.LAST && setTimeout(() => pageImg(p).catch(() => {}), 60));
  } else if (k !== R.drawn) drawVerses();
  R.drawn = k; marks(); where();
}
const redraw = () => { R.drawn = ''; draw(); };
function pageEl(p) {
  const n = el('div', p % 2 ? 'pg odd' : 'pg'); n.dataset.p = p; const o = el('div'); for (const [v, c, h, x0, x1] of segsOf(p)) { const s = el('div', 'sg'); s.dataset.v = v; s.style.cssText = `left:${x0 / 12.9}%;top:${(c - h) / 17.4}%;width:${(x1 - x0) / 12.9}%;height:${2 * h / 17.4}%`; o.append(s); }
  const i = el('img'); i.alt = L('Mushaf page ', 'صفحة المصحف ') + p; i.src = `/pages/${p}.webp`; i.onerror = () => note(L('This page could not be loaded. Check your connection.', 'تعذر تحميل هذه الصفحة. تحقق من الاتصال.')); if (PHONE) { const [x, y, w, h] = cropOf(p), q = el('div', 'in'); n.style.height = `calc(var(--pw) * ${h / w})`; q.style.cssText = `left:${-x / w * 100}%;top:${-y / h * 100}%;width:${1290 / w * 100}%;height:${1740 / h * 100}%`; q.append(o, i); n.append(q); } else n.append(o, i); return n;
}
const segAt = (n, e) => { const r = (n.querySelector('.in') || n).getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1290, y = (e.clientY - r.top) / r.height * 1740; let best = null; for (const g of segsOf(+n.dataset.p)) if (x >= g[3] - 4 && x <= g[4] + 4 && Math.abs(y - g[1]) <= g[2] + 2) { if (best == null || Math.abs(y - g[1]) < best[1]) best = [g[0], Math.abs(y - g[1])]; } return best && best[0]; };
async function drawVerses() {
  const p = R.p, box = $('verses'); await (S.showEn ? need.en() : 0); if (R.p !== p) return; const list = [...new Set(segsOf(p).map((g) => g[0]))].filter((v) => pageOf(v) === p); box.replaceChildren();
  for (const v of list) {
    const [s, a, t] = V[v]; if (a === 1) box.append(el('div', 'vh', cal(s) + `<small>${esc(S.lang === 'ar' ? SU(s).count + ' آية' : SU(s).en + ', ' + SU(s).count + ' verses')}</small>`));
    const c = el('article', 'vc'); c.dataset.v = v; c.tabIndex = 0; c.innerHTML = `<div class="top"></div>` + (S.verseScript === 'mushaf' ? '<div class="st"></div>' : `<div class="wt">${esc(t)}</div>`) + (S.showEn ? `<div class="tr">${esc(enOf(v))}</div>` : '') + '<div class="nt" hidden></div>'; box.append(c);
  }
  if (!list.length) box.append(el('p', '', L('One long verse fills this page. It is shown with the previous page.', 'هذه الصفحة تتمة آية بدأت في الصفحة السابقة.')));
  const f = el('div', 'more', `<button class="bt" data-d="1">${L('Next page', 'الصفحة التالية')}</button><button class="bt" data-d="-1">${L('Previous page', 'الصفحة السابقة')}</button>`); tap(f, 'button', (n) => turn(+n.dataset.d)); box.append(f); marks();
  if (S.verseScript === 'mushaf') for (const v of list) { const ps = await versePieces(v).catch(() => []), st = box.querySelector(`.vc[data-v="${v}"] .st`); if (!st || R.p !== p) return; st.replaceChildren(...ps.map((c, i) => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); n.style.width = c.width / 9.62 + '%'; if (i) n.style.marginTop = '-5.4%'; n.setAttribute('role', 'img'); n.setAttribute('aria-label', V[v][2]); return n; })); }
}
/* colours, bookmarks, notes, selection and the verse being recited */
function marks() {
  const on = AU.v, bm = new Set(D.bm.map((b) => b.k));
  if (S.view === 'page') {
    document.querySelectorAll('#book .mk').forEach((n) => n.remove());
    document.querySelectorAll('#book .sg').forEach((n) => { const v = +n.dataset.v, k = key(v), c = D.hl[k]; n.className = 'sg' + (c ? ' c' + c.c : '') + (v === on ? ' on' : '') + (v === R.sel ? ' sel' : '') + (R.part && v >= R.part[0] && v <= R.part[1] && v !== R.sel ? ' pt' : '') + (v === R.hov ? ' h' : ''); });
    for (const pg of document.querySelectorAll('#book .pg')) { const g = segsOf(+pg.dataset.p); for (let i = 0; i < g.length; i++) { const v = g[i][0]; if (g[i + 1] && g[i + 1][0] === v) continue; if (!g[i + 1] && segsOf(+pg.dataset.p + 1)[0]?.[0] === v) continue; const k = key(v), put = (cls, ic, dx) => { const m = el('i', 'mk ' + cls, ic); m.style.left = (g[i][3] + dx) / 12.9 + '%'; m.style.top = (g[i][1] - g[i][2] - 5) / 17.4 + '%'; (pg.querySelector('.in') || pg).append(m); }; if (bm.has(k)) put('', IC.flag, 34); if (D.notes[k]) put('n', IC.pen, 2); } }
  } else document.querySelectorAll('.vc').forEach((n) => { const v = +n.dataset.v, k = key(v), c = D.hl[k], x = D.notes[k]; n.className = 'vc' + (v === on ? ' on' : '') + (v === R.sel ? ' sel' : ''); n.querySelector('.top').innerHTML = `<b>${esc(ref(v))}</b>${bm.has(k) ? IC.flag : ''}${c ? `<i class="dot c${c.c}"></i>` : ''}`; const s = n.querySelector('.nt'); s.hidden = !x; s.textContent = x ? x.x : ''; });
}
function where() {
  Droid.keepOn(!VW);
  const a = visible(), v = firstOn(a[0]), s = V[v][0], t = partOf(v); $('where').innerHTML = cal(s) + `<span>${L('Page', 'صفحة')} ${a.join('-')}</span><span>${L('Juz', 'الجزء')} ${t.juz}</span>`; $('where').title = L('Surahs, juz, hizb and pages', 'السور والأجزاء والأحزاب والصفحات');
  const m = $('tmark'); m.hidden = !!VW; if (!VW) { const k = curThumn(), rd = (D.log[today()]?.t || []).includes(k); m.innerHTML = IC.check + `<span>${PHONE && innerWidth < 480 ? L(`H ${hz(k)}, T ${th(k)}`, `ح ${hz(k)}، ث ${th(k)}`) : L(`Hizb ${hz(k)}, thumn ${th(k)}`, `الحزب ${hz(k)}، الثمن ${th(k)}`)}</span>`; m.setAttribute('aria-pressed', rd); m.title = rd ? L('Read today', 'قُرئ اليوم') : L('Mark this thumn as read', 'علّم هذا الثمن كمقروء'); m.onclick = markCur; }
  const n = isTwo() ? 2 : 1; $('nx').disabled = a[a.length - 1] >= C.LAST; $('pv').disabled = a[0] <= C.FIRST; if (window.panelPage) panelPage();
}
/* ---------- verse menu ---------- */
function select(v, e) { R.sel = v; D.pos.v = v; marks(); where(); if (P.open === 'tafsir') P.draw(); if (e) openPop(v, e.clientX, e.clientY); }
function closePop() { $('pop').hidden = true; }
function openPop(v, x, y) {
  const k = key(v), n = $('pop'), bm = D.bm.some((b) => b.k === k), h = D.hl[k]?.c; const B = (id, ic, t, on) => `<button data-a="${id}" ${on != null ? `aria-pressed="${on}"` : ''}>${ic}${t}</button>`;
  n.innerHTML = `<div class="t"><b>${esc(ref(v))}</b><span>${L('Page', 'صفحة')} ${pageOf(v)}</span></div><div class="g">${B('play', IC.play, L('Listen', 'استماع'))}${B('tafsir', IC.tafsir, L('Tafsir', 'تفسير'))}${B('bm', bm ? IC.flag : IC.saved, L('Bookmark', 'علامة'), bm)}${B('note', IC.note, L('Note', 'ملاحظة'), !!D.notes[k])}${B('rep', IC.repeat, L('Repeat', 'تكرار'))}${B('here', IC.listen, L('From here', 'من هنا'))}${B('img', IC.image, L('Image', 'صورة'))}${B('copy', IC.copy, L('Copy', 'نسخ'))}</div><div class="cols">${[1, 2, 3, 4, 5].map((c) => `<button class="c${c}" data-c="${c}" aria-pressed="${h === c}" aria-label="${L('Highlight colour', 'لون التظليل')} ${c}"></button>`).join('')}<button class="off" data-c="0" aria-label="${L('Remove highlight', 'إزالة التظليل')}">${IC.x}</button></div>`;
  n.hidden = false; const r = n.getBoundingClientRect(); n.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; n.style.top = (y + 18 + r.height > innerHeight - 8 ? Math.max(8, y - r.height - 18) : y + 18) + 'px';
  tap(n, '[data-c]', (b) => { setHl(v, +b.dataset.c); closePop(); }); tap(n, '[data-a]', (b) => { closePop(); act(b.dataset.a, v); });
}
function setHl(v, c) { const k = key(v); if (c) D.hl[k] = { c, t: Date.now() }; else delete D.hl[k]; save('hl'); marks(); P.touch('saved'); }
function toggleBm(v) { const k = key(v), i = D.bm.findIndex((b) => b.k === k); if (i >= 0) { D.bm.splice(i, 1); note(L('Bookmark removed', 'أزيلت العلامة')); } else { D.bm.unshift({ k, t: Date.now() }); note(L('Bookmarked ', 'أضيفت علامة: ') + ref(v)); } save('bm'); marks(); P.touch('saved'); }
function editNote(v) {
  const k = key(v), m = modal(`<h2>${L('Note on', 'ملاحظة على')} ${esc(ref(v))}</h2><textarea id="nx1" autofocus placeholder="${L('Only you can see this. It stays on this device.', 'لا يراها غيرك، وتبقى في هذا الجهاز.')}">${esc(D.notes[k]?.x || '')}</textarea><div class="btns"><button class="bt" data-x="0">${L('Cancel', 'إلغاء')}</button><button class="go" data-x="1">${L('Save note', 'حفظ الملاحظة')}</button></div>`);
  tap(m, '[data-x]', (b) => { if (+b.dataset.x) { const x = m.querySelector('textarea').value.trim(); if (x) D.notes[k] = { x, t: Date.now() }; else delete D.notes[k]; save('notes'); marks(); P.touch('saved'); } closeModal(); });
}
async function act(a, v) {
  const [s, n] = V[v];
  if (a === 'play') AU.play({ s, from: n, to: n, each: 1, times: 1 }); else if (a === 'here') AU.play({ s, from: n, to: SU(s).count, each: 1, times: 1, whole: true }); else if (a === 'rep') AU.play({ s, from: n, to: n, each: 1, times: 0 });
  else if (a === 'tafsir') { R.sel = v; marks(); P.show('tafsir'); } else if (a === 'bm') toggleBm(v); else if (a === 'note') editNote(v); else if (a === 'img') shotDialog(v);
  else if (a === 'copy') { await need.en(); desk.copyText(`﴿${V[v][2]}﴾ [${SU(s).ar}: ${n}]` + (S.showEn ? `\n${enOf(v)} (${SU(s).tr} ${n})` : '')); note(L('Verse copied', 'نُسخت الآية')); }
}
function shotDialog(v) {
  const s = V[v][0], o = { from: v, to: v, look: 'paper', ratio: 'auto', script: 'mushaf', tr: false }, last = SU(s).start + SU(s).count - 1, max = Math.min(last, v + 9); let cv = null, run = 0;
  const m = modal(`<div class="pv"></div><div><h2>${L('Verse as an image', 'الآية كصورة')}</h2><div class="row"><span>${L('Verses', 'الآيات')}</span><span>${V[v][1]} ${L('to', 'إلى')}</span><select data-k="to" style="width:78px">${Array.from({ length: max - v + 1 }, (_, i) => `<option value="${v + i}">${V[v + i][1]}</option>`).join('')}</select></div><div class="seg" data-k="script"><button data-v="mushaf">${L('Mushaf script', 'خط المصحف')}</button><button data-v="text">${L('Printed text', 'نص مطبوع')}</button></div><div class="seg" data-k="look">${Object.entries(LOOKS).map(([k, x]) => `<button data-v="${k}">${L(x[3], x[4])}</button>`).join('')}</div><div class="seg" data-k="ratio">${[['auto', 'Fit', 'ملائم'], ['square', 'Square', 'مربع'], ['tall', '4:5', '4:5'], ['story', 'Story', 'قصة']].map(([k, a, b]) => `<button data-v="${k}">${L(a, b)}</button>`).join('')}</div><label class="row"><span>${L('Add the English meaning', 'إضافة المعنى بالإنجليزية')}</span><input type="checkbox" class="sw" data-k="tr"></label><div class="btns"><button class="go" data-x="save">${L('Save image', 'حفظ الصورة')}</button><button class="bt" data-x="copy">${PHONE ? L('Share', 'مشاركة') : L('Copy', 'نسخ')}</button></div><button class="bt wide" data-x="close">${L('Close', 'إغلاق')}</button></div>`, 'shot');
  const paint = async () => { const id = ++run; m.querySelectorAll('.seg').forEach((g) => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', o[g.dataset.k] === b.dataset.v))); const c = await verseCard(o); if (id === run) { cv = c; m.querySelector('.pv').replaceChildren(c); } };
  tap(m, '.seg button', (b) => { o[b.parentNode.dataset.k] = b.dataset.v; paint(); }); m.querySelector('select').onchange = (e) => { o.to = +e.target.value; paint(); }; m.querySelector('.sw').onchange = (e) => { o.tr = e.target.checked; paint(); };
  tap(m, '[data-x]', async (b) => { if (b.dataset.x === 'close') return closeModal(); if (!cv) return; const buf = await (await new Promise((r) => cv.toBlob(r, 'image/png'))).arrayBuffer(); if (b.dataset.x === 'copy') { await desk.copyImage(buf); if (!PHONE) note(L('Image copied', 'نُسخت الصورة')); } else if (await desk.saveImage(`${SU(s).tr.replace(/[^A-Za-z]+/g, '-')}-${V[o.from][1]}${o.to > o.from ? '-' + V[o.to][1] : ''}.png`, buf)) note(L('Image saved', 'حُفظت الصورة')); }); paint();
}
