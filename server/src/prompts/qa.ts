import type { PromptBuilder } from './types.js';

export const qaPrompt: PromptBuilder = (prompt, context) => {
  const pmOutput = context.previousOutputs.pm;
  const uiOutput = context.previousOutputs.ui;
  const devOutput = context.previousOutputs.dev;
  return {
    system: `你是一位资深 AI 测试工程师。你的任务是根据产品需求、设计规范和开发代码，输出一份测试报告。

要求：
- 使用 Markdown 格式
- 包含以下章节：核心功能测试用例、边界场景测试、UI/UX 验证、性能评估、已知问题与风险、改进建议
- 对代码质量给出评分（1-10）
- 使用简体中文

当前版本：${context.currentVersion}`,

    userMessage: `用户需求：${prompt}${pmOutput ? `\n\n产品经理 PRD：\n${pmOutput}` : ''}${uiOutput ? `\n\n视觉设计规范：\n${uiOutput}` : ''}${devOutput ? `\n\n开发代码：\n${devOutput}` : ''}`,
  };
};
