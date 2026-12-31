/* Character rig: one skeleton for the whole cast, posed by numbers. cast.js holds the creatures.
   Origin is between the feet, y goes up as negative. A character is about 300 units tall. */
const TAU = Math.PI * 2, INK = '#22125c';
const sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ell = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, TAU); return p; };
const P = d => new Path2D(d);
const poly = (n, R, r, rot = -Math.PI / 2, x = 0, y = 0) => { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; p[i ? 'lineTo' : 'moveTo'](x + cos(a) * q, y + sin(a) * q); } p.closePath(); return p; };

/* form(): the house shading. Gradient body, shadow crescent lower right, light edge upper left, bold ink line. */
const crescents = new WeakMap();
function crescent(p, dx, dy) {
  let m = crescents.get(p); if (!m) crescents.set(p, m = {});
  const k = dx + ',' + dy;
  if (!m[k]) { const q = new Path2D(); q.rect(-600, -900, 1200, 1500); q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy])); m[k] = q; }
  return m[k];
}
function form(c, p, col, y0, y1, lw = 6, d = 8) {
  const g = c.createLinearGradient(-20, y0, 14, y1);
  g.addColorStop(0, col[0]); g.addColorStop(.62, col[1]); g.addColorStop(1, col[2]);
  c.fillStyle = g; c.fill(p);
  if (d) {
    c.save(); c.clip(p);
    c.globalAlpha *= .42; c.fillStyle = col[2]; c.fill(crescent(p, -d, -d * 1.1), 'evenodd');
    c.globalAlpha *= 1.7; c.fillStyle = col[0]; c.fill(crescent(p, d * .55, d * .7), 'evenodd');
    c.restore();
  }
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }
}
function gloss(c, x, y, rx, ry, r = -.5, a = .65) { c.save(); c.globalAlpha *= a; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); c.fill(); c.restore(); }
function line(c, pts, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
function tube(c, pts, w, col, ol = 6) { line(c, pts, w + ol * 2, INK); line(c, pts, w, col[1]); c.save(); c.translate(-w * .16, -w * .16); c.globalAlpha *= .75; line(c, pts, w * .32, col[0]); c.restore(); }

const HEAD = P('M0,-72 C54,-72 90,-42 90,4 C90,46 54,68 0,68 C-54,68 -90,46 -90,4 C-90,-42 -54,-72 0,-72Z');
const BODY = P('M-30,-114 C-10,-120 10,-120 30,-114 C50,-94 58,-60 51,-34 C44,-14 -44,-14 -51,-34 C-58,-60 -50,-94 -30,-114Z');
const BELLY = ell(0, -52, 32, 36), SHOE = P('M-20,2 C-24,-18 -8,-24 4,-22 C20,-20 28,-8 26,2 C24,8 -18,8 -20,2Z');
const HEART = P('M0,40 C-56,6 -46,-40 -18,-38 C-8,-37 -2,-30 0,-24 C2,-30 8,-37 18,-38 C46,-40 56,6 0,40Z');
const STAR = poly(5, 22, 11), LID = P('M-40,-60 H40 V0 Q0,8 -40,0Z');

/* ---- poses ---- */
const POSE0 = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, hx: 0, hy: 0, hr: 0, al: .5, el: -.3, ar: .5, er: -.3, ll: 0, lr: 0, eo: 1, eh: 0, es: 0, mo: 0, mc: .8, br: 0, by: 0, lx: 0, ly: 0, tear: 0, sw: 0, flap: 0, puff: 0, heart: 0, slosh: 0, fan: 1.05 };
const bump = (u, a, b) => u < a || u > b ? 0 : sin((u - a) / (b - a) * Math.PI);
const ANIMS = {
  idle: { d: 4, f: u => { const b = sin(u * TAU * 2); return { sy: 1 + b * .016, sx: 1 - b * .01, hy: b * 2.5, hr: sin(u * TAU) * .045, al: .5 + b * .06, ar: .5 - b * .06, lx: sin(u * TAU) * .7, eo: 1 - bump(u, .44, .49) - bump(u, .9, .94), sw: sin(u * TAU * 2), mc: .85 }; } },
  jump: { d: 1.2, f: u => {
    if (u < .2) { const k = sin(u / .2 * Math.PI / 2); return { sy: 1 - .2 * k, sx: 1 + .15 * k, al: .5 - .5 * k, ar: .5 - .5 * k, hy: 9 * k, eo: .8, mo: .1, mc: 1, sw: -k }; }
    if (u < .76) { const v = (u - .2) / .56, s = Math.abs(1 - 2 * v); return { y: -480 * v * (1 - v), sy: 1 + .13 * s, sx: 1 - .08 * s, al: 2.15, ar: 2.15, el: .15, er: .15, ll: 16 * (1 - s), lr: 16 * (1 - s), hy: -4, mo: .8, mc: 1, eo: 1.12, by: 6, sw: 2 * v - 1 }; }
    const k = bump(u, .76, .93); return { sy: 1 - .2 * k, sx: 1 + .16 * k, al: .5 + 1.2 * k, ar: .5 + 1.2 * k, hy: 9 * k, eh: 1, mo: .35, mc: 1, sw: k }; } },
  laugh: { d: 1.2, f: u => { const h = sin(u * TAU * 5), s = sin(u * TAU); return { hy: h * 4 - 3, hr: -.1 + s * .06, rot: s * .035, sy: 1 + h * .022, sx: 1 - h * .016, al: .75, el: -2.1, ar: .75, er: -2.1, eh: 1, mo: .85 + h * .15, mc: 1, by: 6, sw: h * .8 }; } },
  celebrate: { d: 1.1, f: u => { const v = (u * 2) % 1, up = 4 * v * (1 - v), s = u < .5 ? 1 : -1, k = sin(u * TAU); return { y: -34 * up, sy: 1 - .1 * (1 - up) + .05, sx: 1 + .06 * (1 - up), rot: k * .07, hr: -k * .1, al: 1.85 + .4 * k, ar: 1.85 - .4 * k, el: .15, er: .15, ll: s > 0 ? 12 * up : 0, lr: s < 0 ? 12 * up : 0, es: 1, mo: .75, mc: 1, by: 6, sw: k * 1.4 }; } },
  shock: { d: 1.4, f: u => { const k = Math.min(1, u * 6), w = sin(u * TAU * 14) * (1 - u); return { y: -26 * bump(u, 0, .25), rot: w * .03, al: 2.3 * k, ar: 2.3 * k, el: -.9, er: -.9, eo: 1.3, br: -.7, by: 14, mo: .95, mc: -.2, hy: -5, sy: 1 + .08 * k, sx: 1 - .04 * k, sw: 1.2 + w, flap: 1 }; } },
  love: { d: 1.6, f: u => { const b = sin(u * TAU * 2); return { heart: 1, hr: sin(u * TAU) * .12, rot: sin(u * TAU) * .04, y: -Math.abs(b) * 9, al: 1, ar: 1, el: -2.2, er: -2.2, mo: .5, mc: 1, sw: b }; } },
  angry: { d: 1, f: u => { const b = sin(u * TAU * 4); return { rot: b * .02, hy: 6 + b * 2, al: .7, ar: .7, el: .9 + b * .2, er: .9 - b * .2, br: 1.4, mo: .35, mc: -.7, eo: .85, sx: 1.05, sy: .96, sw: b, ll: Math.max(0, b) * 12 }; } },
  /* victory moves */
  roar: { d: 1.8, f: u => { const k = u < .25 ? u / .25 : u < .8 ? 1 : (1 - u) / .2, w = sin(u * TAU * 12) * k; return u < .25 ? { sy: 1 - .14 * k, sx: 1 + .1 * k, hy: 8 * k, al: .3, ar: .3, eo: .3, br: .6 } : { hr: w * .03, y: -14 * k, al: .5 + 1.5 * k, ar: .5 + 1.5 * k, el: .5, er: .5, mo: k, mc: .9, br: k, sy: 1 + .1 * k, sx: 1 + .02 * k, puff: k, sw: 1.4 * k + w * .3, by: 4 }; } },
  twirl: { d: 1.5, f: u => { const s = cos(u * TAU * 2); return { y: -40 - 24 * sin(u * TAU), sx: Math.abs(s) < .12 ? .12 : s, al: 1.7, ar: 1.7, el: .3, er: .3, ll: 12, lr: 6, eh: 1, mo: .7, mc: 1, flap: .5 + .5 * sin(u * TAU * 4), sw: 1.2 }; } },
  flex: { d: 1.6, f: u => { const k = u < .5 ? 1 : -1, b = Math.abs(sin(u * TAU * 2)); return { x: k * 8, rot: k * .08, hr: -k * .12, al: 1.7, ar: 1.7, el: 1.5 + b * .3, er: 1.5 + b * .3, sx: 1.05 + b * .05, sy: 1 - b * .03, br: .8, mo: .3, mc: 1, eo: .8, flap: b, sw: k * b, lx: k }; } },
  sumo: { d: 2, f: u => { const s = u < .5 ? 1 : -1, v = u * 2 % 1, k = bump(v, 0, .7), hit = bump(v, .7, 1); return { rot: s * k * .2, x: s * -10 * k, ll: s > 0 ? 46 * k : 0, lr: s < 0 ? 46 * k : 0, al: 1.1 + k * .5, ar: 1.1 + k * .5, el: -.7, er: -.7, sy: 1 - hit * .16, sx: 1 + hit * .12, hy: hit * 9, br: .7, mo: hit * .8, mc: .7, sw: s * k * 1.4, slosh: s * k }; } },
  charm: { d: 2, f: u => { const b = sin(u * TAU * 2), k = sin(u * TAU); return { x: k * 12, rot: k * .08, hr: -k * .14, y: -Math.abs(b) * 10, al: 1.9 + .3 * b, ar: .8, el: .2, er: -2.4, eh: u > .5 ? 1 : 0, mo: .4, mc: 1, fan: 1.3 + .25 * b, sw: k * 1.5, lx: k }; } },
  stomp: { d: 1.2, f: u => { const v = u * 2 % 1, up = 4 * v * (1 - v), s = u < .5 ? 1 : -1; return { y: -54 * up, al: 2.4, ar: 2.4, el: -.2, er: -.2, rot: s * .05 * up, sy: up < .25 ? .84 + up * .64 : 1.05, sx: up < .25 ? 1.12 : .98, mo: .9, mc: 1, by: 7, eo: 1.1, ll: 14 * up, lr: 14 * up, sw: s * up * 1.4 }; } },
  flip: { d: 1.6, f: u => { if (u < .18) { const k = u / .18; return { sy: 1 - .22 * k, sx: 1 + .16 * k, hy: 9 * k, al: .1, ar: .1, eo: .7 }; } if (u < .75) { const v = (u - .18) / .57; return { y: -640 * v * (1 - v) - 150 * bump(v, .15, .85), rot: -TAU * v * v * (3 - 2 * v), al: 2, ar: 2, ll: 20, lr: 20, mo: .8, mc: 1, eh: 1, sw: 1 }; } const k = bump(u, .75, .9); return { sy: 1 - .2 * k, sx: 1 + .16 * k, al: 2, ar: 2, mo: .8, mc: 1, es: 1, sw: k }; } },
  glide: { d: 2.4, f: u => { const k = sin(u * TAU), s = cos(u * TAU) > 0 ? 1 : -1, v = u * 6 % 1; return { x: k * 44, rot: -s * .09, hr: s * .1, hy: Math.abs(sin(u * TAU * 3)) * 5, ll: u * 6 % 2 < 1 ? 16 * sin(v * Math.PI) : 0, lr: u * 6 % 2 >= 1 ? 16 * sin(v * Math.PI) : 0, al: .9, ar: .9, el: -1.2, er: -1.2, eo: .55, mc: .9, sw: s }; } },
  sad: { d: 4, f: u => { const b = sin(u * TAU); return { sy: .95 + b * .014, sx: 1.03, hy: 12 + b * 3, hx: 3 * b, hr: .1 + b * .04, al: .14, ar: .14, el: -.1, er: -.1, eo: .62, br: -1, mc: -.9, mo: .06, ly: .7, lx: -.3, tear: 1, sw: -.8 + b * .2 }; } },
  dance: { d: 2.4, f: u => {
    const b = sin(u * TAU * 4), k = sin(u * TAU * 2), spin = u > .75 ? (u - .75) / .25 : 0;
    return { x: k * 16, y: -Math.abs(b) * 12 - (spin ? 26 * sin(spin * Math.PI) : 0), rot: k * .1, hr: -k * .16, hx: -k * 6, sy: 1 + Math.abs(b) * .05 - .02, sx: spin ? cos(spin * TAU) || .05 : 1, al: spin ? 2.2 : 1.45 + k * .75, ar: spin ? 2.2 : 1.45 - k * .75, el: .3 * k, er: -.3 * k, ll: k > .3 ? 14 * k : 0, lr: k < -.3 ? -14 * k : 0, eh: u > .5 ? 1 : 0, mo: .6, mc: 1, by: 5, lx: k, sw: k * 1.6 }; } },
  think: { d: 3, f: u => { const b = sin(u * TAU); return { sy: 1 + b * .012, hr: .09 + b * .03, hy: b * 2, al: .5, ar: .55, er: -2.75, lx: .6 + .3 * b, ly: .6, br: .3, by: 3, mc: .3, eo: .95 - bump(u, .5, .56), sw: b * .7 }; } },
  cast: { d: .9, f: u => { const k = u < .3 ? u / .3 : 1, w = sin(u * TAU * 6) * (1 - u); return { rot: -.09 + .16 * k, y: -20 * bump(u, .1, .5), al: 2.1 + w * .1, ar: 2.1 - w * .1, hr: -.08, hy: -4, sy: 1 + .07 * k, sx: 1 - .03 * k, br: .9, mo: .9, mc: .9, eo: 1.1, sw: 1.4 * k + w }; } },
};
function pose(name, t) { const a = ANIMS[name]; return Object.assign({}, POSE0, a.f((t / a.d % 1 + 1) % 1)); }
/* a creature's own habit colours the calm loops */
function poseOf(h, name, t) { const p = pose(name, t); if (h.habit && (name === 'idle' || name === 'think' || h.legless)) h.habit((t / 4 % 1 + 1) % 1, p); return p; }
function mixPose(a, b, k) { const o = {}; for (const i in b) o[i] = i === 'eh' || i === 'es' || i === 'heart' ? (k > .5 ? b[i] : a[i]) : lerp(a[i] ?? 0, b[i], k); return o; }

/* ---- shared face parts ---- */
function eye(c, side, p, o) {
  const s = o.s || 1; c.save(); c.translate(side * o.x + p.lx * 5, o.y + p.ly * 3); c.scale(s, s);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK;
  if (p.es > .5) { c.rotate(side * .1); c.fillStyle = '#ffd92e'; c.lineWidth = 11; c.stroke(STAR); c.strokeStyle = '#ffb800'; c.lineWidth = 3; c.stroke(STAR); c.fill(STAR); gloss(c, -5, -7, 4, 3); c.restore(); return; }
  if (p.heart > .5) { c.rotate(side * .1); c.translate(0, 2); c.scale(.62, .62); c.lineWidth = 16; c.stroke(HEART); c.fillStyle = '#ff3d6e'; c.fill(HEART); gloss(c, -14, -20, 9, 6); c.restore(); return; }
  if (p.eh > .5) { c.lineWidth = 8; c.beginPath(); c.moveTo(-17, 7); c.quadraticCurveTo(0, -23, 17, 7); c.stroke(); c.restore(); return; }
  if (p.eo < .14) { c.lineWidth = 8; c.beginPath(); c.moveTo(-17, 2); c.quadraticCurveTo(0, 13, 17, 2); c.stroke(); c.restore(); return; }
  const w = 20, h = 24 * Math.max(1, p.eo), e = EYE; c.save(); c.scale(1, Math.max(1, p.eo));
  c.fillStyle = '#fff'; c.fill(e); c.save(); c.clip(e);
  c.fillStyle = '#c9b8f0'; c.fill(crescent(e, 0, 7), 'evenodd');
  c.translate(p.lx * 5 - side * 3, p.ly * 5 + 2);
  const g = c.createLinearGradient(0, -15, 0, 15); g.addColorStop(0, o.iris[1]); g.addColorStop(1, o.iris[0]);
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 16.5, 0, TAU); c.fill(); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 13.5, 0, TAU); c.fill();
  c.fillStyle = '#180430'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-5, -6, 5.2, 0, TAU); c.fill(); c.beginPath(); c.arc(6, 6, 2.6, 0, TAU); c.fill();
  c.restore();
  if (p.eo < .98) { c.save(); c.clip(e); c.translate(0, -24 + (1 - p.eo) * 48); c.rotate(side * p.br * -.3); c.fillStyle = o.lid; c.fill(LID); c.lineWidth = 6; c.stroke(LID); c.restore(); }
  c.lineWidth = 5; c.stroke(e); c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, w, 24, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  if (o.lash) { c.lineWidth = 5; for (const a of [.35, .75]) { const X = side * cos(a) * 20, Y = -sin(a) * 24; c.beginPath(); c.moveTo(X, Y); c.lineTo(X * 1.42, Y * 1.36); c.stroke(); } }
  c.restore(); c.restore();
}
const EYE = ell(0, 0, 20, 24);
function brow(c, side, p, o) { c.save(); c.translate(side * o.x + p.lx * 5, o.y - 37 * (o.s || 1) - p.by); c.rotate(side * p.br * -.42); line(c, [-14, 2, 0, -6, 14, 2], 8, o.brow || INK); c.restore(); }
function mouth(c, p, x, y, w) {
  c.save(); c.translate(x + p.lx * 5, y + p.ly * 3); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; w *= 1 + p.mo * .32 * (w < 30 ? 1 : .1);
  const top = p.mc > 0 ? p.mc * 7 : p.mc * 20, cy = -p.mc * 4;
  if (p.mo < .09) { c.lineWidth = 6; c.beginPath(); c.moveTo(-w, cy); c.quadraticCurveTo(0, p.mc * 19, w, cy); c.stroke(); }
  else {
    const q = new Path2D(), bot = top + 12 + p.mo * 27; q.moveTo(-w, cy); q.quadraticCurveTo(0, top, w, cy); q.bezierCurveTo(w * .95, bot * .8, w * .4, bot, 0, bot * .92); q.bezierCurveTo(-w * .4, bot, -w * .95, bot * .8, -w, cy); q.closePath();
    c.fillStyle = '#6d0a3d'; c.fill(q); c.save(); c.clip(q);
    c.fillStyle = '#ff5f8f'; c.beginPath(); c.ellipse(0, bot * .98, w * .62, bot * .42, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-w, cy - 6); c.quadraticCurveTo(0, top - 6, w, cy - 6); c.lineTo(w, cy + 6); c.quadraticCurveTo(0, top + 9, -w, cy + 6); c.fill();
    c.restore(); c.lineWidth = 6; c.stroke(q);
  }
  c.restore();
}
function cheeks(c, p, x, y, col = '#ff6fae') { c.save(); c.globalAlpha *= .55; c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * x + p.lx * 5, y, 14, 9, 0, 0, TAU); c.fill(); } c.restore(); }
function button(c, x, y, r, col) { const p = ell(x, y, r, r); form(c, p, col, y - r, y + r, 4, 2); gloss(c, x - r * .3, y - r * .35, r * .3, r * .2); }

const PAL = { gold: ['#fff39a', '#ffc81f', '#e07a00'], white: ['#ffffff', '#f1ecff', '#b9a8e6'], pink: ['#ff9ad2', '#ff3d9e', '#b80d78'], purple: ['#c07bff', '#8a2ff0', '#6c22d8'], blue: ['#7fe3ff', '#1f9dff', '#1c60ec'], red: ['#ff8a7a', '#f5304e', '#d01f58'], teal: ['#8dfbe6', '#17cdbd', '#0fa9b4'], dark: ['#6b52b8', '#4c33ad', '#2f1a80'] };
const BEAK = P('M-26,4 C-18,-10 -8,-18 0,-18 C8,-18 18,-10 26,4 C14,14 -14,14 -26,4Z');
function nose(c, p, y, rx, ry, col) { c.save(); c.translate(p.lx * 7, p.ly * 3); const q = P(`M${-rx},${y - 3} C${-rx},${y - ry} ${rx},${y - ry} ${rx},${y - 3} C${rx},${y + 4} 5,${y + ry} 0,${y + ry} C-5,${y + ry} ${-rx},${y + 4} ${-rx},${y - 3}Z`); form(c, q, col, y - ry, y + ry, 5, 0); gloss(c, -4, y - 3, 4, 2, 0, .8); c.restore(); }

function arm(c, h, s, a, e) {
  const X = s * 42, Y = -94, up = clamp((a - 1) / .9, 0, 1) * .5 + 1, L = 34 * up, x1 = X + s * sin(a) * L, y1 = Y + cos(a) * L, b = a + e, x2 = x1 + s * sin(b) * 28 * up, y2 = y1 + cos(b) * 28 * up;
  tube(c, [X, Y, x1, y1, x2, y2], 19, h.sleeve, 6);
  c.save(); c.translate(x2, y2); if (h.hand) { c.save(); h.hand(c, s); c.restore(); }
  c.rotate(-s * b); form(c, MITT, h.limb, -16, 18, 6, 4); form(c, s > 0 ? THUMB_R : THUMB_L, h.limb, -6, 8, 5, 0); c.restore();
}
const MITT = ell(0, 5, 16, 17), THUMB_L = ell(12, -1, 7, 8), THUMB_R = ell(-12, -1, 7, 8);

function drawChar(c, h, p, x, y, scale, flip = 1, shadow = true) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  if (shadow) { const k = 1 + p.y / 320; c.save(); c.globalAlpha *= .38 * Math.max(.35, k); c.fillStyle = '#16023a'; c.beginPath(); c.ellipse(p.x, 4, 76 * Math.max(.5, k), 15 * Math.max(.5, k), 0, 0, TAU); c.fill(); c.restore(); }
  c.scale(flip, 1); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.sx, p.sy);
  h.back(c, p);
  if (!h.legless) for (const s of [-1, 1]) { const l = s < 0 ? p.ll : p.lr; tube(c, [s * 24, -34, s * 27, -14 - l], 21, h.limb, 6); c.save(); c.translate(s * 29, -6 - l); c.scale(s, 1); c.rotate(l * .02); form(c, SHOE, h.shoe, -22, 6, 6, 4); gloss(c, 0, -13, 7, 3, -.2, .6); c.restore(); }
  h.torso(c, p);
  const L = p.al > 1.25, R = p.ar > 1.25 || p.er < -2.3;
  if (!L) arm(c, h, -1, p.al, p.el); if (!R) arm(c, h, 1, p.ar, p.er);
  if (h.neck) h.neck(c, p);
  c.save(); c.translate(p.hx, -164 + p.hy); c.translate(0, 50); c.rotate(p.hr); c.translate(0, -50);
  h.ears(c, p); h.head(c, p); cheeks(c, p, ...h.cheek);
  if (h.mouth) mouth(c, p, h.mouth[0], h.mouth[1], h.mouth[2]);
  for (const s of [-1, 1]) { eye(c, s, p, h.eye); if (!h.nobrow) brow(c, s, p, h.eye); }
  h.front(c, p);
  if (p.tear > .4) { const t = performance.now() / 1400 % 1; c.fillStyle = '#7fe3ff'; c.strokeStyle = INK; for (const s of [-1, 1]) { const q = (t + (s > 0 ? .5 : 0)) % 1; c.save(); c.translate(s * (h.eye.x + 9), h.eye.y + 22 + q * 44); c.globalAlpha *= 1 - q * q; c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(11, 3, 7, 11, 0, 11); c.bezierCurveTo(-7, 11, -11, 3, 0, -12); c.lineWidth = 6; c.stroke(); c.fill(); gloss(c, -2, 4, 2, 3, 0, .9); c.restore(); } }
  c.restore();
  if (L) arm(c, h, -1, p.al, p.el); if (R) arm(c, h, 1, p.ar, p.er);
  c.restore();
}
function portrait(cv, h, name = 'idle', t = .3) {
  const n = cv.width, c = cv.getContext('2d'); c.clearRect(0, 0, n, n); const s = n / (h.fit || 262);
  drawChar(c, h, poseOf(h, name, t), n / 2, n * .52 + (170 + (h.drop || 0)) * s, s, 1, false);
}
/* an actor remembers its animation, blends between them and falls back to a base loop */
class Actor {
  constructor(h) { this.h = h; this.base = 'idle'; this.cur = 'idle'; this.t = Math.random() * 3; this.k = 1; this.until = 0; this.from = null; }
  play(n, secs = 0) { if (this.cur === n) { this.until = secs; return; } this.from = this.now(); this.cur = n; this.t = 0; this.k = 0; this.until = secs; }
  loop(n) { this.base = n; if (!this.until) this.play(n); }
  step(dt) { this.t += dt; this.k = Math.min(1, this.k + dt * 7); if (this.until && (this.until -= dt) <= 0) { this.until = 0; this.play(this.base); } }
  now() { const p = poseOf(this.h, this.cur, this.t); return this.k < 1 && this.from ? mixPose(this.from, p, this.k) : p; }
  draw(c, x, y, s, flip) { drawChar(c, this.h, this.now(), x, y, s, flip); }
}
