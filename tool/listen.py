"""Render the music and every effect to WAV files and measure them: listen.py <out dir> [game name ...]"""
import base64, pathlib, sys, wave
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "3d")); import play
from playwright.sync_api import sync_playwright
JS = """async ([name, secs]) => { const S = __t.Sound, c = new OfflineAudioContext(2, 44100 * secs, 44100); S.build(c); if (name) { const i = __t.LV.findIndex(l => l.name === name), m = S.compose(i, name, __t.LV[i].group); let t = .05; while (t < secs - 1) { S.sixteenth(m, t); t += m.len; } } else { let t = .1; for (const k in S.FX) { S.FX[k](t, 12); t += 1; } }
 const b = await c.startRendering(), L = b.getChannelData(0), o = new Int16Array(L.length); let peak = 0, sum = 0, clip = 0; for (let i = 0; i < L.length; i++) { const v = L[i]; peak = Math.max(peak, Math.abs(v)); sum += v * v; if (Math.abs(v) >= 1) clip++; o[i] = Math.max(-1, Math.min(1, v)) * 32767; }
 const each = []; if (!name) Object.keys(S.FX).forEach((k, n) => { let q = 0; for (let i = Math.floor((.1 + n) * 44100); i < (1 + n) * 44100; i++) q = Math.max(q, Math.abs(L[i])); each.push(k + ' ' + q.toFixed(2)); }); let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { peak: +peak.toFixed(2), db: +(10 * Math.log10(sum / L.length)).toFixed(1), clip, each: each.join(', '), pcm: btoa(s) }; }"""
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); names = sys.argv[2:] or ["Mole Patrol", "Race Track", "Star Dodge", "Mini Golf", "Dark Maze", "Lunar Hop"]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); g = b.new_page(); g.on("pageerror", lambda e: print("ERR", str(e)[:300])); g.goto(play.serve(play.page()).split("?")[0]); g.wait_for_timeout(500)
    for n, secs in [("", 18), *((n, 45) for n in names)]:
        r = g.evaluate(JS, [n, secs]); f = out / f"{(n or 'effects').lower().replace(' ', '-')}.wav"
        with wave.open(str(f), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100); w.writeframes(base64.b64decode(r.pop("pcm")))
        print(n or "effects", r)
    b.close()
