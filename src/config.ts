import { resolve, join } from 'node:path';

export interface Config {
  dir: string;
  loomingDir: string;
  missionPath: string;
  backlogPath: string;
  journalPath: string;
  statePath: string;
  stopPath: string;

  model?: string;
  permissionMode: string;
  allowedTools?: string;
  dangerouslySkipPermissions: boolean;

  delaySec: number;
  maxIterations: number;    // 0 = 不限
  maxCostUsd: number;       // 0 = 不限(累计总额)
  maxDailyCostUsd: number;  // 0 = 不限(每日花费)
  maxDailyTokens: number;   // 0 = 不限(每日 token)
  circuitBreaker: number; // 连续失败/阻塞多少次后熔断暂停
  journalContext: number; // 喂给 prompt 的最近日志条数
  freshContext: boolean;  // true = 每轮全新会话(Ralph 哲学)；false = 续接上一会话
  stopOnComplete: boolean;
  dryRun: boolean;
}

export function makeConfig(opts: Partial<Config> & { dir?: string } = {}): Config {
  const dir = resolve(opts.dir || process.cwd());
  const loomingDir = join(dir, '.looming');
  return {
    dir,
    loomingDir,
    missionPath: join(loomingDir, 'mission.md'),
    backlogPath: join(loomingDir, 'backlog.json'),
    journalPath: join(loomingDir, 'journal.ndjson'),
    statePath: join(loomingDir, 'state.json'),
    stopPath: join(loomingDir, 'STOP'),
    model: opts.model,
    permissionMode: opts.permissionMode ?? 'acceptEdits',
    allowedTools: opts.allowedTools,
    dangerouslySkipPermissions: opts.dangerouslySkipPermissions ?? false,
    delaySec: opts.delaySec ?? 5,
    maxIterations: opts.maxIterations ?? 0,
    maxCostUsd: opts.maxCostUsd ?? 0,
    maxDailyCostUsd: opts.maxDailyCostUsd ?? 0,
    maxDailyTokens: opts.maxDailyTokens ?? 0,
    circuitBreaker: opts.circuitBreaker ?? 3,
    journalContext: opts.journalContext ?? 10,
    freshContext: opts.freshContext ?? true,
    stopOnComplete: opts.stopOnComplete ?? true,
    dryRun: opts.dryRun ?? false,
  };
}
