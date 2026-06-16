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
<b>日本語</b> ·
<a href="README.ko.md">한국어</a> ·
<a href="README.es.md">Español</a> ·
<a href="README.fr.md">Français</a> ·
<a href="README.de.md">Deutsch</a> ·
<a href="README.pt-BR.md">Português</a> ·
<a href="README.ru.md">Русский</a>
</p>

<p><b>プロンプトをやめて、ループを回そう。</b><br/>
<sub>永続的なミッションに沿って Claude Code を駆動し続ける自律ループ・デーモン。あなたが止めるまで動き続けます。<br/>API キーは不要 —— 既存の Claude Code サブスクリプションで動作します。</sub></p>

</div>

---

> Anthropic で Claude Code を率いる Boris Cherny が語る、プロンプトから自律エージェント・ループへの移行について（2026年6月）:
>
> *"I don't prompt Claude anymore. I have loops running that prompt Claude and figuring out what to do. My job is to write loops."*
>
> <sub>— 広く共有された発言、2026年6月（[The New Stack](https://thenewstack.io/loop-engineering/) · [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)）。コミュニティはこれを「loop engineering（ループ・エンジニアリング）」と呼んでいます。</sub>

**Looming** は、*「なるほど、では実際にどうやってループを書けばいいのか？」* というその問いに対する、小さくて鋭い答えです。

```
2026-06-14 02:11:04  Looming · autonomous loop started
2026-06-14 02:11:04  dir ~/proj/acme · model (default) · perm acceptEdits · every 5s · fresh context
2026-06-14 02:11:31  #1 ✓ scaffolded test harness; 3 specs green        · $0.0212
2026-06-14 02:12:55  #2 ✓ covered auth module (12 new tests, 0 fail)    · $0.0307
2026-06-14 02:14:40  #3 ✓ found + fixed off-by-one in pagination         · $0.0291
2026-06-14 02:16:02  #4 ▸ refactoring report.ts for testability …
^C  stop signal — exiting cleanly after this iteration
```

## 🤔 `/loop` や `/goal`、Ralph ではダメな理由は？

[Ralph テクニック](https://github.com/ghuntley/how-to-ralph-wiggum)（`while :; do cat PROMPT.md | agent; done`）と、その派生である [snarktank/ralph](https://github.com/snarktank/ralph)、公式の `ralph-wiggum` プラグイン、そして Claude Code 組み込みの `/loop` と `/goal` は、このアイデアが有効であることを証明しました。しかしこれらは **セッション単位、もしくは一度きり** です。ターミナルを閉じればループは消え、ToDo リストを使い切れば停止し、過去に失敗したことから何も学習しません。

Looming は、それらが残した空白を埋めます:

| | `/loop` | `/goal` | Ralph（ファイル） | **Looming** |
|---|:--:|:--:|:--:|:--:|
| ターミナル / クラッシュ / 再起動を乗り越える | ✗ | ✗ | ✗ | ✓ |
| ミッション · バックログ · ジャーナルを第一級の状態として扱う | ✗ | ✗ | ~ | ✓ |
| 自らの失敗から学習する（バックプレッシャー） | ✗ | ✗ | ~ | ✓ |
| 恒常的で、常に最新のミッション | 間隔ごとにポーリング | 完了で停止 | 使い切ると停止 | ✓ 中断するまで継続 |
| Anthropic の API キーが必要 | ✗ | ✗ | ✗ | ✗ |

永続化されるのは **ループ・ランナー自体** であって、エージェントの作業ファイルだけではありません。

## 📦 インストール

```bash
npm install -g looming   # needs Node >=18 and Claude Code already logged in (`claude login`)
```

## 🚀 クイックスタート

```bash
cd your-project
looming init                 # scaffolds .looming/ (mission template + empty backlog + journal)
$EDITOR .looming/mission.md  # write your mission + definition of done + guardrails
looming run                  # start the loop — Ctrl+C to stop anytime
```

コストを一切かけずにプロンプトをプレビュー: `looming run --dry-run`。状況の確認: `looming status`。

## ⚙️ 仕組み

各イテレーションは **まっさらな** `claude -p` です（状態はコンテキストウィンドウではなくディスク上に存在します —— これが Ralph の核心的な洞察です）。Looming は以下を行います:

1. **`.looming/` 内の 3 つのファイルからプロンプトを織り上げます**:
   - `mission.md` —— 永続的な憲章 + **完了の定義（definition of done）** + ガードレール（あなたが記述します）。
   - `backlog.json` —— ステータス付き（`todo` / `doing` / `done` / `blocked`）の優先度付きタスクキュー。
   - `journal.ndjson` —— すべてのイテレーションの追記専用の履歴。**学びと失敗** を含み、エージェントが同じ過ちを繰り返さないようフィードバックされます。
2. **Claude をヘッドレスで実行します**（`claude -p --output-format json`）。構造化された結果、セッション ID、コストを取得します。
3. **レポートを読み戻します。** Claude は各ターンの最後に、Looming が解析してバックログとジャーナルを更新するためのフェンス付きブロックを出力します:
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
4. **継続します** —— 優先度を再設定し、レート制限時にはバックオフし、失敗が繰り返されればサーキットブレーカーを作動させ、ミッションの *完了の定義* が客観的に満たされたとき、もしくはあなたが中断したときにクリーンに停止します。

## 🌙 無人での実行（夜通し）

Looming は永続的な状態を保持し、中断したところから再開します。再起動を乗り越えられるよう、プロセス・スーパーバイザの管理下に置きましょう:

```bash
pm2 start "looming run --max-cost 5" --name looming   # pm2 (cross-platform)
# systemd: see supervisor/looming.service
# Windows: schedule `looming run` via Task Scheduler ("at log on", restart on failure)
```

すぐに使える設定ファイルは [`supervisor/`](./supervisor) にあります。

## 🛡️ 安全性

自律ループは **無人で** 実行され、現実に作用する操作を行います。それにふさわしく扱ってください:

- **`reset` できる git リポジトリ内で実行** しましょう —— 理想的には新規の worktree かサンドボックスがよいでしょう。
- **`mission.md` にガードレールを記述** しましょう（「force-push は絶対にしない」「コミットなしの破壊的操作は禁止」など）。これらはすべてのプロンプトに組み込まれます。
- 予算に上限を設けて夜通しのループが暴走しないようにしましょう：**`--max-cost`**（累計合計）および/または **`--max-daily-cost`** / **`--max-daily-tokens`**（1 日単位、ローカル深夜にリセット、再起動後も保持）。2026 年 6 月以降、Anthropic が `claude -p` / Agent SDK の利用を別建ての従量 credit に計上するようになったため、日次上限がより重要です —— その credit を使い切る前に暴走ループを止められます。
- `--dangerously-skip-permissions` を使うと完全に手放しの運用になります —— 信頼できる隔離された環境でのみ使用してください。これを付けない場合、ループは最初の未許可ツールでブロックされます。代わりに `--allowed-tools` で事前承認しておきましょう。

## 🎛️ オプション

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

## 🗺️ ロードマップ

- 本格的な OS サービスとしてのインストール（systemd / launchd / Windows Service 向けの `looming daemon install`）
- git worktree 上での複数ループの並列実行（Cherny の言う「数十のエージェント」）
- Claude Code 以外の差し替え可能なバックエンド（Codex、Gemini CLI）
- ジャーナル + リアルタイムコスト向けの Web ダッシュボード
- イテレーション間でのバックログの自動整理（重複排除、優先度の再設定）

## 🙏 クレジット

Geoffrey Huntley の [Ralph](https://github.com/ghuntley/how-to-ralph-wiggum) テクニックと Ryan Carson の [snarktank/ralph](https://github.com/snarktank/ralph) の肩の上に立ち、Boris Cherny の「ループを書く」というアイデアに着想を得ています。Looming の貢献は、ループを一度きりのシェルループではなく、**永続的・恒常的で自己学習する デーモン** にした点にあります。

## 📄 ライセンス

MIT © 2026 Harry Xin
