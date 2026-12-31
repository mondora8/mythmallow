/* Pieces, special pieces, arenas and the board. All drawn from code, then cached as sprites. */
const GEM = [
  { name: 'ember', c: ['#ffb495', '#ff3d48', '#cc0f3e'], p: P('M-2,40 C-32,40 -42,16 -32,-6 C-28,-14 -22,-18 -20,-28 C-12,-24 -9,-16 -8,-10 C-4,-22 -8,-34 4,-45 C6,-30 34,-18 35,10 C36,30 20,40 -2,40Z') },
  { name: 'sun', c: ['#fffbb0', '#ffdb26', '#f39a08'], p: (() => { const p = new Path2D(), n = 8; for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, b = a + TAU / n, m = (a + b) / 2; if (!i) p.moveTo(cos(a - TAU / n / 2) * 28, sin(a - TAU / n / 2) * 28); p.quadraticCurveTo(cos(a) * 56, sin(a) * 56, cos(m) * 28, sin(m) * 28); } p.closePath(); return p; })() },
  { name: 'leaf', c: ['#dfff8c', '#48e23c', '#109a50'], p: P('M-34,34 C-46,-8 -20,-44 38,-38 C44,20 8,46 -24,28 L-34,34Z') },
  { name: 'tide', c: ['#b2f4ff', '#22a2ff', '#1450e2'], p: P('M0,-44 C8,-24 35,-6 35,14 C35,34 18,41 0,41 C-18,41 -35,34 -35,14 C-35,-6 -8,-24 0,-44Z') },
  { name: 'crystal', c: ['#f2caff', '#b54fff', '#6c22e0'], p: P('M-18,-38 H18 L38,-14 L2,40 H-2 L-38,-14Z') },
  { name: 'mallow', c: ['#ffffff', '#fff5fa', '#ff9fcc'], p: P('M-22,34 C-44,36 -46,8 -30,2 C-42,-18 -20,-36 -6,-26 C2,-44 32,-36 28,-14 C48,-10 44,22 28,22 C26,40 4,42 -2,32 C-8,38 -16,38 -22,34Z') },
];
function gemBody(c, p, col, inner = true) {
  c.lineJoin = 'round';
  c.save(); c.globalAlpha = .35; c.fillStyle = c.strokeStyle = '#0c0130'; c.translate(0, 7); c.lineWidth = 12; c.stroke(p); c.fill(p); c.restore();
  c.strokeStyle = INK; c.lineWidth = 15; c.stroke(p);
  c.strokeStyle = c.fillStyle = col[2]; c.lineWidth = 7; c.stroke(p); c.fill(p);
  c.save(); c.translate(0, -3.5);
  let g = c.createLinearGradient(0, -42, 0, 42); g.addColorStop(0, col[0]); g.addColorStop(.5, col[1]); g.addColorStop(1, col[1]);
  c.fillStyle = c.strokeStyle = g; c.lineWidth = 4; c.stroke(p); c.fill(p);
  if (inner) {
    c.save(); c.scale(.66, .66); c.translate(0, 2); c.strokeStyle = col[2]; c.globalAlpha = .45; c.lineWidth = 8; c.translate(0, -4); c.stroke(p); c.translate(0, 6); c.globalAlpha = .9; c.strokeStyle = col[0]; c.stroke(p); c.globalAlpha = 1; c.translate(0, -2);
    g = c.createLinearGradient(0, -40, 0, 42); g.addColorStop(0, col[1]); g.addColorStop(1, col[0]); c.fillStyle = c.strokeStyle = g; c.lineWidth = 5; c.stroke(p); c.fill(p); c.restore();
  }
  c.save(); c.clip(p); g = c.createLinearGradient(0, -44, 0, 2); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,.08)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -34, 46, 28, 0, 0, TAU); c.fill();
  c.globalAlpha = .55; c.fillStyle = col[0]; c.fill(crescent(p, 0, -5), 'evenodd'); c.restore();
  c.restore();
}
function drawGem(c, t) {
  const g = GEM[t]; gemBody(c, g.p, g.c, t !== 4 && t !== 2 && t !== 5);
  c.lineCap = c.lineJoin = 'round';
  if (t === 0) { c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-24, 28, -18, 4, -2, -8); c.bezierCurveTo(0, 4, 18, 8, 17, 18); c.bezierCurveTo(16, 28, 8, 31, 0, 30); c.fill(); c.fillStyle = '#fff6b8'; c.beginPath(); c.ellipse(1, 21, 7, 7, 0, 0, TAU); c.fill(); }
  if (t === 1) { c.strokeStyle = '#a34e00'; c.lineWidth = 4; for (const x of [-9, 9]) { c.beginPath(); c.moveTo(x, -8); c.lineTo(x, -3); c.stroke(); } c.beginPath(); c.arc(0, 2, 8, .3, Math.PI - .3); c.stroke(); }
  if (t === 2) { c.strokeStyle = '#109a50'; c.lineWidth = 5; c.beginPath(); c.moveTo(-28, 24); c.quadraticCurveTo(-6, 4, 24, -26); c.moveTo(-10, 6); c.lineTo(-14, -14); c.moveTo(-10, 6); c.lineTo(12, 12); c.moveTo(6, -9); c.lineTo(4, -24); c.moveTo(6, -9); c.lineTo(23, -6); c.stroke(); }
  if (t === 4) { c.save(); c.translate(0, -3); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(P('M-18,-38 H18 L10,-14 H-12Z')); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill(P('M-18,-38 L-12,-14 L-38,-14Z')); c.fillStyle = 'rgba(60,0,140,.3)'; c.fill(P('M10,-14 L38,-14 L1,40Z')); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(P('M-12,-14 H10 L1,40Z')); c.strokeStyle = '#5a14c4'; c.lineWidth = 3; c.stroke(P('M-38,-14 H38 M-12,-14 L-18,-38 M10,-14 L18,-38 M-12,-14 L0,38 L10,-14')); c.restore(); }
  if (t === 5) { c.fillStyle = INK; for (const x of [-10, 9]) { c.beginPath(); c.ellipse(x, -2, 3.2, 4.6, 0, 0, TAU); c.fill(); } c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.arc(-.5, 2, 5, .3, Math.PI - .3); c.stroke(); c.fillStyle = '#ff9cc4'; for (const x of [-20, 19]) { c.beginPath(); c.ellipse(x, 7, 6, 4, 0, 0, TAU); c.fill(); } }
  gloss(c, t === 0 ? -20 : -17, t === 0 ? 0 : -23, 7, 4.500, -.7, .9);
}
const RKT = P('M-30,-17 C-6,-24 22,-20 40,0 C22,20 -6,24 -30,17Z'), FIN1 = P('M-14,-18 L-36,-36 L-36,-14Z'), FIN2 = P('M-14,18 L-36,36 L-36,14Z');
function drawRocket(c, t, flame = 0) {
  const col = t < 0 ? PAL.pink : GEM[t].c;
  if (flame) { const f = 1 + sin(flame * 40) * .2; for (const [r, k] of [['#ff5a1f', 1], ['#ffd92e', .68], ['#fff', .36]]) { c.fillStyle = r; c.beginPath(); c.moveTo(-32, -15 * k); c.quadraticCurveTo(-60 * k * f - 20, -16 * k, -84 * k * f - 8, 0); c.quadraticCurveTo(-60 * k * f - 20, 16 * k, -32, 15 * k); c.fill(); } }
  c.save(); c.translate(0, 6); c.globalAlpha = .35; c.fillStyle = '#0c0130'; c.fill(RKT); c.restore();
  form(c, FIN1, PAL.gold, -36, -14, 6, 2); form(c, FIN2, PAL.gold, 14, 36, 6, 2); form(c, RKT, PAL.white, -22, 22, 0, 6);
  c.save(); c.clip(RKT); const g = c.createLinearGradient(0, -22, 0, 22); g.addColorStop(0, col[0]); g.addColorStop(.5, col[1]); g.addColorStop(1, col[2]); c.fillStyle = g; c.fillRect(17, -30, 30, 60); c.fillRect(-32, -30, 13, 60); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-60, -40, 41, 80); c.strokeRect(17, -40, 60, 80); c.restore();
  c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(RKT); form(c, ell(0, 0, 11, 11), col, -11, 11, 5, 3); gloss(c, -4, -4, 4, 2.5); gloss(c, -2, -14, 16, 3, -.05, .9);
}
function drawBomb(c, t) {
  const col = GEM[t].c, b = ell(0, 6, 31, 31);
  c.save(); c.globalAlpha = .35; c.fillStyle = '#0c0130'; c.beginPath(); c.ellipse(0, 36, 30, 8, 0, 0, TAU); c.fill(); c.restore();
  line(c, [8, -24, 14, -44, 28, -36], 12, INK); line(c, [8, -24, 14, -44, 28, -36], 5, '#ffe08a');
  form(c, P('M-9,-32 H13 V-18 H-9Z'), PAL.gold, -32, -18, 5, 2); form(c, b, col, -26, 38, 6, 8);
  c.save(); c.translate(0, 9); c.scale(.4, .4); c.strokeStyle = INK; c.lineWidth = 14; c.lineJoin = 'round'; c.stroke(GEM[t].p); c.fillStyle = '#fff'; c.fill(GEM[t].p); c.restore(); gloss(c, -14, -10, 9, 5, -.6, .95);
  c.fillStyle = '#ff5a1f'; c.fill(poly(7, 14, 6, 0, 29, -36)); c.fillStyle = '#fff39a'; c.fill(poly(7, 8, 4, .3, 29, -36));
}
const RAIN = ['#ff3355', '#ff9a1f', '#ffe01f', '#3ade4a', '#20a8ff', '#a640ff'];
/* a gold coin rim behind pieces that pay extra */
function drawGold(c) { c.fillStyle = INK; c.beginPath(); c.arc(0, 1, 52, 0, TAU); c.fill(); const g = c.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, '#fff9b0'); g.addColorStop(.5, '#ffc21a'); g.addColorStop(1, '#c96a00'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 48, 0, TAU); c.fill(); c.strokeStyle = '#fff4a0'; c.lineWidth = 3; c.setLineDash([5, 8]); c.beginPath(); c.arc(0, 0, 43, 0, TAU); c.stroke(); c.setLineDash([]); }
function drawOrb(c, spin = 0) {
  const b = ell(0, 0, 36, 36); c.save(); c.globalAlpha = .35; c.fillStyle = '#0c0130'; c.beginPath(); c.arc(0, 7, 37, 0, TAU); c.fill(); c.restore();
  c.save(); c.clip(b); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + spin; c.fillStyle = RAIN[i % 6]; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(cos(a + .5) * 26, sin(a + .5) * 26, cos(a) * 44, sin(a) * 44); c.lineTo(cos(a + .55) * 46, sin(a + .55) * 46); c.quadraticCurveTo(cos(a + 1.02) * 26, sin(a + 1.02) * 26, 0, 0); c.fill(); }
  let g = c.createRadialGradient(-10, -14, 4, 0, 0, 42); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(60,0,120,.6)'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); c.restore();
  c.strokeStyle = INK; c.lineWidth = 6; c.stroke(b); c.save(); c.scale(.85, .85); c.strokeStyle = INK; c.lineWidth = 9; c.lineJoin = 'round'; c.stroke(STAR); c.fillStyle = '#fff'; c.fill(STAR); c.restore(); gloss(c, -15, -20, 11, 6, -.6, .95);
}
/* sprite cache */
const SPR = {}; let sprPx = 0;
function mk(w, h, fn) { const v = document.createElement('canvas'); v.width = Math.ceil(w); v.height = Math.ceil(h); fn(v.getContext('2d'), v); return v; }
function bakeGems(px) {
  px = Math.ceil(px); if (px === sprPx) return; sprPx = px;
  const m = f => mk(px, px, c => { c.scale(px / 108, px / 108); c.translate(54, 54); f(c); });
  for (let t = 0; t < 6; t++) { SPR['g' + t] = m(c => drawGem(c, t)); SPR['b' + t] = m(c => { c.scale(1.12, 1.12); drawBomb(c, t); }); SPR['h' + t] = m(c => { c.scale(1.22, 1.22); drawRocket(c, t); }); SPR['v' + t] = m(c => { c.rotate(-Math.PI / 2); c.scale(1.22, 1.22); drawRocket(c, t); }); SPR['w' + t] = m(c => { const p = GEM[t].p; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 12; c.stroke(p); c.fill(p); }); }
  SPR.au = m(drawGold); SPR.dot = {};
  for (let i = 0; i < 12; i++) SPR['r' + i] = m(c => drawOrb(c, i / 12 * TAU / 2));
}
const GLOW = {};
function glow(col) { return GLOW[col] || (GLOW[col] = mk(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.22, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.globalAlpha = .9; c.fillRect(0, 0, 128, 128); })); }

/* ---- arenas: a still painting plus a few moving pieces ---- */
const ARENA = [
  { id: 'cloud', name: 'Cloud temple', frame: ['#fff7b8', '#ffc83a', '#f58a1a'], cell: ['#4468e8', '#3654d0'], sky: ['#2a94ff', '#66ccff', '#dcfaff'] },
  { id: 'ember', name: 'Ember caves', frame: ['#ffe0a0', '#ff8a3a', '#f0404e'], cell: ['#a03cae', '#862c98'], sky: ['#ff5470', '#ff9550', '#ffe684'] },
  { id: 'moon', name: 'Moonlit grove', frame: ['#c8fff4', '#36e0d0', '#1a9cd0'], cell: ['#5c50d8', '#483cbe'], sky: ['#5446f0', '#9a6cff', '#ffb8f4'] },
];
const rnd = s => { let x = s; return () => (x = (x * 16807 + 11) % 2147483647) / 2147483647; };
function vgrad(c, y0, y1, ...st) { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; }
function cloud(c, x, y, s, col, sh) { for (const [q, o] of [[sh, 0], [col, -9]]) { c.fillStyle = q; c.beginPath(); for (const [a, b, r] of [[-70, 6, 32], [-34, -16, 44], [16, -26, 54], [62, -2, 40], [94, 14, 24]]) { c.moveTo(x + a * s + r * s, y + (b + o) * s); c.arc(x + a * s, y + (b + o) * s, r * s, 0, TAU); } c.rect(x - 90 * s, y + (o) * s, 190 * s, 38 * s); c.fill(); } }
function stage(c, W, H, y, cols, rim) {
  c.fillStyle = vgrad(c, y, H, cols[0], cols[1]); c.beginPath(); c.ellipse(W / 2, H + (H - y) * .3, Math.max(W * .75, 500), (H - y) * 1.3, 0, 0, TAU); c.fill();
  c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.strokeStyle = rim; c.lineWidth = 5; c.beginPath(); c.ellipse(W / 2, H + (H - y) * .3 + 9, Math.max(W * .75, 500), (H - y) * 1.3, 0, Math.PI, TAU); c.stroke();
}

function isle(c, x, y, s, top, rock) { c.save(); c.translate(x, y); c.scale(s, s); form(c, P('M-100,0 C-84,40 -60,54 -46,92 C-34,70 -26,104 -8,130 C2,92 22,110 34,76 C52,72 74,44 100,0Z'), rock, 0, 130, 7, 10); form(c, P('M-110,0 C-104,-30 104,-30 110,0 C100,24 82,8 66,20 C48,34 34,10 14,22 C-8,38 -28,10 -48,22 C-68,34 -96,22 -110,0Z'), top, -24, 28, 7, 5); c.restore(); }
function temple(c, x, y, s, roof) { c.save(); c.translate(x, y); c.scale(s, s); form(c, P('M-92,0 V-16 H92 V0Z'), PALC.snow, -16, 0, 6, 3); for (const q of [-66, -23, 23, 66]) { form(c, P(`M${q - 11},-16 V-96 H${q + 11} V-16Z`), PALC.snow, -96, -16, 6, 5); } form(c, P('M-88,-96 V-112 H88 V-96Z'), PALC.sun, -112, -96, 6, 2); form(c, P('M-114,-110 C-60,-122 -30,-150 0,-186 C30,-150 60,-122 114,-110 C108,-98 -108,-98 -114,-110Z'), roof, -186, -100, 7, 9); form(c, ell(0, -192, 12, 12), PALC.sun, -204, -180, 6, 3); c.restore(); }
function tree(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); form(c, P('M-16,0 C-8,-40 -12,-70 -8,-100 H10 C12,-70 8,-40 20,0Z'), ['#c98a5a', '#8a4f3a', '#4f2436'], -100, 0, 6, 5); for (const [a, b, r] of [[-44, -100, 42], [44, -104, 40], [0, -140, 54]]) form(c, ell(a, b, r, r * .86), col, b - r, b + r, 7, 10); c.restore(); }
function shroom(c, x, y, s, col, glowc) { c.save(); c.translate(x, y); c.scale(s, s); if (glowc) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55; c.drawImage(glow(glowc), -150, -240, 300, 300); c.restore(); } form(c, P('M-20,0 C-12,-36 -14,-56 -16,-84 H16 C14,-56 12,-36 22,0Z'), PALC.cream, -84, 0, 6, 5); form(c, P('M-84,-74 C-84,-140 -40,-168 0,-168 C40,-168 84,-140 84,-74 C60,-58 -60,-58 -84,-74Z'), col, -168, -60, 7, 11); c.fillStyle = '#ffffffd0'; for (const [a, b, r] of [[-44, -108, 11], [0, -134, 14], [42, -104, 10], [14, -92, 7]]) { c.beginPath(); c.ellipse(a, b, r, r * .8, 0, 0, TAU); c.fill(); } c.restore(); }
function paintArena(c, W, H, i, hz) {
  const A = ARENA[i], r = rnd(41 + i * 13), u = Math.min(Math.max(W, 520), 1300) / 900, y = H * hz;
  c.fillStyle = vgrad(c, 0, y * 1.05, ...A.sky); c.fillRect(0, 0, W, H);
  const hill = (col, base, h, step) => { c.fillStyle = col; c.beginPath(); c.moveTo(-20, H); c.lineTo(-20, base); for (let x = -20; x < W + step; x += step) c.quadraticCurveTo(x + step / 2, base - h * u * (.5 + r()), x + step, base); c.lineTo(W + step, H); c.fill(); };
  if (i === 0) {
    let g = c.createRadialGradient(W * .5, y * .75, 10, W * .5, y * .75, Math.max(W, H) * .5); g.addColorStop(0, 'rgba(255,250,200,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = .55; c.lineWidth = 13 * u; RAIN.forEach((q, k) => { c.strokeStyle = q; c.beginPath(); c.arc(W * .5, y + 60 * u, (440 - k * 13) * u, Math.PI, TAU); c.stroke(); }); c.restore();
    for (let k = 0; k < 6; k++) cloud(c, W * k / 5, y - 60 * u + r() * 40 * u, u * (.8 + r() * .4), '#f4fdff', '#c0e8ff');
    isle(c, W * .1, y * .62, u * .7, PALC.leaf, ['#d0a0ff', '#8a6ae0', '#4a35a0']); temple(c, W * .1, y * .62 - 12 * u, u * .5, PALC.red);
    isle(c, W * .9, y * .5, u * .8, PALC.leaf, ['#d0a0ff', '#8a6ae0', '#4a35a0']); tree(c, W * .87, y * .5 - 10 * u, u * .55, PALC.pink); tree(c, W * .94, y * .5 - 6 * u, u * .4, PALC.pink);
    temple(c, W * .5, y - 34 * u, u * 1.05, PALC.teal);
    for (let k = 0; k < 7; k++) cloud(c, W * k / 6, y + 14 * u, u * (.9 + r() * .5), '#fff', '#c4e6ff');
    stage(c, W, H, y, ['#fff2c0', '#ffbe5c'], '#fffdf0'); c.strokeStyle = 'rgba(168,90,20,.35)'; c.lineWidth = 4; for (let k = 1; k < 7; k++) { c.beginPath(); c.ellipse(W / 2, H + (H - y) * .3, Math.max(W * .75, 500) * (1 - k * .13), (H - y) * 1.3 * (1 - k * .13), 0, Math.PI, TAU); c.stroke(); }
  } else if (i === 1) {
    c.fillStyle = '#d8386e'; for (let x = 0; x < W + 70; x += 58 * u) { const h = (60 + r() * 150) * u, w = (26 + r() * 22) * u; c.beginPath(); c.moveTo(x - w, -5); c.quadraticCurveTo(x - 4, h * .5, x, h); c.quadraticCurveTo(x + 4, h * .5, x + w, -5); c.fill(); }
    hill('#f0567a', y - 30 * u, 170, 150 * u); hill('#d83c74', y - 4 * u, 110, 110 * u);
    c.save(); c.translate(W * .5, y + 12 * u); c.scale(u, u); form(c, P('M-250,0 C-160,-40 -110,-150 -76,-214 C-50,-198 50,-198 76,-214 C110,-150 160,-40 250,0Z'), ['#ff9aa8', '#e8568a', '#b03490'], -214, 0, 8, 16); form(c, P('M-76,-214 C-50,-198 50,-198 76,-214 C70,-190 58,-196 54,-150 C50,-110 34,-120 30,-168 C24,-190 8,-180 2,-120 C-4,-80 -26,-90 -28,-150 C-34,-194 -62,-170 -76,-214Z'), ['#fff6a0', '#ff9a1f', '#ff4f45'], -214, -90, 6, 4); c.restore();
    for (const [a, s] of [[.04, 1.1], [.95, 1.2], [.2, .62], [.8, .66]]) { c.save(); c.translate(W * a, y + 40 * u); c.scale(u * s, u * s); for (const [x, h, k] of [[-44, 90, PALC.orange], [42, 74, PALC.red], [0, 150, PALC.sun]]) form(c, P(`M${x - 26},0 L${x - 22},${-h + 26} L${x},${-h} L${x + 22},${-h + 26} L${x + 26},0Z`), k, -h, 0, 7, 9); c.restore(); }
    stage(c, W, H, y, ['#ff8a6a', '#d83a7a'], '#ffe08a'); for (let k = 0; k < 9; k++) { const X = r() * W, Y = y + 50 + r() * (H - y) * .8; line(c, [X, Y, X + 26, Y + 10, X + 44, Y - 6, X + 78, Y + 8], 7, '#ff8a1f'); line(c, [X, Y, X + 26, Y + 10, X + 44, Y - 6, X + 78, Y + 8], 3, '#fff0a0'); }
  } else {
    for (let k = 0; k < 110; k++) { c.globalAlpha = .3 + r() * .7; c.fillStyle = k % 4 ? '#fff' : '#a8fff0'; c.beginPath(); c.arc(r() * W, r() * y * .85, r() * 2 + .7, 0, TAU); c.fill(); } c.globalAlpha = 1;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7; c.drawImage(glow('#b8c8ff'), W * .5 - 300 * u, y * .5 - 300 * u, 600 * u, 600 * u); c.restore(); form(c, ell(W * .5, y * .5, 104 * u, 104 * u), ['#fffff6', '#fff4c4', '#ffd0f0'], y * .5 - 104 * u, y * .5 + 104 * u, 7, 14 * u); c.fillStyle = 'rgba(200,150,210,.45)'; for (const [a, b, q] of [[-40, -30, 18], [30, 12, 24], [-20, 48, 14], [48, -44, 11]]) { c.beginPath(); c.arc(W * .5 + a * u, y * .5 + b * u, q * u, 0, TAU); c.fill(); }
    hill('#8a6cff', y - 20 * u, 120, 130 * u); hill('#7052f0', y, 80, 90 * u);
    tree(c, W * .2, y + 14 * u, u * .85, ['#b8fff0', '#3fd8c4', '#2a96d8']); tree(c, W * .8, y + 14 * u, u * .9, ['#b8fff0', '#3fd8c4', '#2a96d8']);
    shroom(c, W * .05, y + 46 * u, u * 1.25, PALC.pink, '#ff6fae'); shroom(c, W * .96, y + 48 * u, u * 1.35, PALC.lilac, '#b182ff'); shroom(c, W * .3, y + 30 * u, u * .6, PALC.sun, '#ffd02e'); shroom(c, W * .7, y + 30 * u, u * .55, PALC.pink, '#ff6fae');
    stage(c, W, H, y, ['#6cf0c8', '#2aa4e0'], '#e0fff4'); for (let k = 0; k < 40; k++) { const X = r() * W, Y = y + 24 + r() * (H - y); line(c, [X, Y, X + 3, Y - 12], 4, '#c8ffe0'); line(c, [X + 5, Y, X + 11, Y - 9], 4, '#8cf5d0'); }
  }
}
/* the moving layer is a handful of cheap shapes */
function liveArena(c, W, H, i, t, hz) {
  const y = H * hz, u = Math.min(Math.max(W, 520), 1300) / 900;
  if (i === 0) { for (let k = 0; k < 3; k++) { const s = SPR['cl' + k] || (SPR['cl' + k] = mk(260, 130, q => cloud(q, 118, 74, .85, '#fff', '#c4e6ff'))), X = (t * (8 + k * 4) + k * W * .45) % (W + 300) - 250; c.globalAlpha = .9; c.drawImage(s, X, y * (.16 + k * .2), 220 * u * (.7 + k * .15), 110 * u * (.7 + k * .15)); } c.globalAlpha = 1; for (let k = 0; k < 10; k++) { const X = W * (k * .293 % 1) + sin(t * .8 + k) * 34, Y = (t * 26 + k * 121) % (H * .9); c.save(); c.translate(X, Y); c.rotate(sin(t + k) * 1.4); c.fillStyle = k % 2 ? '#ff9cc4' : '#ffd0e4'; c.beginPath(); c.ellipse(0, 0, 9 * u, 5 * u, 0, 0, TAU); c.fill(); c.restore(); } }
  else if (i === 1) { c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 26; k++) { const v = (t * (.09 + k % 5 * .02) + k * .137) % 1, X = W * (k * .381 % 1) + sin(t * 1.4 + k) * 22, Y = H * (1 - v), s = (6 + k % 4 * 4) * u * (1 - v * .6); c.globalAlpha = Math.min(1, (1 - v) * 1.6); c.drawImage(glow(k % 3 ? '#ff8a1f' : '#ffd23a'), X - s, Y - s, s * 2, s * 2); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  else { c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 18; k++) { const X = W * (k * .271 % 1) + sin(t * .7 + k * 2) * 46, Y = H * (.12 + k * .173 % .62) + cos(t * .9 + k) * 26, s = 13 * u; c.globalAlpha = .35 + .6 * Math.abs(sin(t * 1.6 + k * 1.7)); c.drawImage(glow(k % 2 ? '#d8ff6a' : '#7ffff0'), X - s, Y - s, s * 2, s * 2); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
}
function drawTiny(c, t) { const p = GEM[t].p; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 16; c.stroke(p); c.strokeStyle = c.fillStyle = GEM[t].c[1]; c.lineWidth = 4; c.stroke(p); c.fill(p); gloss(c, -12, -14, 9, 6, -.5, .9); }

/* ---- board ---- */
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
function paintBoard(c, n, s, pad, A) {
  const w = n * s, o = pad;
  c.save(); c.globalAlpha = .26; c.fillStyle = '#22125c'; c.fill(rr(-o, -o + 12, w + o * 2, w + o * 2, 30)); c.restore();
  const F = rr(-o, -o, w + o * 2, w + o * 2, 28); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(F); c.fillStyle = vgrad(c, -o, w + o, ...A.frame); c.fill(F);
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.stroke(rr(-o + 2, -o + 2, w + o * 2 - 4, w + o * 2 - 4, 26));
  const I = rr(-4, -4, w + 8, w + 8, 17); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(I); c.fillStyle = A.cell[1]; c.fill(I); c.save(); c.clip(I);
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { c.fillStyle = (r + q) % 2 ? A.cell[0] : A.cell[1]; c.fillRect(q * s, r * s, s, s); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2; c.stroke(rr(q * s + 3, r * s + 3, s - 6, s - 6, 11)); }
  c.fillStyle = vgrad(c, 0, w, 'rgba(255,255,255,.16)', 'rgba(255,255,255,.04)', 'rgba(255,255,255,0)'); c.fillRect(-9, -9, w + 18, w + 18); c.fillStyle = vgrad(c, -6, 12, 'rgba(10,0,60,.35)', 'rgba(10,0,40,0)'); c.fillRect(-9, -9, w + 18, 26); c.restore();
}

