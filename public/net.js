/* Online play. Only the hosted game has a match server; anywhere else Net.state stays 'none'. */
const Net = {
  state: 'none', ws: null, me: null, on: {}, tries: 0,
  async probe() { try { const r = await fetch('api/ws', { cache: 'no-store' }); const j = r.ok && await r.json(); if (j && j.app === 'mythmallow') { Net.state = 'off'; Net.open(); } } catch (e) { } },
  open() {
    if (Net.state === 'none' || Net.ws) return; const w = Net.ws = new WebSocket(new URL('api/ws', location.href.replace(/^http/, 'ws')));
    w.onopen = () => { Net.tries = 0; Net.send({ t: 'hello', tok: save.tok, name: save.name, hero: save.me }); Net.beat = setInterval(() => Net.send({ t: 'ping' }), 20000); };
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m.t === 'welcome') { Net.me = m; Net.state = 'on'; save.tok = m.tok; store(); } if (Net.on[m.t]) Net.on[m.t](m); };
    w.onclose = () => { clearInterval(Net.beat); Net.ws = null; if (Net.state === 'on') { Net.state = 'off'; if (Net.on.lost) Net.on.lost(); } setTimeout(Net.open, Math.min(8000, 600 * 2 ** Net.tries++)); };
  },
  send(m) { if (Net.ws && Net.ws.readyState === 1) { Net.ws.send(JSON.stringify(m)); return true; } return false; },
};
