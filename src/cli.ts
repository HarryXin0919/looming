#!/usr/bin/env node
import { Command } from 'commander';
import { makeConfig, type Config } from './config.js';
import { runLoop } from './loop.js';
import { log } from './log.js';
import {
  initWorkspace, isInitialized, readState, readBacklog, readRecentJournal, readMission, requestStop,
} from './state.js';

const MISSION_TEMPLATE = `# 使命 (Mission)

> 用一两句话写清这个循环要持续达成的【长期目标】。它可以是常青的（不会"做完"），也可以有明确终点。

例：把这个仓库的测试覆盖率持续提升并保持绿色，同时不破坏现有功能。

## 完成定义 (Definition of Done)

> 满足什么条件算"这一阶段达成"？Claude 只会在这些条件【客观满足】时才报告 missionComplete。
> 常青使命可以写"无终点 —— 持续维护"。

- [ ] 例：\`npm test\` 全绿
- [ ] 例：核心模块覆盖率 ≥ 80%

## 边界与约束 (Guardrails)

> 哪些事【不准做】？建议明确写出，自驱循环会无人值守地执行。

- 不改动 \`main\` 以外的远端分支；不 force push
- 不删用户数据；破坏性操作先在 commit 里说明
- 每完成一个工作单元就 commit，信息清晰
`;

function num(v: string) { const n = Number(v); return Number.isFinite(n) ? n : 0; }

function configFromOpts(o: any): Config {
  return makeConfig({
    dir: o.dir,
    model: o.model,
    permissionMode: o.permissionMode,
    allowedTools: o.allowedTools,
    dangerouslySkipPermissions: !!o.dangerouslySkipPermissions,
    delaySec: o.delay !== undefined ? num(o.delay) : undefined,
    maxIterations: o.maxIterations !== undefined ? num(o.maxIterations) : undefined,
    maxCostUsd: o.maxCost !== undefined ? num(o.maxCost) : undefined,
    maxDailyCostUsd: o.maxDailyCost !== undefined ? num(o.maxDailyCost) : undefined,
    maxDailyTokens: o.maxDailyTokens !== undefined ? num(o.maxDailyTokens) : undefined,
    freshContext: o.continueSession ? false : undefined,
    dryRun: !!o.dryRun,
  });
}

const program = new Command();
program
  .name('looming')
  .description('自驱循环守护进程：在外层循环里反复驱动 Claude Code (claude -p)，用磁盘上的 使命/待办/日志 持续推进，直到你打断。')
  .version('0.1.0');

program.command('init')
  .description('在当前目录初始化 .looming/（使命模板 + 空待办 + 日志）')
  .option('-d, --dir <path>', '工作目录（默认当前目录）')
  .action((o) => {
    const cfg = makeConfig({ dir: o.dir });
    if (isInitialized(cfg)) { log.warn(`已存在：${cfg.loomingDir}`); return; }
    initWorkspace(cfg, MISSION_TEMPLATE);
    log.ok(`已初始化 ${cfg.loomingDir}`);
    log.info('下一步：编辑 .looming/mission.md 写清你的使命，然后 `looming run`。');
  });

program.command('run', { isDefault: true })
  .description('启动自驱循环')
  .option('-d, --dir <path>', '工作目录（默认当前目录）')
  .option('-m, --model <id>', '模型 id（如 claude-opus-4-8 / claude-sonnet-4-6；默认用 Claude Code 默认模型）')
  .option('--permission-mode <mode>', '权限模式 acceptEdits|dontAsk|plan|bypassPermissions', 'acceptEdits')
  .option('--allowed-tools <list>', '预批准的工具，如 "Read,Edit,Bash(git commit *)"')
  .option('--dangerously-skip-permissions', '完全跳过权限询问（无人值守需要；务必在 git 仓库/沙箱里用）')
  .option('--delay <sec>', '每轮之间的间隔秒数', '5')
  .option('--max-iterations <n>', '最多跑多少轮（0=不限）', '0')
  .option('--max-cost <usd>', '累计花费上限（美元，0=不限）', '0')
  .option('--max-daily-cost <usd>', '每日花费上限（美元，达标即暂停；跨重启按本地日期滚动，0=不限）', '0')
  .option('--max-daily-tokens <n>', '每日 token 上限（达标即暂停，0=不限）', '0')
  .option('--continue-session', '续接上一个 claude 会话而非每轮全新（默认全新，Ralph 哲学）')
  .option('--dry-run', '只打印本轮 prompt，不调用 claude')
  .action((o) => { runLoop(configFromOpts(o)); });

program.command('status')
  .description('查看当前使命/待办/进度')
  .option('-d, --dir <path>', '工作目录（默认当前目录）')
  .action((o) => {
    const cfg = makeConfig({ dir: o.dir });
    if (!isInitialized(cfg)) { log.err('未初始化。先运行 `looming init`。'); process.exitCode = 1; return; }
    const st = readState(cfg);
    const bl = readBacklog(cfg);
    const counts = bl.tasks.reduce<Record<string, number>>((a, t) => ((a[t.status] = (a[t.status] || 0) + 1), a), {});
    const mission = readMission(cfg).split('\n').find((l) => l.trim() && !l.startsWith('#')) || '(未填写)';
    log.banner('\n  Looming · 状态');
    log.info(`目录   ${cfg.dir}`);
    log.info(`使命   ${mission.trim()}`);
    log.info(`状态   ${st.status} · 第 ${st.iteration} 轮 · 累计 $${st.totalCostUsd.toFixed(4)}`);
    if (st.dayKey) log.info(`今日   ${st.dayKey} · $${(st.dayCostUsd || 0).toFixed(4)} · ${st.dayTokens || 0} tok`);
    log.info(`待办   todo:${counts.todo || 0} doing:${counts.doing || 0} blocked:${counts.blocked || 0} done:${counts.done || 0}`);
    const recent = readRecentJournal(cfg, 5);
    if (recent.length) {
      log.banner('  最近：');
      for (const j of recent) log.info(`  #${j.iteration} ${j.isError ? '❌' : '✓'} ${j.summary}`);
    }
    console.log('');
  });

program.command('stop')
  .description('给正在运行的循环发停止信号（写 STOP 文件，本轮结束后退出）')
  .option('-d, --dir <path>', '工作目录（默认当前目录）')
  .action((o) => {
    const cfg = makeConfig({ dir: o.dir });
    requestStop(cfg);
    log.ok('已请求停止；运行中的循环将在本轮结束后退出。');
  });

program.parseAsync();
