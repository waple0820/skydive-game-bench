"""Serve Skydive Game Bench to one agent's browser and keep what the page hands back.

python3 serve.py --port 8001 --out out/deskdive

The page itself is unchanged. A script added after it turns recording on, sends the submitted result, the four clips
and a progress line every five seconds to this server, and nothing to the agent.
"""
import argparse, http.server, json, pathlib, time

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
BEFORE = "<script>window.artifactData={collection:()=>({list:async()=>({records:[],nextCursor:null}),create:async v=>{const r=await fetch('/record',{method:'POST',body:JSON.stringify(v)});if(!r.ok)throw Error('not saved')}})}</script>"
AFTER = """<script>(()=>{const $=i=>document.getElementById(i),sent=new Set();$('rec').checked=true;let n=0;const tick=()=>{n++;requestAnimationFrame(tick)};tick();
new MutationObserver(()=>document.querySelectorAll('#reels a').forEach(async a=>{if(sent.has(a.href))return;sent.add(a.href);const u=a.href,r=await fetch('/clip/'+a.download,{method:'POST',body:await(await fetch(u)).blob()});if(r.ok)URL.revokeObjectURL(u)})).observe($('reels'),{childList:true});
setInterval(()=>{fetch('/log',{method:'POST',body:JSON.stringify({s:['lv','prog','clock','steps','miss'].map(i=>$(i).textContent).concat($('play').hidden),fps:n/5})}).catch(()=>{});n=0},5000)})()</script></body>"""

p = argparse.ArgumentParser(); p.add_argument("--port", type=int, required=True); p.add_argument("--out", required=True); p.add_argument("--seed", type=int, default=1, help="fill in another seed, for trial runs"); p.add_argument("--html", default=str(ROOT / "index.html"))
a = p.parse_args(); out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True); t0 = time.monotonic()
html = pathlib.Path(a.html).read_text(encoding="utf-8").replace("<body>", "<body>" + BEFORE, 1).replace("</body>", AFTER.replace("$('rec').checked=true;", f"$('rec').checked=true;$('seed').value={a.seed};"), 1).encode()


class Handler(http.server.BaseHTTPRequestHandler):
    def reply(self, body=b"", kind="text/plain", code=200):
        self.send_response(code); self.send_header("content-type", kind); self.send_header("content-length", str(len(body))); self.end_headers(); self.wfile.write(body)

    def do_GET(self):
        self.reply(html, "text/html; charset=utf-8") if self.path == "/" else self.reply(code=404)

    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("content-length", 0)))
        if self.path == "/record": (out / "record.json").write_bytes(body)
        elif self.path == "/log":
            with open(out / "page.jsonl", "a", encoding="utf-8") as f: f.write(json.dumps({"t": round(time.monotonic() - t0, 1), **json.loads(body)}, ensure_ascii=False) + "\n")
        elif self.path.startswith("/clip/"): (out / pathlib.PurePosixPath(self.path).name).write_bytes(body)
        self.reply()

    def log_message(self, *_): pass


http.server.ThreadingHTTPServer(("127.0.0.1", a.port), Handler).serve_forever()
