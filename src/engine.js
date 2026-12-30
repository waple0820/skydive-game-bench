  // ---------- the line-up ----------
  // Five abilities and the 3D games, played in this order. limit: seconds allowed per game; LONG has the exceptions.
  var LONG = { "100-Piece Jigsaw": 600, "Block Well": 300, "Bead Towers": 300 };
  var GROUPS = [
    { name: "Reflexes", c: "#ff5a3c", limit: 180, about: "Act the moment you see it. Half a beat late is a miss.", games: "Mole Patrol|Fruit Slicer|Falling Notes|Road Crossing|Dusk Runner|Canyon Glider|Star Dodge|Space Squadron|Big Fish, Small Fish|Knife Wheel" },
    { name: "Steady Control", c: "#2f7bff", limit: 180, about: "Hold, let go and keep correcting. Your hands never rest.", games: "Snake|Brick Breaker|Table Tennis|Slalom|Race Track|Platform Dash|Sky Hopper|Marble Maze|Moon Landing|Meteor Belt" },
    { name: "Many Things at Once", c: "#8a4dff", limit: 240, about: "Several things happen together. Decide what comes first.", games: "Traffic Control|Train Switch|Control Tower|Tower Defense|Tank Battle|Bomb Hunter|Maze Heist|Block Drop" },
    { name: "Planning", c: "#0fa56f", limit: 300, about: "The board does not rush you, but the clock keeps running.", games: "Gem Match|Box Pusher|Five in a Row|Four in a Row|Free Cell Seven|Pair Link|Car Escape|Number Merge|Tactics|Dark Maze|Dungeon Crawl|Trade Route" },
    { name: "Aim and Touch", c: "#f0960a", limit: 240, about: "Direction, strength and landing point all have to be right.", games: "Tower Stack|Mini Golf|Pool|Bowling|Catapult|Bubble Shooter|Missile Defense|Parking|Typing Defense|100-Piece Jigsaw" },
    { name: "3D Worlds", c: "#0a9fb5", limit: 240, about: "Real depth, moving cameras and goals that hide behind things.", games: "Coast Race|Paper Plane|Rail Runner|Sky Marble|Lunar Hop|Drone Delivery|Forklift|Claw Machine|Free Kick|Fruit Storm|City Shield|Air Hockey|Crystal Maze|Block Well|Bead Towers" }
  ];
  GROUPS.forEach(function (q, k) { q.games = q.games.split("|"); q.games.forEach(function (n) { var l = LV.find(function (v) { return v.name === n; }); l.group = k; l.limit = LONG[n] || q.limit; }); });
  var ORDER = [].concat.apply([], GROUPS.map(function (q) { return q.games; })); LV.sort(function (a, b) { return ORDER.indexOf(a.name) - ORDER.indexOf(b.name); });
  // How far along a game is, 0..1. Most say so themselves ("3 / 12" or "45%"); the rest are worked out here.
  var FAR = {
    "Brick Breaker": function (s) { return 1 - s.b.length / 32; }, "Space Squadron": function (s) { return ((s.wave - 1) * 21 + 21 - s.e.length) / 42; }, "Bubble Shooter": function (s) { return 1 - Object.keys(s.b).length / 102; }, "Pair Link": function (s) { return 1 - s.a.filter(function (v) { return v >= 0; }).length / 84; }, "Dungeon Crawl": function (s) { return s.f / 3; }, "Race Track": function (s) { return (s.lap + s.i / s.N) / 2; }, "Trade Route": function (s) { return (s.gold - 200) / 5800; }, "Table Tennis": function (s) { return s.me / 5; }, "Number Merge": function (s) { return (Math.max.apply(null, s.a) - 2) / 7; }, "Dark Maze": function (s) { return s.n / 4; }, "Tactics": function (s) { return 1 - s.u.filter(function (u) { return !u.me; }).length / 5; }
  };
  function far(name, G) { var v, m; if (G.far) v = G.far(); else if (FAR[name]) v = FAR[name](G.s); else { var t = G.info(); m = /(\d+)%/.exec(t); if (m) v = m[1] / 100; else { m = /(\d+)\s*\/\s*(\d+)/.exec(t); v = m ? m[1] / m[2] : 0; } } return Math.round(clamp(v, 0, .99) * 100) / 100; }

  // ---------- engine ----------
  var run = null, last = 0, acc = 0, glide = 0, marks = [], flash = 0, best = 0, chimed = 0, STEP = 1 / 120, READY = 3;
  var E = {
    bad: function (x, y) { if (!run) return; if (run.game.three) Stage.mark(x, y); else marks.push({ x: x, y: y, t: performance.now() }); },
    miss: function (x, y) { if (!run) return; if (x === undefined) { x = W / 2; y = H / 2; } E.bad(x, y); if (run.game.three) Stage.flash(); else pop(x, y, "#ff5a4a", 20); Sound.play("miss"); flash = .35; run.miss++; },
    win: function () { finish("pass"); }
  };
  function sec(s) { s = Math.max(0, s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = Math.floor(s % 60), p = function (n) { return (n < 10 ? "0" : "") + n; }; return (h ? h + ":" + p(m) : m) + ":" + p(q); }
  function took(s) { return s < 60 ? (Math.round(s * 10) / 10).toFixed(1) + (lang === "zh" ? " 秒" : " s") : sec(s); }
  function view(id) { ["home", "play", "over"].forEach(function (v) { $(v).hidden = v !== id; }); if (id !== "play") $(id).querySelector(".slot").appendChild($("clips")); window.scrollTo(0, 0); }
  var SEED = 1; // everyone gets the same openings
  function deal(i) { return LV[i].make(rng(SEED * 7919 + i * 104729 + 13)); }
  function drop(G) { if (G && G.three) Stage.free(G.three.scene); }
  function home() { drop(run && run.game); run = null; Sound.music(null); Sound.keep(null); view("home"); }
  function level(i) {
    var l = LV[i], q = GROUPS[l.group]; run.i = i; run.steps = run.miss = 0; run.over = false; run.wait = READY; acc = 0; marks = []; sparks = []; flash = 0; held = {}; tapped = {}; $("stamp").hidden = true; calm(); drop(run.game); run.game = deal(i); best = 0; Stage.show(run.game.three); Sound.music(i); run.beep = 4;
    $("play").style.setProperty("--c", q.c); $("lv").textContent = T(l.name); $("num").textContent = (i + 1) + " / " + LV.length; $("goal").textContent = T(l.goal); $("redo").hidden = !l.redo; $("quit").textContent = T(run.one ? "Exit practice" : "End test"); $("r-cat").textContent = T(q.name); $("r-name").textContent = T(l.name); $("r-goal").textContent = T(l.goal); $("r-lim").textContent = F("Time limit: $1 minutes", l.limit / 60); $("ready").hidden = false;
    $("card").textContent = ""; LV.forEach(function (v, k) { var e = document.createElement("i"), r = run.res[k]; e.className = k === i ? "now" : r ? (r.state === "pass" ? "ok" : "no") : ""; e.style.setProperty("--g", GROUPS[v.group].c); if (k && LV[k - 1].group !== v.group) e.style.marginLeft = "7px"; $("card").appendChild(e); });
    size(); hud(); cv.focus({ preventScroll: true });
  }
  function spent() { return run.wait > 0 ? 0 : (performance.now() - run.t0) / 1000; }
  function finish(state) { // pass, giveup or timeout
    if (!run || run.over) return; run.over = true; var l = LV[run.i], t = Math.min(l.limit, Math.round(spent() * 10) / 10), me = run; run.res[run.i] = { state: state, sec: t, steps: run.steps, miss: run.miss, far: state === "pass" ? 1 : far(l.name, run.game) }; held = {}; hud(t); Sound.fade(); Sound.play(state === "pass" ? "pass" : "over"); $("ready").hidden = true; if (reel) reel.end = T(STATE[state][1]);
    var st = $("stamp"), sm = document.createElement("small"), r = run.res[run.i]; st.className = state === "pass" ? "ok" : "no"; st.textContent = T({ pass: "Passed", giveup: "Gave up", timeout: "Time up" }[state]); sm.textContent = state === "pass" ? F("Time $1 · Steps $2 · Misses $3", took(t), run.steps, run.miss) : F("$1% done", Math.round(r.far * 100)); st.appendChild(sm); st.hidden = false; if (state === "pass") for (var k = 0; k < 5; k++) pop(200 + k * 200, 260, ["#ffd23f", "#ff5a8a", "#4fb6ff", "#5fe08a", "#ff8a2e"][k], 24);
    setTimeout(function () { if (run !== me) return; cut(); if (run.one) { home(); if (clips.length) $("clips").scrollIntoView({ block: "center" }); } else if (run.i + 1 < LV.length) level(run.i + 1); else report(); }, 1500);
  }
  var FROM = Math.min(LV.length, Math.max(1, +new URLSearchParams(location.search).get("from") || 1)) - 1; // ?from=51 starts the test at game 51
  function begin(one) { Sound.wake(); run = { res: [], one: one !== undefined }; view("play"); level(one === undefined ? FROM : one); }
  function hud(t) { var l = LV[run.i], u = t === undefined ? spent() : t, left = Math.max(0, l.limit - u); $("clock").textContent = sec(Math.ceil(left)); $("clock").className = left < 20 ? "low" : ""; $("steps").textContent = run.steps; $("miss").textContent = run.miss; $("prog").textContent = T(run.game.info()); }
  // A step forward in any game gets a chime.
  function cheer(t) { var v = far(LV[run.i].name, run.game); if (v >= best + .02 && t - chimed > 250) { chimed = t; Sound.play("good"); } best = Math.max(best, v); Sound.keep(run.game.hum ? run.game.hum() : HUM[LV[run.i].name] ? HUM[LV[run.i].name](run.game.s) : null); }
  var HUM = { "Moon Landing": function (s) { return s.burn > 0 ? ["jet", .5, .8] : null; }, "Race Track": function (s) { return ["engine", s.go ? .55 : .05, s.go ? .7 : .3]; } };
  function size() { var b = $("stage").getBoundingClientRect(), k = Math.min(b.width / W, b.height / H); if (!(k > 0)) return; scale = k; dpr = Math.min(2, window.devicePixelRatio || 1); cv.style.width = W * k + "px"; cv.style.height = H * k + "px"; cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr); Stage.size(W * k, H * k); }
  new ResizeObserver(function () { if (!$("play").hidden) { size(); paint(performance.now(), 0); } }).observe($("stage"));
  function paint(t, dt) {
    if (!run) return; if (run.game.three) { Stage.paint(run.game.three, dt); return; } g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.globalAlpha = 1; g.save(); run.game.draw(); g.restore(); finishLook(); effects(dt);
    if (flash > 0) { flash -= dt; var a = clamp(flash * 1.6, 0, .5), q = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .62); q.addColorStop(0, "rgba(255,40,30,0)"); q.addColorStop(1, "rgba(255,40,30," + a + ")"); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    marks = marks.filter(function (m) { return t - m.t < 450; }); marks.forEach(function (m) { g.globalAlpha = 1 - (t - m.t) / 450; line([[m.x - 20, m.y - 20], [m.x + 20, m.y + 20]], "#fff", 12); line([[m.x + 20, m.y - 20], [m.x - 20, m.y + 20]], "#fff", 12); line([[m.x - 20, m.y - 20], [m.x + 20, m.y + 20]], "#ff3b30", 7); line([[m.x + 20, m.y - 20], [m.x - 20, m.y + 20]], "#ff3b30", 7); g.globalAlpha = 1; });
  }
  function frame(t) {
    requestAnimationFrame(frame); var dt = Math.min(.25, (t - last) / 1000); last = t; if (!run || $("play").hidden) return;
    if (run.wait > 0) { run.wait -= dt; var n = Math.max(1, Math.ceil(run.wait)); $("r-n").textContent = n; if (n < run.beep) { run.beep = n; Sound.play("count"); } if (run.wait <= 0) { run.wait = 0; run.t0 = performance.now(); $("ready").hidden = true; Sound.play("go"); roll(); } }
    else if (!run.over) {
      // fixed 120 ticks a second at real speed whatever the display rate; the game never waits
      if (run.game.tick) { acc += dt; while (acc >= STEP && run && !run.over) { acc -= STEP; run.game.tick(STEP); } }
      if (run && !run.over) { if (spent() >= LV[run.i].limit) finish("timeout"); else { hud(); cheer(t); } }
    }
    paint(t, dt); film(t);
  }
  requestAnimationFrame(frame);

  function pt(e) { var b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; }
  function live() { return run && !run.over && !(run.wait > 0); }
  cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  cv.addEventListener("pointerdown", function (e) { if (!live() || !e.isPrimary || e.button === 1) return; e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } run.steps++; Sound.play("tap"); var p = pt(e); hits.push({ x: p[0], y: p[1], t: performance.now() }); if (run.game.down) run.game.down(p[0], p[1], e.button); });
  cv.addEventListener("pointermove", function (e) {
    if (!live() || !e.isPrimary || !run.game.move || !(e.buttons || LV[run.i].hover)) return;
    // in games steered by hovering, each separate glide of the mouse is a step
    if (!e.buttons) { if (e.timeStamp - glide > 150) run.steps++; glide = e.timeStamp; }
    (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { if (live()) { var p = pt(q); run.game.move(p[0], p[1]); } });
  });
  cv.addEventListener("pointermove", function (e) { ptr = pt(e); });
  function lift(e) { if (!live() || !e.isPrimary) return; var p = pt(e); if (e.type === "pointerup" && run.game.move) run.game.move(p[0], p[1]); if (live() && run.game.up) run.game.up(p[0], p[1]); }
  cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
  function plain(k) { return k.length === 1 ? k.toLowerCase() : k; }
  window.addEventListener("keydown", function (e) {
    if (!run || run.over || $("play").hidden || e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab" || e.key === "Shift" || e.key === "CapsLock") return;
    if (e.target.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
    if (!run.game.key) return; e.preventDefault(); var k = plain(e.key); held[k] = true; if (!live()) return; if (!e.repeat) { run.steps++; Sound.play("tap"); tapped[k] = performance.now() + 100; } run.game.key(e.key, e.repeat);
  });
  window.addEventListener("keyup", function (e) { delete held[plain(e.key)]; });
  window.addEventListener("blur", function () { held = {}; });

  // Giving up needs a second click, so a stray one cannot end a level. The keyboard goes back to the game after the first: Space on the button would count as the second.
  var arm = null, armT = 0;
  function calm() { if (arm) { arm.classList.remove("sure"); arm.textContent = arm.dataset.t; arm = null; } clearTimeout(armT); }
  function twice(b, ask, f) { b.addEventListener("click", function () { if (!run || run.over) return; if (arm === b) { calm(); f(); return; } calm(); arm = b; b.dataset.t = b.textContent; b.textContent = T(ask); b.classList.add("sure"); armT = setTimeout(calm, 15000); cv.focus({ preventScroll: true }); }); }
  twice($("skip"), "Click again to give up", function () { finish("giveup"); });
  twice($("quit"), "Click again to leave", function () { cut(); if (run.one) home(); else { run.over = true; report(); } });
  $("redo").addEventListener("click", function () { if (!live()) return; run.game = deal(run.i); run.steps++; cv.focus({ preventScroll: true }); });

  // ---------- recording ----------
  // With "Record video" on, a game is filmed at real speed with the score line on top and the agent's pointer and keys drawn in.
  // The full test films these five, the same for every agent; practice films whatever is played. The clips stay in this tab until they are saved.
  var DEMOS = ["Space Squadron", "Race Track", "Traffic Control", "Pool", "Coast Race"], TOP = 80, reel = null, clips = [], ptr = null, hits = [];
  function roll() {
    cut(); hits = []; if (!$("rec").checked || !window.MediaRecorder || !run.one && DEMOS.indexOf(LV[run.i].name) < 0) return;
    try {
      var c = el("canvas"), type = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/mp4;codecs=avc1.42E01F", "video/webm;codecs=vp9", "video/webm"].find(function (t) { return MediaRecorder.isTypeSupported(t); }), parts = [], name = LV[run.i].name; c.width = W; c.height = H + TOP;
      var film30 = c.captureStream(30), voice = Sound.stream(); if (voice) film30.addTrack(voice.clone()); var me = { x: c.getContext("2d"), t: 0, end: "", tape: new MediaRecorder(film30, { mimeType: type, videoBitsPerSecond: 5e6 }) };
      me.tape.ondataavailable = function (e) { if (e.data.size) parts.push(e.data); };
      me.tape.onstop = function () { clips.push({ name: name, end: me.end, file: "game-bench-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + (/mp4/.test(type) ? ".mp4" : ".webm"), url: URL.createObjectURL(new Blob(parts, { type: type.split(";")[0] })) }); reels(); };
      reel = me; film(performance.now()); me.tape.start(1000);
    } catch (_) { reel = null; } // the test goes on without a recording
  }
  function cut() { var r = reel; reel = null; if (r && r.tape.state !== "inactive") r.tape.stop(); }
  function film(t) {
    if (!reel || t - reel.t < 30) return; reel.t = t; var keep = g, l = LV[run.i], keys = Object.keys(held).concat(Object.keys(tapped).filter(function (k) { return !held[k] && tapped[k] + 150 > t; })), x = 24; g = reel.x; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    try {
      g.fillStyle = "#171e4d"; g.fillRect(0, 0, W, TOP); g.fillStyle = GROUPS[l.group].c; g.fillRect(0, TOP - 5, W, 5); txt(l.name, 24, 38, 30, "#fff", "left", 800); txt(run.game.info(), W / 2 + 60, 38, 22, "#fff", "center", 700); txt(reel.end || sec(Math.ceil(Math.max(0, l.limit - spent()))), W - 24, 38, 28, reel.end ? "#ffc21f" : "#fff", "right", 800);
      g.drawImage(run.game.three ? Stage.canvas : cv, 0, TOP, W, H); g.translate(0, TOP); var dial = run.game.three && run.game.three.dial && run.game.three.dial(); if (dial) { box(W - 190, H - 92, 168, 76, 14, "rgba(13,18,51,.72)"); txt("" + dial[0], W - 38, H - 64, 40, "#fff", "right", 900); txt(dial[1], W - 38, H - 32, 14, "#c9d0f2", "right"); }
      hits = hits.filter(function (h) { return t - h.t < 400; }); hits.forEach(function (h) { g.globalAlpha = 1 - (t - h.t) / 400; disc(h.x, h.y, 10 + (t - h.t) / 12, null, "#fff", 9); disc(h.x, h.y, 10 + (t - h.t) / 12, null, "#ff3b30", 4); }); g.globalAlpha = 1;
      if (ptr) { g.beginPath(); [[0, 0], [0, 30], [7, 23.5], [12, 34.5], [17.5, 32], [12.5, 21.5], [22, 21]].forEach(function (p, i) { g[i ? "lineTo" : "moveTo"](ptr[0] + p[0], ptr[1] + p[1]); }); g.closePath(); g.fillStyle = "#111"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.lineJoin = "round"; g.stroke(); }
      keys.forEach(function (k) { var n = { " ": "Space", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" }[k] || k.toUpperCase(), w = n.length > 1 ? 104 : 54; g.beginPath(); g.roundRect(x, H - 74, w, 50, 10); g.fillStyle = "rgba(255,255,255,.94)"; g.fill(); g.strokeStyle = "#171e4d"; g.lineWidth = 3; g.stroke(); txt(n, x + w / 2, H - 48, 26, "#171e4d", "center", 800); x += w + 10; });
    } finally { g = keep; }
  }
  function reels() { // the clips move to whichever screen is showing
    var w = $("reels"); w.textContent = ""; $("clips").hidden = !clips.length; clips.forEach(function (c) { var d = el("div"), v = el("video"), a = el("a", "btn", T("Save video")), h = el("p"); v.src = c.url; v.controls = true; v.muted = true; v.playsInline = true; a.href = c.url; a.download = c.file; h.appendChild(el("b", "", T(c.name))); h.appendChild(document.createTextNode(" " + T(c.end))); d.appendChild(v); d.appendChild(h); d.appendChild(a); w.appendChild(d); });
  }

  // ---------- results ----------
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function rowOf(tag, cells, right) { var r = el("tr"); cells.forEach(function (c, i) { var d = c instanceof Node ? c : el(tag, right.indexOf(i) >= 0 ? "r" : "", c); r.appendChild(d); }); return r; }
  // 2 points for a clear, up to 1 for how far an unfinished game got
  function eng(n) { return EN[n] || n; } // records sent in before the page had English use the Chinese names
  function points(q) { return q.state === "pass" ? 2 : q.far || 0; }
  function bar(k, c) { var b = el("span", "bar"), i = el("i"); i.style.width = Math.round(k * 100) + "%"; i.style.background = c; b.appendChild(i); return b; }
  function skills(levels) { // share of the points earned in each ability
    var w = el("div", "skills"); GROUPS.forEach(function (G) { var a = levels.filter(function (q) { return G.games.indexOf(eng(q.game)) >= 0; }), k = a.reduce(function (n, q) { return n + points(q); }, 0) / Math.max(1, a.length * 2), d = el("div"); if (!a.length) return; d.appendChild(el("b", "", T(G.name))); d.appendChild(bar(k, G.c)); d.appendChild(el("span", "pc", Math.round(k * 100) + "%")); w.appendChild(d); }); return w;
  }
  var STATE = { pass: ["ok", "Passed"], giveup: ["no", "Gave up"], timeout: ["no", "Time up"], none: ["na", "Not played"] };
  function ended(q) { var a = T(STATE[q.state][1]); return q.state === "pass" || q.state === "none" ? a : a + F(", $1% done", Math.round(q.far * 100)); }
  var doc = null, pending = null;
  function report() {
    var t = { seconds: 0, steps: 0, miss: 0, passed: 0, score: 0 }, lv = LV.map(function (l, i) { var q = run.res[i] || { state: "none", sec: 0, steps: 0, miss: 0, far: 0 }; t.seconds += q.sec; t.steps += q.steps; t.miss += q.miss; if (q.state === "pass") t.passed++; t.score += points(q); return { game: l.name, state: q.state, sec: q.sec, steps: q.steps, miss: q.miss, far: q.far }; });
    doc = { seed: SEED, score: Math.round(t.score * 10) / 10, passed: t.passed, seconds: Math.round(t.seconds * 10) / 10, steps: t.steps, miss: t.miss, levels: lv }; pending = null; drop(run.game); run = null; Sound.music(null); Sound.keep(null);
    var s = $("sum"); s.textContent = "";[[doc.score, F("Score out of $1", LV.length * 2)], [doc.passed + " / " + LV.length, T("Passed")], [took(doc.seconds), T("Total time")], [doc.steps, T("Total steps")], [doc.miss, T("Misses")]].forEach(function (p) { var d = el("div"); d.appendChild(el("b", "", p[0])); d.appendChild(el("span", "", p[1])); s.appendChild(d); }); $("prof").textContent = ""; $("prof").appendChild(skills(lv));
    var tb = el("table"); tb.appendChild(rowOf("th", ["", "Game", "Ability", "Result", "Points", "Time", "Steps", "Misses"].map(T), [4, 5, 6, 7])); lv.forEach(function (q, i) { var m = STATE[q.state], no = q.state === "none"; tb.appendChild(rowOf("td", [i + 1, T(LV[i].name), T(GROUPS[LV[i].group].name), el("td", m[0], ended(q)), points(q).toFixed(1), no ? "–" : took(q.sec), no ? "–" : q.steps, no ? "–" : q.miss], [4, 5, 6, 7])); }); $("sheet").textContent = ""; $("sheet").appendChild(tb);
    $("msg").textContent = ""; $("send").disabled = false; $("send").textContent = T("Submit result"); view("over"); $("name").focus({ preventScroll: true });
  }
  // The board mixes two kinds of rows. REVIEWED comes from results/*.json, merged through pull requests and put in by build.py.
  // Everything else was sent in by whoever took the test: shared through the hosting page's record store, or kept in this browser when the page runs on its own.
  var store = window.artifactData && window.artifactData.collection ? window.artifactData.collection("scores") : null, local = [], mine = null, KEEP = "game-bench-runs", REPO = "https://github.com/waple0820/skydive-game-bench", OWNER = "waple0820"; // OWNER: whose results are official
  try { local = JSON.parse(localStorage.getItem(KEEP)) || []; } catch (_) { /* no storage here */ }
  function keep(v) { local.push(v); try { localStorage.setItem(KEEP, JSON.stringify(local)); } catch (_) { /* lasts until the page is closed */ } return v; }
  // Rows are ranked by the total. The first 50 games and the 3D games also have a column each; results from before the 3D games only have the first.
  function part(v, three) { var a = v.levels.filter(function (q) { return (GROUPS[5].games.indexOf(eng(q.game)) >= 0) === three; }); return a.length ? Math.round(a.reduce(function (n, q) { return n + points(q); }, 0) * 10) / 10 : null; }
  function same(a, b) { return a.score === b.score && a.steps === b.steps && a.seconds === b.seconds; }
  // A record sent in before the 3D games came is the beginning of the reviewed result that has them.
  function begins(q, v) { return v.levels.length < q.levels.length && v.levels.every(function (l, i) { return l.sec === q.levels[i].sec && l.steps === q.levels[i].steps; }); }
  function board(a) { // every row once, best first
    var top = REVIEWED.map(function (f) { return Object.assign({ name: f.name, info: f }, f.run); });
    return top.concat(a.filter(function (v) { return !top.some(function (q) { if (!same(q, v) && !begins(q, v)) return false; q.own = q.own || v.own; return true; }); })).sort(function (p, q) { return q.score - p.score || p.seconds - q.seconds || p.steps - q.steps; });
  }
  function own(v) { return !!v.own || !!mine && v.name === mine.name && same(v, mine); }
  function why(e) { return (e && (e.code || e.message)) || T("unknown error"); }
  function all() { if (!store) return Promise.resolve(local); var o = []; function page(c, n) { var q = { limit: 100 }; if (c) q.cursor = c; return store.list(q).then(function (p) { o = o.concat(p.records.map(function (x) { return Object.assign({ own: !!x.mine }, x.value); })); return p.nextCursor && n < 10 ? page(p.nextCursor, n + 1) : o; }); } return page(null, 1); }
  function about(f) { // who ran it and how, for reviewed rows
    var p = el("p", "about"); p.textContent = [f.agent, f.model, f.version, f.setup, f.date].filter(Boolean).join(" · "); if (/^https:/.test(f.evidence)) { var a = el("a", "", T("Watch the recording")); a.href = f.evidence; a.target = "_blank"; a.rel = "noopener"; p.appendChild(document.createTextNode(" · ")); p.appendChild(a); } if (f.notes) { p.appendChild(el("br")); p.appendChild(document.createTextNode(f.notes)); } return p;
  }
  function ranks() { // reviewed results are ranked; the ones people sent in stand below them, without a rank
    var b = $("ranks"), s = $("sent"); b.textContent = ""; b.appendChild(el("p", "note", T("Loading results…")));
    all().then(function (a) { return [a]; }, function (e) { return [local, e]; }).then(function (got) { // without the store the reviewed results still show
      var a = board(got[0]), top = a.filter(function (v) { return v.info; }), rest = a.filter(function (v) { return !v.info; }); b.textContent = s.textContent = ""; b.appendChild(top.length ? list(top, true) : el("p", "note", T("No results yet.")));
      $("open").hidden = !rest.length && !got[1]; if (got[1]) s.appendChild(el("p", "no", F("The results people sent in could not be loaded ($1). Reload the page to try again.", why(got[1])))); if (rest.length) s.appendChild(list(rest, false));
    });
  }
  function list(a, ranked) {
    function cut(v) { return ranked ? v : v.slice(1); }
    var right = [2, 4, 5, 6, 7, 8, 9].map(function (n) { return ranked ? n : n - 1; }), t = el("table"); t.appendChild(rowOf("th", cut(["Rank", "Agent", "Total", "", "First 50", "3D games", "Passed", "Total time", "Total steps", "Misses", ""].map(T)), right));
    a.slice(0, 200).forEach(function (v, i) {
      var td = el("td", "r"), m = el("button", "more", T("Details")), bt = el("td", "wide"); var old = part(v, false), deep = part(v, true); bt.appendChild(bar(v.score / (LV.length * 2), "#ffc21f")); m.type = "button"; td.appendChild(m); var nm = el("td", "nm", v.name), row; if (own(v) && !v.info) nm.appendChild(el("span", "tag me", T("Your result"))); if (v.info) nm.appendChild(v.info.submitter === OWNER ? el("span", "tag top", T("Official")) : el("span", "tag seen", T("Verified"))); row = t.appendChild(rowOf("td", cut([i + 1, nm, el("td", "r big", v.score.toFixed(1)), bt, el("td", old === null ? "r na" : "r", old === null ? "–" : old.toFixed(1)), el("td", deep === null ? "r na" : "r", deep === null ? v.info ? T("Coming soon") : "–" : deep.toFixed(1)), v.passed + " / " + v.levels.length, took(v.seconds), v.steps, v.miss, td]), right));
      var r = el("tr"), c = el("td"), d = el("div", "det"); r.hidden = true; c.colSpan = ranked ? 11 : 10; if (own(v)) { row.id = "mine"; if (!v.info) row.className = "mine"; } if (v.info) c.appendChild(about(v.info)); c.appendChild(skills(v.levels)); v.levels.forEach(function (q, n) { var x = el("span"); x.appendChild(el("span", STATE[q.state][0], n + 1 + " " + T(eng(q.game)))); x.appendChild(document.createTextNode(q.state === "pass" ? F("$1, $2 steps", took(q.sec), q.steps) : ended(q))); d.appendChild(x); }); c.appendChild(d); r.appendChild(c); t.appendChild(r);
      m.addEventListener("click", function () { r.hidden = !r.hidden; m.textContent = T(r.hidden ? "Details" : "Hide"); });
    }); return t;
  }
  $("save").addEventListener("submit", function (ev) {
    ev.preventDefault(); var n = $("name").value.trim(), m = $("msg"), b = $("send"); if (!n) { m.className = "no"; m.textContent = T("Enter your model name first."); $("name").focus(); return; }
    if (!pending || pending.v.name !== n) { var v = JSON.parse(JSON.stringify(doc)); v.name = n; pending = { v: v, key: window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random() }; }
    b.disabled = true; b.textContent = T("Submitting…"); (store ? store.create(pending.v, { operationKey: pending.key }) : Promise.resolve(keep(pending.v))).then(function () { mine = pending.v; b.textContent = T("Submitted"); m.className = "ok"; m.textContent = T("Result submitted. It is listed under Community results, which are not checked or ranked. The test is complete."); ranks(); })
      .catch(function (e) { b.disabled = false; b.textContent = T("Submit result"); m.className = "no"; m.textContent = F("The result was not submitted ($1). Press Submit result again. It will not be counted twice.", why(e)); });
  });
  $("jcopy").addEventListener("click", function () { var b = this, t = b.textContent, v = { format: 1, name: $("name").value.trim(), agent: "", model: "", version: "", date: new Date().toISOString().slice(0, 10), setup: "", evidence: "", submitter: "", notes: "", run: doc }; (navigator.clipboard ? navigator.clipboard.writeText(JSON.stringify(v, null, 1)) : Promise.reject()).then(function () { b.textContent = T("Copied"); }, function () { b.textContent = T("The browser blocked copying"); }).then(function () { setTimeout(function () { b.textContent = t; }, 2200); }); });
  $("tohome").addEventListener("click", function () { view("home"); var m = $("mine"); if (m) m.scrollIntoView({ block: "center" }); });
  $("go").addEventListener("click", function () { begin(); });

  // ---------- front page ----------
  // Library pictures and the wall are the games themselves, posed a few moves in.
  function adv(G, t) { for (; t > 0 && G.tick; t -= STEP) G.tick(STEP); }
  function press(G, ks) { ks.split(" ").forEach(function (k) { G.key({ L: "ArrowLeft", R: "ArrowRight", U: "ArrowUp", D: "ArrowDown", _: " " }[k] || k); }); }
  var POSE = {
    "Mole Patrol": function (G) { adv(G, 2.1); }, "Fruit Slicer": function (G) { adv(G, 2.6); }, "Falling Notes": function (G) { adv(G, 1.9); }, "Road Crossing": function (G) { press(G, "U U U U U"); }, "Dusk Runner": function (G) { G.s.d = G.s.o[1].x - 170; G.s.y = 420; }, "Canyon Glider": function (G) { G.s.d = 420; G.s.n = 0; G.s.go = true; G.s.y = G.s.G[0].y; G.s.vy = -120; }, "Star Dodge": function (G) { adv(G, 3.4); }, "Space Squadron": function (G) { adv(G, 3.3); }, "Knife Wheel": function (G) { G.s.k = [.4, 1.5, 2.2, 3.4, 4.6, 5.4]; }, "Big Fish, Small Fish": function (G) { G.s.r = 34; adv(G, 1); G.s.safe = 0; },
    "Snake": function (G) { var s = G.s, C = s.C; s.body = [6 * C + 12, 6 * C + 11, 6 * C + 10, 7 * C + 10, 8 * C + 10, 8 * C + 9, 8 * C + 8, 7 * C + 8, 6 * C + 8, 5 * C + 8, 4 * C + 8, 4 * C + 7, 4 * C + 6]; s.dir = [1, 0]; }, "Brick Breaker": function (G) { G.s.b = G.s.b.filter(function (b, i) { return i < 14 || i % 3 === 1; }); G.s.go = true; G.s.x = 700; G.s.y = 400; G.s.dx = 300; G.s.dy = -470; }, "Table Tennis": function (G) { adv(G, 1.35); }, "Slalom": function (G) { adv(G, 1.35); G.s.lean = 1.4; }, "Race Track": function (G) { G.s.go = true; G.s.i = 20; G.s.x = G.s.P[20][0]; G.s.y = G.s.P[20][1]; G.s.a = Math.atan2(G.s.P[23][1] - G.s.y, G.s.P[23][0] - G.s.x); }, "Platform Dash": function (G) { var f = G.s.foe[0]; G.s.x = f ? f.a - 60 : 700; G.s.y = 440; G.s.dir = 1; }, "Sky Hopper": function (G) { G.s.at = 4; G.s.x = G.s.P[4].x + 40; G.s.h = G.s.P[4].h + 150; G.s.cam = G.s.P[4].h - 130; }, "Moon Landing": function (G) { adv(G, 2.4); G.s.y = 330; G.s.x = (G.s.pad[0] + G.s.pad[1]) / 2 - 60; G.s.burn = 1; }, "Meteor Belt": function (G) { adv(G, 1.5); press(G, "_"); adv(G, .3); G.s.safe = 0; G.s.a = -.7; }, "Marble Maze": function (G) { G.s.x = 330; G.s.y = 300; G.s.ax = 1.5; },
    "Traffic Control": function (G) { G.s.L = [1, 1, 0, 0]; adv(G, 7.4); }, "Train Switch": function (G) { adv(G, 9.6); }, "Control Tower": function (G) { adv(G, 14); G.s.p.forEach(function (p) { p.path = [[(p.x + G.s.run[p.c][0]) / 2 + 30, (p.y + G.s.run[p.c][1]) / 2 - 40], G.s.run[p.c]]; }); }, "Tower Defense": function (G) { var s = G.s; [3, 1, 2, 0, 2, 1].forEach(function (v, i) { s.slot[i].lv = v; }); G.down(600, 600); adv(G, 5.3); }, "Tank Battle": function (G) { adv(G, 3.6); }, "Bomb Hunter": function (G) { G.s.gem[8 * 17 + 0] = 0; delete G.s.gem[136]; G.s.fire.push({ o: G.s.blast(5 * 17 + 5), t: .4 }); G.s.bombs.push({ p: 3 * 17 + 9, t: 1.2 }); }, "Maze Heist": function (G) { adv(G, 1.2); }, "Block Drop": function (G) { "L L L L _ R R R R _ L L _ R _ U R R R _ L L L L _ _ R R _ U L L _".split(" ").forEach(function (k) { press(G, k); }); adv(G, 2.4); },
    "Gem Match": function (G) { G.s.sel = 27; }, "Five in a Row": function (G) { var b = G.s.b;[[6, 6, 1], [7, 6, 2], [6, 7, 1], [6, 5, 2], [7, 7, 1], [5, 7, 2], [8, 7, 1], [9, 7, 2], [7, 8, 1], [7, 5, 2], [8, 5, 1], [5, 8, 2], [8, 8, 1], [9, 9, 2], [8, 6, 1], [8, 4, 2]].forEach(function (q) { b[q[1] * 13 + q[0]] = q[2]; }); G.s.last = 4 * 13 + 8; }, "Four in a Row": function (G) { [[3, 1], [3, 2], [2, 1], [4, 2], [3, 1], [2, 2], [4, 1], [1, 2], [5, 1], [3, 2], [4, 1], [5, 2], [2, 1]].forEach(function (q) { G.s.b[c4Row(G.s.b, q[0]) * 7 + q[0]] = q[1]; }); }, "Number Merge": function (G) { G.s.a = [7, 6, 5, 3, 4, 5, 2, 1, 3, 2, 1, 0, 1, 0, 0, 0]; }, "Tactics": function (G) { var s = G.s; s.u[2].p += 4; s.u[0].p += 2; s.sel = 0; }, "Dark Maze": function (G) { "R R R R R R D D D D L L R R R R R R D D D D R R R R R R U U U R R D D".split(" ").forEach(function (k) { press(G, k); }); },
    "Tower Stack": function (G) { var s = G.s, x = 440, w = 320; for (var i = 0; i < 7; i++) { x += [6, 0, 14, 0, 8, 0, 10][i]; w -= [10, 0, 22, 6, 12, 0, 16][i]; s.t.push({ x: x, w: w }); } s.w = w; s.x = 690; }, "Pool": function (G) { G.s.aim = [G.s.B[0].x + 170, G.s.B[0].y - 50]; }, "Bowling": function (G) { G.s.aim = [400, 300]; }, "Catapult": function (G) { G.down(110, 520); G.move(350, 330); G.up(); adv(G, 1); }, "Missile Defense": function (G) { adv(G, 6.5); G.s.m.slice(0, 3).forEach(function (m, i) { G.s.boom.push({ x: m.x + 20 + i * 160, y: m.y + 40, t: .3, r: 60 }); }); }, "Typing Defense": function (G) { adv(G, 9.5); G.s.on = G.s.w[0]; if (G.s.on) G.s.on.k = 2; }, "Mini Golf": function (G) { G.s.aim = [G.s.b.x + 200, G.s.b.y - 60]; }, "Parking": function (G) { press(G, "R U U U U U U U U U U U U"); }, "100-Piece Jigsaw": function (G) { G.s.P.forEach(function (p, i) { if (i < 46) { p.x = G.s.x + p.X; p.y = G.s.y + p.Y; p.in = true; } }); }
  };
  function posed(i) { var G = deal(i, 1), f = POSE[LV[i].name]; if (f) f(G); return G; }
  function shoot(c, G) { var keep = g; g = c.getContext("2d"); g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); g.save(); try { G.draw(); finishLook(); } finally { g.restore(); g = keep; } }
  function shot(w) { var c = el("canvas"); c.width = w; c.height = Math.round(w * H / W); return c; }
  var thumbs = [], wall = [], turn = 0;
  function library() { $("groups").textContent = ""; GROUPS.forEach(function (G, k) {
    var s = el("section", "grp"), h = el("header"), w = el("div", "lib"); s.style.setProperty("--c", G.c); h.appendChild(el("h3", "", T(G.name))); h.appendChild(el("p", "", T(G.about) + F(k === 4 ? " $1 minutes each, 10 for the jigsaw." : k === 5 ? " $1 minutes each, 5 for the two board games." : " $1 minutes each.", G.limit / 60))); h.appendChild(el("span", "", F("$1 games", G.games.length))); s.appendChild(h); s.appendChild(w); $("groups").appendChild(s);
    LV.forEach(function (l, i) { if (l.group !== k) return; var b = el("button"), d = el("div"); b.type = "button"; if (l.three) { thumbs[i] = null; b.appendChild(still(l.name)); } else { thumbs[i] = shot(600); b.appendChild(thumbs[i]); } d.appendChild(el("i", "", i + 1)); d.appendChild(el("b", "", T(l.name))); b.appendChild(d); b.appendChild(el("p", "", T(l.goal))); b.addEventListener("click", function () { begin(i); }); w.appendChild(b); });
  }); pose(0, ++turn); }
  function still(n) { var e = el("img"); e.alt = ""; e.width = 600; e.height = 320; if (SHOTS[n]) e.src = SHOTS[n]; return e; } // 3D games show a picture taken by tool/3d/shots.py, so the front page needs no WebGL
  // The wall is live: the 2D games on it run at real speed, the point of the whole test.
  "Coast Race|Big Fish, Small Fish|Drone Delivery|Paper Plane|Space Squadron|Traffic Control|Tower Defense|Rail Runner|Star Dodge|Fruit Slicer|Claw Machine|Train Switch".split("|").forEach(function (n) { if (SHOTS[n]) { $("wall").appendChild(still(n)); return; } var c = shot(520); $("wall").appendChild(c); wall.push({ i: ORDER.indexOf(n), c: c, G: null }); });
  var calmly = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, MOVES = "Big Fish, Small Fish|Fruit Slicer|Traffic Control|Space Squadron|Train Switch|Falling Notes|Tower Defense|Star Dodge".split("|");
  function pose(k, my) { var n = wall.length; if (my !== turn || k >= n + LV.length) return; if (!run) { if (k < n) { wall[k].G = posed(wall[k].i); shoot(wall[k].c, wall[k].G); } else if (thumbs[k - n]) shoot(thumbs[k - n], posed(k - n)); k++; } setTimeout(function () { pose(k, my); }, run ? 1000 : 4); }
  function stroll() { if (run || $("home").hidden || document.hidden || window.scrollY > 700) return; wall.forEach(function (w) { if (!w.G || MOVES.indexOf(LV[w.i].name) < 0) return; w.age = (w.age || 0) + .05; if (w.age > 14) { w.age = 0; w.G = posed(w.i); } adv(w.G, .05); shoot(w.c, w.G); }); }
  window.addEventListener("beforeunload", function (e) { if (run && !run.one) e.preventDefault(); });
  if (!calmly) setInterval(stroll, 50);

  // The switch only changes the words on screen. Records and rules are the same in both languages.
  function speak(l) {
    lang = l; try { localStorage.setItem(LANG_KEY, l); } catch (_) { /* lasts until the page is closed */ }
    document.documentElement.lang = l === "zh" ? "zh-CN" : "en"; $("lang").textContent = l === "zh" ? "English" : "中文"; $("lang").lang = l === "zh" ? "en" : "zh-CN";
    document.querySelectorAll("[data-t]").forEach(function (e) { if (!e.words) e.words = e.innerHTML; e.innerHTML = T(e.words); }); reels(); $("name").placeholder = T("For example: model + framework"); cv.setAttribute("aria-label", T("Game screen"));
    if (REPO) { $("repo").href = REPO; $("how").hidden = false; document.querySelectorAll("#how a, #open .note a").forEach(function (a) { a.href = REPO + "/blob/main/CONTRIBUTING" + (l === "zh" ? ".zh-CN" : "") + ".md"; }); } ear(); library();
  }
  function ear() { document.querySelectorAll(".ear").forEach(function (b) { b.textContent = T(Sound.on ? "Sound on" : "Sound off"); b.setAttribute("aria-pressed", Sound.on); }); }
  document.querySelectorAll(".ear").forEach(function (b) { b.addEventListener("click", function () { if (Sound.flip()) { if (run) Sound.music(run.i); Sound.play("good"); } ear(); if (run) cv.focus({ preventScroll: true }); }); });
  $("lang").addEventListener("click", function () { speak(lang === "zh" ? "en" : "zh"); ranks(); });
  speak(lang);
  ranks();
})();
