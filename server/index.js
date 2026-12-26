/* Mythmallow match server: referees online duels, and serves the game when run on its own (on Vercel, api/ws.js is the entry).
   Every move is checked and played here with the shared rules; phones only animate the result.
   Nothing about a match is kept in this process, so any instance can handle any message. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { WebSocketServer } = require('ws'), Rules = require('../public/rules.js'), stores = require('./store.js');
const PUB = path.join(__dirname, '../public'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const EMOTES = ['laugh', 'celebrate', 'love', 'shock', 'angry', 'sad'], WINS = ['roar', 'twirl', 'flex', 'sumo', 'charm', 'stomp', 'dance', 'flip', 'glide'], ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const DAY = 86400, code = n => Array.from(crypto.randomBytes(n), b => ABC[b % ABC.length]).join(''), clean = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14) || 'Player', hero = h => Number.isInteger(h) && h >= 0 && h < 6 ? h : 0;
const cleanInfo = i => { i = i && typeof i === 'object' ? i : {}; const ld = Array.isArray(i.ld) ? [...new Set(i.ld.filter(b => typeof b === 'string' && Object.hasOwn(Rules.BY, b)))].slice(0, 2) : []; for (const b of ['breath', 'wave', 'meteor']) if (ld.length < 2 && !ld.includes(b)) ld.push(b); return { name: clean(i.name), hero: hero(i.hero), ld, win: WINS.includes(i.win) ? i.win : 'dance' }; };

const REDIS = () => process.env.REDIS_URL || process.env.KV_URL, open = async () => REDIS() ? stores.redis(REDIS()) : stores.memory();
const health = r => { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); r.end(JSON.stringify({ app: 'mythmallow', shared: !!REDIS() })); };

/* Give a WebSocket server its players. `ready` is a promise for the store: messages that arrive earlier wait in line. */
function referee(wss, ready, turnMs = 20000) {
  let db; ready = Promise.resolve(ready).then(d => { db = d; }); ready.catch(e => console.error('store', e.message));
  const tell = (uid, m) => db.pub('u:' + uid, m), sleep = ms => new Promise(r => setTimeout(r, ms));
  async function locked(k, f) { for (let i = 0; i < 100; i++) { if (await db.nx('lk:' + k, 5)) { try { return await f(); } finally { await db.del('lk:' + k); } } await sleep(15 + Math.random() * 25); } throw new Error('busy'); }

  async function begin(a, b) {
    if (Math.random() < .5) [a, b] = [b, a]; const id = crypto.randomUUID(), info = [a.info, b.info], S = Rules.newMatch(crypto.randomBytes(4).readInt32LE(), info);
    const m = { id, u: [a.uid, b.uid], info, S, miss: [0, 0], dl: Date.now() + turnMs + 9000 }; await db.set('m:' + id, m, 3600);
    await Promise.all(m.u.map((u, seat) => db.set('in:' + u, id, 3600).then(() => tell(u, { t: 'start', m: id, seat, info, S: Rules.view(S) }))));
  }
  async function over(m) { for (const p of [0, 1]) { await db.del('in:' + m.u[p]); await locked('u:' + m.u[p], async () => { const u = await db.get('u:' + m.u[p]); if (!u) return; const won = m.S.over.w === p; won ? u.w++ : u.l++; u.cups = Math.max(0, u.cups + (won ? 25 : -15)); await db.set('u:' + u.id, u, 180 * DAY); await db.score('board', u.id, u.cups); }); } }
  /* act for the seat, unless something has changed since the phone last looked */
  const move = (uid, id, f) => locked('m:' + id, async () => {
    const m = await db.get('m:' + id), seat = m ? m.u.indexOf(uid) : -1; if (seat < 0 || m.S.over) return; const steps = f(m, seat); if (!steps) return tell(uid, { t: 'no', m: id, S: Rules.view(m.S) });
    m.dl = Date.now() + turnMs + Rules.time(steps) * 1500 + 2500; await db.set('m:' + id, m, m.S.over ? 60 : 3600); const S = Rules.view(m.S); await Promise.all(m.u.map(u => tell(u, { t: 'steps', m: id, steps, S }))); if (m.S.over) await over(m);
  });
  const forfeit = (m, loser, why) => { m.S.over = { w: 1 - loser, why }; m.S.seq++; return [{ k: 'end', ...m.S.over }]; };
  const card = async id => { const u = await db.get('u:' + id); return u && { id, name: u.name, hero: u.hero, cups: u.cups }; };

  const H = {
    async hello(c, m) {
      let u = null; if (typeof m.tok === 'string' && m.tok.length === 48) { const id = await db.get('t:' + m.tok); if (id) u = await db.get('u:' + id); }
      if (!u) { u = { id: crypto.randomUUID(), cups: 0, w: 0, l: 0, pals: [], code: code(6) }; m.tok = crypto.randomBytes(24).toString('hex'); await db.set('c:' + u.code, u.id, 180 * DAY); }
      u.name = clean(m.name); u.hero = hero(m.hero); await db.set('t:' + m.tok, u.id, 180 * DAY); await db.set('u:' + u.id, u, 180 * DAY); c.uid = u.id; c.off = await db.sub('u:' + u.id, x => c.send(x)); if (c.gone) return c.off(); await db.set('on:' + u.id, 1, 50); c.send({ t: 'welcome', tok: m.tok, code: u.code, cups: u.cups });
      const id = await db.get('in:' + u.id), g = id && await db.get('m:' + id); if (g && !g.S.over) c.send({ t: 'start', m: id, seat: g.u.indexOf(u.id), info: g.info, S: Rules.view(g.S), resume: 1 });
    },
    async ping(c) { await db.set('on:' + c.uid, 1, 50); },
    async me(c, m) { await locked('u:' + c.uid, async () => { const u = await db.get('u:' + c.uid); u.name = clean(m.name); u.hero = hero(m.hero); await db.set('u:' + u.id, u, 180 * DAY); }); },
    /* the queue holds player ids; a ticket says whether that player is still looking */
    async find(c, m) { const info = cleanInfo(m.info); await locked('queue', async () => { if (await db.get('in:' + c.uid)) return; const had = await db.get('q:' + c.uid); await db.set('q:' + c.uid, info, 12); const back = []; for (let id; (id = await db.pop('queue'));) { if (id === c.uid) continue; const other = await db.get('q:' + id); if (!other) continue; await db.del('q:' + id); await db.del('q:' + c.uid); return begin({ uid: id, info: other }, { uid: c.uid, info }); } await db.push('queue', c.uid); }); },
    async cancel(c) { await db.del('q:' + c.uid); if (c.room) { await db.del('r:' + c.room); c.room = null; } },
    async room(c, m) { const k = code(4); c.room = k; await db.set('r:' + k, { uid: c.uid, info: cleanInfo(m.info) }, 600); c.send({ t: 'room', code: k }); },
    async join(c, m) { const k = String(m.code || '').slice(0, 4), done = await locked('r:' + k, async () => { const r = await db.get('r:' + k); if (!r || r.uid === c.uid || !(await db.get('on:' + r.uid)) || await db.get('in:' + r.uid)) return false; await db.del('r:' + k); await begin(r, { uid: c.uid, info: cleanInfo(m.info) }); return true; }); if (!done) c.send({ t: 'err', m: 'That room is not open. Check the code.' }); },
    async invite(c, m) { const u = await db.get('u:' + c.uid); if (!u.pals.includes(m.to)) return; const k = code(4); c.room = k; await db.set('r:' + k, { uid: c.uid, info: cleanInfo(m.info) }, 120); await tell(m.to, { t: 'invite', name: u.name, code: k }); },
    async act(c, m) { await move(c.uid, m.m, (g, seat) => { if (g.S.turn !== seat || m.seq !== g.S.seq || !m.a) return null; const s = Rules.apply(g.S, m.a); if (s) g.miss[seat] = m.a.k === 'pass' ? g.miss[seat] + 1 : 0; return s && g.miss[seat] >= 2 && !g.S.over ? forfeit(g, seat, 'away') : s; }); },
    /* the waiting player reports that the other one ran out of time */
    async claim(c, m) { await move(c.uid, m.m, (g, seat) => { if (g.S.turn === seat || Date.now() < g.dl) return null; const o = 1 - seat; return ++g.miss[o] >= 2 ? forfeit(g, o, 'away') : Rules.apply(g.S, { k: 'pass' }); }); },
    async leave(c, m) { await move(c.uid, m.m, (g, seat) => forfeit(g, seat, 'away')); },
    async emote(c, m) { if (!EMOTES.includes(m.e) || Date.now() - (c.emo || 0) < 900) return; c.emo = Date.now(); const g = await db.get('m:' + m.m); if (g && g.u.includes(c.uid)) await tell(g.u[1 - g.u.indexOf(c.uid)], { t: 'emote', m: m.m, e: m.e }); },
    async top(c) { const ids = await db.top('board', 30), l = (await Promise.all(ids.map(card))).filter(Boolean).map(({ id, ...r }) => ({ ...r, me: id === c.uid ? 1 : 0 })); c.send({ t: 'top', l }); },
    async friend(c, m) { const id = await db.get('c:' + String(m.code || '').slice(0, 6)); if (!id || id === c.uid) return c.send({ t: 'friends', err: id ? 'That is your own code.' : 'No player has that code.' }); for (const [a, b] of [[c.uid, id], [id, c.uid]]) await locked('u:' + a, async () => { const u = await db.get('u:' + a); if (u && !u.pals.includes(b) && u.pals.length < 50) { u.pals.push(b); await db.set('u:' + a, u, 180 * DAY); } }); await H.friends(c); },
    async friends(c) { const u = await db.get('u:' + c.uid), l = (await Promise.all([c.uid, ...u.pals].map(async id => { const k = await card(id); return k && { ...k, me: id === c.uid ? 1 : 0, on: await db.get('on:' + id) ? 1 : 0 }; }))).filter(Boolean).sort((a, b) => b.cups - a.cups); c.send({ t: 'friends', l }); },
  };

  wss.on('connection', ws => {
    const c = { uid: null, n: 0, send: m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); } }; const drip = setInterval(() => { c.n = 0; }, 5000); let line = ready;
    ws.on('message', d => { if (++c.n > 60) return ws.close(1008); let m; try { m = JSON.parse(d); } catch (e) { return; } if (!m || typeof m !== 'object' || !Object.hasOwn(H, m.t) || (!c.uid && m.t !== 'hello') || (c.uid && m.t === 'hello')) return; line = line.then(() => H[m.t](c, m)).catch(e => { console.error(m.t, e.message); }); });
    ws.on('close', () => { clearInterval(drip); c.gone = 1; line = line.then(async () => { if (c.off) await c.off(); if (c.uid) { await db.del('on:' + c.uid); await H.cancel(c); } }).catch(() => { }); }); ws.on('error', () => { });
  });
}

async function start({ port = 8080, store, turnMs } = {}) {
  const server = http.createServer((q, r) => {
    const u = decodeURIComponentSafe(q.url.split('?')[0]); if (u === '/api/ws') return health(r);
    const f = path.join(PUB, u === '/' ? 'index.html' : u); if (!f.startsWith(PUB + path.sep) || !TYPES[path.extname(f)]) { r.writeHead(404); return r.end('Not found'); }
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end('Not found'); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); r.end(b); });
  });
  const wss = new WebSocketServer({ server, path: '/api/ws', maxPayload: 4096 }); referee(wss, store || await open(), turnMs);
  await new Promise(r => server.listen(port, r)); return { port: server.address().port, close: () => { wss.clients.forEach(w => w.terminate()); wss.close(); server.close(); } };
}
const decodeURIComponentSafe = s => { try { return decodeURIComponent(s); } catch (e) { return '/404'; } };
if (require.main === module) start({ port: +process.env.PORT || 8080 }).then(s => console.log('Mythmallow on http://localhost:' + s.port));
module.exports = { start, referee, open, health };
