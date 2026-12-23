"""Put src/ and results/ together into one page, index.html.

python3 build.py           write index.html and the results tables in the READMEs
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


if __name__ == "__main__":
    out = ROOT / "index.html"
    if "--check" in sys.argv:
        if without_results(out.read_text(encoding="utf-8")) != without_results(page()):
            sys.exit("index.html is out of date. Run: python3 build.py")
        print("index.html matches src/")
    else:
        out.write_text(page(), encoding="utf-8")
        for name, zh in (("README.md", False), ("README.zh-CN.md", True)):
            p, a, b = ROOT / name, "<!-- results:start -->", "<!-- results:end -->"
            text = p.read_text(encoding="utf-8")
            p.write_text(text[:text.index(a) + len(a)] + "\n" + table(zh) + "\n" + text[text.index(b):], encoding="utf-8")
        print("wrote", out)
