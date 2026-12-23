  // ---------- games, second set: action ----------
  function poly(p, fill, line, lw) { g.beginPath(); p.forEach(function (q, i) { g[i ? "lineTo" : "moveTo"](q[0], q[1]); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw || 2; g.stroke(); } }
  function line(p, col, w, dash) { g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); p.forEach(function (q, i) { g[i ? "lineTo" : "moveTo"](q[0], q[1]); }); g.stroke(); g.setLineDash([]); }
  function spin(x, y, a, f) { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); }
  function segDist(x, y, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); }

  def("Mole Patrol", "Click a mole as soon as it pops up. Hit 15 to pass. A click on nothing costs 1. Moles in red hats are friends, and hitting one costs 3.", function (r) {
    var s = { m: [], hit: 0, next: .6, pos: function (i) { return [240 + i % 4 * 240, 175 + Math.floor(i / 4) * 190]; } };
    return { s: s, info: function () { return "Hit " + s.hit + " / 15"; },
      tick: function (dt) {
        if ((s.next -= dt) <= 0) { s.next = .55 + r() * .5; var f = range(12).filter(function (i) { return !s.m.some(function (m) { return m.i === i; }); }); if (s.m.length < 3) s.m.push({ i: f[int(r, 0, f.length - 1)], t: 0, ally: r() < .22 }); }
        s.m = s.m.filter(function (m) { m.t += dt; if (m.t < 1.3) return true; if (!m.ally) { var p = s.pos(m.i); E.miss(p[0], p[1] - 30); } return false; });
      },
      down: function (x, y) { var i = s.m.findIndex(function (m) { var p = s.pos(m.i); return near(x, y, p[0], p[1] - 14, 58); }); if (i < 0) { s.hit = Math.max(0, s.hit - 1); return E.bad(x, y); } var m = s.m.splice(i, 1)[0]; if (m.ally) { s.hit = Math.max(0, s.hit - 3); return E.miss(x, y); } pop(x, y, "#ffd23f"); if (++s.hit >= 15) E.win(); } };
  });

  def("Fruit Slicer", "Hold the mouse button and swipe through the flying fruit. Keep each swipe short. Slice 20 to pass. Touching a black bomb costs 3, and a fruit that falls costs 1.", function (r) {
    var s = { f: [], n: 0, next: .3, G: 480, trail: [], bits: [] }, last = null, cut = 0, FR = [["#e2403a", 34], ["#ff9f2e", 32], ["#58b84a", 44], ["#f3d23c", 30]];
    return { s: s, info: function () { return "Sliced " + s.n + " / 20"; },
      tick: function (dt) {
        if ((s.next -= dt) <= 0) { s.next = .75 + r() * .5; var x = int(r, 150, 1050), k = int(r, 0, 3); s.f.push({ x: x, y: 670, vx: (600 - x) * .22 + r() * 80 - 40, vy: -(660 + r() * 90), k: k, r: FR[k][1], bomb: r() < .2 }); }
        s.f = s.f.filter(function (f) { f.vy += s.G * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y < 700) return true; if (!f.bomb) { s.n = Math.max(0, s.n - 1); E.miss(clamp(f.x, 30, W - 30), 610); } return false; });
        s.bits = s.bits.filter(function (b) { b.t += dt; b.vy += s.G * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t < 1; });
      },
      down: function (x, y) { last = [x, y]; cut = 0; s.trail = [last]; },
      move: function (x, y) { if (!last) return; var p = [x, y], a = last; cut += Math.hypot(x - a[0], y - a[1]); if (cut > 340) { last = null; s.trail = []; return; } last = p; s.trail.push(p); if (s.trail.length > 8) s.trail.shift(); for (var i = s.f.length - 1; i >= 0; i--) { var f = s.f[i]; if (segDist(f.x, f.y, a, p) > f.r) continue; s.f.splice(i, 1); if (f.bomb) { s.n = Math.max(0, s.n - 3); E.miss(f.x, f.y); last = null; return; } [-1, 1].forEach(function (d) { s.bits.push({ x: f.x, y: f.y, vx: f.vx + d * 90, vy: f.vy * .5, r: f.r, k: f.k, d: d, t: 0 }); }); pop(f.x, f.y, FR[f.k][0], 18); if (++s.n >= 20) return E.win(); } },
      up: function () { last = null; s.trail = []; } };
  });

  def("Canyon Glider", "Press Space or click to lift the paper plane. It sinks when you do not. Fly through 12 stone gates. A crash sends you back 2 gates.", function (r) {
    var s = { d: 0, y: 320, vy: 0, go: false, n: 0, half: 98, G: range(12, function (i) { return { x: 520 + i * 340, y: int(r, 160, 480) }; }) }; for (var i = 1; i < 12; i++) s.G[i].y = clamp(s.G[i].y, s.G[i - 1].y - 190, s.G[i - 1].y + 190);
    function tap() { s.go = true; s.vy = -330; } function crash() { E.miss(260, clamp(s.y, 30, 610)); s.n = Math.max(0, s.n - 2); var q = s.n ? s.G[s.n - 1] : null; s.d = q ? q.x + 70 : 0; s.y = q ? q.y : 320; s.vy = 0; s.go = false; }
    return { s: s, info: function () { return "Gates " + s.n + " / 12"; },
      tick: function (dt) { if (!s.go) return; s.vy += 1000 * dt; s.y += s.vy * dt; s.d += 210 * dt; if (s.y < 14 || s.y > H - 14) return crash(); if (s.G.some(function (q) { return Math.abs(q.x - s.d) < 52 && Math.abs(q.y - s.y) > s.half - 13; })) return crash(); while (s.n < 12 && s.G[s.n].x + 55 < s.d) if (++s.n >= 12) return E.win(); },
      key: function (k) { if (k === " " || k === "ArrowUp" || k === "w") tap(); }, down: tap };
  });

  def("Star Dodge", "Your ship follows the mouse. Collect 10 yellow stars and dodge the red shots from every side. A hit costs 1 star.", function (r) {
    var s = { x: 600, y: 320, tx: 600, ty: 320, b: [], n: 0, cd: 1, safe: 1 }, bg = range(80, function () { return [r() * W, r() * H]; }); function star() { do { s.st = [int(r, 70, W - 70), int(r, 70, H - 70)]; } while (near(s.st[0], s.st[1], s.x, s.y, 260)); } star();
    return { s: s, info: function () { return "Stars " + s.n + " / 10"; },
      tick: function (dt) {
        var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), k = d ? Math.min(1, 400 * dt / d) : 0; s.x += dx * k; s.y += dy * k; s.safe -= dt;
        if ((s.cd -= dt) <= 0) { s.cd = .3; var e = int(r, 0, 3), x = e === 0 ? -10 : e === 1 ? W + 10 : r() * W, y = e === 2 ? -10 : e === 3 ? H + 10 : r() * H, a = Math.atan2(s.y + r() * 300 - 150 - y, s.x + r() * 300 - 150 - x), v = 150 + r() * 60; s.b.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
        s.b.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; }); s.b = s.b.filter(function (b) { return b.x > -30 && b.x < W + 30 && b.y > -30 && b.y < H + 30; });
        if (near(s.x, s.y, s.st[0], s.st[1], 32)) { pop(s.st[0], s.st[1], "#ffd23f", 18); if (++s.n >= 10) return E.win(); star(); } if (s.safe <= 0 && s.b.some(function (b) { return near(b.x, b.y, s.x, s.y, 23); })) { s.n = Math.max(0, s.n - 1); E.miss(s.x, s.y); s.b = []; s.safe = 1.2; }
      },
      move: function (x, y) { s.tx = clamp(x, 16, W - 16); s.ty = clamp(y, 16, H - 16); }, down: function (x, y) { s.tx = clamp(x, 16, W - 16); s.ty = clamp(y, 16, H - 16); } };
  }, { hover: true });

  def("Meteor Belt", "Hold ← or → to turn, hold ↑ to thrust, and press Space to fire. Big meteors split in two. Destroy them all. If one hits you, you start over. The edges of the screen connect.", function (r) {
    var s = { x: 600, y: 320, a: -Math.PI / 2, vx: 0, vy: 0, b: [], safe: 2, burn: 0, total: 12, k: 0 }; function rock(x, y, big, a) { var v = big ? 35 + r() * 25 : 55 + r() * 35; return { x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, big: big, r: big ? 48 : 26, sh: range(10, function () { return .8 + r() * .3; }), rot: r() * 6 }; }
    function field() { s.k = 0; s.b = []; s.R = range(5, function (i) { return rock([150, 1050, 200, 1000, 600][i], [120, 130, 520, 530, 60][i], true, r() * 6.28); }); } field(); function wrap(o) { o.x = (o.x + W) % W; o.y = (o.y + H) % H; }
    return { s: s, info: function () { return "Smashed " + s.k + " / 15"; },
      tick: function (dt) {
        var ax = axis(), f = Math.exp(-.4 * dt); s.a += ax[0] * 3.4 * dt; if (ax[1] < 0) { s.vx += Math.cos(s.a) * 260 * dt; s.vy += Math.sin(s.a) * 260 * dt; s.burn = .06; } s.vx *= f; s.vy *= f; s.x += s.vx * dt; s.y += s.vy * dt; wrap(s); s.safe -= dt; s.burn -= dt; s.R.forEach(function (o) { o.x += o.vx * dt; o.y += o.vy * dt; wrap(o); });
        s.b = s.b.filter(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; wrap(b); if ((b.t -= dt) <= 0) return false; var i = s.R.findIndex(function (o) { return near(b.x, b.y, o.x, o.y, o.r + 4); }); if (i < 0) return true; var o = s.R.splice(i, 1)[0]; s.k++; pop(o.x, o.y, "#c9b8a4", 20); if (o.big) { var a = r() * 6.28; s.R.push(rock(o.x, o.y, false, a), rock(o.x, o.y, false, a + 2 + r() * 2)); } return false; });
        if (!s.R.length) return E.win(); if (s.safe <= 0 && s.R.some(function (o) { return near(o.x, o.y, s.x, s.y, o.r + 13); })) { E.miss(s.x, s.y); s.x = 600; s.y = 320; s.vx = s.vy = 0; s.safe = 2; field(); }
      },
      key: function (k) { if (k === " ") { if (s.b.length < 4) s.b.push({ x: s.x + Math.cos(s.a) * 24, y: s.y + Math.sin(s.a) * 24, vx: Math.cos(s.a) * 620, vy: Math.sin(s.a) * 620, t: 1 }); } } };
  });

  def("Missile Defense", "Click a spot and the gun sends a shell that explodes there. Aim ahead of the missiles. Destroy 20. An empty blast costs 1, and a missile that hits a house costs 2.", function (r) {
    var s = { m: [], shot: [], boom: [], n: 0, next: .5, V: 520, homes: [90, 260, 420, 780, 940, 1110] };
    return { s: s, info: function () { return "Intercepted " + s.n + " / 20"; },
      tick: function (dt) {
        if ((s.next -= dt) <= 0) { s.next = 1.3 + r() * .6; var x = r() * W, t = s.homes[int(r, 0, 5)], d = Math.hypot(t - x, 600); s.m.push({ x: x, y: -8, x0: x, vx: (t - x) / d * 64, vy: 600 / d * 64 }); }
        s.shot = s.shot.filter(function (b) { var dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), q = s.V * dt; if (d <= q) { s.boom.push({ x: b.tx, y: b.ty, t: 0 }); return false; } b.x += dx / d * q; b.y += dy / d * q; return true; });
        s.boom = s.boom.filter(function (b) { b.t += dt; b.r = 62 * Math.min(1, b.t / .25); if (b.t < .9) return true; if (!b.hit) { s.n = Math.max(0, s.n - 1); E.miss(b.x, b.y); } return false; });
        s.m = s.m.filter(function (m) { m.x += m.vx * dt; m.y += m.vy * dt; var w = s.boom.find(function (b) { return near(m.x, m.y, b.x, b.y, b.r); }); if (w) { w.hit = true; s.n++; return false; } if (m.y > 590) { s.n = Math.max(0, s.n - 2); E.miss(m.x, 590); return false; } return true; }); if (s.n >= 20) E.win();
      },
      down: function (x, y) { if (y > 560 || s.shot.length > 3) return E.bad(x, y); s.shot.push({ x: 600, y: 556, tx: x, ty: y }); } };
  });

  def("Slalom", "Hold ← or → to steer and let go to straighten up. Ski between all 12 pairs of flags and avoid the trees. Miss a pair and you go back to the one before.", function (r) {
    var s = { x: 600, d: 0, lean: 0, n: 0, half: 72, G: [], T: [], tr: [] }, px = 600, py = 0; range(12).forEach(function (i) { var x = clamp(px + int(r, 120, 290) * (r() < .5 ? -1 : 1), 150, 1050), y = 460 + i * 430; s.G.push({ x: x, y: y }); for (var k = 0, n = 0; k < 40 && n < 4; k++) { var a = int(r, 40, 1160), b = int(r, py + 60, y - 40); if (segDist(a, b, [px, py], [x, y]) > 110 && Math.abs(b - y) > 60) { s.T.push([a, b]); n++; } } px = x; py = y; });
    function fall() { E.miss(s.x, 180); var q = s.n ? s.G[s.n - 1] : { x: 600, y: 0 }; s.d = q.y + 10; s.x = q.x; s.lean = 0; s.tr = []; }
    return { s: s, info: function () { return "Flags " + s.n + " / 12"; },
      tick: function (dt) { s.lean += clamp(axis()[0] * 2.2 - s.lean, -9 * dt, 9 * dt); s.d += 230 * dt; s.x = clamp(s.x + s.lean * 115 * dt, 20, W - 20); var l = s.tr[s.tr.length - 1]; if (!l || s.d - l[1] > 9) { s.tr.push([s.x, s.d]); if (s.tr.length > 30) s.tr.shift(); } if (s.T.some(function (t) { return near(t[0], t[1], s.x, s.d, 32); })) return fall(); var q = s.G[s.n]; if (s.d >= q.y) { if (Math.abs(s.x - q.x) > s.half) return fall(); if (++s.n >= 12) E.win(); } },
      key: function () { } };
  });

  def("Race Track", "Press ↑ to start. The car keeps driving. Hold ← or → to turn and let go to go straight. Follow the arrows for 2 laps. Leave the track and you go back to the last checkpoint.", function (r) {
    var N = 240, a = r() * 6.28, b = r() * 6.28, P = range(N, function (i) { var t = i / N * 2 * Math.PI, k = .8 + .11 * Math.sin(2 * t + a) + .08 * Math.sin(3 * t + b); return [600 + 530 * k * Math.cos(t), 320 + 262 * k * Math.sin(t)]; });
    var s = { P: P, N: N, i: 0, lap: 0, go: false, half: 52, V: 205 }; function head(i) { var p = P[i % N], q = P[(i + 3) % N]; return Math.atan2(q[1] - p[1], q[0] - p[0]); } function place(i) { i = (i + N) % N; s.i = i; s.x = P[i][0]; s.y = P[i][1]; s.a = head(i); s.go = false; } place(0);
    return { s: s, info: function () { return "Lap " + Math.min(2, s.lap + 1) + " / 2 · " + Math.floor(s.i / N * 100) + "%"; },
      tick: function (dt) {
        if (!s.go) return; s.a += axis()[0] * 2.5 * dt; s.x += Math.cos(s.a) * s.V * dt; s.y += Math.sin(s.a) * s.V * dt; var bi = 0, bd = 1e9; for (var k = -6; k <= 10; k++) { var q = P[(s.i + k + N) % N], d = Math.hypot(q[0] - s.x, q[1] - s.y); if (d < bd) { bd = d; bi = k; } }
        if (bd > s.half - 6) { E.miss(clamp(s.x, 20, W - 20), clamp(s.y, 20, H - 20)); return place(s.i - s.i % 48); } var n = s.i + bi; if (n >= N) { n -= N; if (++s.lap >= 2) return E.win(); } else if (n < 0) { n += N; s.lap--; } s.i = n;
      },
      key: function (k) { var d = DIR[k]; if (!d) return; s.go = true; } };
  });

  def("Table Tennis", "You are the blue bat on the right and you follow the mouse up and down. The edge of the bat gives a sharper angle. First to 5 wins. If the computer gets there first, the score goes back to 0.", function (r) {
    var s = { y: 320, ty: 320, e: 320, me: 0, it: 0, X: 1140 }; function serve(d) { var a = r() * .8 - .4; s.bx = 600; s.by = 320; s.v = 520; s.vx = Math.cos(a) * s.v * d; s.vy = Math.sin(a) * s.v; s.wait = .8; } serve(1);
    return { s: s, info: function () { return "You " + s.me + " : " + s.it + " Computer"; },
      tick: function (dt) {
        s.y += clamp(s.ty - s.y, -1000 * dt, 1000 * dt); s.e += clamp((s.vx < 0 ? s.by : 320) - s.e, -235 * dt, 235 * dt); if ((s.wait -= dt) > 0) return; s.bx += s.vx * dt; s.by += s.vy * dt; if (s.by < 24) { s.by = 24; s.vy = Math.abs(s.vy); } if (s.by > H - 24) { s.by = H - 24; s.vy = -Math.abs(s.vy); }
        function hit(py, d) { var a = clamp((s.by - py) / 62, -1, 1) * .95; s.v = Math.min(880, s.v * 1.05); s.vx = Math.cos(a) * s.v * d; s.vy = Math.sin(a) * s.v; }
        if (s.vx > 0 && s.bx > s.X - 20 && s.bx < s.X + 10 && Math.abs(s.by - s.y) < 74) { s.bx = s.X - 20; hit(s.y, -1); } else if (s.vx < 0 && s.bx < 80 && s.bx > 50 && Math.abs(s.by - s.e) < 74) { s.bx = 80; hit(s.e, 1); }
        if (s.bx > W + 10) { if (++s.it >= 5) s.it = s.me = 0; E.miss(W - 40, clamp(s.by, 30, 610)); serve(1); } else if (s.bx < -10) { if (++s.me >= 5) return E.win(); serve(-1); }
      },
      move: function (x, y) { s.ty = clamp(y, 62, H - 62); }, down: function (x, y) { s.ty = clamp(y, 62, H - 62); } };
  }, { hover: true });

  def("Big Fish, Small Fish", "You are the orange fish and you follow the mouse. Eat smaller fish to grow. Touching a bigger one costs 2. Eat 25 to pass.", function (r) {
    var s = { x: 600, y: 320, tx: 600, ty: 320, r: 20, n: 0, f: [], safe: 1.5, face: 1 }, bub = range(30, function () { return [r() * W, r() * H, 2 + r() * 5]; });
    function add(any) { var d = r() < .5 ? 1 : -1, k = r() < .58 ? .4 + r() * .45 : 1.3 + r() * .9, q = Math.min(92, s.r * k), n = int(r, 1, 9); s.f.push({ x: any ? r() * W : d > 0 ? -q - 20 : W + q + 20, y: q + 10 + r() * (H - 2 * q - 20), r: q, v: d * (55 + r() * 75), c: COL[n === 5 ? 6 : n] }); } while (s.f.length < 13) add(true); s.f = s.f.filter(function (f) { return !near(f.x, f.y, 600, 320, 220); });
    return { s: s, info: function () { return "Eaten " + s.n + " / 25"; },
      tick: function (dt) {
        var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), k = d ? Math.min(1, 330 * dt / d) : 0; if (Math.abs(dx) > 4) s.face = dx > 0 ? 1 : -1; s.x += dx * k; s.y += dy * k; s.safe -= dt; s.f.forEach(function (f) { f.x += f.v * dt; }); s.f = s.f.filter(function (f) { return f.x > -150 && f.x < W + 150; }); while (s.f.length < 13) add(false);
        for (var i = s.f.length - 1; i >= 0; i--) { var f = s.f[i]; if (!near(f.x, f.y, s.x, s.y, (f.r + s.r) * .8)) continue; if (f.r < s.r) { s.f.splice(i, 1); pop(f.x, f.y, f.c, 10); s.r = Math.min(52, s.r + 1.3); if (++s.n >= 25) return E.win(); } else if (s.safe <= 0) { s.n = Math.max(0, s.n - 2); E.miss(s.x, s.y); s.safe = 2; return; } }
      },
      move: function (x, y) { s.tx = clamp(x, 20, W - 20); s.ty = clamp(y, 20, H - 20); }, down: function (x, y) { s.tx = clamp(x, 20, W - 20); s.ty = clamp(y, 20, H - 20); } };
  }, { hover: true });

  def("Sky Hopper", "The ball bounces by itself. Hold ← or → to drift and let go to stop. Bounce up from platform to platform to the golden one at the top.", function (r) {
    var s = { P: [], dir: 0, x: 600, vh: 820, at: 0, VX: 270, cam: 0 }, x = 600, h = 0; range(24).forEach(function (i) { if (i) { x = clamp(x + int(r, 90, 250) * (r() < .5 ? -1 : 1), 170, 1030); h += int(r, 118, 155); } s.P.push({ x: x, h: h, w: i === 0 ? 400 : i === 23 ? 220 : 150, mv: i > 5 && i < 23 && r() < .3 ? 60 : 0, x0: x, t: r() * 6 }); }); s.h = 0;
    return { s: s, info: function () { return "Height " + s.at + " / 23"; },
      tick: function (dt) {
        s.P.forEach(function (p) { if (p.mv) { p.t += dt * 1.2; p.x = p.x0 + Math.sin(p.t) * p.mv; } }); s.dir = axis()[0]; s.x = clamp(s.x + s.dir * s.VX * dt, 20, W - 20); var o = s.h; s.vh -= 1400 * dt; s.h += s.vh * dt; s.cam += clamp(Math.max(0, s.P[s.at].h - 130) - s.cam, -900 * dt, 900 * dt);
        if (s.vh < 0) for (var i = s.P.length - 1; i >= 0; i--) { var p = s.P[i]; if (o >= p.h && s.h <= p.h && Math.abs(s.x - p.x) < p.w / 2 + 10) { s.h = p.h; s.vh = 820; s.at = i; if (i === 23) return E.win(); return; } }
        if (s.h < s.P[s.at].h - 190) { E.miss(s.x, 600); p = s.P[s.at]; s.h = p.h; s.x = p.x; s.vh = 820; s.dir = 0; }
      },
      key: function () { } };
  });

  def("Falling Notes", "When a note reaches the white line, press the key of its lane: D, F, J or K. Get 40 right to pass. A missed note or a wrong press costs 1.", function (r) {
    var K = ["d", "f", "j", "k"], C = ["#ff6b57", "#ffc531", "#3fc4a0", "#5b8dff"], s = { n: 0, a: [], next: .4, Y: 540, V: 320, K: K, win: 52, last: -1, fl: [0, 0, 0, 0] };
    return { s: s, info: function () { return "Notes " + s.n + " / 40"; },
      tick: function (dt) { if ((s.next -= dt) <= 0) { s.next = [.36, .5, .5, .72][int(r, 0, 3)]; var l = int(r, 0, 3); if (l === s.last && r() < .6) l = (l + 1) % 4; s.last = l; s.a.push({ l: l, y: -20 }); } s.a = s.a.filter(function (q) { q.y += s.V * dt; if (q.y > s.Y + s.win) { s.n = Math.max(0, s.n - 1); E.miss(390 + q.l * 140, s.Y); return false; } return true; }); s.fl = s.fl.map(function (v) { return Math.max(0, v - dt); }); },
      key: function (k) { var l = K.indexOf(k.toLowerCase()); if (l < 0) return; s.fl[l] = .12; var i = s.a.findIndex(function (q) { return q.l === l && Math.abs(q.y - s.Y) <= s.win; }); if (i < 0) { s.n = Math.max(0, s.n - 1); return E.miss(390 + l * 140, s.Y); } s.a.splice(i, 1); pop(390 + l * 140, s.Y, ["#ff5f57", "#ffc02e", "#2fd6a0", "#4f8cff"][l]); if (++s.n >= 40) E.win(); } };
  });

  def("Typing Defense", "Words fall from the sky. Type a word to shoot it down. Its first letter locks on, and you must finish it before the next. Shoot down 15. A word that lands costs 1.", function (r) {
    var D = mix("apple bridge candle dragon engine forest garden hammer island jacket kitten ladder magnet needle orange pencil quartz ribbon silver temple urchin violet window yellow zipper anchor basket copper desert falcon guitar harbor jungle marble nature planet rocket saddle turtle walnut".split(" "), r), s = { w: [], n: 0, next: .3, on: null }, at = 0;
    return { s: s, info: function () { return "Shot down " + s.n + " / 15"; },
      tick: function (dt) { if ((s.next -= dt) <= 0) { s.next = 2.1; for (var k = 0; k < D.length; k++) { var t = D[at++ % D.length]; if (!s.w.some(function (q) { return q.t[0] === t[0]; })) { s.w.push({ t: t, x: int(r, 130, 1070), y: -20, k: 0 }); break; } } } s.w = s.w.filter(function (q) { q.y += 44 * dt; if (q.y < 575) return true; if (s.on === q) s.on = null; s.n = Math.max(0, s.n - 1); E.miss(q.x, 570); return false; }); },
      key: function (k) { if (k.length !== 1) return; k = k.toLowerCase(); if (!s.on) { s.on = s.w.find(function (q) { return q.t[0] === k; }) || null; if (!s.on) return; } if (s.on.t[s.on.k] !== k) return E.bad(s.on.x, s.on.y); if (++s.on.k === s.on.t.length) { s.w.splice(s.w.indexOf(s.on), 1); pop(s.on.x, s.on.y, "#ffd23f", 20); s.on = null; if (++s.n >= 15) E.win(); } } };
  });

  def("Knife Wheel", "Press Space or click to throw a knife into the turning wheel. Hit a knife that is already there and this wheel starts over. Two wheels, 15 knives in all.", function (r) {
    var s = { st: 0, n: 0, a: 0, t: 0, k: [], fly: 0, R: 140, Y: 220, gap: .27 }; function disk() { s.k = s.st ? [0, 1.5, 3, 4.6] : [1, 2.9, 4.6]; s.need = s.st ? 8 : 7; s.got = 0; s.t = r() * 6; } disk(); s.w = function () { return s.st ? -(1.5 + .9 * Math.sin(s.t * 1.1)) : 1.7; };
    function go() { if (!s.fly) s.fly = 575; }
    return { s: s, info: function () { return "Knives " + s.n + " / 15"; },
      tick: function (dt) { s.t += dt; s.a += s.w() * dt; if (!s.fly) return; s.fly -= 1500 * dt; if (s.fly > s.Y + s.R + 20) return; s.fly = 0; var q = ((Math.PI / 2 - s.a) % 6.28319 + 6.28319) % 6.28319; if (s.k.some(function (v) { var d = Math.abs(v - q); return Math.min(d, 6.28319 - d) < s.gap; })) { s.n -= s.got; disk(); return E.miss(600, s.Y + s.R + 40); } s.k.push(q); if (++s.n >= 15) return E.win(); if (++s.got >= s.need) { s.st = 1; disk(); } },
      key: function (k) { if (k === " " || k === "Enter") go(); }, down: go };
  });

  // ---------- running several things at once ----------
  def("Traffic Control", "Click the four lights to switch them between red and green. Never let both directions go at once, and never let a queue reach the edge of the screen. Each accident costs 4 cars. Get 40 through.", function (r) {
    var s = { L: [0, 0, 0, 0], cars: [], n: 0, next: [.3, 1, 1.6, 2.2], lamp: [[505, 405], [695, 235], [515, 225], [685, 415]] }, STOP = [520, 520, 240, 240], END = [1260, 1260, 700, 700], LEN = 50;
    function xy(c) { var p = c.p - LEN / 2; return c.l === 0 ? [p, 350] : c.l === 1 ? [W - p, 290] : c.l === 2 ? [570, p] : [630, H - p]; } s.xy = xy; s.inside = function (l) { return s.cars.some(function (c) { return (l < 2) === (c.l < 2) && c.p > STOP[c.l] + 4 && c.p < STOP[c.l] + 200; }); };
    return { s: s, info: function () { return "Cars through " + s.n + " / 40"; },
      tick: function (dt) {
        range(4).forEach(function (l) { if ((s.next[l] -= dt) > 0) return; s.next[l] = 2.2 + r() * 2.4; var q = s.cars.filter(function (c) { return c.l === l; }); if (q.some(function (c) { return c.p < 60; })) { var p = xy({ l: l, p: 60 }); s.n = Math.max(0, s.n - 4); E.miss(clamp(p[0], 30, W - 30), clamp(p[1], 30, H - 30)); s.cars = s.cars.filter(function (c) { return c.l !== l || c.p > STOP[l]; }); } s.cars.push({ l: l, p: 0, c: int(r, 0, 9) }); });
        s.cars.forEach(function (c) { var m = c.p + 155 * dt; if (!s.L[c.l] && c.p <= STOP[c.l]) m = Math.min(m, STOP[c.l]); s.cars.forEach(function (o) { if (o !== c && o.l === c.l && o.p > c.p) m = Math.min(m, Math.max(c.p, o.p - LEN - 12)); }); c.p = m; }); s.cars = s.cars.filter(function (c) { if (c.p < END[c.l]) return true; s.n++; return false; }); if (s.n >= 40) return E.win();
        for (var i = 0; i < s.cars.length; i++) for (var j = 0; j < i; j++) { var a = s.cars[i], b = s.cars[j]; if ((a.l < 2) === (b.l < 2)) continue; var p = xy(a), q = xy(b); if (Math.abs(p[0] - q[0]) < 38 && Math.abs(p[1] - q[1]) < 38) { s.n = Math.max(0, s.n - 4); E.miss((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); s.cars.splice(i, 1); s.cars.splice(j, 1); return; } }
      },
      down: function (x, y) { var l = s.lamp.findIndex(function (p) { return near(x, y, p[0], p[1], 32); }); if (l >= 0) s.L[l] ^= 1; } };
  });

  def("Train Switch", "Click the round switches to send each train to the station of its own color. Deliver 12 to pass. A wrong station costs 1.", function (r) {
    var A = [300, 320], B = [560, 170], D = [560, 470], ST = [[1090, 90], [1090, 250], [1090, 390], [1090, 550]], s = { sw: [0, 0, 0], N: [A, B, D], t: [], n: 0, next: .2, C: ["#d8433f", "#2b66cf", "#f1b52c", "#2a9a60"] }, V = 118; function len(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
    function to(t) { return t.g === 0 ? A : t.g === 1 ? (t.to ? D : B) : ST[t.st]; } function from(t) { return t.g === 0 ? [-40, 320] : t.g === 1 ? A : t.to ? D : B; } function at(t) { var a = from(t), b = to(t), k = t.p / len(a, b); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; } s.where = at; s.left = function (t) { return len(from(t), to(t)) - t.p; };
    return { s: s, info: function () { return "Delivered " + s.n + " / 12"; },
      tick: function (dt) { if ((s.next -= dt) <= 0) { s.next = 3.3 + r() * 1.2; s.t.push({ c: int(r, 0, 3), g: 0, p: 0, to: 0, st: 0 }); } s.t = s.t.filter(function (t) { t.p += V * dt; if (s.left(t) > 0) return true; t.p = 0; if (t.g === 0) { t.g = 1; t.to = s.sw[0]; return true; } if (t.g === 1) { t.g = 2; t.st = t.to * 2 + s.sw[1 + t.to]; return true; } if (t.st === t.c) { s.n++; pop(ST[t.st][0], ST[t.st][1], s.C[t.c], 20); } else { s.n = Math.max(0, s.n - 1); E.miss(ST[t.st][0], ST[t.st][1]); } return false; }); if (s.n >= 12) E.win(); },
      down: function (x, y) { var i = s.N.findIndex(function (p) { return near(x, y, p[0], p[1], 38); }); if (i >= 0) s.sw[i] ^= 1; } };
  });

  def("Control Tower", "Drag from a plane to draw its route, and lead it to the circle on the runway of its color. A collision costs 1. Land 10 planes.", function (r) {
    var s = { p: [], n: 0, next: .2, run: [[360, 440], [840, 210]], C: ["#d8433f", "#2b66cf"] }, hold = null;
    function spawn() { for (var k = 0; k < 30; k++) { var e = int(r, 0, 3), x = e === 0 ? 20 : e === 1 ? W - 20 : int(r, 100, 1100), y = e === 2 ? 20 : e === 3 ? H - 20 : int(r, 80, 560); if (s.p.some(function (p) { return near(p.x, p.y, x, y, 220); }) || s.run.some(function (q) { return near(q[0], q[1], x, y, 200); })) continue; s.p.push({ x: x, y: y, a: Math.atan2(320 + r() * 200 - 100 - y, 600 + r() * 400 - 200 - x), c: int(r, 0, 1), path: [] }); return; } }
    return { s: s, info: function () { return "Landed " + s.n + " / 10"; },
      tick: function (dt) {
        if ((s.next -= dt) <= 0) { s.next = 4.5; if (s.p.length < 4) spawn(); }
        s.p = s.p.filter(function (p) { var q = p.path[0]; if (q) { var d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < 6) p.path.shift(); else p.a = Math.atan2(q[1] - p.y, q[0] - p.x); } else if ((p.x < 50 && Math.cos(p.a) < 0) || (p.x > W - 50 && Math.cos(p.a) > 0) || (p.y < 50 && Math.sin(p.a) < 0) || (p.y > H - 50 && Math.sin(p.a) > 0)) p.a = Math.atan2(320 - p.y, 600 - p.x); p.x += Math.cos(p.a) * 52 * dt; p.y += Math.sin(p.a) * 52 * dt; var R = s.run[p.c]; if (p !== hold && near(p.x, p.y, R[0], R[1], 26)) { s.n++; pop(p.x, p.y, s.C[p.c], 18); return false; } return true; });
        if (s.n >= 10) return E.win(); for (var i = 0; i < s.p.length; i++) for (var j = 0; j < i; j++) if (near(s.p[i].x, s.p[i].y, s.p[j].x, s.p[j].y, 34)) { s.n = Math.max(0, s.n - 1); E.miss(s.p[i].x, s.p[i].y); if (hold === s.p[i] || hold === s.p[j]) hold = null; s.p.splice(i, 1); s.p.splice(j, 1); return; }
      },
      down: function (x, y) { hold = s.p.slice().sort(function (a, b) { return Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y); })[0] || null; if (hold && !near(x, y, hold.x, hold.y, 42)) hold = null; if (hold) hold.path = []; },
      move: function (x, y) { if (!hold) return; var l = hold.path[hold.path.length - 1] || [hold.x, hold.y]; if (!near(x, y, l[0], l[1], 10)) hold.path.push([x, y]); }, up: function () { hold = null; } };
  });
