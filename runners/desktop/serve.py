"""Serve Skydive Game Bench to one agent's browser and keep what the page hands back.

python3 serve.py --port 8001 --out out/deskdive

The page's games are unchanged. A few lines added to it report the start and end of the test and of each game, turn recording on, and send the
submitted result, the clips and a progress line every five seconds to this server, and nothing to the agent.

The first run counts: first.json is written once, when the agent ends its first test, when it starts a second one (after a reload, for example), or when this server is stopped.
Games it had not finished by then are "none".
"""
import argparse, http.server, json, os, pathlib, signal, threading, time

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
BEFORE = "<script>window.artifactData={collection:()=>({list:async()=>({records:[],nextCursor:null}),create:async v=>{const r=await fetch('/record',{method:'POST',body:JSON.stringify(v)});if(!r.ok)throw Error('not saved')}})}</script>"
AFTER = """<script>(()=>{const $=i=>document.getElementById(i),sent=new Set();$('rec').checked=true;let n=0;const tick=()=>{n++;requestAnimationFrame(tick)};tick();
new MutationObserver(()=>document.querySelectorAll('#reels a').forEach(async a=>{if(sent.has(a.href))return;sent.add(a.href);const u=a.href,r=await fetch('/clip/'+a.download,{method:'POST',body:await(await fetch(u)).blob()});if(r.ok)URL.revokeObjectURL(u)})).observe($('reels'),{childList:true});
setInterval(()=>{fetch('/log',{method:'POST',body:JSON.stringify({s:['lv','prog','clock','steps','miss'].map(i=>$(i).textContent).concat($('play').hidden),fps:n/5})}).catch(()=>{});n=0},5000)})()</script></body>"""
TELL = "fetch('/%s',{method:'POST',keepalive:true,body:JSON.stringify(%s)}).catch(function(){});"
HOOKS = (("run = { res: [], one: one !== undefined };", "run = { res: [], one: one !== undefined, id: Math.random().toString(36).slice(2) }; if (!run.one) " + TELL % ("begin", "{id:run.id,games:LV.map(function(l){return l.name})}")),
         ("held = {}; hud(t); Sound.fade();", "if (!run.one) " + TELL % ("level", "{id:run.id,i:run.i,r:run.res[run.i]}") + " held = {}; hud(t); Sound.fade();"),
         ("levels: lv }; pending = null;", "levels: lv }; " + TELL % ("report", "{id:run.id,doc:doc}") + " pending = null;"))

p = argparse.ArgumentParser(); p.add_argument("--port", type=int, required=True); p.add_argument("--out", required=True); p.add_argument("--seed", type=int, default=1, help="other openings, for trial runs"); p.add_argument("--html", default=str(ROOT / "index.html"))
a = p.parse_args(); out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True); t0 = time.monotonic(); lock = threading.Lock()
html = pathlib.Path(a.html).read_text(encoding="utf-8")
for old, new in HOOKS:
    assert html.count(old) == 1, "the page has changed: " + old
    html = html.replace(old, new)
html = html.replace("<body>", "<body>" + BEFORE, 1).replace("</body>", AFTER, 1).replace("var SEED = 1;", f"var SEED = {a.seed};", 1).encode()
first = {"id": None, "games": [], "res": {}, "over": False}


def close(doc, why):
    """Write down the first run, once."""
    if first["over"]: return
    first["over"] = True
    if doc is None:
        none = {"state": "none", "sec": 0, "steps": 0, "miss": 0, "far": 0}
        L = [{"game": g, **first["res"].get(i, none)} for i, g in enumerate(first["games"])]; total = lambda k: sum(q[k] for q in L)
        doc = {"seed": a.seed, "score": round(sum(2 if q["state"] == "pass" else q["far"] for q in L), 1), "passed": sum(q["state"] == "pass" for q in L), "seconds": round(total("sec"), 1), "steps": total("steps"), "miss": total("miss"), "levels": L}
    (out / "first.json").write_text(json.dumps(doc, ensure_ascii=False), encoding="utf-8"); note({"end": why})


def note(d):
    with open(out / "events.jsonl", "a", encoding="utf-8") as f: f.write(json.dumps({"at": time.strftime("%F %T"), "t": round(time.monotonic() - t0, 1), **d}, ensure_ascii=False) + "\n")


class Handler(http.server.BaseHTTPRequestHandler):
    def reply(self, body=b"", kind="text/plain", code=200):
        self.send_response(code); self.send_header("content-type", kind); self.send_header("content-length", str(len(body))); self.end_headers(); self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/": note({"open": self.path}); self.reply(html, "text/html; charset=utf-8")
        else: self.reply(code=404)

    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("content-length", 0)))
        with lock:
            if self.path == "/record": (out / "record.json").write_bytes(body); note({"submitted": True})
            elif self.path == "/begin":
                d = json.loads(body); note({"begin": d["id"]})
                if first["id"] is None: first.update(id=d["id"], games=d["games"])
                else: close(None, "started again")
            elif self.path == "/level":
                d = json.loads(body); note(d)
                if d["id"] == first["id"] and not first["over"]: first["res"][d["i"]] = d["r"]
            elif self.path == "/report":
                d = json.loads(body)
                if d["id"] == first["id"]: close(d["doc"], "results page")
            elif self.path == "/log":
                with open(out / "page.jsonl", "a", encoding="utf-8") as f: f.write(json.dumps({"t": round(time.monotonic() - t0, 1), **json.loads(body)}, ensure_ascii=False) + "\n")
            elif self.path.startswith("/clip/"): (out / pathlib.PurePosixPath(self.path).name).write_bytes(body)
        self.reply()

    def log_message(self, *_): pass


def stop(*_):
    if first["id"]: close(None, "time over")
    os._exit(0)


signal.signal(signal.SIGTERM, stop)
http.server.ThreadingHTTPServer(("127.0.0.1", a.port), Handler).serve_forever()
