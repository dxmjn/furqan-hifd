'use strict';
/* A recitation session. It finds the place in the Quran from the voice alone, follows word by word,
   goes on to the next surah, and notices when a verse was skipped or another place was taken up. */
(function (root) {
  const { createGate, fold } = typeof module !== 'undefined' && module.exports ? require('./gate.js') : root.Gate;
  const LONG = { 'ā': 'a', 'ī': 'i', 'ū': 'u' }, VOW = 'aiuāīū';
  const sub = (a, b) => (a === b ? 0 : (LONG[a] || a) === (LONG[b] || b) ? 0.35 : VOW.includes(a) && VOW.includes(b) ? 0.8 : 1.2), gapC = (a) => (a === 'ء' ? 0.35 : VOW.includes(a) ? 0.7 : 1);

  /* every surah as one string of sounds */
  function createMap(H) {
    let text = ''; const words = [], order = Object.keys(H.surahs).map(Number).sort((a, b) => a - b);
    { const B = []; let len = 0, end = ''; for (const s of order) H.surahs[s].w.forEach((w, i) => { let f = fold(w.f[0]); if (f[0] === end && i && f.length > 1) f = f.slice(1); words.push({ s, i, at: len, len: f.length }); len += f.length; end = f[f.length - 1]; B.push(f); }); text = B.join(''); }
    const R = [...text], n = R.length, wordAt = new Int32Array(n + 1); { let k = 0; for (let j = 0; j <= n; j++) { while (k + 1 < words.length && words[k + 1].at <= j) k++; wordAt[j] = k; } }
    /* an index of every three sounds, so that a place is found at once in the whole Quran */
    const CODE = {}; [...'هعحغخقكجشيضلرنمتدطسزصثذظفبوaiu'].forEach((c, k) => { CODE[c] = k + 1; }); const code = (c) => CODE[LONG[c] || c] || 0;
    const nz = [], npos = []; for (let j = 0; j < n; j++) { const c = code(R[j]); if (c) { nz.push(c); npos.push(j); } }
    const head = new Int32Array(32769), slot = new Int32Array(nz.length); { const key = (k) => (nz[k] << 10) | (nz[k + 1] << 5) | nz[k + 2]; for (let k = 0; k + 2 < nz.length; k++) head[key(k) + 1]++; for (let k = 0; k < 32768; k++) head[k + 1] += head[k]; const at = head.slice(); for (let k = 0; k + 2 < nz.length; k++) slot[at[key(k)]++] = npos[k]; }
    const votes = new Uint16Array((n >> 4) + 8);
    function windows(q) {
      const c = [], o = []; q.forEach((x, k) => { const v = code(x); if (v) { c.push(v); o.push(k); } }); const hit = [], seen = new Set();
      for (let k = 0; k + 2 < c.length; k++) { const key = (c[k] << 10) | (c[k + 1] << 5) | c[k + 2]; for (let j = head[key]; j < head[key + 1]; j++) { const d = slot[j] - o[k] + 48; if (d < 0) continue; const b = d >> 4; if (!votes[b]++) hit.push(b); } }
      const sc = (b) => votes[b] + Math.max(votes[b + 1], b ? votes[b - 1] : 0); let L = hit.map((b) => [sc(b), b]).sort((x, y) => y[0] - x[0]); const top = L.length ? L[0][0] : 0; L = L.filter((x) => x[0] >= Math.max(2, top * 0.45)).slice(0, 90); for (const b of hit) votes[b] = 0;
      const W = L.map(([, b]) => [Math.max(0, (b << 4) - 48 - 14), Math.min(n, (b << 4) - 48 + 30 + Math.ceil(q.length * 1.25))]).sort((x, y) => x[0] - y[0]), out = []; for (const w of W) { const l = out[out.length - 1]; if (l && w[0] <= l[1]) l[1] = Math.max(l[1], w[1]); else out.push(w); } return out;
    }
    function align(q, lo, hi) {
      const m = q.length, z = hi - lo; let p = new Float32Array(z + 1), c = new Float32Array(z + 1), ps = new Int32Array(z + 1), cs = new Int32Array(z + 1); for (let j = 0; j <= z; j++) ps[j] = lo + j;
      for (let i = 1; i <= m; i++) { const a = q[i - 1], g = gapC(a); c[0] = p[0] + g; cs[0] = lo; for (let j = 1; j <= z; j++) { const b = R[lo + j - 1]; let v = p[j - 1] + sub(a, b), s = ps[j - 1]; const u = p[j] + g; if (u < v) { v = u; s = ps[j]; } const l = c[j - 1] + gapC(b); if (l < v) { v = l; s = cs[j - 1]; } c[j] = v; cs[j] = s; } [p, c] = [c, p]; [ps, cs] = [cs, ps]; }
      return { p, ps, lo };
    }
    /* the best place for the heard string q, and how good the best other place is */
    function find(q) {
      const A = windows(q).map(([a, b]) => align(q, a, b)); let best = { cost: 1e9, from: 0, to: 0 }; for (const { p, ps, lo } of A) for (let j = 1; j < p.length; j++) if (p[j] < best.cost - 1e-6) best = { cost: p[j], from: ps[j], to: lo + j };
      let second = 1e9; const near = [best]; for (const { p, ps, lo } of A) for (let j = 1; j < p.length; j++) if (Math.abs(ps[j] - best.from) > 5) { if (p[j] < second) second = p[j]; if (p[j] <= best.cost + 0.8) { const l = near[near.length - 1], x = { cost: p[j], from: ps[j], to: lo + j }; if (l === best || Math.abs(l.from - ps[j]) > 5) near.push(x); else if (p[j] < l.cost) near[near.length - 1] = x; } }
      return { ...best, second, near };
    }
    const first = {}; words.forEach((w, k) => { if (!w.i) first[w.s] = k; });
    /* the best place inside one stretch only */
    const within = (q, lo, hi) => { const { p, ps } = align(q, lo, hi); let j = 0; for (let k = 1; k < p.length; k++) if (p[k] < p[j] - 1e-6) j = k; return { cost: p[j], from: ps[j], to: lo + j }; };
    const wordsIn = (k, to) => { let c = 0; while (k + c < words.length && words[k + c].at + words[k + c].len <= to + 1) c++; return c; };
    const startWord = (from) => { const k = wordAt[from], w = words[k]; return from - w.at > Math.max(1, w.len * 0.35) && k + 1 < words.length ? k + 1 : k; };
    return { find, within, wordsIn, words, startWord, order, index: (s, i) => first[s] + i };
  }

  function createSession(tokens, V, H, { map = createMap(H), level = 'normal', on = () => {} } = {}) {
    const T = ['', ...tokens], pre = H.pre, lead = [fold(pre[0][0]), fold(pre.slice(1).map((p) => p[0]).join(''))].map((x) => [...x]);
    let mode = 'seek', gate = null, s = 0, last = null, frames = [], base = 0, ph = [], prev = 0, quiet = 0, seekFrom = 0, stray = false, seenAt = 0;
    const now = () => base + frames.length, keep = 750;
    const say = (type, x = {}) => on({ type, ...x });

    /* the opening formulas are not a place in the Quran: take them off the front of what was heard */
    function strip(q) {
      for (const L of lead) { if (!q.length) break; const m = Math.min(q.length, L.length + 6); const D = [Float32Array.from({ length: L.length + 1 }, (_, j) => j)]; let b = [1e9, 0]; for (let i = 1; i <= m; i++) { const r = new Float32Array(L.length + 1); r[0] = i; for (let j = 1; j <= L.length; j++) r[j] = Math.min(D[i - 1][j - 1] + sub(q[i - 1].p, L[j - 1]), D[i - 1][j] + 1, r[j - 1] + 1); D.push(r); if (r[L.length] < b[0]) b = [r[L.length], i]; }
        if (b[0] <= L.length * 0.3) { q = q.slice(b[1]); continue; } const tail = Math.min(...D[m].slice(Math.max(1, m - 3))); if (q.length <= L.length + 2 && tail <= Math.max(1, m * 0.25) && m >= 3) return null; }
      return q;
    }
    function enter(ns, i, at, how) {
      s = ns; mode = 'follow'; stray = false; gate = createGate(tokens, H.surahs[s].w.map((w) => ({ forms: w.f })), { pre, level, on: heard }); if (i) gate.restart(i); seenAt = Math.max(0, now() - 1); last = { s, i }; say('place', { s, i, how }); if (at != null) replay(at);
    }
    let pending = null;
    function replay(at) { const g = gate; let k = Math.max(0, at - base); while (k < frames.length && gate === g) { g.push(frames[k], V); k++; pos = base + k; } }
    let pos = 0;
    function heard(e) {
      if (e.type === 'open') { stray = false; seenAt = pos; last = { s, i: e.word + 1 }; say('open', { s, i: e.word, given: e.given }); }
      else if (e.type === 'pre') say('pre', { s, n: e.n });
      else if (e.type === 'wrong') { stray = true; say('wrong', { s, i: e.word }); }
      else if (e.type === 'done') { const k = map.order.indexOf(s), nx = map.order[k + 1]; say('end', { s }); pending = { nx: nx === s + 1 ? nx : 0, back: e.back || 0 }; }
    }
    function settle() { while (pending) { const { nx, back } = pending; pending = null; const at = Math.max(base, pos - back + 1); if (nx) enter(nx, 0, at, 'next'); else { mode = 'seek'; gate = null; ph = []; seekFrom = pos; say('seek'); } } }

    function seek() {
      let q = ph.filter((x) => x.f >= seekFrom); q = strip(q); if (!q || q.length < 5) return false; if (q.length > 44) q = q.slice(-44); const n = q.length, r = map.find(q.map((x) => x.p)), rate = r.cost / n, gap = r.second - r.cost;
      let hit = null; if ((n >= 10 && rate <= 0.17 && gap >= 2.3) || (n >= 16 && rate <= 0.25 && gap >= 3)) hit = r; else if (quiet >= 22) { if (n >= 5 && n < 12 && r.cost <= 0.8 && gap >= 1.2) hit = r; else if (n >= 9 && rate > 0.36 && quiet >= 30) seekFrom = now(); else if (n >= 9 && rate <= 0.17 && !twins) { twins = true; say('twins'); } }
      if (!hit) return false; const k = map.startWord(hit.from), w = map.words[k], skip = w.at > hit.from ? w.at - hit.from : 0, at = q[Math.min(n - 1, Math.max(0, skip - 1))].f - (skip ? 0 : 3);
      /* once found, the place is kept until the microphone stops, so it is proved first: the words must open one after the other */
      if (!prove(w.s, w.i, at, Math.max(1, map.wordsIn(k, hit.to) - 1))) return false; enter(w.s, w.i, at, 'found'); first = { s: w.s, i: w.i }; return true;
    }
    function prove(ps, i, at, need) {
      let bad = false, got = 0; const g = createGate(tokens, H.surahs[ps].w.map((w) => ({ forms: w.f })), { pre, level, on: (e) => { if (e.type === 'open') got++; else if (e.type === 'wrong') bad = true; } }); if (i) g.restart(i); for (let k = Math.max(0, at - base); k < frames.length && !bad; k++) g.push(frames[k], V); return !bad && got >= need;
    }
    /* what was said did not fit. The place never changes to another part of the Quran, however alike the words are.
       Only two things are looked for: the verse in hand, or the one before it, said again, and something left out a little ahead. */
    function before(cur) { const W = H.surahs[s].w; let i = map.words[cur].i; const v = W[i].a; while (i && W[i - 1].a >= v - 1) i--; return i; }
    function wander() {
      let q = strip(ph.filter((x) => x.f >= seenAt - 2)); if (!q || q.length < 12) return; if (q.length > 40) q = q.slice(-40); const n = q.length, cur = map.index(s, Math.min(gate.opened, H.surahs[s].w.length - 1)), lo = Math.max(map.index(s, before(cur)), first && first.s === s ? map.index(s, first.i) : 0), hi = Math.min(map.index(s, H.surahs[s].w.length - 1), cur + 60), W = map.words;
      const r = map.within(q.map((x) => x.p), W[lo].at, W[hi].at + W[hi].len); if (r.cost / n > 0.2) return; const k = map.startWord(r.from), w = W[k];
      if (k <= cur) { const skip = Math.max(0, w.at - r.from), at = q[Math.min(n - 1, Math.max(0, skip - 1))].f - (skip ? 0 : 3); if (prove(w.s, w.i, at, 2)) enter(w.s, w.i, at, 'back'); } else if (k > cur + 1 && !skipped) { skipped = true; say('skipped', { s, i: gate.opened, to: w.i }); }
    }
    let skipped = false, twins = false, first = null;

    function push(lp) {
      for (let o = 0; o < lp.length; o += V) {
        const f = lp.subarray(o, o + V); let m = 0; for (let k = 1; k < V; k++) if (f[k] > f[m]) m = k; const c = T[m] === '§' ? '' : T[m]; frames.push(f); const t = now() - 1;
        if (c) { quiet = 0; if (m !== prev) { const x = fold(c); if (!ph.length || ph[ph.length - 1].p !== x || t - ph[ph.length - 1].f > 6) ph.push({ p: x, f: t }); } } else quiet++; prev = c ? m : 0;
        if (mode === 'follow') { const g = gate; pos = t; if (!stray) skipped = false; g.push(f, V); settle(); if (mode === 'follow' && stray && t % 6 === 0) wander(); settle(); } else if (t % 4 === 0 && (ph.length || quiet)) { seek(); settle(); }
      }
      if (frames.length > keep + 200) { const d = frames.length - keep; frames.splice(0, d); base += d; } if (ph.length > 400) ph.splice(0, 200);
    }
    return {
      push, get mode() { return mode; }, get at() { return mode === 'follow' ? { s, i: gate.opened } : last; },
      setLevel(l) { level = l; if (gate) gate.setLevel(l); }, 
      /* start listening for a place; with a place given, go on from there unless the voice says otherwise */
      seek() { mode = 'seek'; gate = null; ph = []; prev = 0; quiet = 0; seekFrom = now(); pending = null; twins = false; first = null; }, forget() { last = null; },
      start(ns, i = 0) { ph = []; prev = 0; first = { s: ns, i }; enter(ns, i, null, 'chosen'); seenAt = now(); }, give() { if (gate) { pos = now(); gate.give(); ph = []; settle(); } },
    };
  }
  const api = { createMap, createSession }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Session = api;
})(typeof window !== 'undefined' ? window : globalThis);
