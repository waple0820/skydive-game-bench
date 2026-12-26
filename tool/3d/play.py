"""Play a 3D game with real key presses and mouse moves.

python3 tool/3d/play.py <out dir> <game name> [chrome|moli] [bot|mash|clicks|swipes|hold:<Key>|look] [seconds]
bot is the scripted player in bots.js, look only takes a picture. moli needs a Moli built with --features webgl, serving on port 9333 with --realtime."""
import http.server, json, os, pathlib, random, sys, threading, time
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent.parent)); import build
END = "  ranks();\n})();"
def page(): s = build.page(); assert s.count(END) == 1; return s.replace(END, "  ranks();\nwindow.__t={get run(){return run},begin,LV,Stage,Sound,frames:0};(function count(){__t.frames++;requestAnimationFrame(count)})();\n})();").replace("</body>", "<script>" + (HERE / "bots.js").read_text() + "</script></body>")
def serve(html):
    class Page(http.server.BaseHTTPRequestHandler):
        def do_GET(self): self.send_response(200); self.send_header("content-type", "text/html; charset=utf-8"); self.end_headers(); self.wfile.write(html.encode())
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Page); threading.Thread(target=srv.serve_forever, daemon=True).start(); return f"http://127.0.0.1:{srv.server_port}/?mute"
if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]; who = sys.argv[3] if len(sys.argv) > 3 else "chrome"; how = sys.argv[4] if len(sys.argv) > 4 else "bot"; cap = float(sys.argv[5]) if len(sys.argv) > 5 else 320; tag = f"{out}/{who}-{name.lower().replace(' ', '-')}"; pathlib.Path(out).mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.connect_over_cdp("http://127.0.0.1:9333") if who == "moli" else p.chromium.launch(channel="chrome"); c = b.contexts[0] if b.contexts else b.new_context(); pg = c.new_page(); pg.set_viewport_size({"width": 1280, "height": 800})
        pg.on("pageerror", lambda e: print("ERR", str(e)[:500], flush=True)); pg.on("console", lambda m: print(m.type, m.text[:300], flush=True) if m.type == "error" else None); pg.goto(serve(page())); pg.wait_for_timeout(1500); pg.evaluate("n=>__t.begin(__t.LV.findIndex(l=>l.name===n))", name); held, t0, shot, log, f0, down = set(), time.time(), 0, 0, 0, False
        box = pg.evaluate("(()=>{const b=document.getElementById('cv').getBoundingClientRect();return[b.left,b.top,b.width/1200]})()"); xy = lambda q: (box[0] + q[0] * box[2], box[1] + q[1] * box[2])
        while time.time() - t0 < cap:
            q = pg.evaluate("how=>{const r=__t.run;if(!r)return{gone:1};const G=r.game.three;return{wait:r.wait>0,over:r.over,res:r.res[r.i],info:G.info(),miss:r.miss,f:__t.frames,keys:r.over||r.wait>0||how!='bot'?[]:__bot[__t.LV[r.i].name](G)}}", how)
            if q.get("gone") or q["over"]: print(who, name, how, json.dumps(q.get("res"))); pg.wait_for_timeout(250); pg.screenshot(path=tag + "-end.png"); break
            if q["wait"]: t0 = time.time(); f0 = q["f"]; pg.wait_for_timeout(30); continue
            t = time.time() - t0; k = q["keys"]
            if how == "look": pg.wait_for_timeout(1500); pg.screenshot(path=tag + "-look.png"); print(q["info"]); break
            if how == "clicks": k = {"click": [random.random() * 1200, random.random() * 640]}; pg.wait_for_timeout(200)
            if how == "swipes": k = {"swipe": [random.random() * 1200, random.random() * 640, random.random() * 1200, random.random() * 640]}; pg.wait_for_timeout(200)
            if isinstance(k, dict):  # mouse, in the game's own 1200 x 640 coordinates
                if "click" in k: pg.mouse.click(*xy(k["click"]))
                elif "swipe" in k: pg.mouse.move(*xy(k["swipe"][:2])); pg.mouse.down(); pg.mouse.move(*xy(k["swipe"][2:]), steps=4); pg.mouse.up()
                elif "glide" in k: pg.mouse.move(*xy(k["glide"]))
                elif "press" in k: pg.mouse.move(*xy(k["press"])); pg.mouse.down()
                elif "lift" in k: pg.mouse.up()
                k = []
            if how.startswith("hold:"): k = [how[5:]]
            if how == "mash": k = [x for x in ("ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown", "Space", "w", "s", "a", "d") if random.random() < .3]; random.random() < .3 and pg.mouse.click(random.random() * 1200, 120 + random.random() * 640)
            for x in held - set(k): pg.keyboard.up(x)
            for x in set(k) - held: pg.keyboard.down(x)
            held = set(k)
            if t > shot: pg.screenshot(path=f"{tag}-{shot:03}.png"); shot += 15
            if t > log: print(f"{t:5.0f}s {q['info']} misses {q['miss']} fps {(q['f'] - f0) / max(t, .1):.0f}", flush=True); log += 20
            pg.wait_for_timeout(8 if how == "bot" else 250)
        sys.stdout.flush(); os._exit(0)  # closing the browser can hang
