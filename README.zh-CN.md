<div align="center">

<img src="assets/banner.svg" alt="Looming" width="680">

<p>
<a href="https://www.npmjs.com/package/looming"><img src="https://img.shields.io/npm/v/looming?color=818cf8&label=npm" alt="npm"></a>
<a href="https://github.com/HarryXin0919/looming/actions/workflows/ci.yml"><img src="https://github.com/HarryXin0919/looming/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
<a href="https://github.com/HarryXin0919/looming/stargazers"><img src="https://img.shields.io/github/stars/HarryXin0919/looming?color=818cf8&label=stars" alt="GitHub stars"></a>
<img src="https://img.shields.io/badge/node-%E2%89%A518-818cf8" alt="node >=18">
<img src="https://img.shields.io/badge/license-MIT-c084fc" alt="MIT">
<img src="https://img.shields.io/badge/built%20for-Claude%20Code-d97757" alt="Built for Claude Code">
<img src="https://img.shields.io/badge/PRs-welcome-22c55e" alt="PRs welcome">
</p>

<p>
<a href="README.md">English</a> ·
<b>简体中文</b> ·
<a href="README.zh-TW.md">繁體中文</a> ·
<a href="README.ja.md">日本語</a> ·
<a href="README.ko.md">한국어</a> ·
<a href="README.es.md">Español</a> ·
<a href="README.fr.md">Français</a> ·
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>别再写提示词了，开始跑循环吧。</b><br/>
<sub>一个自主循环守护进程，驱动 Claude Code 朝着一份持久化的使命持续工作——直到你叫停为止。<br/>无需 API key——它直接跑在你现有的 Claude Code 订阅上。</sub></p>

</div>

---

> Anthropic 旗下 Claude Code 负责人 Boris Cherny，谈从写提示词到自主智能体循环的转变（2026 年 6 月）：
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— 广为流传，2026 年 6 月（[The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)）。社区把它称为 "loop engineering"（循环工程）。</sub>

**Looming** 正是对*"好吧，那我到底该怎么把这个循环写出来？"*这个问题一个小而锋利的回答。

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 为什么不直接用 `/loop`、`/goal` 或者 Ralph？

[Ralph 技巧](https://github.com/ghuntley/how-to-ralph-wiggum)（`while :; do cat PROMPT.md | agent; done`）以及它的各路衍生方案——[snarktank/ralph](https://github.com/snarktank/ralph)、官方的 `ralph-wiggum` 插件，还有 Claude Code 内置的 `/loop` 和 `/goal`——都验证了这个思路。但它们都是**会话范围内或一次性的**：关掉终端，循环就没了；待办清单清空，循环就停了；之前失败过的东西，谁也没从中学到教训。

Looming 填补的正是它们留下的空白：

| | `/loop` | `/goal` | Ralph（文件） | **Looming** |
|---|:--:|:--:|:--:|:--:|
| 能扛过关终端 / 崩溃 / 重启 | ✗ | ✗ | ✗ | ✓ |
| 把使命 · backlog · journal 当作一等公民状态 | ✗ | ✗ | ~ | ✓ |
| 从自身的失败中学习（反压机制） | ✗ | ✗ | ~ | ✓ |
| 永续、常青的使命 | 按间隔轮询 | 完成即停 | 清空即停 | ✓ 直到被打断 |
| 需要 Anthropic API key | ✗ | ✗ | ✗ | ✗ |

持久化的是**循环执行器本身**——而不仅仅是智能体的工作文件。

## 📦 安装

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 快速上手

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

想先预览提示词、又不花一分钱：`looming run --dry-run`。想看看它跑得怎么样：`looming status`。

## ⚙️ 工作原理

每一次迭代都是一个**全新的** `claude -p`（状态存在磁盘上，而不在上下文窗口里——这正是 Ralph 的核心洞见）。Looming 会：

1. **编织出一条提示词**，素材来自 `.looming/` 里的三个文件：
   - `mission.md` —— 持久的章程 + **完成的定义（definition of done）** + 护栏（这部分由你来写）。
   - `backlog.json` —— 一个带状态的优先级任务队列（`todo` / `doing` / `done` / `blocked`）。
   - `journal.ndjson` —— 仅追加的历史记录，记下每一次迭代，包括**经验与失败**，再回喂给智能体，让它不再重蹈覆辙。
2. **以无头模式运行 Claude**（`claude -p --output-format json`），捕获结构化结果、session id 和花费。
3. **读回一份报告。** Claude 在每一轮结束时输出一个围栏代码块，Looming 解析它来更新 backlog 和 journal：
   ```looming
   {
     "summary": "what this iteration did",
     "taskUpdates": [{ "id": "t_…", "status": "done" }],
     "newTasks": [{ "title": "discovered work", "priority": 3 }],
     "learnings": ["gotcha for next time"],
     "missionComplete": false,
     "blocked": false
   }
   ```
4. **继续推进** —— 重新排定优先级，遇到限流时退避，多次失败后触发熔断器，并在使命的*完成定义*被客观满足时、或在你出手打断时干净利落地停下。

## 🌙 无人值守运行（通宵跑）

Looming 会保留持久状态、从上次中断处接着干，所以把它交给一个进程守护工具来管，这样它就能扛过重启：

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

现成的配置见 [`supervisor/`](./supervisor)。

## 🛡️ 安全

一个自主循环是在**无人值守**的情况下运行的，而且会采取真实的操作。请相应地对待它：

- **在一个你能 `reset` 的 git 仓库里运行** —— 最好是一个全新的 worktree 或沙箱。
- **把护栏写进 `mission.md`**（"绝不 force-push"、"未先提交就不做破坏性操作"）。它们会进入每一条提示词。
- 务必给预算设上限，免得通宵循环失控烧钱：**`--max-cost`**（累计总额）和/或 **`--max-daily-cost`** / **`--max-daily-tokens`**（每日，本地零点自动重置、跨重启保留）。自 2026 年 6 月 Anthropic 把 `claude -p` / Agent SDK 用量挪到单独按量计费的 credit 后，每日上限尤为重要——它能在烧光那份 credit 前先把跑飞的循环停住。
- `--dangerously-skip-permissions` 能让它真正做到完全放手——只在你信任的受控环境里使用。不加这个参数时，循环会在第一个未被许可的工具处卡住；请改用 `--allowed-tools` 预先授权。

## 🎛️ 选项

```
looming run [options]
  -d, --dir <path>                  working directory (default: cwd)
  -m, --model <id>                  model id (e.g. claude-opus-4-8, claude-sonnet-4-6)
      --permission-mode <mode>      acceptEdits | dontAsk | plan | bypassPermissions  (default acceptEdits)
      --allowed-tools <list>        pre-approve tools, e.g. "Read,Edit,Bash(git commit *)"
      --dangerously-skip-permissions   no permission prompts (sandbox only)
      --delay <sec>                 pause between iterations (default 5)
      --max-iterations <n>          stop after n iterations (0 = unlimited)
      --max-cost <usd>              stop after $usd total (0 = unlimited)
      --max-daily-cost <usd>        pause when today's spend hits $usd (resets at local midnight; 0 = unlimited)
      --max-daily-tokens <n>        pause when today's tokens hit n (resets at local midnight; 0 = unlimited)
      --continue-session            reuse one Claude session instead of fresh each loop
      --dry-run                     print the prompt and exit (no Claude call)

looming init | status | stop
```

## 🗺️ 路线图

- 真正的操作系统服务安装（`looming daemon install`，支持 systemd / launchd / Windows Service）
- 在多个 git worktree 上并行跑多个循环（即 Cherny 所说的"数十个智能体"）
- 可插拔的后端，不止 Claude Code（Codex、Gemini CLI）
- 用于查看 journal + 实时花费的 Web 仪表盘
- 迭代之间自动整理 backlog（去重、重新排优先级）

## 🙏 致谢

本项目站在 Geoffrey Huntley 的 [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) 技巧和 Ryan Carson 的 [snarktank/ralph](https://github.com/snarktank/ralph) 的肩膀上，并由 Boris Cherny "write loops（写循环）" 的理念串联成形。Looming 的贡献，在于把循环做成了一个**持久、永续、自我学习的守护进程**，而不是一个一次性的 shell 循环。

## 📄 许可证

MIT © 2026 Harry Xin
