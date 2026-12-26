const test = require('node:test'), assert = require('node:assert'), R = require('../public/rules.js');
const mk = (s, ld = ['meteor', 'wave'], tw) => R.newMatch(s, [{ name: 'a', hero: 0, ld }, { name: 'b', hero: 1, ld: ['breath', 'dive'] }], tw);
function sane(S) { assert.equal(S.g.length, 49); for (const p of S.g) assert.ok(p && p.i > 0, 'hole in board'); assert.equal(new Set(S.g.map(p => p.i)).size, 49, 'duplicate piece'); assert.equal(R.groups(S.g).length, 0, 'unresolved match'); assert.ok(R.moves(S).length, 'no moves'); }
/* replays steps the way the phone does and checks it ends on the same board */
function replay(before, steps, after) {
  let g = before.g.map(p => ({ ...p })); const find = i => g.findIndex(p => p && p.i === i);
  for (const s of steps) {
    if (s.k === 'swap') [g[s.a], g[s.b]] = [g[s.b], g[s.a]];
    if (s.k === 'clear') { for (const h of s.hits) { assert.equal(g[h[1]]?.i, h[0]); g[h[1]] = null; } for (const m of s.made) { assert.equal(g[m.c], null); g[m.c] = { i: m.i, t: m.t, sp: m.sp, au: 0 }; } }
    if (s.k === 'set') for (const q of s.list) { const k = find(q.i); assert.equal(k, q.c); Object.assign(g[k], { t: q.t, sp: q.sp, au: q.au }); }
    if (s.k === 'fall') { const h = s.mv.map(([i, f]) => { const p = g[f]; assert.equal(p.i, i); return p; }); s.mv.forEach(([, f]) => g[f] = null); s.mv.forEach(([, , t], k) => g[t] = h[k]); for (const n of s.nw) { assert.equal(g[n.c], null); g[n.c] = { i: n.i, t: n.t, sp: n.sp, au: n.au }; } }
    if (s.k === 'mix') g = s.g.map(p => ({ ...p }));
  }
  assert.deepEqual(g.map(p => [p.i, p.t, p.sp, p.au]), after.g.map(p => [p.i, p.t, p.sp, p.au]));
}
test('500 full matches finish, stay sane, and replay exactly', () => {
  for (let s = 0; s < 500; s++) { const S = mk(s * 7919, [R.BOOSTERS[s % 24].id, R.BOOSTERS[(s * 5 + 3) % 24].id], [null, 'gold', 'fizz', 'bombs'][s % 4]); sane(S); let n = 0;
    while (!S.over) { assert.ok(n++ < 200); const b = JSON.parse(JSON.stringify(S)), p = S.pl[S.turn], l = R.moves(S); let a = { k: 'swap', a: l[n % l.length][0], b: l[n % l.length][1] }; for (const i of [0, 1]) if (p.ch[i] >= R.BY[p.ld[i]].need) a = { k: 'boost', s: i }; const st = R.apply(S, a); assert.ok(st); sane(S); replay(b, st, S); } assert.equal(R.apply(S, { k: 'pass' }), null); }
});
test('every booster works, and is refused until charged', () => { for (const b of R.BOOSTERS) for (let s = 0; s < 40; s++) { const S = mk(s * 31 + 5, [b.id, 'wave']); assert.equal(R.apply(S, { k: 'boost', s: 0 }), null); S.pl[0].ch[0] = b.need; S.pl[1].score = 300; const c = JSON.parse(JSON.stringify(S)), st = R.apply(S, { k: 'boost', s: 0 }); assert.ok(st); assert.equal(S.turn, 0); assert.ok(S.left >= 2); sane(S); replay(c, st, S); } });
test('bad actions are refused and change nothing', () => { const S = mk(9), k = JSON.stringify(S); for (const a of [null, {}, { k: 'swap', a: 0, b: 48 }, { k: 'swap', a: -1, b: 0 }, { k: 'swap', a: 'x', b: 1 }, { k: 'swap', a: 6, b: 7 }, { k: 'boost', s: 5 }, { k: 'boost', s: '0' }, { k: 'nope' }]) assert.equal(R.apply(S, a), null); assert.equal(JSON.stringify(S), k); });
test('the dice are not in the view sent to players', () => assert.equal(R.view(mk(3)).rng, undefined));
