/* Two scripted players find each other on a running server and play a whole duel.
   node tools/live-check.js wss://host/api/ws */
const WebSocket = require('ws'), Rules = require('../public/rules.js'), url = process.argv[2] || 'ws://localhost:8080/api/ws', done = [];
const player = name => new Promise((ok, no) => {
  const w = new WebSocket(url), send = m => w.send(JSON.stringify(m)), info = { name, hero: 1, ld: ['breath', 'wave'], win: 'dance' }; let id, seat, S, finder, acts = 0;
  const play = () => { if (S.over) { clearInterval(finder); w.close(); return ok({ name, seat, acts, over: S.over, score: S.pl.map(p => p.score) }); } if (S.turn === seat) { acts++; send({ t: 'act', m: id, seq: S.seq, a: Rules.think(S, 1) }); } };
  w.on('open', () => send({ t: 'hello', name, hero: 1 })); w.on('error', no); w.on('close', c => no(new Error(name + ' was disconnected ' + c)));
  w.on('message', d => { const m = JSON.parse(d); if (m.t === 'welcome') { const f = () => send({ t: 'find', info }); f(); finder = setInterval(f, 5000); } if (m.t === 'start') { clearInterval(finder); ({ m: id, seat, S } = m); play(); } if (m.t === 'steps') { S = m.S; setTimeout(play, 120); } if (m.t === 'no') no(new Error(name + ' was refused')); });
});
const T = Date.now(); setTimeout(() => { console.log('FAILED: no result in 90 s'); process.exit(1); }, 90000).unref();
Promise.all([player('Check A'), player('Check B')]).then(([a, b]) => { const same = JSON.stringify([a.over, a.score]) === JSON.stringify([b.over, b.score]); console.log(same ? 'OK' : 'FAILED: different results', a, b, `${((Date.now() - T) / 1000).toFixed(1)} s`); process.exit(same ? 0 : 1); }, e => { console.log('FAILED:', e.message); process.exit(1); });
