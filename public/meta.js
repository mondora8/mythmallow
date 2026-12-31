/* Everything around a match: the save, coins and unlocks, stickers, the cup, weekly events, the league. */
const SAVE_KEY = 'mythmallow.save';
const FREE_BOOSTERS = ['breath', 'wave', 'meteor', 'thunder', 'beanstalk', 'seeds', 'hole', 'pocket', 'bouquet'];
const MOVES_V = { roar: 'Mighty roar', twirl: 'Phoenix twirl', flex: 'Big flex', sumo: 'Sumo stomp', charm: 'Tail charm', stomp: 'Yeti hop', dance: 'Party dance', flip: 'Backflip', glide: 'Smooth glide' };
const EMOTES = [['laugh', 'Laugh'], ['celebrate', 'Cheer'], ['love', 'Love'], ['shock', 'Shock'], ['angry', 'Grr'], ['sad', 'Cry']];
const COST = { hero: 400, booster: 150, move: 120, cup: 100 };
const BOT_NAMES = ['Bramble', 'Fizzy', 'Otto', 'Marlow', 'Tansy', 'Pip', 'Dumpling', 'Juno', 'Waffle', 'Kiko', 'Sorrel', 'Bodhi', 'Clem', 'Rufus', 'Nettle', 'Mimi', 'Bandit', 'Olive', 'Tofu', 'Quill', 'Hazel', 'Zuzu', 'Moss', 'Pickle'];
const fresh0 = () => ({ v: 1, name: 'Player', me: 0, heroes: [0, 3], ld: ['breath', 'wave'], own: FREE_BOOSTERS.slice(), vic: {}, moves: [], coins: 300, cups: 0, wins: 0, games: 0, best: 0, arena: 0, stickers: {}, packs: 1, pages: [], cup: null, cupsWon: 0, ev: { id: '', pts: 0, got: 0 }, duo: {}, daily: '', met: 0, tok: '' });
const save = fresh0();
function loadSave() { try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); if (j && typeof j === 'object') for (const k in save) if (k in j && typeof j[k] === typeof save[k] || k === 'cup') if (j[k] !== undefined) save[k] = j[k]; } catch (e) { } const ids = Rules.BOOSTERS.map(b => b.id); save.own = [...new Set([...FREE_BOOSTERS, ...save.own])].filter(b => ids.includes(b)); save.ld = [0, 1].map(i => save.own.includes(save.ld[i]) ? save.ld[i] : ['breath', 'wave'][i]); if (save.ld[0] === save.ld[1]) save.ld = ['breath', 'wave']; save.me = clamp(save.me | 0, 0, 5); if (!save.heroes.includes(save.me)) save.me = 0; save.arena = clamp(save.arena | 0, 0, 2); save.name = cleanName(save.name); }
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } };
const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14) || 'Player';
const pick = a => a[Math.random() * a.length | 0];
const vicOf = i => save.vic[i] || CAST[i].win;

/* ---- league ---- */
const TIERS = [[0, 'Meadow'], [150, 'Grove'], [350, 'Cavern'], [600, 'Summit'], [1000, 'Cloudtop']];
const tier = n => { let i = 0; while (i < 4 && n >= TIERS[i + 1][0]) i++; return { i, name: TIERS[i][1], from: TIERS[i][0], to: TIERS[i + 1] ? TIERS[i + 1][0] : null }; };
const day = () => Math.floor(Date.now() / 864e5), week = () => Math.floor((day() + 3) / 7);
const weekEnds = () => ((week() + 1) * 7 - 3) * 864e5;
/* the practice league is made of computer players whose trophies creep up through the week */
function league() { const r = rnd(week() * 97 + 13), base = tier(save.cups), d = (day() + 3) % 7 + 1, top = (base.to || 1500) + 60, l = []; const names = BOT_NAMES.slice().sort(() => r() - .5); for (let i = 0; i < 19; i++) { const goal = base.from + (top - base.from) * Math.pow(1 - i / 20, 1.3); l.push({ name: names[i], hero: r() * 6 | 0, cups: Math.round(goal * (.72 + .04 * d) / 5) * 5 }); } l.push({ name: save.name, hero: save.me, cups: save.cups, me: 1 }); return l.sort((a, b) => b.cups - a.cups || (a.me ? -1 : 1)); }

/* ---- weekly event ---- */
const EVENTS = [
  { twist: 'gold', name: 'Gold rush', text: 'Golden pieces rain down all match. Each one pays 30 extra.', badge: 'midas', col: 'gold' },
  { twist: 'fizz', name: 'Double fizz', text: 'Boosters charge twice as fast. Expect chaos.', badge: 'thunder', col: 'sky' },
  { twist: 'bombs', name: 'Bomb season', text: 'Bombs drop in from the sky with the new pieces.', badge: 'bouquet', col: 'coral' },
];
const EV_STEPS = [[20, { coins: 100 }], [50, { packs: 1 }], [100, { coins: 300 }], [180, { packs: 3 }]];
function event() { const w = week(), e = EVENTS[w % 3], id = 'w' + w; if (save.ev.id !== id) { save.ev = { id, pts: 0, got: 0 }; store(); } return { ...e, ends: weekEnds() }; }
const ago = ms => { const m = Math.max(0, ms - Date.now()) / 6e4 | 0, d = m / 1440 | 0, h = m / 60 % 24 | 0; return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m % 60}m`; };

/* ---- stickers: four pages of six ---- */
const PAGES = [
  { name: 'Meet the cast', rare: 0, items: CAST.map((h, i) => ({ h: i, a: 'celebrate', t: .15, name: h.name })) },
  { name: 'Big moods', rare: 0, items: [[0, 'angry', 'Hot head'], [1, 'love', 'Sunny crush'], [2, 'shock', 'Ruffled'], [3, 'laugh', 'Splashy giggles'], [4, 'think', 'Scheming'], [5, 'sad', 'Snow blues']].map(([h, a, name]) => ({ h, a, t: .5, name })) },
  { name: 'Toy box', rare: 1, items: ['meteor', 'hole', 'prism', 'mash', 'tails', 'bouquet'].map(b => ({ b, name: Rules.BY[b].name })) },
  { name: 'Legends', rare: 2, items: [...CAST.slice(0, 5).map((h, i) => ({ h: i, a: h.win, t: .7, name: ['Dragon king', 'Reborn', 'Sky captain', 'Pond champion', 'Nine lives'][i] })), { h: 6, a: 'celebrate', t: .1, name: 'The referee' }] },
];
const RARE = [['Common', '#aeeaff', '#45a8ff'], ['Rare', '#ead6ff', '#a566ff'], ['Legendary', '#fffbb0', '#ffab2e']];
function openPack() { save.packs--; const out = []; for (let i = 0; i < 3; i++) { const q = Math.random(), p = q < .32 ? 0 : q < .64 ? 1 : q < .88 ? 2 : 3, k = Math.random() * 6 | 0, id = p * 6 + k, dup = !!save.stickers[id]; save.stickers[id] = (save.stickers[id] || 0) + 1; if (dup) save.coins += 15 * (PAGES[p].rare + 1); out.push({ id, p, k, dup }); } store(); return out; }
function drawSticker(cv, id, have = true) {
  const p = PAGES[id / 6 | 0], it = p.items[id % 6], n = cv.width, c = cv.getContext('2d'), [, a, b] = RARE[p.rare]; c.clearRect(0, 0, n, n); c.save(); c.scale(n / 200, n / 200);
  if (!have) { c.globalAlpha = .42; c.fillStyle = vgrad(c, 8, 192, a, b); c.fill(rr(8, 8, 184, 184, 26)); c.globalAlpha = 1; c.strokeStyle = b; c.lineWidth = 4; c.setLineDash([10, 9]); c.stroke(rr(8, 8, 184, 184, 26)); c.setLineDash([]); wordAt(c, '?', 100, 104, 80, '#fff'); c.restore(); return; }
  c.fillStyle = INK; c.fill(rr(4, 4, 192, 192, 30)); c.fillStyle = '#fff'; c.fill(rr(9, 9, 182, 182, 26)); const I = rr(17, 17, 166, 166, 20); c.fillStyle = vgrad(c, 17, 183, a, b); c.fill(I); c.save(); c.clip(I); c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; c.beginPath(); c.moveTo(100, 100); c.lineTo(100 + cos(q) * 200, 100 + sin(q) * 200); c.lineTo(100 + cos(q + .3) * 200, 100 + sin(q + .3) * 200); c.fill(); }
  if (it.b) { c.translate(100, 100); c.scale(1.35, 1.35); BADGE[it.b](c); } else { const h = CAST[it.h] || REF, P0 = poseOf(h, it.a, it.t * ANIMS[it.a].d); P0.y *= .2; drawChar(c, h, P0, 100, 178, .52, 1, false); }
  c.restore(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(I); c.restore();
}
const pageDone = i => PAGES[i].items.every((_, k) => save.stickers[i * 6 + k]);

/* ---- the Mallow Cup: eight players, three rounds ---- */
const CUP_PRIZE = [60, 150, 600];
function newCup() { const names = BOT_NAMES.slice().sort(() => Math.random() - .5); const p = [{ me: 1 }]; for (let i = 0; i < 7; i++) p.push({ name: names[i], hero: Math.random() * 6 | 0, skill: .4 + Math.random() * .5 }); return { p, r: [[0, 1, 2, 3, 4, 5, 6, 7]], round: 0, done: 0 }; }
function cupRival() { const c = save.cup, l = c.r[c.round], i = l.indexOf(0); return c.p[l[i ^ 1]]; }
function cupResult(won) { const c = save.cup, l = c.r[c.round], nx = []; for (let i = 0; i < l.length; i += 2) { const [a, b] = [l[i], l[i + 1]]; if (a === 0 || b === 0) nx.push(won ? 0 : a === 0 ? b : a); else nx.push(Math.random() * (c.p[a].skill + c.p[b].skill) < c.p[a].skill ? a : b); } c.r.push(nx); const prize = won ? CUP_PRIZE[c.round] : 0; c.round++; save.coins += prize; if (won && c.round === 3) { c.done = 2; save.cupsWon++; save.packs += 3; } else if (!won) { c.done = 1; while (c.r[c.r.length - 1].length > 1) { const q = c.r[c.r.length - 1], n = []; for (let i = 0; i < q.length; i += 2) n.push(Math.random() < .5 ? q[i] : q[i + 1]); c.r.push(n); } } store(); return prize; }

/* ---- Zazz's lines ---- */
const LINES = {
  start: ['Welcome, my sticky friends! Let the match begin!', 'Clean match, big combos, no biting!', 'Shake paws, claws or flippers. Begin!'],
  you: ['Your move, superstar.', 'You are up!', 'Dazzle me.'], foe: ['{n} to play.', 'Over to {n}!', 'Careful, {n} has a plan.'],
  combo: ['Ooh, that was juicy!', 'Did you see that?', 'My moustache is tingling!'], huge: ['By my lamp! Incredible!', 'That one goes in the album!', 'I need to sit down. I have no legs!'],
  extra: ['Five in a row! Extra move!'], boost: ['Booster time!', 'Somebody pressed the shiny button!', 'Hold on to your hats!'], last: ['Final round! Make it count!'], tie: ['It is a tie! Sudden sparkle round!'],
  low: ['Tick tock!', 'Hurry, hurry!'], late: ['Time is up!'], mix: ['No moves left. I shall shake the board!'], win: ['What a champion!', 'Victory! Confetti! More confetti!'], lose: ['So close! One more?', 'Heads up. Legends lose too.'], duo: ['{n} takes it!'], ice: ['Brr! One move less this turn.'],
};
let voice = null;
function speak(t) { if (!SND.on || !SND.voice || !window.speechSynthesis) return; try { if (!voice) { const v = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); voice = v.find(x => /daniel|uk english male|arthur|george|male/i.test(x.name)) || v[0] || null; } speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); if (voice) u.voice = voice; u.lang = 'en-GB'; u.pitch = 1.5; u.rate = 1.14; u.volume = .85; speechSynthesis.speak(u); } catch (e) { } }
