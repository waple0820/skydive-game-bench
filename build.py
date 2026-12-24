"""Put src/ and results/ together into one page, index.html.

python3 build.py           write index.html and the tables in the READMEs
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


def table(zh):
    rows = [json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "results").glob("*.json")]
    rows.sort(key=lambda d: (-d["run"]["score"], d["run"]["seconds"], d["run"]["steps"]))
    head = ["", "选手", "总分", "通关", "总用时", "总步数", "日期", "录像"] if zh else ["", "Agent", "Score", "Passed", "Time", "Steps", "Date", "Recording"]
    out = ["| " + " | ".join(head) + " |", "|---|---|--:|--:|--:|--:|---|---|"]
    for i, d in enumerate(rows, 1):
        r = d["run"]
        t = round(r["seconds"])
        link = f"[{'观看' if zh else 'Watch'}]({d['evidence']})" if d["evidence"] else "–"
        out.append(f"| {i} | {d['name'].replace('|', '/')} | **{r['score']:.1f}** | {r['passed']} / {len(r['levels'])} | {t // 3600}:{t // 60 % 60:02}:{t % 60:02} | {r['steps']} | {d['date']} | {link} |")
    return "\n".join(out)


GAMES = ("Space Squadron", "Race Track", "Traffic Control", "Pool")


def videos(zh):
    """One row per agent, four games each, from docs/videos/<agent>/<game>.webp with the full clip beside it."""
    out = ["|  | " + " | ".join(("太空射击", "赛车", "路口指挥", "桌球") if zh else GAMES) + " |", "|---|" + "---|" * 4]
    rows = [(p.stem[11:], json.loads(p.read_text(encoding="utf-8"))) for p in (ROOT / "results").glob("*.json")]
    clip = lambda slug, g: f"docs/videos/{slug}/{g.lower().replace(' ', '-')}"
    filmed = {slug: any((ROOT / (clip(slug, g) + ".webp")).exists() for g in GAMES) for slug, _ in rows}
    for slug, d in sorted(rows, key=lambda r: -r[1]["run"]["score"]):
        if not filmed[slug] and any(filmed[s] for s, e in rows if e["agent"] == d["agent"]):
            continue  # the same agent has clips from another run
        played, cells = {q["game"]: q["state"] != "none" for q in d["run"]["levels"]}, []
        for g in GAMES:
            f = clip(slug, g)
            if (ROOT / (f + ".webp")).exists(): cells.append(f'<a href="{f}.mp4"><img src="{f}.webp" width="210" alt="{g}"></a>')
            elif not played[g]: cells.append("没有打到" if zh else "Not reached")
            else: cells.append("待录制" if zh else "To come")
        out.append(f"| **{d['name'].replace('|', '/')}** | " + " | ".join(cells) + " |")
    return "\n".join(out)


if __name__ == "__main__":
    out = ROOT / "index.html"
    if "--check" in sys.argv:
        if without_results(out.read_text(encoding="utf-8")) != without_results(page()):
            sys.exit("index.html is out of date. Run: python3 build.py")
        print("index.html matches src/")
    else:
        out.write_text(page(), encoding="utf-8")
        for name, zh in (("README.md", False), ("README.zh-CN.md", True)):
            p = ROOT / name
            text = p.read_text(encoding="utf-8")
            for mark, body in (("results", table(zh)), ("videos", videos(zh))):
                a, b = f"<!-- {mark}:start -->", f"<!-- {mark}:end -->"
                text = text[:text.index(a) + len(a)] + "\n" + body + "\n" + text[text.index(b):]
            p.write_text(text, encoding="utf-8")
        print("wrote", out)
