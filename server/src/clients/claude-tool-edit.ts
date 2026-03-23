/**
 * 带 edit_code tool 的 Claude API 调用
 *
 * 迭代时让模型通过 tool call 做精确替换（借鉴 Claude Code 的 Edit tool），
 * 而不是重写整个文件。未修改的代码原封不动保留在模板中。
 *
 * 注意：代理不支持 tool_choice: {type:'tool'} 和 {type:'any'}，
 * 只支持 {type:'auto'} 或不传 tool_choice。
 */
import Anthropic from '@anthropic-ai/sdk';
import vm from 'node:vm';
import { config } from '../config.js';
import type { StreamCallbacks } from './types.js';

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: config.anthropicAuthToken || config.anthropicApiKey,
      baseURL: config.anthropicBaseUrl,
    });
  }
  return client;
}

// edit_code tool 定义
const EDIT_TOOL: Anthropic.Tool = {
  name: 'edit_code',
  description: '对游戏代码进行精确修改。每次调用修改一处。old_code 必须精确匹配现有代码中的片段。',
  input_schema: {
    type: 'object' as const,
    properties: {
      old_code: { type: 'string', description: '要替换的原始代码片段（必须精确匹配现有代码）' },
      new_code: { type: 'string', description: '替换后的新代码' },
      description: { type: 'string', description: '这次修改的目的（简短说明）' },
    },
    required: ['old_code', 'new_code', 'description'],
  },
};

interface EditToolInput {
  old_code: string;
  new_code: string;
  description: string;
}

/** 精确替换 */
function applyEdit(code: string, oldCode: string, newCode: string): { success: boolean; code: string; error?: string } {
  const newLines = newCode.split('\n').length;
  if (newLines > 40) {
    return { success: false, code, error: `new_code 太长（${newLines} 行），请拆分为多个小编辑。` };
  }

  const count = code.split(oldCode).length - 1;
  if (count === 1) {
    return { success: true, code: code.replace(oldCode, newCode) };
  }
  if (count > 1) {
    return { success: false, code, error: `找到 ${count} 处匹配。请提供更多上下文使 old_code 唯一。` };
  }

  // count === 0: 尝试 trim 匹配
  const trimmedOld = oldCode.trim();
  if (trimmedOld && code.includes(trimmedOld)) {
    return { success: true, code: code.replace(trimmedOld, newCode.trim()) };
  }

  // 空白归一化匹配
  const lines = code.split('\n');
  const oldLines = trimmedOld.split('\n').map(l => l.trim());
  if (oldLines.length > 0 && oldLines[0].length > 0) {
    for (let i = 0; i <= lines.length - oldLines.length; i++) {
      let match = true;
      for (let j = 0; j < oldLines.length; j++) {
        if (lines[i + j].trim() !== oldLines[j]) { match = false; break; }
      }
      if (match) {
        const before = lines.slice(0, i).join('\n');
        const after = lines.slice(i + oldLines.length).join('\n');
        return { success: true, code: before + (before ? '\n' : '') + newCode.trim() + (after ? '\n' : '') + after };
      }
    }
  }

  return { success: false, code, error: `未找到匹配的代码片段。请确保 old_code 精确匹配现有代码。` };
}

const MAX_TOOL_ROUNDS = 20;

/**
 * 迭代时调用 Claude API，提供 edit_code tool 让模型做精确替换。
 * 模型通过多次 tool call 修改模板代码，未修改的部分原封不动。
 *
 * 注意：tool_choice 只用 auto（代理不支持 type:'tool' 和 type:'any'）
 */
export async function streamClaudeWithEditTool(
  systemPrompt: string,
  userMessage: string,
  baseCode: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<{ text: string; editedCode: string; editCount: number; stopReason: string }> {
  const anthropic = getClient();
  let currentCode = baseCode;
  let editCount = 0;
  let fullText = '';

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: userMessage },
  ];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    const response = await anthropic.messages.create({
      model: config.claudeModel,
      max_tokens: 16000,
      system: systemPrompt,
      messages,
      tools: [EDIT_TOOL],
      tool_choice: { type: 'auto' as const },
    }, { timeout: 10 * 60 * 1000 });

    console.log(`[EditTool] round ${round}: stop_reason=${response.stop_reason}, blocks=${response.content.length} [${response.content.map(b => b.type).join(',')}], usage=${JSON.stringify(response.usage)}`);

    const assistantContent: Anthropic.ContentBlock[] = response.content;
    let hasToolUse = false;
    const toolResults: Anthropic.ToolResultBlockParam[] = [];

    for (const block of assistantContent) {
      if (block.type === 'text') {
        fullText += block.text;
        callbacks.onText(block.text);
      } else if (block.type === 'tool_use' && block.name === 'edit_code') {
        hasToolUse = true;
        const input = block.input as EditToolInput;
        const desc = input.description || '修改代码';
        console.log(`[EditTool] round ${round}: tool_use desc="${desc}", old=${input.old_code?.length ?? 0}c, new=${input.new_code?.length ?? 0}c`);

        const result = applyEdit(currentCode, input.old_code, input.new_code);

        if (result.success) {
          // 语法校验
          const scriptMatch = result.code.match(/<script[^>]*>([\s\S]*)<\/script>/i);
          let syntaxOk = true;
          let syntaxErr = '';
          if (scriptMatch) {
            try { vm.compileFunction(scriptMatch[1]); } catch (e: any) {
              syntaxOk = false;
              syntaxErr = e.message || 'syntax error';
            }
          }

          if (syntaxOk) {
            currentCode = result.code;
            editCount++;
            const msg = `✅ 编辑 #${editCount}: ${desc}\n`;
            fullText += msg;
            callbacks.onText(msg);
            toolResults.push({
              type: 'tool_result',
              tool_use_id: block.id,
              content: `成功替换。已应用第 ${editCount} 个修改。`,
            });
          } else {
            const errMsg = `⚠ 编辑回滚（语法错误: ${syntaxErr}）\n`;
            fullText += errMsg;
            callbacks.onText(errMsg);
            toolResults.push({
              type: 'tool_result',
              tool_use_id: block.id,
              content: `替换已回滚: new_code 引入语法错误 (${syntaxErr})。请拆分为更小的修改。`,
              is_error: true,
            });
          }
        } else {
          const errMsg = `⚠ 编辑失败: ${result.error}\n`;
          fullText += errMsg;
          callbacks.onText(errMsg);
          toolResults.push({
            type: 'tool_result',
            tool_use_id: block.id,
            content: `替换失败: ${result.error}`,
            is_error: true,
          });
        }
      }
    }

    // 没有 tool use 或 end_turn → 模型完成编辑
    if (!hasToolUse || response.stop_reason === 'end_turn') {
      callbacks.onDone(fullText);
      return { text: fullText, editedCode: currentCode, editCount, stopReason: response.stop_reason || 'end_turn' };
    }

    // 继续对话
    messages.push({ role: 'assistant', content: assistantContent });
    messages.push({ role: 'user', content: toolResults });
  }

  console.warn(`[EditTool] 超过最大轮次 (${MAX_TOOL_ROUNDS})，已应用 ${editCount} 个编辑`);
  callbacks.onDone(fullText);
  return { text: fullText, editedCode: currentCode, editCount, stopReason: 'max_rounds' };
}
