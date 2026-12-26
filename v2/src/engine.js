// ---------- engine ----------
// The rules of the first edition: fixed 120 ticks a second at real speed, 3 seconds to read, 2 points for a clear and up to 1 for progress.
const $ = id => document.getElementById(id), W = 1200, H = 640, STEP = 1 / 120, READY = 3, SEED = 1;
let lang = "en"; try { if (localStorage.getItem("game-bench-lang") === "zh") lang = "zh"; } catch (_) { /* no storage here */ }
const T = s => { if (lang === "en") return s; if (ZH[s]) return ZH[s]; const n = [], k = String(s).replace(/\d+(\.\d+)?/g, m => (n.push(m), "#")); let i = 0; return ZH[k] ? ZH[k].replace(/#/g, () => n[i++]) : s; };
// ?lite=1 is for machines without a graphics card: smaller picture, no smoothing, no shadows. &aa=1, &sh=1 and &px=… switch single parts back.
const opt = new URLSearchParams(location.search), LITE = opt.has("lite"), PX = +opt.get("px") || (LITE ? .5 : 0);
const gl = $("cv"), R3 = new THREE.WebGLRenderer({ canvas: gl, antialias: LITE ? opt.has("aa") : true, powerPreference: "high-performance" });
R3.shadowMap.enabled = LITE ? opt.has("sh") : true; R3.shadowMap.type = THREE.PCFSoftShadowMap; R3.toneMapping = THREE.ACESFilmicToneMapping; R3.toneMappingExposure = 1.05;
let run = null, last = 0, acc = 0, glideT = 0, demo = null, demoAt = -1, ptr = [W / 2, H / 2];
let held = {}, tapped = {};
const on = k => !!held[k] || tapped[k] > performance.now(); // a quick tap counts for a tenth of a second, as a person's does
const axis = () => [(on("ArrowRight") || on("d") ? 1 : 0) - (on("ArrowLeft") || on("a") ? 1 : 0), (on("ArrowDown") || on("s") ? 1 : 0) - (on("ArrowUp") || on("w") ? 1 : 0)];
const E = {
  bad(x, y) { if (!run) return; const m = document.createElement("i"); m.className = "x"; m.style.left = x / W * 100 + "%"; m.style.top = y / H * 100 + "%"; $("fx").appendChild(m); setTimeout(() => m.remove(), 500); },
  miss(x = W / 2, y = H / 2) { if (!run) return; E.bad(x, y); run.miss++; const f = $("flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); },
  win() { finish("pass"); }
};
const sec = s => { s = Math.max(0, s); return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); }, took = s => s < 60 ? s.toFixed(1) + " s" : sec(s);
function view(id) { ["home", "play", "over"].forEach(v => { $(v).hidden = v !== id; }); (id === "home" ? $("screen") : $("stage")).prepend(gl); size(); window.scrollTo(0, 0); }
const deal = i => GAMES[i].make(rng(SEED * 7919 + i * 104729 + 13));
function level(i) {
  const l = GAMES[i]; if (run.game) free(run.game.scene); Object.assign(run, { i, steps: 0, miss: 0, over: false, wait: READY }); acc = 0; held = {}; tapped = {}; calm(); $("stamp").hidden = true; run.game = deal(i);
  $("play").style.setProperty("--c", l.color); $("lv").textContent = T(l.name); $("num").textContent = (i + 1) + " / " + GAMES.length; $("goal").textContent = T(l.goal); $("quit").textContent = T(run.one ? "Exit practice" : "End test"); $("r-name").textContent = T(l.name); $("r-goal").textContent = T(l.goal); $("r-lim").textContent = T("Time limit: " + l.limit / 60 + " minutes"); $("ready").hidden = false; size(); hud(); gl.focus({ preventScroll: true });
}
const spent = () => run.wait > 0 ? 0 : (performance.now() - run.t0) / 1000, live = () => run && !run.over && !(run.wait > 0);
function finish(state) {
  if (!run || run.over) return; run.over = true; const l = GAMES[run.i], t = Math.min(l.limit, Math.round(spent() * 10) / 10), me = run, far = state === "pass" ? 1 : Math.round(clamp(run.game.far(), 0, .99) * 100) / 100; run.res[run.i] = { game: l.name, state, sec: t, steps: run.steps, miss: run.miss, far }; held = {}; hud(t); $("ready").hidden = true;
  const s = $("stamp"); s.className = state === "pass" ? "ok" : "no"; s.innerHTML = "<b></b><small></small>"; s.firstChild.textContent = T({ pass: "Passed", giveup: "Gave up", timeout: "Time up" }[state]); s.lastChild.textContent = state === "pass" ? `${T("Time")} ${took(t)} · ${T("Steps")} ${run.steps} · ${T("Misses")} ${run.miss}` : T(Math.round(far * 100) + "% done"); s.hidden = false;
  setTimeout(() => { if (run !== me) return; if (run.one) leave(); else if (run.i + 1 < GAMES.length) level(run.i + 1); else report(); }, 1700);
}
function leave() { if (run && run.game) free(run.game.scene); run = null; view("home"); }
function begin(one) { run = { res: [], one: one !== undefined }; view("play"); level(one || 0); }
function report() {
  const lv = GAMES.map((l, i) => run.res[i] || { game: l.name, state: "none", sec: 0, steps: 0, miss: 0, far: 0 }), pts = q => q.state === "pass" ? 2 : q.far, sum = f => lv.reduce((n, q) => n + f(q), 0); free(run.game.scene); run = null;
  $("sum").innerHTML = ""; [[sum(pts).toFixed(1) + " / " + lv.length * 2, "Points"], [sum(q => q.state === "pass") + " / " + lv.length, "Passed"], [took(sum(q => q.sec)), "Total time"], [sum(q => q.steps), "Total steps"], [sum(q => q.miss), "Misses"]].forEach(([a, b]) => { const d = document.createElement("div"), x = document.createElement("b"), y = document.createElement("span"); x.textContent = a; y.textContent = T(b); d.append(x, y); $("sum").append(d); });
  $("rows").innerHTML = ""; lv.forEach(q => { const r = $("rows").insertRow(); [T(q.game), q.state === "pass" ? T("Passed") : q.state === "none" ? T("Not played") : T({ giveup: "Gave up", timeout: "Time up" }[q.state]) + " · " + T(Math.round(q.far * 100) + "% done"), pts(q).toFixed(1), q.state === "none" ? "–" : took(q.sec), q.steps, q.miss].forEach(c => { r.insertCell().textContent = c; }); }); view("over");
}
function hud(t) { const l = GAMES[run.i], left = Math.max(0, l.limit - (t === undefined ? spent() : t)), d = run.game.dial && run.game.dial(); $("clock").textContent = sec(Math.ceil(left)); $("clock").className = left < 20 ? "low" : ""; $("steps").textContent = run.steps; $("miss").textContent = run.miss; $("prog").textContent = T(run.game.info()); $("dial").hidden = !d; if (d) { $("dial").firstElementChild.textContent = d[0]; $("dial").lastElementChild.textContent = T(d[1]); } }
function size() { const box = gl.parentElement.getBoundingClientRect(); let w = box.width, h = box.height; if (!(w > 0 && h > 0)) return; if (gl.parentElement === $("stage")) { const k = Math.min(w / W, h / H); w = W * k; h = H * k; } R3.setPixelRatio(PX || Math.min(1.5, window.devicePixelRatio || 1)); R3.setSize(w, h); $("over3").style.width = w + "px"; $("over3").style.height = h + "px"; }
new ResizeObserver(size).observe($("stage")); new ResizeObserver(size).observe($("screen"));
function shoot(G, dt) { const s = R3.getSize(new THREE.Vector2()), a = s.x / s.y; if (G.camera.aspect !== a) { G.camera.aspect = a; } G.draw(dt); G.camera.updateProjectionMatrix(); R3.render(G.scene, G.camera);
  const k = run && G.inset ? Math.round(s.y * (G.insetSize || .36)) : 0; $("inset").hidden = !k; if (k) { const at = Math.round(s.y * .025); const low = G.insetTop ? s.y - k - at : at; $("inset").style.cssText = `width:${k}px;height:${k}px;left:${at}px;bottom:${low}px`; $("inset").className = G.label ? "" : "cross"; $("inset").textContent = T(G.label || ""); R3.setScissorTest(true); R3.setViewport(at, low, k, k); R3.setScissor(at, low, k, k); R3.shadowMap.autoUpdate = false; G.inset((c, scene) => R3.render(scene || G.scene, c)); R3.shadowMap.autoUpdate = true; R3.setScissorTest(false); R3.setViewport(0, 0, s.x, s.y); } }
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.25, (t - last) / 1000); last = t;
  if (!run) { if (!$("home").hidden && window.scrollY < 700) { if (!demo) show(0); demo.demo(Math.min(dt, .05)); shoot(demo, Math.min(dt, .05)); } return; }
  if (run.wait > 0) { run.wait -= dt; $("r-n").textContent = Math.max(1, Math.ceil(run.wait)); if (run.wait <= 0) { run.wait = 0; run.t0 = performance.now(); $("ready").hidden = true; } }
  else if (!run.over) { acc += dt; while (acc >= STEP && run && !run.over) { acc -= STEP; run.game.tick(STEP); } if (run && !run.over) { if (spent() >= GAMES[run.i].limit) finish("timeout"); else hud(); } }
  if (run) shoot(run.game, dt);
}
function show(i) { if (demoAt === i) return; if (demo) free(demo.scene); demoAt = i; demo = deal(i); document.querySelectorAll(".pick").forEach((b, k) => b.classList.toggle("now", k === i)); }

const pt = e => { const b = gl.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
gl.addEventListener("contextmenu", e => e.preventDefault());
gl.addEventListener("pointerdown", e => { if (!live() || !e.isPrimary || e.button === 1) return; e.preventDefault(); gl.focus({ preventScroll: true }); try { gl.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } run.steps++; ptr = pt(e); if (run.game.down) run.game.down(...ptr); });
gl.addEventListener("pointermove", e => { ptr = pt(e); if (!live() || !e.isPrimary || !run.game.move || !(e.buttons || GAMES[run.i].hover)) return; if (!e.buttons) { if (e.timeStamp - glideT > 150) run.steps++; glideT = e.timeStamp; } run.game.move(...ptr); });
const lift = e => { if (live() && e.isPrimary && run.game.up) run.game.up(...pt(e)); }; gl.addEventListener("pointerup", lift); gl.addEventListener("pointercancel", lift);
const plain = k => k.length === 1 ? k.toLowerCase() : k;
window.addEventListener("keydown", e => {
  if (!run || run.over || e.ctrlKey || e.metaKey || e.altKey || ["Tab", "Shift", "CapsLock"].includes(e.key)) return; if (e.target.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
  e.preventDefault(); const k = plain(e.key); held[k] = true; if (!live()) return; if (!e.repeat) { run.steps++; tapped[k] = performance.now() + 100; if (run.game.key) run.game.key(k); }
});
window.addEventListener("keyup", e => { delete held[plain(e.key)]; }); window.addEventListener("blur", () => { held = {}; });
// Giving up needs a second click, and Space or Enter never confirms it.
let arm = null, armT = 0;
function calm() { if (arm) { arm.classList.remove("sure"); arm.textContent = arm.dataset.was; arm = null; } clearTimeout(armT); }
function twice(b, ask, f) { b.addEventListener("click", e => { if (!run || run.over || e.detail === 0) return; if (arm === b) { calm(); f(); return; } calm(); arm = b; b.dataset.was = b.textContent; b.textContent = T(ask); b.classList.add("sure"); armT = setTimeout(calm, 15000); gl.focus({ preventScroll: true }); }); }
twice($("skip"), "Click again to give up", () => finish("giveup")); twice($("quit"), "Click again to leave", () => run.one ? leave() : report());
$("go").addEventListener("click", () => begin()); $("tohome").addEventListener("click", () => view("home"));
GAMES.forEach((l, i) => { const c = document.createElement("article"); c.className = "pick"; c.style.setProperty("--c", l.color); c.innerHTML = `<h3></h3><p></p><p class="tests"></p><div><button type="button" class="btn play"></button><button type="button" class="btn see"></button></div>`; c.querySelector(".play").addEventListener("click", () => begin(i)); c.querySelector(".see").addEventListener("click", () => { show(i); window.scrollTo({ top: 0, behavior: "smooth" }); }); $("picks").append(c); });
function speak(l) {
  lang = l; try { localStorage.setItem("game-bench-lang", l); } catch (_) { /* lasts until the page is closed */ } document.documentElement.lang = l === "zh" ? "zh-CN" : "en"; $("lang").textContent = l === "zh" ? "English" : "中文";
  document.querySelectorAll("[data-t]").forEach(e => { if (!e.words) e.words = e.textContent.trim(); e.textContent = T(e.words); });
  document.querySelectorAll(".pick").forEach((c, i) => { const g = GAMES[i]; c.querySelector("h3").textContent = T(g.name); c.querySelector("p").textContent = T(g.goal); c.querySelector(".tests").textContent = T(g.tests); c.querySelector(".play").textContent = T("Practice"); c.querySelector(".see").textContent = T("Preview"); });
}
$("lang").addEventListener("click", () => speak(lang === "zh" ? "en" : "zh")); speak(lang); view("home"); requestAnimationFrame(frame);
/*TEST*/
