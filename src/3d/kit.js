// ---------- shared 3D kit ----------
// Everything on screen is WebGL geometry, vertex colors and small generated textures. No 2D canvas and no image files,
// so the games look the same in every browser that has WebGL 2.
const T3 = THREE, V3 = THREE.Vector3, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); }
function fbm(x, y, n = 4) { let s = 0, k = .5, t = 0; for (let i = 0; i < n; i++) { s += noise(x, y) * k; t += k; x = x * 2.03 + 17; y = y * 2.03 + 31; k *= .5; } return s / t; }
const tint = c => new THREE.Color(c);

function texture(w, h, f, repeat) { // f(x, y) gives [r, g, b] in 0..255
  const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y), i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (repeat) t.repeat.set(...repeat); t.needsUpdate = true; return t;
}

// Joins many small shapes into one mesh with a color per vertex.
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const m = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz)), g = geo.clone().applyMatrix4(m), at = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, c = tint(color);
    for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.c.push(c.r, c.g, c.b); }
    if (g.index) for (const v of g.index.array) this.i.push(v + at); else for (let k = 0; k < P.count; k++) this.i.push(k + at); g.dispose(); return this;
  }
  box(color, w, h, d, x, y, z, rx, ry, rz) { return this.add(UNIT, color, x, y, z, rx, ry, rz, w, h, d); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const paint = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: 0, ...o });
// A side view [[z, y], …] pushed out to a width, with rounded edges: car bodies, boats, toys.
function slab(points, width, round = .08) {
  const s = new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: width - round * 2, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(width - round * 2) / 2); g.rotateY(-Math.PI / 2); g.deleteAttribute("uv"); return g;
}

// The sky is drawn on a dome: a gradient, a sun and slow clouds.
function sky({ top = "#2f79d8", low = "#cfe6f5", sun = [.5, .5, -.7], glow = "#fff0cf", cloud = 1 } = {}) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: tint(top) }, low: { value: tint(low) }, glow: { value: tint(glow) }, sun: { value: new V3(...sun).normalize() }, t: { value: 0 }, cloud: { value: cloud } },
    vertexShader: "varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }",
    fragmentShader: `varying vec3 d; uniform vec3 top,low,glow,sun; uniform float t,cloud;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.75)); float s=max(dot(v,sun),0.); c+=glow*(pow(s,900.)*6.+pow(s,24.)*.28+pow(s,5.)*.12);
 vec2 p=v.xz/(y+.13)*1.25+t*.004; float a=n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08; a=smoothstep(.5,.78,a)*smoothstep(.015,.2,y)*cloud; c=mix(c,mix(vec3(.78,.85,.93),vec3(1.05),smoothstep(.45,.9,a+s*.2)),a*.9);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m); o.frustumCulled = false; o.renderOrder = -1; o.onBeforeRender = () => { m.uniforms.t.value = performance.now() / 1000; }; return o;
}

function water({ deep = "#0b4f7c", shallow = "#2aa3b8", sun = [.5, .5, -.7], low = "#cfe6f5", near = 200, far = 900, size = 5000 } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { deep: { value: tint(deep) }, shallow: { value: tint(shallow) }, low: { value: tint(low) }, sun: { value: new V3(...sun).normalize() }, t: { value: 0 }, near: { value: near }, far: { value: far } },
    vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader: `varying vec3 w; uniform vec3 deep,shallow,low,sun; uniform float t,near,far;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float wave(vec2 p){ return n(p*.09+t*.12)*1.1+n(p*.23-t*.2)*.5+n(p*.61+t*.33)*.2; }
void main(){ vec3 e=cameraPosition-w; float r=length(e); e/=r; float k=.6+r*.004; vec2 p=w.xz; float a=wave(p); vec3 q=normalize(vec3((a-wave(p+vec2(k,0)))*.55/k,1.,(a-wave(p+vec2(0,k)))*.55/k));
 float f=pow(1.-max(dot(e,q),0.),4.); vec3 c=mix(mix(deep,shallow,smoothstep(.55,1.35,a)),low,clamp(f*.75,0.,.85)); float s=pow(max(dot(reflect(-e,q),sun),0.),110.); c+=vec3(1.,.95,.82)*s*1.3; c+=smoothstep(1.27,1.42,a)*.12*(1.-smoothstep(60.,300.,r));
 c=mix(c,low,smoothstep(near,far,r)); gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); o.rotation.x = -Math.PI / 2; o.onBeforeRender = () => { m.uniforms.t.value = performance.now() / 1000; }; return o;
}

// Dust, sparks and confetti: one instanced mesh, a fixed pool.
class Puffs {
  constructor(scene, n = 160) { this.a = []; this.at = 0; this.n = n; this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), n); this.m.frustumCulled = false; this.o = new THREE.Object3D(); for (let i = 0; i < n; i++) { this.a.push({ life: 0 }); this.m.setColorAt(i, tint("#fff")); } this.draw(0); scene.add(this.m); }
  add(p, v, size, life, color, grow = 1.5, fall = 0) { const i = this.at++ % this.n; this.a[i] = { p: p.clone(), v: v.clone(), size, life, all: life, grow, fall }; this.m.setColorAt(i, tint(color)); this.m.instanceColor.needsUpdate = true; }
  burst(p, colors, n, speed, size = .22, life = .9, fall = 14) { if (run && run.game && !run.wait) Sound.play("pop", n / 2); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random(); this.add(p, new V3(Math.cos(a) * speed * u, speed * (.4 + Math.random() * .8), Math.sin(a) * speed * u), size * (.5 + Math.random()), life * (.6 + Math.random() * .6), colors[i % colors.length], .2, fall); } }
  draw(dt) { this.a.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.v.y -= q.fall * dt; q.p.addScaledVector(q.v, dt); } const k = q.life > 0 ? q.life / q.all : 0; this.o.scale.setScalar(k > 0 ? q.size * (1 + (1 - k) * q.grow) * Math.min(1, k * 2.5) : 0); if (k > 0) this.o.position.copy(q.p); this.o.rotation.set(i, i * 2 + k * 3, 0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }); this.m.instanceMatrix.needsUpdate = true; }
}

function daylight(scene, { sun = [.5, .5, -.7], color = "#fff1d6", power = 3.1, skyColor = "#bfe0ff", ground = "#6d7a52", fill = 1.25, reach = 45, map = 2048 } = {}) {
  scene.add(new THREE.HemisphereLight(skyColor, ground, fill)); const l = new THREE.DirectionalLight(color, power), dir = new V3(...sun).normalize(); l.castShadow = true; l.shadow.mapSize.set(map, map); Object.assign(l.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 }); l.shadow.bias = -.0004; l.shadow.normalBias = .05; scene.add(l, l.target);
  const cell = reach * 2 / map; l.follow = p => { l.target.position.set(Math.round(p.x / cell) * cell, Math.round(p.y / cell) * cell, Math.round(p.z / cell) * cell); l.position.copy(l.target.position).addScaledVector(dir, 130); }; return l;
}
function free(scene) { scene.traverse(o => { if (o.geometry && o.geometry !== UNIT) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); }

// A course over the ground: x = fx(u), y = fy(u), u runs forward (world z is -u), d is the distance to the right.
class Path {
  constructor(fx, fy, a, b) { this.a = a; this.n = b - a + 1; this.X = new Float32Array(this.n); this.Y = new Float32Array(this.n); this.M = new Float32Array(this.n); for (let i = 0; i < this.n; i++) { this.X[i] = fx(a + i); this.Y[i] = fy(a + i); this.M[i] = fx(a + i + .5) - fx(a + i - .5); } }
  at(A, u) { const q = clamp(u - this.a, 0, this.n - 1.001), i = Math.floor(q); return lerp(A[i], A[i + 1], q - i); }
  near(x, u) { let q = u; for (let k = 0; k < 6; k++) { const m = this.at(this.M, q); q = clamp(q + clamp(((u - q) + (x - this.at(this.X, q)) * m) / (1 + m * m), -15, 15), u - 60, u + 60); } const m = this.at(this.M, q); return { u: q, d: ((x - this.at(this.X, q)) - (u - q) * m) / Math.hypot(1, m) }; }
  spot(u, d, y = 0) { const m = this.at(this.M, u), k = Math.hypot(1, m); return new V3(this.at(this.X, u) + d / k, this.at(this.Y, u) + y, -u + d * m / k); }
  heading(u) { return Math.atan(this.at(this.M, u)); }
}
// A piece of ground from a height function: xs and zs are the grid lines, shade(x, z, h, n) sets the color of a point.
function ground(xs, zs, high, shade, mat, map = 12) {
  const P = [], N = [], C = [], UV = [], I = [], c = new THREE.Color(), n = new V3(), w = xs.length, e = .8; zs.forEach((z, j) => xs.forEach(q => { const x = typeof q === "function" ? q(z) : q, h = high(x, z); n.set(-(high(x + e, z) - h) / e, 1, -(high(x, z + e) - h) / e).normalize(); shade(c, x, z, h, n); P.push(x, h, z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); UV.push(x / map, z / map); }));
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const q = j * w + i; if (zs[1] > zs[0]) I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); else I.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["uv", UV, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
