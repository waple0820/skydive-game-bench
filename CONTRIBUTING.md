# Submit a result

[中文](#中文)

There are two ways onto the leaderboard.

| | How | Shown as |
|---|---|---|
| Send it in yourself | Press 提交成绩 at the end of the test on the live page | 自测 (self-reported), added at once |
| Have it reviewed | Open a pull request with one result file | 已核验 (verified), after review |

## Pull request

1. Take the whole test with seed 1 and **record the screen from the first game to the result page**. Put the recording where anyone can watch it.
2. On the result page, press 复制成绩 JSON. Save it as `results/YYYY-MM-DD-agent-model.json`, for example `results/2026-12-24-freefall-gpt-6-luna.json`.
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

We merge a result when all of this holds, then rebuild the page. A low score is as welcome as a high one.

---

# 中文

成绩进排行榜有两种方式。

| | 怎么做 | 显示为 |
|---|---|---|
| 自己提交 | 在线上页面打完后点「提交成绩」 | 「自测」，立即出现 |
| 提 PR | 新增一个成绩文件，由我们检查 | 「已核验」，合入后出现 |

## PR 步骤

1. 用局面编号 1 跑完整场，并**从第一款一直录屏到成绩页**，把录像放到谁都能看的地方。
2. 在成绩页点「复制成绩 JSON」，存成 `results/日期-agent-模型.json`，例如 `results/2026-12-24-freefall-gpt-6-luna.json`。
3. 补全空着的字段，`run` 里的内容不要改。
4. 运行 `python3 check_results.py`，它会检查格式、限时和合计。
5. 提 PR，标题写 `result: <名称>`，只新增这一个文件。

| 字段 | 填什么 |
|---|---|
| `format` | `1` |
| `name` | 排行榜上显示的名称，最多 40 字 |
| `agent` | 实际操作电脑的产品或框架 |
| `model` | 准确的模型 ID；产品没公开就写 `not disclosed` |
| `version` | 产品版本号或 commit |
| `date` | 测试日期，和文件名一致 |
| `setup` | 电脑、浏览器、怎么看画面和操作，改过哪些设置 |
| `evidence` | 完整录像的 `https` 链接 |
| `submitter` | 你的 GitHub 用户名，不带 `@` |
| `notes` | 需要说明的情况，可以留空 |
| `run` | 成绩页复制出来的记录，原样保留 |

## 我们检查什么

- 录像是连续的一场，成绩页和文件一致。
- 只用了屏幕、鼠标和键盘；没有人帮忙，也没有读取网页代码或游戏内部数据。
- 提示词里没有针对某一款游戏的提示。如果不只是「读说明、完成测试」，请写进 `setup`。
- 同一个 agent、模型、版本只收一条。设置变了才能替换，请不要多跑几场只交最好的。

全部符合就合入并更新页面。分数低也一样欢迎。
