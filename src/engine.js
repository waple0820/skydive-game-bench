  // ---------- the line-up ----------
  // Five abilities, played in this order. limit: seconds allowed per game.
  var GROUPS = [
    { name: "反应躲避", c: "#ff5a3c", limit: 180, about: "看到就要动手，慢半拍就错过。", games: "打地鼠 切水果 音符下落 过马路 跑酷 飞越峡谷 星海躲弹 太空射击 大鱼吃小鱼 飞刀转盘" },
    { name: "连续操控", c: "#2f7bff", limit: 180, about: "按住、松开、不断微调，手不能停。", games: "贪吃蛇 打砖块 乒乓对战 滑雪 赛车 平台跳跃 弹跳登高 滚球迷宫 登月 陨石带" },
    { name: "多线应对", c: "#8a4dff", limit: 240, about: "几件事同时发生，先顾哪个后顾哪个。", games: "路口指挥 火车调度 机场塔台 塔防 坦克战 炸弹寻宝 迷宫夺宝 落块消行" },
    { name: "规划决策", c: "#0fa56f", limit: 300, about: "局面不催你，但计时一直在走。", games: "宝石三消 推箱子 五子棋 四子连线 空当接龙 连连看 挪车出库 数字合并 战棋 黑暗迷宫 地牢探险 跑商" },
    { name: "精准手感", c: "#f0960a", limit: 240, about: "拖动的方向、力度和落点都要准。", games: "叠高楼 迷你高尔夫 桌球 保龄球 投石攻城 泡泡射手 导弹拦截 倒车入库 打字防线" }
  ];
  GROUPS[4].games += "|100 块拼图";
  GROUPS.forEach(function (q, k) { q.games = q.games.split("|").reduce(function (a, b, i) { return a.concat(i ? [b] : b.split(" ")); }, []); q.games.forEach(function (n) { var l = LV.find(function (v) { return v.name === n; }); l.group = k; l.limit = n === "100 块拼图" ? 600 : q.limit; }); });
  var ORDER = [].concat.apply([], GROUPS.map(function (q) { return q.games; })); LV.sort(function (a, b) { return ORDER.indexOf(a.name) - ORDER.indexOf(b.name); });
  // How far along a game is, 0..1. Most say so themselves ("3 / 12" or "45%"); the rest are worked out here.
  var FAR = {
    "打砖块": function (s) { return 1 - s.b.length / 32; }, "太空射击": function (s) { return ((s.wave - 1) * 21 + 21 - s.e.length) / 42; }, "泡泡射手": function (s) { return 1 - Object.keys(s.b).length / 102; }, "连连看": function (s) { return 1 - s.a.filter(function (v) { return v >= 0; }).length / 84; }, "地牢探险": function (s) { return s.f / 3; }, "赛车": function (s) { return (s.lap + s.i / s.N) / 2; }, "跑商": function (s) { return (s.gold - 200) / 5800; }, "乒乓对战": function (s) { return s.me / 5; }, "数字合并": function (s) { return (Math.max.apply(null, s.a) - 2) / 7; }, "黑暗迷宫": function (s) { return s.n / 4; }, "战棋": function (s) { return 1 - s.u.filter(function (u) { return !u.me; }).length / 5; }
  };
  function far(name, G) { var v, m; if (FAR[name]) v = FAR[name](G.s); else { var t = G.info(); m = /(\d+)%/.exec(t); if (m) v = m[1] / 100; else { m = /(\d+)\s*\/\s*(\d+)/.exec(t); v = m ? m[1] / m[2] : 0; } } return Math.round(clamp(v, 0, .99) * 100) / 100; }

  // ---------- engine ----------
  var run = null, last = 0, acc = 0, glide = 0, marks = [], flash = 0, STEP = 1 / 120, READY = 3;
  var E = {
    bad: function (x, y) { if (run) marks.push({ x: x, y: y, t: performance.now() }); },
    miss: function (x, y) { if (!run) return; E.bad(x, y); pop(x, y, "#ff5a4a", 20); flash = .35; run.miss++; },
    win: function () { finish("pass"); }
  };
  function sec(s) { s = Math.max(0, s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = Math.floor(s % 60), p = function (n) { return (n < 10 ? "0" : "") + n; }; return (h ? h + ":" + p(m) : m) + ":" + p(q); }
  function took(s) { return s < 60 ? (Math.round(s * 10) / 10).toFixed(1) + " 秒" : sec(s); }
  function view(id) { ["home", "play", "over"].forEach(function (v) { $(v).hidden = v !== id; }); window.scrollTo(0, 0); }
  function deal(i, seed) { return LV[i].make(rng(seed * 7919 + i * 104729 + 13)); }
  function level(i) {
    var l = LV[i], q = GROUPS[l.group]; run.i = i; run.steps = run.miss = 0; run.over = false; run.wait = READY; acc = 0; marks = []; sparks = []; flash = 0; held = {}; tapped = {}; $("stamp").hidden = true; calm(); run.game = deal(i, run.seed);
    $("play").style.setProperty("--c", q.c); $("lv").textContent = l.name; $("num").textContent = (i + 1) + " / " + LV.length; $("goal").textContent = l.goal; $("redo").hidden = !l.redo; $("quit").textContent = run.one ? "退出练习" : "结束测试"; $("r-cat").textContent = q.name; $("r-name").textContent = l.name; $("r-goal").textContent = l.goal; $("r-lim").textContent = "限时 " + l.limit / 60 + " 分钟"; $("ready").hidden = false;
    $("card").textContent = ""; LV.forEach(function (v, k) { var e = document.createElement("i"), r = run.res[k]; e.className = k === i ? "now" : r ? (r.state === "pass" ? "ok" : "no") : ""; e.style.setProperty("--g", GROUPS[v.group].c); if (k && LV[k - 1].group !== v.group) e.style.marginLeft = "7px"; $("card").appendChild(e); });
    size(); hud(); cv.focus({ preventScroll: true });
  }
  function spent() { return run.wait > 0 ? 0 : (performance.now() - run.t0) / 1000; }
  function finish(state) { // pass, giveup or timeout
    if (!run || run.over) return; run.over = true; var l = LV[run.i], t = Math.min(l.limit, Math.round(spent() * 10) / 10), me = run; run.res[run.i] = { state: state, sec: t, steps: run.steps, miss: run.miss, far: state === "pass" ? 1 : far(l.name, run.game) }; held = {}; hud(t); $("ready").hidden = true;
    var st = $("stamp"), sm = document.createElement("small"), r = run.res[run.i]; st.className = state === "pass" ? "ok" : "no"; st.textContent = { pass: "通关", giveup: "已放弃", timeout: "时间到" }[state]; sm.textContent = state === "pass" ? "用时 " + took(t) + "，" + run.steps + " 步，" + run.miss + " 次失误" : "完成了 " + Math.round(r.far * 100) + "%"; st.appendChild(sm); st.hidden = false; if (state === "pass") for (var k = 0; k < 5; k++) pop(200 + k * 200, 260, ["#ffd23f", "#ff5a8a", "#4fb6ff", "#5fe08a", "#ff8a2e"][k], 24);
    setTimeout(function () { if (run !== me) return; if (run.one) { run = null; view("home"); } else if (run.i + 1 < LV.length) level(run.i + 1); else report(); }, 1500);
  }
  function begin(one) { var sd = Math.max(1, Math.min(9999, Math.round(+$("seed").value) || 1)); $("seed").value = sd; run = { seed: sd, res: [], one: one !== undefined }; view("play"); level(one || 0); }
  function hud(t) { var l = LV[run.i], u = t === undefined ? spent() : t, left = Math.max(0, l.limit - u); $("clock").textContent = sec(Math.ceil(left)); $("clock").className = left < 20 ? "low" : ""; $("steps").textContent = run.steps; $("miss").textContent = run.miss; $("prog").textContent = run.game.info(); }
  function size() { var b = $("stage").getBoundingClientRect(), k = Math.min(b.width / W, b.height / H); if (!(k > 0)) return; scale = k; dpr = Math.min(2, window.devicePixelRatio || 1); cv.style.width = W * k + "px"; cv.style.height = H * k + "px"; cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr); }
  new ResizeObserver(function () { if (!$("play").hidden) { size(); paint(performance.now(), 0); } }).observe($("stage"));
  function paint(t, dt) {
    if (!run) return; g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.globalAlpha = 1; g.save(); run.game.draw(); g.restore(); finishLook(); effects(dt);
    if (flash > 0) { flash -= dt; var a = clamp(flash * 1.6, 0, .5), q = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .62); q.addColorStop(0, "rgba(255,40,30,0)"); q.addColorStop(1, "rgba(255,40,30," + a + ")"); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    marks = marks.filter(function (m) { return t - m.t < 450; }); marks.forEach(function (m) { g.globalAlpha = 1 - (t - m.t) / 450; line([[m.x - 20, m.y - 20], [m.x + 20, m.y + 20]], "#fff", 12); line([[m.x + 20, m.y - 20], [m.x - 20, m.y + 20]], "#fff", 12); line([[m.x - 20, m.y - 20], [m.x + 20, m.y + 20]], "#ff3b30", 7); line([[m.x + 20, m.y - 20], [m.x - 20, m.y + 20]], "#ff3b30", 7); g.globalAlpha = 1; });
  }
  function frame(t) {
    requestAnimationFrame(frame); var dt = Math.min(.25, (t - last) / 1000); last = t; if (!run || $("play").hidden) return;
    if (run.wait > 0) { run.wait -= dt; $("r-n").textContent = Math.max(1, Math.ceil(run.wait)); if (run.wait <= 0) { run.wait = 0; run.t0 = performance.now(); $("ready").hidden = true; } }
    else if (!run.over) {
      // fixed 120 ticks a second at real speed whatever the display rate; the game never waits
      if (run.game.tick) { acc += dt; while (acc >= STEP && run && !run.over) { acc -= STEP; run.game.tick(STEP); } }
      if (run && !run.over) { if (spent() >= LV[run.i].limit) finish("timeout"); else hud(); }
    }
    paint(t, dt);
  }
  requestAnimationFrame(frame);

  function pt(e) { var b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; }
  function live() { return run && !run.over && !(run.wait > 0); }
  cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  cv.addEventListener("pointerdown", function (e) { if (!live() || !e.isPrimary || e.button === 1) return; e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } run.steps++; var p = pt(e); if (run.game.down) run.game.down(p[0], p[1], e.button); });
  cv.addEventListener("pointermove", function (e) {
    if (!live() || !e.isPrimary || !run.game.move || !(e.buttons || LV[run.i].hover)) return;
    // in games steered by hovering, each separate glide of the mouse is a step
    if (!e.buttons) { if (e.timeStamp - glide > 150) run.steps++; glide = e.timeStamp; }
    (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { if (live()) { var p = pt(q); run.game.move(p[0], p[1]); } });
  });
  function lift(e) { if (!live() || !e.isPrimary) return; var p = pt(e); if (e.type === "pointerup" && run.game.move) run.game.move(p[0], p[1]); if (live() && run.game.up) run.game.up(p[0], p[1]); }
  cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
  function plain(k) { return k.length === 1 ? k.toLowerCase() : k; }
  window.addEventListener("keydown", function (e) {
    if (!run || run.over || $("play").hidden || e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab" || e.key === "Shift" || e.key === "CapsLock") return;
    if (e.target.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
    if (!run.game.key) return; e.preventDefault(); var k = plain(e.key); held[k] = true; if (!live()) return; if (!e.repeat) { run.steps++; tapped[k] = performance.now() + 100; } run.game.key(e.key);
  });
  window.addEventListener("keyup", function (e) { delete held[plain(e.key)]; });
  window.addEventListener("blur", function () { held = {}; });

  // Giving up needs a second click, so a stray one cannot end a level.
  var arm = null, armT = 0;
  function calm() { if (arm) { arm.classList.remove("sure"); arm.textContent = arm.dataset.t; arm = null; } clearTimeout(armT); }
  function twice(b, ask, f) { b.addEventListener("click", function () { if (!run || run.over) return; if (arm === b) { calm(); f(); return; } calm(); arm = b; b.dataset.t = b.textContent; b.textContent = ask; b.classList.add("sure"); armT = setTimeout(calm, 15000); }); }
  twice($("skip"), "再点一次，确认放弃", function () { finish("giveup"); });
  twice($("quit"), "再点一次，确认结束", function () { if (run.one) { run = null; view("home"); } else { run.over = true; report(); } });
  $("redo").addEventListener("click", function () { if (!live()) return; run.game = deal(run.i, run.seed); run.steps++; cv.focus({ preventScroll: true }); });

  // ---------- results ----------
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function rowOf(tag, cells, right) { var r = el("tr"); cells.forEach(function (c, i) { var d = c instanceof Node ? c : el(tag, right.indexOf(i) >= 0 ? "r" : "", c); r.appendChild(d); }); return r; }
  // 2 points for a clear, up to 1 for how far an unfinished game got
  function points(q) { return q.state === "pass" ? 2 : q.far || 0; }
  function bar(k, c) { var b = el("span", "bar"), i = el("i"); i.style.width = Math.round(k * 100) + "%"; i.style.background = c; b.appendChild(i); return b; }
  function skills(levels) { // share of the points earned in each ability
    var w = el("div", "skills"); GROUPS.forEach(function (G) { var a = levels.filter(function (q) { return G.games.indexOf(q.game) >= 0; }), k = a.reduce(function (n, q) { return n + points(q); }, 0) / Math.max(1, a.length * 2), d = el("div"); d.appendChild(el("b", "", G.name)); d.appendChild(bar(k, G.c)); d.appendChild(el("span", "pc", Math.round(k * 100) + "%")); w.appendChild(d); }); return w;
  }
  var STATE = { pass: ["ok", "通关"], giveup: ["no", "放弃"], timeout: ["no", "超时"], none: ["na", "未做"] };
  var doc = null, pending = null;
  function report() {
    var t = { seconds: 0, steps: 0, miss: 0, passed: 0, score: 0 }, lv = LV.map(function (l, i) { var q = run.res[i] || { state: "none", sec: 0, steps: 0, miss: 0, far: 0 }; t.seconds += q.sec; t.steps += q.steps; t.miss += q.miss; if (q.state === "pass") t.passed++; t.score += points(q); return { game: l.name, state: q.state, sec: q.sec, steps: q.steps, miss: q.miss, far: q.far }; });
    doc = { seed: run.seed, score: Math.round(t.score * 10) / 10, passed: t.passed, seconds: Math.round(t.seconds * 10) / 10, steps: t.steps, miss: t.miss, levels: lv }; pending = null; run = null;
    var s = $("sum"); s.textContent = "";[[doc.score, "总分（满分 100）"], [doc.passed + " / " + LV.length, "通关"], [took(doc.seconds), "总用时"], [doc.steps, "总步数"], [doc.miss, "失误"]].forEach(function (p) { var d = el("div"); d.appendChild(el("b", "", p[0])); d.appendChild(el("span", "", p[1])); s.appendChild(d); }); $("prof").textContent = ""; $("prof").appendChild(skills(lv));
    var tb = el("table"); tb.appendChild(rowOf("th", ["", "游戏", "能力", "结果", "得分", "用时", "步数", "失误"], [4, 5, 6, 7])); lv.forEach(function (q, i) { var m = STATE[q.state], no = q.state === "none"; tb.appendChild(rowOf("td", [i + 1, LV[i].name, GROUPS[LV[i].group].name, el("td", m[0], m[1] + (q.state === "pass" || no ? "" : "，完成 " + Math.round(q.far * 100) + "%")), points(q).toFixed(1), no ? "–" : took(q.sec), no ? "–" : q.steps, no ? "–" : q.miss], [4, 5, 6, 7])); }); $("sheet").textContent = ""; $("sheet").appendChild(tb);
    $("msg").textContent = ""; $("send").disabled = false; $("send").textContent = "提交成绩"; view("over"); $("name").focus({ preventScroll: true });
  }
  // The board mixes two kinds of rows. REVIEWED comes from results/*.json, merged through pull requests and put in by build.py.
  // Everything else was sent in by whoever took the test: shared through the hosting page's record store, or kept in this browser when the page runs on its own.
  var store = window.artifactData && window.artifactData.collection ? window.artifactData.collection("scores") : null, local = [], mine = null, KEEP = "game-bench-runs", REPO = ""; // REPO: the GitHub address, once it is public
  try { local = JSON.parse(localStorage.getItem(KEEP)) || []; } catch (_) { /* no storage here */ }
  function keep(v) { local.push(v); try { localStorage.setItem(KEEP, JSON.stringify(local)); } catch (_) { /* lasts until the page is closed */ } return v; }
  function same(a, b) { return a.score === b.score && a.steps === b.steps && a.seconds === b.seconds; }
  function board(a) { // every row once, best first
    var top = REVIEWED.map(function (f) { return Object.assign({ name: f.name, info: f }, f.run); });
    return top.concat(a.filter(function (v) { return !top.some(function (q) { if (!same(q, v)) return false; q.own = q.own || v.own; return true; }); })).sort(function (p, q) { return q.score - p.score || p.seconds - q.seconds || p.steps - q.steps; });
  }
  function own(v) { return !!v.own || !!mine && v.name === mine.name && same(v, mine); }
  function why(e) { return (e && (e.code || e.message)) || "未知错误"; }
  function all() { if (!store) return Promise.resolve(local); var o = []; function page(c, n) { var q = { limit: 100 }; if (c) q.cursor = c; return store.list(q).then(function (p) { o = o.concat(p.records.map(function (x) { return Object.assign({ own: !!x.mine }, x.value); })); return p.nextCursor && n < 10 ? page(p.nextCursor, n + 1) : o; }); } return page(null, 1); }
  function about(f) { // who ran it and how, for reviewed rows
    var p = el("p", "about"); p.textContent = [f.agent, f.model, f.version, f.setup, f.date].filter(Boolean).join("　·　"); if (/^https:/.test(f.evidence)) { var a = el("a", "", "看录像"); a.href = f.evidence; a.target = "_blank"; a.rel = "noopener"; p.appendChild(document.createTextNode("　·　")); p.appendChild(a); } if (f.notes) { p.appendChild(el("br")); p.appendChild(document.createTextNode(f.notes)); } return p;
  }
  function ranks() {
    var b = $("ranks"); b.textContent = ""; b.appendChild(el("p", "note", "正在读取成绩…"));
    all().then(function (a) {
      b.textContent = ""; a = board(a); if (!a.length) { b.appendChild(el("p", "note", "还没有成绩。第一个打完并提交的会出现在这里。")); return; }
      if (mine) { var at = a.findIndex(own); if (at >= 0) $("msg").textContent = "成绩已提交，排在第 " + (at + 1) + " 名。测试完成。"; } var t = el("table"); t.appendChild(rowOf("th", ["名次", "选手", "总分", "", "通关", "总用时", "总步数", "失误", "局面编号", ""], [2, 4, 5, 6, 7, 8]));
      a.slice(0, 200).forEach(function (v, i) {
        var td = el("td", "r"), m = el("button", "more", "看明细"), bt = el("td", "wide"); bt.appendChild(bar(v.score / (v.levels.length * 2), "#ffc21f")); m.type = "button"; td.appendChild(m); var nm = el("td", "nm", v.name), row; if (own(v)) nm.appendChild(el("span", "tag me", "你的成绩")); nm.appendChild(v.info ? el("span", "tag seen", "已核验") : el("span", "tag", "自测")); row = t.appendChild(rowOf("td", [i + 1, nm, el("td", "r big", v.score.toFixed(1)), bt, v.passed + " / " + v.levels.length, took(v.seconds), v.steps, v.miss, v.seed, td], [2, 4, 5, 6, 7, 8]));
        var r = el("tr"), c = el("td"), d = el("div", "det"); r.hidden = true; c.colSpan = 10; if (own(v)) { row.className = "mine"; row.id = "mine"; } if (v.info) c.appendChild(about(v.info)); c.appendChild(skills(v.levels)); v.levels.forEach(function (q, n) { var x = el("span"); x.appendChild(el("span", STATE[q.state][0], n + 1 + " " + q.game)); x.appendChild(document.createTextNode(q.state === "none" ? "未做" : q.state === "pass" ? took(q.sec) + "，" + q.steps + " 步" : STATE[q.state][1] + "，完成 " + Math.round(q.far * 100) + "%")); d.appendChild(x); }); c.appendChild(d); r.appendChild(c); t.appendChild(r);
        m.addEventListener("click", function () { r.hidden = !r.hidden; m.textContent = r.hidden ? "看明细" : "收起"; });
      }); b.appendChild(t);
    }).catch(function (e) { b.textContent = ""; b.appendChild(el("p", "no", "成绩没有读到（" + why(e) + "）。刷新页面再试。")); });
  }
  $("save").addEventListener("submit", function (ev) {
    ev.preventDefault(); var n = $("name").value.trim(), m = $("msg"), b = $("send"); if (!n) { m.className = "no"; m.textContent = "先填模型名称。"; $("name").focus(); return; }
    if (!pending || pending.v.name !== n) { var v = JSON.parse(JSON.stringify(doc)); v.name = n; pending = { v: v, key: window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random() }; }
    b.disabled = true; b.textContent = "正在提交…"; (store ? store.create(pending.v, { operationKey: pending.key }) : Promise.resolve(keep(pending.v))).then(function () { mine = pending.v; b.textContent = "已提交"; m.className = "ok"; m.textContent = "成绩已提交，测试完成。"; ranks(); })
      .catch(function (e) { b.disabled = false; b.textContent = "提交成绩"; m.className = "no"; m.textContent = "没有提交成功（" + why(e) + "）。再点一次「提交成绩」，不会重复记。"; });
  });
  $("jcopy").addEventListener("click", function () { var b = this, t = b.textContent, v = { format: 1, name: $("name").value.trim(), agent: "", model: "", version: "", date: new Date().toISOString().slice(0, 10), setup: "", evidence: "", submitter: "", notes: "", run: doc }; (navigator.clipboard ? navigator.clipboard.writeText(JSON.stringify(v, null, 1)) : Promise.reject()).then(function () { b.textContent = "已复制"; }, function () { b.textContent = "浏览器不让复制"; }).then(function () { setTimeout(function () { b.textContent = t; }, 2200); }); });
  $("tohome").addEventListener("click", function () { view("home"); var m = $("mine"); if (m) m.scrollIntoView({ block: "center" }); });
  if (REPO) { $("how").hidden = false; $("how").querySelector("a").href = REPO + "/blob/main/CONTRIBUTING.md"; }
  $("go").addEventListener("click", function () { begin(); });

  // ---------- front page ----------
  // Library pictures and the wall are the games themselves, posed a few moves in.
  function adv(G, t) { for (; t > 0 && G.tick; t -= STEP) G.tick(STEP); }
  function press(G, ks) { ks.split(" ").forEach(function (k) { G.key({ L: "ArrowLeft", R: "ArrowRight", U: "ArrowUp", D: "ArrowDown", _: " " }[k] || k); }); }
  var POSE = {
    "打地鼠": function (G) { adv(G, 2.1); }, "切水果": function (G) { adv(G, 2.6); }, "音符下落": function (G) { adv(G, 1.9); }, "过马路": function (G) { press(G, "U U U U U"); }, "跑酷": function (G) { G.s.d = G.s.o[1].x - 170; G.s.y = 420; }, "飞越峡谷": function (G) { G.s.d = 420; G.s.n = 0; G.s.go = true; G.s.y = G.s.G[0].y; G.s.vy = -120; }, "星海躲弹": function (G) { adv(G, 3.4); }, "太空射击": function (G) { adv(G, 3.3); }, "飞刀转盘": function (G) { G.s.k = [.4, 1.5, 2.2, 3.4, 4.6, 5.4]; }, "大鱼吃小鱼": function (G) { G.s.r = 34; adv(G, 1); G.s.safe = 0; },
    "贪吃蛇": function (G) { var s = G.s, C = s.C; s.body = [6 * C + 12, 6 * C + 11, 6 * C + 10, 7 * C + 10, 8 * C + 10, 8 * C + 9, 8 * C + 8, 7 * C + 8, 6 * C + 8, 5 * C + 8, 4 * C + 8, 4 * C + 7, 4 * C + 6]; s.dir = [1, 0]; }, "打砖块": function (G) { G.s.b = G.s.b.filter(function (b, i) { return i < 14 || i % 3 === 1; }); G.s.go = true; G.s.x = 700; G.s.y = 400; G.s.dx = 300; G.s.dy = -470; }, "乒乓对战": function (G) { adv(G, 1.35); }, "滑雪": function (G) { adv(G, 1.35); G.s.lean = 1.4; }, "赛车": function (G) { G.s.go = true; G.s.i = 20; G.s.x = G.s.P[20][0]; G.s.y = G.s.P[20][1]; G.s.a = Math.atan2(G.s.P[23][1] - G.s.y, G.s.P[23][0] - G.s.x); }, "平台跳跃": function (G) { var f = G.s.foe[0]; G.s.x = f ? f.a - 60 : 700; G.s.y = 440; G.s.dir = 1; }, "弹跳登高": function (G) { G.s.at = 4; G.s.x = G.s.P[4].x + 40; G.s.h = G.s.P[4].h + 150; G.s.cam = G.s.P[4].h - 130; }, "登月": function (G) { adv(G, 2.4); G.s.y = 330; G.s.x = (G.s.pad[0] + G.s.pad[1]) / 2 - 60; G.s.burn = 1; }, "陨石带": function (G) { adv(G, 1.5); press(G, "_"); adv(G, .3); G.s.safe = 0; G.s.a = -.7; }, "滚球迷宫": function (G) { G.s.x = 330; G.s.y = 300; G.s.ax = 1.5; },
    "路口指挥": function (G) { G.s.L = [1, 1, 0, 0]; adv(G, 7.4); }, "火车调度": function (G) { adv(G, 9.6); }, "机场塔台": function (G) { adv(G, 14); G.s.p.forEach(function (p) { p.path = [[(p.x + G.s.run[p.c][0]) / 2 + 30, (p.y + G.s.run[p.c][1]) / 2 - 40], G.s.run[p.c]]; }); }, "塔防": function (G) { var s = G.s; [3, 1, 2, 0, 2, 1].forEach(function (v, i) { s.slot[i].lv = v; }); G.down(600, 600); adv(G, 5.3); }, "坦克战": function (G) { adv(G, 3.6); }, "炸弹寻宝": function (G) { G.s.gem[8 * 17 + 0] = 0; delete G.s.gem[136]; G.s.fire.push({ o: G.s.blast(5 * 17 + 5), t: .4 }); G.s.bombs.push({ p: 3 * 17 + 9, t: 1.2 }); }, "迷宫夺宝": function (G) { adv(G, 1.2); }, "落块消行": function (G) { "L L L L _ R R R R _ L L _ R _ U R R R _ L L L L _ _ R R _ U L L _".split(" ").forEach(function (k) { press(G, k); }); adv(G, 2.4); },
    "宝石三消": function (G) { G.s.sel = 27; }, "五子棋": function (G) { var b = G.s.b;[[6, 6, 1], [7, 6, 2], [6, 7, 1], [6, 5, 2], [7, 7, 1], [5, 7, 2], [8, 7, 1], [9, 7, 2], [7, 8, 1], [7, 5, 2], [8, 5, 1], [5, 8, 2], [8, 8, 1], [9, 9, 2], [8, 6, 1], [8, 4, 2]].forEach(function (q) { b[q[1] * 13 + q[0]] = q[2]; }); G.s.last = 4 * 13 + 8; }, "四子连线": function (G) { [[3, 1], [3, 2], [2, 1], [4, 2], [3, 1], [2, 2], [4, 1], [1, 2], [5, 1], [3, 2], [4, 1], [5, 2], [2, 1]].forEach(function (q) { G.s.b[c4Row(G.s.b, q[0]) * 7 + q[0]] = q[1]; }); }, "数字合并": function (G) { G.s.a = [7, 6, 5, 3, 4, 5, 2, 1, 3, 2, 1, 0, 1, 0, 0, 0]; }, "战棋": function (G) { var s = G.s; s.u[2].p += 4; s.u[0].p += 2; s.sel = 0; }, "黑暗迷宫": function (G) { "R R R R R R D D D D L L R R R R R R D D D D R R R R R R U U U R R D D".split(" ").forEach(function (k) { press(G, k); }); },
    "叠高楼": function (G) { var s = G.s, x = 440, w = 320; for (var i = 0; i < 7; i++) { x += [6, 0, 14, 0, 8, 0, 10][i]; w -= [10, 0, 22, 6, 12, 0, 16][i]; s.t.push({ x: x, w: w }); } s.w = w; s.x = 690; }, "桌球": function (G) { G.s.aim = [G.s.B[0].x + 170, G.s.B[0].y - 50]; }, "保龄球": function (G) { G.s.aim = [400, 300]; }, "投石攻城": function (G) { G.down(110, 520); G.move(350, 330); G.up(); adv(G, 1); }, "导弹拦截": function (G) { adv(G, 6.5); G.s.m.slice(0, 3).forEach(function (m, i) { G.s.boom.push({ x: m.x + 20 + i * 160, y: m.y + 40, t: .3, r: 60 }); }); }, "打字防线": function (G) { adv(G, 9.5); G.s.on = G.s.w[0]; if (G.s.on) G.s.on.k = 2; }, "迷你高尔夫": function (G) { G.s.aim = [G.s.b.x + 200, G.s.b.y - 60]; }, "倒车入库": function (G) { press(G, "R U U U U U U U U U U U U"); }, "100 块拼图": function (G) { G.s.P.forEach(function (p, i) { if (i < 46) { p.x = G.s.x + p.X; p.y = G.s.y + p.Y; p.in = true; } }); }
  };
  function posed(i) { var G = deal(i, 1), f = POSE[LV[i].name]; if (f) f(G); return G; }
  function shoot(c, G) { var keep = g; g = c.getContext("2d"); g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); g.save(); try { G.draw(); finishLook(); } finally { g.restore(); g = keep; } }
  function shot(w) { var c = el("canvas"); c.width = w; c.height = Math.round(w * H / W); return c; }
  var thumbs = [], wall = [];
  GROUPS.forEach(function (G, k) {
    var s = el("section", "grp"), h = el("header"), w = el("div", "lib"); s.style.setProperty("--c", G.c); h.appendChild(el("h3", "", G.name)); h.appendChild(el("p", "", G.about + "每款限时 " + G.limit / 60 + " 分钟" + (k === 4 ? "，拼图 10 分钟。" : "。"))); h.appendChild(el("span", "", G.games.length + " 款")); s.appendChild(h); s.appendChild(w); $("groups").appendChild(s);
    LV.forEach(function (l, i) { if (l.group !== k) return; var b = el("button"), d = el("div"); b.type = "button"; thumbs[i] = shot(600); b.appendChild(thumbs[i]); d.appendChild(el("i", "", i + 1)); d.appendChild(el("b", "", l.name)); b.appendChild(d); b.appendChild(el("p", "", l.goal)); b.addEventListener("click", function () { begin(i); }); w.appendChild(b); });
  });
  // The wall is live: the games on it run at real speed, the point of the whole test.
  "大鱼吃小鱼 切水果 路口指挥 太空射击 火车调度 音符下落 登月 塔防 星海躲弹 弹跳登高 赛车 飞越峡谷".split(" ").forEach(function (n) { var c = shot(520); $("wall").appendChild(c); wall.push({ i: ORDER.indexOf(n), c: c, G: null }); });
  var calmly = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, MOVES = "大鱼吃小鱼 切水果 路口指挥 太空射击 火车调度 音符下落 塔防 星海躲弹".split(" ");
  (function next(k) { var n = wall.length; if (k >= n + LV.length) { if (!calmly) setInterval(stroll, 50); return; } if (!run) { if (k < n) { wall[k].G = posed(wall[k].i); shoot(wall[k].c, wall[k].G); } else shoot(thumbs[k - n], posed(k - n)); k++; } setTimeout(function () { next(k); }, run ? 1000 : 4); })(0);
  function stroll() { if (run || $("home").hidden || document.hidden || window.scrollY > 700) return; wall.forEach(function (w) { if (MOVES.indexOf(LV[w.i].name) < 0) return; w.age = (w.age || 0) + .05; if (w.age > 14) { w.age = 0; w.G = posed(w.i); } adv(w.G, .05); shoot(w.c, w.G); }); }
  window.addEventListener("beforeunload", function (e) { if (run && !run.one) e.preventDefault(); });
  ranks();
})();
