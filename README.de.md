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
<a href="README.ko.md">한국어</a> ·
<a href="README.es.md">Español</a> ·
<a href="README.fr.md">Français</a> ·
<b>Deutsch</b> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>Schluss mit Prompten. Fang an zu loopen.</b><br/>
<sub>Ein autonomer Loop-Daemon, der Claude Code gegen eine dauerhafte Mission antreibt — bis du ihn unterbrichst.<br/>Kein API-Key — er läuft über dein bestehendes Claude-Code-Abo.</sub></p>

</div>

---

> Boris Cherny, head of Claude Code at Anthropic, on the shift from prompting to autonomous agent loops (June 2026):
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— vielfach geteilt, Juni 2026 ([The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)). Die Community nennt es „Loop Engineering".</sub>

**Looming** ist eine kleine, präzise Antwort auf *„okay, wie schreibe ich den Loop denn nun konkret?"*

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 Warum nicht einfach `/loop`, `/goal` oder Ralph?

Die [Ralph-Technik](https://github.com/ghuntley/how-to-ralph-wiggum) (`while :; do cat PROMPT.md | agent; done`) und ihre Abkömmlinge — [snarktank/ralph](https://github.com/snarktank/ralph), das offizielle `ralph-wiggum`-Plugin sowie Claude Codes eingebaute Befehle `/loop` & `/goal` — haben die Idee bewiesen. Aber sie sind **sitzungsgebunden oder einmalig**: Schließt du das Terminal, ist der Loop weg; ist die To-do-Liste abgearbeitet, hört er auf; und nichts lernt aus dem, was bereits fehlgeschlagen ist.

Looming besetzt genau die Lücke, die sie offengelassen haben:

| | `/loop` | `/goal` | Ralph (Dateien) | **Looming** |
|---|:--:|:--:|:--:|:--:|
| Übersteht Terminal / Crash / Reboot | ✗ | ✗ | ✗ | ✓ |
| Mission · Backlog · Journal als erstklassiger State | ✗ | ✗ | ~ | ✓ |
| Lernt aus eigenen Fehlern (Backpressure) | ✗ | ✗ | ~ | ✓ |
| Dauerhafte, nie endende Mission | Intervall-Polling | stoppt bei Fertigstellung | stoppt bei Leerlauf | ✓ bis zur Unterbrechung |
| Benötigt einen Anthropic-API-Key | ✗ | ✗ | ✗ | ✗ |

Der **Loop-Runner selbst** bleibt erhalten — nicht nur die Arbeitsdateien des Agents.

## 📦 Installation

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 Schnellstart

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

Sieh dir den Prompt an, ohne etwas auszugeben: `looming run --dry-run`. Schau nach dem Rechten: `looming status`.

## ⚙️ Funktionsweise

Jede Iteration ist ein **frisches** `claude -p` (der State liegt auf der Festplatte, nicht im Kontextfenster — die zentrale Erkenntnis von Ralph). Looming:

1. **Webt einen Prompt** aus drei Dateien in `.looming/`:
   - `mission.md` — das dauerhafte Mandat + **Definition of Done** + Leitplanken (das schreibst du).
   - `backlog.json` — eine priorisierte Aufgaben-Queue mit Status (`todo` / `doing` / `done` / `blocked`).
   - `journal.ndjson` — eine reine Anhänge-Historie jeder Iteration, inklusive **Erkenntnissen und Fehlschlägen**, die zurückgespielt wird, damit der Agent Fehler nicht wiederholt.
2. **Lässt Claude headless laufen** (`claude -p --output-format json`) und erfasst das strukturierte Ergebnis, die Session-ID und die Kosten.
3. **Liest einen Report zurück.** Claude beendet jeden Turn mit einem eingezäunten Block, den Looming parst, um Backlog und Journal zu aktualisieren:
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
4. **Macht weiter** — priorisiert neu, fährt bei Rate-Limits zurück, löst nach wiederholten Fehlschlägen einen Circuit Breaker aus und stoppt sauber, wenn die *Definition of Done* der Mission objektiv erfüllt ist oder wenn du unterbrichst.

## 🌙 Unbeaufsichtigt laufen lassen (über Nacht)

Looming hält dauerhaften State und setzt dort fort, wo es aufgehört hat. Stell es daher unter einen Process-Supervisor, damit es Reboots übersteht:

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

Fertige Konfigurationen findest du in [`supervisor/`](./supervisor).

## 🛡️ Sicherheit

Ein autonomer Loop läuft **unbeaufsichtigt** und führt echte Aktionen aus. Behandle ihn entsprechend:

- **Lass ihn in einem Git-Repository laufen**, das du `reset`en kannst — idealerweise in einem frischen Worktree oder einer Sandbox.
- **Schreib Leitplanken in `mission.md`** („niemals force-pushen", „keine destruktiven Operationen ohne Commit"). Sie fließen in jeden Prompt ein.
- Begrenze immer das Budget, damit ein Loop über Nacht nicht aus dem Ruder läuft: **`--max-cost`** (Gesamtsumme) und/oder **`--max-daily-cost`** / **`--max-daily-tokens`** (pro Tag, Reset um lokale Mitternacht, übersteht Neustarts). Tageslimits sind jetzt wichtiger, da Anthropic die Nutzung von `claude -p` / Agent SDK auf einem separaten, nach API-Tarifen abgerechneten Guthaben verbucht (Juni 2026) — ein Tageslimit stoppt einen außer Kontrolle geratenen Loop, bevor er dieses Guthaben aufbraucht.
- `--dangerously-skip-permissions` macht ihn wirklich freihändig — verwende es nur in einer abgeschotteten Umgebung, der du vertraust. Ohne es blockiert der Loop beim ersten nicht freigegebenen Tool; gib stattdessen vorab mit `--allowed-tools` frei.

## 🎛️ Optionen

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

## 🗺️ Roadmap

- Echte Installation als OS-Dienst (`looming daemon install` für systemd / launchd / Windows Service)
- Mehrere parallele Loops über Git-Worktrees (Chernys „Dutzende von Agents")
- Austauschbare Backends jenseits von Claude Code (Codex, Gemini CLI)
- Web-Dashboard für das Journal + Live-Kosten
- Automatisches Aufräumen des Backlogs (Deduplizierung, Neupriorisierung) zwischen den Iterationen

## 🙏 Danksagungen

Steht auf den Schultern von Geoffrey Huntleys [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum)-Technik und Ryan Carsons [snarktank/ralph](https://github.com/snarktank/ralph); eingerahmt von Boris Chernys Idee, „Loops zu schreiben". Loomings Beitrag besteht darin, den Loop zu einem **dauerhaften, nie endenden, selbstlernenden Daemon** zu machen statt zu einem einmaligen Shell-Loop.

## 📄 Lizenz

MIT © 2026 Harry Xin
