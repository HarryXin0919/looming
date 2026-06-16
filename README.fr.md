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
<b>Français</b> ·
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>Arrêtez de prompter. Mettez-vous en boucle.</b><br/>
<sub>Un démon à boucle autonome qui pilote Claude Code vers une mission durable — jusqu'à ce que vous l'interrompiez.<br/>Aucune clé API — il fonctionne avec votre abonnement Claude Code existant.</sub></p>

</div>

---

> Boris Cherny, responsable de Claude Code chez Anthropic, à propos du passage du prompting aux boucles d'agents autonomes (juin 2026) :
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— largement relayé, juin 2026 ([The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)). La communauté appelle ça le « loop engineering ».</sub>

**Looming** est une réponse brève et tranchante à la question *« d'accord, mais concrètement, comment j'écris la boucle ? »*

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 Pourquoi pas simplement `/loop`, `/goal` ou Ralph ?

La [technique Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) (`while :; do cat PROMPT.md | agent; done`) et ses descendants — [snarktank/ralph](https://github.com/snarktank/ralph), le plugin officiel `ralph-wiggum` et les commandes `/loop` et `/goal` intégrées à Claude Code — ont fait leurs preuves. Mais ils restent **limités à la session ou à un seul passage** : fermez le terminal et la boucle disparaît ; videz la liste de tâches et elle s'arrête ; rien n'apprend de ce qui a déjà échoué.

Looming occupe le vide qu'ils ont laissé :

| | `/loop` | `/goal` | Ralph (fichiers) | **Looming** |
|---|:--:|:--:|:--:|:--:|
| Survit au terminal / plantage / redémarrage | ✗ | ✗ | ✗ | ✓ |
| Mission · backlog · journal comme état de premier ordre | ✗ | ✗ | ~ | ✓ |
| Apprend de ses propres échecs (contre-pression) | ✗ | ✗ | ~ | ✓ |
| Mission perpétuelle, toujours d'actualité | sondage périodique | s'arrête une fois terminé | s'arrête une fois vidé | ✓ jusqu'à interruption |
| Nécessite une clé API Anthropic | ✗ | ✗ | ✗ | ✗ |

C'est **l'exécuteur de boucle lui-même** qui persiste — pas seulement les fichiers de travail de l'agent.

## 📦 Installation

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 Démarrage rapide

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

Prévisualisez le prompt sans rien dépenser : `looming run --dry-run`. Vérifiez son état : `looming status`.

## ⚙️ Fonctionnement

Chaque itération est un `claude -p` **frais** (l'état vit sur le disque, pas dans la fenêtre de contexte — l'intuition fondamentale de Ralph). Looming :

1. **Tisse un prompt** à partir de trois fichiers dans `.looming/` :
   - `mission.md` — la charte durable + la **definition of done** + les garde-fous (c'est vous qui l'écrivez).
   - `backlog.json` — une file de tâches priorisée avec leur statut (`todo` / `doing` / `done` / `blocked`).
   - `journal.ndjson` — un historique en ajout seul de chaque itération, incluant les **apprentissages et les échecs**, réinjecté pour que l'agent ne répète pas ses erreurs.
2. **Exécute Claude en mode headless** (`claude -p --output-format json`), en capturant le résultat structuré, l'identifiant de session et le coût.
3. **Relit un rapport.** Claude termine chaque tour par un bloc délimité que Looming analyse pour mettre à jour le backlog et le journal :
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
4. **Poursuit** — en repriorisant, en levant le pied face aux limites de débit, en déclenchant un disjoncteur après des échecs répétés, et en s'arrêtant proprement lorsque la *definition of done* de la mission est objectivement atteinte ou lorsque vous l'interrompez.

## 🌙 Exécution sans surveillance (la nuit)

Looming conserve un état durable et reprend là où il s'était arrêté ; placez-le donc sous un superviseur de processus pour qu'il survive aux redémarrages :

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

Des configurations prêtes à l'emploi dans [`supervisor/`](./supervisor).

## 🛡️ Sécurité

Une boucle autonome s'exécute **sans surveillance** et entreprend de vraies actions. Traitez-la en conséquence :

- **Exécutez-la dans un dépôt git** que vous pouvez `reset` — idéalement un worktree neuf ou un bac à sable.
- **Écrivez des garde-fous dans `mission.md`** (« ne jamais force-push », « pas d'opérations destructrices sans commit »). Ils sont intégrés à chaque prompt.
- Plafonnez toujours le budget pour qu'une boucle nocturne ne s'emballe pas : **`--max-cost`** (total cumulé) et/ou **`--max-daily-cost`** / **`--max-daily-tokens`** (par jour, réinitialisés à minuit local, persistants au redémarrage). Les plafonds quotidiens comptent davantage depuis qu'Anthropic facture l'usage de `claude -p` / Agent SDK sur un crédit distinct au tarif API (juin 2026) — un plafond quotidien arrête une boucle emballée avant qu'elle n'épuise ce crédit.
- `--dangerously-skip-permissions` la rend véritablement autonome — ne l'utilisez que dans un environnement isolé en qui vous avez confiance. Sans cette option, la boucle se bloque au premier outil non autorisé ; pré-approuvez plutôt avec `--allowed-tools`.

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
      --max-cost <usd>              stop after $usd total (0 = unlimited)
      --max-daily-cost <usd>        pause when today's spend hits $usd (resets at local midnight; 0 = unlimited)
      --max-daily-tokens <n>        pause when today's tokens hit n (resets at local midnight; 0 = unlimited)
      --continue-session            reuse one Claude session instead of fresh each loop
      --dry-run                     print the prompt and exit (no Claude call)

looming init | status | stop
```

## 🗺️ Feuille de route

- Véritable installation en tant que service d'OS (`looming daemon install` pour systemd / launchd / service Windows)
- Boucles parallèles multiples sur des worktrees git (les « dozens of agents » de Cherny)
- Backends interchangeables au-delà de Claude Code (Codex, Gemini CLI)
- Tableau de bord web pour le journal + coût en direct
- Toilettage automatique du backlog (déduplication, repriorisation) entre les itérations

## 🙏 Remerciements

S'appuie sur les épaules de la technique [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) de Geoffrey Huntley et de [snarktank/ralph](https://github.com/snarktank/ralph) de Ryan Carson ; inspiré par l'idée d'« écrire des boucles » de Boris Cherny. La contribution de Looming consiste à faire de la boucle un **démon durable, perpétuel et auto-apprenant** plutôt qu'une simple boucle shell à passage unique.

## 📄 Licence

MIT © 2026 Harry Xin
