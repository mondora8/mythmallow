/* The hub and everything you open from it. */
const el = (h, fn) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const e = t.content.firstElementChild; if (fn) fn(e); return e; };
const ico = (n, c = '') => `<svg class="ic ${c}"><use href="#i-${n}"/></svg>`, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), price = n => `<span class="price">${ico('coin', 'coin')}${n}</span>`;
const face = (h, n = 80, a = 'idle') => { const v = document.createElement('canvas'); v.width = v.height = n; portrait(v, CAST[clamp(h | 0, 0, 5)], a); return v; }, bad = (b, n = 128) => { const v = document.createElement('canvas'); v.width = v.height = n; badge(v, b); return v; };
let toastT; const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); }, hush = () => $('toast').classList.remove('on');
const coinsUI = () => document.querySelectorAll('.coins').forEach(e => e.textContent = save.coins.toLocaleString('en'));
function modal(title, body, btns = [], keep) { hush(); const p = $('modal').firstElementChild; p.innerHTML = `<h2></h2>`; p.firstChild.textContent = title; p.setAttribute('aria-label', title); if (typeof body === 'string') p.append(el(`<div>${body}</div>`)); else if (body) p.append(body); if (btns.length) { const r = el('<div class="row"></div>'); btns.forEach(([t, c, f]) => { const b = el(`<button class="btn ${c}">${t}</button>`); b.onclick = () => { sfx.tap(); if (f !== 1) closeModal(); if (typeof f === 'function') f(); }; r.append(b); }); p.append(r); } $('modal').hidden = false; $('modal').keep = keep; const f = p.querySelector('button,input'); if (f) f.focus({ preventScroll: true }); }
const closeModal = () => { if (!$('modal').hidden && !$('modal').keep) $('modal').hidden = true; }, endModal = () => { $('modal').hidden = true; $('modal').keep = 0; };
$('modal').onclick = e => { if (e.target === $('modal')) closeModal(); };
const buy = (n, f) => { if (save.coins < n) { sfx.bad(); toast(`You need ${n - save.coins} more coins. Win duels to earn them.`); return; } save.coins -= n; f(); store(); coinsUI(); sfx.make(); sfx.coin(); };

function home() {
  show('home'); foots = null; repaint(); actors.forEach(a => { a.until = 0; a.loop('idle'); }); actors[save.me].play('jump', 1.1); portrait($('meFace'), CAST[save.me]); $('meName').textContent = save.name; const t = tier(save.cups); $('meTier').textContent = `${t.name}, ${save.cups} trophies`; $('tierBar').style.width = (t.to ? (save.cups - t.from) / (t.to - t.from) * 100 : 100) + '%'; coinsUI(); $('packDot').textContent = save.packs || ''; const e = event(); badge($('evBtn').querySelector('canvas'), e.badge); $('evLeft').textContent = ago(e.ends); $('evBtn').setAttribute('aria-label', `Event: ${e.name}`);
  if (save.daily !== 'd' + day()) { save.daily = 'd' + day(); save.packs++; save.coins += 50; store(); coinsUI(); $('packDot').textContent = save.packs; toast('Daily gift: 50 coins and a sticker pack!'); }
}
let pageT = null, pageBack = null; const body = $('pg');
function page(name, title, fill, back) { hush(); if (scene !== 'page') show('page'); pageT = null; pageBack = back || null; document.body.dataset.pg = name; $('pgT').textContent = title; body.innerHTML = ''; body.scrollTop = 0; coinsUI(); fill(body); }
function pageTick(dt) { if (pageT) pageT(dt); }
const panel = h => el(`<div class="panel">${h}</div>`);

/* ---- choosing a duel ---- */
const botFoe = () => { let h; do h = R(6) | 0; while (h === save.me); const b = Rules.BOOSTERS, a = CAST[h].boost; let c; do c = b[R(24) | 0].id; while (c === a); return { name: pick(BOT_NAMES), hero: h, ld: [a, c], win: CAST[h].win }; };
const skillNow = () => clamp(.35 + save.cups / 1600, .35, .92);
const quick = () => startMatch({ mode: 'bot', foe: botFoe(), skill: skillNow() });
function choosePlay() {
  const b = el('<div class="stackb"></div>'), on = Net.state === 'on', add1 = (c, i, t, s, f, off) => { const e = el(`<button class="btn ${c}" ${off ? 'disabled' : ''}>${ico(i)}<span>${t}<small>${s}</small></span></button>`); e.onclick = () => { sfx.tap(); f(); }; b.append(e); };
  add1('coral', 'bolt', 'Quick duel', 'Against a computer rival', quick);
  if (Net.state !== 'none') { add1('sky', 'play', 'Online duel', on ? 'Against a real player, right now' : 'Connecting to the server…', findOnline, !on); add1('lilac', 'hero', 'Friend room', on ? 'Share a code and play' : 'Connecting to the server…', roomDlg, !on); }
  add1('teal', 'smile', 'Same-phone duel', 'Pass and play with a friend', () => { endModal(); duoPage(); }); add1('gold', 'cup', 'Mallow Cup', 'Eight players, one trophy', () => { endModal(); cupPage(); });
  modal('Pick a duel', b, [['Close', 'teal', 0]]);
}
function duoPage() {
  let foe = { name: 'Friend', hero: (save.me + 2) % 6 }; const names = Object.keys(save.duo); if (names.length) foe.name = names[names.length - 1];
  page('duo', 'Same-phone duel', b => {
    b.append(panel(`<label>Who are you playing?<input type="text" id="duoName" maxlength="14" value="${esc(foe.name)}" autocomplete="off"></label><h3 style="margin:14px 0 8px">Their creature</h3><div class="grid" id="duoH"></div>`)); CAST.forEach((h, i) => { const c = el(`<button class="card" aria-pressed="${i === foe.hero}"></button>`); c.append(face(i, 170), h.name); c.onclick = () => { sfx.tap(); foe.hero = i; [...$('duoH').children].forEach((e, k) => e.setAttribute('aria-pressed', k === i)); }; $('duoH').append(c); });
    const go = el('<button class="btn coral big full">Start duel</button>'); go.onclick = () => { const n = cleanName($('duoName').value), h = foe.hero, k = CAST[h].boost; startMatch({ mode: 'duo', foe: { name: n === save.name ? n + ' 2' : n, hero: h, ld: [k, k === 'thunder' ? 'wave' : 'thunder'], win: CAST[h].win } }); }; b.append(go);
    b.append(panel('<h3>How it works</h3><p>Take turns on the same board and pass the phone between turns. The booster buttons always belong to whoever is playing.</p>')); if (names.length) { const l = panel('<h3>Your rivalries</h3><div class="list" style="margin-top:8px"></div>'); names.slice(-8).reverse().forEach(n => l.lastChild.append(el(`<div class="li"><b>${esc(n)}</b><span>You ${save.duo[n][0] | 0} : ${save.duo[n][1] | 0} them</span></div>`))); b.append(l); }
  });
}

/* ---- heroes ---- */
function heroPage(i = save.me) {
  page('heroes', 'Creatures', b => {
    const h = CAST[i], own = save.heroes.includes(i), a = new Actor(h), mv = vicOf(i); a.play(mv, 2.4);
    b.append(el('<canvas id="heroCv"></canvas>')); const v = $('heroCv'), z = Math.min(2, devicePixelRatio || 1); v.width = v.clientWidth * z; v.height = v.clientHeight * z; const c = v.getContext('2d'), w = v.width / z, q = v.height / z; v.onclick = () => a.play(pick(['laugh', 'jump', 'love', 'shock', mv]), 1.6); pageT = dt => { c.setTransform(z, 0, 0, z, 0, 0); c.clearRect(0, 0, w, q); const s = Math.min(q / 390, w / 330); podium(c, w / 2, q - 46 * s, s, PALC.sun); a.step(dt); a.draw(c, w / 2, q - 42 * s, s, 1); };
    const g = el('<div class="grid" style="grid-template-columns:repeat(6,minmax(0,1fr));gap:5px"></div>'); CAST.forEach((k, n) => { const e = el(`<button class="card ${save.heroes.includes(n) ? '' : 'no'}" aria-pressed="${n === i}" aria-label="${k.name}"></button>`); e.append(face(n, 120)); if (!save.heroes.includes(n)) e.append(el(price(COST.hero))); e.onclick = () => { sfx.tap(); if (save.heroes.includes(n)) { save.me = n; store(); if (Net.state === 'on') Net.send({ t: 'me', name: save.name, hero: n }); } heroPage(n); }; g.append(e); }); b.append(g);
    const p = panel(`<h3>${h.name}</h3><p>${h.kind}. ${h.line}</p><div class="head" style="margin-top:8px"><div><b>${Rules.BY[h.boost].name}</b> <br>${Rules.BY[h.boost].text}</div></div>`); p.querySelector('.head').prepend(bad(h.boost, 150)); if (!own) { const e = el(`<button class="btn gold full" style="margin-top:10px">Unlock for ${COST.hero} coins</button>`); e.onclick = () => buy(COST.hero, () => { save.heroes.push(i); if (!save.own.includes(h.boost)) save.own.push(h.boost); save.me = i; heroPage(i); toast(`${h.name} joins you, with ${Rules.BY[h.boost].name}!`); }); p.append(e); } b.append(p);
    if (own) { const m = panel('<h3>Victory move</h3><div class="grid" style="margin-top:8px"></div>'); for (const k in MOVES_V) { const has = k === h.win || save.moves.includes(k), e = el(`<button class="card ${has ? '' : 'no'}" aria-pressed="${mv === k}">${MOVES_V[k]}</button>`), f = document.createElement('canvas'); f.width = f.height = 150; const fc = f.getContext('2d'); fc.scale(.36, .36); drawChar(fc, h, poseOf(h, k, ANIMS[k].d * .33), 208, 380, 1, 1, false); e.prepend(f); if (!has) e.append(el(price(COST.move))); e.onclick = () => { if (has) { sfx.tap(); save.vic[i] = k; store(); heroPage(i); } else buy(COST.move, () => { save.moves.push(k); save.vic[i] = k; heroPage(i); }); }; m.lastChild.append(e); } b.append(m); }
  });
}

/* ---- boosters ---- */
let slot = 0;
function boostPage(id = save.ld[slot]) {
  page('boost', 'Boosters', b => {
    const B = Rules.BY[id], own = save.own.includes(id), eq = save.ld.includes(id); const top = panel(`<div class="seg">${[0, 1].map(s => `<button class="btn sm lilac" aria-pressed="${s === slot}">Slot ${s + 1}: ${Rules.BY[save.ld[s]].name}</button>`).join('')}</div><div class="head" style="margin-top:10px"><div><h3>${B.name}</h3><p>${B.text}</p><p>Charge: ${B.need} ${GEM[B.t].name} pieces</p></div></div>`); top.querySelector('.head').prepend(bad(id, 152)); top.querySelectorAll('.seg button').forEach((e, s) => e.onclick = () => { sfx.tap(); slot = s; boostPage(save.ld[s]); });
    const e = el(`<button class="btn full ${own ? 'coral' : 'gold'}" style="margin-top:10px" ${eq ? 'disabled' : ''}>${eq ? 'Equipped' : own ? `Use in slot ${slot + 1}` : `Unlock for ${COST.booster} coins`}</button>`); e.onclick = () => { if (own) { save.ld[slot] = id; store(); sfx.make(); boostPage(id); } else buy(COST.booster, () => { save.own.push(id); boostPage(id); }); }; top.append(e); b.append(top);
    const g = el('<div class="grid g4"></div>'); Rules.BOOSTERS.forEach(k => { const has = save.own.includes(k.id), c = el(`<button class="card ${has ? '' : 'no'}" aria-pressed="${k.id === id}">${k.name}</button>`); c.prepend(bad(k.id, 130)); if (save.ld.includes(k.id)) c.append(el(`<span class="tag">${save.ld.indexOf(k.id) + 1}</span>`)); if (!has) c.append(el(price(COST.booster))); c.onclick = () => { sfx.tap(); const y = body.scrollTop; boostPage(k.id); body.scrollTop = Math.min(y, 40); }; g.append(c); }); b.append(g);
  });
}

/* ---- stickers ---- */
function albumPage() {
  page('album', 'Album', b => { const n = Object.keys(save.stickers).length; const t = panel(`<div class="opt"><div><h3>${n} of 24 stickers</h3><p>Fill a page for 300 coins and a pack.</p></div><button class="btn sm coral" ${save.packs ? '' : 'disabled'}>Open pack (${save.packs})</button></div>`); t.querySelector('button').onclick = packDlg; b.append(t);
    PAGES.forEach((p, i) => { const done = pageDone(i), got = save.pages.includes(i), e = panel(`<div class="opt"><h3>${p.name}</h3><span>${RARE[p.rare][0]}</span></div><div class="grid" style="margin-top:8px"></div>`); p.items.forEach((it, k) => { const id = i * 6 + k, have = save.stickers[id], c = el(`<div class="card stk">${have ? it.name : 'Missing'}${have > 1 ? ` ×${have}` : ''}</div>`), v = document.createElement('canvas'); v.width = v.height = 210; drawSticker(v, id, !!have); c.prepend(v); e.lastChild.append(c); }); if (done) { const r = el(`<button class="btn gold full" style="margin-top:10px" ${got ? 'disabled' : ''}>${got ? 'Page complete' : 'Claim 300 coins and a pack'}</button>`); r.onclick = () => { save.pages.push(i); save.coins += 300; save.packs++; store(); sfx.win(); albumPage(); }; e.append(r); } b.append(e); }); });
}
function packDlg() { if (!save.packs) { modal('No packs left', 'You get a pack every day, for every second win, and from the cup and events.', [['Okay', 'teal', 0]]); return; } const l = openPack(); sfx.rain(); setTimeout(() => sfx.win(), 500); const b = el('<div class="packs"></div>'); l.forEach((s, i) => { const e = el(`<div style="--i:${i}">${PAGES[s.p].items[s.k].name}<br>${s.dup ? `Double: +${15 * (PAGES[s.p].rare + 1)} coins` : 'New!'}</div>`), v = document.createElement('canvas'); v.width = v.height = 220; drawSticker(v, s.id); e.prepend(v); b.append(e); }); coinsUI(); const again = () => { if (scene === 'home') home(); else albumPage(); }; modal('Sticker pack!', b, save.packs ? [['Open another', 'coral', packDlg], ['Album', 'teal', albumPage]] : [['Album', 'teal', albumPage], ['Done', 'coral', again]]); }

/* ---- league, online board, friends ---- */
function leaguePage(tab = 0) {
  page('league', 'League', b => {
    const seg = el(`<div class="seg">${['Practice', 'Online', 'Friends'].map((n, i) => `<button class="btn sm lilac" aria-pressed="${i === tab}">${n}</button>`).join('')}</div>`); [...seg.children].forEach((e, i) => e.onclick = () => { sfx.tap(); leaguePage(i); }); b.append(seg);
    const rows = (l, box) => l.forEach((r, i) => { const e = el(`<div class="li ${r.me ? 'me' : ''}"><i>${i + 1}</i><b>${esc(r.name)}</b><span>${r.on === undefined ? '' : r.on ? 'online ' : ''}${r.cups | 0}</span></div>`); e.insertBefore(face(r.hero), e.children[1]); if (r.on && !r.me) { const q = el('<button class="btn sm coral">Duel</button>'); q.onclick = () => { Net.send({ t: 'invite', to: r.id, info: myInfo() }); toast(`Invite sent to ${r.name}`); waitDlg('Waiting for your friend…', { t: 'cancel' }); }; e.append(q); } box.append(e); });
    if (tab === 0) { const t = tier(save.cups), p = panel(`<h3>${t.name} league</h3><p>${t.to ? `${t.to - save.cups} trophies to ${TIERS[t.i + 1][1]}.` : 'The very top. Stay there!'} These rivals are computer players. New faces every Monday.</p><div class="list" style="margin-top:8px"></div>`); rows(league(), p.lastChild); b.append(p); setTimeout(() => { const m = p.querySelector('.me'); if (m && m.offsetTop > body.clientHeight) body.scrollTop = m.offsetTop - body.clientHeight / 2; }, 30); return; }
    if (Net.state !== 'on') { b.append(panel(`<h3>${Net.state === 'none' ? 'Not in this version' : 'Connecting…'}</h3><p>${Net.state === 'none' ? 'Real opponents, the online board and friend lists need the hosted game with its match server. Here you can play the computer, or a friend on the same phone.' : 'Reaching the match server. Try again in a moment.'}</p>`)); return; }
    if (tab === 1) { const p = panel('<h3>Best players online</h3><div class="list" style="margin-top:8px">Loading…</div>'); b.append(p); Net.on.top = m => { p.lastChild.textContent = ''; if (!m.l.length) p.lastChild.textContent = 'Nobody has finished an online duel yet. Be the first!'; rows(m.l, p.lastChild); }; Net.send({ t: 'top' }); }
    else { const p = panel(`<h3>Your friend code: ${esc(Net.me.code)}</h3><p>Share it, or type a friend's code here.</p><div class="opt" style="margin-top:8px"><input type="text" id="fcode" maxlength="6" aria-label="Friend code" autocomplete="off" autocapitalize="characters"><button class="btn coral">Add</button></div>`); p.querySelector('button').onclick = () => Net.send({ t: 'friend', code: $('fcode').value.trim().toUpperCase() }); b.append(p); const l = panel('<h3>Friends league</h3><div class="list" style="margin-top:8px">Loading…</div>'); b.append(l); Net.on.friends = m => { if (m.err) { toast(m.err); return; } l.lastChild.textContent = ''; rows(m.l, l.lastChild); if (m.l.length < 2) l.lastChild.append(el('<div>Add a friend to start the race.</div>')); }; Net.send({ t: 'friends' }); }
  });
}

/* ---- cup and event ---- */
function cupPage() {
  page('cup', 'Mallow Cup', b => {
    const c = save.cup, live = c && !c.done; const p = panel(`<div class="brk"></div>`), col = p.firstChild; for (let r = 0; r < 4; r++) { const d = el('<div></div>'), l = c && c.r[r]; for (let i = 0; i < 8 >> r; i++) { const k = l && l[i], q = k !== undefined && k !== null && l ? c.p[k] : null, out = q && c.r[r + 1] && !c.r[r + 1].includes(k), e = el(`<div class="sl ${q ? (k === 0 ? 'me ' : '') + (out ? 'out' : '') : 'q'}">${q ? (r ? '' : `<span>${esc(k === 0 ? save.name : q.name)}</span>`) : '?'}</div>`); if (q) e.prepend(face(k === 0 ? save.me : q.hero, 70)); d.append(e); } col.append(d); }
    const msg = !c ? 'Beat three rivals in a row to lift the cup.' : c.done === 2 ? 'You are the champion!' : c.done ? 'Knocked out this time. The next cup is ready when you are.' : `${['Quarter-final', 'Semi-final', 'Final'][c.round]}: you play ${cupRival().name}.`; const h = panel(`<div class="head"><div><h3>${msg}</h3><p>Prizes: ${CUP_PRIZE[0]}, ${CUP_PRIZE[1]}, then ${CUP_PRIZE[2]} coins and 3 packs. Cups won: ${save.cupsWon}.</p></div></div>`); h.firstChild.prepend(face(c && live ? cupRival().hero : save.me, 150, c && c.done === 2 ? 'celebrate' : c && c.done ? 'sad' : 'idle'));
    const g = el(`<button class="btn coral big full" style="margin-top:12px">${live ? 'Play match' : `Enter, ${COST.cup} coins`}</button>`); g.onclick = () => { if (live) { const r = cupRival(), k = CAST[r.hero].boost, o = Rules.BOOSTERS[(r.name.length * 7 + r.hero) % 24].id; startMatch({ mode: 'cup', foe: { name: r.name, hero: r.hero, ld: [k, o === k ? 'thunder' : o], win: CAST[r.hero].win }, skill: r.skill + c.round * .08, arena: c.round }); } else buy(COST.cup, () => { save.cup = newCup(); cupPage(); }); }; h.append(g); b.append(h, p);
  });
}
function eventPage() {
  const e = event(); page('event', e.name, b => { const p = panel(`<div class="head"><div><h3>Ends in ${ago(e.ends)}</h3><p>${e.text}</p></div></div><div class="ms"></div>`); p.firstChild.prepend(bad(e.badge, 152)); EV_STEPS.forEach(([n, r], i) => p.querySelector('.ms').append(el(`<div class="${i < save.ev.got ? 'ok' : ''}"><b>${n}</b><br>${r.coins ? r.coins + ' coins' : r.packs + (r.packs > 1 ? ' packs' : ' pack')}</div>`))); p.append(el(`<i class="bar" style="margin-top:10px"><s style="width:${Math.min(100, save.ev.pts / 180 * 100)}%"></s></i>`), el(`<p>${save.ev.pts} event points this week</p>`)); const nx = EV_STEPS[save.ev.got]; if (nx && save.ev.pts >= nx[0]) { const c = el('<button class="btn gold full" style="margin:8px 0">Claim reward</button>'); c.onclick = () => { save.coins += nx[1].coins || 0; save.packs += nx[1].packs || 0; save.ev.got++; store(); sfx.win(); eventPage(); }; p.append(c); }
    const g = el('<button class="btn coral big full" style="margin-top:8px">Play event</button>'); g.onclick = () => startMatch({ mode: 'event', foe: botFoe(), skill: skillNow(), twist: e.twist }); p.append(g); b.append(p, panel(`<h3>Coming next</h3><p>${EVENTS[(week() + 1) % 3].name}: ${EVENTS[(week() + 1) % 3].text}</p>`)); });
}

/* ---- settings ---- */
function settingsPage() {
  page('settings', 'Settings', b => {
    const p = panel(`<label>Your name<input type="text" id="nm" maxlength="14" autocomplete="off"></label>`); p.querySelector('input').value = save.name; p.querySelector('input').onchange = e => { save.name = e.target.value = cleanName(e.target.value); store(); if (Net.state === 'on') Net.send({ t: 'me', name: save.name, hero: save.me }); }; b.append(p);
    const s = panel('<h3>Sound</h3>'); const aud = () => { try { localStorage.setItem('mythmallow.audio', JSON.stringify({ music: SND.music, voice: SND.voice })); } catch (e) { } }; for (const [n, g, f] of [['All sound', () => SND.on, v => setSound(v)], ['Music', () => SND.music, v => SND.music = v], ["Zazz's voice", () => SND.voice, v => SND.voice = v]]) { const r = el(`<div class="opt" style="margin-top:8px"><span>${n}</span><button class="btn sm"></button></div>`), t = r.lastChild, d = () => { t.textContent = g() ? 'On' : 'Off'; t.className = 'btn sm ' + (g() ? 'leaf' : 'teal'); t.setAttribute('aria-label', `${n}: ${t.textContent}`); }; t.onclick = () => { wake(); f(!g()); aud(); d(); sfx.tap(); }; d(); s.append(r); } b.append(s);
    const a = panel('<h3>Arena</h3><div class="arenas" style="margin-top:8px"></div>'); ARENA.forEach((k, i) => { const e = el(`<button aria-label="${k.name}" aria-pressed="${save.arena === i}"></button>`); e.append(mk(300, 190, c => paintArena(c, 300, 190, i, .72))); e.onclick = () => { sfx.tap(); save.arena = i; store(); [...a.lastChild.children].forEach((q, j) => q.setAttribute('aria-pressed', i === j)); }; a.lastChild.append(e); }); b.append(a);
    b.append(panel(HOW)); b.append(panel(`<h3>Your record</h3><p>${save.wins} wins in ${save.games} duels. Best winning score: ${save.best.toLocaleString('en')}.</p>`));
  });
}
const HOW = '<h3>How to play</h3><p>You and your rival share one board. Swap two neighbours to line up three or more. You get two moves a turn, for four rounds. The highest score wins.</p><p>Four in a line makes a rocket, an L or T makes a bomb, and five makes a rainbow orb plus an extra move. Swap two special pieces together for something huge.</p><p>Matching the colour shown on a booster charges it. Using one is free: it never costs a move.</p>';

/* ---- online ---- */
const myInfo = () => ({ name: save.name, hero: save.me, ld: save.ld, win: vicOf(save.me) });
function waitDlg(t, stop) { modal('Hold on…', `<p>${esc(t)}</p>`, [['Cancel', 'teal', () => { endModal(); clearInterval(findT); Net.send(stop); }]]); $('modal').keep = 1; $('modal').querySelector('.panel').insertBefore(face(save.me, 180, 'think'), $('modal').querySelector('.row')); $('modal').querySelector('canvas').style.cssText = 'width:110px;margin:auto'; }
let findT; function findOnline() { endModal(); Net.send({ t: 'find', info: myInfo() }); clearInterval(findT); findT = setInterval(() => Net.send({ t: 'find', info: myInfo() }), 4000); waitDlg('Looking for a real player.', { t: 'cancel' }); }
function roomDlg() { const b = el('<div style="display:grid;gap:10px"><button class="btn coral">Make a room</button><label>Or type a room code<input type="text" id="rcode" maxlength="4" autocomplete="off" autocapitalize="characters"></label><button class="btn sky">Join room</button></div>'); const [m, , j] = b.children; m.onclick = () => Net.send({ t: 'room', info: myInfo() }); j.onclick = () => Net.send({ t: 'join', code: $('rcode').value.trim().toUpperCase(), info: myInfo() }); modal('Friend room', b, [['Back', 'teal', () => setTimeout(choosePlay)]]); }
Object.assign(Net.on, {
  room: m => waitDlg(`Room code: ${m.code}. Tell your friend, and keep this open.`, { t: 'cancel' }), err: m => { sfx.bad(); toast(m.m); },
  invite: m => { if (scene === 'match' || scene === 'vs') return; modal('Duel invite!', `<p>${esc(m.name)} wants to play you.</p>`, [['Play', 'coral', () => Net.send({ t: 'join', code: m.code, info: myInfo() })], ['Not now', 'teal', 0]]); },
  start: m => { clearInterval(findT); endModal(); startMatch({ mode: 'online', id: m.m, seat: m.seat, info: m.info, S: m.S, resume: m.resume }); M.q = []; },
  steps: m => { if (!M || M.id !== m.m) return; M.q.push(m); pump(); }, emote: m => { if (M && M.id === m.m && scene === 'match' && EMOTES.some(e => e[0] === m.e)) emote(1 - M.seat, m.e); },
  no: m => { if (M && M.id === m.m) { M.sent = 0; if (m.S.seq === M.S.seq && myTurn()) ready(); } },
  lost: () => { if (M && M.mode === 'online' && !M.S.over) toast('Connection lost. Reconnecting…'); else if (!$('modal').hidden) endModal(); clearInterval(findT); },
  welcome: m => { if (M && M.mode === 'online' && !M.S.over && !m.live && scene === 'match') { toast('That duel has ended.'); home(); } },
});

/* ---- wiring ---- */
$('logo').innerHTML = [...'Myth'].map((l, i) => `<span data-l="${l}" style="--i:${i + 1}"></span>`).join('') + '<i></i>' + [...'mallow'].map((l, i) => `<span data-l="${l}" style="--i:${i}"></span>`).join('');
$('nav').innerHTML = [['heroes', 'hero', 'Creatures', 'sky'], ['boost', 'bolt', 'Boosters', 'gold'], ['album', 'album', 'Album', 'lilac'], ['league', 'cup', 'League', 'leaf']].map(([p, i, n, c]) => `<button class="btn ${c}" data-go="${p}">${ico(i)}<span>${n}</span></button>`).join('');
const GO = { heroes: () => heroPage(), boost: () => boostPage(), album: albumPage, league: () => leaguePage(), cup: cupPage, event: eventPage, settings: settingsPage, packs: packDlg, duo: duoPage };
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { sfx.tap(); GO[b.dataset.go](); });
$('back').onclick = $('toHome').onclick = () => { sfx.tap(); home(); }; $('toName').onclick = () => { sfx.tap(); settingsPage(); };
$('play').onclick = () => { sfx.tap(); if (!save.met) { save.met = 1; store(); modal('Welcome!', HOW.replace('<h3>How to play</h3>', ''), [['Let me play', 'coral', quick]]); } else choosePlay(); };
$('again').onclick = () => { sfx.tap(); const o = M && M.opt; if (!o) return home(); if (o.mode === 'cup') { M = null; cupPage(); } else if (o.mode === 'online') { home(); if (Net.state === 'on') findOnline(); } else if (o.mode === 'duo') startMatch(o); else startMatch({ ...o, foe: botFoe() }); };
$('quit').onclick = () => { sfx.tap(); const m = M; if (!m) return; modal('Leave the duel?', m.mode === 'cup' ? 'You will be knocked out of the cup.' : m.mode === 'duo' ? 'This duel will not be counted.' : 'Your rival takes the win.', [['Keep playing', 'coral', 0], ['Leave', 'teal', () => { if (M !== m) return; if (m.mode === 'online') Net.send({ t: 'leave', m: m.id }); if (m.mode === 'cup') { cupResult(false); M = null; cupPage(); return; } if (m.mode === 'bot' || m.mode === 'event') { save.cups = Math.max(0, save.cups - 12); save.games++; store(); } home(); }]]); };
document.querySelectorAll('.boost').forEach((b, s) => b.onclick = () => useBoost(s)); $('emoBtn').onclick = () => { sfx.tap(); emos($('emos').hidden); };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); foots = null; }, 80); });
document.addEventListener('visibilitychange', () => { last = performance.now(); if (SND.ctx) document.hidden ? SND.ctx.suspend() : SND.ctx.resume(); });
layout(); home(); if (document.fonts) document.fonts.ready.then(() => { foots = null; }); document.fonts && document.fonts.load('40px "Titan One"').catch(() => { }); requestAnimationFrame(frame); Net.probe();
