/* The rules of a match, with no drawing in them. The phone runs this for games against the
   computer and on one phone; the server runs the same file for online games.
   apply(state, action) changes the state and returns the steps to animate, or null if the
   action is not allowed. A state is plain JSON. */
(function (root) {
const N = 7, NN = 49, ROUNDS = 4, MOVES = 2, COLOURS = 6;
const row = c => c / N | 0, col = c => c % N, at = (r, c) => r < 0 || c < 0 || r >= N || c >= N ? -1 : r * N + c;
const ALL = Array.from({ length: NN }, (_, i) => i);

function rnd(S) { S.rng = S.rng + 0x6D2B79F5 | 0; let t = Math.imul(S.rng ^ S.rng >>> 15, 1 | S.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (S, n) => rnd(S) * n | 0;
const mix = (S, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(S, i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---- the 24 boosters. t is the colour that charges it, need is how many pieces ---- */
const BOOSTERS = [
  { id: 'breath', name: 'Dragon breath', t: 0, need: 7, text: 'A cone of fire burns 16 pieces.', run: x => { const l = []; for (let r = 6, w = 0; r > 2; r--, w++) for (let c = 3 - w; c <= 3 + w; c++) l.push([at(r, c), w * .13 + Math.abs(c - 3) * .02]); x.strike(l); } },
  { id: 'meteor', name: 'Meteor mallow', t: 0, need: 7, text: 'A giant meteor flattens a 4 by 4 square.', run: x => { const r = x.i(4), c = x.i(4), l = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) l.push([at(r + i, c + j), Math.hypot(i - 1.5, j - 1.5) * .05]); x.data.c = [r + 1.5, c + 1.5]; x.strike(l); } },
  { id: 'bouquet', name: 'Bomb bouquet', t: 0, need: 6, text: 'Three pieces become bombs, then all go off.', run: x => { const l = x.plain(3); x.set(l.map(c => [c, { sp: 'b' }])); x.strike(l.map((c, i) => [c, i * .16])); } },
  { id: 'sparkler', name: 'Sparkler trail', t: 0, need: 6, text: 'A sparkler zips through 14 pieces in a row.', run: x => { let c = x.i(NN); const l = [c]; for (let g = 0; g < 400 && l.length < 14; g++) { const d = [[0, 1], [1, 0], [0, -1], [-1, 0]][x.i(4)], n = at(row(c) + d[0], col(c) + d[1]); if (n < 0) continue; c = n; if (!l.includes(n)) l.push(n); } x.strike(l.map((c, i) => [c, i * .06])); } },
  { id: 'dive', name: 'Phoenix dive', t: 1, need: 7, text: 'Four blazing dives, each clearing a plus.', run: x => { const l = [], a = mix(x.S, [[1, 1], [1, 5], [5, 1], [5, 5], [3, 3]]).slice(0, 4); x.data.c = a; a.forEach(([r, c], i) => { for (const [p, q] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) l.push([at(r + p, c + q), i * .22]); }); x.strike(l); } },
  { id: 'thunder', name: 'Thunder drum', t: 1, need: 6, text: 'Lightning strikes 14 random pieces.', run: x => x.strike(mix(x.S, ALL).slice(0, 14).map((c, i) => [c, i * .07])) },
  { id: 'midas', name: 'Golden touch', t: 1, need: 5, text: 'Nine pieces turn to gold. Each gold piece pays 30 extra.', run: x => x.set(x.plain(9).map(c => [c, { au: 1 }])) },
  { id: 'double', name: 'Double rainbow', t: 1, need: 8, text: 'Everything scores double until your turn ends.', run: x => { x.S.dbl = 2; } },
  { id: 'beanstalk', name: 'Beanstalk', t: 2, need: 6, text: 'Two beanstalks shoot up and clear their columns.', run: x => { const [a, b] = mix(x.S, [0, 1, 2, 3, 4, 5, 6]), l = []; x.data.c = [a, b]; for (let r = 6; r >= 0; r--) { l.push([at(r, a), (6 - r) * .06]); l.push([at(r, b), .18 + (6 - r) * .06]); } x.strike(l); } },
  { id: 'paint', name: 'Paint puddle', t: 2, need: 8, text: 'Splashes a 3 by 3 square with one colour.', run: x => { const r = x.i(5), c = x.i(5), t = x.S.g[at(r + 1, c + 1)].t < 0 ? 0 : x.S.g[at(r + 1, c + 1)].t, l = []; x.data.c = [r + 1, c + 1]; x.data.t = t; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const q = at(r + i, c + j); if (x.S.g[q].t >= 0) l.push([q, { t }]); } x.set(l); } },
  { id: 'lasso', name: 'Leafy lasso', t: 2, need: 8, text: 'A vine whips around and clears the whole edge.', run: x => { const p = []; for (let i = 0; i < 6; i++) p.push(at(0, i)); for (let i = 0; i < 6; i++) p.push(at(i, 6)); for (let i = 6; i > 0; i--) p.push(at(6, i)); for (let i = 6; i > 0; i--) p.push(at(i, 0)); x.strike(p.map((c, i) => [c, i * .035])); } },
  { id: 'seeds', name: 'Seed rockets', t: 2, need: 5, text: 'Four pieces sprout into rockets for you to use.', run: x => x.set(x.plain(4).map(c => [c, { sp: x.i(2) ? 'h' : 'v' }])) },
  { id: 'wave', name: 'Tidal bowl', t: 3, need: 6, text: 'A wave washes away the bottom two rows.', run: x => { const l = []; for (let c = 0; c < 7; c++) { l.push([at(5, c), c * .08]); l.push([at(6, c), c * .08 + .03]); } x.strike(l); } },
  { id: 'gust', name: 'Feather gust', t: 3, need: 6, text: 'Two feather blades slice both diagonals.', run: x => { const l = []; for (let i = 0; i < 7; i++) { l.push([at(i, i), i * .05]); if (i !== 3) l.push([at(i, 6 - i), .2 + i * .05]); } x.strike(l); } },
  { id: 'bubble', name: 'Bubble trap', t: 3, need: 5, text: "Empties your rival's boosters and clears 6 pieces.", run: x => { x.foe.ch = [0, 0]; x.strike(mix(x.S, ALL).slice(0, 6).map((c, i) => [c, i * .1])); } },
  { id: 'snowball', name: 'Snowball roll', t: 3, need: 7, text: 'A snowball bounces down the board, squashing 15 pieces.', run: x => { const up = x.i(2), l = []; for (let r = 0; r < 7; r++) { const c = r <= 3 ? r * 2 : 12 - r * 2, k = up ? 6 - c : c; for (let j = -1; j <= 1; j++) if (at(r, k + j) >= 0) l.push([at(r, k + j), r * .1]); } x.data.c = up; x.strike(l); } },
  { id: 'hole', name: 'Black hole', t: 4, need: 7, text: 'Swallows everything within two steps of the middle.', run: x => { const l = []; for (let i = 0; i < NN; i++) { const d = Math.abs(row(i) - 3) + Math.abs(col(i) - 3); if (d < 3) l.push([i, (2 - d) * .12]); } for (const c of [at(1, 1), at(1, 5), at(5, 1), at(5, 5)]) l.push([c, 0]); x.strike(l); } },
  { id: 'warp', name: 'Time warp', t: 4, need: 6, text: 'Winds back the clock: one more move this turn.', run: x => { x.S.left++; } },
  { id: 'prism', name: 'Prism egg', t: 4, need: 6, text: 'Hatches a rainbow orb that clears a whole colour.', run: x => x.set(x.plain(1).map(c => [c, { sp: 'o', t: -1, au: 0 }])) },
  { id: 'check', name: 'Checkmate', t: 4, need: 6, text: 'Clears a chessboard pattern of 13 pieces.', run: x => { const l = []; for (let r = 1; r < 6; r++) for (let c = 1; c < 6; c++) if ((r + c) % 2 === 0) l.push([at(r, c), l.length * .045]); x.strike(l); } },
  { id: 'tails', name: 'Nine tails', t: 5, need: 9, text: 'Nine spirit tails recolour nine pieces to match.', run: x => { const t = x.top(); x.data.t = t; x.set(x.plain(NN).filter(c => x.S.g[c].t !== t).slice(0, 9).map(c => [c, { t }])); } },
  { id: 'pocket', name: 'Sticky paws', t: 5, need: 5, text: 'Steals up to 120 points from your rival.', run: x => { const n = Math.min(120, x.foe.score); x.foe.score -= n; x.pl.score += n; x.data.n = n; } },
  { id: 'frost', name: 'Frost nap', t: 5, need: 6, text: 'Your rival gets one move less next turn.', run: x => { x.foe.frost = 1; } },
  { id: 'mash', name: 'Mallow mash', t: 5, need: 8, text: 'A big fluffy fist mashes the most common colour.', run: x => { const t = x.top(), l = []; x.data.t = t; x.S.g.forEach((p, i) => { if (p.t === t) l.push([i, l.length * .05]); }); x.strike(l); } },
];
const BY = Object.fromEntries(BOOSTERS.map((b, i) => [b.id, b]));

/* ---- setting up ---- */
const piece = (S, t) => ({ i: S.ids++, t, sp: null, au: 0 });
function deal(S) {
  do { S.g = []; for (let i = 0; i < NN; i++) { let t; do t = ri(S, COLOURS); while ((col(i) > 1 && S.g[i - 1].t === t && S.g[i - 2].t === t) || (row(i) > 1 && S.g[i - N].t === t && S.g[i - 2 * N].t === t)); S.g.push(piece(S, t)); } } while (!moves(S).length);
}
/* players: [{name, hero, ld: [boosterId, boosterId]}]; twist: 'gold' | 'fizz' | 'bombs' | null */
function newMatch(seed, players, twist = null) {
  const S = { rng: seed | 0, ids: 1, g: [], turn: 0, round: 1, left: MOVES, extra: 0, dbl: 1, seq: 0, twist, over: null, pl: players.map(p => ({ name: p.name, hero: p.hero, ld: p.ld.map(b => BY[b] ? b : 'meteor'), ch: [0, 0], score: 0, frost: 0 })) };
  deal(S); return S;
}

/* ---- finding matches ---- */
function groups(g) {
  const own = new Array(NN).fill(null), all = [];
  for (let d = 0; d < 2; d++) for (let a = 0; a < N; a++) for (let b = 0; b < N;) {
    const cell = k => d ? k * N + a : a * N + k, t = g[cell(b)] ? g[cell(b)].t : -1; let e = b + 1;
    if (t >= 0) while (e < N && g[cell(e)] && g[cell(e)].t === t) e++;
    if (e - b >= 3) {
      const cs = []; for (let k = b; k < e; k++) cs.push(cell(k)); let G = null;
      for (const c of cs) { const o = own[c]; if (o && o !== G) { if (!G) G = o; else { for (const k of o.cells) { G.cells.push(k); own[k] = G; } G.runs.push(...o.runs); o.gone = 1; } } }
      if (!G) all.push(G = { t, cells: [], runs: [] }); G.runs.push([d, e - b]); for (const c of cs) if (own[c] !== G) { own[c] = G; G.cells.push(c); }
    } b = e;
  }
  return all.filter(G => !G.gone).map(G => { const m = Math.max(...G.runs.map(r => r[1])); G.sp = m >= 5 ? 'o' : G.runs.length > 1 ? 'b' : m === 4 ? (G.runs[0][0] ? 'h' : 'v') : null; return G; });
}
const near = (a, b) => Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b)) === 1;
const isCombo = (A, B) => A.sp === 'o' || B.sp === 'o' || !!(A.sp && B.sp);
/* quick test: does either swapped cell now sit in a run of three? */
function lines(g, c) { const t = g[c].t; if (t < 0) return false; const r = row(c), k = col(c); let a = 1, b = 1; for (let i = k - 1; i >= 0 && g[r * N + i].t === t; i--) a++; for (let i = k + 1; i < N && g[r * N + i].t === t; i++) a++; for (let i = r - 1; i >= 0 && g[i * N + k].t === t; i--) b++; for (let i = r + 1; i < N && g[i * N + k].t === t; i++) b++; return a > 2 || b > 2; }
function legal(S, a, b) { const g = S.g; if (!(a >= 0 && b >= 0 && a < NN && b < NN) || !near(a, b)) return false; if (isCombo(g[a], g[b])) return true;[g[a], g[b]] = [g[b], g[a]]; const ok = lines(g, a) || lines(g, b);[g[a], g[b]] = [g[b], g[a]]; return ok; }
function moves(S) { const l = []; for (let c = 0; c < NN; c++) { if (col(c) < N - 1 && legal(S, c, c + 1)) l.push([c, c + 1]); if (row(c) < N - 1 && legal(S, c, c + N)) l.push([c, c + N]); } return l; }

/* ---- playing ---- */
function apply(S, act) {
  if (S.over || !act) return null;
  const me = S.turn, pl = S.pl[me], foe = S.pl[1 - me], g = S.g, steps = []; let chain = 1, boosted = false;
  const topColour = () => { const n = [0, 0, 0, 0, 0, 0]; for (const p of g) if (p && p.t >= 0) n[p.t]++; return n.indexOf(Math.max(...n)); };
  const charge = t => { if (boosted || t < 0) return; const k = S.twist === 'fizz' ? 2 : 1; pl.ld.forEach((b, i) => { if (BY[b].t === t) pl.ch[i] = Math.min(BY[b].need, pl.ch[i] + k); }); };

  /* hits: [cell, delay]. Specials that are hit go off and add more hits. */
  function strike(hits, made = [], fx = []) {
    const best = new Map(), q = hits.filter(h => h[0] >= 0).map(h => h.slice()), out = [];
    while (q.length) {
      q.sort((a, b) => a[1] - b[1]); const [c, d, home] = q.shift(), p = g[c]; if (!p || best.has(c)) continue; best.set(c, 1);
      const pts = 10 * chain * S.dbl + (p.au ? 30 * S.dbl : 0); pl.score += pts; charge(p.t); out.push([p.i, c, +d.toFixed(3), pts, p.t, home ?? -1]); g[c] = null;
      if (p.sp) blastOf(p.sp, c, p.t, d, q, fx);
    }
    for (const m of made) { const p = g[m.c] = piece(S, m.t); p.sp = m.sp; m.i = p.i; }
    steps.push({ k: 'clear', hits: out, fx, made, chain });
  }
  function blastOf(sp, c, t, d, q, fx) {
    if (sp === 'h' || sp === 'v') { fx.push({ f: sp, c, t, d }); for (let k = 0; k < N; k++) { const o = sp === 'h' ? row(c) * N + k : k * N + col(c); q.push([o, d + .05 + Math.abs(sp === 'h' ? k - col(c) : k - row(c)) * .05]); } }
    else if (sp === 'b' || sp === 'B') { const n = sp === 'B' ? 2 : 1; fx.push({ f: 'b', c, t, d, n }); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) q.push([at(row(c) + i, col(c) + j), d + .04 + Math.hypot(i, j) * .045]); }
    else if (sp === 'o') { const tt = topColour(); zap(c, tt, d, q, fx); }
  }
  function zap(c, t, d, q, fx, gap = .06) { const l = []; g.forEach((p, i) => { if (p && p.t === t) l.push(i); }); fx.push({ f: 'o', c, t, d, l, gap }); l.forEach((i, k) => q.push([i, d + .12 + k * gap])); }

  function fall() {
    const mv = [], nw = [];
    for (let c = 0; c < N; c++) { let w = N - 1; for (let r = N - 1; r >= 0; r--) { const p = g[r * N + c]; if (!p) continue; if (w !== r) { g[w * N + c] = p; g[r * N + c] = null; mv.push([p.i, r * N + c, w * N + c]); } w--; } for (let k = 1; w >= 0; w--, k++) { const p = g[w * N + c] = piece(S, ri(S, COLOURS)); if (S.twist === 'gold' && rnd(S) < .09) p.au = 1; if (S.twist === 'bombs' && rnd(S) < .045) p.sp = 'b'; nw.push({ ...p, c: w * N + c, up: k }); } }
    if (mv.length || nw.length) steps.push({ k: 'fall', mv, nw });
  }
  function resolve(moved) {
    fall();
    for (let guard = 0; guard < 40; guard++) {
      const G = groups(g); if (!G.length) break; const hits = [], made = [];
      for (const q of G) { const home = q.sp ? (moved || []).find(m => q.cells.includes(m)) ?? q.cells[q.cells.length >> 1] : -1; q.cells.forEach((c, i) => hits.push([c, q.sp ? 0 : i * .03, home])); if (q.sp) { made.push({ c: home, t: q.sp === 'o' ? -1 : q.t, sp: q.sp }); if (q.sp === 'o' && !S.extra && !boosted) { S.extra = 1; S.left++; steps.push({ k: 'extra' }); } } }
      strike(hits, made); moved = null; chain++; fall();
    }
    if (!moves(S).length) shuffle();
  }
  function shuffle() {
    for (let k = 0; k < 60; k++) { const a = mix(S, g); a.forEach((p, i) => g[i] = p); if (!groups(g).length && moves(S).length) { steps.push({ k: 'mix', g: g.map(p => ({ ...p })) }); return; } }
    deal(S); steps.push({ k: 'mix', g: S.g.map(p => ({ ...p })) });
  }
  function swapTurn() {
    if (S.turn === 1) { S.round++; const [a, b] = S.pl; if (S.round > ROUNDS && (a.score !== b.score || S.round > ROUNDS + 3)) { S.over = { w: a.score === b.score ? ri(S, 2) : a.score > b.score ? 0 : 1, why: 'score' }; steps.push({ k: 'end', ...S.over }); return; } }
    S.turn = 1 - S.turn; const p = S.pl[S.turn]; S.left = MOVES - (p.frost ? 1 : 0); const frozen = p.frost; p.frost = 0; S.extra = 0; S.dbl = 1; steps.push({ k: 'turn', p: S.turn, round: S.round, left: S.left, frozen });
  }

  if (act.k === 'swap') {
    const { a, b } = act; if (!Number.isInteger(a) || !Number.isInteger(b) || !legal(S, a, b)) return null;
    const A = g[a], B = g[b]; g[a] = B; g[b] = A; S.left--; steps.push({ k: 'swap', a, b, left: S.left });
    if (isCombo(A, B)) {
      const fx = [], q = []; const o = A.sp === 'o' ? A : B.sp === 'o' ? B : null, x = o === A ? B : A, sa = A.sp, sb = B.sp;
      if (o && x.sp === 'o') { A.sp = B.sp = null; fx.push({ f: 'all', c: b, d: 0 }); for (let i = 0; i < NN; i++) q.push([i, .1 + Math.hypot(row(i) - row(b), col(i) - col(b)) * .08]); }
      else if (o) { const cell = o === A ? b : a; o.sp = null; if (x.sp) { const sp = x.sp, l = []; g.forEach((p, i) => { if (p.t === x.t && !p.sp) { p.sp = sp === 'b' ? 'b' : ri(S, 2) ? 'h' : 'v'; l.push({ c: i, i: p.i, t: p.t, sp: p.sp, au: p.au }); } }); steps.push({ k: 'set', list: l }); } q.push([cell, 0]); zap(cell, x.t, 0, q, fx, x.sp ? .11 : .06); }
      else { A.sp = B.sp = null; const n = (sa === 'b') + (sb === 'b'); q.push([a, 0], [b, 0]); if (n === 2) blastOf('B', b, A.t, 0, q, fx); else if (n) for (let i = -1; i <= 1; i++) { if (at(row(b) + i, 0) >= 0) blastOf('h', at(row(b) + i, col(b)), A.t, 0, q, fx); if (at(0, col(b) + i) >= 0) blastOf('v', at(row(b), col(b) + i), B.t, 0, q, fx); } else { blastOf('h', b, A.t, 0, q, fx); blastOf('v', b, B.t, 0, q, fx); } }
      strike(q, [], fx);
    }
    resolve([b, a]);
  } else if (act.k === 'boost') {
    const s = act.s, b = BY[pl.ld[s]]; if ((s !== 0 && s !== 1) || pl.ch[s] < b.need) return null;
    pl.ch[s] = 0; boosted = true; const st = { k: 'boost', p: me, s, b: b.id, data: {} }; steps.push(st);
    const x = { S, pl, foe, data: st.data, i: n => ri(S, n), top: topColour, plain: n => mix(S, ALL.filter(c => g[c].t >= 0 && !g[c].sp && !g[c].au)).slice(0, n), strike: l => strike(l), set: l => { steps.push({ k: 'set', list: l.map(([c, o]) => { Object.assign(g[c], o); return { c, i: g[c].i, t: g[c].t, sp: g[c].sp, au: g[c].au }; }) }); } };
    b.run(x); st.left = S.left; st.sc = S.pl.map(p => p.score); boosted = false; resolve();
  } else if (act.k === 'pass') { S.left = 0; } else return null;

  S.seq++; steps.push({ k: 'sync', left: S.left, sc: S.pl.map(p => p.score), ch: S.pl.map(p => p.ch.slice()), dbl: S.dbl });
  if (S.left <= 0) swapTurn();
  return steps;
}

/* what a player may be told: the dice stay on the server */
const view = S => { const { rng, ...v } = S; return JSON.parse(JSON.stringify(v)); };

/* roughly how many seconds the phone needs to play these steps */
const time = steps => steps.reduce((t, s) => t + ({ swap: .2, clear: .65, fall: .5, boost: 1.5, turn: 1.2, mix: 1, extra: .1, set: .3 }[s.k] || 0) + (s.hits ? Math.max(0, ...s.hits.map(h => h[2])) : 0), 0);

/* the computer rival: tries every move on a copy with different dice */
function think(S, skill = .7) {
  const me = S.turn, pl = S.pl[me]; for (const s of [0, 1]) if (pl.ch[s] >= BY[pl.ld[s]].need && !(pl.ld[s] === 'pocket' && S.pl[1 - me].score < 60) && !(pl.ld[s] === 'double' && S.left < 2)) return { k: 'boost', s };
  const src = JSON.stringify(S), l = moves(S).map(([a, b]) => { const T = JSON.parse(src); T.rng = Math.random() * 1e9 | 0; const was = T.pl[me].score, seq = T.pl[me].ch.reduce((x, y) => x + y, 0), left = T.left; apply(T, { k: 'swap', a, b }); return { a, b, v: T.pl[me].score - was + (T.pl[me].ch.reduce((x, y) => x + y, 0) - seq) * 14 + (T.extra > S.extra ? 90 : 0) }; }).sort((x, y) => y.v - x.v);
  if (!l.length) return { k: 'pass' }; const m = Math.random() < skill ? l[0] : l[Math.min(l.length - 1, Math.random() * 6 | 0)]; return { k: 'swap', a: m.a, b: m.b };
}
const Rules = { N, NN, ROUNDS, MOVES, BOOSTERS, BY, newMatch, apply, legal, moves, groups, view, think, time, near, row, col };
if (typeof module !== 'undefined' && module.exports) module.exports = Rules; else root.Rules = Rules;
})(typeof self !== 'undefined' ? self : this);
