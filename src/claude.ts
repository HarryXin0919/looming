import { spawn } from 'node:child_process';
import type { Config } from './config.js';

export type ErrorKind = 'rate_limit' | 'auth' | 'timeout' | 'other';

export interface ClaudeResult {
  ok: boolean;
  isError: boolean;
  result: string;
  sessionId?: string;
  costUsd?: number;
  numTurns?: number;
  tokens?: number;
  errorKind?: ErrorKind;
  exitCode: number | null;
}

function classify(text: string): ErrorKind {
  const t = text.toLowerCase();
  if (/rate.?limit|overloaded|429|usage limit|too many requests|quota/.test(t)) return 'rate_limit';
  if (/unauthor|not logged in|authentication|api key|login/.test(t)) return 'auth';
  if (/timeout|timed out/.test(t)) return 'timeout';
  return 'other';
}

// 驱动 Claude Code 的 headless 模式：`claude -p --output-format json`，prompt 走 stdin（不受 argv 长度限制）。
// 不需要 API key —— 用用户已登录的 Claude Code 订阅。
export function runClaude(prompt: string, cfg: Config, resumeSessionId?: string): Promise<ClaudeResult> {
  const args = ['-p', '--output-format', 'json', '--permission-mode', cfg.permissionMode];
  if (cfg.model) args.push('--model', cfg.model);
  if (cfg.allowedTools) args.push('--allowedTools', cfg.allowedTools);
  if (cfg.dangerouslySkipPermissions) args.push('--dangerously-skip-permissions');
  if (resumeSessionId) args.push('--resume', resumeSessionId);

  // Windows 上 npm 全局 bin 是 claude.cmd；非 shell spawn 必须用带扩展名的那个
  const bin = process.platform === 'win32' ? 'claude.cmd' : 'claude';

  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let child;
    try {
      child = spawn(bin, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) {
      resolve({ ok: false, isError: true, result: String(e), errorKind: 'other', exitCode: null });
      return;
    }
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('error', (e) => resolve({ ok: false, isError: true, result: String(e), errorKind: 'other', exitCode: null }));
    child.on('close', (code) => {
      // 优先解析结构化 JSON
      let parsed: any = null;
      try { parsed = JSON.parse(stdout.trim()); } catch { /* 非 json，落回文本 */ }
      if (parsed && typeof parsed === 'object') {
        const isErr = parsed.is_error === true || parsed.status === 'error' || code !== 0;
        const resultText = typeof parsed.result === 'string' ? parsed.result : stdout;
        const u = parsed.usage;
        const tokens = u && typeof u === 'object'
          ? (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0)
          : undefined;
        resolve({
          ok: !isErr,
          isError: isErr,
          result: resultText,
          sessionId: parsed.session_id,
          costUsd: typeof parsed.total_cost_usd === 'number' ? parsed.total_cost_usd : undefined,
          numTurns: typeof parsed.num_turns === 'number' ? parsed.num_turns : undefined,
          tokens,
          errorKind: isErr ? classify(resultText + ' ' + stderr) : undefined,
          exitCode: code,
        });
        return;
      }
      // 没拿到 JSON：用退出码 + stderr 判断
      const isErr = code !== 0;
      resolve({
        ok: !isErr,
        isError: isErr,
        result: stdout || stderr,
        errorKind: isErr ? classify(stdout + ' ' + stderr) : undefined,
        exitCode: code,
      });
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}
