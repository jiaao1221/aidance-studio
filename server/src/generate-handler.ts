import type { Request, Response } from 'express';
import { getStreamFn, streamClaudeMultiTurn } from './router.js';
import { streamClaude } from './clients/claude-client.js';
import { config } from './config.js';
import { extractHtml, writeSandboxFile, getPreviewUrl, readSandboxFile } from './sandbox/manager.js';
import { validateAndFixHtmlJs } from './sandbox/js-validator.js';
import { pmPrompt } from './prompts/pm.js';
import { uiPrompt } from './prompts/ui.js';
import { devPrompt, devEditPrompt } from './prompts/dev.js';
import { streamClaudeWithEditTool } from './clients/claude-tool-edit.js';
import { qaPrompt } from './prompts/qa.js';
import type { AgentRole } from './types.js';
import type { StreamCallbacks } from './clients/types.js';

const ROLE_ORDER: AgentRole[] = ['pm', 'ui', 'dev', 'qa'];
const DELIVERABLES: Record<AgentRole, string> = {
  pm: '产品需求文档 (PRD)',
  ui: 'UI 设计文档',
  dev: '游戏源代码 (HTML)',
  qa: '测试报告',
};

/**
 * 模拟流式输出预置内容，根据内容长度动态调节速度
 * targetSeconds: 目标输出时长（秒），默认根据角色自动选择
 */
async function streamPresetContent(
  content: string,
  onText: (text: string) => void,
  signal: AbortSignal,
  targetSeconds?: number,
): Promise<void> {
  // 根据内容长度自动选择目标时长：短文档 15-20s，长代码 25-35s
  const target = targetSeconds ?? (content.length > 5000 ? 30 : 18);
  // 每 chunk 15-30 字符
  const avgChunk = 22;
  const totalChunks = Math.ceil(content.length / avgChunk);
  const baseDelay = Math.max(15, (target * 1000) / totalChunks);

  let pos = 0;
  while (pos < content.length && !signal.aborted) {
    const chunkSize = Math.min(15 + Math.floor(Math.random() * 15), content.length - pos);
    const chunk = content.slice(pos, pos + chunkSize);
    onText(chunk);
    pos += chunkSize;
    // 随机波动 ±30% 让节奏更自然
    const jitter = baseDelay * (0.7 + Math.random() * 0.6);
    await new Promise(r => setTimeout(r, jitter));
  }
}

/**
 * 清理 PM/UI/QA 输出：截掉代码块、工具调用等非文档内容
 */
function cleanNonDevOutput(content: string): string {
  // 截断：遇到代码块、工具调用、"开始实现/开发"等标记就停止
  const cutPatterns = [
    /\n---\s*\n[\s\S]*?(?:开始|实现|开发|编码)/,  // "---\n\nPRD 确认完毕，开始实现"
    /<tool_call>/,
    /```(?:html|css|js|javascript|typescript|tsx)/,
    /\{"name":\s*"fs(?:Write|Append)/,
    /<!DOCTYPE\s+html/i,
  ];
  let cleaned = content;
  for (const pattern of cutPatterns) {
    const match = cleaned.match(pattern);
    if (match?.index !== undefined) {
      cleaned = cleaned.substring(0, match.index);
    }
  }
  // 移除所有残留的代码块（```...```）
  cleaned = cleaned.replace(/```[\s\S]*?```/g, '');
  // 移除未闭合的代码块（```开头但没有结尾）
  cleaned = cleaned.replace(/```[\s\S]*$/g, '');
  return cleaned.trim();
}

/**
 * 统一 Agent 调用：全部走 Claude API（通过 router 路由到配置的后端）
 */
async function runAgent(
  role: AgentRole,
  systemPrompt: string,
  userMessage: string,
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<{ text: string; stopReason: string }> {
  let fullText = '';
  const callbacks: StreamCallbacks = {
    onText: (t) => { fullText += t; onText(t); },
    onDone: () => {},
    onError: (err) => console.error(`[Generate] ${role} API error:`, err.message),
  };

  let result: unknown;
  if (role === 'dev') {
    // Dev 走配置的后端（可能是 CLI，需要工具能力）
    const streamFn = getStreamFn(role);
    result = await streamFn(systemPrompt, userMessage, callbacks, signal);
  } else {
    // PM/UI/QA 直接走 Claude API，避免 CLI/IDE 注入的系统指令污染输出
    result = await streamClaude(systemPrompt, userMessage, callbacks, signal);
  }

  // streamFn 可能返回 StreamResult 或 string
  if (!fullText && result && typeof result === 'object' && 'text' in result) {
    fullText = (result as { text: string }).text;
  } else if (!fullText && typeof result === 'string') {
    fullText = result;
  }
  const stopReason = (result && typeof result === 'object' && 'stopReason' in result)
    ? (result as { stopReason: string }).stopReason : 'end_turn';
  return { text: fullText, stopReason };
}

/**
 * 检测 HTML 代码是否被截断（不仅看 </html>，还检查 JS 大括号是否匹配）
 */
function isHtmlTruncated(html: string): boolean {
  if (!html) return true;
  if (!html.match(/<\/html>\s*$/i)) return true;
  // 检查 <script> 内的大括号是否匹配
  const scriptMatch = html.match(/<script[^>]*>([\s\S]*)<\/script>/i);
  if (scriptMatch) {
    const js = scriptMatch[1];
    let depth = 0;
    for (const ch of js) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
    if (depth !== 0) return true;
  }
  return false;
}

/**
 * 致命检查：游戏是否根本不可玩（代码截断、关键函数缺失等）
 * 返回致命问题列表，空数组表示基本可玩
 */
function checkFatalIssues(html: string): string[] {
  const fatal: string[] = [];
  if (!html || html.length < 500) {
    fatal.push('代码过短，不足以构成完整游戏');
    return fatal;
  }
  // 1. 代码截断
  if (isHtmlTruncated(html)) {
    fatal.push('代码被截断，JS 大括号不匹配或缺少 </html>');
  }
  // 2. 检查 <script> 是否存在
  const scriptMatch = html.match(/<script[^>]*>([\s\S]*)<\/script>/i);
  if (!scriptMatch) {
    fatal.push('缺少 <script> 标签，没有游戏逻辑');
    return fatal;
  }
  const js = scriptMatch[1];
  // 3. 检查按钮/事件绑定：页面有按钮但 JS 中没有对应的事件绑定
  const btnIds = [...html.matchAll(/id=["']([^"']*btn[^"']*|[^"']*start[^"']*|[^"']*restart[^"']*|[^"']*begin[^"']*)["']/gi)]
    .map(m => m[1]);
  for (const btnId of btnIds) {
    const hasHandler = js.includes(`'${btnId}'`) || js.includes(`"${btnId}"`) || js.includes(`getElementById('${btnId}')`) || js.includes(`getElementById("${btnId}")`);
    if (!hasHandler) {
      fatal.push(`按钮 #${btnId} 没有事件绑定，点击无响应`);
    }
  }
  // 4. 检查 onclick 引用的函数是否存在
  const onclickFns = [...html.matchAll(/onclick=["'](\w+)\(\)/g)].map(m => m[1]);
  for (const fn of onclickFns) {
    const fnDefined = js.includes(`function ${fn}`) || js.includes(`${fn}=`) || js.includes(`${fn} =`);
    if (!fnDefined) {
      fatal.push(`onclick 引用的函数 ${fn}() 未定义`);
    }
  }
  // 5. 检查是否有 requestAnimationFrame 或 setInterval（游戏循环）
  const hasGameLoop = js.includes('requestAnimationFrame') || js.includes('setInterval');
  if (!hasGameLoop) {
    fatal.push('缺少游戏循环（无 requestAnimationFrame 或 setInterval）');
  }
  // 6. 检查 canvas 引用但未获取 context
  if (html.includes('<canvas') && !js.includes('getContext')) {
    fatal.push('有 canvas 元素但未调用 getContext，无法绘制');
  }
  // 7. JS 语法错误（自动修复后仍存在的）
  const jsCheck = validateAndFixHtmlJs(html);
  if (!jsCheck.valid) {
    for (const err of jsCheck.errors) {
      fatal.push(`JS 语法错误: ${err}`);
    }
  }
  return fatal;
}

/**
 * Dev 代码截断续写（最多 2 轮）
 */
async function continueIfTruncated(
  html: string,
  fullText: string,
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<{ html: string; fullText: string }> {
  const MAX_CONTINUE = 2;
  for (let i = 0; i < MAX_CONTINUE; i++) {
    if (signal.aborted) break;
    if (!html || html.match(/<\/html>\s*$/i)) break;
    // 额外检查 JS 大括号是否匹配
    if (!isHtmlTruncated(html)) break;

    console.log(`[Generate] dev 代码被截断 (round ${i + 1}), html=${html.length} chars，自动续写...`);
    const lastChunk = html.slice(-1500);
    let contText = '';
    await streamClaudeMultiTurn(
      '你是代码续写助手。用户的 HTML 代码被截断了，你需要从断点处继续输出剩余代码。只输出纯代码，不要输出任何解释、注释或 markdown 标记。不要重复已有代码。直接从断点续写到 </html> 结束。',
      [{ role: 'user', content: `以下 HTML 代码被截断了，请从断点处继续输出剩余代码直到 </html>。只输出纯代码，不要任何解释文字或 markdown 标记：\n\n...${lastChunk}` }],
      {
        onText: (t) => { contText += t; onText(t); },
        onDone: () => {},
        onError: (err) => console.error('[Generate] dev continue error:', err.message),
      },
      signal,
    );
    if (!contText) break;

    let cleanCont = contText;
    cleanCont = cleanCont.replace(/^[\s\S]*?```[Hh][Tt][Mm][Ll]?\s*\n/, '');
    cleanCont = cleanCont.replace(/```\s*$/, '');
    cleanCont = cleanCont.replace(/^[^<{\/\w\s;(]*[\u4e00-\u9fff].*\n/gm, '');

    if (cleanCont.trim()) {
      html += cleanCont;
      fullText += contText;
      console.log(`[Generate] dev 续写完成: +${cleanCont.length} chars, html total=${html.length}`);
    } else {
      break;
    }
  }
  return { html, fullText };
}

/**
 * 解析 QA 报告中的问题标记
 * QA 输出末尾应包含 <!-- ISSUES: 问题1 | 问题2 --> 或 <!-- ISSUES: NONE -->
 */
function parseQaIssues(qaContent: string): string[] {
  // 优先匹配 <!-- ISSUES: ... --> 标记
  const match = qaContent.match(/<!--\s*ISSUES:\s*([\s\S]*?)-->/i);
  if (match) {
    const raw = match[1].trim();
    if (raw.toUpperCase() === 'NONE') return [];
    return raw.split('|').map(s => s.trim()).filter(Boolean);
  }
  // Fallback：从"严重问题"章节提取编号列表项
  const severeMatch = qaContent.match(/严重问题[\s\S]*?(?=##|$)/i);
  if (severeMatch) {
    const items = severeMatch[0].match(/\d+\.\s*\*\*([^*]+)\*\*/g);
    if (items && items.length > 0) {
      return items.map(s => s.replace(/^\d+\.\s*\*\*/, '').replace(/\*\*$/, '').trim()).filter(Boolean);
    }
  }
  return [];
}

export async function handleGenerate(req: Request, res: Response) {
  const { requestId, prompt, gameType, context } = req.body;
  const version = context?.currentVersion || 'v1.0';
  console.log(`[Generate] 收到请求: requestId=${requestId}, gameType=${gameType}, prompt=${prompt?.substring(0, 80)}`);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const ac = new AbortController();
  let clientDisconnected = false;
  res.on('close', () => { if (!res.writableFinished) { clientDisconnected = true; ac.abort(); } });

  const keepAlive = setInterval(() => { if (!clientDisconnected) res.write(': keepalive\n\n'); }, 15000);

  function send(data: Record<string, unknown>) {
    if (clientDisconnected) return;
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  const roleContents: Record<AgentRole, string> = { pm: '', ui: '', dev: '', qa: '' };
  let devHtmlFinal = '';

  // 构建 prompt context（供 prompt builder 使用）
  const promptCtx = {
    currentVersion: version,
    previousOutputs: {} as Partial<Record<AgentRole, string>>,
    skillPrompts: '',
    codeTemplate: context?.codeTemplate ?? '',
  };

  const presetDocs = context?.presetDocs;

  try {
    // ── 1. PM ──
    if (!clientDisconnected) {
      send({ type: 'phase_start', role: 'pm', requestId });

      if (presetDocs?.pmDoc) {
        // 首轮预置：直接流式输出预置 PM 文档
        await streamPresetContent(presetDocs.pmDoc,
          (text) => send({ type: 'chunk', requestId, role: 'pm', chunkType: 'text', content: text }),
          ac.signal);
        roleContents.pm = presetDocs.pmDoc;
        console.log(`[Generate] pm 使用预置文档: ${roleContents.pm.length} chars`);
      } else {
        const pmSkill = context?.skillPrompts?.pm ?? '';
        promptCtx.skillPrompts = pmSkill;
        const pm = pmPrompt(prompt, promptCtx);

        const pmResult = await runAgent('pm', pm.system, pm.userMessage,
          (text) => send({ type: 'chunk', requestId, role: 'pm', chunkType: 'text', content: text }),
          ac.signal);
        roleContents.pm = cleanNonDevOutput(pmResult.text);
        console.log(`[Generate] pm 完成: ${roleContents.pm.length} chars`);
      }

      send({ type: 'phase_done', requestId, role: 'pm', content: roleContents.pm, deliverable: DELIVERABLES.pm });
    }

    // ── 2. UI（基于 PM 的 PRD）──
    if (!clientDisconnected) {
      send({ type: 'phase_start', role: 'ui', requestId });

      if (presetDocs?.uiDoc) {
        await streamPresetContent(presetDocs.uiDoc,
          (text) => send({ type: 'chunk', requestId, role: 'ui', chunkType: 'text', content: text }),
          ac.signal);
        roleContents.ui = presetDocs.uiDoc;
        console.log(`[Generate] ui 使用预置文档: ${roleContents.ui.length} chars`);
      } else {
        const uiSkill = context?.skillPrompts?.ui ?? '';
        promptCtx.skillPrompts = uiSkill;
        promptCtx.previousOutputs = { pm: roleContents.pm };
        const ui = uiPrompt(prompt, promptCtx);
        const uiUserMsg = `以下是产品需求文档(PRD):\n${roleContents.pm}\n\n${uiSkill ? `UI 重点提示: ${uiSkill}\n\n` : ''}${ui.userMessage}`;

        const uiResult = await runAgent('ui', ui.system, uiUserMsg,
          (text) => send({ type: 'chunk', requestId, role: 'ui', chunkType: 'text', content: text }),
          ac.signal);
        roleContents.ui = cleanNonDevOutput(uiResult.text);
        console.log(`[Generate] ui 完成: ${roleContents.ui.length} chars`);
      }

      send({ type: 'phase_done', requestId, role: 'ui', content: roleContents.ui, deliverable: DELIVERABLES.ui });
    }

    // ── 3. Dev（基于 PRD + UI 设计）──
    if (!clientDisconnected) {
      send({ type: 'phase_start', role: 'dev', requestId });

      if (presetDocs && context?.codeTemplate) {
        // 首轮预置：直接输出代码模板
        const devOutput = `基于预置模板生成游戏代码。\n\n\`\`\`html\n${context.codeTemplate}\n\`\`\``;
        await streamPresetContent(devOutput,
          (text) => send({ type: 'chunk', requestId, role: 'dev', chunkType: 'text', content: text }),
          ac.signal);
        roleContents.dev = devOutput;
        devHtmlFinal = context.codeTemplate;
        writeSandboxFile(version, devHtmlFinal);
        send({ type: 'preview_ready', requestId, previewUrl: getPreviewUrl(version) });
        console.log(`[Generate] dev 使用预置模板: ${devHtmlFinal.length} chars`);
      } else {
        const devSkill = context?.skillPrompts?.dev ?? '';
        // 迭代时：优先用上一版本的实际代码作为模板基础
        let effectiveTemplate = context?.codeTemplate ?? '';
        if (!presetDocs && version !== 'v1.0') {
          const prevVer = 'v1.' + (parseInt(version.replace('v1.', '')) - 1);
          const prevHtml = readSandboxFile(prevVer);
          if (prevHtml) {
            effectiveTemplate = prevHtml;
            console.log(`[Generate] dev 迭代：使用上一版本 ${prevVer} 的代码 (${prevHtml.length} chars)`);
          }
        }
        promptCtx.skillPrompts = devSkill;
        promptCtx.codeTemplate = effectiveTemplate;
        promptCtx.previousOutputs = { pm: roleContents.pm, ui: roleContents.ui };

        let devHtml = '';

        // 迭代且有模板时：用 tool edit 模式（精确替换，不重写全文）
        if (effectiveTemplate && version !== 'v1.0') {
          const editDev = devEditPrompt(prompt, promptCtx);
          const editUserMsg = `${editDev.userMessage}\n\nPRD 摘要：${roleContents.pm.substring(0, 500)}\nUI 摘要：${roleContents.ui.substring(0, 500)}`;
          console.log(`[Generate] dev 迭代：使用 tool edit 模式`);

          try {
            const editResult = await streamClaudeWithEditTool(
              editDev.system, editUserMsg, effectiveTemplate,
              {
                onText: (text) => send({ type: 'chunk', requestId, role: 'dev', chunkType: 'text', content: text }),
                onDone: () => {},
                onError: (err) => console.error(`[Generate] dev edit tool error:`, err.message),
              },
              ac.signal,
            );
            roleContents.dev = editResult.text;

            if (editResult.editCount > 0) {
              devHtml = editResult.editedCode;
              console.log(`[Generate] dev tool edit 完成: ${editResult.editCount} 个编辑, ${devHtml.length} chars, template=${effectiveTemplate.length} chars`);
              // 完整性检查：只检查截断和语法，不检查大小（tool edit 可能合理地增减代码量）
              const truncated = isHtmlTruncated(devHtml);
              if (truncated) {
                console.log(`[Generate] tool edit 产出代码被截断，尝试续写...`);
                const cont = await continueIfTruncated(devHtml, editResult.text,
                  (text) => send({ type: 'chunk', requestId, role: 'dev', chunkType: 'text', content: text }),
                  ac.signal);
                devHtml = cont.html;
              }
              // 语法检查 + 自动修复
              const finalCheck = validateAndFixHtmlJs(devHtml);
              if (finalCheck.fixesApplied.length > 0) {
                devHtml = finalCheck.html;
                console.log(`[Generate] tool edit 自动修复: ${finalCheck.fixesApplied.join(', ')}`);
              }
              // 续写后仍截断或语法错误 → 兜底
              if (isHtmlTruncated(devHtml) || !finalCheck.valid) {
                console.log(`[Generate] tool edit 产出代码仍有问题 (truncated=${isHtmlTruncated(devHtml)}, valid=${finalCheck.valid})，标记为需要 fallback`);
                devHtml = effectiveTemplate;
              }
            } else {
              // 模型没成功编辑，fallback 到提取 HTML
              console.log(`[Generate] dev tool edit 无编辑，fallback 到提取 HTML`);
              devHtml = extractHtml(editResult.text) ?? '';
              // 截断续写
              if (devHtml && isHtmlTruncated(devHtml)) {
                console.log(`[Generate] tool edit fallback HTML 被截断，自动续写...`);
                const cont = await continueIfTruncated(devHtml, editResult.text,
                  (text) => send({ type: 'chunk', requestId, role: 'dev', chunkType: 'text', content: text }),
                  ac.signal);
                devHtml = cont.html;
                roleContents.dev = cont.fullText;
              }
              // 大小检查：提取的 HTML 太小说明不完整
              if (!devHtml || devHtml.length < effectiveTemplate.length * 0.9) {
                console.log(`[Generate] fallback HTML 不完整 (${devHtml?.length || 0} vs ${effectiveTemplate.length})，使用原模板`);
                devHtml = effectiveTemplate;
              }
            }
          } catch (editErr) {
            const msg = editErr instanceof Error ? editErr.message : String(editErr);
            if (msg === 'Aborted' || msg.includes('AbortError')) throw editErr;
            console.error(`[Generate] dev tool edit 异常: ${msg}，保留原模板`);
            devHtml = effectiveTemplate;
          }

          // tool edit 未产出有效修改 → 保留原模板（不 fallback 到全文输出）
          if (!devHtml || devHtml === effectiveTemplate) {
            console.log(`[Generate] tool edit 未产出有效修改，保留原模板`);
            devHtml = effectiveTemplate;
          }
        } else {
          // 首次生成或无模板：走原有的全文输出模式
          const dev = devPrompt(prompt, promptCtx);
          const devUserMsg = `产品需求文档(PRD):\n${roleContents.pm}\n\nUI设计文档:\n${roleContents.ui}\n\n${dev.userMessage}`;

          const devResult = await runAgent('dev', dev.system, devUserMsg,
            (text) => send({ type: 'chunk', requestId, role: 'dev', chunkType: 'text', content: text }),
            ac.signal);
          roleContents.dev = devResult.text;

          devHtml = extractHtml(roleContents.dev) ?? '';
          if (devHtml && isHtmlTruncated(devHtml)) {
            const cont = await continueIfTruncated(devHtml, roleContents.dev,
              (text) => send({ type: 'chunk', requestId, role: 'dev', chunkType: 'text', content: text }),
              ac.signal);
            devHtml = cont.html;
            roleContents.dev = cont.fullText;
          }
        }

        if (devHtml) {
          // 最终安全检查：如果迭代产出的代码被截断，用原模板兜底
          if (effectiveTemplate && version !== 'v1.0') {
            if (isHtmlTruncated(devHtml)) {
              console.log(`[Generate] 最终安全检查：devHtml 被截断，使用原模板`);
              devHtml = effectiveTemplate;
            }
          }
          // JS 自动修复（重复声明、未声明变量）— 跳过原模板兜底的情况
          if (devHtml !== effectiveTemplate) {
            const jsResult = validateAndFixHtmlJs(devHtml);
            if (jsResult.fixesApplied.length > 0) {
              devHtml = jsResult.html;
              console.log(`[Generate] JS 自动修复: ${jsResult.fixesApplied.join(', ')}`);
            }
          }
          devHtmlFinal = devHtml;
          writeSandboxFile(version, devHtml);
          send({ type: 'preview_ready', requestId, previewUrl: getPreviewUrl(version) });
          console.log(`[Generate] 预览已就绪: ${getPreviewUrl(version)}, ${devHtml.length} chars`);
        }
        console.log(`[Generate] dev 完成: ${roleContents.dev.length} chars, html=${devHtml.length}`);
      }

      send({ type: 'phase_done', requestId, role: 'dev', content: roleContents.dev, deliverable: DELIVERABLES.dev });
    }

    // ── 4. QA（基于 Dev 代码验证）──
    if (!clientDisconnected && devHtmlFinal) {
      send({ type: 'phase_start', role: 'qa', requestId });

      if (presetDocs?.qaReport) {
        await streamPresetContent(presetDocs.qaReport,
          (text) => send({ type: 'chunk', requestId, role: 'qa', chunkType: 'text', content: text }),
          ac.signal);
        roleContents.qa = presetDocs.qaReport;
        send({ type: 'phase_done', requestId, role: 'qa', content: roleContents.qa, deliverable: DELIVERABLES.qa });
        console.log(`[Generate] qa 使用预置报告: ${roleContents.qa.length} chars`);
      } else {
        const qaSkill = context?.skillPrompts?.qa ?? '';
        promptCtx.skillPrompts = qaSkill;
        promptCtx.previousOutputs = { pm: roleContents.pm, ui: roleContents.ui, dev: roleContents.dev };
        const qa = qaPrompt(prompt, promptCtx);
        const qaSystem = qa.system;
        const qaUserMsg = `以下是游戏代码，请进行代码审查和测试验证:\n\`\`\`html\n${devHtmlFinal}\n\`\`\`\n\n${qaSkill ? `QA 重点方向: ${qaSkill}\n\n` : ''}${qa.userMessage}`;

        const qaResult = await runAgent('qa', qaSystem, qaUserMsg,
          (text) => send({ type: 'chunk', requestId, role: 'qa', chunkType: 'text', content: text }),
          ac.signal);
        roleContents.qa = qaResult.text;

        send({ type: 'phase_done', requestId, role: 'qa', content: roleContents.qa, deliverable: DELIVERABLES.qa });
        console.log(`[Generate] qa 完成: ${roleContents.qa.length} chars`);

      // ── 5. QA 驱动修复 + 致命检查 ──
      const issues = parseQaIssues(roleContents.qa);
      // 也做静态致命检查
      const initialFatal = checkFatalIssues(devHtmlFinal);
      if (initialFatal.length > 0) {
        console.log(`[Generate] 致命检查发现 ${initialFatal.length} 个问题: ${initialFatal.join(', ')}`);
        for (const f of initialFatal) {
          if (!issues.includes(f)) issues.push(f);
        }
      }

      if (issues.length > 0 && !clientDisconnected) {
        console.log(`[Generate] QA/致命检查发现 ${issues.length} 个问题，启动修复循环`);
        const MAX_FIX = 3;          // 常规上限
        const ABSOLUTE_MAX = 5;     // 致命问题绝对上限
        const fixEditPromptCtx = { ...promptCtx, skillPrompts: context?.skillPrompts?.dev ?? '' };

        let fixRound = 0;
        while (fixRound < ABSOLUTE_MAX && !clientDisconnected) {
          fixRound++;
          const isFatalRound = fixRound > MAX_FIX;
          if (isFatalRound) {
            console.log(`[Generate] 超出常规修复上限，但存在致命问题，继续修复 (round ${fixRound})`);
          }
          console.log(`[Generate] 修复轮次 ${fixRound}/${isFatalRound ? ABSOLUTE_MAX : MAX_FIX}`);
          send({ type: 'fix_start', requestId, round: fixRound });

          // Dev 修复：统一走 tool edit 模式
          const fixIssueList = issues.map((s, i) => `${i + 1}. ${s}`).join('\n');
          const fixEditDev = devEditPrompt(
            `修复以下问题：\n${fixIssueList}\n\n原始需求：${prompt}`,
            { ...fixEditPromptCtx, codeTemplate: devHtmlFinal },
          );
          const fixEditUserMsg = `产品需求文档(PRD):\n${roleContents.pm}\n\nUI设计文档:\n${roleContents.ui}\n\n${fixEditDev.userMessage}`;

          try {
            const fixEditResult = await streamClaudeWithEditTool(
              fixEditDev.system, fixEditUserMsg, devHtmlFinal,
              {
                onText: (text) => send({ type: 'chunk', requestId, role: 'dev', chunkType: 'text', content: text }),
                onDone: () => {},
                onError: (err) => console.error(`[Generate] fix round ${fixRound} edit tool error:`, err.message),
              },
              ac.signal,
            );
            roleContents.dev = fixEditResult.text;

            if (fixEditResult.editCount > 0) {
              let fixedHtml = fixEditResult.editedCode;
              console.log(`[Generate] 修复轮次 ${fixRound}: ${fixEditResult.editCount} 个编辑, ${fixedHtml.length} chars`);
              // 语法检查 + 自动修复
              const fixJsResult = validateAndFixHtmlJs(fixedHtml);
              if (fixJsResult.fixesApplied.length > 0) {
                fixedHtml = fixJsResult.html;
                console.log(`[Generate] 修复轮次 ${fixRound} JS 自动修复: ${fixJsResult.fixesApplied.join(', ')}`);
              }
              devHtmlFinal = fixedHtml;
              writeSandboxFile(version, fixedHtml);
              send({ type: 'preview_ready', requestId, previewUrl: getPreviewUrl(version) });
              console.log(`[Generate] 修复轮次 ${fixRound} 完成 (tool edit): ${fixedHtml.length} chars`);
            } else {
              console.log(`[Generate] 修复轮次 ${fixRound}: tool edit 无有效编辑`);
            }
          } catch (fixErr) {
            const msg = fixErr instanceof Error ? fixErr.message : String(fixErr);
            if (msg === 'Aborted' || msg.includes('AbortError')) throw fixErr;
            console.error(`[Generate] 修复轮次 ${fixRound}: 异常: ${msg}`);
            break;
          }

          send({ type: 'fix_done', requestId, round: fixRound });

          // 致命检查（静态分析，不需要调 API）
          const fatalAfterFix = checkFatalIssues(devHtmlFinal);
          if (fatalAfterFix.length > 0) {
            console.log(`[Generate] 修复后仍有致命问题: ${fatalAfterFix.join(', ')}`);
            issues.length = 0;
            issues.push(...fatalAfterFix);
            continue; // 无条件继续修复
          }

          // 致命问题已解决，做 QA 验证
          if (devHtmlFinal && !clientDisconnected) {
            // 通知前端 QA 重新验证开始
            send({ type: 'phase_start', role: 'qa', requestId });
            let reQaText = '';
            const reQaUserMsg = `以下是修复后的游戏代码，请重新验证:\n\`\`\`html\n${devHtmlFinal}\n\`\`\`\n\n${qa.userMessage}`;
            await streamClaudeMultiTurn(
              qaSystem,
              [{ role: 'user', content: reQaUserMsg }],
              {
                onText: (t) => { reQaText += t; send({ type: 'chunk', requestId, role: 'qa', chunkType: 'text', content: t }); },
                onDone: () => {},
                onError: (err) => console.error(`[Generate] re-qa round ${fixRound} error:`, err.message),
              },
              ac.signal,
            );
            roleContents.qa = reQaText;
            send({ type: 'phase_done', requestId, role: 'qa', content: reQaText, deliverable: DELIVERABLES.qa });
            const reIssues = parseQaIssues(reQaText);
            if (reIssues.length === 0) {
              console.log(`[Generate] 修复后 QA 通过，结束修复循环`);
              break;
            }
            // 常规问题超过上限就停
            if (fixRound >= MAX_FIX) {
              console.log(`[Generate] 已达常规修复上限 ${MAX_FIX}，剩余 ${reIssues.length} 个非致命问题，结束`);
              break;
            }
            issues.length = 0;
            issues.push(...reIssues);
            console.log(`[Generate] 修复后仍有 ${reIssues.length} 个问题，继续修复`);
          }
        }
      }
      } // end else (non-preset QA)
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (!(err instanceof DOMException && err.name === 'AbortError')) {
      send({ type: 'error', requestId, message });
    }
  }

  // 最终元数据
  let metadata: Record<string, unknown> | undefined;
  if (devHtmlFinal) {
    metadata = { previewUrl: getPreviewUrl(version) };
  } else {
    const html = extractHtml(roleContents.dev);
    if (html) { writeSandboxFile(version, html); metadata = { previewUrl: getPreviewUrl(version) }; }
  }

  send({
    type: 'all_done', requestId, metadata,
    roleContents: Object.fromEntries(ROLE_ORDER.map(r => [r, { content: roleContents[r], deliverable: DELIVERABLES[r] }])),
  });

  clearInterval(keepAlive);
  res.end();
  console.log(`[Generate] 完成: ${ROLE_ORDER.map(r => `${r}=${roleContents[r].length}`).join(', ')}`);
}
