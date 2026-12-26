// ---------- Sky Marble ----------
// A course of floating slabs. u runs forward (world z is -u). The ball rests on the top of whatever slab is under its center.
GAMES.push({
  name: "Sky Marble", color: "#2f7bff",
  goal: "Hold the arrow keys to roll the ball along the path in the sky. It keeps rolling when you let go, so brake early. Ride the moving slabs, stay clear of the red arms and get to the gold ring. A fall takes you back to the last blue pad.",
  make(r) {
    const SUN = [.45, .7, .3], LOW = "#b9d3fa", scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, W / H, .3, 1200), puffs = new Puffs(scene, 120), solid = paint(), light = daylight(scene, { sun: SUN, color: "#fff2df", power: 3, skyColor: "#e3ecff", ground: "#b9a2d8", fill: 1.7, reach: 26 }), dome = sky({ sun: SUN, top: "#5a8fe8", low: LOW, cloud: .8 }); scene.add(dome); scene.fog = new THREE.Fog(LOW, 90, 420);
    const R = .5, slabs = [], arms = [], pads = [], side = r() < .5 ? -1 : 1; let x = 0, u = 0, y = 0;
    // add(width, length): a slab ahead of the cursor; step(dx): the path goes on sideways
    const add = (w, l, o = {}) => { const q = { x, y, u: u + l / 2, w, l, dx: 0, du: 0, ...o }; q.x0 = q.x; q.u0 = q.u; slabs.push(q); if (!o.stay) u += l; return q; }, pad = () => { const q = add(5, 5, { pad: true }); pads.push(q); return q; }, turn = (len, w, way) => { const q = { x: x + way * len / 2, y, u: u + w / 2, w: len + w, l: w, dx: 0, du: 0 }; q.x0 = q.x; q.u0 = q.u; slabs.push(q); u += w; x += way * len; };
    pad(); add(4, 13); pad();
    add(3, 6); turn(8, 3, side); add(3, 6); turn(8, 3, -side); add(3, 4); pad();
    add(4, 4, { ride: [0, 9, 5.6], rides: "u" }); u += 9; pad(); // carries the ball over a gap and back
    add(1.9, 15); pad();
    { const a = add(7, 21); for (const [k, w] of [[-5, 1], [5, -1]]) arms.push({ x: a.x, u: a.u + k, y, w: w * 1.15, a: r() * 6, len: 3.3 }); } pad();
    for (let k = 0; k < 4; k++) { y -= .7; u += .7; add(3.2, 5); } pad();
    for (let k = 0; k < 3; k++) { u += .12; add(4.2, 5, { ride: [2.7 * (k % 2 ? -1 : 1), 0, 7.4 + k * .5], rides: "x" }); } u += .12; pad();
    turn(7, 2, side); add(2, 6); turn(7, 2, -side); { const a = add(5.5, 12); arms.push({ x: a.x, u: a.u, y, w: -1.5, a: 1, len: 2.6 }); } const last = add(7, 7, { pad: true, end: true }); pads.push(last);

    const tile = texture(64, 64, (i, j) => { const e = i < 2 || j < 2 || i > 61 || j > 61, c = ((i >> 5) + (j >> 5)) & 1; return e ? [214, 206, 232] : c ? [255, 250, 252] : [236, 228, 246]; }), blue = texture(64, 64, (i, j) => { const e = i < 3 || j < 3 || i > 60 || j > 60, c = ((i >> 4) + (j >> 4)) & 1; return e ? [255, 255, 255] : c ? [70, 142, 240] : [92, 164, 250]; });
    slabs.forEach((q, i) => {
      const g = new THREE.BoxGeometry(q.w, .8, q.l), uv = g.attributes.uv; for (let k = 8; k < 12; k++) uv.setXY(k, uv.getX(k) * q.w / 2, uv.getY(k) * q.l / 2); const top = new THREE.MeshStandardMaterial({ map: q.pad ? blue : tile, roughness: .55 }), edge = new THREE.MeshStandardMaterial({ color: q.ride ? "#ffb52e" : q.pad ? "#3565c9" : ["#a78bdc", "#8fa4e8", "#c793d6"][i % 3], roughness: .6 }); if (q.ride) top.color.set("#ffe2a0");
      q.m = new THREE.Mesh(g, [edge, edge, top, edge, edge, edge]); q.m.castShadow = q.m.receiveShadow = true; q.m.position.set(q.x, q.y - .4, -q.u); scene.add(q.m); if (!q.ride && q.l > 3) { const deep = 2.4 + r() * 2.5, rock = new THREE.Mesh(new THREE.ConeGeometry(Math.min(q.w, q.l) * .46, deep, 7), new THREE.MeshStandardMaterial({ color: "#9d86c4", roughness: 1, flatShading: true })); rock.rotation.set(Math.PI, r() * 6, 0); rock.position.set(q.x, q.y - .78 - deep / 2, -q.u); scene.add(rock); }
    });
    arms.forEach(a => { const g = new Build().add(new THREE.CylinderGeometry(.34, .42, 1.1, 18), "#4a4468", 0, .55, 0).box("#ff4a4a", a.len * 2, .42, .42, 0, .55, 0); for (const k of [-1, 1]) g.box("#ffffff", .5, .44, .44, k * a.len * .62, .55, 0).add(new THREE.IcosahedronGeometry(.34, 2), "#ff4a4a", k * a.len, .55, 0); a.m = g.mesh(solid); a.m.position.set(a.x, a.y, -a.u); scene.add(a.m); });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, .22, 14, 48), new THREE.MeshStandardMaterial({ color: "#ffc92e", emissive: "#ff9d00", emissiveIntensity: .45, metalness: .4, roughness: .3 })); ring.position.set(last.x, last.y + 2.1, -last.u); ring.castShadow = true; scene.add(ring);
    const cloud = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#e9d9f6", emissiveIntensity: .35, roughness: 1 }), 260), o3 = new THREE.Object3D(); for (let i = 0, k = 0; k < 260; i++) { const cx = (r() - .5) * 150, cu = r() * (u + 80) - 30, cy = -13 - r() * 16; for (let j = 0; j < 7 && k < 260; j++, k++) { o3.position.set(cx + (r() - .5) * 13, cy + r() * 2.4, -cu + (r() - .5) * 8); const z = 2.4 + r() * 3.4; o3.scale.set(z * 1.35, z * .72, z); o3.updateMatrix(); cloud.setMatrixAt(k, o3.matrix); } } cloud.frustumCulled = false; scene.add(cloud);
    const skin = texture(128, 64, (i, j) => { const a = Math.sin(i / 128 * TAU * 3 + Math.sin(j / 64 * TAU) * 1.4); return a > .72 ? [255, 255, 255] : a > 0 ? [236, 62, 84] : [255, 168, 44]; }), ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), new THREE.MeshStandardMaterial({ map: skin, roughness: .18, metalness: .05 })); ball.castShadow = true; scene.add(ball);

    const s = { p: new V3(), v: new V3(), n: 0, on: null, t: 0, stun: 0, slabs, arms, pads, N: pads.length - 1, wind: 0 }, axisV = new V3(), qt = new THREE.Quaternion(), look = new V3(), eye = new V3(); let first = true;
    function place() { const q = pads[s.n]; s.p.set(q.x, q.y + R, -q.u); s.v.set(0, 0, 0); s.on = q; } place();
    function world(dt) { s.t += dt; slabs.forEach(q => { if (!q.ride) return; const [ax, au, T0] = q.ride, k = q.rides === "u" ? .5 - .5 * Math.cos(s.t * TAU / T0 / 1.0) : Math.sin(s.t * TAU / T0), nx = q.x0 + ax * k, nu = q.u0 + au * (q.rides === "u" ? clamp(k * 1.24 - .12, 0, 1) : 0); q.dx = (nx - q.x) / dt; q.du = (nu - q.u) / dt; q.x = nx; q.u = nu; }); arms.forEach(a => { a.a += a.w * dt; }); }
    return {
      s, scene, camera, info: () => `Pads ${s.n} / ${s.N}`, far: () => s.n / s.N, hum: () => s.stun > 0 || !s.on ? null : ["roll", clamp(s.v.length() / 9, 0, 1), clamp(s.v.length() / 5, 0, 1)],
      tick(dt) {
        world(dt); if (s.stun > 0) { if ((s.stun -= dt) <= 0) { place(); first = true; } return; } const [ax, ay] = axis(), b = s.on; s.v.x += ax * 10.5 * dt; s.v.z += ay * 10.5 * dt; const k = Math.exp(-(b ? 1.05 : .1) * dt); s.v.x *= k; s.v.z *= k; s.p.x += (s.v.x + (b ? b.dx : 0)) * dt; s.p.z += (s.v.z - (b ? b.du : 0)) * dt;
        const under = slabs.filter(q => Math.abs(s.p.x - q.x) < q.w / 2 && Math.abs(-s.p.z - q.u) < q.l / 2 && s.p.y - R > q.y - .45 && s.p.y - R < q.y + .06 + Math.max(0, -s.v.y * dt)).sort((p, q) => q.y - p.y)[0]; if (b && b !== under) { s.v.x += b.dx; s.v.z -= b.du; } if (under && under !== b) { s.v.x -= under.dx; s.v.z += under.du; if (s.v.y < -4) Sound.play("thud"); } s.on = under || null;
        if (under) { s.p.y = under.y + R; s.v.y = 0; } else { s.v.y -= 22 * dt; s.p.y += s.v.y * dt; }
        arms.forEach(a => { if (Math.abs(s.p.y - R - a.y) > 1) return; const dx = s.p.x - a.x, dz = s.p.z + a.u, c = Math.cos(a.a), n = Math.sin(a.a), along = dx * c - dz * n, across = dx * n + dz * c; if (Math.abs(along) < a.len + .3 && Math.abs(across) < .21 + R) { const way = Math.sign(across) || 1, push = (.21 + R - Math.abs(across)) * way; s.p.x += n * push; s.p.z += c * push; const hit = Math.abs(a.w * along) + 3; const vn = s.v.x * n + s.v.z * c; if (vn * way < hit) { s.v.x += n * (hit * way - vn); s.v.z += c * (hit * way - vn); Sound.play("thud"); } } else if (Math.hypot(dx, dz) < .42 + R) { const d = Math.hypot(dx, dz) || 1; s.p.x += dx / d * .06; s.p.z += dz / d * .06; } });
        const next = pads[s.n + 1]; if (next && s.on === next) { s.n++; puffs.burst(new V3(next.x, next.y + 1.2, -next.u), ["#5ca4ff", "#ffffff", "#ffd23f"], 26, 6, .15, 1); if (s.n >= s.N) return E.win(); }
        if (s.p.y < pads[s.n].y - 9) { s.stun = .7; Sound.play("drop"); E.miss(W / 2, H * .75); }
      },
      draw(dt) {
        slabs.forEach(q => { if (q.ride) q.m.position.set(q.x, q.y - .4, -q.u); }); arms.forEach(a => { a.m.rotation.y = a.a; }); ring.rotation.y += dt * 1.3; ball.position.copy(s.p); axisV.set(s.v.z, 0, -s.v.x); const sp = axisV.length(); if (sp > .01) { axisV.multiplyScalar(1 / sp); qt.setFromAxisAngle(axisV, sp / R * dt); ball.quaternion.premultiply(qt); }
        puffs.draw(dt); const y = Math.max(s.p.y, pads[s.n].y - 3); eye.set(s.p.x * 1, y + 7.6, s.p.z + 9.4); look.set(s.p.x, y - .4, s.p.z - 4.2); if (first) { camera.position.copy(eye); s.look = look.clone(); first = false; } else { camera.position.lerp(eye, 1 - Math.exp(-6 * dt)); s.look.lerp(look, 1 - Math.exp(-8 * dt)); } camera.lookAt(s.look); dome.position.copy(camera.position); light.follow(s.p);
      }
    };
  }
});
