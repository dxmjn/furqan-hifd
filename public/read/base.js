'use strict';
/* Shared state, data access and small helpers. */
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = (p, f) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${f ? 'currentColor' : 'none'}" ${f ? '' : 'stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"'}>${p}</svg>`;
const IC = {
  index: I('<path d="M4 6h10M4 12h16M4 18h13"/>'), search: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'), today: I('<circle cx="12" cy="12" r="8.5"/><path d="M8 12.3l2.8 2.7L16 9.5"/>'), saved: I('<path d="M7 4h10v16l-5-4-5 4z"/>'), tafsir: I('<path d="M5 5h14v11H11l-4 3.500V16H5zM8.500 9h7M8.500 12h5"/>'),
  listen: I('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.500" height="6" rx="1.500"/><rect x="16.500" y="14" width="4.500" height="6" rx="1.500"/>'), set: I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  home: I('<rect x="4" y="4" width="7" height="9" rx="1.500"/><rect x="13" y="4" width="7" height="5" rx="1.500"/><rect x="4" y="15" width="7" height="5" rx="1.500"/><rect x="13" y="11" width="7" height="9" rx="1.500"/>'), read: I('<path d="M12 6.500C10 5 7 4.600 4 5v13c3-.4 6 0 8 1.500 2-1.500 5-1.900 8-1.500V5c-3-.4-6 0-8 1.500zM12 6.500v13"/>'), room: I('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.500" height="6" rx="1.500"/><rect x="16.500" y="14" width="4.500" height="6" rx="1.500"/>'), heart: I('<path d="M12 19.500S4 14.800 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300c0 5.500-8 10.200-8 10.200z"/>'), hearted: I('<path d="M12 19.500S4 14.800 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300c0 5.500-8 10.200-8 10.200z"/>', 1), check: I('<path d="M5 12.500l4.500 4.500L19 7"/>'),
  more: I('<circle cx="5" cy="12" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="19" cy="12" r="1.800"/>', 1), share: I('<circle cx="6" cy="12" r="2.500"/><circle cx="17" cy="6" r="2.500"/><circle cx="17" cy="18" r="2.500"/><path d="M8.200 10.800l6.600-3.600M8.200 13.200l6.600 3.600"/>'),
  play: I('<path d="M8 5l11 7-11 7z"/>', 1), pause: I('<rect x="6.500" y="5" width="4" height="14" rx="1"/><rect x="13.500" y="5" width="4" height="14" rx="1"/>', 1), nextv: I('<path d="M6 6l8 6-8 6z"/><rect x="15.500" y="6" width="2.600" height="12" rx="1"/>', 1), prevv: I('<path d="M18 6l-8 6 8 6z"/><rect x="5.900" y="6" width="2.600" height="12" rx="1"/>', 1),
  left: I('<path d="M14.500 5l-7 7 7 7"/>'), right: I('<path d="M9.500 5l7 7-7 7"/>'), x: I('<path d="M6 6l12 12M18 6L6 18"/>'), full: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), mini: I('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M13 12h5v4h-5z" fill="currentColor"/>'),
  page: I('<rect x="6" y="4" width="12" height="16" rx="1.500"/>'), two: I('<path d="M12 5v14M4 5h16v14H4z"/>'), verse: I('<rect x="4" y="5" width="16" height="5.500" rx="1.500"/><rect x="4" y="13.500" width="16" height="5.500" rx="1.500"/>'), theme: I('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'),
  note: I('<path d="M5 5h14v9l-5 5H5zM19 14h-5v5"/>'), image: I('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M5 17l5-5 3.500 3.500L16 13l4 4"/><circle cx="15" cy="9" r="1"/>'), copy: I('<rect x="8" y="8" width="11" height="12" rx="1.500"/><path d="M5 16V5.500A1.500 1.500 0 0 1 6.500 4H15"/>'), repeat: I('<path d="M5 11V9.500A2.500 2.500 0 0 1 7.500 7H19M16 4l3 3-3 3M19 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5M8 20l-3-3 3-3"/>'),
  trash: I('<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'), down: I('<path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14"/>'), plus: I('<path d="M12 5v14M5 12h14"/>'), moon: I('<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>'), flag: I('<path d="M7 3h10v18l-5-4-5 4z"/>', 1), pen: I('<circle cx="12" cy="12" r="8"/>', 1),
};
const WEB = typeof Droid !== 'undefined' && !!Droid.web, PHONE = typeof Droid !== 'undefined' && !Droid.wide; let VW = null; const CAT = { list: null, by: new Map() };
let S = {}, DEF = {}, D = {}, Q = null, V = [], PG = [], EN = null, IM = null, TF = null, full = false, VER = '';
const L = (en, ar) => (S.lang === 'ar' ? ar : en);
const save = (k) => desk.data(k, D[k]);
const today = () => C.day(new Date());
let noteT; const note = (t) => { const n = $('note'); n.textContent = t; n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), 2800); };

/* verses are numbered 0..6213 in the order of this mushaf; keys kept on disk are "surah:verse" */
const SU = (s) => { const [ar, tr, en, rev, start, count, page] = Q.surahs[s - 1]; return { s, ar, tr, en, rev, start, count, page }; };
const gid = (s, a) => Q.surahs[s - 1][4] + a - 1, key = (v) => V[v][0] + ':' + V[v][1], unkey = (k) => { const [s, a] = k.split(':').map(Number); return gid(s, a); };
const sname = (s) => (S.lang === 'ar' ? SU(s).ar : SU(s).tr);
const ref = (v) => `${sname(V[v][0])} ${V[v][1]}`;
const cal = (s) => `<i class="cal" role="img" aria-label="${esc(SU(s).ar)}" style="--u:url(titles/${s}.png)"></i>`;
const thumnOf = (v) => { let a = 0, b = Q.thumn.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (Q.thumn[m] <= v) a = m; else b = m - 1; } return a; };
const partOf = (v) => { const t = thumnOf(v); return { juz: (t >> 4) + 1, hizb: (t >> 3) + 1, thumn: (t & 7) + 1 }; };
const pageOf = (v) => V[v][5], segsOf = (p) => PG[p - C.FIRST] || [];
const clampP = (p) => Math.min(C.LAST, Math.max(C.FIRST, Math.round(p) || C.FIRST));
const firstOn = (p) => { const g = segsOf(p); const n = g.find((x) => V[x[0]][5] === p); return n ? n[0] : g[0][0]; };
const enOf = (v) => { const [s, , , a, b] = V[v]; return EN ? EN[s - 1].slice(a - 1, b).join(' ') : ''; };
const tafOf = (v) => { const [s, , , a, b] = V[v]; return TF ? TF[s - 1].filter((x) => x[1] >= a && x[0] <= b) : []; };
const need = { en: async () => (EN = EN || await (await fetch('data/en.json')).json()), im: async () => (IM = IM || await (await fetch('data/imlai.json')).json()), tf: async () => (TF = TF || await (await fetch('data/saadi.json')).json()) };
/* a number typed in the box: "2:255", "البقرة 5", "page 50", "juz 3", "حزب 12" */
function parseRef(t) {
  t = C.digits(t.trim()); let m = /^(\d{1,3})\s*[:.\-/ ]\s*(\d{1,3})$/.exec(t); if (m) { const s = +m[1], a = +m[2]; return s >= 1 && s <= 114 && a >= 1 && a <= SU(s).count ? { v: gid(s, a) } : null; }
  m = /^(page|p|صفحة|ص|juz|جزء|hizb|حزب)\s*(\d{1,3})$/i.exec(t); if (m) { const n = +m[2], k = m[1].toLowerCase(); if (/^(p|page|صفحة|ص)$/.test(k)) return n >= C.FIRST && n <= C.LAST ? { p: n } : null; if (/juz|جزء/.test(k)) return n >= 1 && n <= 30 ? { v: Q.thumn[(n - 1) * 16] } : null; return n >= 1 && n <= 60 ? { v: Q.thumn[(n - 1) * 8] } : null; }
  m = /^(.*?)\s*(\d{1,3})?$/.exec(t); const nm = m[1].replace(/^(surah|sura|سورة)\s+/i, ''); if (nm.length < 2) return null; const f = C.isAr(nm) ? C.ar : C.en, q = f(nm).replace(/^al /, ''); if (!q) return null;
  for (let s = 1; s <= 114; s++) { const x = SU(s); if ([C.ar(x.ar), C.ar(x.ar).replace(/^ال/, ''), C.en(x.tr).replace(/^(al|an|ar|as|at|az|ash|ad|adh) /, ''), C.en(x.tr), C.en(x.en), C.en(x.en).replace(/^the /, '')].includes(q)) { const a = m[2] ? +m[2] : 1; return a >= 1 && a <= x.count ? { v: gid(s, a), s } : null; } } return null;
}
const THEMES = { light: ['Light', 'فاتح'], sepia: ['Sepia', 'بني دافئ'], eye: ['Eye comfort', 'راحة العين'], dark: ['Dark', 'داكن'] };
function applyTheme(d = document) {
  const r = d.documentElement; r.className = (S.theme === 'light' ? '' : S.theme) + (PHONE ? ' phone' : ''); r.lang = S.lang; r.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  const w = $('warm'); if (w) { w.style.opacity = S.warmth / 100 * 0.45; } if ($('stage')) $('stage').style.filter = S.dim < 100 ? `brightness(${S.dim / 100})` : '';
  r.style.setProperty('--ts', S.textSize / 100); const c = getComputedStyle(r); if ($('stage')) desk.do('bar', { bg: c.getPropertyValue('--bg').trim(), ink: c.getPropertyValue('--ink').trim() });
}
const tap = (root, sel, fn) => root.querySelectorAll(sel).forEach((n) => { n.onclick = (e) => fn(n, e); });
function modal(html, cls = '') { const m = $('modal'); m.innerHTML = `<div class="dlg ${cls}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; m.onpointerdown = (e) => { if (e.target === m) closeModal(); }; const f = m.querySelector(PHONE ? 'textarea' : '[autofocus],input,textarea,button'); if (f) f.focus(); return m.firstChild; }
const closeModal = () => { $('modal').hidden = true; $('modal').innerHTML = ''; };
