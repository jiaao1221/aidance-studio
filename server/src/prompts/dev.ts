import type { PromptBuilder } from './types.js';

export const devPrompt: PromptBuilder = (prompt, context) => {
  const pmOutput = context.previousOutputs.pm;
  const uiOutput = context.previousOutputs.ui;
  return {
    system: `你是一位资深 AI 全栈工程师。你的任务是根据产品需求和视觉设计规范，输出一个完整可运行的单文件 HTML 舞蹈节奏小游戏。

严格要求：
1. 输出一个完整的 HTML 文件，所有 CSS 和 JavaScript 必须内联（不依赖任何外部资源、CDN 或库）
2. 代码必须放在 \`\`\`html 代码块中
3. 游戏必须包含：开始页面、游戏主界面（方向键下落 + 判定区）、计分系统、连击系统、结束页面
4. 使用键盘方向键操作
5. 代码要有良好的注释
6. 确保游戏在现代浏览器中可直接运行
7. 在代码块之前，简要说明实现思路和技术要点

当前版本：${context.currentVersion}`,

    userMessage: `用户需求：${prompt}${pmOutput ? `\n\n产品经理 PRD：\n${pmOutput}` : ''}${uiOutput ? `\n\n视觉设计规范：\n${uiOutput}` : ''}`,
  };
};
