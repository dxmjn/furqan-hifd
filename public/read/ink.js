'use strict';
/* The mushaf's own handwriting, verse by verse: page pictures, clean verse strips, verse images. */
const imgs = new Map();
function pageImg(p) {
  let x = imgs.get(p); if (x) { imgs.delete(p); imgs.set(p, x); return x; }
  x = (async () => { const i = new Image(); i.src = `/pages/${p}.webp`; await i.decode(); return i; })(); x.catch(() => imgs.delete(p)); imgs.set(p, x); if (imgs.size > 14) imgs.delete(imgs.keys().next().value); return x;
}
const pagesOfVerse = (v) => { const o = []; for (let p = pageOf(v); p <= C.LAST; p++) { const g = segsOf(p).filter((x) => x[0] === v); if (!g.length) break; o.push([p, g]); } return o; };
/* cut one line piece; ink that belongs to the lines above and below, or to the neighbouring verse, is whitened */
function cut(img, s, prev) { const cy = s[1], h = s[2], x0 = s[3], x1 = s[4], my = s[5], mx = s[6];
  const px = 26, py = 30, X = Math.max(0, x0 - px), Y = cy - h - py, W = Math.min(1290, x1 + px) - X, H = 2 * (h + py), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, X, Y, W, H, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), a = d.data, n = W * H, lab = new Int32Array(n), st = new Int32Array(n); let id = 0; const kill = [false];
  const dark = (i) => Math.min(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]) < 212, rad = h < 40 ? 28 : 33;
  /* the round verse markers are taken out first, so a letter touching one is not carried off with it */
  const disc = (cx, c, keep) => { cx -= X; c -= Y; for (let y = Math.max(0, c - rad); y < Math.min(H, c + rad + 1); y++) for (let x = Math.max(0, cx - rad); x < Math.min(W, cx + rad + 1); x++) if ((x - cx) ** 2 + (y - c) ** 2 <= rad * rad) lab[y * W + x] = keep; };
  id = 2; kill[1] = false; kill[2] = true; if (my) disc(mx, my, 1); if (prev) disc(prev[6], prev[5], 2); const ink = dark;
  for (let i = 0; i < n; i++) {
    if (lab[i] || !ink(i)) continue; id++; let sp = 0, cnt = 0, sx = 0, sy = 0; st[sp++] = i; lab[i] = id;
    while (sp) { const k = st[--sp], x = k % W, y = (k / W) | 0; cnt++; sx += x; sy += y; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const u = x + dx, w = y + dy; if (u < 0 || w < 0 || u >= W || w >= H) continue; const q = w * W + u; if (!lab[q] && ink(q)) { lab[q] = id; st[sp++] = q; } } }
    const gx = sx / cnt + X, gy = sy / cnt - py; kill[id] = gy < 0 || gy >= 2 * h || gx < x0 || gx > x1;
  }
  /* whiten the soft edges of removed ink too */
  for (let i = 0; i < n; i++) { const k = i * 4; if (lab[i]) { if (kill[lab[i]]) a[k] = a[k + 1] = a[k + 2] = 255; } else { const x = i % W; let near = 0; for (const o of [-1, 1, -W, W, -2, 2, -2 * W, 2 * W]) { const q = i + o; if (q >= 0 && q < n && Math.abs((q % W) - x) < 3 && lab[q] && !kill[lab[q]]) { near = 1; break; } } if (!near) a[k] = a[k + 1] = a[k + 2] = 255; } }
  g.putImageData(d, 0, 0); if (my) c.disc = [mx - X, my - Y, rad - 1]; return c;
}
const strips = new Map();
/* written out plainly: Safari loses its way in the shorter form */
async function pieces(v) { const ps = pagesOfVerse(v), ims = await Promise.all(ps.map((x) => pageImg(x[0]))), o = []; ps.forEach((x, k) => { const all = segsOf(x[0]); x[1].forEach((s) => { const b = all[all.indexOf(s) - 1]; o.push(cut(ims[k], s, b && b.length === 7 && b[1] === s[1] && b[3] === s[4] ? b : null)); }); }); return o; }
function versePieces(v) {
  let x = strips.get(v); if (x) { strips.delete(v); strips.set(v, x); return x; }
  x = pieces(v); strips.set(v, x); if (strips.size > 80) strips.delete(strips.keys().next().value); return x;
}
/* pull a strip off its white paper and recolour the ink */
function lift(c, ink) {
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height), a = d.data; const [r, gg, b] = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));
  for (let i = 0; i < a.length; i += 4) { if (c.disc) { const k = i / 4, q = Math.hypot(k % c.width - c.disc[0], ((k / c.width) | 0) - c.disc[1]); if (q <= c.disc[2]) { a[i + 3] = 255 * Math.min(1, c.disc[2] - q + 0.3); continue; } } const lo = Math.min(a[i], a[i + 1], a[i + 2]), hi = Math.max(a[i], a[i + 1], a[i + 2]), al = 1 - lo / 255; if (al <= 0.02) { a[i + 3] = 0; continue; } if (hi - lo < 46) { a[i] = r; a[i + 1] = gg; a[i + 2] = b; a[i + 3] = Math.min(255, al * 300); } else { for (let k = 0; k < 3; k++) a[i + k] = (a[i + k] / 255 - (1 - al)) / al * 255; a[i + 3] = al * 255; } }
  g.putImageData(d, 0, 0); return o;
}
const loadI = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const LOOKS = { paper: ['#ffffff', '#1d2722', '#8a6a24', 'Paper', 'ورقي'], sand: ['#f3e7cf', '#33281a', '#8f4a22', 'Sand', 'رملي'], green: ['#12402d', '#f4f1e3', '#dcb465', 'Green', 'أخضر'], night: ['#10151d', '#e8edf5', '#d6ae62', 'Night', 'ليلي'] };
const wrap = (g, t, w) => { const out = []; let l = ''; for (const x of t.split(/\s+/)) { const n = l ? l + ' ' + x : x; if (g.measureText(n).width > w && l) { out.push(l); l = x; } else l = n; } if (l) out.push(l); return out; };
async function verseCard({ from, to, look = 'paper', ratio = 'auto', script = 'mushaf', tr = false }) {
  const [bg, ink, gold] = LOOKS[look], W = 1080, pad = 92, inW = W - 2 * pad, RH = { square: 1080, tall: 1350, story: 1920 }[ratio] || 0, s = V[from][0];
  await Promise.all([document.fonts.load('40px Warsh', 'بسم'), document.fonts.load('400 30px Plex', 'Aس'), document.fonts.load('500 30px Plex', 'Aس')]);
  const m = document.createElement('canvas').getContext('2d'); let rows = [];
  if (script === 'mushaf') for (let v = from; v <= to; v++) rows.push(...(await versePieces(v)).map((c) => lift(c, ink)));
  const text = script === 'text' ? Array.from({ length: to - from + 1 }, (_, i) => `${V[from + i][2]} (${V[from + i][1]})`).join(' ') : '', trans = tr ? (await need.en(), Array.from({ length: to - from + 1 }, (_, i) => enOf(from + i) + (to > from ? ` (${V[from + i][1]})` : '')).join(' ')) : '';
  const layout = (z) => { let h = 0; const o = { z }; if (script === 'mushaf') { o.k = Math.min(1.55, inW / Math.max(...rows.map((c) => c.width))) * z; o.gap = -58 * o.k; for (const c of rows) h += c.height * o.k + o.gap; h -= o.gap; } else { o.fs = 58 * z; m.font = `${o.fs}px Warsh`; o.lines = wrap(m, text, inW); o.lh = o.fs * 2.05; h += o.lines.length * o.lh; } if (trans) { o.tf = 31 * Math.max(z, 0.62); m.font = `400 ${o.tf}px Plex`; o.tl = wrap(m, trans, inW - 20); h += 26 + o.tl.length * o.tf * 1.5; } o.h = h; return o; };
  let o = layout(1); const chrome = 330; if (RH) { let z = 1; while (o.h > RH - chrome && z > 0.2) { z -= 0.04; o = layout(z); } } const H = RH || Math.min(8000, Math.round(o.h + chrome)); if (!RH) { let z = 1; while (o.h > H - chrome + 1 && z > 0.2) { z -= 0.04; o = layout(z); } }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = gold; g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68); g.lineWidth = 1.5; g.strokeRect(44, 44, W - 88, H - 88);
  const ti = await loadI(`titles/${s}.png`), th = 78, tw = ti.width * th / ti.height, tc = document.createElement('canvas'); tc.width = Math.ceil(tw * 2); tc.height = th * 2; const tg = tc.getContext('2d'); tg.drawImage(ti, 0, 0, tc.width, tc.height); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = gold; tg.fillRect(0, 0, tc.width, tc.height); g.drawImage(tc, (W - tw) / 2, 84, tw, th);
  let y = 188 + (H - chrome - o.h) / 2; g.textAlign = 'center'; g.fillStyle = ink;
  if (script === 'mushaf') for (const r of rows) { const w = r.width * o.k, h = r.height * o.k; g.drawImage(r, (W - w) / 2, y, w, h); y += h + o.gap; } else { g.font = `${o.fs}px Warsh`; g.direction = 'rtl'; for (const l of o.lines) { g.fillText(l, W / 2, y + o.lh * 0.66); y += o.lh; } }
  if (trans) { if (script === 'mushaf') y -= o.gap; y += 26; g.direction = 'ltr'; g.font = `400 ${o.tf}px Plex`; g.globalAlpha = 0.86; for (const l of o.tl) { g.fillText(l, W / 2, y + o.tf); y += o.tf * 1.5; } g.globalAlpha = 1; }
  g.direction = 'rtl'; g.fillStyle = gold; g.font = '500 27px Plex'; const a = V[from][1], b = V[to][1]; g.fillText(`${SU(s).ar} ${a === b ? a : a + ' - ' + b}  ·  برواية ورش عن نافع`, W / 2, H - 84); return c;
}
