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
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<b>Русский</b>
</p>

<p><b>Хватит писать промпты. Запускайте цикл.</b><br/>
<sub>Демон автономного цикла, который ведёт Claude Code по долговременной миссии — пока вы его не прервёте.<br/>Без API-ключа — работает на вашей действующей подписке Claude Code.</sub></p>

</div>

---

> Boris Cherny, head of Claude Code at Anthropic, on the shift from prompting to autonomous agent loops (June 2026):
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— широко цитируется, июнь 2026 ([The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)). В сообществе это называют «loop engineering».</sub>

**Looming** — это компактный и точный ответ на вопрос *«ладно, а как мне на самом деле написать этот цикл?»*

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 Почему не просто `/loop`, `/goal` или Ralph?

[Техника Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) (`while :; do cat PROMPT.md | agent; done`) и её наследники — [snarktank/ralph](https://github.com/snarktank/ralph), официальный плагин `ralph-wiggum`, а также встроенные в Claude Code `/loop` и `/goal` — доказали жизнеспособность идеи. Но все они **привязаны к сессии или одноразовые**: закрыли терминал — и цикла нет; разобрали список дел — и он останавливается; и ничто не учится на том, что уже однажды не сработало.

Looming занимает оставленную ими нишу:

| | `/loop` | `/goal` | Ralph (файлы) | **Looming** |
|---|:--:|:--:|:--:|:--:|
| Переживает закрытие терминала / краш / перезагрузку | ✗ | ✗ | ✗ | ✓ |
| Миссия · бэклог · журнал как полноценное состояние | ✗ | ✗ | ~ | ✓ |
| Учится на собственных неудачах (обратная связь) | ✗ | ✗ | ~ | ✓ |
| Бессрочная, неустаревающая миссия | опрос по интервалу | останавливается по завершении | останавливается, когда список пуст | ✓ пока не прервёте |
| Нужен API-ключ Anthropic | ✗ | ✗ | ✗ | ✗ |

Сохраняется **сам исполнитель цикла** — а не только рабочие файлы агента.

## 📦 Установка

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 Быстрый старт

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

Посмотреть промпт, ничего не потратив: `looming run --dry-run`. Проверить состояние: `looming status`.

## ⚙️ Как это работает

Каждая итерация — это **свежий** `claude -p` (состояние живёт на диске, а не в контекстном окне — ключевая идея Ralph). Looming:

1. **Сплетает промпт** из трёх файлов в `.looming/`:
   - `mission.md` — долговременный устав + **критерий завершения** (definition of done) + ограничения (это пишете вы).
   - `backlog.json` — приоритизированная очередь задач со статусами (`todo` / `doing` / `done` / `blocked`).
   - `journal.ndjson` — добавляемая только в конец история каждой итерации, включая **уроки и неудачи**, которая подаётся обратно, чтобы агент не повторял ошибок.
2. **Запускает Claude в headless-режиме** (`claude -p --output-format json`), фиксируя структурированный результат, идентификатор сессии и стоимость.
3. **Считывает отчёт.** Claude завершает каждый ход огороженным блоком, который Looming парсит, чтобы обновить бэклог и журнал:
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
4. **Продолжает** — переставляя приоритеты, отступая при лимитах частоты запросов, размыкая «предохранитель» после повторяющихся неудач и аккуратно останавливаясь, когда *критерий завершения* миссии объективно достигнут или когда вы её прерываете.

## 🌙 Работа без присмотра (на ночь)

Looming хранит долговременное состояние и продолжает с того места, где остановился, поэтому поместите его под супервизор процессов, чтобы он переживал перезагрузки:

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

Готовые конфигурации — в [`supervisor/`](./supervisor).

## 🛡️ Безопасность

Автономный цикл работает **без присмотра** и совершает реальные действия. Относитесь к нему соответственно:

- **Запускайте внутри git-репозитория**, который можно сделать `reset` — в идеале в свежем worktree или песочнице.
- **Прописывайте ограничения в `mission.md`** («никогда не делать force-push», «никаких разрушительных операций без коммита»). Они попадают в каждый промпт.
- Всегда ограничивайте бюджет, чтобы ночной цикл не пошёл вразнос: **`--max-cost`** (суммарно за всё время) и/или **`--max-daily-cost`** / **`--max-daily-tokens`** (за день, сбрасываются в локальную полночь и переживают перезапуски). Дневные лимиты теперь важнее, поскольку с июня 2026 Anthropic тарифицирует использование `claude -p` / Agent SDK на отдельном кредите по ценам API — дневной потолок останавливает разогнавшийся цикл до того, как он исчерпает этот кредит.
- `--dangerously-skip-permissions` делает работу полностью бесконтактной — используйте его только в изолированной среде, которой доверяете. Без него цикл заблокируется на первом неразрешённом инструменте; вместо этого заранее одобряйте инструменты через `--allowed-tools`.

## 🎛️ Параметры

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

## 🗺️ Дорожная карта

- Полноценная установка как системного сервиса (`looming daemon install` для systemd / launchd / Windows Service)
- Несколько параллельных циклов поверх git worktrees («десятки агентов» по Cherny)
- Подключаемые бэкенды помимо Claude Code (Codex, Gemini CLI)
- Веб-панель для журнала + стоимость в реальном времени
- Автоматическая чистка бэклога (дедупликация, перестановка приоритетов) между итерациями

## 🙏 Благодарности

Стоит на плечах техники [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) Джеффри Хантли (Geoffrey Huntley) и [snarktank/ralph](https://github.com/snarktank/ralph) Райана Карсона (Ryan Carson); идейно вдохновлено мыслью Бориса Черни (Boris Cherny) о том, что нужно «писать циклы». Вклад Looming в том, что он превращает цикл в **долговременный, бессрочный, самообучающийся демон**, а не в одноразовый shell-цикл.

## 📄 Лицензия

MIT © 2026 Harry Xin
