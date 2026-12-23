(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var W = 1200, H = 640, cv = $("cv"), g = cv.getContext("2d"), scale = 1, dpr = 1;
  var INK = "#1c1f26", MUT = "#7b818d", LINE = "#d5d9e0", PALE = "#eef0f4", RED = "#cf352e", BLUE = "#2b66cf", GREEN = "#2a9a60", YEL = "#f1b52c";
  var COL = ["#d8433f", "#2b66cf", "#f1b52c", "#2a9a60", "#7d4cc4", "#ec7b2d", "#1a9aa6", "#d65497", "#7a5a3c", "#5c6472"];
  var FONT = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';

  // ---------- language ----------
  // Everything is written in English here. ZH (zh.js) has the Chinese, keyed by the English text; # stands for any number, in the same order.
  var lang = "en", LANG_KEY = "game-bench-lang"; try { if (localStorage.getItem(LANG_KEY) === "zh") lang = "zh"; } catch (_) { /* no storage here */ }
  function T(s) {
    if (lang === "en" || typeof s !== "string") return s; if (ZH.hasOwnProperty(s)) return ZH[s];
    var n = [], k = s.replace(/\d+(\.\d+)?/g, function (m) { n.push(m); return "#"; }), i = 0; return ZH.hasOwnProperty(k) ? ZH[k].replace(/#/g, function () { return n[i++]; }) : s;
  }
  function F(s) { var a = arguments; return T(s).replace(/\$(\d)/g, function (_, n) { return a[n]; }); } // $1, $2… are filled in after translating

  // ---------- helpers ----------
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function int(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function mix(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function range(n, f) { var o = []; for (var i = 0; i < n; i++) o.push(f ? f(i) : i); return o; }
  function box(x, y, w, h, rad, fill, line, lw) { g.beginPath(); if (rad) g.roundRect(x, y, w, h, rad); else g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw || 2; g.stroke(); } }
  function disc(x, y, r, fill, line, lw) { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw || 2; g.stroke(); } }
  function txt(s, x, y, size, color, align, weight, font) { s = T(s); g.font = (weight || 600) + " " + size + "px " + (font || FONT); g.fillStyle = color || INK; g.textAlign = align || "center"; g.textBaseline = "middle"; g.fillText(s, x, y); }
  function cellAt(x, y, x0, y0, s, c, r) { var i = Math.floor((x - x0) / s), j = Math.floor((y - y0) / s); return i >= 0 && j >= 0 && i < c && j < r ? j * c + i : -1; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function near(x, y, a, b, r) { return Math.hypot(x - a, y - b) <= r; }
  var DIR = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], w: [0, -1], d: [1, 0], s: [0, 1], a: [-1, 0], W: [0, -1], D: [1, 0], S: [0, 1], A: [-1, 0] };

  function shape(k, x, y, r, fill, line, lw) {
    var i, a; g.beginPath();
    function poly(n, rot, f) { for (i = 0; i < n; i++) { a = rot + i * 2 * Math.PI / n; var q = r * (f ? f(i) : 1); g[i ? "lineTo" : "moveTo"](x + q * Math.cos(a), y + q * Math.sin(a)); } }
    if (k === 0) g.arc(x, y, r * .92, 0, 7);
    else if (k === 1) g.rect(x - r * .82, y - r * .82, r * 1.64, r * 1.64);
    else if (k === 2) poly(3, -Math.PI / 2);
    else if (k === 3) poly(10, -Math.PI / 2, function (n) { return n % 2 ? .43 : 1; });
    else if (k === 4) poly(6, 0);
    else if (k === 5) { var t = r * .33, R = r * .95;[[-t, -R], [t, -R], [t, -t], [R, -t], [R, t], [t, t], [t, R], [-t, R], [-t, t], [-R, t], [-R, -t], [-t, -t]].forEach(function (p, n) { g[n ? "lineTo" : "moveTo"](x + p[0], y + p[1]); }); }
    else if (k === 6) { g.moveTo(x, y - r); g.lineTo(x + r * .62, y); g.lineTo(x, y + r); g.lineTo(x - r * .62, y); }
    else if (k === 7) { g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.7, y - r * .3, x - r * .6, y - r * 1.35, x, y - r * .4); g.bezierCurveTo(x + r * .6, y - r * 1.35, x + r * 1.7, y - r * .3, x, y + r * .9); }
    else if (k === 8) { g.arc(x, y, r * .95, .9, 5.38); g.arc(x + r * .5, y, r * .8, 4.4, 1.88, true); }
    else { [[-.95, -.32], [.05, -.32], [.05, -.85], [1, 0], [.05, .85], [.05, .32], [-.95, .32]].forEach(function (p, n) { g[n ? "lineTo" : "moveTo"](x + p[0] * r, y + p[1] * r); }); }
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw || 3; g.stroke(); }
  }

  // Held keys. A quick tap still counts for a tenth of a second, the way a person's tap does.
  var held = {}, tapped = {};
  function on(k) { return !!held[k] || tapped[k] > performance.now(); }
  function axis() { return [(on("ArrowRight") || on("d") ? 1 : 0) - (on("ArrowLeft") || on("a") ? 1 : 0), (on("ArrowDown") || on("s") ? 1 : 0) - (on("ArrowUp") || on("w") ? 1 : 0)]; }
