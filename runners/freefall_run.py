"""Play the whole of Skydive Game Bench with an unmodified Freefall and save the record it submits.

    uv pip install playwright "freefall @ git+https://github.com/walidboulanouar/freefall.git@v0.3.0"
    OPENAI_API_KEY=... python runners/freefall_run.py --out out/freefall

Freefall's own planner loop, command grammar, safety gate and timing are used as shipped. This file only
connects them to a Chrome page of its own: frames are streamed to Freefall as the page paints them, and the
input events Freefall emits are sent to the page in order, with Freefall's own pauses between them.
Nothing about the state of a game is ever passed to the agent.

With --url the page comes from desktop/serve.py, which keeps the first run and the result; give both the same --out.
"""
import argparse, asyncio, base64, json, os, pathlib, time

from freefall.act.executor import Executor
from freefall.brain import Brain, BrainConfig
from freefall.capture.ring import FrameRing
from freefall.clock import SessionClock
from freefall.decide.local import LocalDecider
from freefall.providers.openai_compatible import OpenAICompatibleProvider
from freefall.providers.openai_responses import OpenAIResponses
from freefall.safety.gate import SafetyGate
from freefall.safety.killswitch import KillSwitch
from freefall.types import DisplayGeometry, Frame
from playwright.async_api import async_playwright

W, H = 1280, 800
ROOT = pathlib.Path(__file__).resolve().parent.parent
KEYS = {"up": "ArrowUp", "down": "ArrowDown", "left": "ArrowLeft", "right": "ArrowRight", "space": "Space", "return": "Enter",
        "enter": "Enter", "escape": "Escape", "tab": "Tab", "backspace": "Backspace", "delete": "Backspace", "del": "Delete",
        "cmd": "Meta", "control": "Control", "option": "Alt", "shift": "Shift", "home": "Home", "end": "End",
        "pageup": "PageUp", "pagedown": "PageDown"}
TASK = ('The browser page on screen is Skydive Game Bench, a test you are taking. Read the instructions on the page, click Start test, '
        'then play {games} in real time yourself, one after another. The rules of each game are at the top of the page. '
        'Keep acting: the games do not wait for you. When the last game is over, type "{name}" as the model name and click Submit result. '
        'The task is complete only when the page says the result was submitted.')
STORE = "window.__saved=[];window.artifactData={collection:()=>({list:async()=>({records:[],nextCursor:null}),create:async v=>{__saved.push(v)}})}"


class PageBackend:
    """Takes Freefall's input events as they are posted and plays them on the page, in order."""

    def __init__(self, page, log):
        self.page, self.log, self.q = page, log, asyncio.Queue()
        self.task = asyncio.create_task(self.work())

    def post(self, ev):
        self.q.put_nowait(ev)

    async def work(self):
        m, k = self.page.mouse, self.page.keyboard
        while True:
            e = await self.q.get()
            try:
                if e.kind in ("mouse_move", "mouse_drag"): await m.move(e.x, e.y)
                elif e.kind == "mouse_down": await m.down(button=e.button, click_count=e.click_state)
                elif e.kind == "mouse_up": await m.up(button=e.button, click_count=e.click_state)
                elif e.kind == "unicode": await k.type(e.text)
                elif e.kind in ("key_down", "key_up"): await (k.down if e.kind == "key_down" else k.up)(KEYS.get(e.key, e.key))
                elif e.kind == "scroll": await m.wheel(-e.dx * 40, -e.dy * 40)
                self.log("event", e=e.describe())
            except Exception as x:
                self.log("event_error", e=e.describe(), error=str(x)[:200])


async def main():
    p = argparse.ArgumentParser(); p.add_argument("--out", required=True); p.add_argument("--html", default=str(ROOT / "index.html")); p.add_argument("--url", default="", help="page served by desktop/serve.py")
    p.add_argument("--games", default="all 65 games"); p.add_argument("--chrome", default="", help="path of the browser"); p.add_argument("--chrome-flags", default="")
    p.add_argument("--model", default="gpt-6-luna"); p.add_argument("--base-url", default=os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1"))
    p.add_argument("--effort", default="", help="Freefall\'s reasoning_effort setting, which it sends through chat completions; empty = its default, through the Responses API"); p.add_argument("--name", default="Freefall"); p.add_argument("--minutes", type=float, default=240); p.add_argument("--max-tokens", type=int, default=4096)
    a = p.parse_args(); out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True); html = pathlib.Path(a.html).read_text(encoding="utf-8")
    f, t0 = open(out / "log.jsonl", "a", encoding="utf-8"), time.monotonic()
    def log(kind, **x): f.write(json.dumps({"t": round(time.monotonic() - t0, 3), "kind": kind, **x}, ensure_ascii=False, default=str) + "\n"); f.flush()
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=a.chrome, args=a.chrome_flags.split()) if a.chrome else await pw.chromium.launch(channel="chrome", args=a.chrome_flags.split())
        ctx = await b.new_context(locale="en-US", viewport={"width": W, "height": H}, record_video_dir=str(out / "video"), record_video_size={"width": W, "height": H})
        page = await ctx.new_page(); await page.add_init_script(STORE); page.on("dialog", lambda d: asyncio.create_task(d.dismiss()))
        if not a.url: await ctx.route("**/*", lambda r: r.fulfill(body=html, content_type="text/html; charset=utf-8") if r.request.url == "http://game-bench.test/" else r.abort())
        await page.goto(a.url or "http://game-bench.test/"); await page.wait_for_timeout(4000)
        clock, ring, cdp, geo = SessionClock(), FrameRing(), await ctx.new_cdp_session(page), DisplayGeometry(1, 0, 0, W, H, 1)
        frames = 0
        def painted(e):
            nonlocal frames; frames += 1; ring.push(Frame(base64.b64decode(e["data"]), W, H, clock.now(), display=geo)); asyncio.create_task(ack(e["sessionId"]))
        async def ack(i):
            try: await cdp.send("Page.screencastFrameAck", {"sessionId": i})
            except Exception: pass
        cdp.on("Page.screencastFrame", painted)
        await cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 85, "maxWidth": W, "maxHeight": H, "everyNthFrame": 4})
        def planner():
            return OpenAICompatibleProvider(a.model, base_url=a.base_url, api_key=os.environ["OPENAI_API_KEY"], reasoning_effort=a.effort) if a.effort else OpenAIResponses(a.model, base_url=a.base_url)
        async def confirm(cmd, verdict): log("confirm", cmd=cmd.raw, why=verdict.reason); return True  # the page is the agent's own test
        backend, runs, errors, end = PageBackend(page, log), 0, 0, time.monotonic() + a.minutes * 60
        first = out / "first.json"  # 90 s to submit
        async def finished(): return (out / "record.json").exists() or first.exists() and time.time() - first.stat().st_mtime > 90 if a.url else await page.evaluate("__saved.length>0")
        while time.monotonic() < end and not await finished() and errors < 25:
            runs += 1; ks, d = KillSwitch(), LocalDecider()
            brain = Brain(provider=planner(), decider=d, ring=ring, executor=Executor(backend, clock, ks, live=True),
                          gate=SafetyGate(d, live=True, confirm=confirm), clock=clock, killswitch=ks, printer=lambda s: log("say", s=str(s)),
                          config=BrainConfig(max_turns=100000, max_seconds=end - time.monotonic(), max_tokens=a.max_tokens, dry_run=False, show_events=False, platform="macos"))
            job = asyncio.create_task(brain.run(TASK.format(name=a.name, games=a.games)))
            while not job.done():
                await asyncio.wait([job], timeout=5)
                s = await page.evaluate("['lv','prog','clock','steps','miss'].map(i=>document.getElementById(i).textContent).concat(document.getElementById('play').hidden)")
                log("page", s=s, frames=frames, run=runs)
                if await finished(): ks.trigger("submitted")
            try: r = job.result(); log("run", status=r.status, turns=r.turns, commands=r.commands, error=r.error, summary=r.summary)
            except (asyncio.CancelledError, Exception) as x: r = None; log("run", status="raised", error=repr(x)[:400])
            errors = errors + 1 if r is None or r.status == "error" else 0
            if errors > 2: await asyncio.sleep(min(60, 5 * errors))  # one failed call costs only the time it took
        saved = [] if a.url else await page.evaluate("__saved"); await page.screenshot(path=str(out / "end.png"), full_page=True)
        if not a.url: (out / "record.json").write_text(json.dumps(saved, ensure_ascii=False, indent=1), encoding="utf-8")
        log("end", saved=len(saved), runs=runs)
        await ctx.close(); await b.close()

asyncio.run(main())
