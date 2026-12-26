"""Check result files before they join the leaderboard.

python3 check_results.py                 every file in results/
python3 check_results.py my-result.json  one file
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
OWNERS = {"waple0820"}  # their own runs may be added before the recording is public
TEXT = {"name": 40, "agent": 80, "model": 80, "version": 80, "date": 10, "setup": 400, "evidence": 300, "submitter": 39, "notes": 400}
NEEDED = ("name", "agent", "model", "version", "setup", "evidence")
RUN = {"seed", "score", "passed", "seconds", "steps", "miss", "levels"}
LEVEL = {"game", "state", "sec", "steps", "miss", "far"}


def limits():
    """The line-up and the time limit of each game, read from the page's own source."""
    src = (ROOT / "src/engine.js").read_text(encoding="utf-8")
    long = json.loads(re.search(r"var LONG = (\{.*?\});", src).group(1))
    out = [(g, int(sec)) for sec, games in re.findall(r'limit: (\d+), about: "[^"]*", games: "([^"]*)"', src) for g in games.split("|")]
    return {g: long.get(g, sec) for g, sec in out}


def number(v, whole=False):
    return isinstance(v, int if whole else (int, float)) and not isinstance(v, bool) and v >= 0


def check(path, games):
    bad = []
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}-[a-z0-9][a-z0-9.-]*\.json", path.name):
        bad.append("name the file YYYY-MM-DD-agent-model.json, in lower case")
    try:
        d = json.loads(path.read_text(encoding="utf-8"))
    except ValueError as e:
        return bad + [f"not valid JSON: {e}"]
    if not isinstance(d, dict) or set(d) != {"format", "run", *TEXT}:
        return bad + ["fields must be exactly: " + ", ".join(["format", *TEXT, "run"])]
    if d["format"] != 1:
        bad.append("format must be 1")
    for k, most in TEXT.items():
        if not isinstance(d[k], str) or len(d[k]) > most:
            bad.append(f"{k} must be text of at most {most} characters")
    if bad:
        return bad
    if d["submitter"] not in OWNERS:
        bad += [f"{k} is empty" for k in NEEDED if not d[k].strip()]
    if not d["name"].strip():
        bad.append("name is empty")
    if not re.fullmatch(r"[A-Za-z0-9-]+", d["submitter"]):
        bad.append("submitter must be your GitHub user name, without @")
    if d["evidence"] and not re.fullmatch(r"https://\S+", d["evidence"]):
        bad.append("evidence must be an https link to a recording of the whole run")
    if not path.name.startswith(d["date"] + "-"):
        bad.append("date must match the date in the file name")
    r = d["run"]
    if not isinstance(r, dict) or set(r) != RUN or not isinstance(r["levels"], list) or any(not isinstance(q, dict) or set(q) != LEVEL for q in r["levels"]):
        return bad + ["run is not a record copied from the result page"]
    if [q["game"] for q in r["levels"]] not in (list(games), list(games)[:50]):  # 50: from before the 3D games
        return bad + [f"run.levels must list the {len(games)} games in order"]
    if r["seed"] != 1:
        bad.append("run.seed must be 1, as the page writes it")
    for q in r["levels"]:
        w = q["game"]
        if q["state"] not in ("pass", "giveup", "timeout", "none") or not (number(q["sec"]) and number(q["far"]) and number(q["steps"], True) and number(q["miss"], True)):
            return bad + [f"{w}: not a valid record"]
        if q["sec"] > games[w]:
            bad.append(f"{w}: {q['sec']} s is over the {games[w]} s limit")
        if q["state"] == "timeout" and q["sec"] < games[w]:
            bad.append(f"{w}: timed out before the limit")
        if (q["state"] == "pass") != (q["far"] == 1) or q["far"] > 1:
            bad.append(f"{w}: far must be 1 for a pass and below 1 otherwise")
        if q["state"] == "none" and any(q[k] for k in ("sec", "steps", "miss", "far")):
            bad.append(f"{w}: not played, but has numbers")
    L = r["levels"]
    want = {"score": sum(2 if q["state"] == "pass" else q["far"] for q in L), "passed": sum(q["state"] == "pass" for q in L)}
    want |= {a: sum(q[b] for q in L) for a, b in (("seconds", "sec"), ("steps", "steps"), ("miss", "miss"))}
    for k, v in want.items():
        if not number(r[k]) or abs(r[k] - v) > .051:
            bad.append(f"run.{k} is {r[k]}, but the games add up to {round(v, 2)}")
    return bad


if __name__ == "__main__":
    games, failed = limits(), False
    assert len(games) == 65, "could not read the line-up from src/engine.js"
    for p in [pathlib.Path(a) for a in sys.argv[1:]] or sorted((ROOT / "results").glob("*")):
        bad = check(p, games)
        failed |= bool(bad)
        print(("FAIL " if bad else "ok   ") + p.name, *("  - " + b for b in bad), sep="\n")
    sys.exit(failed)
