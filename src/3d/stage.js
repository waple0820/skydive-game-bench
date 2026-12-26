// ---------- the 3D stage ----------
// Draws the 3D games on a canvas of their own that lies over the 2D one. Rules, clock, keys and pointer all come from ../engine.js.
// One WebGL context serves every game and is only made when the first 3D game opens. Without a graphics card (or with ?lite) the picture is smaller and has no shadows,
// and on a slow machine it gets smaller until the game runs smoothly.
const stage = (() => {
  const gl = $("cv3"), want = new URLSearchParams(location.search); let R = null, dead = false, lite = false, px = 0, slow = 0, seen = 0, wide = 0, high = 0;
  function open() {
    if (R || dead) return !!R;
    try {
      const probe = document.createElement("canvas").getContext("webgl2"), info = probe && probe.getExtension("WEBGL_debug_renderer_info"), name = info ? String(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ""; if (!probe) throw Error("no WebGL"); const lose = probe.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
      lite = want.has("lite") || /swiftshader|llvmpipe|software|basic render/i.test(name); R = new THREE.WebGLRenderer({ canvas: gl, antialias: !lite, powerPreference: "high-performance" });
      R.shadowMap.enabled = !lite; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; px = lite ? .5 : Math.min(1.5, window.devicePixelRatio || 1); if (wide) size(wide, high);
    } catch (_) { R = null; dead = true; }
    return !!R;
  }
  function size(w, h) { wide = w; high = h; if (R) { R.setPixelRatio(px); R.setSize(w, h); } $("over3").style.width = w + "px"; $("over3").style.height = h + "px"; }
  function shot(G, dt) {
    const s = R.getSize(new THREE.Vector2()), a = s.x / s.y; G.camera.aspect = a; G.draw(dt); G.camera.updateProjectionMatrix(); R.render(G.scene, G.camera);
    const k = G.inset ? Math.round(s.y * (G.insetSize || .36)) : 0, box = $("inset"); box.hidden = !k; if (!k) return;
    const at = Math.round(s.y * .025), low = G.insetTop ? s.y - k - at : at; box.style.cssText = `width:${k}px;height:${k}px;left:${at}px;bottom:${low}px`; box.className = (G.label ? "" : "cross") + (G.s.green ? " green" : ""); box.textContent = T(G.label || "");
    R.setScissorTest(true); R.setViewport(at, low, k, k); R.setScissor(at, low, k, k); R.shadowMap.autoUpdate = false; G.inset((c, scene) => R.render(scene || G.scene, c)); R.shadowMap.autoUpdate = true; R.setScissorTest(false); R.setViewport(0, 0, s.x, s.y);
  }
  return {
    canvas: gl, size,
    show(G) { const yes = !!G; gl.hidden = $("over3").hidden = !yes; $("fx").textContent = ""; $("nogl").hidden = !yes || open(); seen = slow = 0; },
    paint(G, dt) {
      if (!R) return; shot(G, dt); const d = G.dial && G.dial(); $("dial").hidden = !d; if (d) { $("dial").firstElementChild.textContent = d[0]; $("dial").lastElementChild.textContent = T(d[1]); }
      if (dt > 0 && !document.hidden) { slow = slow * .97 + dt * .03; if (++seen > 150 && slow > 1 / 26 && px > .4) { px = Math.max(.4, px * .72); size(wide, high); seen = 60; slow = 0; } }
    },
    mark(x, y) { const m = document.createElement("i"); m.className = "x"; m.style.left = x / W * 100 + "%"; m.style.top = y / H * 100 + "%"; $("fx").appendChild(m); setTimeout(() => m.remove(), 500); },
    flash() { const f = $("flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); },
    free
  };
})();
// The page's engine sees a 3D game as a game like any other.
GAMES.forEach(l => LV.push({
  name: l.name, goal: l.goal, hover: !!l.hover, redo: false, three: true, make: r => {
    const G = l.make(r); return { s: G.s, three: G, info: G.info, far: G.far, tick: G.tick, down: G.down, up: G.up, move: G.move, hum: G.hum, key(k, again) { if (!again && G.key) G.key(k.length === 1 ? k.toLowerCase() : k); }, draw() { /* the stage does it */ } };
  }
}));
return stage;
