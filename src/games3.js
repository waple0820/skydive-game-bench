  // ---------- games, second set: skill, strategy, management ----------
  def("炸弹寻宝", "方向键走一格，空格放炸弹，约 2 秒后向四周炸开 2 格。炸碎木箱找出 5 颗宝石，别被炸到，也别碰怪物。", function (r) {
    var C = 17, R = 9, D = [1, -1, C, -C], S = C + 1, s = { C: C, R: R, c: 68, x: 22, y: 14, p: S, bombs: [], fire: [], n: 0, safe: 1, gem: {}, mon: [] }, mt = 0;
    s.w = range(C * R, function (i) { var x = i % C, y = Math.floor(i / C); return !x || !y || x === C - 1 || y === R - 1 || (x % 2 === 0 && y % 2 === 0) ? 2 : x + y < 5 ? 0 : r() < .5 ? 1 : 0; }); var cr = mix(range(C * R).filter(function (i) { return s.w[i] === 1; }), r), hid = {}; cr.slice(0, 5).forEach(function (i) { hid[i] = 1; });
    mix(range(C * R).filter(function (i) { return !s.w[i] && i % C + Math.floor(i / C) > 9 && D.some(function (d) { return !s.w[i + d]; }); }), r).slice(0, 3).forEach(function (i) { s.mon.push({ p: i, q: i }); });
    s.blast = function (p) { var o = [p]; D.forEach(function (d) { for (var k = 1; k <= 2; k++) { var t = p + d * k; if (s.w[t] === 2) break; o.push(t); if (s.w[t] === 1) break; } }); return o; }; function xy(i) { return [s.x + (i % C + .5) * s.c, s.y + (Math.floor(i / C) + .5) * s.c]; }
    function hurt() { var q = xy(s.p); E.miss(q[0], q[1]); s.p = S; s.bombs = []; s.fire = []; s.safe = 1.5; }
    return { s: s, info: function () { return "宝石 " + s.n + " / 5"; },
      tick: function (dt) {
        s.safe -= dt; mt += dt; s.fire = s.fire.filter(function (f) { return (f.t -= dt) > 0; });
        s.bombs = s.bombs.filter(function (b) { if ((b.t -= dt) > 0) return true; var o = s.blast(b.p); o.forEach(function (i) { if (s.w[i] === 1) { s.w[i] = 0; pop(xy(i)[0], xy(i)[1], "#c98d4e", 10); if (hid[i]) s.gem[i] = 1; } }); s.fire.push({ o: o, t: .45 }); s.mon = s.mon.filter(function (m) { return o.indexOf(m.p) < 0; }); return false; });
        if (mt > .6) { mt = 0; s.mon.forEach(function (m) { m.q = m.p; var o = D.filter(function (d) { var t = m.p + d; return !s.w[t] && !s.bombs.some(function (b) { return b.p === t; }); }); if (o.length) m.p += o[int(r, 0, o.length - 1)]; }); } s.mt = mt / .6;
        if (s.safe <= 0 && (s.fire.some(function (f) { return f.o.indexOf(s.p) >= 0; }) || s.mon.some(function (m) { return m.p === s.p; }))) hurt();
      },
      key: function (k) { if (k === " ") { if (!s.bombs.length) s.bombs.push({ p: s.p, t: 1.9 }); return; } var d = DIR[k]; if (!d) return; var t = s.p + d[0] + d[1] * C; if (s.w[t] || s.bombs.some(function (b) { return b.p === t; })) return; s.p = t; if (s.gem[t]) { delete s.gem[t]; if (++s.n >= 5) E.win(); } } };
  });

  def("滚球迷宫", "按住方向键，木板就往那边倾斜，松开回平。让钢球绕开黑洞，滚进绿色终点。", function (r) {
    var s = { ax: 0, ay: 0, r: 14, w: [], hole: [], gap: [], cp: [100, 320], goal: [1080, int(r, 110, 530)] }, pts = [[100, 320]]; [290, 500, 710, 920].forEach(function (x) { var y = int(r, 125, 515); s.gap.push([x + 10, y]); s.w.push({ x: x, y: 40, w: 20, h: y - 68 - 40 }, { x: x, y: y + 68, w: 20, h: 600 - y - 68 }); pts.push([x - 55, y], [x + 75, y]); }); pts.push(s.goal);
    for (var k = 0; k < 400 && s.hole.length < 11; k++) { var q = [int(r, 90, 1110), int(r, 75, 565)]; if (pts.some(function (p, i) { return i && segDist(q[0], q[1], pts[i - 1], p) < 72; }) || s.w.some(function (w) { return q[0] > w.x - 26 && q[0] < w.x + 46; }) || s.hole.some(function (h) { return near(h[0], h[1], q[0], q[1], 80); })) continue; s.hole.push(q); }
    function put() { s.x = s.cp[0]; s.y = s.cp[1]; s.vx = s.vy = s.ax = s.ay = 0; } put(); s.pts = pts;
    return { s: s, info: function () { return "过门 " + s.gap.filter(function (q) { return q[0] < s.cp[0]; }).length + " / 4"; },
      tick: function (dt) { var t = axis(), f = Math.exp(-1.1 * dt); s.ax += clamp(t[0] * 2 - s.ax, -9 * dt, 9 * dt); s.ay += clamp(t[1] * 2 - s.ay, -9 * dt, 9 * dt); s.vx = (s.vx + s.ax * 130 * dt) * f; s.vy = (s.vy + s.ay * 130 * dt) * f; s.x += s.vx * dt; s.y += s.vy * dt; if (s.x < 54) { s.x = 54; s.vx = Math.abs(s.vx) * .4; } if (s.x > 1146) { s.x = 1146; s.vx = -Math.abs(s.vx) * .4; } if (s.y < 54) { s.y = 54; s.vy = Math.abs(s.vy) * .4; } if (s.y > 586) { s.y = 586; s.vy = -Math.abs(s.vy) * .4; } s.w.forEach(function (w) { bounce(s, w, .4); }); s.gap.forEach(function (q) { if (s.x > q[0] + 34 && q[0] + 65 > s.cp[0]) s.cp = [q[0] + 65, q[1]]; }); if (near(s.x, s.y, s.goal[0], s.goal[1], 24)) return E.win(); if (s.hole.some(function (h) { return near(s.x, s.y, h[0], h[1], 20); })) { E.miss(s.x, s.y); put(); } },
      key: function () { } };
  });

  var DROP = [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0]]];
  function dropTurn(p) { var h = Math.max.apply(null, p.map(function (q) { return q[1]; })); return p.map(function (q) { return [h - q[1], q[0]]; }); }
  function dropFits(b, p, x, y) { return p.every(function (q) { var a = q[0] + x, c = q[1] + y; return a >= 0 && a < 10 && c < 14 && (c < 0 || !b[c * 10 + a]); }); }
  TEST.drop = { turn: dropTurn, fits: dropFits };
  def("落块消行", "← → 移动，↑ 旋转，空格直接落到底。填满一整行就会消除，一共消 8 行。堆到顶算失误，会清空重来，已消的行数保留。", function (r) {
    var s = { b: range(140, function () { return 0; }), n: 0, t: 0 }; function pick() { var k = int(r, 0, 13); return k > 12 ? 6 : k % 6; } s.nk = pick();
    function next() { s.k = s.nk; s.nk = pick(); s.p = DROP[s.k]; s.x = 4; s.y = 0; s.t = 0; if (!dropFits(s.b, s.p, s.x, s.y)) { E.miss(600, 60); s.b = s.b.map(function () { return 0; }); } } s.p = DROP[s.k = pick()]; s.x = 4; s.y = 0;
    function lock() { s.p.forEach(function (q) { var i = (q[1] + s.y) * 10 + q[0] + s.x; if (i >= 0) s.b[i] = s.k + 1; }); for (var y = 13; y >= 0; y--) if (s.b.slice(y * 10, y * 10 + 10).every(Boolean)) { s.b.splice(y * 10, 10); s.b = range(10, function () { return 0; }).concat(s.b); y++; s.n++; for (var c = 0; c < 10; c++) pop(402 + c * 44, 34 + y * 44, "#ffffff", 4); } if (s.n >= 8) return E.win(); next(); }
    return { s: s, info: function () { return "消掉 " + Math.min(8, s.n) + " / 8 行"; },
      tick: function (dt) { s.t += dt; if (s.t < .62) return; s.t = 0; if (dropFits(s.b, s.p, s.x, s.y + 1)) s.y++; else lock(); },
      key: function (k) { if (k === " ") { while (dropFits(s.b, s.p, s.x, s.y + 1)) s.y++; return lock(); } var d = DIR[k]; if (!d) return; if (d[0]) { if (dropFits(s.b, s.p, s.x + d[0], s.y)) s.x += d[0]; } else if (d[1] > 0) { if (dropFits(s.b, s.p, s.x, s.y + 1)) { s.y++; s.t = 0; } } else { var q = dropTurn(s.p); [0, -1, 1, -2].some(function (m) { if (!dropFits(s.b, q, s.x + m, s.y)) return false; s.p = q; s.x += m; return true; }); } } };
  });

  function bowlStep(s, dt) { // ball is B[0]; returns true while anything moves
    var B = s.B, on = false; B.forEach(function (b, i) { if (b.out || (!b.vx && !b.vy)) return; b.x += b.vx * dt; b.y += b.vy * dt; var f = Math.exp(-(i ? 2.2 : .12) * dt); b.vx *= f; b.vy *= f; if (Math.hypot(b.vx, b.vy) < 12) b.vx = b.vy = 0; if (b.x > 1150 || b.y < 185 || b.y > 455) { b.out = true; b.vx = b.vy = 0; } else on = on || b.vx || b.vy; });
    for (var i = 0; i < B.length; i++) for (var j = i + 1; j < B.length; j++) { var a = B[i], b = B[j]; if (a.out || b.out) continue; var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r; if (d >= m || !d) continue; dx /= d; dy /= d; var wa = 1 / a.m, wb = 1 / b.m, o = (m - d) / (wa + wb); a.x -= dx * o * wa; a.y -= dy * o * wa; b.x += dx * o * wb; b.y += dy * o * wb; var v = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy; if (v > 0) { v *= 1.85 / (wa + wb); a.vx -= v * dx * wa; a.vy -= v * dy * wa; b.vx += v * dx * wb; b.vy += v * dy * wb; on = true; } } return on;
  }
  TEST.bowlStep = bowlStep;
  def("保龄球", "从球上按住，朝要滚的方向拖，拖得越长越快，松手出球。每轮 2 球，10 个瓶打完重摆，累计击倒 30 个。一个没碰到扣 5 个。", function (r) {
    var s = { n: 0, turn: 0, move: false, aim: null, B: [] }; function ball() { return { x: 140, y: int(r, 230, 410), vx: 0, vy: 0, r: 23, m: 5 }; } function rack() { s.turn = 0; s.B = [ball()]; for (var k = 0; k < 4; k++) for (var j = 0; j <= k; j++) { var x = 860 + k * 50, y = 320 + (j - k / 2) * 58; s.B.push({ x: x, y: y, x0: x, y0: y, vx: 0, vy: 0, r: 13, m: 1 }); } } rack();
    function down(b) { return b.out || Math.hypot(b.x - b.x0, b.y - b.y0) > 5; }
    return { s: s, info: function () { return "击倒 " + s.n + " / 30 · 本轮第 " + (s.turn + 1) + " 球"; },
      tick: function (dt) { if (!s.move || bowlStep(s, dt)) return; s.move = false; var P = s.B.slice(1), k = P.filter(down).length; s.n += k; if (!k) { s.n = Math.max(0, s.n - 5); E.miss(900, 320); } if (s.n >= 30) return E.win(); P = P.filter(function (b) { return !down(b); }); if (++s.turn > 1 || !P.length) return rack(); P.forEach(function (b) { b.x = b.x0; b.y = b.y0; }); s.B = [ball()].concat(P); },
      down: function (x, y) { if (!s.move && near(x, y, s.B[0].x, s.B[0].y, 45)) s.aim = [x, y]; }, move: function (x, y) { if (s.aim) s.aim = [x, y]; },
      up: function () { if (!s.aim) return; var b = s.B[0], dx = s.aim[0] - b.x, dy = s.aim[1] - b.y, d = Math.hypot(dx, dy); s.aim = null; if (d < 15) return; var v = Math.min(350, d) * 3.6 / d; b.vx = dx * v; b.vy = dy * v; s.move = true; } };
  });

  // x,y: middle of the rear axle
  function carBox(c) { var u = Math.cos(c.a), v = Math.sin(c.a); return [[76, -22], [76, 22], [-20, 22], [-20, -22]].map(function (q) { return [c.x + q[0] * u - q[1] * v, c.y + q[0] * v + q[1] * u]; }); }
  function carMove(c, d) { var a = c.a + d / 56 * Math.tan(c.st * .2) / 2; return { x: c.x + d * Math.cos(a), y: c.y + d * Math.sin(a), a: c.a + d / 56 * Math.tan(c.st * .2), st: c.st }; }
  function carHit(c, O) { var P = carBox(c); if (P.some(function (p) { return p[0] < 20 || p[0] > 1180 || p[1] < 30 || p[1] > 610; })) return true; var ax = [[Math.cos(c.a), Math.sin(c.a)], [-Math.sin(c.a), Math.cos(c.a)], [1, 0], [0, 1]]; return O.some(function (o) { var Q = [[o[0], o[1]], [o[0] + o[2], o[1]], [o[0] + o[2], o[1] + o[3]], [o[0], o[1] + o[3]]]; return ax.every(function (n) { function pr(L) { var v = L.map(function (p) { return p[0] * n[0] + p[1] * n[1]; }); return [Math.min.apply(null, v), Math.max.apply(null, v)]; } var a = pr(P), b = pr(Q); return a[0] < b[1] && b[0] < a[1]; }); }); }
  function carIn(c, t) { return carBox(c).every(function (p) { return p[0] > t[0] - 2 && p[0] < t[0] + t[2] + 2 && p[1] > t[1] - 2 && p[1] < t[1] + t[3] + 2; }); }
  TEST.car = { move: carMove, hit: carHit, inside: carIn };
  def("倒车入库", "↑ 前进一小段，↓ 倒车一小段，← → 每按一次打一档方向，最多 3 档。把红车整个停进绿色车位，别蹭到别的车。停好 2 次。", function (r) {
    var s = { n: 0 }; function lot() { s.O = []; var t = int(r, 2, 8) + (s.n ? 0 : 11); range(22).forEach(function (i) { var x = 135 + i % 11 * 86, y = i > 10 ? 470 : 40; if (i === t) s.t = [x, y, 84, 128]; else if (Math.abs(i - t) === 1 || r() < .75) s.O.push([x + 18, y + 14, 48, 100, int(r, 1, 9)]); }); s.car = { x: s.n ? 1060 : 80, y: s.n ? 350 : 290, a: s.n ? Math.PI : 0, st: 0 }; } lot();
    return { s: s, info: function () { return "停好 " + s.n + " / 2"; },
      key: function (k) { var d = DIR[k]; if (!d) return; if (d[0]) { s.car.st = clamp(s.car.st + d[0], -3, 3); return; } var c = carMove(s.car, -d[1] * 14); if (carHit(c, s.O)) return E.miss(clamp(s.car.x, 30, W - 30), s.car.y); s.car = c; if (carIn(c, s.t)) { if (++s.n >= 2) return E.win(); lot(); } } };
  });

  // Four suits of seven cards. card = suit * 7 + rank - 1, suits 0,1 red and 2,3 black.
  function ccOk(c, on) { return c % 7 + 1 === on % 7 && (c < 14) !== (on < 14); }
  function ccMoves(S) { var o = []; function to(c, from) { var h = Math.floor(c / 7); if (S.h[h] === c % 7) o.push([from, "h", c]); var e = false; S.c.forEach(function (q, i) { if (from === i) return; if (!q.length) { if (!e && (from > 5 || S.c[from].length > 1)) { e = true; o.push([from, i, c]); } } else if (ccOk(c, q[q.length - 1])) o.push([from, i, c]); }); if (from < 6 && S.f.length < 3) o.push([from, "f", c]); } S.c.forEach(function (q, i) { if (q.length) to(q[q.length - 1], i); }); S.f.forEach(function (c, i) { to(c, 6 + i); }); return o; }
  function ccDo(S, m) { var T = { c: S.c.map(function (q) { return q.slice(); }), f: S.f.slice(), h: S.h.slice() }; if (m[0] < 6) T.c[m[0]].pop(); else T.f.splice(m[0] - 6, 1); if (m[1] === "h") T.h[Math.floor(m[2] / 7)]++; else if (m[1] === "f") T.f.push(m[2]); else T.c[m[1]].push(m[2]); return T; }
  function ccSolve(S0) { var key = function (S) { return S.c.map(String).sort().join("|") + "#" + S.f.slice().sort(); }, val = function (S) { var v = 0; S.h.forEach(function (h) { v -= h * 6; }); S.c.forEach(function (q) { q.forEach(function (c, i) { for (var j = i + 1; j < q.length; j++) if (q[j] % 7 > c % 7) { v += 2; break; } }); }); return v + S.f.length * 2; }, seen = {}, B = {}, n = 0; function push(S, p, m) { var k = key(S); if (seen[k]) return; seen[k] = 1; var v = val(S) + 400; (B[v] = B[v] || []).push({ S: S, p: p, m: m }); } push(S0, null, null); while (n++ < 2500) { var v = -1; for (var k in B) { v = k; break; } if (v < 0) return null; var N = B[v].pop(); if (!B[v].length) delete B[v]; if (N.S.h.every(function (h) { return h === 7; })) { var o = []; for (; N.p; N = N.p) o.unshift(N.m); return o; } ccMoves(N.S).forEach(function (m) { push(ccDo(N.S, m), N, m); }); } return null; }
  TEST.ccSolve = ccSolve;
  def("空当接龙", "先点要移动的牌，再点目标。列里要红黑交替、从大到小往下接；左上 3 个空位各放一张；右上按花色从 A 收到 7。全部收完过关，卡住点「重摆」。", function (r) {
    var s; do { var d = mix(range(28), r); s = { c: range(6, function (i) { return d.filter(function (_, k) { return k % 6 === i; }); }), f: [], h: [0, 0, 0, 0], sel: null }; } while (!ccSolve(s)); var SU = ["♥", "♦", "♣", "♠"], CW = 92, CH = 124; s.at = { col: function (i, j) { var n = s.c[i].length; return [170 + i * 152, 186 + j * Math.min(48, 320 / Math.max(1, n - 1))]; }, f: function (i) { return [170 + i * 112, 28]; }, h: function (i) { return [580 + i * 112, 28]; } };
    function inn(x, y, p) { return x >= p[0] && x < p[0] + CW && y >= p[1] && y < p[1] + CH; }
    return { s: s, info: function () { return "收好 " + s.h.reduce(function (a, b) { return a + b; }, 0) + " / 28"; },
      down: function (x, y) {
        var hit = null; range(3).forEach(function (i) { if (inn(x, y, s.at.f(i))) hit = ["f", i]; }); range(4).forEach(function (i) { if (inn(x, y, s.at.h(i))) hit = ["h", i]; }); range(6).forEach(function (i) { var p = s.at.col(i, 0); if (x >= p[0] && x < p[0] + CW && y >= p[1]) hit = [i, i]; }); if (!hit) { s.sel = null; return; }
        if (s.sel === null) { if (hit[0] === "f" && s.f[hit[1]] !== undefined) s.sel = 6 + hit[1]; else if (hit[0] >= 0 && s.c[hit[0]].length) s.sel = hit[0]; return; }
        if (s.sel === hit[0] || (hit[0] === "f" && s.sel === 6 + hit[1])) { s.sel = null; return; } var c = s.sel < 6 ? s.c[s.sel][s.c[s.sel].length - 1] : s.f[s.sel - 6], q = s.c[hit[0]], ok = hit[0] === "h" ? s.h[Math.floor(c / 7)] === c % 7 : hit[0] === "f" ? s.sel < 6 && s.f.length < 3 : !q.length || ccOk(c, q[q.length - 1]);
        if (!ok) { s.sel = null; return E.bad(x, y); } var T = ccDo(s, [s.sel, hit[0], c]); s.c = T.c; s.f = T.f; s.h = T.h; s.sel = null; if (s.h.every(function (h) { return h === 7; })) E.win();
      } };
  }, { redo: true });

  // shortest join between two tiles with at most two bends, going through empty cells (a one-cell margin around the board counts as empty)
  function joinPath(a, C, R, i, j) { if (i === j || a[i] !== a[j]) return null; var cc = C + 2, rr = R + 2, f = function (k) { return (Math.floor(k / C) + 1) * cc + k % C + 1; }, A = f(i), B = f(j), free = function (p) { var x = p % cc - 1, y = Math.floor(p / cc) - 1; return x < 0 || y < 0 || x >= C || y >= R || a[y * C + x] < 0; }, Q = [[A, -1, 0, null]], seen = {}; for (var h = 0; h < Q.length; h++) { var q = Q[h]; if (q[0] === B) { var o = []; for (; q; q = q[3]) o.unshift(q[0]); return o; } [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d, k) { var x = q[0] % cc + d[0], y = Math.floor(q[0] / cc) + d[1], t = q[2] + (q[1] >= 0 && q[1] !== k ? 1 : 0), p = y * cc + x; if (x < 0 || y < 0 || x >= cc || y >= rr || t > 2 || (p !== B && !free(p))) return; var K = p * 4 + k; if (seen[K] !== undefined && seen[K] <= t) return; seen[K] = t; Q.push([p, k, t, q]); }); } return null; }
  function joinAny(a, C, R) { for (var i = 0; i < a.length; i++) if (a[i] >= 0) for (var j = i + 1; j < a.length; j++) if (a[i] === a[j] && joinPath(a, C, R, i, j)) return [i, j]; return null; }
  TEST.joinAny = joinAny;
  def("连连看", "点两个一样的图案。它们之间能用不超过两个弯的线连起来，中间没有别的图案挡着，就会一起消失。全部消完过关。", function (r) {
    var C = 12, R = 7, s = { C: C, R: R, a: mix(range(84, function (i) { return i % 14; }), r), sel: -1, c: 78, x: 132, y: 47, fx: null }; function live() { while (s.a.some(function (v) { return v >= 0; }) && !joinAny(s.a, C, R)) { var k = range(84).filter(function (i) { return s.a[i] >= 0; }), v = mix(k.map(function (i) { return s.a[i]; }), r); k.forEach(function (i, n) { s.a[i] = v[n]; }); } } live();
    return { s: s, info: function () { return "还剩 " + s.a.filter(function (v) { return v >= 0; }).length + " 个"; }, tick: function (dt) { if (s.fx && (s.fx.t -= dt) <= 0) s.fx = null; },
      down: function (x, y) { var i = cellAt(x, y, s.x, s.y, s.c, C, R); if (i < 0 || s.a[i] < 0) return; if (s.sel < 0 || s.sel === i) { s.sel = s.sel === i ? -1 : i; return; } var p = joinPath(s.a, C, R, s.sel, i); if (!p) { E.bad(x, y); s.sel = i; return; } s.a[i] = s.a[s.sel] = -1; s.sel = -1; s.fx = { p: p, t: .35 }; if (s.a.every(function (v) { return v < 0; })) return E.win(); live(); } };
  });

  function jamSolve(V0, cap) { var key = function (V) { return V.map(function (v) { return v.h ? v.x : v.y; }).join(""); }, Q = [[V0, null, null]], seen = {}; seen[key(V0)] = 1; for (var h = 0; h < Q.length && h < cap; h++) { var V = Q[h][0], G = {}; V.forEach(function (v) { for (var k = 0; k < v.l; k++) G[v.h ? v.y * 6 + v.x + k : (v.y + k) * 6 + v.x] = 1; }); if (V[0].x === 4) { var o = []; for (var n = Q[h]; n[1]; n = n[1]) o.unshift(n[2]); return o; } for (var i = 0; i < V.length; i++) for (var d = -1; d < 2; d += 2) { var v = V[i], p = v.h ? v.x : v.y; for (var k = 1; ; k++) { var e = d > 0 ? p + v.l - 1 + k : p - k; if (e < 0 || e > 5 || G[v.h ? v.y * 6 + e : e * 6 + v.x]) break; var T = V.slice(); T[i] = v.h ? { x: p + d * k, y: v.y, l: v.l, h: 1 } : { x: v.x, y: p + d * k, l: v.l, h: 0 }; var q = key(T); if (!seen[q]) { seen[q] = 1; Q.push([T, Q[h], [i, d * k]]); } } } } return null; }
  TEST.jamSolve = jamSolve;
  def("挪车出库", "按住车前后拖动，横着的只能左右动，竖着的只能上下动。给红车让出路，把它从右边的出口开出去。", function (r) {
    var s; for (var tries = 0; ; tries++) { var V = [{ x: int(r, 0, 1), y: 2, l: 2, h: 1 }], G = {}; G[12 + V[0].x] = G[13 + V[0].x] = 1; for (var k = 0; k < 60 && V.length < 12; k++) { var h = +(r() < .45), l = r() < .3 ? 3 : 2, x = int(r, 0, h ? 6 - l : 5), y = int(r, 0, h ? 5 : 6 - l), o = range(l, function (n) { return h ? y * 6 + x + n : (y + n) * 6 + x; }); if ((h && y === 2) || o.some(function (i) { return G[i]; })) continue; o.forEach(function (i) { G[i] = 1; }); V.push({ x: x, y: y, l: l, h: h }); } var a = jamSolve(V, 5000); if (a && a.length >= (tries < 150 ? 10 : 7)) { s = { V: V, c: 98, x: 306, y: 26 }; break; } }
    s.hold = null;
    function free(v) { var G = {}; s.V.forEach(function (q) { if (q !== v) for (var k = 0; k < q.l; k++) G[q.h ? q.y * 6 + q.x + k : (q.y + k) * 6 + q.x] = 1; }); var p = v.h ? v.x : v.y, a = p, b = p; while (a > 0 && !G[v.h ? v.y * 6 + a - 1 : (a - 1) * 6 + v.x]) a--; while (b + v.l < 6 && !G[v.h ? v.y * 6 + b + v.l : (b + v.l) * 6 + v.x]) b++; return [a, b]; }
    return { s: s, info: function () { return "让红车开到右边出口"; },
      down: function (x, y) { var a = Math.floor((x - s.x) / 98), b = Math.floor((y - s.y) / 98), v = s.V.find(function (q) { return q.h ? b === q.y && a >= q.x && a < q.x + q.l : a === q.x && b >= q.y && b < q.y + q.l; }); if (v) s.hold = { v: v, f: free(v), o: v.h ? x : y, p: v.h ? v.x : v.y }; },
      move: function (x, y) { var hold = s.hold; if (hold) hold.p = clamp((hold.v.h ? hold.v.x : hold.v.y) + ((hold.v.h ? x : y) - hold.o) / 98, hold.f[0], hold.f[1]); },
      up: function () { if (!s.hold) return; var v = s.hold.v, p = Math.round(s.hold.p); s.hold = null; if (v.h) v.x = p; else v.y = p; if (v === s.V[0] && p === 4) E.win(); } };
  }, { redo: true });

  // connect four: b[row * 7 + col], row 0 on top
  function c4Row(b, c) { for (var y = 5; y >= 0; y--) if (!b[y * 7 + c]) return y; return -1; }
  function c4Won(b, i, w) { var x = i % 7, y = Math.floor(i / 7); return [[1, 0], [0, 1], [1, 1], [1, -1]].some(function (d) { var n = 1;[1, -1].forEach(function (m) { for (var k = 1; k < 4; k++) { var a = x + d[0] * m * k, c = y + d[1] * m * k; if (a < 0 || c < 0 || a > 6 || c > 5 || b[c * 7 + a] !== w) break; n++; } }); return n >= 4; }); }
  function c4Val(b, w) { var v = 0; for (var i = 0; i < 42; i++) [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(function (d) { var x = i % 7, y = Math.floor(i / 7), ex = x + 3 * d[0], ey = y + 3 * d[1]; if (ex > 6 || ey > 5 || ey < 0) return; var me = 0, it = 0; for (var k = 0; k < 4; k++) { var q = b[(y + d[1] * k) * 7 + x + d[0] * k]; if (q === w) me++; else if (q) it++; } if (!it) v += [0, 1, 4, 20, 0][me]; if (!me) v -= [0, 1, 4, 24, 0][it]; }); return v; }
  function c4Best(b, w, dep, al, be) { var best = -1, bv = -1e9; al = al === undefined ? -1e9 : al; be = be === undefined ? 1e9 : be; [3, 2, 4, 1, 5, 0, 6].some(function (c) { var y = c4Row(b, c); if (y < 0) return false; var i = y * 7 + c; b[i] = w; var v = c4Won(b, i, w) ? 1e5 + dep : dep <= 1 ? c4Val(b, w) : -c4Best(b, 3 - w, dep - 1, -be, -al).v; b[i] = 0; if (v > bv) { bv = v; best = c; } al = Math.max(al, v); return al >= be; }); return best < 0 ? { c: -1, v: 0 } : { c: best, v: bv }; }
  TEST.c4Best = c4Best;
  def("四子连线", "点一列，你的红子会落到这一列最下面。横、竖、斜先连成 4 子就赢。赢电脑一局过关，输了重开。", function (r) {
    var s = { b: range(42, function () { return 0; }), wait: 0, end: 0, c: 94, x: 271, y: 58, last: -1 }; function over(m, bad) { s.say = m; s.end = 1.8; if (bad) E.miss(600, 320); }
    return { s: s, info: function () { return s.wait || s.end ? "电脑在想" : "轮到你"; },
      tick: function (dt) { if (s.end) { if ((s.end -= dt) <= 0) { s.end = 0; s.b = s.b.map(function () { return 0; }); s.last = -1; } return; } if (!s.wait || (s.wait -= dt) > 0) return; s.wait = 0; var c = c4Best(s.b, 2, r() < .4 ? 2 : 4); if (c.c < 0) return over("下满了，平局，马上重开"); var i = c4Row(s.b, c.c) * 7 + c.c; s.b[i] = 2; s.last = i; if (c4Won(s.b, i, 2)) over("这局输了，马上重开", true); else if (s.b.every(Boolean)) over("下满了，平局，马上重开"); },
      down: function (x) { if (s.wait || s.end) return; var c = Math.floor((x - s.x) / s.c); if (c < 0 || c > 6) return; var y = c4Row(s.b, c); if (y < 0) return E.bad(x, 320); var i = y * 7 + c; s.b[i] = 1; s.last = i; if (c4Won(s.b, i, 1)) return E.win(); s.wait = .4; } };
  });

  def("战棋", "蓝方是你。点自己的棋子，再点亮起的格子移动，点射程内的红方攻击；每回合每个棋子移动一次、攻击一次。都动完点「结束回合」。消灭全部敌人。", function (r) {
    var C = 12, R = 6, D = [1, -1, C, -C], T = { "剑": [12, 4, 3, 1], "弓": [8, 3, 3, 3], "骑": [10, 4, 5, 1], "兵": [6, 2, 3, 1], "弩": [5, 2, 2, 3], "将": [11, 3, 2, 1] }, s = { C: C, R: R, c: 92, x: 48, y: 6, T: T, sel: -1, fx: [], turn: 1, plus: 0 };
    function unit(k, p, me) { var t = T[k], h = t[0] + (me ? s.plus : 0); return { k: k, p: p, me: me, hp: h, max: h, atk: t[1], mv: t[2], rg: t[3], moved: false, hit: false }; } function step(p, d) { var t = p + d; return t < 0 || t >= C * R || (Math.abs(d) === 1 && Math.floor(t / C) !== Math.floor(p / C)) ? -1 : t; }
    s.dist = function (a, b) { return Math.abs(a % C - b % C) + Math.abs(Math.floor(a / C) - Math.floor(b / C)); }; s.reach = function (p, n, far) { var d = {}, Q = [p]; d[p] = 0; for (var h = 0; h < Q.length; h++) { if (d[Q[h]] >= n) continue; D.forEach(function (e) { var t = step(Q[h], e); if (t < 0 || d[t] !== undefined || s.w[t] || (!far && s.u.some(function (u) { return u.p === t; }))) return; d[t] = d[Q[h]] + 1; Q.push(t); }); } return d; };
    function setup() { s.u = [unit("剑", 2 * C + 1, true), unit("弓", 3 * C, true), unit("骑", 4 * C + 1, true)].concat(s.foe.map(function (q) { return unit(q[0], q[1], false); })); s.sel = -1; s.turn = 1; } do { s.w = range(C * R, function (i) { return +(i % C > 2 && i % C < 9 && r() < .2); }); s.u = []; } while (Object.keys(s.reach(C, 99, true)).length + s.w.filter(Boolean).length < C * R);
    s.foe = mix(range(C * R).filter(function (i) { return i % C > 8; }), r).slice(0, 5).map(function (p, i) { return [["兵", "兵", "兵", "弩", "将"][i], p]; }); setup();
    function strike(a, b) { b.hp -= a.atk; s.fx.push({ a: a.p, b: b.p, n: a.atk, t: .9 }); if (b.hp <= 0) s.u.splice(s.u.indexOf(b), 1); } function xy(p) { return [s.x + (p % C + .5) * s.c, s.y + (Math.floor(p / C) + .5) * s.c]; }
    function end() { s.sel = -1; s.u.filter(function (u) { return !u.me; }).forEach(function (e) { var M = s.u.filter(function (u) { return u.me; }); if (!M.length) return; var d = s.reach(e.p, e.mv), best = null; Object.keys(d).forEach(function (q) { q = +q; M.forEach(function (m) { var k = s.dist(q, m.p), far = s.reach(q, 30, true)[m.p] || 0, v = (k <= e.rg ? 1000 - m.hp * 5 + k * 3 : 0) - far * 4 - d[q] * .1; if (!best || v > best.v) best = { v: v, q: q, m: m, ok: k <= e.rg }; }); }); e.p = best.q; if (best.ok) strike(e, best.m); }); s.turn++; if (!s.u.some(function (u) { return u.me; })) { E.miss(600, 280); s.plus += 4; return setup(); } s.u.forEach(function (u) { u.moved = u.hit = false; }); }
    return { s: s, info: function () { return "第 " + s.turn + " 回合 · 剩 " + s.u.filter(function (u) { return !u.me; }).length + " 个敌人"; }, tick: function (dt) { s.fx = s.fx.filter(function (f) { return (f.t -= dt) > 0; }); },
      down: function (x, y) { if (x > 500 && x < 700 && y > 574 && y < 628) return end(); var i = cellAt(x, y, s.x, s.y, s.c, C, R); if (i < 0) return; var u = s.u[s.sel], k = s.u.findIndex(function (v) { return v.p === i; }), v = s.u[k]; if (v && v.me) { s.sel = k; return; } if (!u) return; if (v) { if (u.hit || s.dist(u.p, i) > u.rg) return E.bad(x, y); u.hit = u.moved = true; strike(u, v); s.sel = s.u.indexOf(u); if (!s.u.some(function (q) { return !q.me; })) E.win(); return; } if (u.moved || s.reach(u.p, u.mv)[i] === undefined) return E.bad(x, y); u.p = i; u.moved = true; } };
  });

  def("跑商", "低买高卖。表里是五座城当天的价格；点城名过去，路上花 1 天，价格会变。货舱装 20 件，30 天内把钱赚到 6000。超时算失误，重新开始。", function (r) {
    var N = ["海港", "山城", "草原", "沙洲", "京都"], K = ["茶叶", "布匹", "瓷器", "香料"], B = [12, 32, 70, 130], m = range(4, function () { return mix([.6, .8, 1, 1.25, 1.5], r); }), ph = range(20, function () { return r() * 6.28; }), s = { N: N, K: K };
    function start() { s.day = 1; s.at = 0; s.gold = 200; s.bag = [0, 0, 0, 0]; } start(); s.price = function (k, c) { return Math.round(B[k] * m[k][c] * (1 + .16 * Math.sin(s.day * .9 + ph[k * 5 + c]))); }; s.room = function () { return 20 - s.bag.reduce(function (a, b) { return a + b; }, 0); };
    s.cx = function (c) { return 226 + c * 112; }; s.ry = function (k) { return 230 + k * 92; }; s.bx = [838, 932, 1026, 1120];
    return { s: s, info: function () { return "第 " + s.day + " / 30 天 · 钱 " + s.gold + " / 6000"; },
      down: function (x, y) {
        if (y > 100 && y < 166) { var c = range(5).find(function (q) { return Math.abs(x - s.cx(q)) < 54; }); if (c === undefined || c === s.at) return; s.at = c; if (++s.day > 30) { E.miss(600, 320); start(); } return; }
        var k = range(4).find(function (q) { return Math.abs(y - s.ry(q)) < 28; }), i = s.bx.findIndex(function (q) { return Math.abs(x - q) < 42; }); if (k === undefined || i < 0) return; var p = s.price(k, s.at), n = i < 2 ? Math.min(s.room(), Math.floor(s.gold / p), i ? 99 : 1) : Math.min(s.bag[k], i === 3 ? 99 : 1); if (n <= 0) return E.bad(x, y); if (i < 2) { s.gold -= n * p; s.bag[k] += n; } else { s.gold += n * p; s.bag[k] -= n; } if (s.gold >= 6000) E.win();
      } };
  });

  function fuse(a, d) { var o = a.slice(), moved = false; for (var k = 0; k < 4; k++) { var L = range(4, function (j) { return d === 0 ? k * 4 + j : d === 1 ? k * 4 + 3 - j : d === 2 ? j * 4 + k : (3 - j) * 4 + k; }), v = L.map(function (i) { return a[i]; }).filter(Boolean), q = []; for (var i = 0; i < v.length; i++) if (v[i] === v[i + 1]) { q.push(v[i] + 1); i++; } else q.push(v[i]); L.forEach(function (i, j) { o[i] = q[j] || 0; if (o[i] !== a[i]) moved = true; }); } return moved ? o : null; }
  TEST.fuse = fuse;
  def("数字合并", "按方向键，所有方块一起滑向那边，相同的数字撞上会合并翻倍。合出 512 过关。格子塞满动不了算失误，重新开始。", function (r) {
    var s = { a: [] }; function add() { var f = range(16).filter(function (i) { return !s.a[i]; }); if (f.length) s.a[f[int(r, 0, f.length - 1)]] = r() < .9 ? 1 : 2; } function start() { s.a = range(16, function () { return 0; }); add(); add(); } start();
    return { s: s, info: function () { return "最大 " + Math.pow(2, Math.max.apply(null, s.a)) + " / 512"; },
      key: function (k) { var d = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3, a: 0, d: 1, w: 2, s: 3 }[k]; if (d === undefined) return; var o = fuse(s.a, d); if (!o) return; s.a = o; if (s.a.some(function (v) { return v >= 9; })) return E.win(); add(); if (range(4).every(function (q) { return !fuse(s.a, q); })) { E.miss(600, 320); start(); } } };
  });

  def("黑暗迷宫", "火把只能照亮身边。按方向键走路，找到 3 颗水晶，再走到出口的门。走过的地方会留下脚印。", function (r) {
    var C = 21, R = 11, c = 57, D = [1, -1, C, -C], s = { C: C, R: R, c: c, x: 1, y: 6, p: C + 1, seen: {}, gem: {}, n: 0, w: range(C * R, function () { return 1; }) }, st = [C + 1]; s.w[C + 1] = 0; s.seen[C + 1] = 1;
    while (st.length) { var q = st[st.length - 1], o = mix(D.slice(), r).filter(function (d) { var t = q + 2 * d, a = t % C, b = Math.floor(t / C); return t > 0 && b > 0 && b < R - 1 && a > 0 && a < C - 1 && s.w[t]; }); if (!o.length) { st.pop(); continue; } s.w[q + o[0]] = 0; s.w[q + 2 * o[0]] = 0; st.push(q + 2 * o[0]); }
    range(C * R).forEach(function (i) { var a = i % C, b = Math.floor(i / C); if (s.w[i] && a > 0 && b > 0 && a < C - 1 && b < R - 1 && (a + b) % 2 && r() < .16) s.w[i] = 0; }); var f = mix(range(C * R).filter(function (i) { return !s.w[i] && i % 2 === (Math.floor(i / C) % 2 ? (Math.floor(i / C) * C + 1) % 2 : 0) && i % C + Math.floor(i / C) > 8; }), r); s.exit = f[0]; f.slice(1, 4).forEach(function (i) { s.gem[i] = 1; });
    function xy(i) { return [s.x + (i % C + .5) * c, s.y + (Math.floor(i / C) + .5) * c]; }
    return { s: s, info: function () { return "水晶 " + s.n + " / 3"; },
      key: function (k) { var d = DIR[k]; if (!d) return; var t = s.p + d[0] + d[1] * C; if (s.w[t]) return; s.p = t; s.seen[t] = 1; if (s.gem[t]) { delete s.gem[t]; s.n++; } if (t === s.exit && s.n >= 3) E.win(); } };
  });
