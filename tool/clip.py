"""Turn recorded clips into the README's videos (needs ffmpeg and pillow).

python3 tool/clip.py <agent> <clip> [clip ...]

<agent> is the name of the result file without its date. Clips keep the names the page gave them, such as
game-bench-pool.mp4. Each becomes docs/videos/<agent>/<game>.mp4, the whole game, and <game>.webp, a silent loop of
its last seconds for the table. Nothing is sped up.
"""
import pathlib, re, subprocess, sys

from PIL import Image

ROOT, LOOP = pathlib.Path(__file__).resolve().parent.parent, 9
out = ROOT / "docs/videos" / sys.argv[1]; out.mkdir(parents=True, exist_ok=True)
run = lambda *a: subprocess.run(["ffmpeg", "-y", "-v", "error", *map(str, a)], check=True)
for f in map(pathlib.Path, sys.argv[2:]):
    name = re.sub(r"^game-bench-|( \(\d+\))?\.\w+$", "", f.name); mp4 = out / (name + ".mp4")
    run("-i", f, "-an", "-vf", "fps=30,scale=1000:-2", "-c:v", "libx264", "-crf", 27, "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-sseof", str(-LOOP), "-i", mp4, "-vf", "fps=12,scale=420:252", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], check=True, stdout=subprocess.PIPE).stdout
    size = 420 * 252 * 3; frames = [Image.frombytes("RGB", (420, 252), raw[i:i + size]) for i in range(0, len(raw), size)]
    frames[0].save(out / (name + ".webp"), save_all=True, append_images=frames[1:], duration=1000 // 12, loop=0, quality=55, method=4)
    print(name, *(f"{p.stat().st_size // 1024} KB" for p in (mp4, out / (name + ".webp"))))
