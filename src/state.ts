import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, rmSync } from 'node:fs';
import type { Config } from './config.js';
import type { Backlog, JournalEntry, DaemonState, LoomingReport, TaskStatus } from './types.js';

export function isInitialized(cfg: Config) {
  return existsSync(cfg.missionPath);
}

export function initWorkspace(cfg: Config, missionTemplate: string) {
  if (!existsSync(cfg.loomingDir)) mkdirSync(cfg.loomingDir, { recursive: true });
  if (!existsSync(cfg.missionPath)) writeFileSync(cfg.missionPath, missionTemplate, 'utf8');
  if (!existsSync(cfg.backlogPath)) writeFileSync(cfg.backlogPath, JSON.stringify({ tasks: [] }, null, 2), 'utf8');
  if (!existsSync(cfg.journalPath)) writeFileSync(cfg.journalPath, '', 'utf8');
  if (!existsSync(cfg.statePath)) writeState(cfg, { iteration: 0, startedAt: new Date().toISOString(), totalCostUsd: 0, status: 'idle' });
}

export function readMission(cfg: Config) {
  return existsSync(cfg.missionPath) ? readFileSync(cfg.missionPath, 'utf8') : '';
}

export function readBacklog(cfg: Config): Backlog {
  try { return JSON.parse(readFileSync(cfg.backlogPath, 'utf8')); } catch { return { tasks: [] }; }
}
export function writeBacklog(cfg: Config, b: Backlog) {
  writeFileSync(cfg.backlogPath, JSON.stringify(b, null, 2), 'utf8');
}

export function appendJournal(cfg: Config, e: JournalEntry) {
  appendFileSync(cfg.journalPath, JSON.stringify(e) + '\n', 'utf8');
}
export function readRecentJournal(cfg: Config, n: number): JournalEntry[] {
  if (!existsSync(cfg.journalPath)) return [];
  const lines = readFileSync(cfg.journalPath, 'utf8').split('\n').filter(Boolean);
  return lines.slice(-n)
    .map((l) => { try { return JSON.parse(l) as JournalEntry; } catch { return null; } })
    .filter((x): x is JournalEntry => x !== null);
}

export function readState(cfg: Config): DaemonState {
  try { return JSON.parse(readFileSync(cfg.statePath, 'utf8')); }
  catch { return { iteration: 0, startedAt: new Date().toISOString(), totalCostUsd: 0, status: 'idle' }; }
}
export function writeState(cfg: Config, s: DaemonState) {
  writeFileSync(cfg.statePath, JSON.stringify(s, null, 2), 'utf8');
}

// 本地日期键 'YYYY-MM-DD'（每日预算窗口用，按设备本地时区）
export function localDayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
// 跨过本地零点就把当日累计清零（跨重启也按真实日期滚动）
export function rollDay(s: DaemonState): void {
  const k = localDayKey();
  if (s.dayKey !== k) { s.dayKey = k; s.dayCostUsd = 0; s.dayTokens = 0; }
}

export function requestStop(cfg: Config) { writeFileSync(cfg.stopPath, new Date().toISOString(), 'utf8'); }
export function stopRequested(cfg: Config) { return existsSync(cfg.stopPath); }
export function clearStop(cfg: Config) { try { if (existsSync(cfg.stopPath)) rmSync(cfg.stopPath); } catch { /* ignore */ } }

export function genId() {
  return 't_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// 把 claude 这轮的结构化报告落进 backlog（更新任务状态 + 收编新任务）
export function applyReport(cfg: Config, report: LoomingReport | null) {
  if (!report) return;
  const b = readBacklog(cfg);
  const now = new Date().toISOString();
  for (const u of report.taskUpdates || []) {
    const t = b.tasks.find((x) => x.id === u.id);
    if (t) { t.status = u.status as TaskStatus; if (u.notes) t.notes = u.notes; t.updatedAt = now; }
  }
  for (const nt of report.newTasks || []) {
    if (!nt || !nt.title) continue;
    b.tasks.push({ id: genId(), title: nt.title, status: 'todo', priority: nt.priority ?? 3, notes: nt.notes, createdAt: now, updatedAt: now });
  }
  writeBacklog(cfg, b);
}
