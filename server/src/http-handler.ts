import type { Request, Response } from 'express';
import { getStreamFn } from './router.js';
import { pmPrompt } from './prompts/pm.js';
import { uiPrompt } from './prompts/ui.js';
import { devPrompt } from './prompts/dev.js';
import { qaPrompt } from './prompts/qa.js';
import { extractHtml, writeSandboxFile, getPreviewUrl } from './sandbox/manager.js';
import type { AgentRole } from './types.js';
import type { PromptBuilder } from './prompts/types.js';

const promptBuilders: Record<AgentRole, PromptBuilder> = {
  pm: pmPrompt,
  ui: uiPrompt,
  dev: devPrompt,
  qa: qaPrompt,
};

function getDeliverable(role: AgentRole): string {
  switch (role) {
    case 'pm': return '产品需求文档 (PRD)';
    case 'ui': return '视觉设计规范';
    case 'dev': return '游戏源代码 (HTML)';
    case 'qa': return '测试报告';
  }
}

export async function handleHttpInvoke(req: Request, res: Response) {
  const { role, prompt, context, requestId } = req.body;
  console.log(`[SSE] 收到请求: role=${role}, requestId=${requestId}`);

  const builder = promptBuilders[role as AgentRole];
  if (!builder) {
    res.status(400).json({ type: 'error', requestId, message: `未知的 Agent 角色: ${role}` });
    return;
  }

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const ac = new AbortController();
  let clientDisconnected = false;
  let streamStarted = false;
  res.on('close', () => {
    console.log(`[SSE] res close 事件: requestId=${requestId}, streamStarted=${streamStarted}`);
    if (streamStarted && !res.writableFinished) {
      clientDisconnected = true;
      ac.abort();
    }
  });

  // Keep-alive to prevent proxy/firewall timeout
  const keepAlive = setInterval(() => {
    if (!clientDisconnected) {
      res.write(': keepalive\n\n');
    }
  }, 15000);

  const { system, userMessage } = builder(prompt, context);
  let fullContent = '';

  try {
    const streamFn = getStreamFn(role as AgentRole);
    console.log(`[SSE] 开始调用 streamFn: role=${role}`);
    streamStarted = true;
    const streamResult = await streamFn(system, userMessage, {
      onText: (text) => {
        if (clientDisconnected) return;
        const data = JSON.stringify({ type: 'chunk', requestId, chunkType: 'text', content: text });
        res.write(`data: ${data}\n\n`);
      },
      onDone: () => { /* handled below */ },
      onError: (err) => {
        if (clientDisconnected) return;
        const data = JSON.stringify({ type: 'error', requestId, message: err.message });
        res.write(`data: ${data}\n\n`);
      },
    }, ac.signal);
    fullContent = typeof streamResult === 'string' ? streamResult : streamResult.text;

    // For dev agent, extract HTML and write to sandbox
    let metadata: Record<string, unknown> | undefined;
    if (role === 'dev') {
      const html = extractHtml(fullContent);
      if (html) {
        const version = context?.currentVersion || 'v1.0';
        writeSandboxFile(version, html);
        metadata = { previewUrl: getPreviewUrl(version) };
      }
    }

    if (!clientDisconnected) {
      const deliverable = getDeliverable(role as AgentRole);
      const doneData = JSON.stringify({
        type: 'done', requestId, role, status: 'completed',
        content: fullContent, deliverable, metadata,
      });
      res.write(`data: ${doneData}\n\n`);
      console.log(`[SSE] 完成: role=${role}, content length=${fullContent.length}`);
    }
  } catch (err) {
    const isAbort = (err instanceof Error && err.name === 'AbortError') ||
                    (err instanceof DOMException && err.name === 'AbortError');
    if (isAbort) {
      console.log(`[SSE] 请求已取消: requestId=${requestId}`);
      if (!clientDisconnected) {
        res.write(`data: ${JSON.stringify({ type: 'error', requestId, message: '请求已取消' })}\n\n`);
      }
    } else {
      const message = err instanceof Error ? err.message : '未知错误';
      console.error(`[SSE] 错误: requestId=${requestId}, message=${message}`);
      if (!clientDisconnected) {
        res.write(`data: ${JSON.stringify({ type: 'error', requestId, message })}\n\n`);
      }
    }
  } finally {
    clearInterval(keepAlive);
    res.end();
  }
}
