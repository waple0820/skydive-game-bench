"""Put v2/src and three.js together into one page, v2/index.html. Nothing to install: python3 v2/build.py"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent
GAMES = ("race.js", "drone.js", "claw.js", "glider.js", "lander.js", "fruit.js", "shield.js", "beads.js")


def three():
    """three.js as a plain script: its closing export list becomes the object THREE."""
    s = (ROOT / "vendor/three-0.170.0.module.min.js").read_text(encoding="utf-8")
    body, names = re.fullmatch(r"(.*)export\{([^}]*)\};?\s*", s, re.S).groups()
    pairs = (n.split(" as ") if " as " in n else (n, n) for n in names.split(","))
    return "const THREE=(()=>{" + body + "return{" + ",".join(f"{b.strip()}:{a.strip()}" for a, b in pairs) + "}})();"


def page(extra=""):
    read = lambda n: (ROOT / "src" / n).read_text(encoding="utf-8")
    js = "\n".join([three(), read("zh.js"), read("kit.js"), "const GAMES = [];", *(read(g) for g in GAMES if (ROOT / "src" / g).exists()), read("engine.js").replace("/*TEST*/", extra)])
    return read("head.html") + "<script>\n(() => {\n\"use strict\";\n" + js.replace("</script", "<\\/script") + "\n})();\n</script>\n</body>\n</html>\n"


if __name__ == "__main__":
    out = ROOT / "index.html"; out.write_text(page(), encoding="utf-8"); print(out, out.stat().st_size // 1024, "KB")
