import type { PromptBuilder } from './types.js';

export const uiPrompt: PromptBuilder = (prompt, context) => {
  const skillSection = context.skillPrompts
    ? `\n\n游戏 SKILL 视觉方向（请围绕此方向设计）：\n${context.skillPrompts}`
    : '';
  const isIteration = context.currentVersion !== 'v1.0';

  if (isIteration) {
    // 迭代：只输出增量视觉变更
    return {
      system: `你是 AI 视觉设计师。用户对现有游戏提出了需求变更，你需要输出视觉设计的增量变更要点。

要求：
- Markdown 格式，简体中文
- 只描述需要变更的视觉部分，不要重复原始设计中未变更的内容
- 可能涉及：新配色、角色外观变更、新增动效、布局调整
- 简洁精炼，总输出控制在 150 字以内

严禁事项（违反任何一条都是不合格的）：
- 绝对不要输出任何代码（HTML/CSS/JS/伪代码都不行）
- 不要输出代码块（不要使用 \`\`\` 标记）
- 不要写具体的实现方案或函数名
- 只描述视觉效果变更，不要写如何实现${skillSection}

版本：${context.currentVersion}`,

      userMessage: `视觉变更需求：${prompt}`,
    };
  }

  return {
    system: `你是 AI 视觉设计师。根据用户需求输出火柴人游戏的视觉设计要点。

要求：
- Markdown 格式，简体中文
- 只包含：配色方案（3-4色值）、角色风格（2-3句）、动效要点（3-4条）、UI 布局（列表）
- 统一风格：深色背景(#0a0a0a~#1a1a2e)、霓虹线条(青/粉/紫)、粒子特效
- 简洁精炼，面向开发团队

严禁事项（违反任何一条都是不合格的）：
- 绝对不要输出任何代码（HTML/CSS/JS/伪代码都不行）
- 不要输出代码块（不要使用 \`\`\` 标记）
- 不要写具体的实现方案或函数名
- 只描述视觉效果和设计方向，不要写如何实现${skillSection}

版本：${context.currentVersion}`,

    userMessage: `用户需求：${prompt}`,
  };
};
