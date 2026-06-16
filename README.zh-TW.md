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
<a href="README.zh-CN.md">简体中文</a> ·
<b>繁體中文</b> ·
<a href="README.ja.md">日本語</a> ·
<a href="README.ko.md">한국어</a> ·
<a href="README.es.md">Español</a> ·
<a href="README.fr.md">Français</a> ·
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>別再寫提示了，開始跑迴圈吧。</b><br/>
<sub>一個自主迴圈守護行程，驅動 Claude Code 持續推進一項長期任務——直到你親手中斷它。<br/>無需 API key——它直接跑在你現有的 Claude Code 訂閱方案上。</sub></p>

</div>

---

> Boris Cherny，Anthropic 的 Claude Code 負責人，談從「寫提示」轉向「自主代理迴圈」的轉變（2026 年 6 月）：
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— 廣為流傳，2026 年 6 月（[The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)）。社群稱之為「loop engineering（迴圈工程）」。</sub>

**Looming** 是對「好，那我到底該怎麼把這個迴圈寫出來？」這個問題給出的一個小巧而鋒利的答案。

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 為什麼不直接用 `/loop`、`/goal` 或 Ralph？

[Ralph 技巧](https://github.com/ghuntley/how-to-ralph-wiggum)（`while :; do cat PROMPT.md | agent; done`）及其衍生作品——[snarktank/ralph](https://github.com/snarktank/ralph)、官方的 `ralph-wiggum` 外掛，以及 Claude Code 內建的 `/loop` 與 `/goal`——都驗證了這個想法。但它們都**侷限於單一工作階段或只跑一次**：關掉終端機，迴圈就沒了；待辦清單清空，它就停了；沒有任何機制會從先前的失敗中學到東西。

Looming 填補的正是它們留下的這道空缺：

| | `/loop` | `/goal` | Ralph（檔案式） | **Looming** |
|---|:--:|:--:|:--:|:--:|
| 能撐過終端機關閉／當機／重開機 | ✗ | ✗ | ✗ | ✓ |
| 將任務（mission）· 待辦（backlog）· 日誌（journal）視為第一級狀態 | ✗ | ✗ | ~ | ✓ |
| 從自身的失敗中學習（背壓機制） | ✗ | ✗ | ~ | ✓ |
| 持續不歇、常駐長青的任務 | 間隔輪詢 | 完成即停 | 清空即停 | ✓ 直到被中斷 |
| 需要 Anthropic API key | ✗ | ✗ | ✗ | ✗ |

持續存活的是**迴圈執行器本身**——而不只是代理的工作檔案。

## 📦 安裝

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

想預覽提示卻不花一毛錢：`looming run --dry-run`。想查看它的狀態：`looming status`。

## ⚙️ 運作原理

每一次迭代都是一個**全新**的 `claude -p`（狀態存在磁碟上，而非脈絡視窗裡——這正是 Ralph 的核心洞見）。Looming 會：

1. **編織出一段提示**，素材來自 `.looming/` 中的三個檔案：
   - `mission.md` — 長期的章程 + **完成定義（definition of done）** + 護欄（由你來寫）。
   - `backlog.json` — 一個帶狀態的優先序任務佇列（`todo` / `doing` / `done` / `blocked`）。
   - `journal.ndjson` — 僅可追加的歷史記錄，涵蓋每一次迭代，包含**學到的經驗與失敗**，會被回饋給代理，讓它不再重蹈覆轍。
2. **以無頭模式執行 Claude**（`claude -p --output-format json`），擷取結構化結果、工作階段 id 與成本。
3. **讀回一份報告。** Claude 在每一輪結束時會給出一段圍欄程式碼區塊，Looming 會解析它來更新待辦與日誌：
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
4. **繼續推進**——重新排定優先序、遇到速率限制時退避、在反覆失敗後觸發斷路器，並在任務的*完成定義*被客觀滿足、或被你中斷時，乾淨俐落地停下來。

## 🌙 無人值守執行（過夜跑）

Looming 會保留持久狀態，並從上次中斷處接著跑，所以把它放到行程監管器（process supervisor）底下，讓它能撐過重開機：

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

現成的設定檔放在 [`supervisor/`](./supervisor)。

## 🛡️ 安全

一個自主迴圈會在**無人值守**的情況下運行，並執行真實的操作。請以相應的審慎態度對待它：

- **在一個你能 `reset` 的 git 倉庫裡運行**——最好是一個全新的 worktree 或沙箱。
- **把護欄寫進 `mission.md`**（「絕不 force-push」、「未提交前不做破壞性操作」）。它們會被放進每一段提示裡。
- 務必為預算設上限，免得過夜迴圈失控燒錢：**`--max-cost`**（累計總額）和/或 **`--max-daily-cost`** / **`--max-daily-tokens`**（每日，本地午夜自動重置、跨重啟保留）。自 2026 年 6 月 Anthropic 把 `claude -p` / Agent SDK 用量改成單獨按量計費的 credit 後，每日上限尤其重要——能在燒光那份 credit 前先把暴衝的迴圈停下。
- `--dangerously-skip-permissions` 會讓它真正做到完全放手——只在你信任的封閉環境裡使用。不加這個旗標的話，迴圈會在第一個未被允許的工具上卡住；改用 `--allowed-tools` 來預先核准。

## 🎛️ 選項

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

## 🗺️ 藍圖

- 真正的作業系統服務安裝（`looming daemon install`，對應 systemd / launchd / Windows Service）
- 跨多個 git worktree 的多迴圈並行（Cherny 所說的「數十個代理」）
- 可插拔的後端，不限於 Claude Code（Codex、Gemini CLI）
- 提供日誌與即時成本的網頁儀表板
- 迭代之間自動整理待辦（去重、重新排序優先級）

## 🙏 致謝

站在 Geoffrey Huntley 的 [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) 技巧與 Ryan Carson 的 [snarktank/ralph](https://github.com/snarktank/ralph) 的肩膀之上；並由 Boris Cherny 的「write loops（寫迴圈）」理念所啟發成形。Looming 的貢獻，在於把這個迴圈打造成一個**持久、不歇、能自我學習的守護行程**，而不只是一個跑一次的 shell 迴圈。

## 📄 授權條款

MIT © 2026 Harry Xin
