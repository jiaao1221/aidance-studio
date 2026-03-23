import type { WebSocket } from 'ws';
import { getStreamFn } from './router.js';
import { pmPrompt } from './prompts/pm.js';
import { uiPrompt } from './prompts/ui.js';
import { devPrompt } from './prompts/dev.js';
import { qaPrompt } from './prompts/qa.js';
import { extractHtml, writeSandboxFile, getPreviewUrl } from './sandbox/manager.js';
import type { ClientMessage, AgentRole, ServerMessage } from './types.js';
import type { PromptBuilder } from './prompts/types.js';

const promptBuilders: Record<AgentRole, PromptBuilder> = {
  pm: pmPrompt,
  ui: uiPrompt,
  dev: devPrompt,
  qa: qaPrompt,
};

// Track active requests for abort support
const activeRequests = new Map<string, AbortController>();

function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

async function handleAgentInvoke(ws: WebSocket, msg: ClientMessage & { type: 'agent_invoke' }) {
  const { requestId, role, prompt, context } = msg;
  const builder = promptBuilders[role];
  if (!builder) {
    send(ws, { type: 'error', requestId, message: `未知的 Agent 角色: ${role}`, code: 'UNKNOWN_ROLE' });
    return;
  }

  const ac = new AbortController();
  activeRequests.set(requestId, ac);

  const { system, userMessage } = builder(prompt, context);
  let fullContent = '';

  try {
    const streamFn = getStreamFn(role);
    const streamResult = await streamFn(system, userMessage, {
      onText: (text) => {
        send(ws, { type: 'chunk', requestId, chunkType: 'text', content: text });
      },
      onDone: () => { /* handled below */ },
      onError: (err) => {
        send(ws, { type: 'error', requestId, message: err.message, code: 'STREAM_ERROR' });
      },
    }, ac.signal);
    fullContent = typeof streamResult === 'string' ? streamResult : streamResult.text;

    // For dev agent, extract HTML and write to sandbox
    let metadata: Record<string, unknown> | undefined;
    if (role === 'dev') {
      const html = extractHtml(fullContent);
      const codeBlockMatch = fullContent.match(/```(\w*)/);
      // 找到 ```html 的位置，打印其后 50 字符
      const htmlBlockStart = fullContent.indexOf('```html');
      const htmlBlockEnd = fullContent.lastIndexOf('```');
      console.log(`[Dev] fullContent length: ${fullContent.length}, code block tag: ${codeBlockMatch?.[1] ?? 'none'}, html extracted: ${html ? html.length + ' chars' : 'null'}`);
      console.log(`[Dev] block start pos: ${htmlBlockStart}, block end pos: ${htmlBlockEnd}, same: ${htmlBlockStart === htmlBlockEnd}`);
      if (htmlBlockStart >= 0) console.log(`[Dev] after \`\`\`html: [${JSON.stringify(fullContent.slice(htmlBlockStart, htmlBlockStart + 20))}]`);
      if (htmlBlockEnd >= 0) console.log(`[Dev] around last \`\`\`: [${JSON.stringify(fullContent.slice(htmlBlockEnd - 10, htmlBlockEnd + 10))}]`);
      if (html) {
        const version = context.currentVersion || 'v1.0';
        writeSandboxFile(version, html);
        metadata = { previewUrl: getPreviewUrl(version) };
      }
    }

    const deliverable = getDeliverable(role, fullContent);
    send(ws, {
      type: 'done',
      requestId,
      role,
      status: 'completed',
      content: fullContent,
      deliverable,
      metadata,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      send(ws, { type: 'error', requestId, message: '请求已取消', code: 'ABORTED' });
    } else {
      const message = err instanceof Error ? err.message : '未知错误';
      send(ws, { type: 'error', requestId, message, code: 'INVOKE_ERROR' });
    }
  } finally {
    activeRequests.delete(requestId);
  }
}

function getDeliverable(role: AgentRole, content: string): string {
  switch (role) {
    case 'pm': return '产品需求文档 (PRD)';
    case 'ui': return '视觉设计规范';
    case 'dev': return '游戏源代码 (HTML)';
    case 'qa': return '测试报告';
  }
}

export function handleWsConnection(ws: WebSocket) {
  console.log('[WS] 客户端已连接');

  ws.on('message', (data) => {
    console.log('[WS] 收到消息:', data.toString().substring(0, 200));
    try {
      const msg = JSON.parse(data.toString()) as ClientMessage;

      switch (msg.type) {
        case 'agent_invoke':
          handleAgentInvoke(ws, msg);
          break;
        case 'abort': {
          const ac = activeRequests.get(msg.requestId);
          if (ac) {
            ac.abort();
            console.log(`[WS] 已取消请求: ${msg.requestId}`);
          }
          break;
        }
        default:
          send(ws, { type: 'error', requestId: '', message: '未知消息类型', code: 'UNKNOWN_TYPE' });
      }
    } catch {
      send(ws, { type: 'error', requestId: '', message: '消息解析失败', code: 'PARSE_ERROR' });
    }
  });

  ws.on('close', (code, reason) => {
    console.log(`[WS] 客户端已断开, code: ${code}, reason: ${reason?.toString() || 'none'}`);
    // Abort all active requests for this connection
    for (const [id, ac] of activeRequests) {
      ac.abort();
      activeRequests.delete(id);
    }
  });
}
