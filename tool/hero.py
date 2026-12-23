"""Draw docs/hero.png, the picture at the top of the README: python3 tool/hero.py (needs playwright and pillow)."""
import pathlib
from playwright.sync_api import sync_playwright

R = pathlib.Path(__file__).resolve().parent.parent
html = (R / "index.html").read_text(encoding="utf-8")
tail = "  ranks();\n})();"
assert html.count(tail) == 1
DRAW = r'''
window.hero = function () {
  var c = document.createElement("canvas"), w = 1600, h = 620; c.width = w * 2; c.height = h * 2; g = c.getContext("2d"); g.scale(2, 2);
  g.fillStyle = "#0d1233"; g.fillRect(0, 0, w, h); var q = g.createRadialGradient(1180, 300, 0, 1180, 300, 900); q.addColorStop(0, "#2c3b9e"); q.addColorStop(1, "rgba(44,59,158,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h);
  // five ribbons, one per ability, all pulled along by the pointer
  var C = GROUPS.map(function (v) { return v.c; }), tip = [742, 520];
  function at(i, t) { var k = i - 2, a = [tip[0] + 40 + k * 9, tip[1] - 22 + k * 11], b = [930 + k * 40, 500 + k * 34], d = [1120 + k * 80, 215 + k * 78], e = [1730, -30 + i * 134], u = 1 - t; return [0, 1].map(function (n) { return u * u * u * a[n] + 3 * u * u * t * b[n] + 3 * u * t * t * d[n] + t * t * t * e[n]; }); }
  function wide(t) { return 9 + 58 * Math.pow(t, .8); }
  C.forEach(function (col, i) {
    var L = [], M = []; for (var t = 0; t <= 1.001; t += .01) { var p = at(i, t), n = at(i, t + .004), l = Math.hypot(n[0] - p[0], n[1] - p[1]), x = -(n[1] - p[1]) / l, y = (n[0] - p[0]) / l, r = wide(t) / 2; L.push([p[0] + x * r, p[1] + y * r]); M.unshift([p[0] - x * r, p[1] - y * r]); }
    g.beginPath(); L.concat(M).forEach(function (p, k) { g[k ? "lineTo" : "moveTo"](p[0], p[1]); }); g.closePath(); var s = g.createLinearGradient(tip[0], tip[1], 1600, 60); s.addColorStop(0, tone(col, .25)); s.addColorStop(1, tone(col, -.18)); g.fillStyle = s; g.fill();
    g.save(); g.clip(); g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 3; g.setLineDash([46, 34]); g.beginPath(); for (t = 0; t <= 1; t += .02) { p = at(i, t); g[t ? "lineTo" : "moveTo"](p[0], p[1]); } g.stroke(); g.restore();
  });
  function on(i, t, f, s) { var p = at(i, t), n = at(i, t - .02); g.save(); g.translate(p[0], p[1]); shade(5, 9, 30 * s, 26 * s, .32); g.scale(s, s); f(Math.atan2(n[1] - p[1], n[0] - p[0])); g.restore(); }
  on(0, .6, function () { fruit(0, 0, 0, 34); }, .92); on(0, .8, function (a) { g.rotate(a + Math.PI / 2); fighter(0, 0, "#ffffff"); }, 1.35);
  on(1, .47, function (a) { car(0, 0, a, 74, "#ffffff"); }, .82); on(1, .76, function (a) { car(0, 0, a, 74, "#ffd23f"); }, 1.12);
  on(2, .62, function (a) { [[-1, 0], [0, 0], [1, 0], [0, -1]].forEach(function (v) { box(v[0] * 24 - 12, v[1] * 24 - 2, 23, 23, 4, "#ffc21f"); }); }, 1.05); on(2, .84, function () { rock(0, 0, 34); }, 1);
  on(3, .5, function () { gem(0, 0, 25, "#ff5a8a"); }, .9); on(3, .78, function () { box(-29, -29, 58, 58, 11, "#ffffff"); txt("512", 0, 2, 25, "#0b6b48", "center", 900); }, 1.1);
  on(4, .58, function () { disc(0, 0, 30, "#1c1f3a"); flat(0, -2, 14, "#fff"); txt("8", 0, 0, 20, "#111", "center", 900); g.globalAlpha = .35; flat(-11, -15, 7, "#fff"); g.globalAlpha = 1; }, .95); on(4, .85, function () { star5(0, 0, 30); }, 1.05);
  // the pointer, diving
  g.save(); g.translate(tip[0], tip[1]); g.rotate(-1.72); g.scale(4.3, 4.3); g.shadowColor = "rgba(3,5,25,.55)"; g.shadowBlur = 34; g.shadowOffsetY = 16; g.beginPath(); [[0, 0], [0, 27], [6.4, 21.2], [10.6, 31], [15.6, 28.9], [11.4, 19.2], [20, 18.8]].forEach(function (p, i) { g[i ? "lineTo" : "moveTo"](p[0], p[1]); }); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.shadowColor = "transparent"; g.lineWidth = 1.7; g.lineJoin = "round"; g.strokeStyle = "#0d1233"; g.stroke(); g.restore();
  var F = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif'; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#ffc21f"; g.font = "800 40px " + F; g.fillText("Skydive", 84, 170); g.fillStyle = "#fff"; g.font = "900 128px " + F; g.letterSpacing = "-4px"; g.fillText("Game", 78, 284); g.fillText("Bench", 78, 402); g.letterSpacing = "0px"; g.font = "600 31px " + F; g.fillStyle = "#c9d0f2"; g.fillText("50 games that never wait", 84, 474); g.fillText("for the agent", 84, 514);
  return c.toDataURL("image/png");
};
'''
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page()
    pg.route("https://bench.test/", lambda r: r.fulfill(body=html.replace(tail, DRAW + tail), content_type="text/html; charset=utf-8"))
    pg.goto("https://bench.test/"); pg.wait_for_timeout(1500)
    import base64
    from io import BytesIO
    from PIL import Image
    Image.open(BytesIO(base64.b64decode(pg.evaluate("hero()").split(",")[1]))).convert("RGB").resize((2400, 930), Image.LANCZOS).save(R / "docs/hero.png", optimize=True); b.close()
