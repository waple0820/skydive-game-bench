"""Take the front-page pictures of the 3D games, src/3d/shots/<name>.webp: shots.py [game name ...]. The scripted player plays for a while first."""
import io, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
import play
AT = {"Coast Race": 27, "Paper Plane": 11, "Rail Runner": 21, "Sky Marble": 28, "Lunar Hop": 7, "Drone Delivery": 5.2, "Forklift": 7.5, "Claw Machine": 5.2, "Free Kick": .4, "Fruit Storm": 14, "City Shield": 22, "Air Hockey": 3.2, "Crystal Maze": .3, "Block Well": .55, "Bead Towers": 17}
out = play.HERE.parent.parent / "src/3d/shots"; out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 1280, "height": 860}); pg.on("pageerror", lambda e: print("ERR", str(e)[:300])); url = play.serve(play.page())
    for name in sys.argv[1:] or AT:
        pg.goto(url); pg.wait_for_timeout(600); pg.evaluate("n=>{__t.begin(__t.LV.findIndex(l=>l.name===n));document.getElementById('over3').style.visibility='hidden'}", name); pg.wait_for_function("__t.run&&!(__t.run.wait>0)"); t0, held = time.time(), set()
        q = pg.evaluate("(()=>{const b=document.getElementById('cv').getBoundingClientRect();return[b.left,b.top,b.width,b.height]})()"); xy = lambda v: (q[0] + v[0] * q[2] / 1200, q[1] + v[1] * q[2] / 1200)
        while time.time() - t0 < AT[name]:
            k = pg.evaluate("()=>__t.run.over?[]:__bot[__t.LV[__t.run.i].name](__t.run.game.three)")
            if isinstance(k, dict):
                if "click" in k: pg.mouse.click(*xy(k["click"]))
                elif "swipe" in k: pg.mouse.move(*xy(k["swipe"][:2])); pg.mouse.down(); pg.mouse.move(*xy(k["swipe"][2:]), steps=4); pg.mouse.up()
                else: pg.mouse.move(*xy(k.get("glide") or k.get("press") or k.get("lift") or k["stay"])); "press" in k and pg.mouse.down(); "lift" in k and pg.mouse.up()
                k = []
            for x in held - set(k): pg.keyboard.up(x)
            for x in set(k) - held: pg.keyboard.down(x)
            held = set(k); pg.wait_for_timeout(8)
        im = Image.open(io.BytesIO(pg.screenshot(clip={"x": q[0], "y": q[1], "width": q[2], "height": q[3]}))).convert("RGB").resize((600, 320), Image.LANCZOS)
        for x in held: pg.keyboard.up(x)
        f = out / f"{name}.webp"; im.save(f, quality=74, method=6); print(name, f.stat().st_size // 1024, "KB", flush=True)
    b.close()
