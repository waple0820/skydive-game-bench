// Scripted players, one per game. They read the game's state and hold real keys, to show that every game can be won. Not a baseline.
window.__bot = {
  "Coast Race"(G) {
    const s = G.s, R = G.road, k = u => Math.hypot(1, R.at(R.DX, u)); if (s.stun > 0) return [];
    let top = 46; for (let q = 0; q < 90; q += 6) { const c = Math.abs(Math.atan(R.at(R.DX, s.u + q + 5)) - Math.atan(R.at(R.DX, s.u + q - 5))) / 10 / k(s.u + q); top = Math.min(top, Math.sqrt(Math.pow(Math.min(1.05 / Math.max(c, .001), 60, Math.sqrt(17 / Math.max(c, .0005))), 2) + 2 * 16 * q)); }
    let lane = 2.5; const ahead = s.cars.filter(q => q.way > 0 && q.u > s.u - 7 && q.u - s.u < 40).sort((a, b) => a.u - b.u)[0], gap = Math.min(...s.cars.filter(q => q.way < 0 && q.u > s.u - 6).map(q => q.u - s.u), 999);
    if (ahead) { const need = (ahead.u - s.u + 16) / Math.max(5, Math.min(top, 36) - ahead.v) * (Math.min(top, 36) + 14.5); if (gap > need + 25 || s.d < 0 && gap > 45) lane = -2.5; else top = Math.min(top, ahead.v + Math.max(-6, (ahead.u - s.u - 12) * .6)); }
    if (s.d < 0 && gap < 60 && lane > 0 && ahead && ahead.u - s.u < 8) top = ahead.v - 8;
    const f = 7 + s.v * .42, u = s.u + f, m = R.at(R.DX, u), n = Math.hypot(1, m), x = R.at(R.X, u) + lane / n, z = -u + lane * m / n, want = Math.atan2(x - s.x, -(z - s.z)); let e = want - s.a; const out = []; if (Math.abs(e) > .03 + .02 * (s.v > 30)) out.push(e > 0 ? "ArrowRight" : "ArrowLeft"); if (s.v < top - 1) out.push("ArrowUp"); else if (s.v > top + 2) out.push("ArrowDown"); return out;
  },
  "Drone Delivery"(G) {
    const s = G.s, out = [], dx = s.goal.x + s.gv.x * 1.0 - s.p.x, dz = s.goal.z + s.gv.z * 1.0 - s.p.z, d = Math.hypot(dx, dz); if (s.stun > 0) return out; const m = this.m || (this.m = {}); if (m.up) { m.up = 0; return m.keep || []; }
    let e = Math.atan2(dx, -dz) - s.a; e = Math.atan2(Math.sin(e), Math.cos(e)); const f = Math.sin(s.a) * dx - Math.cos(s.a) * dz, v = Math.sin(s.a) * s.v.x - Math.cos(s.a) * s.v.z, moving = Math.hypot(s.gv.x, s.gv.z) > 1;
    if (d > 2.2 && Math.abs(e) > .07) out.push(e > 0 ? "ArrowRight" : "ArrowLeft"); let top = s.goal.y + 9; for (let k = 0; k <= Math.min(d, 34); k += 2) for (const w of [-3, 0, 3]) { const x = s.p.x + dx / d * k + dz / d * w, z = s.p.z + dz / d * k - dx / d * w; for (const b of s.boxes) if (x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2) top = Math.max(top, b.h + 4); }
    if (s.p.y < top - .6) out.push("w"); else if (s.p.y > top + 1.5) out.push("s"); const go = s.p.y > top - 3 && Math.abs(e) < .5; if (go && f - v * .42 > .7) out.push("ArrowUp"); else if (f - v * .42 < -.9 || !go && v > 3) out.push("ArrowDown");
    const h = s.p.y - s.goal.y, fall = (s.v.y + Math.sqrt(Math.max(0, s.v.y * s.v.y + 24 * Math.max(.1, h - 1.5)))) / 12, mx = s.p.x + s.v.x * .95 * fall - s.goal.x - s.gv.x * fall, mz = s.p.z + s.v.z * .95 * fall - s.goal.z - s.gv.z * fall; if (!s.fall && s.load <= 0 && h > 2 && h < 16 && Math.hypot(mx, mz) < (moving ? 1.6 : 1.3)) out.push("Space"); return out;
  },
  "Claw Machine"(G) {
    const s = G.s, out = []; if (s.mode !== "aim") return out; const w = s.want[s.n], q = s.toys.find(t => t.on && t.kind === w.kind && t.hue === w.hue); if (!q) return out; const e = q.a + s.turn + s.dir * (s.drop + .03), x = Math.sin(e) * q.d, z = Math.cos(e) * q.d, ex = x - s.x - s.vx * .16, ez = z - s.z - s.vz * .16;
    if (Math.abs(ex) > .1) out.push(ex > 0 ? "ArrowRight" : "ArrowLeft"); if (Math.abs(ez) > .1) out.push(ez > 0 ? "ArrowDown" : "ArrowUp"); if (Math.hypot(x - s.x - s.ox * .3, z - s.z - s.oz * .3) < .24 && Math.hypot(s.ox, s.oz) < .2 && Math.hypot(s.wx, s.wz) < .6) return ["Space"]; return out;
  },
  "Canyon Glider"(G) {
    const s = G.s, g = s.rings[s.n], out = []; if (s.stun > 0 || !g) return out; const dx = g.p.x - s.p.x, dz = g.p.z - s.p.z, d = Math.hypot(dx, dz), n = s.rings[s.n + 1], t = d < 9 && n ? n.p : g.p; let e = Math.atan2(t.x - s.p.x, -(t.z - s.p.z)) - s.a - s.w * .2; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > .035) out.push(e > 0 ? "ArrowRight" : "ArrowLeft"); const k = Math.atan2(g.p.y - s.p.y, Math.max(d, 4)); if (d > 4 && Math.abs(k - s.k * .5) > .03) out.push(k > s.k * .5 ? "ArrowUp" : "ArrowDown"); return out;
  },
  "Moon Landing"(G) {
    const s = G.s, out = []; if (s.stun > 0) return out; const g = s.marks[s.n + 1]; if (!g) return out; if (s.on) return ["Space"]; const dx = g.x - s.p.x, dz = g.z - s.p.z, d = Math.hypot(dx, dz), sp = Math.min(9, Math.sqrt(2 * 2.6 * d)), wx = d > .1 ? dx / d * sp : 0, wz = d > .1 ? dz / d * sp : 0; if (Math.abs(wx - s.v.x) > .35) out.push(wx > s.v.x ? "ArrowRight" : "ArrowLeft"); if (Math.abs(wz - s.v.z) > .35) out.push(wz > s.v.z ? "ArrowDown" : "ArrowUp");
    const slow = Math.hypot(s.v.x, s.v.z) < 1.4, down = d < 2.6 && slow, h = s.p.y - (down ? g.y : Math.max(G.floorAt(s.p.x, s.p.z), G.floorAt(s.p.x + s.v.x * 1.5, s.p.z + s.v.z * 1.5), g.y) + 9), want = down ? -Math.min(6, 1.6 + h * .22) : Math.max(-5, Math.min(5, -h * .8)); if (s.v.y < want) out.push("Space"); return out;
  },
  "Fruit Slicer"(G) {
    const s = G.s; if (s.pause > 0) return []; const t = .07, at = q => [q.p.x + q.v.x * t, q.p.y + q.v.y * t - s.G * t * t / 2], bombs = s.f.filter(q => q.kind === "bomb").map(at); for (const q of s.f) { if (q.kind === "bomb" || q.p.y < -4.2 || q.swiped > performance.now()) continue; const [x, y] = at(q); for (const a of [0, 1.57, .8, -.8]) { const X = Math.cos(a) * 1.3, Y = Math.sin(a) * 1.3; if (bombs.some(b => [-1, -.5, 0, .5, 1].some(k => Math.hypot(b[0] - x - X * k, b[1] - y - Y * k) < 1.5))) continue; q.swiped = performance.now() + 150; return { swipe: [...s.screen(x - X, y - Y), ...s.screen(x + X, y + Y)] }; } } return [];
  },
  "City Shield"(G) {
    const s = G.s; if (s.pause > 0 || s.reload > 0 || !s.ammo) return []; const q = s.m.filter(m => m.p.y < 42 && !(m.aimed > performance.now())).sort((a, b) => a.p.y / -a.v.y - b.p.y / -b.v.y)[0]; if (!q) return []; let t = .6; for (let i = 0; i < 8; i++) t = Math.hypot(q.p.x + q.v.x * t, q.p.y + q.v.y * t - 6, 4) / s.V + .16; q.aimed = performance.now() + t * 1000 + 900; return { click: s.screen(q.p.clone().addScaledVector(q.v, t)) };
  },
  "Bead Towers"(G) {
    const s = G.s; if (s.turn !== 1 || s.end || s.clock > 19.2) return []; const b = Uint8Array.from(s.b), L = s.LINES, ON = s.ON, top = p => { for (let y = 0; y < 4; y++) if (!b[p + 16 * y]) return p + 16 * y; return -1; }, won = (i, w) => ON[i].some(l => L[l].every(k => b[k] === w)), order = [5, 6, 9, 10, 0, 3, 12, 15, 1, 2, 4, 7, 8, 11, 13, 14];
    const worth = () => { let v = 0; for (const l of L) { let m = 0, y = 0; for (const i of l) { if (b[i] === 1) m++; else if (b[i] === 2) y++; } if (m && !y) v += [0, 1, 6, 40][m]; else if (y && !m) v -= [0, 1, 6, 44][y]; } return v; };
    const look = (d, w, a, z) => { if (!d) return worth(); let best = w === 1 ? -1e9 : 1e9, any = false; for (const p of order) { const i = top(p); if (i < 0) continue; any = true; b[i] = w; const v = won(i, w) ? (w === 1 ? 1e6 + d : -1e6 - d) : look(d - 1, 3 - w, a, z); b[i] = 0; if (w === 1) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < z) z = v; } if (a >= z) break; } return any ? best : 0; };
    let pick = -1, top1 = -1e12; for (const p of order) { const i = top(p); if (i < 0) continue; b[i] = 1; const v = won(i, 1) ? 1e9 : look(4, 2, top1, 1e12); b[i] = 0; if (v > top1) { top1 = v; pick = p; } } const c = s.screen(pick); if (s.pegAt(...c) !== pick) return ["ArrowRight"]; return { click: c };
  }
};
