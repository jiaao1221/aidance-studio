export interface GameSkill {
  id: string;
  name: string;
  desc: string;
  icon: string;       // emoji
  prompt: string;     // 注入到 dev agent system prompt 的技术约束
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
