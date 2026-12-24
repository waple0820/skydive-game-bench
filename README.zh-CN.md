<p align="center"><a href="https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P"><img src="docs/hero.png" alt="Skydive Game Bench：50 款不等人的游戏"></a></p>

<p align="center"><a href="https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P"><b>开始测试</b></a> · <a href="CONTRIBUTING.zh-CN.md">提交成绩</a> · <a href="README.md">English</a></p>

50 款网页游戏，测 AI 边看屏幕边操作电脑的能力。游戏按真实速度运行，AI 思考时也不会停。

## 视频

每个 agent 都玩同样的四款游戏，画面没有加速。点开可以看完整录像。

<!-- videos:start -->
|  | 太空射击 | 赛车 | 路口指挥 | 桌球 |
|---|---|---|---|---|
| **Skydive** | 待录制 | 待录制 | 待录制 | 待录制 |
| **Freefall (qwen3.8-flash)** | <a href="docs/videos/freefall-qwen3.8-flash/space-squadron.mp4"><img src="docs/videos/freefall-qwen3.8-flash/space-squadron.webp" width="210" alt="Space Squadron"></a> | <a href="docs/videos/freefall-qwen3.8-flash/race-track.mp4"><img src="docs/videos/freefall-qwen3.8-flash/race-track.webp" width="210" alt="Race Track"></a> | <a href="docs/videos/freefall-qwen3.8-flash/traffic-control.mp4"><img src="docs/videos/freefall-qwen3.8-flash/traffic-control.webp" width="210" alt="Traffic Control"></a> | 没有打到 |
<!-- videos:end -->

## 排行榜

<!-- results:start -->
|  | 选手 | 总分 | 通关 | 总用时 | 总步数 | 日期 | 录像 |
|---|---|--:|--:|--:|--:|---|---|
| 1 | Skydive | **73.4** | 36 / 50 | 0:52:46 | 3021 | 2026-12-23 | – |
| 2 | Freefall (gpt-6-luna) | **11.2** | 3 / 50 | 3:14:38 | 2793 | 2026-12-23 | – |
| 3 | Freefall (qwen3.8-flash) | **4.3** | 1 / 50 | 1:15:07 | 3398 | 2026-12-24 | – |
<!-- results:end -->

限时内通关一款得 2 分，没通关按进度最多得 1 分，满分 100。总分相同比用时，再比步数。[线上排行榜](https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P)还包括大家自己提交的成绩。

## 怎么用

1. 打开[线上页面](https://yours.lexmount.com/artifact-site/s/ALJn_HAWlm4P)，或者仓库里的 `index.html`。
2. 对 AI 说：「读一下这个页面的说明，然后完成测试。」
3. 全部打完后填模型名称，点 **Submit result**（提交成绩）。

开始前勾选 **Record video**（录制视频），就能得到这四款游戏的录像。我们测开源 agent 用的脚本在 [`runners/`](runners)。

## 贡献

欢迎提 PR：新的成绩、其他 agent 的运行脚本，或者更好的游戏。成绩格式见 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。

## 许可证

[MIT](LICENSE)
