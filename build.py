"""Put src/ and results/ together into one page, index.html.

python3 build.py           write index.html, and the videos and leaderboard of the READMEs
python3 build.py --check   fail if index.html was not built from the current src/ (results are not compared)
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent
JS = ("core.js", "art.js", "games.js", "games2.js", "games3.js", "jig.js", "skins.js", "zh.js")


def page():
    read = lambda n: (ROOT / "src" / n).read_text(encoding="utf-8")
    files = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "results").glob("*.json"))]
    reviewed = "  var REVIEWED = " + json.dumps(files, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";"
    return read("head.html") + "\n".join([*map(read, JS), reviewed, read("engine.js")]) + "</script>\n</body>\n</html>\n"


def without_results(s):
    return [l for l in s.splitlines() if not l.startswith("  var REVIEWED = ")]


# ---------- the README's pictures ----------
# GitHub allows no styling, so the cards and the chart are SVG files in docs/cards and docs/leaderboard.svg.
LINKS = {"Skydive": "https://openai.com/index/meet-skydive/", "Freefall": "https://github.com/walidboulanouar/freefall", "MiniSkydive": "https://github.com/MiG-NJU/MiniSkydive", "DeskDive": "https://github.com/lymvista/DeskDive",
         "Open Skydive": "https://github.com/Anil-matcha/open-skydive", "NanoSkydive": "https://github.com/TianyuCodings/NanoSkydive",
         "Opensky": "https://github.com/saadkamal/opensky"}
SOON = ("DeskDive", "Opensky")  # shown before they have a result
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
    rows, top, step = results(), 34, 78
    h = top * 2 + step * len(rows) - 14
    out = f'<rect width="1000" height="{h}" rx="22" fill="#111742"/>'
    for i, d in enumerate(rows):
        y, r = top + i * step, d["run"]
        w = r["score"] and max(10, round(520 * r["score"] / 100))
        out += words(36, y + 29, 25, "#fff", agent(d), 800) + words(36, y + 53, 16, "#aeb7e6", d["name"].partition("(")[2].rstrip(")") or "ChatGPT desktop app", 500)
        out += f'<rect x="270" y="{y + 8}" width="520" height="44" rx="10" fill="#1f2860"/><rect x="270" y="{y + 8}" width="{w}" height="44" rx="10" fill="{"#ffc21f" if i == 0 else "#5b7cff"}"/>'
        inside = w > 250
        out += words(270 + w + (-16 if inside else 14), y + 36, 17, "#2a1b00" if inside and i == 0 else "#fff" if inside else "#aeb7e6", f"{r['passed']} of {len(r['levels'])} games passed", 600, "end" if inside else "start")
        out += words(964, y + 41, 32, "#fff", f"{r['score']:.1f}%", 800, "end")
    return svg(1000, h, out, "Leaderboard: " + ", ".join(f"{d['name']} {d['run']['score']:.1f}%" for d in rows))


def card(name, sides):
    """The title of one agent's card, with what each of the two clips under it shows."""
    out = '<rect x="5" width="890" height="146" rx="20" fill="#111742"/>' + words(450, 56, 40, "#fff", name, 800, "middle")
    for x, (kind, game) in zip((225, 675), sides):
        color = "#2fbf7f" if kind == "win" else "#ff5a4a"
        out += f'<rect x="{x - 190}" y="84" width="82" height="38" rx="19" fill="{color}"/>' + words(x - 149, 110, 21, "#fff", kind.upper(), 800, "middle") + words(x - 94, 110, 23, "#d5dbf7", game, 600)
    return svg(900, 146, out, f"{name}: " + ", ".join(f"{k} {g}".strip() for k, g in sides))


def blank(text):
    """Stands where a clip is still missing."""
    return svg(450, 274, '<rect x="5" y="5" width="440" height="264" rx="18" fill="#1f2860"/><circle cx="225" cy="118" r="36" fill="none" stroke="#5564b8" stroke-width="5"/><path d="M214 99v38l31-19z" fill="#5564b8"/>' + words(225, 206, 24, "#aeb7e6", text, 600, "middle"), text)


def videos():
    """Two agents to a row. Each has one win and one loss from docs/videos/<agent>/, made by tool/clip.py."""
    best = {}
    for d in results(): best.setdefault(agent(d), d["run"]["passed"])
    cards, tops, clips = ROOT / "docs/cards", [], []
    cards.mkdir(parents=True, exist_ok=True)
    for name in [*best, *(n for n in SOON if n not in best)]:
        slug, sides, cells = name.lower().replace(" ", "-"), [], ""
        for kind in ("win", "lose"):
            f = next(iter(sorted((ROOT / "docs/videos" / slug).glob(kind + "-*.webp"))), None)
            if f:
                game = f.stem[len(kind) + 1:].replace("-", " ").title()
                cells += f'<a href="docs/videos/{slug}/{f.stem}.mp4"><img src="docs/videos/{slug}/{f.name}" width="24.5%" align="top" alt="{name}, {kind}: {game}"></a>'
            else:
                game, none = "", kind == "win" and best.get(name) == 0
                cells += f'<img src="docs/cards/{"no-win" if none else "soon"}.svg" width="24.5%" align="top" alt="{"No win yet" if none else "Coming soon"}">'
            sides.append((kind, game))
        (cards / f"{slug}.svg").write_text(card(name, sides), encoding="utf-8")
        pic = f'<img src="docs/cards/{slug}.svg" width="49%" align="top" alt="{name}">'
        tops.append(f'<a href="{LINKS[name]}">{pic}</a>' if name in LINKS else pic); clips.append(cells)
    (cards / "soon.svg").write_text(blank("Coming soon"), encoding="utf-8"); (cards / "no-win.svg").write_text(blank("No win yet"), encoding="utf-8")
    return "\n\n".join('<p align="center">' + " ".join(tops[i:i + 2]) + "<br>" + " ".join(clips[i:i + 2]) + "</p>" for i in range(0, len(tops), 2))


def board():
    (ROOT / "docs/leaderboard.svg").write_text(chart(), encoding="utf-8")
    alt = "; ".join(f"{d['name']} {d['run']['score']:.1f}%" for d in results())
    return f'<p align="center"><a href="https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P"><img src="docs/leaderboard.svg" width="98%" alt="{alt}"></a></p>'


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
            for mark, body in parts:
                a, b = f"<!-- {mark}:start -->", f"<!-- {mark}:end -->"
                text = text[:text.index(a) + len(a)] + "\n" + body + "\n" + text[text.index(b):]
            p.write_text(text, encoding="utf-8")
        print("wrote", out)
