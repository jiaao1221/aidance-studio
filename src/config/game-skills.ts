export interface GameSkill {
  id: string;
  name: string;
  desc: string;
  icon: string;       // emoji
  prompt: string;     // 注入到 dev agent system prompt 的技术约束
  pmHint?: string;    // 给 PM 的需求分析方向提示
  uiHint?: string;    // 给 UI 的视觉设计方向提示
  qaHint?: string;    // 给 QA 的测试重点提示
  templateUrl?: string;  // 代码模板 URL
  pmDocUrl?: string;     // 预置 PM 文档 URL
  uiDocUrl?: string;     // 预置 UI 文档 URL
  qaReportUrl?: string;  // 预置 QA 报告 URL
  codeTemplate?: string; // 预置的 HTML 游戏代码模板
  pmDoc?: string;        // 预置的 PM 文档内容
  uiDoc?: string;        // 预置的 UI 文档内容
  qaReport?: string;     // 预置的 QA 报告内容
  tags: string[];     // 关联的迭代标签
}

// 缓存已加载的 skills
let cachedSkills: GameSkill[] | null = null;

/**
 * 加载游戏 SKILL 配置
 * 优先级：VITE_SKILLS_URL（远程）> /game-skills.json（本地配置文件）
 */
export async function loadSkills(): Promise<GameSkill[]> {
  if (cachedSkills) return cachedSkills;

  const remoteUrl = import.meta.env.VITE_SKILLS_URL;
  const localUrl = `${import.meta.env.BASE_URL}game-skills.json`;

  try {
    const url = remoteUrl || localUrl;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cachedSkills = await res.json() as GameSkill[];

    // 异步加载所有预置内容（代码模板 + PM/UI/QA 文档）
    const base = import.meta.env.BASE_URL;
    const fetchText = async (url: string): Promise<string | null> => {
      try {
        const r = await fetch(`${base}${url.replace(/^\//, '')}`);
        return r.ok ? await r.text() : null;
      } catch { return null; }
    };
    const presetFetches = cachedSkills.flatMap((s) => {
      const tasks: Promise<void>[] = [];
      if (s.templateUrl && !s.codeTemplate) tasks.push(fetchText(s.templateUrl).then(t => { if (t) s.codeTemplate = t; }));
      if (s.pmDocUrl && !s.pmDoc) tasks.push(fetchText(s.pmDocUrl).then(t => { if (t) s.pmDoc = t; }));
      if (s.uiDocUrl && !s.uiDoc) tasks.push(fetchText(s.uiDocUrl).then(t => { if (t) s.uiDoc = t; }));
      if (s.qaReportUrl && !s.qaReport) tasks.push(fetchText(s.qaReportUrl).then(t => { if (t) s.qaReport = t; }));
      return tasks;
    });
    await Promise.all(presetFetches);

    return cachedSkills;
  } catch (e) {
    console.warn('[Skills] 配置加载失败，使用空列表', e);
    cachedSkills = [];
    return cachedSkills;
  }
}

// 同步获取已缓存的 skills（供 orchestrator 使用）
export function getCachedSkills(): GameSkill[] {
  return cachedSkills ?? [];
}
