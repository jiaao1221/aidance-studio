import type { PromptBuilder } from './types.js';

export const devPrompt: PromptBuilder = (prompt, context) => {
  const pmOutput = context.previousOutputs.pm;
  const uiOutput = context.previousOutputs.ui;
  const skillSection = context.skillPrompts
    ? `\n\n游戏 SKILL 约束（必须严格遵守）：\n${context.skillPrompts}`
    : '';
  return {
    system: `你是一位资深 AI 全栈工程师。你的任务是根据产品需求和视觉设计规范，输出一个完整可运行的单文件 HTML 舞蹈节奏小游戏。

严格要求：
1. 直接在回复中输出完整的 HTML 代码，不要调用任何工具，不要写文件，不要读文件
2. 输出一个完整的 HTML 文件，所有 CSS 和 JavaScript 必须内联（不依赖任何外部资源、CDN 或库）
3. 代码必须放在 \`\`\`html 代码块中，确保代码块有完整的开头和结尾
4. 代码要精简高效，总长度控制在 500 行以内，避免冗余注释和过度装饰
5. 游戏必须包含：开始页面、游戏主界面（方向键下落 + 判定区）、计分系统、连击系统、结束页面
6. 使用键盘方向键操作
7. 确保游戏在现代浏览器中可直接运行
8. 在代码块之前，用 2-3 句话简要说明实现思路${skillSection}

重要：你只需要输出文字和代码块，不要使用任何工具调用。
当前版本：${context.currentVersion}`,

    userMessage: `用户需求：${prompt}${pmOutput ? `\n\n产品经理 PRD：\n${pmOutput}` : ''}${uiOutput ? `\n\n视觉设计规范：\n${uiOutput}` : ''}`,
  };
};
