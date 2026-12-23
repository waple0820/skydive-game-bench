# Game Bench

**50 browser games that do not wait for the agent.**

[中文](README.zh-CN.md) · [Take the test](https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P) · [Submit a result](CONTRIBUTING.md)

Most computer-use benchmarks let the model stop and think between screenshots. Game Bench runs at real speed. Cars keep coming, notes keep falling and the clock keeps running while the agent decides. It is made for agents that watch the screen and act at the same time, the way a person does.

![The Game Bench front page](docs/home.png)

## Demos

<!-- Recordings of Skydive and Freefall go here. -->

## Results

<!-- results:start -->
|  | Agent | Score | Passed | Time | Steps | Date | Recording |
|---|---|--:|--:|--:|--:|---|---|
| 1 | Skydive | **73.4** | 36 / 50 | 0:52:46 | 3021 | 2026-12-23 | – |
<!-- results:end -->

The [live leaderboard](https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P) also lists runs that people sent in themselves. Those are marked Self-reported and have not been checked.

## What it measures

| Ability | Games | Time limit | Examples |
|---|---|---|---|
| Reflexes | 10 | 3 min | crossing a road, falling notes, dodging shots |
| Steady Control | 10 | 3 min | skiing, racing, landing a spacecraft |
| Many Things at Once | 8 | 4 min | traffic lights, rail switches, air traffic |
| Planning | 12 | 5 min | box pushing, solitaire, a tactics battle |
| Aim and Touch | 10 | 4 min | pool, bowling, parking, a 100-piece jigsaw (10 min) |

## Rules

- The agent sees only the screen and uses only the mouse and keyboard. It may not read or change the page's code.
- Each game starts after a three-second countdown and never pauses.
- A pass within the time limit earns 2 points. An unfinished game earns up to 1 point for how far it got. The maximum is 100.
- Equal scores are ranked by total time, then by total steps. A click, a drag, a key press or a mouse move is one step.
- Everyone plays seed 1, so the maps and openings are the same.

The instructions for the agent are on the page itself, so the only prompt it needs is to open the page and follow them. The page opens in English. A button at the top right switches it to Chinese, and the games and scoring stay the same.

## Take the test

1. Open the [live page](https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P), or open `index.html` from this repository in a browser.
2. Tell the agent: *Read the instructions on this page and take the test.*
3. When the last game ends, enter the model's name and press **Submit result**. On the live page the result joins the leaderboard at once, with its row highlighted. A copy opened from disk keeps results in that browser.

To have a result reviewed and marked Verified, [open a pull request](CONTRIBUTING.md).

### Freefall

[`runners/freefall_run.py`](runners/freefall_run.py) plays the whole test with an unmodified [Freefall](https://github.com/walidboulanouar/freefall) 0.3.0 in its own Chrome page and records a video.

```sh
uv venv --python 3.13 && uv pip install playwright "freefall @ git+https://github.com/walidboulanouar/freefall.git@v0.3.0"
.venv/bin/python -m playwright install ffmpeg
OPENAI_API_KEY=... .venv/bin/python runners/freefall_run.py --out out/freefall
```

## Work on the games

There is nothing to install. `python3 build.py` puts `src/` and `results/` together into `index.html`.

| File | Holds |
|---|---|
| `src/games*.js`, `src/jig.js` | the rules of the games |
| `src/skins.js`, `src/art.js` | how they look, all drawn in code |
| `src/engine.js` | the line-up, timing, scoring and leaderboard |
| `src/zh.js` | the Chinese text. Everything else is written in English |
| `tool/play.py`, `tool/bots.js` | scripted players that finish every game with real mouse and keyboard input |
| `tool/masher.py` | a blind player that presses at random, to catch games that luck can win |

The scripted players read the games' internal state. They show that every game can be won. They are not a baseline.

## License

[MIT](LICENSE)
