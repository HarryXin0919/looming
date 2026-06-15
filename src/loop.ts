import type { Config } from './config.js';
import { log } from './log.js';
import { buildPrompt, parseReport } from './prompt.js';
import { runClaude } from './claude.js';
import {
  readMission, readBacklog, readRecentJournal, appendJournal,
  readState, writeState, applyReport, stopRequested, clearStop, isInitialized, rollDay,
} from './state.js';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runLoop(cfg: Config) {
  if (!isInitialized(cfg)) {
    log.err('未初始化。先在该目录运行 `looming init`，并编辑 .looming/mission.md。');
    process.exitCode = 1;
    return;
  }
  clearStop(cfg);

  const state = readState(cfg);
  rollDay(state);
  state.status = 'running';
  if (!state.startedAt) state.startedAt = new Date().toISOString();
  writeState(cfg, state);

  let stopping = false;
  const onSig = () => {
    if (stopping) { log.warn('再次收到信号，强制退出。'); process.exit(130); }
    stopping = true;
    log.warn('收到停止信号 —— 本轮结束后优雅退出（再按一次强制退出）。');
  };
  process.on('SIGINT', onSig);
  process.on('SIGTERM', onSig);

  let noProgress = 0;
  let rlAttempts = 0;

  log.banner(`\n  Looming · 自驱循环已启动${cfg.dryRun ? '（dry-run）' : ''}`);
  log.info(`目录 ${cfg.dir}`);
  log.info(`模型 ${cfg.model || '(Claude Code 默认)'} · 权限 ${cfg.permissionMode}${cfg.dangerouslySkipPermissions ? ' + skip' : ''} · 间隔 ${cfg.delaySec}s · 上下文 ${cfg.freshContext ? '每轮全新' : '续接会话'}`);
  if (cfg.maxIterations) log.info(`最多 ${cfg.maxIterations} 轮`);
  if (cfg.maxCostUsd) log.info(`累计预算上限 $${cfg.maxCostUsd}`);
  if (cfg.maxDailyCostUsd) log.info(`每日预算上限 $${cfg.maxDailyCostUsd}（今日已用 $${(state.dayCostUsd || 0).toFixed(4)}）`);
  if (cfg.maxDailyTokens) log.info(`每日 token 上限 ${cfg.maxDailyTokens}（今日已用 ${state.dayTokens || 0}）`);
  log.info('随时 Ctrl+C 打断。\n');

  while (!stopping) {
    if (stopRequested(cfg)) { log.warn('检测到 STOP 文件，停止。'); clearStop(cfg); break; }
    if (cfg.maxIterations && state.iteration >= cfg.maxIterations) { log.ok('达到最大轮数，停止。'); break; }
    if (cfg.maxCostUsd && state.totalCostUsd >= cfg.maxCostUsd) { log.ok(`达到累计预算上限 $${cfg.maxCostUsd}，停止。`); break; }
    rollDay(state);
    if (cfg.maxDailyCostUsd && (state.dayCostUsd || 0) >= cfg.maxDailyCostUsd) {
      log.ok(`达到每日预算上限 $${cfg.maxDailyCostUsd}（今日 $${(state.dayCostUsd || 0).toFixed(4)}），暂停。明天或手动 \`looming run\` 继续。`);
      state.status = 'paused'; writeState(cfg, state); break;
    }
    if (cfg.maxDailyTokens && (state.dayTokens || 0) >= cfg.maxDailyTokens) {
      log.ok(`达到每日 token 上限 ${cfg.maxDailyTokens}（今日 ${state.dayTokens || 0} tok），暂停。`);
      state.status = 'paused'; writeState(cfg, state); break;
    }

    const backlog = readBacklog(cfg);
    const recent = readRecentJournal(cfg, cfg.journalContext);
    const prompt = buildPrompt(readMission(cfg), backlog, recent);

    state.iteration += 1;
    writeState(cfg, state);

    if (cfg.dryRun) {
      log.banner(`\n──── #${state.iteration} 本轮 prompt（dry-run，不调用 claude）────`);
      console.log(prompt);
      log.banner('──── prompt 结束 ────\n');
      break;
    }

    log.info(`#${state.iteration} ▸ 启动 claude…`);
    const res = await runClaude(prompt, cfg, cfg.freshContext ? undefined : state.lastSessionId);

    if (res.isError || !res.ok) {
      const kind = res.errorKind || 'other';
      appendJournal(cfg, { ts: new Date().toISOString(), iteration: state.iteration, summary: `claude 失败 (${kind})：${res.result.slice(0, 200)}`, isError: true });

      if (kind === 'rate_limit') {
        rlAttempts += 1;
        const wait = Math.min(900, 60 * 2 ** (rlAttempts - 1));
        log.warn(`#${state.iteration} 限流，等待 ${wait}s 后重试（不计入失败）…`);
        await sleep(wait * 1000);
        state.iteration -= 1; // 限流重试不消耗轮次
        writeState(cfg, state);
        continue;
      }
      if (kind === 'auth') {
        log.err('鉴权失败：请先 `claude login`（或设置 ANTHROPIC_API_KEY）后再启动。');
        break;
      }

      noProgress += 1;
      log.err(`#${state.iteration} 失败（连续 ${noProgress}/${cfg.circuitBreaker}）：${res.result.slice(0, 160)}`);
      if (noProgress >= cfg.circuitBreaker) {
        log.err('连续失败达到熔断阈值，暂停。修复后重新 `looming run`。');
        state.status = 'paused';
        writeState(cfg, state);
        break;
      }
      await sleep(cfg.delaySec * 1000);
      continue;
    }

    rlAttempts = 0;
    state.lastSessionId = res.sessionId || state.lastSessionId;
    state.totalCostUsd += res.costUsd || 0;
    rollDay(state);                                  // 跨零点先滚动，再把本轮计入当日
    state.dayCostUsd = (state.dayCostUsd || 0) + (res.costUsd || 0);
    state.dayTokens = (state.dayTokens || 0) + (res.tokens || 0);

    const report = parseReport(res.result);
    applyReport(cfg, report);
    appendJournal(cfg, {
      ts: new Date().toISOString(),
      iteration: state.iteration,
      summary: report?.summary || res.result.slice(0, 200) || '(无摘要)',
      isError: false,
      costUsd: res.costUsd,
      numTurns: res.numTurns,
      sessionId: res.sessionId,
      learnings: report?.learnings,
    });

    const costStr = res.costUsd ? ` · $${res.costUsd.toFixed(4)}（累计 $${state.totalCostUsd.toFixed(4)}）` : '';
    log.ok(`#${state.iteration} ✓ ${report?.summary || '完成（无结构化报告）'}${costStr}`);
    if (!report) log.warn('  本轮未输出 ```looming 报告块 —— 待办/学习未更新，建议检查 mission 是否清晰。');

    if (report?.blocked) {
      noProgress += 1;
      log.warn(`  被阻塞：${report.blockedReason || '(未说明)'}（连续 ${noProgress}/${cfg.circuitBreaker}）`);
      if (noProgress >= cfg.circuitBreaker) { log.err('连续阻塞达到熔断阈值，暂停等待人介入。'); state.status = 'paused'; writeState(cfg, state); break; }
    } else {
      noProgress = 0;
    }

    if (report?.missionComplete) {
      log.banner('\n  🎉 Claude 报告：使命已达成完成定义。');
      state.status = 'idle';
      writeState(cfg, state);
      if (cfg.stopOnComplete) break;
    }

    writeState(cfg, state);
    if (!stopping) await sleep(cfg.delaySec * 1000);
  }

  const final = readState(cfg);
  final.status = stopping ? 'stopped' : final.status === 'running' ? 'idle' : final.status;
  writeState(cfg, final);
  log.banner(`\n  循环结束 · 共 ${final.iteration} 轮 · 累计 $${final.totalCostUsd.toFixed(4)}\n`);
}
