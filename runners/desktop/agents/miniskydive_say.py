"""Type TASK into a running MiniSkydive, the way its own window does, and wait until the task is over."""
import asyncio, json, os, sys, urllib.request

import websockets


async def main(port):
    for _ in range(240):
        try: urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=2).read(); break
        except OSError: await asyncio.sleep(.5)
    async with websockets.connect(f"ws://127.0.0.1:{port}/v1/session", max_size=None) as ws:
        send = lambda kind, **data: ws.send(json.dumps({"type": kind, "data": data}))
        await send("session.create", mode="drive", modes=["drive"], live=True)
        await send("input.text.append", text=os.environ["TASK"])
        busy = False
        async for raw in ws:
            if isinstance(raw, bytes): continue
            e = json.loads(raw); print(json.dumps(e, ensure_ascii=False)[:600], flush=True)
            if e.get("type") == "computer.label.updated":
                label = e.get("data", {}).get("label")
                if label == "Working": busy = True
                elif busy and label in ("Idle", "Listening", "Done", "Finished"): return


asyncio.run(main(sys.argv[1]))
