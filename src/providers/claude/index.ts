import type { AgentProvider, AgentRequest, AgentChunk, AgentResponse } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE || '';

let reqCounter = 0;

export class ClaudeProvider implements AgentProvider {
  readonly name = 'claude';

  async invoke(
    request: AgentRequest,
    onChunk: (chunk: AgentChunk) => void,
    signal?: AbortSignal,
  ): Promise<AgentResponse> {
    const requestId = `req_${Date.now()}_${++reqCounter}`;

    const resp = await fetch(`${API_BASE}/api/invoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'agent_invoke',
        requestId,
        role: request.role,
        prompt: request.prompt,
        context: request.context,
      }),
      signal,
    });

    if (!resp.ok) {
      throw new Error(`后端请求失败: ${resp.status} ${resp.statusText}`);
    }

    const reader = resp.body?.getReader();
    if (!reader) throw new Error('无法读取响应流');

    const decoder = new TextDecoder();
    let buffer = '';
    let result: AgentResponse | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const msg = JSON.parse(line.slice(6));
          switch (msg.type) {
            case 'chunk':
              onChunk({ type: msg.chunkType, content: msg.content });
              break;
            case 'done':
              result = {
                role: msg.role,
                status: msg.status,
                content: msg.content,
                deliverable: msg.deliverable,
                metadata: msg.metadata,
              };
              break;
            case 'error':
              throw new Error(msg.message);
          }
        } catch (e) {
          if (e instanceof Error && e.message !== 'Unexpected end of JSON input') throw e;
        }
      }
    }

    if (!result) throw new Error('未收到完成响应');
    return result;
  }
}
