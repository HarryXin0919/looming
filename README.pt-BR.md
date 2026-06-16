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
<b>Português</b> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>Pare de escrever prompts. Comece a rodar loops.</b><br/>
<sub>Um daemon de loop autônomo que conduz o Claude Code em direção a uma missão durável — até que você o interrompa.<br/>Sem API key — ele roda sobre a sua assinatura existente do Claude Code.</sub></p>

</div>

---

> Boris Cherny, head do Claude Code na Anthropic, sobre a transição de escrever prompts para loops de agentes autônomos (junho de 2026):
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— amplamente compartilhado, junho de 2026 ([The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)). A comunidade chama isso de "loop engineering".</sub>

O **Looming** é uma resposta pequena e afiada para *"ok, mas como é que eu de fato escrevo o loop?"*

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 Por que não simplesmente `/loop`, `/goal` ou Ralph?

A [técnica Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) (`while :; do cat PROMPT.md | agent; done`) e seus descendentes — [snarktank/ralph](https://github.com/snarktank/ralph), o plugin oficial `ralph-wiggum` e os comandos `/loop` e `/goal` nativos do Claude Code — provaram a ideia. Mas eles têm **escopo de sessão ou são de execução única**: feche o terminal e o loop some; esgote a lista de tarefas e ele para; nada aprende com o que já falhou.

O Looming ocupa a lacuna que eles deixaram:

| | `/loop` | `/goal` | Ralph (arquivos) | **Looming** |
|---|:--:|:--:|:--:|:--:|
| Sobrevive a terminal / crash / reboot | ✗ | ✗ | ✗ | ✓ |
| Missão · backlog · journal como estado de primeira classe | ✗ | ✗ | ~ | ✓ |
| Aprende com os próprios fracassos (backpressure) | ✗ | ✗ | ~ | ✓ |
| Missão perpétua e sempre atual | poll por intervalo | para ao concluir | para ao esgotar | ✓ até ser interrompido |
| Precisa de uma API key da Anthropic | ✗ | ✗ | ✗ | ✗ |

O **próprio executor do loop** persiste — não apenas os arquivos de trabalho do agente.

## 📦 Instalação

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 Início rápido

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

Visualize o prompt sem gastar nada: `looming run --dry-run`. Acompanhe o andamento: `looming status`.

## ⚙️ Como funciona

Cada iteração é um `claude -p` **novo em folha** (o estado vive em disco, não na janela de contexto — o insight central do Ralph). O Looming:

1. **Tece um prompt** a partir de três arquivos em `.looming/`:
   - `mission.md` — a carta durável + a **definition of done** + as guardrails (você escreve isso).
   - `backlog.json` — uma fila de tarefas priorizada com status (`todo` / `doing` / `done` / `blocked`).
   - `journal.ndjson` — histórico append-only de cada iteração, incluindo **aprendizados e falhas**, realimentado para que o agente não repita erros.
2. **Roda o Claude em modo headless** (`claude -p --output-format json`), capturando o resultado estruturado, o session id e o custo.
3. **Lê o relatório de volta.** O Claude encerra cada turno com um bloco delimitado que o Looming analisa para atualizar o backlog e o journal:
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
4. **Continua** — repriorizando, recuando diante de rate limits, acionando um circuit breaker após falhas repetidas e parando de forma limpa quando a *definition of done* da missão é objetivamente cumprida ou quando você o interrompe.

## 🌙 Rodando sem supervisão (durante a noite)

O Looming mantém estado durável e retoma de onde parou, então coloque-o sob um supervisor de processos para sobreviver a reinicializações:

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

Configurações prontas em [`supervisor/`](./supervisor).

## 🛡️ Segurança

Um loop autônomo roda **sem supervisão** e executa ações reais. Trate-o à altura:

- **Rode dentro de um repositório git** que você possa dar `reset` — idealmente em um worktree novo ou sandbox.
- **Escreva guardrails em `mission.md`** ("never force-push", "no destructive ops without a commit"). Elas entram em todo prompt.
- Sempre limite o orçamento para que um loop noturno não saia do controle: **`--max-cost`** (total acumulado) e/ou **`--max-daily-cost`** / **`--max-daily-tokens`** (por dia, reiniciam à meia-noite local e sobrevivem a reinícios). Os limites diários importam mais agora que a Anthropic cobra o uso de `claude -p` / Agent SDK em um crédito separado a taxas de API (junho de 2026) — um teto diário interrompe um loop descontrolado antes que ele esgote esse crédito.
- `--dangerously-skip-permissions` o torna realmente autônomo — use somente em um ambiente contido e de sua confiança. Sem essa flag, o loop trava na primeira ferramenta não autorizada; em vez disso, pré-aprove com `--allowed-tools`.

## 🎛️ Opções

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

- Instalação como serviço de SO de verdade (`looming daemon install` para systemd / launchd / Windows Service)
- Múltiplos loops paralelos sobre git worktrees (as "dúzias de agentes" de Cherny)
- Backends plugáveis além do Claude Code (Codex, Gemini CLI)
- Painel web para o journal + custo ao vivo
- Limpeza automática do backlog (deduplicação, repriorização) entre iterações

## 🙏 Créditos

Apoia-se nos ombros da técnica [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) de Geoffrey Huntley e do [snarktank/ralph](https://github.com/snarktank/ralph) de Ryan Carson; enquadrado pela ideia de "write loops" de Boris Cherny. A contribuição do Looming é transformar o loop em um daemon **durável, perpétuo e que aprende sozinho**, em vez de um loop de shell de execução única.

## 📄 Licença

MIT © 2026 Harry Xin
