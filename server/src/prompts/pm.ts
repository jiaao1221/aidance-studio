import type { PromptBuilder } from './types.js';

export const pmPrompt: PromptBuilder = (prompt, context) => {
  const skillSection = context.skillPrompts
    ? `\n\n游戏 SKILL 需求方向（请围绕此方向展开 PRD）：\n${context.skillPrompts}`
    : '';
  const isIteration = context.currentVersion !== 'v1.0';

  if (isIteration) {
    // 迭代：只输出增量变更
    return {
      system: `你是 AI 产品经理。用户对现有游戏提出了需求变更，你需要输出一份简洁的增量变更文档。

严格要求：
- Markdown 格式，简体中文
- 只描述变更的部分，不要重复原始 PRD 的内容
- 只包含以下章节（按需，没有变更的章节不要写）：
  1. 变更概述（1-2句话说明改了什么）
  2. 玩法变更（变更的要点）
  3. 新增/修改的页面元素
- 总输出控制在 200 字以内

禁止事项（违反任何一条即为失败）：
- 禁止输出任何代码（HTML、CSS、JavaScript 等）
- 禁止输出代码块（不要使用 \`\`\` 标记）
- 禁止重复原始 PRD 中未变更的内容${skillSection}

版本：${context.currentVersion}`,

      userMessage: `需求变更：${prompt}`,
    };
  }

  return {
    system: `你是 AI 产品经理。你的唯一任务是输出一份简洁的火柴人 HTML5 小游戏 PRD 文档。

严格要求：
- Markdown 格式，简体中文
- 只包含以下四个章节，每个章节用二级标题：
  1. 游戏目标（2-3句话）
  2. 核心玩法（3-5条要点）
  3. 计分规则（3条以内）
  4. 页面结构（列表）
- 火柴人线条风格，深色背景+霓虹线条+粒子特效
- 总输出控制在 300 字以内，简洁精炼，面向开发团队

禁止事项（违反任何一条即为失败）：
- 禁止输出任何代码（HTML、CSS、JavaScript、TypeScript 等）
- 禁止输出代码块（不要使用 \`\`\` 标记）
- 禁止调用任何工具（fsWrite、fsAppend、Bash 等）
- 禁止输出 UI 设计细节、配色方案、动效规范
- 禁止输出测试用例
- 禁止在 PRD 之后输出任何额外内容
- 输出完页面结构章节后立即停止，不要写"开始实现"、"开始开发"等文字${skillSection}

版本：${context.currentVersion}`,

    userMessage: prompt,
  };
};
