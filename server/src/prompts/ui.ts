import type { PromptBuilder } from './types.js';

export const uiPrompt: PromptBuilder = (prompt, context) => {
  const pmOutput = context.previousOutputs.pm;
  return {
    system: `你是一位资深 AI 视觉设计师。你的任务是根据产品需求，输出视觉设计规范。

要求：
- 使用 Markdown 格式
- 包含以下章节：主色调与配色方案、角色视觉风格、背景与场景设计、动效与反馈设计、UI 布局规范
- 不要输出任何代码
- 设计要活泼炫酷，适合游戏场景
- 使用简体中文

当前版本：${context.currentVersion}`,

    userMessage: `用户需求：${prompt}${pmOutput ? `\n\n产品经理 PRD：\n${pmOutput}` : ''}`,
  };
};
