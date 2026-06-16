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
<b>Español</b> ·
<a href="README.fr.md">Français</a> ·
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>Deja de escribir prompts. Empieza a iterar en bucle.</b><br/>
<sub>Un demonio de bucle autónomo que dirige Claude Code hacia una misión persistente, hasta que tú lo interrumpas.<br/>Sin clave de API: funciona con tu suscripción existente de Claude Code.</sub></p>

</div>

---

> Boris Cherny, responsable de Claude Code en Anthropic, sobre el paso de los prompts a los bucles de agentes autónomos (junio de 2026):
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— ampliamente compartido, junio de 2026 ([The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)). La comunidad lo llama "loop engineering".</sub>

**Looming** es una respuesta pequeña y precisa a *"vale, ¿y entonces cómo escribo el bucle de verdad?"*

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 ¿Por qué no usar simplemente `/loop`, `/goal` o Ralph?

La [técnica Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) (`while :; do cat PROMPT.md | agent; done`) y sus descendientes —[snarktank/ralph](https://github.com/snarktank/ralph), el plugin oficial `ralph-wiggum` y los comandos integrados `/loop` y `/goal` de Claude Code— demostraron que la idea funciona. Pero están **limitados a la sesión o son de una sola pasada**: cierras la terminal y el bucle desaparece; vacías la lista de tareas y se detiene; nada aprende de lo que ya falló.

Looming ocupa el hueco que dejaron:

| | `/loop` | `/goal` | Ralph (ficheros) | **Looming** |
|---|:--:|:--:|:--:|:--:|
| Sobrevive a la terminal / fallo / reinicio | ✗ | ✗ | ✗ | ✓ |
| Misión · backlog · diario como estado de primera clase | ✗ | ✗ | ~ | ✓ |
| Aprende de sus propios fallos (contrapresión) | ✗ | ✗ | ~ | ✓ |
| Misión perpetua y siempre vigente | sondeo por intervalos | se detiene al terminar | se detiene al vaciarse | ✓ hasta que se interrumpe |
| Necesita una clave de API de Anthropic | ✗ | ✗ | ✗ | ✗ |

El **propio ejecutor del bucle** persiste, no solo los ficheros de trabajo del agente.

## 📦 Instalación

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 Inicio rápido

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

Previsualiza el prompt sin gastar nada: `looming run --dry-run`. Consúltalo: `looming status`.

## ⚙️ Cómo funciona

Cada iteración es un `claude -p` **nuevo** (el estado vive en disco, no en la ventana de contexto: la idea central de Ralph). Looming:

1. **Teje un prompt** a partir de tres ficheros en `.looming/`:
   - `mission.md` — la carta fundacional persistente + la **definición de hecho** (definition of done) + las salvaguardas (esto lo escribes tú).
   - `backlog.json` — una cola de tareas priorizada con su estado (`todo` / `doing` / `done` / `blocked`).
   - `journal.ndjson` — un historial de solo anexado de cada iteración, incluidos los **aprendizajes y fallos**, que se reinyecta para que el agente no repita errores.
2. **Ejecuta Claude en modo headless** (`claude -p --output-format json`), capturando el resultado estructurado, el id de sesión y el coste.
3. **Lee el informe de vuelta.** Claude termina cada turno con un bloque delimitado que Looming analiza para actualizar el backlog y el diario:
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
4. **Continúa** — repriorizando, reduciendo el ritmo ante los límites de tasa, activando un cortacircuitos tras fallos repetidos y deteniéndose limpiamente cuando la *definición de hecho* de la misión se cumple objetivamente o cuando tú la interrumpes.

## 🌙 Ejecución desatendida (durante la noche)

Looming mantiene un estado persistente y retoma donde lo dejó, así que ponlo bajo un supervisor de procesos para que sobreviva a los reinicios:

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

Configuraciones listas para usar en [`supervisor/`](./supervisor).

## 🛡️ Seguridad

Un bucle autónomo se ejecuta **desatendido** y realiza acciones reales. Trátalo en consecuencia:

- **Ejecútalo dentro de un repositorio git** sobre el que puedas hacer `reset`; idealmente un worktree o sandbox nuevo.
- **Escribe salvaguardas en `mission.md`** ("nunca hacer force-push", "ninguna operación destructiva sin un commit"). Se incluyen en cada prompt.
- Pon siempre un tope al presupuesto para que un bucle nocturno no se descontrole: **`--max-cost`** (total acumulado) y/o **`--max-daily-cost`** / **`--max-daily-tokens`** (por día, se reinician a medianoche local y sobreviven a reinicios). Los topes diarios importan más ahora que Anthropic factura el uso de `claude -p` / Agent SDK en un crédito aparte a tarifas de API (junio de 2026): un tope diario detiene un bucle desbocado antes de que agote ese crédito.
- `--dangerously-skip-permissions` lo vuelve totalmente autónomo: úsalo solo en un entorno aislado en el que confíes. Sin él, el bucle se bloquea en la primera herramienta no autorizada; en su lugar, apruébalas de antemano con `--allowed-tools`.

## 🎛️ Opciones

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

## 🗺️ Hoja de ruta

- Instalación como servicio del SO de verdad (`looming daemon install` para systemd / launchd / Windows Service)
- Múltiples bucles paralelos sobre worktrees de git (las "docenas de agentes" de Cherny)
- Backends conectables más allá de Claude Code (Codex, Gemini CLI)
- Panel web para el diario + coste en vivo
- Mantenimiento automático del backlog (deduplicación, repriorización) entre iteraciones

## 🙏 Créditos

Se apoya en los hombros de la técnica [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) de Geoffrey Huntley y de [snarktank/ralph](https://github.com/snarktank/ralph) de Ryan Carson; enmarcada por la idea de Boris Cherny de "escribir bucles". La aportación de Looming es convertir el bucle en un demonio **persistente, perpetuo y capaz de aprender de sí mismo**, en lugar de un bucle de shell de una sola pasada.

## 📄 Licencia

MIT © 2026 Harry Xin
