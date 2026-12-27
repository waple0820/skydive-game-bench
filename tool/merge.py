"""Add the 15 3D games to a result from before they existed.

python3 tool/merge.py results/<old>.json <first.json of the new run> <date of the new run> > results/<new>.json

Games 1 to 50 are taken from the old file, games 51 to 65 from the new run. Setup and notes still have to be written by hand.
"""
import json, sys

old, new = json.load(open(sys.argv[1], encoding="utf-8")), json.load(open(sys.argv[2], encoding="utf-8"))
a, b = old["run"]["levels"], new["levels"]
assert len(a) == 50 and len(b) == 65 and new["seed"] == old["run"]["seed"] == 1
assert [q["game"] for q in a] == [q["game"] for q in b[:50]] and all(q["state"] == "none" for q in b[:50])
L = a + b[50:]; total = lambda k: sum(q[k] for q in L)
old["date"] = sys.argv[3]
old["run"] = {"seed": 1, "score": round(sum(2 if q["state"] == "pass" else q["far"] for q in L), 1), "passed": sum(q["state"] == "pass" for q in L), "seconds": round(total("sec"), 1), "steps": total("steps"), "miss": total("miss"), "levels": L}
print(json.dumps(old, ensure_ascii=False, indent=1))
