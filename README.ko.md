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
<a href="README.zh-TW.md">繁體中文</a> ·
<a href="README.ja.md">日本語</a> ·
<b>한국어</b> ·
<a href="README.es.md">Español</a> ·
<a href="README.fr.md">Français</a> ·
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>프롬프트는 그만. 이제 루프를 돌리세요.</b><br/>
<sub>지속적인 미션을 향해 Claude Code를 구동하는 자율 루프 데몬 — 당신이 멈추기 전까지 계속 돕니다.<br/>API 키가 필요 없습니다 — 기존 Claude Code 구독으로 동작합니다.</sub></p>

</div>

---

> Anthropic의 Claude Code 책임자 Boris Cherny가 프롬프트에서 자율 에이전트 루프로의 전환에 대해 (2026년 6월):
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— 널리 공유됨, 2026년 6월 ([The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)). 커뮤니티에서는 이를 "루프 엔지니어링(loop engineering)"이라 부른다.</sub>

**Looming**은 *"좋아, 그래서 그 루프를 실제로 어떻게 작성하지?"*라는 질문에 대한 작고 날카로운 답이다.

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 그냥 `/loop`, `/goal`, 또는 Ralph를 쓰면 안 되나요?

[Ralph 기법](https://github.com/ghuntley/how-to-ralph-wiggum) (`while :; do cat PROMPT.md | agent; done`)과 그 후속작들 — [snarktank/ralph](https://github.com/snarktank/ralph), 공식 `ralph-wiggum` 플러그인, 그리고 Claude Code에 내장된 `/loop` 및 `/goal` — 은 아이디어 자체를 증명했다. 하지만 이들은 **세션 범위에 묶여 있거나 일회성**이다. 터미널을 닫으면 루프는 사라지고, 할 일 목록을 다 비우면 멈추며, 이미 실패한 것으로부터 아무것도 학습하지 않는다.

Looming은 이들이 남긴 빈틈을 메운다:

| | `/loop` | `/goal` | Ralph (파일) | **Looming** |
|---|:--:|:--:|:--:|:--:|
| 터미널 종료 / 크래시 / 재부팅에도 살아남음 | ✗ | ✗ | ✗ | ✓ |
| 미션 · 백로그 · 저널을 일급(first-class) 상태로 취급 | ✗ | ✗ | ~ | ✓ |
| 자신의 실패로부터 학습 (백프레셔) | ✗ | ✗ | ~ | ✓ |
| 영속적이고 끊기지 않는 미션 | 인터벌 폴링 | 완료 시 중단 | 소진 시 중단 | 중단 전까지 ✓ |
| Anthropic API 키 필요 | ✗ | ✗ | ✗ | ✗ |

에이전트의 작업 파일뿐 아니라 **루프 러너 자체**가 지속된다.

## 📦 설치

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 빠른 시작

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

비용을 들이지 않고 프롬프트를 미리 확인하려면: `looming run --dry-run`. 상태를 확인하려면: `looming status`.

## ⚙️ 동작 방식

각 반복(iteration)은 **새로운** `claude -p`다 (상태는 컨텍스트 윈도우가 아니라 디스크에 저장된다 — Ralph의 핵심 통찰). Looming은:

1. **`.looming/`의 세 파일로부터 프롬프트를 엮는다**:
   - `mission.md` — 지속적인 헌장(charter) + **완료 정의(definition of done)** + 가드레일 (당신이 작성한다).
   - `backlog.json` — 상태(`todo` / `doing` / `done` / `blocked`)가 달린 우선순위 작업 큐.
   - `journal.ndjson` — 모든 반복의 이력을 추가만 하는(append-only) 기록으로, **학습과 실패**를 포함하며 다시 피드백되어 에이전트가 같은 실수를 반복하지 않게 한다.
2. **Claude를 헤드리스로 실행한다** (`claude -p --output-format json`). 구조화된 결과, 세션 id, 비용을 캡처한다.
3. **리포트를 다시 읽어들인다.** Claude는 매 턴을 Looming이 파싱하는 펜스 블록으로 끝내고, 이를 통해 백로그와 저널을 업데이트한다:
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
4. **계속 진행한다** — 우선순위를 재조정하고, 속도 제한(rate limit)에서는 백오프하며, 반복된 실패 후에는 서킷 브레이커를 작동시키고, 미션의 *완료 정의*가 객관적으로 충족되거나 당신이 중단할 때 깔끔하게 멈춘다.

## 🌙 무인 실행 (밤새)

Looming은 지속적인 상태를 유지하고 중단된 지점부터 재개하므로, 재부팅에도 살아남도록 프로세스 관리자(supervisor) 아래에 두자:

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

바로 쓸 수 있는 설정은 [`supervisor/`](./supervisor)에 있다.

## 🛡️ 안전

자율 루프는 **무인으로** 실행되며 실제 동작을 수행한다. 그에 걸맞게 다루자:

- `reset`할 수 있는 **git 저장소 안에서 실행하라** — 가급적 새 worktree나 샌드박스가 좋다.
- **`mission.md`에 가드레일을 작성하라** ("never force-push", "no destructive ops without a commit"). 이는 모든 프롬프트에 포함된다.
- 예산에 상한을 두어 밤새 도는 루프가 폭주하지 않게 하라: **`--max-cost`**(누적 총액) 및/또는 **`--max-daily-cost`** / **`--max-daily-tokens`**(일일, 로컬 자정에 초기화, 재시작에도 유지). 2026년 6월부터 Anthropic이 `claude -p` / Agent SDK 사용량을 별도의 종량제 credit으로 청구하므로 일일 상한이 더 중요하다 — 그 credit을 소진하기 전에 폭주하는 루프를 멈춘다.
- `--dangerously-skip-permissions`는 루프를 진정한 손 떼기(hands-off) 상태로 만든다 — 신뢰할 수 있는 격리된 환경에서만 사용하라. 이 옵션 없이는 루프가 허용되지 않은 첫 번째 도구에서 멈춘다. 대신 `--allowed-tools`로 미리 승인하라.

## 🎛️ 옵션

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

## 🗺️ 로드맵

- 진정한 OS 서비스 설치 (systemd / launchd / Windows Service용 `looming daemon install`)
- git worktree 위에서 여러 루프를 병렬 실행 (Cherny의 "수십 개의 에이전트")
- Claude Code 외의 교체 가능한 백엔드 (Codex, Gemini CLI)
- 저널 + 실시간 비용을 위한 웹 대시보드
- 반복 사이의 자동 백로그 정리 (중복 제거, 우선순위 재조정)

## 🙏 크레딧

Geoffrey Huntley의 [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) 기법과 Ryan Carson의 [snarktank/ralph](https://github.com/snarktank/ralph)의 어깨 위에 서 있으며, Boris Cherny의 "루프를 작성하라(write loops)"는 아이디어에서 틀을 잡았다. Looming의 기여는 루프를 일회성 셸 루프가 아니라 **지속적이고, 영속적이며, 스스로 학습하는 데몬**으로 만든 데 있다.

## 📄 라이선스

MIT © 2026 Harry Xin
