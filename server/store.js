/* Where players, matches and the queue live. Memory for one process; Redis when REDIS_URL is set,
   so several servers can share players. Both offer the same small set of calls. */
function memory() {
  const kv = new Map(), z = new Map(), subs = new Map(), lists = new Map(); const alive = k => { const e = kv.get(k); if (!e) return; if (e.x && e.x < Date.now()) { kv.delete(k); return; } return e; };
  setInterval(() => { for (const k of kv.keys()) alive(k); }, 60000).unref();
  return {
    async get(k) { const e = alive(k); return e ? JSON.parse(e.v) : null; }, async set(k, v, ttl) { kv.set(k, { v: JSON.stringify(v), x: ttl ? Date.now() + ttl * 1000 : 0 }); }, async del(k) { kv.delete(k); },
    async nx(k, ttl) { if (alive(k)) return false; kv.set(k, { v: '1', x: Date.now() + ttl * 1000 }); return true; },
    async push(k, v) { if (!lists.has(k)) lists.set(k, []); lists.get(k).push(v); }, async pop(k) { return (lists.get(k) || []).shift() ?? null; },
    async score(k, id, n) { if (!z.has(k)) z.set(k, new Map()); z.get(k).set(id, n); }, async top(k, n) { return [...(z.get(k) || [])].sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]); },
    async pub(ch, m) { for (const f of subs.get(ch) || []) f(m); }, async sub(ch, f) { if (!subs.has(ch)) subs.set(ch, new Set()); subs.get(ch).add(f); return async () => { const s = subs.get(ch); if (s) { s.delete(f); if (!s.size) subs.delete(ch); } }; },
  };
}
async function redis(url) {
  const { createClient } = require('redis'), a = createClient({ url }), b = a.duplicate(), P = 'mm:'; a.on('error', e => console.error('redis', e.message)); b.on('error', () => { }); await a.connect(); await b.connect();
  return {
    async get(k) { const v = await a.get(P + k); return v ? JSON.parse(v) : null; }, async set(k, v, ttl) { await a.set(P + k, JSON.stringify(v), ttl ? { EX: ttl } : undefined); }, async del(k) { await a.del(P + k); },
    async nx(k, ttl) { return (await a.set(P + k, '1', { NX: true, EX: ttl })) === 'OK'; }, async push(k, v) { await a.rPush(P + k, v); }, async pop(k) { return a.lPop(P + k); },
    async score(k, id, n) { await a.zAdd(P + k, { score: n, value: id }); }, async top(k, n) { return a.zRange(P + k, 0, n - 1, { REV: true }); },
    async pub(ch, m) { await a.publish(P + ch, JSON.stringify(m)); }, async sub(ch, f) { const g = m => f(JSON.parse(m)); await b.subscribe(P + ch, g); return () => b.unsubscribe(P + ch, g); }, async close() { await a.quit(); await b.quit(); },
  };
}
module.exports = { memory, redis };
