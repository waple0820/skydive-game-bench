  // ---------- games ----------
  // make(rnd) returns { s: state, tick, down, move, up, key, info }; how it looks is SKIN[name] in the skins file.
  // tick(dt) runs in seconds at real speed and never waits for the player. opt.hover: gets mouse moves without a button held. opt.redo: can be dealt again.
  var LV = [], TEST = {};
  function def(name, goal, make, opt) { opt = opt || {}; LV.push({ name: name, goal: goal, hover: !!opt.hover, redo: !!opt.redo, make: function (r) { var G = make(r); if (!G.draw) G.draw = function () { SKIN[name](G.s); }; return G; } }); }

  def("Brick Breaker", "Move the mouse to steer the paddle and click to serve. Break every brick. Each ball you drop brings back 6 bricks.", function (r) {
    var V = 560, s = { b: range(32, function (i) { return { x: 75 + i % 8 * 131.5, y: 64 + Math.floor(i / 8) * 42, c: Math.floor(i / 8) }; }), px: 600, tx: 600, x: 600, y: 574, dx: 0, dy: 0, go: false }; s.all = s.b.slice();
    return { s: s, info: function () { return "" + s.b.length + " bricks left"; },
      tick: function (dt) {
        s.px += clamp(s.tx - s.px, -1400 * dt, 1400 * dt); if (!s.go) { s.x = s.px; s.y = 574; return; }
        s.x += s.dx * dt; s.y += s.dy * dt; if (s.x < 11) s.dx = Math.abs(s.dx); if (s.x > W - 11) s.dx = -Math.abs(s.dx); if (s.y < 11) s.dy = Math.abs(s.dy);
        if (s.dy > 0 && s.y > 574 && s.y < 600 && Math.abs(s.x - s.px) < 98) { var a = (s.x - s.px) / 98 * 1.05; s.dx = V * Math.sin(a); s.dy = -V * Math.cos(a); }
        for (var i = 0; i < s.b.length; i++) { var b = s.b[i], nx = clamp(s.x, b.x, b.x + 126), ny = clamp(s.y, b.y, b.y + 36); if (Math.hypot(s.x - nx, s.y - ny) < 11) { if (Math.abs(s.x - nx) > Math.abs(s.y - ny)) s.dx = Math.abs(s.dx) * (s.x > nx ? 1 : -1); else s.dy = Math.abs(s.dy) * (s.y > ny ? 1 : -1); s.b.splice(i, 1); pop(b.x + 63, b.y + 18, ["#ff4f5e", "#ff9a3d", "#ffd43d", "#3ddc97"][b.c], 12); if (!s.b.length) return E.win(); break; } }
        if (s.y > H + 20) { E.miss(s.x, 610); s.go = false; mix(s.all.filter(function (b) { return s.b.indexOf(b) < 0; }), r).slice(0, 6).forEach(function (b) { s.b.push(b); }); }
      },
      move: function (x) { s.tx = clamp(x, 85, W - 85); }, down: function (x) { s.tx = clamp(x, 85, W - 85); if (!s.go) { s.go = true; var a = r() * .8 - .4; s.dx = V * Math.sin(a); s.dy = -V * Math.cos(a); } } };
  }, { hover: true });

  def("Snake", "Press an arrow key to set off, then eat 10 apples. If you hit a wall or yourself you start again short, but keep your count.", function (r) {
    var C = 24, R = 12, s = { C: C, R: R, eat: 0, dir: null, c: 49, x: 12, y: 26 }, acc = 0, turn = [];
    function food() { do { s.food = int(r, 0, C * R - 1); } while (s.body.indexOf(s.food) >= 0); }
    function home() { s.body = [6 * C + 5, 6 * C + 4, 6 * C + 3]; s.dir = null; turn = []; acc = 0; } home(); food();
    return { s: s, info: function () { return "Eaten " + s.eat + " / 10"; },
      tick: function (dt) {
        if (!s.dir) { if (!turn.length) return; s.dir = turn.shift(); acc = 0; }
        acc += dt; if (acc < .15) return; acc = 0; if (turn.length) s.dir = turn.shift();
        var x = s.body[0] % C + s.dir[0], y = Math.floor(s.body[0] / C) + s.dir[1], t = y * C + x;
        if (x < 0 || y < 0 || x >= C || y >= R || s.body.slice(0, -1).indexOf(t) >= 0) { var h = s.body[0]; E.miss(s.x + (h % C + .5) * s.c, s.y + (Math.floor(h / C) + .5) * s.c); home(); if (s.body.indexOf(s.food) >= 0) food(); return; }
        s.body.unshift(t); if (t === s.food) { pop(s.x + (x + .5) * s.c, s.y + (y + .5) * s.c, "#e2342f"); if (++s.eat >= 10) return E.win(); food(); } else s.body.pop();
      },
      key: function (k) { var d = DIR[k]; if (!d) return; var l = turn.length ? turn[turn.length - 1] : s.dir; if (!l && d[0] === -1) return; if (l && l[0] === -d[0] && l[1] === -d[1]) return; if (l === d) return; if (turn.length < 3) turn.push(d); } };
  });

  def("Space Squadron", "Move the mouse to steer. The ship fires by itself. Dodge the shots and destroy two waves before they reach the red line. If you are hit or they get through, the wave starts again.", function (r) {
    var s = { x: 600, tx: 600, wave: 0, e: [], b: [], f: [], dir: 1, cd: 0, ec: 1.2, safe: 0 }, stars = range(70, function () { return [r() * W, r() * H, 1 + r() * 2]; });
    function wave() { s.wave++; s.dir = 1; s.e = range(21, function (i) { return { x: 240 + i % 7 * 100, y: 70 + Math.floor(i / 7) * 66, k: Math.floor(i / 7) }; }); s.b = []; } wave();
    function hurt(x, y) { E.miss(x, y); s.f = []; s.safe = 1.5; s.wave--; wave(); }
    return { s: s, info: function () { return "Wave " + s.wave + " / 2 · enemies left " + s.e.length; },
      tick: function (dt) {
        s.x += clamp(s.tx - s.x, -900 * dt, 900 * dt); s.safe -= dt; if ((s.cd -= dt) <= 0) { s.cd = .3; s.b.push({ x: s.x, y: 560 }); }
        var v = (55 + (21 - s.e.length) * 7) * dt * s.dir, turn = s.e.some(function (e) { return e.x + v < 40 || e.x + v > W - 40; }); s.e.forEach(function (e) { if (turn) e.y += 22; else e.x += v; }); if (turn) s.dir = -s.dir;
        if ((s.ec -= dt) <= 0) { s.ec = .75; var q = s.e[int(r, 0, s.e.length - 1)]; s.f.push({ x: q.x, y: q.y + 20 }); }
        s.b.forEach(function (b) { b.y -= 800 * dt; var i = s.e.findIndex(function (e) { return Math.abs(e.x - b.x) < 30 && Math.abs(e.y - b.y) < 24; }); if (i >= 0) { pop(s.e[i].x, s.e[i].y, ["#ff6a4d", "#ffbf3a", "#35cfae"][s.e[i].k], 18); s.e.splice(i, 1); b.y = -99; } }); s.b = s.b.filter(function (b) { return b.y > -20; });
        if (!s.e.length) { if (s.wave >= 2) return E.win(); return wave(); }
        s.f.forEach(function (b) { b.y += 290 * dt; }); s.f = s.f.filter(function (b) { return b.y < H + 20; });
        if (s.safe <= 0 && s.f.some(function (b) { return Math.hypot(b.x - s.x, b.y - 585) < 27; })) hurt(s.x, 585); else if (s.e.some(function (e) { return e.y > 505; })) hurt(600, 530);
      },
      move: function (x) { s.tx = clamp(x, 30, W - 30); }, down: function (x) { s.tx = clamp(x, 30, W - 30); } };
  }, { hover: true });

  def("Dusk Runner", "The runner never stops. Press Space or click to jump over crates and gaps, all the way to the finish. A crash sends you back to the last flag.", function (r) {
    var s = { d: 0, y: 520, vy: 0, o: [], cp: [0], end: 0 }, x = 900, G = 520;
    for (var i = 0; i < 12; i++) { var k = int(r, 0, 2), o = k === 2 ? { x: x, w: 130, gap: true } : { x: x, w: k ? 44 : 60, h: k ? 84 : 52 }; s.o.push(o); x += o.w + int(r, 400, 580); if (i % 4 === 3) { s.cp.push(x - 250); x += 300; } } s.end = x;
    function floor(q) { return s.o.some(function (o) { return o.gap && q > o.x && q < o.x + o.w; }) ? 9999 : G; }
    return { s: s, info: function () { return "Progress " + Math.min(100, Math.floor(s.d / s.end * 100)) + "%"; },
      tick: function (dt) {
        s.d += 430 * dt; s.vy += 2400 * dt; s.y += s.vy * dt; var f = floor(s.d); if (s.y >= f && s.y < f + 40) { s.y = f; s.vy = 0; }
        var hit = s.y > 620 || s.o.some(function (o) { return !o.gap && s.d + 15 > o.x && s.d - 15 < o.x + o.w && s.y > G - o.h + 4; });
        if (hit) { E.miss(240, Math.min(600, s.y - 30)); s.d = s.cp.filter(function (c) { return c <= s.d; }).pop(); s.y = G; s.vy = 0; } else if (s.d >= s.end) E.win();
      },
      key: function (k) { if (k === " " || k === "ArrowUp" || k === "w") jump(); }, down: function () { jump(); } }; function jump() { if (s.y === G) { s.vy = -900; s.y -= 1; } }
  });

  def("Road Crossing", "Use the arrow keys to move one step at a time, from the bottom to the grass at the top, without touching a car. Cross 3 times.", function (r) {
    var c = 64, C = 18, X = 24, s = { c: c, C: C, X: X, row: 9, col: 9, n: 0, t: 0, L: {} };
    [1, 2, 3, 4, 6, 7, 8].forEach(function (k) { var v = int(r, 95, 210) * (r() < .5 ? -1 : 1), len = int(r, 90, 160), n = int(r, 3, 4), P = 1400; s.L[k] = { v: v, len: len, P: P, at: range(n, function (i) { return i * P / n + r() * 70; }), col: int(r, 0, 5) }; });
    s.cars = function (k, t) { var l = s.L[k]; return l ? l.at.map(function (a) { return ((a + l.v * t) % l.P + l.P) % l.P - 170; }) : []; };
    s.hit = function (row, col, t) { var x = X + (col + .5) * c; return s.cars(row, t).some(function (q) { return x + 20 > q && x - 20 < q + s.L[row].len; }); };
    return { s: s, info: function () { return "Crossings " + s.n + " / 3"; },
      tick: function (dt) { s.t += dt; if (s.hit(s.row, s.col, s.t)) { E.miss(X + (s.col + .5) * c, (s.row + .5) * c); s.row = 9; s.col = 9; } },
      key: function (k) { var d = DIR[k]; if (!d) return; s.col = clamp(s.col + d[0], 0, C - 1); s.row = clamp(s.row + d[1], 0, 9); if (s.row === 0) { if (++s.n >= 3) return E.win(); s.row = 9; s.col = 9; } } };
  });

  // shared by golf and pool
  function bounce(b, q, e) { var nx = clamp(b.x, q.x, q.x + q.w), ny = clamp(b.y, q.y, q.y + q.h), dx = b.x - nx, dy = b.y - ny, d = Math.hypot(dx, dy); if (d >= b.r || !d) return; dx /= d; dy /= d; b.x = nx + dx * b.r; b.y = ny + dy * b.r; var v = b.vx * dx + b.vy * dy; if (v < 0) { b.vx -= (1 + e) * v * dx; b.vy -= (1 + e) * v * dy; } }

  function golfStep(s, b, dt) { b.x += b.vx * dt; b.y += b.vy * dt; var f = Math.exp(-dt), v; b.vx *= f; b.vy *= f; if (b.x < 50 + b.r) { b.x = 50 + b.r; b.vx = Math.abs(b.vx) * .8; } if (b.x > 1150 - b.r) { b.x = 1150 - b.r; b.vx = -Math.abs(b.vx) * .8; } if (b.y < 40 + b.r) { b.y = 40 + b.r; b.vy = Math.abs(b.vy) * .8; } if (b.y > 600 - b.r) { b.y = 600 - b.r; b.vy = -Math.abs(b.vy) * .8; } s.w.forEach(function (q) { bounce(b, q, .8); }); v = Math.hypot(b.vx, b.vy); if (v < 620 && Math.hypot(b.x - s.hx, b.y - s.hy) < 20) return "in"; if (v < 16) { b.vx = b.vy = 0; return "stop"; } return ""; }
  TEST.golfStep = golfStep;
  def("Mini Golf", "Press on the white ball, drag the way you want to hit it, and let go. A longer drag hits harder. Walls bounce. Finish 3 holes.", function (r) {
    var s = { n: 0, b: { r: 12 }, aim: null };
    function hole() { s.b.x = 120; s.b.y = int(r, 100, 540); s.b.vx = s.b.vy = 0; s.hx = 1070; s.hy = int(r, 100, 540); s.w = []; s.gap = []; mix([[390], [470, 820], [330, 620, 890]][s.n].slice(), r).sort(function (a, b) { return a - b; }).forEach(function (x) { var y = int(r, 60, 440), h = 135; s.gap.push([x + 13, y + h / 2]); s.w.push({ x: x, y: 40, w: 26, h: y - 40 }, { x: x, y: y + h, w: 26, h: 600 - y - h }); }); } hole();
    return { s: s, info: function () { return "Holes " + s.n + " / 3"; }, still: function () { return !s.b.vx && !s.b.vy; },
      tick: function (dt) { if (!s.b.vx && !s.b.vy) return; if (golfStep(s, s.b, dt) === "in") { if (++s.n >= 3) return E.win(); hole(); } },
      down: function (x, y) { if (!s.b.vx && !s.b.vy && near(x, y, s.b.x, s.b.y, 40)) s.aim = [x, y]; }, move: function (x, y) { if (s.aim) s.aim = [x, y]; },
      up: function () { if (!s.aim) return; var dx = s.aim[0] - s.b.x, dy = s.aim[1] - s.b.y, d = Math.hypot(dx, dy); s.aim = null; if (d < 15) return; var v = Math.min(350, d) * 4 / d; s.b.vx = dx * v; s.b.vy = dy * v; } };
  });

  var POCK = [[100, 70], [600, 62], [1100, 70], [100, 570], [600, 578], [1100, 570]];
  function poolStep(B, dt) { // returns indexes potted in this step
    var out = [], f = Math.exp(-.8 * dt); B.forEach(function (b) { if (b.gone) return; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= f; b.vy *= f; if (Math.hypot(b.vx, b.vy) < 9) b.vx = b.vy = 0; });
    for (var i = 0; i < B.length; i++) for (var j = i + 1; j < B.length; j++) { var a = B[i], b = B[j]; if (a.gone || b.gone) continue; var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 32 || !d) continue; dx /= d; dy /= d; var o = (32 - d) / 2; a.x -= dx * o; a.y -= dy * o; b.x += dx * o; b.y += dy * o; var v = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy; if (v > 0) { v *= .97; a.vx -= v * dx; a.vy -= v * dy; b.vx += v * dx; b.vy += v * dy; } }
    B.forEach(function (b, i) { if (b.gone) return; if (POCK.some(function (p) { return Math.hypot(b.x - p[0], b.y - p[1]) < 33; })) { b.gone = true; b.vx = b.vy = 0; out.push(i); return; } if (b.x < 116) { b.x = 116; b.vx = Math.abs(b.vx) * .85; } if (b.x > 1084) { b.x = 1084; b.vx = -Math.abs(b.vx) * .85; } if (b.y < 86) { b.y = 86; b.vy = Math.abs(b.vy) * .85; } if (b.y > 554) { b.y = 554; b.vy = -Math.abs(b.vy) * .85; } }); return out;
  }
  TEST.poolStep = poolStep;
  def("Pool", "Press on the white ball, drag the way you want to hit it, and let go. A longer drag hits harder. Pot all 6 colored balls. Potting the white ball is a mistake.", function (r) {
    var s = { B: [{ x: 320, y: 320, vx: 0, vy: 0 }], aim: null }; while (s.B.length < 7) { var x = int(r, 480, 1010), y = int(r, 140, 500); if (s.B.every(function (b) { return Math.hypot(b.x - x, b.y - y) > 70; })) s.B.push({ x: x, y: y, vx: 0, vy: 0 }); }
    s.still = function () { return s.B.every(function (b) { return !b.vx && !b.vy; }) && !s.B[0].gone; };
    return { s: s, info: function () { return "Potted " + s.B.filter(function (b, i) { return i && b.gone; }).length + " / 6"; },
      tick: function (dt) { poolStep(s.B, dt).forEach(function (i) { if (!i) E.miss(s.B[0].x, s.B[0].y); }); if (s.B.slice(1).every(function (b) { return b.gone; })) return E.win(); var w = s.B[0]; if (w.gone && s.B.every(function (b) { return !b.vx && !b.vy; })) { var q = [320, 320]; while (s.B.some(function (b, i) { return i && !b.gone && Math.hypot(b.x - q[0], b.y - q[1]) < 40; })) q = [int(r, 150, 500), int(r, 120, 520)]; w.x = q[0]; w.y = q[1]; w.gone = false; } },
      down: function (x, y) { if (s.still() && near(x, y, s.B[0].x, s.B[0].y, 40)) s.aim = [x, y]; }, move: function (x, y) { if (s.aim) s.aim = [x, y]; },
      up: function () { if (!s.aim) return; var b = s.B[0], dx = s.aim[0] - b.x, dy = s.aim[1] - b.y, d = Math.hypot(dx, dy); s.aim = null; if (d < 15) return; var v = Math.min(350, d) * 4.4 / d; b.vx = dx * v; b.vy = dy * v; } };
  });

  function shellStep(s, b, dt) { b.vx += s.wind * dt; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; var i = s.T.findIndex(function (t) { return !t.hit && Math.hypot(t.x - b.x, t.y - b.y) < 36; }); if (i >= 0) return i + 1; if (b.y > 600 || b.x < -300 || b.x > 1500 || s.P.some(function (p) { return b.x > p.x - 8 && b.x < p.x + p.w + 8 && b.y > 600 - p.h; })) return -1; return 0; }
  TEST.shellStep = shellStep;
  def("Catapult", "Press on the catapult at the lower left, drag the way you want to shoot, and let go. A longer drag shoots farther. Mind the wind. Hit all 5 targets.", function (r) {
    var s = { b: null, aim: null, trail: [], o: { x: 110, y: 520 } }; function gust() { s.wind = int(r, -9, 9) * 10; } gust();
    s.P = [[360, 460], [600, 700], [860, 960]].map(function (q) { return { x: int(r, q[0], q[1]), w: 56, h: int(r, 130, 330) }; }); s.T = s.P.map(function (p) { return { x: p.x + 28, y: 600 - p.h - 28 }; }).concat([[s.P[0], s.P[1]], [s.P[2], { x: 1180 }]].map(function (q) { return { x: (q[0].x + 56 + q[1].x) / 2, y: 572 }; }));
    return { s: s, info: function () { return "Targets hit " + s.T.filter(function (t) { return t.hit; }).length + " / 5"; },
      tick: function (dt) { if (!s.b) return; var k = shellStep(s, s.b, dt); s.trail.push([s.b.x, s.b.y]); if (!k) return; s.b = null; gust(); if (k > 0) { s.T[k - 1].hit = true; if (s.T.every(function (t) { return t.hit; })) E.win(); } },
      down: function (x, y) { if (!s.b && near(x, y, 110, 520, 60)) s.aim = [x, y]; }, move: function (x, y) { if (s.aim) s.aim = [x, y]; },
      up: function () { if (!s.aim) return; var dx = s.aim[0] - 110, dy = s.aim[1] - 520, d = Math.hypot(dx, dy); s.aim = null; if (d < 15) return; var v = Math.min(330, d) * 4 / d; s.b = { x: 110, y: 520, vx: dx * v, vy: dy * v }; s.trail = []; } };
  });

  def("Platform Dash", "Hold ← or → to walk, let go to stop, and press Space or ↑ to jump. Avoid spikes, monsters and pits, and reach the flag at the end.", function (r) {
    var c = 40, s = { c: c, solid: {}, spike: {}, foe: [], cp: [], x: 100, y: 486, vx: 0, vy: 0, dir: 0, face: 1, ground: false }, n = 0;
    function col(top) { for (var y = top; y < 16; y++) s.solid[n + "," + y] = 1; n++; } function flat(k, top) { while (k--) col(top || 13); }
    flat(8); mix([0, 1, 2, 3, 4, 5, 0, 1, 3, 5], r).forEach(function (k) {
      s.cp.push(n); flat(3); if (k === 0) { n += 3; } else if (k === 1) { flat(3, 11); } else if (k === 2) { flat(2, 12); flat(2, 11); flat(2, 10); flat(2, 11); } else if (k === 3) { s.spike[n] = 1; s.spike[n + 1] = 1; flat(2); } else if (k === 4) { n += 3; range(3).forEach(function (i) { s.solid[(n + i) + ",12"] = 1; }); n += 6; } else { s.foe.push({ a: n * c + 15, b: (n + 7) * c - 15, x: (n + 5) * c, d: -1 }); flat(7); } flat(4);
    }); flat(7); s.end = (n - 4) * c; s.n = n;
    function hitBox(x, y) { for (var i = Math.floor((x - 13) / c); i <= Math.floor((x + 12.9) / c); i++) for (var j = Math.floor((y - 34) / c); j <= Math.floor((y - .01) / c); j++) if (s.solid[i + "," + j]) return true; return x < 14; } s.hitBox = hitBox;
    s.y = 520; function jump() { if (s.ground) { s.vy = -780; s.ground = false; } }
    return { s: s, info: function () { return "Progress " + Math.min(100, Math.floor(s.x / s.end * 100)) + "%"; },
      tick: function (dt) {
        s.dir = axis()[0]; if (s.dir) s.face = s.dir; s.vx = s.dir * 250; var nx = s.x + s.vx * dt; if (!hitBox(nx, s.y)) s.x = nx; s.vy = Math.min(900, s.vy + 2000 * dt); var ny = s.y + s.vy * dt; s.ground = false;
        if (hitBox(s.x, ny)) { if (s.vy > 0) { ny = Math.floor(ny / c) * c; if (hitBox(s.x, ny)) ny = s.y; s.ground = true; } else ny = s.y; s.vy = 0; } s.y = ny;
        // standing is judged by the floor just below, not by this tick's collision: at slow speeds a tick falls too little to touch it
        s.ground = s.vy >= 0 && hitBox(s.x, s.y + 1);
        s.foe.forEach(function (f) { f.x += f.d * 70 * dt; if (f.x < f.a) f.d = 1; if (f.x > f.b) f.d = -1; });
        var i = Math.floor(s.x / c), dead = s.y > 680 || [i - 1, i, i + 1].some(function (k) { return s.spike[k] && Math.abs(s.x - (k + .5) * c) < 28 && s.y > 13 * c - 24; }) || s.foe.some(function (f) { return Math.abs(f.x - s.x) < 27 && s.y > 13 * c - 30; });
        if (dead) { E.miss(clamp(s.x - cam(), 20, W - 20), Math.min(600, s.y - 15)); var q = 2; s.cp.forEach(function (k) { if (k * c <= s.x) q = k; }); s.x = (q + 1) * c; s.y = 520; s.vy = 0; s.dir = 0; } else if (s.x > s.end) E.win();
      },
      key: function (k) { if (k === " " || k === "ArrowUp" || k === "w") jump(); } }; function cam() { return clamp(s.x - 420, 0, s.n * c - W); }
  });

  def("Tower Defense", "Click a round slot to build a tower (50 gold, power 1). Click it again for level 2 (60 gold, power 3) and level 3 (80 gold, power 8). Press the button to send each wave. Hold 6 waves. If the base falls, you start again from wave 1.", function (r) {
    var path = [[-30, 110], [1000, 110], [1000, 320], [190, 320], [190, 520], [1230, 520]], seg = [], len = 0, i; for (i = 1; i < path.length; i++) { var l = Math.abs(path[i][0] - path[i - 1][0]) + Math.abs(path[i][1] - path[i - 1][1]); seg.push([len, l]); len += l; }
    function at(d) { for (var i = 0; i < seg.length; i++) if (d <= seg[i][0] + seg[i][1] || i === seg.length - 1) { var k = (d - seg[i][0]) / seg[i][1]; return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]; } }
    var s = { path: path, spot: at, gold: 160, hp: 10, wave: 0, on: false, e: [], left: 0, sp: 0, shot: [], slot: [[260, 215], [440, 215], [620, 215], [800, 215], [330, 420], [510, 420], [690, 420], [870, 420], [1090, 215], [90, 420]].map(function (p) { return { x: p[0] + int(r, -20, 20), y: p[1], lv: 0, cd: 0 }; }) };
    return { s: s, info: function () { return "Waves held " + s.wave + " / 6 · gold " + s.gold + " · base " + s.hp; },
      tick: function (dt) {
        s.shot = s.shot.filter(function (q) { return (q.t -= dt) > 0; }); if (!s.on) return;
        if (s.left && (s.sp -= dt) <= 0) { s.left--; s.sp = .65; var h = [7, 12, 19, 29, 41, 55][s.wave]; s.e.push({ d: 0, hp: h, max: h }); }
        s.e.forEach(function (e) { e.d += 165 * dt; if (e.d >= len) { e.hp = 0; e.out = true; s.hp--; } });
        s.slot.forEach(function (t) { if (!t.lv || (t.cd -= dt) > 0) return; var best = null; s.e.forEach(function (e) { if (e.hp <= 0) return; var p = at(e.d); if (Math.hypot(p[0] - t.x, p[1] - t.y) < 165 + t.lv * 15 && (!best || e.d > best.d)) best = e; }); if (best) { best.hp -= [0, 1, 3, 8][t.lv]; t.cd = .45; var p = at(best.d); s.shot.push({ a: [t.x, t.y], b: p, t: .09 }); } });
        s.e = s.e.filter(function (e) { if (e.hp > 0) return true; if (!e.out) { s.gold += 8; pop(at(e.d)[0], at(e.d)[1], "#d8465f"); } return false; });
        if (s.hp <= 0) { E.miss(1120, 520); s.on = false; s.e = []; s.left = 0; s.hp = 10; s.wave = 0; s.gold = 160; s.slot.forEach(function (t) { t.lv = 0; }); return; } if (!s.left && !s.e.length) { s.on = false; s.hp = 10; if (++s.wave >= 6) return E.win(); s.gold += 20; }
      },
      down: function (x, y) { if (!s.on && x > 490 && x < 710 && y > 575 && y < 627) { s.on = true; s.left = 8 + s.wave * 2; s.sp = 0; return; } var t = s.slot.find(function (q) { return near(x, y, q.x, q.y, 38); }); if (!t || t.lv >= 3) return; var c = [50, 60, 80][t.lv]; if (s.gold >= c) { s.gold -= c; t.lv++; } else E.bad(x, y); } };
  });

  var BX = 127, BC = 17, BCOL = ["#e5484d", "#3f7de0", "#f5bf3a", "#3fa867"];
  function bubAt(r, c) { return [BX + 27 + c * 54 + (r % 2) * 27, 34 + r * 47]; }
  function bubNb(i) { var r = Math.floor(i / BC), c = i % BC, o = r % 2; return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + o], [r - 1, c + o], [r + 1, c - 1 + o], [r + 1, c + o]].filter(function (p) { return p[0] >= 0 && p[1] >= 0 && p[1] < BC; }).map(function (p) { return p[0] * BC + p[1]; }); }
  function bubPath(b, a) { var x = 600, y = 596, dx = Math.cos(a) * 6, dy = Math.sin(a) * 6, pts = [], L = BX + 27, Rr = BX + BC * 54; for (var n = 0; n < 1500; n++) { x += dx; y += dy; if (x < L) { x = 2 * L - x; dx = -dx; } if (x > Rr) { x = 2 * Rr - x; dx = -dx; } pts.push([x, y]); var stop = y <= 34; for (var k in b) { var p = bubAt(Math.floor(k / BC), k % BC); if (Math.hypot(p[0] - x, p[1] - y) < 47) { stop = true; break; } } if (stop) break; } var best = -1, bd = 1e9; for (var i = 0; i < BC * 13; i++) if (b[i] === undefined && (i < BC || bubNb(i).some(function (j) { return b[j] !== undefined; }))) { var q = bubAt(Math.floor(i / BC), i % BC), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = i; } } return { pts: pts, cell: best }; }
  function bubGroup(b, i) { var c = b[i], seen = {}, st = [i]; seen[i] = 1; while (st.length) bubNb(st.pop()).forEach(function (j) { if (!seen[j] && b[j] === c) { seen[j] = 1; st.push(j); } }); return Object.keys(seen); }
  TEST.bub = { path: bubPath, group: bubGroup, at: bubAt };
  def("Bubble Shooter", "Click where you want to shoot the bubble at the bottom. Three or more of one color pop, and any left hanging fall. Bubbles bounce off the sides. Clear them all.", function (r) {
    var s = { b: {}, fly: null, cur: 0, nxt: 0 }; range(BC * 6).forEach(function (i) { s.b[i] = i % BC && r() < .3 ? s.b[i - 1] : i >= BC && r() < .2 ? s.b[i - BC] : int(r, 0, 3); });
    function pick() { var h = Object.keys(s.b).map(function (k) { return s.b[k]; }); return h.length ? h[int(r, 0, h.length - 1)] : 0; } s.cur = pick(); s.nxt = pick();
    return { s: s, info: function () { return "" + Object.keys(s.b).length + " bubbles left"; },
      tick: function (dt) {
        if (!s.fly) return; s.fly.t += dt * 1300 / 6; if (s.fly.t < s.fly.pts.length) return; var i = s.fly.cell; s.fly = null; s.b[i] = s.cur; var q = bubGroup(s.b, i);
        if (q.length >= 3) { q.forEach(function (k) { var p = bubAt(Math.floor(k / BC), k % BC); pop(p[0], p[1], ["#ff3f4f", "#2f7bff", "#ffc21f", "#24bd6a"][s.b[k]], 8); delete s.b[k]; }); var ok = {}, st = Object.keys(s.b).map(Number).filter(function (k) { return k < BC; }); st.forEach(function (k) { ok[k] = 1; }); while (st.length) bubNb(st.pop()).forEach(function (j) { if (!ok[j] && s.b[j] !== undefined) { ok[j] = 1; st.push(j); } }); Object.keys(s.b).forEach(function (k) { if (!ok[k]) delete s.b[k]; }); }
        if (!Object.keys(s.b).length) return E.win(); if (Object.keys(s.b).some(function (k) { return k >= BC * 11; })) { E.miss(600, 540); Object.keys(s.b).forEach(function (k) { if (k >= BC * 7) delete s.b[k]; }); }
        s.cur = s.nxt; s.nxt = pick(); var left = Object.keys(s.b).map(function (k) { return s.b[k]; }); if (left.indexOf(s.cur) < 0) s.cur = pick();
      },
      down: function (x, y) { if (s.fly || y > 575) return; s.fly = bubPath(s.b, Math.atan2(y - 596, x - 600)); s.fly.t = 0; } };
  });

  function m3Hits(a) { var h = {}; for (var i = 0; i < 64; i++) { if (a[i] < 0) continue; if (i % 8 < 6 && a[i] === a[i + 1] && a[i] === a[i + 2]) h[i] = h[i + 1] = h[i + 2] = 1; if (i < 48 && a[i] === a[i + 8] && a[i] === a[i + 16]) h[i] = h[i + 8] = h[i + 16] = 1; } return Object.keys(h).map(Number); }
  function m3Best(a) { var best = null; for (var i = 0; i < 64; i++) [1, 8].forEach(function (d) { var j = i + d; if (j > 63 || (d === 1 && i % 8 === 7)) return; var b = a.slice(); b[i] = a[j]; b[j] = a[i]; var n = m3Hits(b).length; if (n && (!best || n > best.n)) best = { i: i, j: j, n: n }; }); return best; }
  TEST.m3Best = m3Best;
  def("Gem Match", "Click a gem, then one next to it, to swap them. Three or more of a kind in a line disappear. Clear 120 gems.", function (r) {
    var s = { a: [], n: 0, sel: -1, busy: 0, pop: [], c: 76, x: (W - 608) / 2, y: 16 }, K = [[6, 0], [0, 1], [2, 2], [4, 3], [1, 4], [3, 5]]; function deal() { do { s.a = range(64, function () { return int(r, 0, 5); }); } while (m3Hits(s.a).length || !m3Best(s.a)); } deal();
    return { s: s, info: function () { return "Cleared " + Math.min(120, s.n) + " / 120"; },
      tick: function (dt) { if (!s.busy) return; if ((s.busy -= dt) > 0) return; s.busy = 0; if (s.back) { var t = s.a[s.back[0]]; s.a[s.back[0]] = s.a[s.back[1]]; s.a[s.back[1]] = t; s.back = null; return; } if (s.pop.length) { s.n += s.pop.length; s.pop.forEach(function (i) { pop(s.x + (i % 8 + .5) * s.c, s.y + (Math.floor(i / 8) + .5) * s.c, "#ffffff", 5); s.a[i] = -1; }); s.pop = []; for (var x = 0; x < 8; x++) { var q = []; for (var y = 7; y >= 0; y--) if (s.a[y * 8 + x] >= 0) q.push(s.a[y * 8 + x]); for (y = 7; y >= 0; y--) s.a[y * 8 + x] = q.length ? q.shift() : int(r, 0, 5); } if (s.n >= 120) return E.win(); } s.pop = m3Hits(s.a); if (s.pop.length) s.busy = .28; else if (!m3Best(s.a)) deal(); },
      down: function (x, y) { if (s.busy) return; var i = cellAt(x, y, s.x, s.y, s.c, 8, 8); if (i < 0) return; if (s.sel < 0) { s.sel = i; return; } var j = s.sel; s.sel = -1; if (i === j) return; var d = Math.abs(i % 8 - j % 8) + Math.abs(Math.floor(i / 8) - Math.floor(j / 8)); if (d !== 1) { s.sel = i; return; } var t = s.a[i]; s.a[i] = s.a[j]; s.a[j] = t; s.pop = m3Hits(s.a); if (s.pop.length) s.busy = .28; else { s.back = [i, j]; s.busy = .25; E.bad(x, y); } } };
  });

  var GN = 13;
  function goVal(b, i, who) { var x = i % GN, y = Math.floor(i / GN), v = 0;[[1, 0], [0, 1], [1, 1], [1, -1]].forEach(function (d) { var n = 1, open = 0;[1, -1].forEach(function (m) { var a = x + d[0] * m, c = y + d[1] * m; while (a >= 0 && c >= 0 && a < GN && c < GN && b[c * GN + a] === who) { n++; a += d[0] * m; c += d[1] * m; } if (a >= 0 && c >= 0 && a < GN && c < GN && !b[c * GN + a]) open++; }); v += n >= 5 ? 1e6 : !open ? 0 : n === 4 ? (open === 2 ? 1e5 : 1.2e4) : n === 3 ? (open === 2 ? 8e3 : 800) : n === 2 ? (open === 2 ? 500 : 60) : open * 8; }); return v; }
  function goRank(b, me) { var o = []; b.forEach(function (v, i) { if (!v) o.push([goVal(b, i, me) * 1.15 + goVal(b, i, 3 - me) - Math.hypot(i % GN - 6, Math.floor(i / GN) - 6), i]); }); return o.sort(function (p, q) { return q[0] - p[0]; }); }
  TEST.goRank = goRank;
  def("Five in a Row", "You play black and go first. Click a crossing to place a stone. Get 5 in a row in any direction to win. Beat the computer once to pass. If you lose, a new game starts.", function (r) {
    var c = 47, X = 600 - 6 * c, Y = 38, s = { b: range(GN * GN, function () { return 0; }), c: c, X: X, Y: Y, last: -1, wait: 0, end: 0 };
    return { s: s, info: function () { return s.wait || s.end ? "Computer is thinking" : "Your turn"; },
      tick: function (dt) { if (s.end) { if ((s.end -= dt) <= 0) { s.end = 0; s.b = s.b.map(function () { return 0; }); s.last = -1; } return; } if (!s.wait || (s.wait -= dt) > 0) return; s.wait = 0; var o = goRank(s.b, 2); if (!o.length) { s.say = "The board is full. New game"; s.end = 2; return; } var k = o[0][0] < 9000 && r() < .3 ? Math.min(o.length - 1, int(r, 1, 4)) : 0, i = o[k][1]; s.b[i] = 2; s.last = i; if (goVal(s.b, i, 2) >= 1e6) { s.say = "You lost. New game"; E.miss(X + i % GN * c, Y + Math.floor(i / GN) * c); s.end = 2; } },
      down: function (x, y) { if (s.wait || s.end) return; var a = Math.round((x - X) / c), d = Math.round((y - Y) / c), i = d * GN + a; if (a < 0 || d < 0 || a >= GN || d >= GN) return; if (s.b[i]) return E.bad(x, y); s.b[i] = 1; s.last = i; if (goVal(s.b, i, 1) >= 1e6) return E.win(); s.wait = .35; } };
  });

  // Boxes are pulled away from their goals by an exhaustive backward search, so the start position is always solvable.
  function sokoban(r) {
    var C = 9, D = [1, -1, C, -C];
    for (;;) {
      var w = range(72, function (i) { var x = i % C, y = Math.floor(i / C); return +(x === 0 || y === 0 || x === C - 1 || y === 7 || r() < .22); }), cells = range(72).filter(function (i) { return !w[i]; }), st = [cells[0]], got = {}; got[cells[0]] = 1;
      while (st.length) { var q = st.pop(); D.forEach(function (d) { if (!w[q + d] && !got[q + d]) { got[q + d] = 1; st.push(q + d); } }); }
      if (Object.keys(got).length !== cells.length || cells.length < 27 || cells.length > 35) continue;
      var goal = mix(cells.slice(), r).slice(0, 3).sort(function (a, b) { return a - b; }), id = {}; cells.forEach(function (c, i) { id[c] = i; });
      var n = cells.length, seen = new Uint8Array(n * n * n * n), Q = [], dep = [], head = 0;
      var add = function (p, b, d) { b = b.slice().sort(function (x, y) { return x - y; }); var k = ((id[p] * n + id[b[0]]) * n + id[b[1]]) * n + id[b[2]]; if (seen[k]) return; seen[k] = 1; Q.push([p, b]); dep.push(d); };
      cells.forEach(function (c) { if (goal.indexOf(c) < 0) add(c, goal, 0); });
      while (head < Q.length && dep[head] < 80) { var p = Q[head][0], b = Q[head][1], dd = dep[head] + 1; head++; for (var k = 0; k < 4; k++) { var t = p + D[k]; if (w[t] || b.indexOf(t) >= 0) continue; add(t, b, dd); var j = b.indexOf(p - D[k]); if (j >= 0) { var nb = b.slice(); nb[j] = p; add(t, nb, dd); } } }
      var pick = []; for (var i = 0; i < Q.length; i++) if (dep[i] >= 55 && Q[i][1].every(function (c) { return goal.indexOf(c) < 0; })) pick.push(i);
      if (pick.length) { var z = Q[pick[int(r, 0, pick.length - 1)]]; return { C: C, w: w, goal: goal, p: z[0], b: z[1].slice(), c: 78, x: (W - 702) / 2, y: 8 }; }
    }
  }
  def("Box Pusher", "Use the arrow keys to push all 3 boxes onto the red dots. You can push but not pull. If you get stuck, press Reset.", function (r) {
    var s = sokoban(r), C = s.C;
    function at(i) { return [s.x + (i % C + .5) * s.c, s.y + (Math.floor(i / C) + .5) * s.c]; }
    return { s: s, info: function () { return "Boxes home " + s.b.filter(function (b) { return s.goal.indexOf(b) >= 0; }).length + " / 3"; },
      key: function (k) { var d = DIR[k]; if (!d) return; d = d[0] + d[1] * C; var t = s.p + d; if (s.w[t]) return; var j = s.b.indexOf(t); if (j >= 0) { if (s.w[t + d] || s.b.indexOf(t + d) >= 0) return; s.b[j] = t + d; } s.p = t; if (s.b.every(function (b) { return s.goal.indexOf(b) >= 0; })) E.win(); } };
  }, { redo: true });

  def("Maze Heist", "Press an arrow key and you run that way until you hit a wall. Avoid the 3 guards and take all 12 gems. If you are caught you go back to the start, but keep the gems.", function (r) {
    var C = 21, R = 11, c = 56, D = [1, -1, C, -C], s = { C: C, R: R, c: c, x: 12, y: 12, w: range(C * R, function () { return 1; }), p: C + 1, q: C + 1, dir: 0, want: 0, gem: {}, got: 0 }, st = [C + 1], acc = 0, ga = 0; s.w[C + 1] = 0;
    while (st.length) { var q = st[st.length - 1], o = mix(D.slice(), r).filter(function (d) { var t = q + 2 * d, a = t % C, b = Math.floor(t / C); return t > 0 && b > 0 && b < R - 1 && a > 0 && a < C - 1 && s.w[t]; }); if (!o.length) { st.pop(); continue; } s.w[q + o[0]] = 0; s.w[q + 2 * o[0]] = 0; st.push(q + 2 * o[0]); }
    range(C * R).forEach(function (i) { var a = i % C, b = Math.floor(i / C); if (s.w[i] && a > 0 && b > 0 && a < C - 1 && b < R - 1 && (a + b) % 2 && r() < .38) s.w[i] = 0; });
    var free = range(C * R).filter(function (i) { return !s.w[i] && i % C + Math.floor(i / C) > 7; }); mix(free.slice(), r).slice(0, 12).forEach(function (i) { s.gem[i] = 1; }); var H0 = [(R - 2) * C + C - 2, C + C - 2, (R - 2) * C + 1]; s.g = H0.map(function (h) { return { p: h, q: h, d: 0 }; });
    function dist(t) { var d = {}, Q = [t]; d[t] = 0; for (var h = 0; h < Q.length; h++) D.forEach(function (k) { var n = Q[h] + k; if (!s.w[n] && d[n] === undefined) { d[n] = d[Q[h]] + 1; Q.push(n); } }); return d; } s.dist = dist;
    function caught(old, i) { var k = s.g[i]; if (k.p !== s.p && !(k.p === old && k.q === s.p)) return false; var z = xy(s.p); E.miss(z[0], z[1]); s.p = s.q = C + 1; s.dir = s.want = 0; s.g.forEach(function (e, n) { e.p = e.q = H0[n]; e.d = 0; }); return true; } function xy(i) { return [s.x + (i % C + .5) * c, s.y + (Math.floor(i / C) + .5) * c]; }
    return { s: s, info: function () { return "Gems " + s.got + " / 12"; },
      tick: function (dt) {
        acc += dt; ga += dt; if (acc >= .17) { acc = 0; var old = s.p; if (s.want && !s.w[s.p + s.want]) { s.dir = s.want; s.want = 0; } s.q = s.p; if (s.dir && !s.w[s.p + s.dir]) s.p += s.dir; if (s.gem[s.p]) { pop(xy(s.p)[0], xy(s.p)[1], "#18c7b4"); delete s.gem[s.p]; if (++s.got >= 12) return E.win(); } for (var i = 0; i < 3; i++) if (caught(old, i)) return; }
        if (ga >= .27) { ga = 0; var ds = dist(s.p); for (i = 0; i < 3; i++) { var k = s.g[i], o = D.filter(function (d) { return !s.w[k.p + d]; }), f = o.filter(function (d) { return d !== -k.d; }); if (!f.length) f = o; var d = f[int(r, 0, f.length - 1)]; if (ds[k.p] < 8 && r() < .5) d = o.slice().sort(function (a, b) { return ds[k.p + a] - ds[k.p + b]; })[0]; k.q = k.p; k.p += d; k.d = d; if (k.p === s.p || (k.p === s.q && k.q === s.p && acc < .05)) if (caught(s.q, i)) return; } }
        s.u = acc / .17; s.v = ga / .27;
      },
      key: function (k) { var d = DIR[k]; if (!d) return; d = d[0] + d[1] * C; if (!s.w[s.p + d]) { s.dir = d; s.want = 0; } else s.want = d; } };
  });

  def("Tank Battle", "The arrow keys turn the tank and move it one square. Space fires ahead. Brick breaks, steel does not. Destroy 8 red tanks. Each time you are hit, up to 2 more arrive.", function (r) {
    var C = 20, R = 10, c = 60, D = [1, -1, C, -C], s = { C: C, R: R, c: c, m: [], me: { p: 9 * C + 10, d: -C }, e: [], b: [], left: 8, made: 0, safe: 1 }, SP = [0, 10, 19], ba = 0, birth = .3; function edge(p, d) { var a = p % C, b = Math.floor(p / C); return d === 1 ? a === C - 1 : d === -1 ? a === 0 : d === C ? b === R - 1 : b === 0; }
    function ok() { var q = {}, st = [s.me.p]; q[s.me.p] = 1; while (st.length) { var p = st.pop(); D.forEach(function (d) { if (!edge(p, d) && s.m[p + d] !== 2 && !q[p + d]) { q[p + d] = 1; st.push(p + d); } }); } return SP.every(function (p) { return q[p]; }); }
    do { s.m = range(C * R, function (i) { var y = Math.floor(i / C); return y < 1 || y > 8 ? 0 : r() < .24 ? 1 : r() < .07 ? 2 : 0; }); } while (!ok()); s.edge = edge;
    function shut(p) { return s.m[p] || s.me.p === p || s.e.some(function (e) { return e.p === p; }); } function xy(p) { return [(p % C + .5) * c, 20 + (Math.floor(p / C) + .5) * c]; }
    s.line = function (a, b) { var d = a % C === b % C ? (b > a ? C : -C) : Math.floor(a / C) === Math.floor(b / C) ? (b > a ? 1 : -1) : 0; if (!d || a === b) return 0; for (var p = a + d; p !== b; p += d) if (s.m[p] === 2) return 0; return d; }; function clear(a, b, d) { for (var p = a + d; p !== b; p += d) if (s.m[p]) return false; return true; }
    function fire(t, foe) { if (s.b.some(function (b) { return b.t === t; })) return; s.b.push({ p: t.p, d: t.d, foe: foe, t: t, new: true }); }
    function strike(b) { if (!b.foe) { var i = s.e.findIndex(function (e) { return e.p === b.p; }); if (i >= 0) { pop(xy(b.p)[0], xy(b.p)[1], "#ff8a2e", 24); s.e.splice(i, 1); b.dead = true; if (!--s.left) E.win(); return; } } else if (s.me.p === b.p && s.safe <= 0) { var q = xy(b.p), more = Math.min(2, 8 - s.left); E.miss(q[0], q[1]); s.left += more; s.made -= more; b.dead = true; s.b = []; s.me.p = 9 * C + 10; s.me.d = -C; s.safe = 1.5; s.e = s.e.filter(function (e) { if (e.p !== s.me.p) return true; s.made--; return false; }); return; } if (s.m[b.p]) { if (s.m[b.p] === 1) s.m[b.p] = 0; b.dead = true; } }
    return { s: s, info: function () { return "Destroyed " + (8 - s.left) + " / 8"; },
      tick: function (dt) {
        s.safe -= dt; if ((birth -= dt) <= 0) { birth = 1.6; var f = SP.filter(function (p) { return !shut(p); }); if (s.e.length < 3 && s.made < 8 && f.length) { s.made++; s.e.push({ p: f[int(r, 0, f.length - 1)], d: C, cd: .8 }); } }
        for (var i = 0; i < s.e.length; i++) { var e = s.e[i]; if ((e.cd -= dt) > 0) continue; e.cd = .62; var l = s.line(e.p, s.me.p); if (l && clear(e.p, s.me.p, l) && r() < .6) { e.d = l; fire(e, true); continue; } var o = D.filter(function (d) { return !edge(e.p, d) && !shut(e.p + d); }), t = s.me.p, w = o.filter(function (d) { return Math.abs((e.p + d) % C - t % C) + Math.abs(Math.floor((e.p + d) / C) - Math.floor(t / C)) < Math.abs(e.p % C - t % C) + Math.abs(Math.floor(e.p / C) - Math.floor(t / C)); }); if (w.length && r() < .6) o = w; if (o.length) { e.d = o[int(r, 0, o.length - 1)]; e.p += e.d; } if (r() < .3) fire(e, true); }
        ba += dt; if (ba >= .075) { ba = 0; s.b.slice().forEach(function (b) { if (b.dead || (run && run.over)) return; if (edge(b.p, b.d)) { b.dead = true; return; } b.p += b.d; b.new = false; strike(b); }); s.b = s.b.filter(function (b) { return !b.dead; }); } else s.b.forEach(function (b) { if (!b.new && !b.dead && !(run && run.over)) strike(b); });
      },
      key: function (k) { if (k === " ") return fire(s.me, false); var d = DIR[k]; if (!d) return; d = d[0] + d[1] * C; s.me.d = d; if (!edge(s.me.p, d) && !shut(s.me.p + d)) s.me.p += d; } };
  });

  def("Dungeon Crawl", "Turn by turn: each time you press an arrow key, the monsters move too. Walk into a monster to attack it. Take the key, then the stairs. Clear 3 floors. Potions heal and swords add attack.", function (r) {
    var C = 19, R = 10, c = 62, D = [1, -1, C, -C], s = { C: C, R: R, c: c, x: 11, y: 10, f: 0, atk: 1, log: "" }, base = 1; function dist(t) { var d = {}, Q = [t]; d[t] = 0; for (var h = 0; h < Q.length; h++) D.forEach(function (k) { var n = Q[h] + k; if (!s.w[n] && d[n] === undefined) { d[n] = d[Q[h]] + 1; Q.push(n); } }); return d; } s.dist = dist;
    function build() { for (;;) { s.w = range(C * R, function (i) { var a = i % C, b = Math.floor(i / C); return +(!a || !b || a === C - 1 || b === R - 1 || r() < .24); }); s.p = (R - 2) * C + 1; s.w[s.p] = 0; var d = dist(s.p), f = Object.keys(d).map(Number).filter(function (i) { return d[i] > 4; }); if (f.length < 65) continue; mix(f, r); var far = f.slice().sort(function (a, b) { return d[b] - d[a]; }); s.exit = far[int(r, 0, 4)]; f = f.filter(function (i) { return i !== s.exit; }); s.it = {}; s.it[f[0]] = "key"; s.it[f[1]] = "hp"; s.it[f[2]] = "hp"; s.it[f[3]] = s.f ? "hp" : "sword"; if (s.f === 1) s.it[f[4]] = "sword"; s.m = range(4 + s.f, function (i) { var k = i % 3 === 2 && s.f ? 2 : i % 2; return { p: f[5 + i], k: k, hp: [2, 3, 5][k], max: [2, 3, 5][k] }; }); break; } s.save = JSON.stringify([s.it, s.m, s.p]); s.hp = 12; s.key = false; base = s.atk; } build();
    function die() { E.miss(xy(s.p)[0], xy(s.p)[1]); var a = JSON.parse(s.save); s.it = a[0]; s.m = a[1]; s.p = a[2]; s.hp = 12; s.key = false; s.atk = base; } function xy(i) { return [s.x + (i % C + .5) * c, s.y + (Math.floor(i / C) + .5) * c]; }
    return { s: s, info: function () { return "Floor " + (s.f + 1) + " / 3 · HP " + s.hp + " / 12 · attack " + s.atk + " · " + (s.key ? "has key" : "no key"); },
      key: function (k) {
        var d = DIR[k]; if (!d) return; d = d[0] + d[1] * C; var t = s.p + d; if (s.w[t]) return; var m = s.m.find(function (q) { return q.p === t; });
        if (m) { m.hp -= s.atk; if (m.hp <= 0) s.m.splice(s.m.indexOf(m), 1); } else { s.p = t; var it = s.it[t]; if (it === "key") s.key = true; if (it === "hp") s.hp = Math.min(12, s.hp + 5); if (it === "sword") s.atk++; delete s.it[t]; if (t === s.exit && s.key) { if (++s.f >= 3) { s.f = 2; return E.win(); } build(); return; } }
        var ds = dist(s.p); for (var i = 0; i < s.m.length; i++) { var q = s.m[i]; if (ds[q.p] === 1) { s.hp -= q.k === 2 ? 2 : 1; if (s.hp <= 0) return die(); continue; } if (ds[q.p] > 7 || (q.k === 0 && r() < .4)) continue; var o = D.filter(function (e) { var n = q.p + e; return !s.w[n] && n !== s.p && !s.m.some(function (z) { return z.p === n; }) && ds[n] < ds[q.p]; }); if (o.length) q.p += o[0]; }
      } };
  });

  def("Moon Landing", "The ship is falling. Hold ↑ to fire the engine, and ← or → to push sideways. Touch down gently on the green pad. Too fast or off the pad and you crash. Land 2 times.", function (r) {
    var s = { n: 0 }; function site() { s.h = range(25, function () { return int(r, 470, 610); }); var k = int(r, 4, 19); s.h[k] = s.h[k + 1] = s.h[k + 2] = int(r, 500, 590); s.pad = [k * 50, (k + 2) * 50 + 50]; s.pad[1] = (k + 2) * 50; s.py = s.h[k]; reset(); } function reset() { s.x = s.pad[0] > 600 ? int(r, 150, 400) : int(r, 800, 1050); s.y = 70; s.vx = 0; s.vy = 0; s.burn = 0; s.side = 0; } site(); s.hAt = hAt;
    function hAt(x) { var i = clamp(Math.floor(x / 50), 0, 23), k = x / 50 - i; return s.h[i] + (s.h[i + 1] - s.h[i]) * k; } var st = range(60, function () { return [r() * W, r() * 420]; });
    return { s: s, info: function () { return "Landings " + s.n + " / 2 · speed " + Math.max(0, Math.round(s.vy)) + (s.vy > 70 ? " too fast" : "") + " · drift " + Math.abs(Math.round(s.vx)); },
      tick: function (dt) {
        var ax = axis(); s.burn = ax[1] < 0 || on(" ") ? 1 : 0; s.side = ax[0]; s.vx += ax[0] * 75 * dt; s.vy += (s.burn > 0 ? -170 : 65) * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y < 30) { s.y = 30; s.vy = Math.max(0, s.vy); } if (s.x < 30 || s.x > W - 30) { s.x = clamp(s.x, 30, W - 30); s.vx = 0; }
        if (s.y + 24 < Math.min(hAt(s.x - 18), hAt(s.x + 18), hAt(s.x))) return; if (s.x - 14 > s.pad[0] && s.x + 14 < s.pad[1] && s.vy < 72 && Math.abs(s.vx) < 42) { if (++s.n >= 2) return E.win(); site(); } else { E.miss(s.x, s.y); reset(); }
      },
      key: function () { } };
  });

  def("Tower Stack", "Press Space or click to drop the swinging floor. Whatever hangs over is cut off. Build 12 floors. Miss completely and you lose 2.", function () {
    var s = { t: [{ x: 440, w: 320 }], x: 0, w: 320, d: 1 }, hh = 36; function top() { return s.t[s.t.length - 1]; } function next() { s.w = top().w; s.d = s.t.length % 2 ? 1 : -1; s.x = s.d > 0 ? 60 : W - 60 - s.w; }
    next(); function drop() { var p = top(), a = Math.max(p.x, s.x), b = Math.min(p.x + p.w, s.x + s.w); if (Math.abs(s.x - p.x) < 7) { a = p.x; b = p.x + p.w; } if (b - a < 6) { E.miss(clamp(s.x + s.w / 2, 30, W - 30), 200); s.t.length = Math.max(1, s.t.length - 2); top().w = Math.max(160, top().w); if (s.t.length === 1) s.t[0] = { x: 440, w: 320 }; } else s.t.push({ x: a, w: b - a }); if (s.t.length > 12) return E.win(); next(); }
    return { s: s, info: function () { return "Floors " + (s.t.length - 1) + " / 12"; },
      tick: function (dt) { s.x += s.d * 430 * dt; if (s.x < 40) { s.x = 40; s.d = 1; } if (s.x > W - 40 - s.w) { s.x = W - 40 - s.w; s.d = -1; } },
      key: function (k) { if (k === " " || k === "ArrowDown" || k === "Enter") drop(); }, down: drop };
  });
