"""Run several games side by side and report frame rate and memory: many.py chrome|moli <port> <game number>
Start the browser yourself. Memory is the sum of each process's resident size, so shared pages count more than once and GPU memory is left out."""
import http.server, pathlib, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent)); import build
who, port, game, mark = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
html = build.page("window.__t={get run(){return run},begin,GAMES,frames:0};const count=()=>{__t.frames++;requestAnimationFrame(count)};count();").replace("</body>", "<script>" + (HERE / "bots.js").read_text() + "\nsetInterval(()=>{const r=__t.run;if(!r||r.over||r.wait>0)return;const now=new Set(__bot[__t.GAMES[r.i].name](r.game).map(k=>k==='Space'?' ':k)),was=window.__was||new Set();was.forEach(k=>now.has(k)||dispatchEvent(new KeyboardEvent('keyup',{key:k})));now.forEach(k=>was.has(k)||document.getElementById('cv').dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})));window.__was=now},16)</script></body>").encode()
class Page(http.server.BaseHTTPRequestHandler):
    def do_GET(self): self.send_response(200); self.send_header("content-type", "text/html; charset=utf-8"); self.end_headers(); self.wfile.write(html)
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Page); threading.Thread(target=srv.serve_forever, daemon=True).start()
def mem(): rows = [l.split(None, 2) for l in subprocess.run(["ps", "-axo", "rss,pcpu,args"], capture_output=True, text=True).stdout.splitlines() if mark in l and "many.py" not in l]; return len(rows), sum(int(r[0]) for r in rows) // 1024, round(sum(float(r[1]) for r in rows))
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp(f"http://127.0.0.1:{port}"); c = b.contexts[0] if b.contexts else b.new_context(); pages = []; print(who, "idle: processes, MB, CPU%", mem(), flush=True)
    for n in (1, 4, 8):
        while len(pages) < n: q = c.new_page(); q.set_viewport_size({"width": 1280, "height": 800}); q.goto(f"http://127.0.0.1:{srv.server_port}/"); pages.append(q)
        for q in pages: q.evaluate(f"__t.begin({game})")
        time.sleep(8); a = [q.evaluate("[__t.frames,performance.now()]") for q in pages]; time.sleep(10); z = [q.evaluate("[__t.frames,performance.now(),__t.run&&__t.run.game.info()]") for q in pages]
        t = time.time(); [q.screenshot() for q in pages[:1] * 10]; shot = (time.time() - t) / 10
        print(f"  {n} open: fps", [round((y[0] - x[0]) / (y[1] - x[1]) * 1000) for x, y in zip(a, z)], "| screenshot ms", round(shot * 1000), "| processes, MB, CPU%", mem(), "|", z[0][2], flush=True)
import os; os._exit(0)
