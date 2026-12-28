"""Put src/ and results/ together into one page, index.html.

python3 build.py           write index.html, and the videos and leaderboard of the READMEs
python3 build.py --check   fail if index.html was not built from the current src/ (results are not compared)
"""
import base64, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
JS = ("core.js", "sound.js", "art.js", "games.js", "games2.js", "games3.js", "jig.js", "skins.js", "zh.js")
DEEP = ("race", "drone", "claw", "glider", "lander", "fruit", "shield", "beads", "rail", "marble", "kick", "maze", "hockey", "well", "forklift")


def three():
    """three.js as a plain script: its closing export list becomes the object THREE."""
    s = (ROOT / "vendor/three-0.170.0.module.min.js").read_text(encoding="utf-8")
    body, names = re.fullmatch(r"(.*)export\{([^}]*)\};?\s*", s, re.S).groups()
    pairs = (n.split(" as ") if " as " in n else (n, n) for n in names.split(","))
    return "const THREE=(()=>{" + body + "return{" + ",".join(f"{b.strip()}:{a.strip()}" for a, b in pairs) + "}})();"


def deep():
    """The 3D games, in a scope of their own, and their pictures for the front page."""
    read = lambda n: (ROOT / "src/3d" / n).read_text(encoding="utf-8")
    js = "\n".join([three(), read("zh.js"), read("kit.js"), "const GAMES = [];", *(read(g + ".js") for g in DEEP if (ROOT / "src/3d" / (g + ".js")).exists()), read("stage.js")])
    pics = {p.stem: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode() for p in sorted((ROOT / "src/3d/shots").glob("*.webp"))}
    return "  var SHOTS = " + json.dumps(pics) + ";\n  var Stage = (() => {\n" + js.replace("</script", "<\\/script") + "\n})();"


def page():
    read = lambda n: (ROOT / "src" / n).read_text(encoding="utf-8")
    files = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "results").glob("*.json"))]
    reviewed = "  var REVIEWED = " + json.dumps(files, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";"
    return read("head.html") + "\n".join([*map(read, JS), deep(), reviewed, read("engine.js")]) + "</script>\n</body>\n</html>\n"


def without_results(s):
    return [l for l in s.splitlines() if not l.startswith("  var REVIEWED = ")]


# ---------- the README's pictures ----------
# GitHub allows no styling, so the cards and the chart are SVG files in docs/cards and docs/leaderboard.svg.
LINKS = {"Skydive": "https://openai.com/index/meet-skydive/", "Glide": "https://github.com/lexmount/glide", "Freefall": "https://github.com/walidboulanouar/freefall", "MiniSkydive": "https://github.com/MiG-NJU/MiniSkydive", "DeskDive": "https://github.com/lymvista/DeskDive",
         "Open Skydive": "https://github.com/Anil-matcha/open-skydive", "NanoSkydive": "https://github.com/TianyuCodings/NanoSkydive",
         "Opensky": "https://github.com/saadkamal/opensky", "NOCA": "https://github.com/NVIDIA/NOCA", "icode-dive": "https://github.com/icodehq/icode-dive"}
# The model each agent uses, and whose choice it was: built in, the project's own default, or ours where the project names none.
MODELS = {"Skydive": ("", "built-in model"), "Glide": ("gpt-realtime-2.1", "built in"), "NanoSkydive": ("gpt-6.1-terra", "project default"), "Opensky": ("gpt-6.1-terra", "project default"),
          "Freefall": ("gpt-6-luna", "project default"), "Open Skydive": ("gpt-6-luna", "project default"), "DeskDive": ("deepseek-v4.1-flash-1214", "our default"), "MiniSkydive": ("deepseek-v4.1-flash-1214", "our default"),
          "NOCA": ("deepseek-v4.1-flash-1214", "our default"), "icode-dive": ("deepseek-v4.1-flash-1214", "our default")}
ZH = {"built-in model": "产品自带模型", "built in": "产品自带", "project default": "项目默认", "our default": "我们的默认模型"}
SOON = ()  # shown before they have a result
MOST = 130  # points for passing all 65 games
FONT = "ui-rounded,'SF Pro Rounded','Arial Rounded MT Bold','Segoe UI',system-ui,sans-serif"
esc = lambda s: str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def svg(w, h, body, label):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{esc(label)}" font-family="{FONT}">{body}</svg>\n'


def words(x, y, size, color, s, weight=700, anchor="start"):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}">{esc(s)}</text>'


def results():
    rows = [json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "results").glob("*.json")]
    return sorted(rows, key=lambda d: (-d["run"]["score"], d["run"]["seconds"], d["run"]["steps"]))


def agent(d):
    return d["agent"].split(" (")[0]


def chart():
    """The leaderboard: one bar per result."""
    rows, top, step = results(), 62, 78
    h = top + 34 + step * len(rows) - 14
    out = f'<rect width="1000" height="{h}" rx="22" fill="#111742"/>' + words(964, 40, 16, "#aeb7e6", f"points out of {MOST}", 600, "end")
    for i, d in enumerate(rows):
        y, r = top + i * step, d["run"]
        w = r["score"] and max(10, round(520 * r["score"] / MOST))
        out += words(36, y + 29, 25, "#fff", agent(d), 800) + words(36, y + 53, 16, "#aeb7e6", d["name"].partition("(")[2].rstrip(")") or "ChatGPT desktop app", 500)
        out += f'<rect x="270" y="{y + 8}" width="520" height="44" rx="10" fill="#1f2860"/><rect x="270" y="{y + 8}" width="{w}" height="44" rx="10" fill="{"#ffc21f" if i == 0 else "#5b7cff"}"/>'
        inside = w > 250
        out += words(270 + w + (-16 if inside else 14), y + 36, 17, "#2a1b00" if inside and i == 0 else "#fff" if inside else "#aeb7e6", f"{r['passed']} of {len(r['levels'])} games passed", 600, "end" if inside else "start")
        out += words(964, y + 41, 32, "#fff", f"{r['score']:.1f}", 800, "end")
    return svg(1000, h, out, f"Leaderboard, points out of {MOST}: " + ", ".join(f"{d['name']} {d['run']['score']:.1f}" for d in rows))


def card(name, sides):
    """The title of one agent's card, with what each of the two clips under it shows."""
    out = '<rect x="5" width="890" height="146" rx="20" fill="#111742"/>' + words(450, 56, 40, "#fff", name, 800, "middle")
    for x, (kind, game) in zip((225, 675), sides):
        color = "#2fbf7f" if kind == "win" else "#ff5a4a"
        out += f'<rect x="{x - 190}" y="84" width="82" height="38" rx="19" fill="{color}"/>' + words(x - 149, 110, 21, "#fff", kind.upper(), 800, "middle") + words(x - 94, 110, 23, "#d5dbf7", game, 600)
    return svg(900, 146, out, f"{name}: " + ", ".join(f"{k} {g}".strip() for k, g in sides))


def blank(text):
    """Stands where a clip is still missing."""
    return svg(450, 274, '<rect x="5" y="5" width="440" height="264" rx="18" fill="#1f2860"/>' + words(225, 145, 24, "#aeb7e6", text, 600, "middle"), text)


def videos():
    """Two agents to a row. Each has one win and one loss from docs/videos/<agent>/, or two losses if it never won. tool/clip.py makes them."""
    best = {}
    for d in results(): best.setdefault(agent(d), d["run"]["passed"])
    cards, tops, clips = ROOT / "docs/cards", [], []
    cards.mkdir(parents=True, exist_ok=True)
    for name in [*best, *(n for n in SOON if n not in best)]:
        slug, sides, cells = name.lower().replace(" ", "-"), [], ""
        for part in ("lose", "lose2") if best.get(name) == 0 else ("win", "lose"):
            kind = part.rstrip("2")
            f = next(iter(sorted((ROOT / "docs/videos" / slug).glob(part + "-*.webp"))), None)
            if f:
                game = f.stem[len(part) + 1:].replace("-", " ").title()
                cells += f'<a href="docs/videos/{slug}/{f.stem}.mp4"><img src="docs/videos/{slug}/{f.name}" width="24.5%" align="top" alt="{name}, {kind}: {game}"></a>'
            else:
                game = ""
                cells += f'<img src="docs/cards/soon.svg" width="24.5%" align="top" alt="Coming soon">'
            sides.append((kind, game))
        (cards / f"{slug}.svg").write_text(card(name, sides), encoding="utf-8")
        pic = f'<img src="docs/cards/{slug}.svg" width="49%" align="top" alt="{name}">'
        tops.append(f'<a href="{LINKS[name]}">{pic}</a>' if name in LINKS else pic); clips.append(cells)
    (cards / "soon.svg").write_text(blank("Coming soon"), encoding="utf-8")
    return "\n\n".join('<p align="center">' + " ".join(tops[i:i + 2]) + "<br>" + " ".join(clips[i:i + 2]) + "</p>" for i in range(0, len(tops), 2))


def board():
    (ROOT / "docs/leaderboard.svg").write_text(chart(), encoding="utf-8")
    alt = f"Points out of {MOST}: " + "; ".join(f"{d['name']} {d['run']['score']:.1f}" for d in results())
    return f'<p align="center"><a href="https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P"><img src="docs/leaderboard.svg" width="98%" alt="{alt}"></a></p>'


def models(zh):
    """One line for each agent, in the order of the leaderboard."""
    out = []
    for name in dict.fromkeys(agent(d) for d in results()):
        model, whose = MODELS[name]
        out.append(f"- [{name}]({LINKS[name]}){'：' if zh else ': '}" + (f"`{model}`{'，' if zh else ', '}" if model else "") + (ZH[whose] if zh else whose))
    return "\n".join(out)


if __name__ == "__main__":
    out = ROOT / "index.html"
    if "--check" in sys.argv:
        if without_results(out.read_text(encoding="utf-8")) != without_results(page()):
            sys.exit("index.html is out of date. Run: python3 build.py")
        print("index.html matches src/")
    else:
        out.write_text(page(), encoding="utf-8")
        parts = (("results", board()), ("videos", videos()))
        for name in ("README.md", "README.zh-CN.md"):
            p = ROOT / name
            text = p.read_text(encoding="utf-8")
            for mark, body in (*parts, ("models", models("zh" in name))):
                a, b = f"<!-- {mark}:start -->", f"<!-- {mark}:end -->"
                text = text[:text.index(a) + len(a)] + "\n" + body + "\n" + text[text.index(b):]
            p.write_text(text, encoding="utf-8")
        print("wrote", out)
