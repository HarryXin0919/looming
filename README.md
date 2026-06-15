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
<b>English</b> ·
<a href="README.zh-CN.md">简体中文</a> ·
<a href="README.zh-TW.md">繁體中文</a> ·
<a href="README.ja.md">日本語</a> ·
<a href="README.ko.md">한국어</a> ·
<a href="README.es.md">Español</a> ·
<a href="README.fr.md">Français</a> ·
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>Stop prompting. Start looping.</b><br/>
<sub>An autonomous-loop daemon that drives Claude Code against a durable mission — until you interrupt it.<br/>No API key — it runs on your existing Claude Code subscription.</sub></p>

</div>

---

> Boris Cherny, head of Claude Code at Anthropic, on the shift from prompting to autonomous agent loops (June 2026):
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— widely shared, June 2026 ([The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)). The community calls it "loop engineering."</sub>

**Looming** is a small, sharp answer to *"okay, so how do I actually write the loop?"*

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 Why not just `/loop`, `/goal`, or Ralph?

The [Ralph technique](https://github.com/ghuntley/how-to-ralph-wiggum) (`while :; do cat PROMPT.md | agent; done`) and its descendants — [snarktank/ralph](https://github.com/snarktank/ralph), the official `ralph-wiggum` plugin, and Claude Code's built-in `/loop` & `/goal` — proved the idea. But they're **session-scoped or one-shot**: close the terminal and the loop is gone; drain the to-do list and it stops; nothing learns from what already failed.

Looming occupies the gap they left:

| | `/loop` | `/goal` | Ralph (files) | **Looming** |
|---|:--:|:--:|:--:|:--:|
| Survives terminal / crash / reboot | ✗ | ✗ | ✗ | ✓ |
| Mission · backlog · journal as first-class state | ✗ | ✗ | ~ | ✓ |
| Learns from its own failures (backpressure) | ✗ | ✗ | ~ | ✓ |
| Perpetual, evergreen mission | interval poll | stops when done | stops when drained | ✓ until interrupted |
| Needs an Anthropic API key | ✗ | ✗ | ✗ | ✗ |

The **loop-runner itself** persists — not just the agent's working files.

## 📦 Install

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 Quickstart

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

Preview the prompt without spending anything: `looming run --dry-run`. Check on it: `looming status`.

> 🎥 Want the demo GIF at the top? Run `vhs demo.tape` — it records a real `--dry-run` into `assets/demo.gif` (no model call, costs nothing), then drop it into the header.

## ⚙️ How it works

Each iteration is a **fresh** `claude -p` (state lives on disk, not in the context window — the core Ralph insight). Looming:

1. **Weaves a prompt** from three files in `.looming/`:
   - `mission.md` — the durable charter + **definition of done** + guardrails (you write this).
   - `backlog.json` — a prioritized task queue with status (`todo` / `doing` / `done` / `blocked`).
   - `journal.ndjson` — append-only history of every iteration, including **learnings and failures**, fed back so the agent doesn't repeat mistakes.
2. **Runs Claude headless** (`claude -p --output-format json`), capturing the structured result, session id and cost.
3. **Reads back a report.** Claude ends each turn with a fenced block Looming parses to update the backlog and journal:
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
4. **Continues** — reprioritizing, backing off on rate limits, tripping a circuit breaker after repeated failures, and stopping cleanly when the mission's *definition of done* is objectively met or when you interrupt.

## 🌙 Running unattended (overnight)

Looming keeps durable state and resumes where it left off, so put it under a process supervisor to survive reboots:

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

Ready-made configs in [`supervisor/`](./supervisor).

## 🛡️ Safety

An autonomous loop runs **unattended** and takes real actions. Treat it accordingly:

- **Run inside a git repo** you can `reset` — ideally a fresh worktree or sandbox.
- **Write guardrails in `mission.md`** ("never force-push", "no destructive ops without a commit"). They go into every prompt.
- Always cap the budget so an overnight loop can't run away: **`--max-cost`** (lifetime total) and/or **`--max-daily-cost`** / **`--max-daily-tokens`** (per-day, auto-reset at local midnight, survive restarts). Daily caps matter more now that Anthropic meters `claude -p` / Agent-SDK usage on a separate credit at API rates (June 2026) — a per-day ceiling stops a runaway loop before it drains that credit.
- `--dangerously-skip-permissions` makes it truly hands-off — use it only in a contained environment you trust. Without it, the loop blocks on the first un-allowed tool; pre-approve with `--allowed-tools` instead.

## 🎛️ Options

```
looming run [options]
  -d, --dir <path>                  working directory (default: cwd)
  -m, --model <id>                  model id (e.g. claude-opus-4-8, claude-sonnet-4-6)
      --permission-mode <mode>      acceptEdits | dontAsk | plan | bypassPermissions  (default acceptEdits)
      --allowed-tools <list>        pre-approve tools, e.g. "Read,Edit,Bash(git commit *)"
      --dangerously-skip-permissions   no permission prompts (sandbox only)
      --delay <sec>                 pause between iterations (default 5)
      --max-iterations <n>          stop after n iterations (0 = unlimited)
      --max-cost <usd>              stop after $usd total, lifetime (0 = unlimited)
      --max-daily-cost <usd>        pause when today's spend hits $usd (resets at local midnight; 0 = unlimited)
      --max-daily-tokens <n>        pause when today's tokens hit n (resets at local midnight; 0 = unlimited)
      --continue-session            reuse one Claude session instead of fresh each loop
      --dry-run                     print the prompt and exit (no Claude call)

looming init | status | stop
```

## 🗺️ Roadmap

- True OS-service install (`looming daemon install` for systemd / launchd / Windows Service)
- Multiple parallel loops over git worktrees (Cherny's "dozens of agents")
- Pluggable backends beyond Claude Code (Codex, Gemini CLI)
- Web dashboard for the journal + live cost
- Automatic backlog grooming (dedupe, re-prioritize) between iterations

## 🙏 Credits

Stands on the shoulders of Geoffrey Huntley's [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) technique and Ryan Carson's [snarktank/ralph](https://github.com/snarktank/ralph); framed by Boris Cherny's "write loops" idea. Looming's contribution is making the loop a **durable, perpetual, self-learning daemon** rather than a one-shot shell loop.

## 📄 License

MIT © 2026 Harry Xin
