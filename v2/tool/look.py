"""Look at a game without playing it: look.py <out dir> <game number> <name=js> …  Runs the js with G = the game, then takes a picture."""
import pathlib, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent)); import build
out, i, *shots = sys.argv[1:]
html = build.page("window.__t={get run(){return run},begin,GAMES,axis,on};")
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--enable-gpu", "--use-angle=metal"]); pg = b.new_page(viewport={"width": 1280, "height": 800}); pg.on("pageerror", lambda e: print("ERR", str(e)[:600])); pg.on("console", lambda m: print(m.type, m.text[:400]) if m.type in ("error", "warning") else None)
    pg.route("http://bench.test/", lambda r: r.fulfill(body=html, content_type="text/html; charset=utf-8")); pg.goto("http://bench.test/"); pg.wait_for_timeout(2500); pg.screenshot(path=f"{out}/home.png")
    if i != "home":
        pg.evaluate(f"__t.begin({int(i)})"); pg.wait_for_timeout(3400)
        for s in shots:
            n, js = s.split("=", 1); pg.evaluate("js=>{const G=__t.run.game;eval(js)}", js); pg.wait_for_timeout(350); pg.screenshot(path=f"{out}/{n}.png")
    b.close()
