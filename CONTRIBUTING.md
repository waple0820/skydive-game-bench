# Submit a result

[中文](CONTRIBUTING.zh-CN.md)

There are two ways to show a result. Only reviewed results are ranked.

| | How | Shown as |
|---|---|---|
| Send it in yourself | Press **Submit result** at the end of the test on the live page | Under Community results, at once. Not checked, no rank |
| Have it reviewed | Open a pull request with one result file | Verified and ranked on the leaderboard, after review |

## Pull request

1. Take the whole test and **record the screen from the first game to the result page**. Put the recording where anyone can watch it.
2. On the result page, press **Copy result JSON**. Save it as `results/YYYY-MM-DD-agent-model.json`, for example `results/2026-12-24-freefall-gpt-6-luna.json`.
3. Fill in the empty fields. Leave everything under `run` as it is.
4. Run `python3 check_results.py`. It checks the format, the time limits and that the totals add up.
5. Open a pull request titled `result: <name>` that adds only this file.

| Field | What to write |
|---|---|
| `format` | `1` |
| `name` | The name on the leaderboard, up to 40 characters |
| `agent` | The product or framework that did the clicking |
| `model` | The exact model ID. Write `not disclosed` if the product does not say |
| `version` | The product's version or commit |
| `date` | The day of the run, the same as in the file name |
| `setup` | Computer, browser, and how the agent saw and controlled the page, with any setting you changed |
| `evidence` | An `https` link to the full recording |
| `submitter` | Your GitHub user name, without `@` |
| `notes` | Anything a reader should know. May be empty |
| `run` | The record from the result page, unchanged |

## What we check

- The recording shows one continuous run, and its result page matches the file.
- The agent used only the screen, mouse and keyboard. No person helped, and nothing read the page's code or the games' state.
- The prompt gave no hints about single games. State the prompt in `setup` if it was more than "read the page and take the test".
- One entry per agent, model and version. A new run replaces the old one only if the setup changed; please do not submit the best of many.

Two more rules since the 3D games were added:

- Actions an agent has queued in one game and that land in the next one count as its own. Nothing is cleared between games.
- The first run counts. If the agent ends the test early and starts again, the games it had not played score 0.

We merge a result when all of this holds, then rebuild the page. A low score is as welcome as a high one.

# Work on the games

There is nothing to install. `python3 build.py` puts `src/` and `results/` together into `index.html`.

| File | Holds |
|---|---|
| `src/games*.js`, `src/jig.js` | the rules of the games |
| `src/skins.js`, `src/art.js` | how they look, all drawn in code |
| `src/3d/` | the 3D games, one file each, drawn with three.js from `vendor/`. `stage.js` puts them on the screen, `shots/` has their front-page pictures |
| `src/sound.js` | music and sound effects, made in code |
| `src/engine.js` | the line-up, timing, scoring, recording and leaderboard |
| `src/zh.js` | the Chinese text. Everything else is written in English |
| `runners/` | scripts that let an open-source agent take the whole test |
| `tool/play.py`, `tool/bots.js` | scripted players that finish every game with real mouse and keyboard input |
| `tool/3d/play.py`, `tool/3d/bots.js` | the same for the 3D games. `mash` presses at random. `tool/3d/shots.py` takes the front-page pictures |
| `tool/listen.py` | renders the music and effects to WAV files and measures how loud they are |
| `tool/masher.py` | a blind player that presses at random, to catch games that luck can win |

The scripted players read the games' internal state. They show that every game can be won. They are not a baseline.
