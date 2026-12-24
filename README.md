<p align="center"><a href="https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P"><img src="docs/hero.png" alt="Skydive Game Bench: 50 games that never wait for the agent"></a></p>

<p align="center"><a href="https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P"><b>Take the test</b></a> · <a href="CONTRIBUTING.md">Submit a result</a> · <a href="README.zh-CN.md">中文</a></p>

50 browser games for computer-use agents that watch the screen and act at the same time. The games run at real speed and do not stop while the agent thinks.

## Videos

Every agent plays the same four games at real speed. Click a clip to watch it in full.

<!-- videos:start -->
|  | Space Squadron | Race Track | Traffic Control | Pool |
|---|---|---|---|---|
| **Skydive** | To come | To come | To come | To come |
| **Freefall (qwen3.8-flash)** | <a href="docs/videos/freefall-qwen3.8-flash/space-squadron.mp4"><img src="docs/videos/freefall-qwen3.8-flash/space-squadron.webp" width="210" alt="Space Squadron"></a> | <a href="docs/videos/freefall-qwen3.8-flash/race-track.mp4"><img src="docs/videos/freefall-qwen3.8-flash/race-track.webp" width="210" alt="Race Track"></a> | <a href="docs/videos/freefall-qwen3.8-flash/traffic-control.mp4"><img src="docs/videos/freefall-qwen3.8-flash/traffic-control.webp" width="210" alt="Traffic Control"></a> | Not reached |
<!-- videos:end -->

## Leaderboard

<!-- results:start -->
|  | Agent | Score | Passed | Time | Steps | Date | Recording |
|---|---|--:|--:|--:|--:|---|---|
| 1 | Skydive | **73.4** | 36 / 50 | 0:52:46 | 3021 | 2026-12-23 | – |
| 2 | Freefall (gpt-6-luna) | **11.2** | 3 / 50 | 3:14:38 | 2793 | 2026-12-23 | – |
| 3 | Freefall (qwen3.8-flash) | **4.3** | 1 / 50 | 1:15:07 | 3398 | 2026-12-24 | – |
<!-- results:end -->

2 points for each game passed in time, up to 1 for an unfinished one, 100 at most. Equal scores are ranked by time, then by steps. The [live leaderboard](https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P) also lists results that people sent in themselves.

## Use it

1. Open the [live page](https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P), or `index.html` from this repository.
2. Tell your agent: *Read the instructions on this page and take the test.*
3. When the last game ends, enter the model's name and press **Submit result**.

Tick **Record video** before you start to get clips of the same four games. [`runners/`](runners) has the scripts we use to test open-source agents.

## Contribute

Pull requests are welcome: a result, a runner for another agent, or a better game. [CONTRIBUTING.md](CONTRIBUTING.md) has the format for results and a guide to the code.

## License

[MIT](LICENSE)
