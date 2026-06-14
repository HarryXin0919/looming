import type { Backlog, JournalEntry, LoomingReport } from './types.js';

// 把 使命 + 待办 + 最近日志 织成这一轮喂给 `claude -p` 的 prompt。
export function buildPrompt(mission: string, backlog: Backlog, recent: JournalEntry[]): string {
  const open = backlog.tasks.filter((t) => t.status !== 'done');
  const backlogText = open.length
    ? open.map((t) => `- [${t.status}] (${t.id}, p${t.priority}) ${t.title}${t.notes ? ` — ${t.notes}` : ''}`).join('\n')
    : '(待办为空 —— 若使命尚未达成完成定义，请先把使命拆成具体任务再开干；若已达成，请在报告里 missionComplete=true)';
  const journalText = recent.length
    ? recent.map((j) => `- #${j.iteration} ${j.isError ? '❌' : '✓'} ${j.summary}${j.learnings?.length ? `  [学到: ${j.learnings.join('; ')}]` : ''}`).join('\n')
    : '(暂无历史)';

  return `你是一个【自驱循环 / autonomous loop】中的某一轮执行体。进度都存在磁盘文件里，不在你的上下文里——所以务必把成果写进文件/代码/提交，并在结尾如实汇报，否则下一轮无从接续。

# 使命 (MISSION：长期目标 + 完成定义)
${mission.trim() || '(未填写使命，请提醒用户编辑 .looming/mission.md)'}

# 当前待办 (BACKLOG)
${backlogText}

# 最近若干轮日志 (JOURNAL — 从失败里学习，别重复踩坑)
${journalText}

# 本轮要做的
1. 从待办里挑【单个】最高价值的下一步（优先继续 status=doing，其次最高优先级的 todo）。待办为空且使命未完成时，先拆解出下一批任务。
2. 用你的工具真正把这一步做完，并尽量自我验证（跑测试 / 构建 / 复查 diff）。
3. 小步推进：一轮只完成一个聚焦的工作单元，并把成果落到磁盘。

# 结尾必须输出（这是循环追踪进度的唯一方式）
在回复的最末尾输出一个 \`\`\`looming 代码块，里面是 JSON：
\`\`\`looming
{
  "summary": "这轮做了什么（一句话）",
  "taskUpdates": [{ "id": "任务id", "status": "doing|done|blocked", "notes": "可选" }],
  "newTasks": [{ "title": "发现的新任务", "priority": 3, "notes": "可选" }],
  "learnings": ["给后续轮次的经验或坑"],
  "missionComplete": false,
  "blocked": false,
  "blockedReason": ""
}
\`\`\`
规则：只在使命的【完成定义】真正满足时才把 missionComplete 设为 true；遇到需要人介入、自己无法推进时设 blocked=true 并在 blockedReason 说明。JSON 必须可被解析。`;
}

// 从 claude 的回复里抽出结尾的 ```looming JSON 报告
export function parseReport(text: string): LoomingReport | null {
  const m = text.match(/```looming\s*([\s\S]*?)```/);
  if (!m) return null;
  try { return JSON.parse(m[1].trim()) as LoomingReport; } catch { return null; }
}
