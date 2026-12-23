"""Pass an agent's model requests on to the real endpoint and time them.

python3 relay.py --port 9001 --log out/deskdive/model.jsonl     (OPENAI_BASE_URL and OPENAI_API_KEY name the endpoint)

Requests go through unchanged, with one exception. Agents written for open models switch thinking on and off with
chat_template_kwargs.enable_thinking, which OpenAI models do not know; it becomes reasoning_effort, off or as asked. EFFORT, if set, is used where
a request says nothing about thinking.
The agent only gets a placeholder key.
"""
import argparse, http.client, http.server, json, os, threading, time, urllib.parse

p = argparse.ArgumentParser(); p.add_argument("--port", type=int, required=True); p.add_argument("--log", required=True); a = p.parse_args()
base, key = urllib.parse.urlsplit(os.environ["OPENAI_BASE_URL"].rstrip("/")), os.environ["OPENAI_API_KEY"]
pool, lock, log = threading.local(), threading.Lock(), open(a.log, "a", encoding="utf-8")


def translate(body):
    kw = body.pop("chat_template_kwargs", None)
    if isinstance(kw, dict) and "enable_thinking" in kw:
        body["reasoning_effort"] = (body.get("reasoning_effort") or kw.get("reasoning_effort") or "low") if kw["enable_thinking"] else "none"
    elif os.environ.get("EFFORT") and "reasoning_effort" not in body and "messages" in body: body["reasoning_effort"] = os.environ["EFFORT"]
    return body


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self): self.forward(None)

    def do_POST(self): self.forward(self.rfile.read(int(self.headers.get("content-length", 0))))

    def forward(self, raw):
        t0, body = time.monotonic(), {}
        if raw:
            try: body = json.loads(raw); raw = json.dumps(translate(body)).encode()
            except ValueError: pass
        path = base.path + self.path.removeprefix("/v1")
        head = {"authorization": "Bearer " + key, "content-type": self.headers.get("content-type", "application/json"), "accept": self.headers.get("accept", "*/*")}
        for again in (True, False):
            if not getattr(pool, "c", None): pool.c = (http.client.HTTPSConnection if base.scheme == "https" else http.client.HTTPConnection)(base.netloc, timeout=300)
            try: pool.c.request(self.command, path, raw, head); r = pool.c.getresponse(); break
            except (OSError, http.client.HTTPException) as e:
                pool.c = None
                if not again: self.send_error(502, str(e)[:100]); return
        first, tail = None, b""
        try:
            self.send_response(r.status); self.send_header("content-type", r.getheader("content-type", "application/json")); self.send_header("transfer-encoding", "chunked"); self.end_headers()
            while chunk := r.read1(65536):
                first = first or time.monotonic(); tail = (tail + chunk)[-3000:]
                self.wfile.write(b"%x\r\n%s\r\n" % (len(chunk), chunk)); self.wfile.flush()
            self.wfile.write(b"0\r\n\r\n")
        except OSError: pool.c = None; self.close_connection = True  # the agent hung up on this answer
        with lock:
            effort = body.get("reasoning_effort") or (body.get("reasoning") or {}).get("effort")
            log.write(json.dumps({"at": round(time.time(), 2), "path": self.path, "model": body.get("model"), "effort": effort, "status": r.status, "first": round((first or time.monotonic()) - t0, 2), "total": round(time.monotonic() - t0, 2), **({"error": tail.decode("utf-8", "replace")[:300]} if r.status >= 400 else {})}) + "\n"); log.flush()

    def log_message(self, *_): pass


http.server.ThreadingHTTPServer(("127.0.0.1", a.port), Handler).serve_forever()
