"""Play a game with real key presses: play.py <out dir> <game number> [chrome|moli] [bot|mash|hold:<Key>] [seconds]
moli needs a Moli built with --features webgl, serving on port 9333 with --realtime."""
import http.server, os, pathlib, random, sys, threading, time
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent)); import build
out, i = sys.argv[1], int(sys.argv[2]); who = sys.argv[3] if len(sys.argv) > 3 else "chrome"; how = sys.argv[4] if len(sys.argv) > 4 else "bot"; cap = float(sys.argv[5]) if len(sys.argv) > 5 else 200
html = build.page("window.__t={get run(){return run},begin,GAMES,frames:0};const count=()=>{__t.frames++;requestAnimationFrame(count)};count();").replace("</body>", "<script>" + (HERE / "bots.js").read_text() + "</script></body>").encode()
class Page(http.server.BaseHTTPRequestHandler):
    def do_GET(self): self.send_response(200); self.send_header("content-type", "text/html; charset=utf-8"); self.end_headers(); self.wfile.write(html)
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Page); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp("http://127.0.0.1:9333") if who == "moli" else p.chromium.launch(channel="chrome"); c = b.contexts[0] if b.contexts else b.new_context(); pg = c.new_page(); pg.set_viewport_size({"width": 1280, "height": 800})
    pg.on("pageerror", lambda e: print("ERR", str(e)[:500])); pg.goto(f"http://127.0.0.1:{srv.server_port}/"); pg.wait_for_timeout(1500); pg.evaluate(f"__t.begin({i})"); held, t0, shot, log = set(), time.time(), 0, 0
    while time.time() - t0 < cap:
        q = pg.evaluate("how=>{const r=__t.run;if(!r)return{gone:1};return{wait:r.wait>0,over:r.over,res:r.res[r.i],info:r.game.info(),miss:r.miss,f:__t.frames,why:r.game.s.why,keys:r.over||r.wait>0||how!='bot'?[]:__bot[__t.GAMES[r.i].name](r.game)}}", how)
        if q.get("gone") or q["over"]: print(who, how, q.get("res"), "last hit:", q.get("why")); pg.screenshot(path=f"{out}/{who}-{i}-end.png"); break
        if q["wait"]: t0 = time.time(); f0 = q["f"]; pg.wait_for_timeout(30); continue
        t = time.time() - t0
        if how in ("clicks", "swipes"): q["keys"] = {"click": [random.random() * 1200, random.random() * 640]} if how == "clicks" else {"swipe": [random.random() * 1200, random.random() * 640, random.random() * 1200, random.random() * 640]}; pg.wait_for_timeout(200)
        if isinstance(q["keys"], dict):  # a mouse action, in the game's own 1200 x 640 coordinates
            box = pg.evaluate("(()=>{const b=document.getElementById('cv').getBoundingClientRect();return[b.left,b.top,b.width/1200]})()"); xy = lambda a, c: (box[0] + a * box[2], box[1] + c * box[2]); d = q["keys"]
            if "click" in d: pg.mouse.click(*xy(*d["click"]))
            else: pg.mouse.move(*xy(*d["swipe"][:2])); pg.mouse.down(); pg.mouse.move(*xy(*d["swipe"][2:]), steps=4); pg.mouse.up()
            q["keys"] = []
        keys = set() if how in ("clicks", "swipes") else set(q["keys"]) if how == "bot" else {how[5:]} if how.startswith("hold:") else {k for k in ("ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown", "Space", "w", "s") if random.random() < .35}
        for k in held - keys: pg.keyboard.up(k)
        for k in keys - held: pg.keyboard.down(k)
        held = keys
        if t > shot and shot < 200: pg.screenshot(path=f"{out}/{who}-{i}-{shot:03}.png"); shot += 12
        if t > log: print(f"{t:5.0f}s {q['info']} misses {q['miss']} fps {(q['f'] - f0) / max(t, .1):.0f}", flush=True); log += 20
        pg.wait_for_timeout(12 if how == "bot" else 250)
    for k in held: pg.keyboard.up(k)
    pg.close(); sys.stdout.flush(); os._exit(0)  # closing the browser can hang
