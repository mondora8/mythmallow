/* Scenes, layout, the board on screen, and playing back the steps the rules return. */
const $ = id => document.getElementById(id), cv = $('cv'), g2 = cv.getContext('2d', { alpha: false });
const N = Rules.N, TURN = 20;
let W, H, D, L, scene = 'home', bg, boardSpr, time = 0, wide = false, last = 0, cap = 2, slow = 0, seen = 0;
loadSave(); SND.voice = SND.on;
try { const s = JSON.parse(localStorage.getItem('mythmallow.audio') || '{}'); SND.music = s.music !== false; SND.voice = s.voice !== false; } catch (e) { }

/* ---- tweens: every wait runs on the frame clock, so leaving a match simply drops them ---- */
let tws = [];
const ease = { out: k => 1 - (1 - k) ** 3, in: k => k * k, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 };
const tw = (o, to, d, e = ease.out, delay = 0) => new Promise(res => tws.push({ o, to, d, e, t: -delay, from: null, res }));
const wait = d => tw({}, {}, d);
function stepTweens(dt) { const l = tws; tws = []; const keep = [], done = []; for (const w of l) { w.t += dt; if (w.t < 0) { keep.push(w); continue; } if (!w.from) { w.from = {}; for (const k in w.to) w.from[k] = w.o[k]; } const k = Math.min(1, w.t / w.d), e = k >= 1 ? 1 : w.e(k); for (const p in w.to) w.o[p] = w.from[p] + (w.to[p] - w.from[p]) * e; (k >= 1 ? done : keep).push(w); } tws = keep.concat(tws); done.forEach(w => w.res()); }

/* ---- layout ---- */
function layout() {
  W = innerWidth; H = innerHeight; D = Math.min(cap, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D;
  wide = W >= 860 && W > H * 1.1; document.body.classList.toggle('wide', wide);
  const pad = 12, top = 96, bot = wide ? 100 : 96; let cell, bx, by, ch, ref;
  if (wide) { cell = Math.min((H - top - bot - pad * 2) / N, W * .46 / N); bx = (W - cell * N) / 2; by = top + pad + (H - top - bot - pad * 2 - cell * N) / 2; const side = bx - pad, s = Math.min(side / 290, (H - 330) / 320); ch = [[side / 2, H - 60, s], [W - side / 2, H - 60, s]]; ref = [side * .5, Math.max(250, H - 60 - 340 * s), Math.min(.5, side / 420)]; }
  else { cell = Math.min((W - pad * 2 - 10) / N, (H - top - bot - pad * 2 - Math.max(104, H * .2)) / N, 88); bx = (W - cell * N) / 2; by = H - bot - pad - cell * N; const base = by - pad + 6, room = base - top + 8, s = Math.min(room / 330, W / 2 / 285, 1.15), o = Math.max(185 * s, W * .28); ch = [[W / 2 - o, base, s], [W / 2 + o, base, s]]; ref = [W / 2, base - 48 * s, s * .62]; }
  L = { cell, bx, by, ch, pad, ref, hz: wide ? .74 : .42 }; bakeGems(cell * D * 1.04); repaint(); placeSay();
}
function repaint() {
  const A = ARENA[arenaNow()], z = Math.min(D, 1.5); bg = mk(W * z, H * z, c => { c.scale(z, z); paintArena(c, W, H, arenaNow(), scene === 'home' ? .7 : L.hz); });
  const p = L.pad + 22, w = L.cell * N + p * 2; boardSpr = mk(w * D, w * D, c => { c.scale(D, D); c.translate(p, p); paintBoard(c, N, L.cell, L.pad, A); }); boardSpr.o = p; boardSpr.w = w;
}
const arenaNow = () => M && M.arena !== undefined ? M.arena : save.arena;

/* ---- the match on screen ----
   M.S is the state (without dice when online). grid holds what is drawn. side() puts "you" on the left. */
let M = null, grid = [], sel = null, drag = null, busy = true, cur = null, idleT = 0, popN = 0;
const actors = [...CAST, REF].map(h => new Actor(h)), zazz = actors[6];
let left = null, right = null;
const px = c => L.bx + (c % N + .5) * L.cell, py = c => L.by + ((c / N | 0) + .5) * L.cell, gx = c => L.bx + (c + .5) * L.cell, gy = r => L.by + (r + .5) * L.cell;
const T = (p, c) => ({ i: p.i, t: p.t, sp: p.sp, au: p.au, x: c % N, y: c / N | 0, s: 1, sx: 1, sy: 1, r: 0, w: 0 });
const side = p => M.seat ? 1 - p : p, act = p => side(p) ? right : left;
const human = p => M.mode === 'duo' || p === M.seat, myTurn = () => M && !M.S.over && human(M.S.turn);
const mid = e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const scoreEl = p => $('s' + side(p)).querySelector('.sc');
const GURL = [], gemUrl = t => GURL[t] || (GURL[t] = mk(48, 48, c => { c.scale(48 / 108, 48 / 108); c.translate(54, 54); drawGem(c, t); }).toDataURL());
/* which player's boosters the big buttons show */
const barP = () => M.mode === 'duo' ? M.turn : M.seat;

function addScore(p, n) { M.disp[p] += n; const e = scoreEl(p); e.textContent = M.disp[p].toLocaleString('en'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }
function setScores(sc) { M.disp = sc.slice(); sc.forEach((n, p) => scoreEl(p).textContent = n.toLocaleString('en')); }
function charge(p, t) { const pl = M.S0.pl[p], k = M.S.twist === 'fizz' ? 2 : 1; pl.ld.forEach((b, s) => { const B = Rules.BY[b]; if (B.t !== t || M.ch[p][s] >= B.need) return; M.ch[p][s] = Math.min(B.need, M.ch[p][s] + k); if (M.ch[p][s] >= B.need) { sfx.make(); if (barP() === p) { const [x, y] = mid($('match').querySelectorAll('.boost')[s]); ring(x, y, '#ffe26a', 70); sparks(x, y, '#ffe26a', 40, 10, 6); } } }); }
function hud() {
  if (!M) return; M.S0.pl.forEach((p, i) => { const e = $('s' + side(i)); e.classList.toggle('on', M.turn === i); e.querySelectorAll('.mt s').forEach((s, k) => { const B = Rules.BY[p.ld[k]]; s.style.width = M.ch[i][k] / B.need * 100 + '%'; s.style.background = GEM[B.t].c[1]; }); });
  $('rnd').textContent = M.round > Rules.ROUNDS ? 'Tie-break' : `Round ${M.round}/${Rules.ROUNDS}`; const m = Math.max(2, M.left); if ($('pips').childElementCount !== m) $('pips').innerHTML = '<i></i>'.repeat(m); [...$('pips').children].forEach((e, i) => e.classList.toggle('on', i < M.left));
  const p = barP(), pl = M.S0.pl[p]; document.querySelectorAll('.boost').forEach((e, s) => { const B = Rules.BY[pl.ld[s]], n = M.ch[p][s], ok = n >= B.need; if (e.dataset.b !== B.id) { e.dataset.b = B.id; badge(e.querySelector('canvas'), B.id); } e.style.setProperty('--k', n / B.need); e.style.setProperty('--c', GEM[B.t].c[1] === '#fff0f6' ? '#ff9cc4' : GEM[B.t].c[1]); e.classList.toggle('ready', ok); e.classList.toggle('foe', M.turn !== p); e.setAttribute('aria-label', `${B.name}, ${n} of ${B.need} ${GEM[B.t].name}`); const h = `${B.name}<small>${ok ? 'Tap!' : `<img alt="" src="${gemUrl(B.t)}">${n}/${B.need}`}</small>`; if (e.dataset.h !== h) { e.dataset.h = h; e.querySelector('span').innerHTML = h; } });
}

/* ---- playing back steps ---- */
async function play(steps, S) {
  const m = M; busy = true; sel = null; popN = 0; M.clock = null; let gain = 0, cas = 0, me = m.turn;
  for (let k = 0; k < steps.length; k++) {
    const s = steps[k]; if (M !== m) return;
    if (s.k === 'swap') { const A = grid[s.a], B = grid[s.b]; sfx.swap(); A.top = 1; m.left = s.left; hud(); await Promise.all([tw(A, { x: s.b % N, y: s.b / N | 0 }, .17, ease.back), tw(B, { x: s.a % N, y: s.a / N | 0 }, .17, ease.back)]); A.top = 0; grid[s.a] = B; grid[s.b] = A; }
    else if (s.k === 'boost') { const n = steps[k + 1], isSet = n && n.k === 'set', c1 = steps.find((q, i) => i > k && q.k === 'clear'); m.ch[s.p][s.s] = 0; hud(); await boostFx(s, isSet ? n.list : [], c1 ? c1.hits : []); if (M !== m) return; if (s.left !== undefined) m.left = s.left; if (s.b === 'bubble') m.ch[1 - s.p] = [0, 0]; if (s.b === 'pocket') { addScore(s.p, s.data.n); addScore(1 - s.p, -s.data.n); } hud(); }
    else if (s.k === 'set') { for (const q of s.list) { const t = grid[q.c]; Object.assign(t, { t: q.t, sp: q.sp, au: q.au }); t.s = .4; tw(t, { s: 1 }, .28, ease.back); if (steps[k - 1].k !== 'boost') glowAt(px(q.c), py(q.c), '#ffe26a', L.cell); } await wait(.26); }
    else if (s.k === 'clear') { cas++; gain += s.hits.reduce((a, h) => a + h[3], 0); await clear(s, me); if (cas >= 2 && steps[0].k !== 'boost' || cas >= 3) praise(cas); }
    else if (s.k === 'fall') await fall(s);
    else if (s.k === 'mix') { say('mix'); comic('Shuffle!', W / 2, gy(3), 58, ['#fff', '#9fe4ff'], 1.2); const by = new Map(grid.map(t => [t.i, t])); await Promise.all(grid.map(t => tw(t, { x: 3, y: 3, s: .2, r: 4 }, .35, ease.in, R(.1)))); grid = s.g.map((p, c) => { const t = by.get(p.i) || T(p, c); t.t = p.t; t.sp = p.sp; t.au = p.au; t.r = 0; t.x = t.y = 3; t.s = .2; tw(t, { x: c % N, y: c / N | 0, s: 1 }, .4, ease.back, R(.1)); return t; }); await wait(.5); }
    else if (s.k === 'extra') { m.left++; hud(); say('extra'); comic('Extra move!', W / 2, gy(1.500), Math.min(52, W * .125), ['#d2ff7a', '#3fc43c'], 1.4); }
    else if (s.k === 'sync') { await wait(gain ? .42 : .05); if (M !== m) return; m.left = s.left; m.ch = s.ch.map(c => c.slice()); m.dbl = s.dbl; setScores(s.sc); hud(); await react(me, gain); if (M !== m) return; }
    else if (s.k === 'turn') { m.S = S; await startTurn(s); }
    else if (s.k === 'end') { m.S = S; return finish(s); }
  }
  if (M !== m) return; m.S = S; if (!S.over) ready();
}
async function clear(s, me) {
  let end = 0; for (const f of s.fx) { const go = () => fxOf(f); f.d ? later(f.d, go) : go(); end = Math.max(end, f.d + (f.f === 'b' ? .3 : .25)); }
  const el = scoreEl(me), total = s.hits.reduce((a, h) => a + h[3], 0), big = s.hits.length > 14;
  if (s.chain > 1 || !s.fx.length) { const g = s.hits[s.hits.length >> 1]; comic('+' + total, clamp(px(g[1]), 50, W - 50), py(g[1]), L.cell * .52, ['#fff', GEM[Math.max(0, g[4])].c[0]], .8, 0); }
  s.hits.forEach((h, n) => { const [i, c, d, pts, t, home] = h, v = grid[c]; if (!v) return; grid[c] = null; dying.push(v); end = Math.max(end, d + .16);
    (async () => {
      if (d) await wait(d); const x = px(c), y = py(c); sfx.pop(popN++);
      if (t >= 0) { if (home >= 0) glowAt(x, y, GEM[t].c[1], L.cell * .8); else pop(x, y, t, L.cell * (big ? .8 : 1)); if (v.au) { comic('+30', x, y, 24, ['#fff', '#ffcf1a'], .7); sfx.coin(n); }
        orbTo(x, y, () => mid(el), t, L.cell, n % 6 * .015, () => { if (M) { addScore(me, pts); } }, .46); if (boosting < 0) { const pl = M && M.S0.pl[me]; if (pl) pl.ld.forEach((b, q) => { if (Rules.BY[b].t === t && M.ch[me][q] < Rules.BY[b].need) { const b0 = barP() === me ? document.querySelectorAll('.boost')[q] : $('s' + side(me)).querySelectorAll('.mt i')[q]; orbTo(x, y, () => mid(b0), t, L.cell, .05, null, .58); } }); if (M) { charge(me, t); hud(); } } } else addScore(me, pts);
      if (home >= 0 && home !== c) await tw(v, { x: home % N, y: home / N | 0, s: .7 }, .15, ease.in); else { v.w = 1; await tw(v, { s: 1.24, sx: 1.08, sy: .92 }, .06); await tw(v, { s: 0 }, .11, ease.in); }
      dying.splice(dying.indexOf(v), 1);
    })();
  });
  await wait(end); for (const m of s.made) { const t = grid[m.c] = T({ i: m.i, t: m.t, sp: m.sp, au: 0 }, m.c), x = px(m.c), y = py(m.c); sfx.make(); glowAt(x, y, '#fff39a', L.cell * 1.7, .5); ring(x, y, '#ffe26a', L.cell); sparks(x, y, '#ffe26a', L.cell, 9, 8); t.s = .3; tw(t, { s: 1.3 }, .12).then(() => tw(t, { s: 1 }, .14, ease.back)); } if (s.made.length) await wait(.12);
  boosting = -1;
}
let dying = [], boosting = -1;
function fxOf(f) {
  const x = px(f.c), y = py(f.c), u = L.cell;
  if (f.f === 'h' || f.f === 'v') { sfx.rocket(); const v = f.f === 'v'; for (const s of [-1, 1]) rocketFly(x, y, v ? 0 : s, v ? s : 0, u * (N + 1), Math.max(0, f.t), u, .5); glowAt(x, y, '#ffe26a', u * 1.8); shake(5); }
  else if (f.f === 'b') { sfx.boom(); boom(x, y, u * (f.n + .7), u, f.n > 1 ? 'Ka-boom!' : 'Boom!'); flashFX('#ffb01f', .4, .3); }
  else if (f.f === 'o') { f.l.forEach((c, k) => { bolt(x, y, px(c), py(c), u * .8, GEM[f.t].c[0], k * f.gap); if (k % 2 === 0) later(k * f.gap, sfx.zap); }); flashFX('#dcc2ff', .5); shake(6); }
  else if (f.f === 'all') { sfx.boom(); sfx.rain(); comic('Mythical!', W / 2, gy(3), Math.min(90, W * .17), ['#fff', '#ff9cc4'], 1.4); flashFX('#fff', .9, .7); RAIN.forEach((c, i) => ring(x, y, c, u * (3 + i), .8, 26, i * .07)); }
}
async function boostFx(s, set, hits) {
  const B = Rules.BY[s.b], [cx, cy, cs] = L.ch[side(s.p)], from = [cx, cy - 190 * cs], me = act(s.p); boosting = s.p; me.play('cast', 1.6); act(1 - s.p).play('shock', 1.4); say('boost'); flashFX(GEM[B.t].c[1], .55, .5); sfx.make();
  /* a quick banner with the badge */
  add(1.05, (c, k) => { const y = gy(1), q = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1, h = L.cell * 1.5 * q; c.fillStyle = INK; c.fillRect(-20, y - h / 2 - 5, W + 40, h + 10); c.fillStyle = vgrad(c, y - h / 2, y + h / 2, ...(B.t === 5 ? ['#ff9cc4', '#d85a92'] : GEM[B.t].c.slice(1))); c.fillRect(-20, y - h / 2, W + 40, h); c.globalAlpha = .25; c.fillStyle = '#fff'; for (let i = -1; i < 12; i++) { const X = i * 90 + time * 260 % 90; c.beginPath(); c.moveTo(X, y + h / 2); c.lineTo(X + 34, y + h / 2); c.lineTo(X + 64, y - h / 2); c.lineTo(X + 30, y - h / 2); c.fill(); } c.globalAlpha = 1; if (q < .9) return; const z = Math.min(34, W * .075); c.save(); c.translate(W / 2 - z * 5, y); c.rotate(sin(k * 20) * .12); c.scale(L.cell / 80, L.cell / 80); BADGE[s.b](c); c.restore(); wordAt(c, B.name, W / 2 + z * .8, y + 2, z, '#fff'); }, { top: 1 });
  sparks(from[0], from[1], '#ffe26a', L.cell, 14, 12); await wait(.75); if (!M) return;
  const foe = L.ch[1 - side(s.p)], lead = CASTFX[s.b]({ x: px, y: py, gx, gy, u: L.cell, d: s.data, set, hits, from, foe: [foe[0], foe[1] - 140 * foe[2]], myScore: mid(scoreEl(s.p)), foeScore: mid(scoreEl(1 - s.p)) }); await wait(lead); if (!hits.length || set.length) boosting = -1; if (hits.length && s.b === 'bouquet') boosting = s.p;
}
async function fall(s) {
  boosting = -1; const go = []; const mv = s.mv.map(([i, f, t]) => { const v = grid[f]; return [v, f, t]; }); mv.forEach(([, f]) => grid[f] = null); mv.forEach(([v, f, t]) => { grid[t] = v; go.push([v, t, (t - f) / N]); }); for (const n of s.nw) { const v = grid[n.c] = T(n, n.c); v.y = -1.2 - n.up * 1.05; go.push([v, n.c, (n.c / N | 0) - v.y]); } let land = 0;
  await Promise.all(go.map(async ([t, c, d]) => { const r = c / N | 0, q = .13 + Math.sqrt(d) * .1; t.sx = .93; t.sy = 1.08; await tw(t, { y: r }, q, ease.in, t.x * .014); if (land++ % 6 === 0) sfx.land(); tw(t, { sy: .8, sx: 1.16 }, .05).then(() => tw(t, { sy: 1.08, sx: .95 }, .07)).then(() => tw(t, { sy: 1, sx: 1 }, .09)); await tw(t, { y: r - Math.min(.15, d * .05) }, .06); await tw(t, { y: r }, .06, ease.in); }));
}
const WORDS = ['', '', 'Sweet!', 'Toasty!', 'Magical!', 'Legendary!', 'Mythical!'];
function praise(n) { comic(WORDS[Math.min(n, 6)], W / 2, gy(2.400), Math.min(80, W * .1 + n * 7), [['#fff', '#ffd0a8'], ['#fff', '#9fe4ff'], ['#fff6a0', '#ff8a1a']][n % 3], .95); if (n > 3) flashFX(RAIN[n % 6], .35); }
async function react(p, gain) { if (M.dbl > 1 && gain) gain /= 2; if (gain >= 260) { act(p).play(gain > 480 ? 'dance' : 'celebrate', 1.8); act(1 - p).play('sad', 1.8); say(gain > 480 ? 'huge' : 'combo'); if (gain > 480) confetti(W, H, 50); botEmote(1 - p, 'shock', .35); botEmote(p, 'laugh', .3); await wait(.45); } else if (gain >= 130) act(p).play('laugh', 1.1); }

/* ---- turns ---- */
async function startTurn(s) {
  const m = M; m.turn = s.p; m.left = s.left; m.round = s.round; m.dbl = 1; emos(false); sfx.turn(); hud(); act(s.p).loop('idle'); act(s.p).play('jump', 1.1); act(1 - s.p).loop('think');
  const nm = m.S.pl[s.p].name, first = s.p === 0; if (s.frozen) say('ice'); else if (first && s.round === Rules.ROUNDS) say('last'); else if (first && s.round > Rules.ROUNDS) say('tie'); else if (Math.random() < .45 || m.mode === 'duo') say(human(s.p) && m.mode !== 'duo' ? 'you' : 'foe', { n: nm });
  comic(m.mode === 'duo' ? `${nm}, go!` : human(s.p) ? 'Your turn!' : `${nm}'s turn`, W / 2, gy(2.500), Math.min(62, W * .125), side(s.p) ? ['#fff', '#ffb09a'] : ['#fff', '#a5e6ff'], 1, 0); await wait(.75);
}
function ready() { const m = M; m.clock = TURN; m.low = 0; m.sent = 0; idleT = 0; if (human(m.S.turn)) { busy = false; } else if (m.mode !== 'online') rival(); }
async function rival() {
  const m = M, S = m.S; await wait(R(.55, 1.1)); if (M !== m) return; const a = Rules.think(S, m.skill);
  if (a.k === 'swap') { sel = a.a; sfx.tap(); await wait(.38); if (M !== m) return; sel = null; } doAct(a);
}
function doAct(a) { const m = M; if (!m) return; if (m.mode === 'online') { if (m.sent) return; m.sent = 1; busy = true; m.clock = null; Net.send({ t: 'act', m: m.id, seq: m.S.seq, a }); return; } const st = Rules.apply(m.S, a); if (st) play(st, m.S); }
async function trySwap(a, b) {
  sel = null; if (!Rules.near(a, b)) return; if (Rules.legal(M.S, a, b)) return doAct({ k: 'swap', a, b });
  const A = grid[a], B = grid[b], m = M; busy = true; sfx.swap(); const go = (p, q) => Promise.all([tw(A, { x: p % N, y: p / N | 0 }, .14), tw(B, { x: q % N, y: q / N | 0 }, .14)]); await go(b, a); sfx.bad(); await go(a, b); if (M === m && m.clock !== null) busy = false;
}
function useBoost(s) { if (!M || busy || !myTurn()) { sfx.bad(); return; } const p = M.S.turn, B = Rules.BY[M.S.pl[p].ld[s]]; if (M.S.pl[p].ch[s] < B.need) { sfx.bad(); toast(`${B.name}: ${B.text} Match ${B.need - M.S.pl[p].ch[s]} more ${GEM[B.t].name}.`); return; } doAct({ k: 'boost', s }); }

/* ---- starting and finishing ----
   o: {mode, foe:{name, hero, ld, win}, skill, twist, S, seat, id, info} */
async function startMatch(o) {
  closeModal(); hush(); const me = { name: save.name, hero: save.me, ld: save.ld, win: vicOf(save.me) }, pls = o.info || [me, o.foe], S = o.S || Rules.newMatch(Math.random() * 1e9 | 0, pls, o.twist || null), seat = o.seat || 0;
  M = null; dying = []; boosting = -1; left = actors[pls[seat].hero]; right = pls[1 - seat].hero === pls[seat].hero ? new Actor(CAST[pls[1 - seat].hero]) : actors[pls[1 - seat].hero];
  show('match', true); const m = M = { mode: o.mode, seat, S, S0: S, pls, id: o.id, skill: o.skill ?? .6, arena: o.arena ?? save.arena, opt: o, turn: S.turn, left: S.left, round: S.round, ch: S.pl.map(p => p.ch.slice()), disp: S.pl.map(p => p.score), dbl: 1, clock: null, vs: 0, again: 0, dl: 0 };
  scene = document.body.dataset.scene = 'vs'; tws = []; repaint(); left.loop('idle'); right.loop('idle'); left.play('celebrate', 2.4); right.play('cast', 2.4); sfx.make(); grid = S.g.map((p, c) => T(p, c));
  tw(m, { vs: 1 }, .45, ease.back); wait(.26).then(() => { sfx.boom(); shake(10); flashFX('#fff', .8, .4); }); await wait(o.resume ? .6 : 1.9); if (M !== m) return;
  scene = document.body.dataset.scene = 'match'; repaint(); pls.forEach((p, i) => { const e = $('s' + side(i)); portrait(e.querySelector('canvas'), CAST[p.hero]); e.querySelector('.nm').textContent = m.mode !== 'duo' && i === seat ? 'You' : p.name; }); emoteIcons(pls[seat].hero); setScores(m.disp); hud(); layout(); say('start'); sfx.whistle();
  grid.forEach((t, c) => { const r = t.y; t.y = r - 9; tw(t, { y: r }, .5, ease.out, (6 - r) * .05 + t.x * .025); }); await wait(.95); if (M !== m) return; await startTurn({ p: S.turn, left: S.left, round: S.round }); if (M !== m) return; m.live = 1; if (m.q && m.q.length) pump(); else ready();
}
/* online updates wait in line behind the animation */
async function pump() { const m = M; if (!m || m.run || !m.live) return; m.run = 1; while (M === m && m.q && m.q.length) { const u = m.q.shift(); await play(u.steps, u.S); } if (M === m) m.run = 0; }

async function finish(end) {
  const m = M, S = m.S, me = m.seat, won = m.mode === 'duo' ? true : end.w === me, champ = end.w, a = S.pl[me], b = S.pl[1 - me]; busy = true; m.clock = null; emos(false); comic('Finished!', W / 2, gy(3), Math.min(84, W * .16), ['#fff6a0', '#ff8a1a'], 1.3); sfx.whistle(); flashFX('#fff', .6); await wait(1.15); if (M !== m) return;
  const loot = []; save.games++; if (won) save.best = Math.max(save.best, a.score);
  if (m.mode !== 'duo') {
    const cups = m.mode === 'online' ? 0 : won ? 28 : -Math.min(save.cups, 12), was = tier(save.cups).i; let coins = won ? 60 : 20; if (won) save.wins++; save.cups += cups; save.coins += coins; loot.push(`+${coins} coins`); if (cups) loot.push(`${cups > 0 ? '+' + cups : '−' + -cups} trophies`); if (m.mode === 'online') loot.push(won ? '+25 rating' : 'Rating −15'); if (won && save.wins % 2 === 0) { save.packs++; loot.push('Sticker pack!'); } if (tier(save.cups).i > was) loot.push(`${tier(save.cups).name} league!`);
    if (m.mode === 'event') { const n = Math.max(1, a.score / 60 | 0) + (won ? 10 : 0); event(); save.ev.pts += n; loot.push(`+${n} event points`); }
    if (m.mode === 'cup') { const p = cupResult(won); loot.push(won ? (save.cup.done === 2 ? `Champion! +${p} coins, 3 packs` : `Through! +${p} coins`) : 'Knocked out'); }
  } else { const k = m.pls[1].name, d = save.duo[k] || (save.duo[k] = [0, 0]); d[champ]++; loot.push(`${save.name} ${d[0]} : ${d[1]} ${k}`); }
  store(); m.won = won; m.champ = side(champ); scene = 'result'; document.body.dataset.scene = 'result'; repaint(); FX.list = [];
  $('resT').textContent = m.mode === 'duo' ? `${m.pls[champ].name} wins!` : end.why === 'away' ? (won ? 'Rival left!' : 'Timed out') : won ? 'You win!' : a.score > b.score * .85 ? 'So close!' : 'Good try!'; $('rn0').textContent = m.mode === 'duo' ? a.name : 'You'; $('rn1').textContent = b.name; $('loot').innerHTML = loot.map((t, i) => `<span style="--i:${i}"></span>`).join(''); [...$('loot').children].forEach((e, i) => e.textContent = loot[i]); $('again').textContent = m.mode === 'cup' ? 'Bracket' : m.mode === 'online' ? 'Find another' : 'Play again';
  (m.champ ? right : left).loop(m.pls[champ].win || 'dance'); (m.champ ? left : right).loop('sad'); (won ? sfx.win : sfx.lose)(); say(m.mode === 'duo' ? 'duo' : won ? 'win' : 'lose', { n: m.pls[champ].name }); confetti(W, H, won ? 140 : 40); m.count = { a: 0, b: 0 }; tw(m.count, { a: a.score, b: b.score }, 1.3); coinsUI();
}

/* ---- referee, reactions ---- */
let sayT = 0, sayAt = 0;
function placeSay() { const [x, y, s] = L.ref; $('say').style.left = clamp(x, 120, W - 120) + 'px'; $('say').style.top = Math.max(142, y - 256 * s) + 'px'; }
function say(k, v = {}) { const t = pick(LINES[k]).replace('{n}', v.n || ''), pri = ['start', 'last', 'tie', 'win', 'lose', 'duo', 'extra', 'ice', 'mix', 'late']; if (time - sayAt < 2.400 && !pri.includes(k)) return; sayAt = time; const e = $('say'); e.textContent = t; e.classList.add('on'); sayT = 2.300; zazz.play({ combo: 'laugh', huge: 'shock', win: 'celebrate', lose: 'love', start: 'cast', last: 'cast', extra: 'celebrate', boost: 'shock', late: 'angry', low: 'shock' }[k] || 'laugh', 1.7); if (SND.voice && window.speechSynthesis) speak(t); else sfx.babble(Math.min(7, t.length / 6 | 0)); }
const emoCv = {}; const emoSprite = (h, a) => emoCv[h + a] || (emoCv[h + a] = mk(160, 160, (c, v) => portrait(v, CAST[h], a, ANIMS[a].d * (a === 'shock' ? .4 : .3))));
function emoteIcons(h) { $('emos').innerHTML = ''; for (const [a, n] of EMOTES) { const b = document.createElement('button'); b.setAttribute('aria-label', n); const v = document.createElement('canvas'); v.width = v.height = 132; v.getContext('2d').drawImage(emoSprite(h, a), 0, 0, 132, 132); b.append(v); b.onclick = () => { emos(false); if (!M || M.emoAt > time - 1.2) return; M.emoAt = time; const p = M.mode === 'duo' ? M.S.turn : M.seat; emote(p, a); if (M.mode === 'online') Net.send({ t: 'emote', m: M.id, e: a }); else if (M.mode !== 'duo') { const back = { laugh: 'angry', celebrate: 'sad', love: 'love', shock: 'laugh', angry: 'laugh', sad: 'love' }[a]; botEmote(1 - M.seat, back, .75, R(.7, 1.3)); } }; $('emos').append(b); } }
const emos = v => { $('emos').hidden = !v; $('emoBtn').setAttribute('aria-expanded', v); };
function botEmote(p, a, chance, d = R(.3, .8)) { if (!M || M.mode === 'online' || human(p) || Math.random() > chance) return; const m = M; wait(d).then(() => { if (M === m && scene === 'match') emote(p, a); }); }
function emote(p, a) { const [x, y, s] = L.ch[side(p)], h = M.pls[p].hero, sp = emoSprite(h, a), z = clamp(L.cell * 1.7, 64, 110), X = clamp(x, z * .8, W - z * .8), Y = Math.max(150, y - 250 * s); sfx.babble(3, side(p) ? .8 : 1.2); act(p).play(a, 1.8); add(1.8, (c, k) => { const q = k < .12 ? k / .12 * 1.2 : k < .2 ? 1.2 - (k - .12) * 2.5 : k > .85 ? (1 - k) / .15 : 1; c.translate(X, Y - k * 26); c.rotate(sin(k * 24) * .09); c.scale(q, q); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, z * .62, 0, TAU); c.fill(); c.fillStyle = side(p) ? '#ffb09a' : '#a5e6ff'; c.beginPath(); c.arc(0, 0, z * .56, 0, TAU); c.fill(); c.drawImage(sp, -z / 2, -z / 2, z, z); }, { top: 1 }); const col = { love: '#ff3d6e', angry: '#ff4a1f', sad: '#6fd0ff', shock: '#fff' }[a] || '#ffe26a'; for (let i = 0; i < 9; i++) add(R(.7, 1.3), (c, k, dt, e) => { phys(e, dt); c.translate(e.x, e.y); c.scale(.32 * (1 - k * .6), .32 * (1 - k * .6)); const q = a === 'love' ? HEART : a === 'sad' ? GEM[3].p : STAR; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 16; c.stroke(q); c.fillStyle = col; c.fill(q); }, bit(X, Y, 190, { up: 90, g: 260, delay: .1 })); }

/* ---- drawing ---- */
function drawTile(c, t) {
  if (!t || t.s <= 0) return; const u = L.cell, k = u * 1.04, s = SPR[t.sp === 'o' ? 'r' + (time * 7 | 0) % 12 : (t.sp || 'g') + t.t]; if (!s) return;
  let sx = t.s * t.sx, sy = t.s * t.sy, rot = t.r; const on = sel !== null && grid[sel] === t; if (t.sp) { const b = sin(time * 6 + t.x + t.y) * .05; sx *= 1.03 + b; sy *= 1.03 - b; } if (on) { const b = sin(time * 10) * .07; sx *= 1.08 + b; sy *= 1.08 - b; } if (t.hint) rot += sin(time * 14) * .13;
  c.save(); c.translate(gx(t.x), gy(t.y) + (1 - t.sy) * u * .4); if (t.au) { const z = k * t.s * .98; c.drawImage(SPR.au, -z / 2, -z / 2, z, z); sx *= .74; sy *= .74; } else if (t.sp) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .4 + sin(time * 5 + t.x) * .15; const q = u * .72; c.drawImage(glow(t.t < 0 ? '#ff8ad8' : GEM[t.t].c[1]), -q, -q, q * 2, q * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (rot) c.rotate(rot); c.scale(sx, sy); c.drawImage(s, -k / 2, -k / 2, k, k); if (t.w && SPR['w' + t.t]) { c.globalAlpha = .75; c.drawImage(SPR['w' + t.t], -k / 2, -k / 2, k, k); } c.restore();
}
function drawBoard(c) {
  const u = L.cell, w = u * N, o = boardSpr.o; c.drawImage(boardSpr, L.bx - o, L.by - o, boardSpr.w, boardSpr.w);
  if (M.turn !== undefined) { c.save(); c.globalAlpha = .5 + sin(time * 5) * .25; c.strokeStyle = M.dbl > 1 ? RAIN[(time * 8 | 0) % 6] : side(M.turn) ? '#ff8a6e' : '#8fd4ff'; c.lineWidth = 5; c.stroke(rr(L.bx - L.pad + 1, L.by - L.pad + 1, w + L.pad * 2 - 2, w + L.pad * 2 - 2, 26)); c.restore(); }
  c.save(); c.beginPath(); c.rect(L.bx - 4, L.by - 4, w + 8, w + 8); c.clip(); const box = (k, col, dash) => { c.strokeStyle = col; c.lineWidth = 4; if (dash) c.setLineDash([8, 6]); c.stroke(rr(L.bx + k % N * u + 3, L.by + (k / N | 0) * u + 3, u - 6, u - 6, 12)); c.setLineDash([]); };
  if (sel !== null) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(rr(L.bx + sel % N * u + 2, L.by + (sel / N | 0) * u + 2, u - 4, u - 4, 12)); box(sel, '#ffe26a'); } if (cur !== null) box(cur, '#fff', 1);
  let top = null; for (let k = grid.length - 1; k >= 0; k--) { const t = grid[k]; if (t && t.top) top = t; else drawTile(c, t); } for (const t of dying) drawTile(c, t); if (top) drawTile(c, top); c.restore();
}
function podium(c, x, y, s, col) { for (const [w, h, d] of [[128, 26, 20], [104, 22, 0]]) { c.save(); c.translate(x, y); c.scale(s, s); form(c, POD[w] || (POD[w] = P(`M${-w},${d} a${w},${h} 0 0 1 ${w * 2},0 v18 a${w},${h} 0 0 1 ${-w * 2},0Z`)), col, d - h, d + 30, 6, 0); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(0, d, w - 8, h - 5, 0, 0, TAU); c.fill(); c.restore(); } } const POD = {};
function drawVs(c) {
  const k = M.vs, s = Math.min(W / 2 / 215, H * .5 / 330, 1.7), tilt = (W > H ? .16 : .1) * H, off = (1 - k) * W, nm = [M.pls[M.seat], M.pls[1 - M.seat]];
  for (const [i, col] of [[0, ['#9fe4ff', '#2b8cff', '#1b3cb8']], [1, ['#ffc09a', '#f9553f', '#a3164a']]]) { c.save(); c.translate(i ? off : -off, 0); const p = new Path2D(), e = i ? W + 20 : -20; p.moveTo(e, -20); p.lineTo(W / 2 + tilt, -20); p.lineTo(W / 2 - tilt, H + 20); p.lineTo(e, H + 20); p.closePath(); c.fillStyle = vgrad(c, 0, H, ...col); c.fill(p); c.save(); c.clip(p); c.globalAlpha = .16; c.fillStyle = '#fff'; const X = i ? W * .76 : W * .24, Y = H * .5; for (let q = 0; q < 12; q++) { const A = q / 12 * TAU + time * .4 * (i ? -1 : 1); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + cos(A) * W * 2, Y + sin(A) * W * 2); c.lineTo(X + cos(A + .26) * W * 2, Y + sin(A + .26) * W * 2); c.fill(); } c.restore(); c.strokeStyle = INK; c.lineWidth = 14; c.stroke(p); const x = i ? W * .745 : W * .255, y = H * (W > H ? .78 : i ? .8 : .46), a = i ? right : left; a.draw(c, x, y, s, i ? -1 : 1); const z = clamp(W * .075, 24, 54); wordAt(c, nm[i].name, i || W > H ? x : W * .22, y + 26 * s + z * .7, z, '#fff'); wordAt(c, a.h.kind, i || W > H ? x : W * .22, y + 26 * s + z * 1.75, clamp(W * .038, 14, 24), '#fff6b8'); c.restore(); }
  c.save(); c.translate(W / 2, H * .5); const z = k * (1 + sin(time * 9) * .04) * clamp(Math.min(W, H) / 420, .85, 1.7); c.scale(z, z); c.rotate(-.1); c.lineJoin = 'round'; const S = poly(14, 78, 58, time * .4); c.strokeStyle = INK; c.lineWidth = 14; c.stroke(S); c.fillStyle = vgrad(c, -70, 70, '#fff59a', '#ff9a1f'); c.fill(S); wordAt(c, 'VS', 0, 4, 62, '#fff'); c.restore();
}
function show(s, keep) { if (!keep && s !== 'match') { M = null; tws = []; dying = []; busy = true; } scene = s; document.body.dataset.scene = s; FX.list = []; FX.flash = null; sel = null; emos(false); $('say').classList.remove('on'); if (window.speechSynthesis && s === 'home') try { speechSynthesis.cancel(); } catch (e) { } }

function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now;
  /* sharpness steps down on phones that cannot keep up */
  if (raw < 250) { seen++; slow += raw; if (seen === 90) { if (slow / seen > 24 && Math.min(cap, devicePixelRatio || 1) > 1) { cap = Math.max(1, Math.min(cap, devicePixelRatio) - .5); layout(); } seen = slow = 0; } }
  tick(Math.min(.034, raw / 1000 || .016), raw / 1000);
}
let foots = null; const rectOf = (q, k) => document.querySelector(q).getBoundingClientRect()[k];
function tick(dt, real = dt) {
  time += dt; stepTweens(dt); if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
  if (scene === 'page') { if (window.pageTick) pageTick(dt); FX.list.length && (g2.setTransform(D, 0, 0, D, 0, 0), stepFX(g2, dt)); return; }
  const c = g2; c.setTransform(D, 0, 0, D, 0, 0); c.drawImage(bg, 0, 0, W, H); if (scene !== 'vs') liveArena(c, W, H, arenaNow(), time, L.hz);
  if (FX.shake > .3) { const q = FX.shake; c.translate(R(-q, q), R(-q, q)); FX.shake *= .86; }
  const A = (a, x, y, s, f = 1) => { a.step(dt); a.draw(c, x, y, s, f); };
  if (scene === 'home') { if (!foots || foots.w !== W || foots.h !== H) foots = { w: W, h: H, f: rectOf('#home .foot', 'top'), l: rectOf('#logo', 'bottom') }; const y = foots.f - 34, h = y - foots.l, s = Math.min(h / 320, W / 360, 1.35), me = save.me; if (wide) [[-2, 1], [-1, 2], [1, 3], [2, 4]].forEach(([p, k]) => A(actors[(me + k) % 6], W / 2 + p * 225 * s, y - 8, s * .68, p > 0 ? -1 : 1)); podium(c, W / 2, y, s, PALC.sun); A(actors[me], W / 2, y + 5 * s, s); A(zazz, W / 2 + (wide ? 0 : 132 * s), y - (wide ? 330 * s : 150 * s), s * (wide ? .01 : .36), -1); }
  else if (scene === 'vs') { left.step(dt); right.step(dt); drawVs(c); }
  else if (scene === 'match' && M) {
    [left, right].forEach((a, i) => { const [x, y, s] = L.ch[i]; if (wide) podium(c, x, y, s * .95, i ? PALC.red : PALC.sky); A(a, x, y + (wide ? 5 : 0), s, i ? -1 : 1); }); A(zazz, ...L.ref); drawBoard(c);
    if (M.clock !== null) { const was = M.clock; M.clock = Math.max(0, M.clock - real); const k = Math.ceil(M.clock); if (k !== M.shown) { M.shown = k; $('secs').textContent = k; if (k <= 5 && k && human(M.S.turn)) sfx.clock(); } $('clock').style.setProperty('--k', M.clock / TURN); $('clock').classList.toggle('low', M.clock < 5.5); if (was > 6 && M.clock <= 6 && human(M.S.turn)) say('low'); if (!M.clock && !busy) { busy = true; say('late'); doAct({ k: 'pass' }); } else if (!M.clock && M.mode === 'online' && !human(M.S.turn) && time - M.dl > 3) { M.dl = time; Net.send({ t: 'claim', m: M.id }); } }
    if (!busy && (idleT += dt) > 6) { idleT = 0; const l = Rules.moves(M.S); if (l.length) for (const k of pick(l)) { const t = grid[k]; t.hint = 1; wait(1.1).then(() => t.hint = 0); } }
  } else if (scene === 'result' && M) { const f = rectOf('#result .foot', 'top'), y = f - 34, a = M.champ ? right : left, b = M.champ ? left : right, s = Math.min((y - rectOf('#resT', 'bottom')) / 350, W / 400, 1.5), dx = Math.min(W * .3, 190 * s); if (M.count) { $('rs0').textContent = Math.round(M.count.a).toLocaleString('en'); $('rs1').textContent = Math.round(M.count.b).toLocaleString('en'); } L.rs = [W / 2 + dx, y - 60 * s, s]; A(b, W / 2 + dx, y + 4, s * .6, -1); podium(c, W / 2 - dx * .34, y, s, PALC.sun); A(a, W / 2 - dx * .34, y + 5 * s, s * .94); }
  stepFX(c, dt); c.setTransform(D, 0, 0, D, 0, 0); const F = FX.flash; if (F) { F.t += dt; const k = F.t / F.life; if (k >= 1) FX.flash = null; else { c.globalAlpha = F.a * (1 - k) ** 1.6 * .8; c.fillStyle = F.col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
}

/* ---- input ---- */
const cellAt = e => { const c = Math.floor((e.clientX - L.bx) / L.cell), r = Math.floor((e.clientY - L.by) / L.cell); return c >= 0 && r >= 0 && c < N && r < N ? r * N + c : null; };
addEventListener('pointerdown', wake);
cv.addEventListener('pointerdown', e => { emos(false); if (scene !== 'match' || busy) return; cur = null; idleT = 0; const k = cellAt(e); if (k === null) { sel = null; return; } if (sel !== null && Rules.near(sel, k)) { trySwap(sel, k); return; } sel = k; drag = { k, x: e.clientX, y: e.clientY }; sfx.tap(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } });
cv.addEventListener('pointermove', e => { if (!drag || busy) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) < L.cell * .36) return; const h = Math.abs(dx) > Math.abs(dy), k = drag.k, r = k / N | 0, c = k % N, r2 = r + (h ? 0 : Math.sign(dy)), c2 = c + (h ? Math.sign(dx) : 0); drag = null; sel = null; if (r2 >= 0 && c2 >= 0 && r2 < N && c2 < N) trySwap(k, r2 * N + c2); });
addEventListener('pointerup', () => drag = null); addEventListener('pointercancel', () => drag = null);
addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); emos(false); } if (scene !== 'match' || !$('modal').hidden || /BUTTON|INPUT/.test(e.target.tagName)) return; const d = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); if (cur === null) { cur = 24; return; } const n = cur + d; if (n < 0 || n >= 49 || !Rules.near(cur, n)) return; if (sel !== null && !busy) { const s = sel; cur = n; trySwap(s, n); } else cur = n; } else if ((e.key === 'Enter' || e.key === ' ') && cur !== null && !busy) { e.preventDefault(); wake(); sel = sel === null ? cur : null; sfx.tap(); } });
