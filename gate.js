'use strict';
/* The word gate. It hears phoneme scores from the speech model, 25 times a second, and opens the next
   word of the passage only when that word was really said. Any other sound leaves the gate closed. */
(function (root) {
  const INF = -1e9, FLOOR = -12;
  /* letters the ear should not separate here: heavy and light l and r, hidden n, echoing stops */
  const FOLD = { 'ɫ': 'ل', 'ʀ': 'ر', 'ŋ': 'ن', 'ɱ': 'ن', 'Q': 'ق', 'T': 'ط', 'B': 'ب', 'J': 'ج', 'D': 'د' };
  const LONG = { 'ā': 'a', 'ī': 'i', 'ū': 'u', 'a': 'ā', 'i': 'ī', 'u': 'ū' };
  const fold = (s) => [...s].map((c) => FOLD[c] || c).filter((c, i, a) => c !== a[i - 1]).join('');
  const LEVELS = { easy: 20, normal: 10 };

  /* words: [{ forms: ['...'], free?: true }]; pre: optional openings (isti'adha, basmala) */
  function createGate(tokens, words, { pre = [], level = 'normal', on = () => {} } = {}) {
    const ids = new Map(); [...tokens].forEach((c, i) => { const k = FOLD[c] || c; if (!ids.has(k)) ids.set(k, []); ids.get(k).push(i + 1); });
    const syms = [...ids.keys()].filter((c) => c !== '§'), at = new Map(syms.map((c, i) => [c, i])), ns = ids.get('§')[0];
    const P0 = pre.length, all = [...pre.map((p) => ({ forms: p, free: true })), ...words.map((w) => ({ forms: w.forms }))];
    const make = (w) => ({ free: w.free, chains: [...new Set(w.forms.map(fold))].map((f) => ({ s: [...f].map((c) => { if (!at.has(c)) throw new Error('unknown sound ' + c); return at.get(c); }), h: f[0] === 'ء' })), long: Math.max(...w.forms.map((f) => fold(f).length)) >= 4 }), N = all.length, W = new Proxy([], { get: (c, k) => (typeof k === 'symbol' || k === 'length' ? c[k] : c[k] || (c[k] = make(all[k]))) });
    const TAU = () => LEVELS[level] || LEVELS.normal;
    let hold = 0, holdR = -1; const em = new Float64Array(syms.length); let blank = 0, loud = false, top = -1;
    /* a token: v score, r furthest word finished, e score when the current word began, g junk sounds, q quiet frames, k last junk sound, l last sound */
    const T = (v, o, x) => ({ v, r: o.r, e: o.e, g: o.g, q: o.q, k: o.k, l: o.l, ...x });
    let chain, rest, junk, opened, bad, frame, since, lastBest, preSeen = 0;
    function restart(from = 0) {
      chain = []; rest = []; junk = []; opened = from; bad = false; frame = 0; since = 0; lastBest = null; preSeen = 0; hold = 0; holdR = -1;
      const o = { r: P0 + from - 1, e: 0, g: 0, q: 9, k: -1, l: -1 }; rest[from ? P0 + from : 0] = T(0, o, {});
    }
    const max = (a, b) => (!a ? b : !b ? a : b.v > a.v ? b : a);

    function step(lp, off) {
      let b = Math.max(lp[off], lp[off + ns]), m = b; top = -1;
      for (let i = 0; i < syms.length; i++) { let x = INF; for (const j of ids.get(syms[i])) x = Math.max(x, lp[off + j]); em[i] = x; if (x > m) { m = x; top = i; } }
      const raw = Float64Array.from(em); for (const [c, i] of at) if (LONG[c]) em[i] = Math.max(raw[i], raw[at.get(LONG[c])] - 1.1);
      for (let i = 0; i < em.length; i++) em[i] = Math.max(FLOOR, em[i] - m); blank = Math.max(FLOOR, b - m); loud = top >= 0;
      /* where a word can begin, from the previous frame: starts[w] = tokens standing before word w */
      const lo = opened > 14 ? P0 + opened - 14 : 0, hi = Math.min(N, P0 + opened + 7), start = [], jump = []; for (let w = lo; w < hi; w++) if (!chain[w]) chain[w] = W[w].chains.map((c) => ({ p: Array(c.s.length).fill(null), z: Array(c.s.length).fill(null) }));
      for (let w = lo; w <= hi; w++) {
        let s = rest[w] || null;
        if (w > lo && chain[w - 1]) for (let c = 0; c < W[w - 1].chains.length; c++) { const ch = chain[w - 1][c], n = ch.p.length - 1; for (const t of [ch.p[n], ch.z[n]]) if (t && (W[w - 1].free || t.e - t.v <= TAU())) s = max(s, T(t.v, t, { r: Math.max(t.r, w - 1), g: 0, k: -1, l: t === ch.p[n] ? W[w - 1].chains[c].s[n] : -1 })); }
        start[w] = s; if (s) jump.push([w, s]);
        const j = junk[w]; if (j) { if (w < N && W[w].long) start[w] = max(start[w], T(j.v - 2.5, j, { l: -1 })); jump.push([w, T(j.v, j, { l: -1 })]); }
      }
      if (P0) for (let w = lo; w < P0; w++) if (start[w]) start[w + 1] = max(start[w + 1], start[w]);
      const begin = start.slice();
      for (const [w, t] of jump) for (let k = Math.max(P0, lo, w - 9); k < w; k++) if (k <= t.r) begin[k] = max(begin[k], T(t.v - 3, t, { l: -1 }));
      let best = null; const see = (t) => { if (t && (!best || t.v > best.v + 1e-7 || (t.done && !best.done && t.v > best.v - 1e-7))) best = t; };
      const nr = [], nj = [];
      for (let w = lo; w <= hi; w++) {
        const s = start[w] || null, o = junk[w] || null; let x = null; if (rest[w]) x = max(x, T(rest[w].v + blank, rest[w], { q: rest[w].q + 1, l: -1 }));
        if (o && o.q >= 6) x = max(x, T(o.v + blank, o, { l: -1 })); nr[w] = x; see(x);
        let y = null; const eat = (t, cost) => { const v = t.v - cost - (loud ? 1.7 : 0); y = max(y, T(v, t, loud ? { g: t.g + (top !== t.k ? 1 : 0), k: top, q: 0, l: -1 } : { q: t.q + 1, k: -1, l: -1 })); };
        if (o) eat(o, 0); if (s && loud) eat(T(s.v, s, { g: 0, k: -1 }), 3); nj[w] = y; see(y);
      }
      for (let w = lo - 1; w >= 0 && chain[w]; w--) chain[w] = null;
      for (let w = lo; w < hi; w++) for (let c = 0; c < W[w].chains.length; c++) {
        const { s, h } = W[w].chains[c], o = chain[w][c], n = s.length, p = Array(n), z = Array(n), b0 = begin[w] || null;
        for (let i = 0; i < n; i++) {
          let x = o.p[i]; if (i) { if (s[i] !== s[i - 1]) x = max(x, o.p[i - 1]); x = max(x, o.z[i - 1]); }
          if (b0) { if (i === 0 && b0.l !== s[0]) x = max(x, T(b0.v, b0, { e: b0.v, g: 0 })); if (i === 1 && (h || b0.l === s[0])) x = max(x, T(b0.v - (h ? 0.4 : 0), b0, { e: b0.v, g: 0 })); if (i === 2 && h && b0.l === s[1]) x = max(x, T(b0.v - 0.4, b0, { e: b0.v, g: 0 })); if (i === 0 && n === 1 && b0.l === s[0]) x = max(x, T(b0.v - 1, b0, { e: b0.v, g: 0 })); }
          p[i] = x ? T(x.v + em[s[i]], x, { q: 0 }) : null; const y = max(o.p[i], o.z[i]); z[i] = y ? T(y.v + blank, y, { q: y.q + 1 }) : null;
          if (p[i] && p[i].e - p[i].v > 40) p[i] = null; if (z[i] && z[i].e - z[i].v > 40) z[i] = null; const lim = W[w].free || i < n - 1;
          for (const t of [p[i], z[i]]) if (t && (lim || t.e - t.v <= TAU())) see(i === n - 1 ? T(t.v, t, { r: Math.max(t.r, w), done: t === p[i] ? 1 : 2, g: 0 }) : T(t.v, t, { g: 0, mid: w }));
        }
        o.p = p; o.z = z;
      }
      rest = nr; junk = nj; frame++; lastBest = best; if (best && Math.abs(best.v) > 1e4) shift(best.v);
      return best;
    }
    function shift(d) { const f = (t) => { if (t) { t.v -= d; t.e -= d; } }; rest.forEach(f); junk.forEach(f); chain.forEach((w) => w && w.forEach((c) => { c.p.forEach(f); c.z.forEach(f); })); }

    /* lp: frames x V log-probabilities */
    function push(lp, V) {
      for (let off = 0; off < lp.length; off += V) {
        if (opened >= words.length) return off / V; const b = step(lp, off); if (!b) continue; const r = b.r - P0 + 1;
        if (r <= 0 && !opened && b.r + 1 > preSeen) { preSeen = b.r + 1; on({ type: 'pre', n: preSeen }); }
        /* a word opens once it is finished and either the next one has begun or it has stayed finished for a moment */
        if (r > opened) { const moving = b.mid != null && b.mid >= b.r; if (r !== holdR) { holdR = r; hold = 0; } hold++; const upto = moving || hold >= 5 ? r : r - 1; while (opened < upto) { opened++; bad = false; since = 0; on({ type: 'open', word: opened - 1 }); } if (opened >= words.length) { on({ type: 'done', back: hold }); return off / V + 1; } } else { hold = 0; holdR = -1; }
        since++; if (!bad && b.g >= 3 && (b.g >= 5 || b.q >= 5)) { bad = true; on({ type: 'wrong', word: opened }); }
      }
      return lp.length / V;
    }
    /* open a word by hand (a hint) and go on from there */
    function give() { if (opened >= words.length) return; const w = opened; restart(opened + 1); on({ type: 'open', word: w, given: true }); if (opened >= words.length) on({ type: 'done' }); }
    restart();
    return { push, give, restart, setLevel: (l) => { level = l; }, get opened() { return opened; }, get last() { return lastBest; } };
  }
  const api = { createGate, fold, LEVELS }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Gate = api;
})(typeof window !== 'undefined' ? window : globalThis);
