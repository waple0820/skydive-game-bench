  // ---------- sound ----------
  // Music and effects are made here, note by note: no audio files. Each game has a style, and its own key and tune from its place in the line-up.
  // Nothing a player needs to know is only in the sound. ?mute starts the page silent.
  var SOUND_KEY = "game-bench-sound", STYLE = {
    // bpm, scale, chords (scale steps), which 16ths each drum plays, bass and lead shapes
    bounce: { bpm: 116, sc: [0, 2, 4, 5, 7, 9, 11], ch: [0, 4, 5, 3], kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.", bass: "x..x..x.x..x..x.", lead: "square", arp: 0, pad: .5 },
    drive: { bpm: 134, sc: [0, 2, 3, 5, 7, 8, 10], ch: [0, 5, 2, 6], kick: "x...x...x...x...", snare: "....x.......x..x", hat: "x.x.x.x.x.x.x.x.", bass: "x.xxx.xxx.xxx.xx", lead: "sawtooth", arp: 1, pad: .6 },
    arcade: { bpm: 142, sc: [0, 2, 3, 5, 7, 8, 10], ch: [0, 3, 5, 4], kick: "x..x..x.x..x..x.", snare: "....x.......x...", hat: "x.xxx.xxx.xxx.xx", bass: "x.x.x.x.x.x.x.x.", lead: "square", arp: 1, pad: .25 },
    calm: { bpm: 86, sc: [0, 2, 4, 5, 7, 9, 11], ch: [0, 5, 3, 4], kick: "x.......x.......", snare: "........x.......", hat: "....x.......x...", bass: "x.......x...x...", lead: "triangle", arp: 0, pad: 1 },
    tense: { bpm: 122, sc: [0, 1, 3, 5, 7, 8, 10], ch: [0, 1, 0, 6], kick: "x.....x.x.....x.", snare: "....x.......x...", hat: "x.x.x.xxx.x.x.xx", bass: "x.x...x.x.x...x.", lead: "triangle", arp: 1, pad: .7 },
    space: { bpm: 96, sc: [0, 2, 4, 6, 7, 9, 11], ch: [0, 1, 4, 3], kick: "x.........x.....", snare: "........x.......", hat: "..x...x...x...x.", bass: "x.....x...x.....", lead: "sine", arp: 1, pad: 1.1 }
  };
  var STYLES = { // group by group; a game not named here takes its group's first style
    0: "bounce", 1: "drive", 2: "tense", 3: "calm", 4: "bounce", 5: "drive",
    "Dusk Runner": "drive", "Canyon Glider": "calm", "Star Dodge": "arcade", "Space Squadron": "arcade", "Knife Wheel": "tense", "Falling Notes": "drive", "Snake": "bounce", "Table Tennis": "bounce", "Platform Dash": "bounce", "Sky Hopper": "bounce", "Marble Maze": "calm", "Moon Landing": "space", "Meteor Belt": "arcade", "Train Switch": "bounce", "Tower Defense": "drive", "Tank Battle": "arcade", "Block Drop": "arcade", "Dark Maze": "tense", "Dungeon Crawl": "tense", "Gem Match": "bounce", "Tactics": "tense", "Missile Defense": "tense", "Typing Defense": "arcade", "Pool": "calm", "Mini Golf": "calm",
    "Drone Delivery": "bounce", "Claw Machine": "bounce", "Paper Plane": "calm", "Lunar Hop": "space", "Fruit Storm": "bounce", "City Shield": "tense", "Bead Towers": "calm", "Sky Marble": "space", "Free Kick": "bounce", "Crystal Maze": "tense", "Air Hockey": "arcade", "Block Well": "arcade", "Forklift": "bounce"
  };
  var Sound = (function () {
    var ac = null, out, mus, fx, echo, white, tune = null, timer = 0, hum = null, last = {}, on = true, tape = null; try { on = localStorage.getItem(SOUND_KEY) !== "off"; } catch (_) { /* no storage here */ } if (/[?&]mute\b/.test(location.search)) on = false;
    function gain(v, to) { var n = ac.createGain(); n.gain.value = v; n.connect(to); return n; }
    function build(c) { // the mixing desk; also used by tool/listen.py with an offline context
      ac = c; var lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .2; out = ac.createGain(); out.gain.value = on ? .8 : 0; lim.connect(out); out.connect(ac.destination); mus = gain(.8, lim); fx = gain(1.15, lim);
      echo = ac.createDelay(1); echo.delayTime.value = .33; var fb = gain(.32, echo), wet = gain(.28, mus), dull = ac.createBiquadFilter(); dull.type = "lowpass"; dull.frequency.value = 2600; echo.connect(dull); dull.connect(fb); dull.connect(wet);
      var n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0), r = rng(7); for (var i = 0; i < n; i++) d[i] = r() * 2 - 1; white = b;
    }
    function wake() { if (ac) { if (ac.state === "suspended" && !document.hidden) ac.resume().catch(function () { }); return true; } var C = window.AudioContext || window.webkitAudioContext; if (!C) return false; try { build(new C({ latencyHint: "interactive" })); if (ac.state === "suspended") ac.resume().catch(function () { }); return true; } catch (_) { ac = null; return false; } }
    function env(t, a, v, d, to) { var n = ac.createGain(), q = n.gain; q.setValueAtTime(.0001, t); q.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); q.exponentialRampToValueAtTime(.0001, t + a + d); n.connect(to); return n; }
    function osc(type, f, t, len, to, slide, bend) { var o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + (bend || len)); o.connect(to); o.start(t); o.stop(t + len + .05); return o; }
    function hiss(t, len, v, type, f, to, slide, q) { var s = ac.createBufferSource(), k = ac.createBiquadFilter(); s.buffer = white; s.loop = true; k.type = type; k.Q.value = q || .8; k.frequency.setValueAtTime(f, t); if (slide) k.frequency.exponentialRampToValueAtTime(slide, t + len); s.connect(k); k.connect(env(t, .003, v, len, to)); s.start(t, Math.random() * .5); s.stop(t + len + .1); }
    function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

    // ----- music: eight bars, A A B A, over four chords -----
    function compose(i, name, group) {
      var st = STYLE[STYLES[name] || STYLES[group] || "bounce"], r = rng(i * 977 + 41), root = 45 + Math.floor(r() * 7), sc = st.sc, deg = function (d) { return sc[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7); };
      function phrase(dense) { var o = [], d = [0, 2, 4][Math.floor(r() * 3)]; for (var k = 0; k < 16; k++) { var strong = k % 4 === 0; if (r() < (strong ? .9 : k % 2 ? dense * .35 : dense)) { o.push({ k: k, d: d, len: r() < .3 ? 3 : 1.6 }); d += [-2, -1, -1, 1, 1, 2, 3][Math.floor(r() * 7)]; if (d > 8) d -= 4; if (d < -2) d += 3; } } return o; }
      var A = phrase(.5), A2 = phrase(.5), B = phrase(.7), B2 = phrase(.4); return { st: st, root: root + (st.bpm < 100 ? 3 : 0), deg: deg, bars: [A, A2, A, B2, B, A2, B, B2], step: 0, at: ac.currentTime + .08, len: 60 / st.bpm / 4, soft: 1 };
    }
    function sixteenth(m, t) {
      var st = m.st, k = m.step % 16, bar = Math.floor(m.step / 16), c = st.ch[bar % 4], turn = Math.floor(bar / 8), quiet = bar < 2, has = function (p) { return p[k] === "x"; };
      if (has(st.kick) && !(quiet && k)) { osc("sine", 150, t, .16, env(t, .002, .6, .16, mus), 45, .09); }
      if (has(st.snare) && !quiet) { hiss(t, .12, .34, "bandpass", 1900, mus, 0, .6); osc("triangle", 210, t, .08, env(t, .002, .22, .08, mus), 140); }
      if (has(st.hat) && bar > 0) hiss(t, k % 4 === 2 ? .06 : .03, k % 4 === 2 ? .12 : .07, "highpass", 7500, mus);
      if (has(st.bass)) { var bl = ac.createBiquadFilter(), bf = hz(m.root - 12 + m.deg(c) + (k % 8 === 6 ? 12 : 0)); bl.type = "lowpass"; bl.frequency.setValueAtTime(900, t); bl.frequency.exponentialRampToValueAtTime(180, t + .18); bl.connect(env(t, .005, .5, m.len * 1.7, mus)); osc("sawtooth", bf, t, m.len * 2, bl); osc("sine", bf, t, m.len * 2, env(t, .005, .3, m.len * 1.7, mus)); }
      if (k === 0 && st.pad) [0, 2, 4].forEach(function (d, n) { var lp = ac.createBiquadFilter(), v = ac.createGain(), len = m.len * 16, f = hz(m.root + 12 + m.deg(c + d)); lp.type = "lowpass"; lp.frequency.value = 1100; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(.055 * st.pad, t + len * .3); v.gain.linearRampToValueAtTime(.0001, t + len * 1.05); lp.connect(v); v.connect(mus); [-5, 5].forEach(function (x) { osc("sawtooth", f, t, len * 1.05, lp).detune.value = x + n; }); });
      if (st.arp && bar > 1 && k % 2 === (st.bpm > 125 ? 0 : 0)) { var ad = c + [0, 2, 4, 7, 4, 2, 4, 7][k / 2]; osc("triangle", hz(m.root + 24 + m.deg(ad)), t, .1, env(t, .003, .085, .12, mus)); }
      if (!quiet) m.bars[bar % 8].forEach(function (n) { if (n.k !== k) return; var f = hz(m.root + 24 + m.deg(c + n.d)), e = env(t, .006, st.lead === "sine" ? .2 : st.lead === "triangle" ? .2 : .085, m.len * n.len, mus), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = turn % 2 ? 3400 : 2300; lp.connect(e); e.connect(echo); osc(st.lead, f, t, m.len * n.len + .1, lp); if (st.lead === "sawtooth") osc("square", f / 2, t, m.len * n.len + .1, lp).detune.value = 6; });
      m.step++; if (m.step >= 16 * 34) m.step = 32; // never back to the quiet opening
    }
    function pump() { if (!tune || !ac || ac.state !== "running") return; if (tune.at < ac.currentTime - .3) tune.at = ac.currentTime + .05; while (tune.at < ac.currentTime + .25) { sixteenth(tune, tune.at + (tune.step % 2 && tune.st.bpm < 120 ? tune.len * .12 : 0)); tune.at += tune.len; } }

    // ----- effects -----
    var FX = {
      tap: function (t) { osc("triangle", 520, t, .03, env(t, .002, .2, .035, fx), 380); },
      pop: function (t, n) { var f = hz(72 + [0, 2, 4, 7, 9, 12][Math.floor(Math.random() * 6)]); osc("triangle", f, t, .12, env(t, .002, .34, .13, fx), f * 1.5, .06); hiss(t, .05, .12 * Math.min(2, (n || 12) / 12), "bandpass", 2600, fx); },
      good: function (t) { [0, 4, 7].forEach(function (d, k) { var f = hz(76 + d); osc("triangle", f, t + k * .055, .2, env(t + k * .055, .003, .3, .22, fx)); osc("sine", f * 2, t + k * .055, .1, env(t + k * .055, .003, .1, .12, fx)); }); },
      miss: function (t) { osc("sawtooth", 190, t, .22, env(t, .004, .34, .24, fx), 62); hiss(t, .16, .4, "lowpass", 900, fx, 200); },
      boom: function (t) { osc("sine", 110, t, .5, env(t, .004, .8, .5, fx), 30); hiss(t, .5, .6, "lowpass", 1400, fx, 120); },
      count: function (t) { osc("square", 440, t, .08, env(t, .003, .14, .1, fx)); },
      go: function (t) { osc("square", 880, t, .24, env(t, .003, .18, .28, fx)); osc("triangle", 1320, t, .24, env(t, .003, .14, .28, fx)); },
      pass: function (t) { [0, 4, 7, 12, 16].forEach(function (d, k) { var f = hz(67 + d), at = t + k * .09, l = k === 4 ? .7 : .16; osc("square", f, at, l, env(at, .004, .16, l, fx)); osc("triangle", f, at, l, env(at, .004, .3, l, fx)); }); hiss(t + .36, .5, .14, "highpass", 6000, fx); },
      over: function (t) { [7, 5, 3, 0].forEach(function (d, k) { var f = hz(55 + d), at = t + k * .16; osc("triangle", f, at, .24, env(at, .006, .4, .3, fx)); }); },
      kick: function (t) { osc("sine", 170, t, .12, env(t, .002, .9, .13, fx), 60); hiss(t, .05, .4, "bandpass", 1200, fx); },
      click: function (t) { osc("square", 1500, t, .02, env(t, .001, .16, .03, fx), 900); hiss(t, .02, .2, "highpass", 3000, fx); },
      whoosh: function (t) { hiss(t, .22, .9, "bandpass", 700, fx, 2600, 1.2); },
      jump: function (t) { osc("triangle", 260, t, .16, env(t, .004, .34, .18, fx), 620); },
      drop: function (t) { osc("sine", 620, t, .3, env(t, .004, .26, .3, fx), 200); },
      thud: function (t) { osc("sine", 130, t, .14, env(t, .002, .7, .16, fx), 50); hiss(t, .07, .25, "lowpass", 700, fx); },
      horn: function (t) { [392, 494].forEach(function (f) { osc("sawtooth", f, t, .3, env(t, .01, .13, .32, fx)); }); },
      whistle: function (t) { [2200, 2320].forEach(function (f) { osc("sine", f, t, .3, env(t, .01, .12, .3, fx)); }); }
    };
    function play(name, n) { if (!ac || !on || ac.state !== "running" || !FX[name]) return; var t = ac.currentTime; if (t - (last[name] || -1) < .045) return; last[name] = t; FX[name](t + .001, n); }
    // A sound that goes on while something runs: hum(kind, pitch 0..1, loudness 0..1).
    function steady(kind) { // kinds: engine, blades, jet, wind, roll
      if (hum) { hum.v.gain.setTargetAtTime(0, ac.currentTime, .05); var h = hum; setTimeout(function () { h.n.forEach(function (x) { try { x.stop(); } catch (_) { /* already */ } }); h.v.disconnect(); }, 400); hum = null; } if (!kind) return;
      var v = gain(0, fx), lp = ac.createBiquadFilter(), n = []; lp.type = "lowpass"; lp.connect(v); if (kind === "engine" || kind === "blades") { [1, 1.01, 2.02].forEach(function (k, j) { var o = ac.createOscillator(); o.type = j === 2 ? "square" : "sawtooth"; o.k = k; o.connect(gain(j === 2 ? .3 : .6, lp)); o.start(); n.push(o); }); } if (kind !== "engine") { var s = ac.createBufferSource(); s.buffer = white; s.loop = true; s.connect(gain(kind === "blades" ? .5 : 1.4, lp)); s.start(); n.push(s); } hum = { kind: kind, v: v, lp: lp, n: n };
    }
    function keep(q) { // q: null or [kind, pitch, loudness]
      if (!ac || ac.state !== "running") return; if (!q || !on) { if (hum) steady(null); return; } if (!hum || hum.kind !== q[0]) steady(q[0]); var t = ac.currentTime, p = q[1], base = q[0] === "blades" ? 95 : 48; hum.n.forEach(function (o) { if (o.frequency) o.frequency.setTargetAtTime(base * (1 + p * 2.2) * o.k, t, .06); });
      hum.lp.frequency.setTargetAtTime({ engine: 260 + p * 1100, blades: 500 + p * 700, jet: 260 + p * 700, wind: 300 + p * 1500, roll: 120 + p * 500 }[q[0]], t, .08); hum.v.gain.setTargetAtTime(q[2] * { engine: .15, blades: .1, jet: .34, wind: .16, roll: .3 }[q[0]], t, .06);
    }
    document.addEventListener("visibilitychange", function () { if (!ac) return; if (document.hidden) ac.suspend().catch(function () { }); else if (run) ac.resume().catch(function () { }); });
    return {
      get on() { return on; }, wake: wake, play: play, keep: keep, build: build, compose: compose, sixteenth: sixteenth, FX: FX,
      music: function (i) { clearInterval(timer); tune = null; if (i === null || !on || !wake()) return; tune = compose(i, LV[i].name, LV[i].group); timer = setInterval(pump, 60); mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(.8, ac.currentTime, .05); },
      fade: function () { if (!ac) return; mus.gain.setTargetAtTime(.1, ac.currentTime, .12); keep(null); },
      flip: function () { on = !on; try { localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch (_) { /* lasts until the page is closed */ } if (wake()) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .03); if (!on) { clearInterval(timer); tune = null; keep(null); } return on; },
      stream: function () { if (!ac || !on) return null; if (!tape) { tape = ac.createMediaStreamDestination(); out.connect(tape); } return tape.stream.getAudioTracks()[0]; }
    };
  })();
