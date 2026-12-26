// Scripted players, one per game. They read the game's state and hold real keys, to show that every game can be won. Not a baseline.
window.__bot = {
  "Coast Race"(G) {
    const s = G.s, R = G.road, k = u => Math.hypot(1, R.at(R.DX, u)); if (s.stun > 0) return [];
    let top = 46; for (let q = 0; q < 90; q += 6) { const c = Math.abs(Math.atan(R.at(R.DX, s.u + q + 5)) - Math.atan(R.at(R.DX, s.u + q - 5))) / 10 / k(s.u + q); top = Math.min(top, Math.sqrt(Math.pow(Math.min(1.05 / Math.max(c, .001), 60, Math.sqrt(17 / Math.max(c, .0005))), 2) + 2 * 16 * q)); }
    let lane = 2.5; const ahead = s.cars.filter(q => q.way > 0 && q.u > s.u - 7 && q.u - s.u < 40).sort((a, b) => a.u - b.u)[0], gap = Math.min(...s.cars.filter(q => q.way < 0 && q.u > s.u - 6).map(q => q.u - s.u), 999);
    if (ahead) { const need = (ahead.u - s.u + 16) / Math.max(5, Math.min(top, 36) - ahead.v) * (Math.min(top, 36) + 14.5); if (gap > need + 25 || s.d < 0 && gap > 45) lane = -2.5; else top = Math.min(top, ahead.v + Math.max(-6, (ahead.u - s.u - 12) * .6)); }
    if (s.d < 0 && gap < 60 && lane > 0 && ahead && ahead.u - s.u < 8) top = ahead.v - 8;
    const f = 7 + s.v * .42, u = s.u + f, m = R.at(R.DX, u), n = Math.hypot(1, m), x = R.at(R.X, u) + lane / n, z = -u + lane * m / n, want = Math.atan2(x - s.x, -(z - s.z)); let e = want - s.a; const out = []; if (Math.abs(e) > .03 + .02 * (s.v > 30)) out.push(e > 0 ? "ArrowRight" : "ArrowLeft"); if (s.v < top - 1) out.push("ArrowUp"); else if (s.v > top + 2) out.push("ArrowDown"); return out;
  }
};
