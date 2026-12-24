"""Turn a recorded clip into one of the README's videos (needs ffmpeg and pillow).

python3 tool/clip.py <agent> win|lose|lose2 <clip>

Each agent has one win and one loss. An agent that never won has two losses, lose and lose2. The clip keeps the name the page gave it, such as game-bench-pool.mp4. It becomes
docs/videos/<agent>/win-pool.mp4, the whole game, and win-pool.webp, a silent loop of its last seconds with a play
button. It replaces the agent's earlier win or loss. Nothing is sped up. Run python3 build.py afterwards.
"""
import pathlib, re, subprocess, sys

from PIL import Image, ImageDraw

ROOT, LOOP, W, H = pathlib.Path(__file__).resolve().parent.parent, 9, 440, 264
agent, kind, f = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
assert kind in ("win", "lose", "lose2"), "say win, lose or lose2"
out = ROOT / "docs/videos" / agent.lower().replace(" ", "-"); out.mkdir(parents=True, exist_ok=True)
name = kind + "-" + re.sub(r"^game-bench-|( \(\d+\))?\.\w+$", "", f.name); mp4 = out / (name + ".mp4")
for old in out.glob(kind + "-*"): old.unlink()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f, "-an", "-vf", "fps=30,scale=1000:-2", "-c:v", "libx264", "-crf", "27", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4], check=True)
raw = subprocess.run(["ffmpeg", "-v", "error", "-sseof", str(-LOOP), "-i", mp4, "-vf", f"fps=12,scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], check=True, stdout=subprocess.PIPE).stdout

big = lambda size, draw: (lambda im: (draw(ImageDraw.Draw(im)), im.resize(size, Image.LANCZOS))[1])(Image.new("RGBA", (size[0] * 4, size[1] * 4)))
mask = big((W, H), lambda d: d.rounded_rectangle((0, 0, W * 4 - 1, H * 4 - 1), 72, fill="white")).getchannel("A")
play = big((84, 84), lambda d: (d.ellipse((4, 4, 331, 331), fill=(13, 18, 51, 190), outline="white", width=16), d.polygon([(132, 100), (132, 236), (244, 168)], fill="white")))
frames = []
for i in range(0, len(raw), W * H * 3):
    im = Image.frombytes("RGB", (W, H), raw[i:i + W * H * 3]).convert("RGBA"); im.alpha_composite(play, ((W - 84) // 2, (H - 84) // 2)); im.putalpha(mask)
    page = Image.new("RGBA", (W + 10, H + 10)); page.paste(im, (5, 5)); frames.append(page)
webp = out / (name + ".webp")
frames[0].save(webp, save_all=True, append_images=frames[1:], duration=1000 // 12, loop=0, quality=60, method=4)
print(name, *(f"{p.stat().st_size // 1024} KB" for p in (mp4, webp)))
