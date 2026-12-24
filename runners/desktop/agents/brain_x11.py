"""Run the planner loop of Freefall, or of Anil-matcha/open-skydive, which shares its structure, on an X11 display.

python brain_x11.py freefall|openskydive     (TASK, MODEL, OPENAI_BASE_URL and OPENAI_API_KEY from run.sh)

Both ship their loop for every system, but the parts that see and touch the screen from the command line only for macOS
and Windows. This file supplies those two for X11: screenshots at up to 15 a second, and xdotool. The loop, its command
grammar, safety gate and pauses are theirs. The per-task limits are raised to cover the whole test.
"""
import asyncio, importlib, inspect, io, json, os, subprocess, sys, threading, time

import mss
from PIL import Image

PKG = sys.argv[1]
use = lambda path, name: getattr(importlib.import_module(f"{PKG}.{path}"), name)
KEYS = {"up": "Up", "down": "Down", "left": "Left", "right": "Right", "space": "space", "return": "Return", "enter": "Return", "escape": "Escape", "tab": "Tab",
        "backspace": "BackSpace", "delete": "BackSpace", "del": "Delete", "cmd": "ctrl", "control": "ctrl", "option": "alt", "shift": "shift",
        "home": "Home", "end": "End", "pageup": "Prior", "pagedown": "Next", "-": "minus", "=": "equal", ",": "comma", ".": "period", "/": "slash"}
say = lambda *a: print(*a, flush=True)


class X11:
    """Takes the input events as they are posted and hands them to xdotool, in order."""

    def __init__(self): self.x = subprocess.Popen(["xdotool", "-"], stdin=subprocess.PIPE, text=True)

    def post(self, e):
        b = {"left": 1, "middle": 2, "right": 3}.get(getattr(e, "button", "left"), 1)
        go = "" if e.x is None or e.y is None else f"mousemove {round(e.x)} {round(e.y)}\n"  # no position: where the pointer is
        if e.kind in ("mouse_move", "mouse_drag"): c = go
        elif e.kind in ("mouse_down", "mouse_up"): c = f"{go}{e.kind.replace('_', '')} {b}"
        elif e.kind in ("key_down", "key_up"): c = f"{e.kind.replace('_', '')} {KEYS.get(e.key, e.key)}"
        elif e.kind == "unicode": c = "key " + " ".join(f"U{ord(q):04X}" for q in e.text)
        elif e.kind == "scroll": c = go + "\n".join(["click " + ("5" if e.dy < 0 else "4")] * max(1, round(abs(e.dy) / 3)))
        else: return
        say("event", e.describe()); self.x.stdin.write(c + "\n"); self.x.stdin.flush()


def watch(ring, clock, Frame, geometry):
    with mss.mss() as s:
        while True:
            t, shot, out = time.monotonic(), s.grab(s.monitors[0]), io.BytesIO()
            Image.frombytes("RGB", shot.size, shot.rgb).save(out, "JPEG", quality=85)
            ring.push(Frame(out.getvalue(), shot.width, shot.height, clock.now(), display=geometry)); time.sleep(max(.005, 1 / 15 - time.monotonic() + t))


async def main():
    clock, ring, kill, decider = use("clock", "SessionClock")(), use("capture.ring", "FrameRing")(), use("safety.killswitch", "KillSwitch")(), use("decide.local", "LocalDecider")()
    threading.Thread(target=watch, args=(ring, clock, use("types", "Frame"), use("types", "DisplayGeometry")(1, 0, 0, 1280, 800, 1)), daemon=True).start()
    await asyncio.sleep(1)
    async def confirm(cmd, verdict): say("confirm", cmd.raw, verdict.reason); return True  # the page is the agent's own test
    P = use("providers.openai_compatible", "OpenAICompatibleProvider")
    provider = P(os.environ["MODEL"], api_key=os.environ["OPENAI_API_KEY"], base_url=os.environ["OPENAI_BASE_URL"], **({"reasoning_effort": "none"} if "reasoning_effort" in inspect.signature(P.__init__).parameters else {}))
    config = use("brain.loop", "BrainConfig")(max_turns=100000, max_seconds=36000, dry_run=False, show_events=False, platform="linux")
    brain = use("brain.loop", "Brain")(provider=provider, decider=decider, ring=ring, executor=use("act.executor", "Executor")(X11(), clock, kill, live=True),
                                       gate=use("safety.gate", "SafetyGate")(decider, live=True, confirm=confirm), clock=clock, killswitch=kill, printer=say, config=config)
    r = await brain.run(os.environ["TASK"]); say("run", json.dumps({"status": r.status, "turns": r.turns, "error": r.error, "summary": r.summary}, default=str))


asyncio.run(main())
