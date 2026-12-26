"""Give TASK to icode-dive's sidecar over its JSON-RPC pipe, the way its desktop app does, and wait until the task is over.

python3 icode_say.py <sidecar and its arguments ...>
"""
import json, os, subprocess, sys

p = subprocess.Popen(sys.argv[1:], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)


def call(i, method, **params):
    p.stdin.write(json.dumps({"jsonrpc": "2.0", "id": i, "method": method, "params": params}) + "\n"); p.stdin.flush()
    for line in p.stdout:
        e = json.loads(line)
        if e.get("params", {}).get("type") != "output_audio": print(line.strip()[:600], flush=True)
        if e.get("id") == i:
            if "error" in e: sys.exit(1)
            return e["result"]
        if e.get("params", {}).get("type") == "closed": break
    sys.exit("the sidecar stopped")


try:
    s = call(1, "agent.start", planner="deepseek", model=os.environ["MODEL"])["sessionId"]
    call(2, "agent.text", sessionId=s, text=os.environ["TASK"])
finally: p.terminate()
