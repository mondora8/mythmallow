/* Vercel entry: a plain Node server that upgrades to WebSocket. A normal GET answers with its state. */
const http = require('http'), { WebSocketServer } = require('ws'), { referee, open, health } = require('../server/index.js');
const server = http.createServer((q, r) => health(r));
referee(new WebSocketServer({ server, maxPayload: 4096, perMessageDeflate: false }), open());
module.exports = server;
