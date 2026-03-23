import type { AgentRole } from '../types';

export interface GenerateCallbacks {
  onPhaseStart: (role: AgentRole) => void;
  onChunk: (role: AgentRole, text: string) => void;
  onPhaseDone: (role: AgentRole, content: string, deliverable: string) => void;
  onFixStart: (round: number) => void;
  onFixDone: (round: number) => void;
  onPreviewReady: (previewUrl: string) => void;
  onAllDone: (metadata?: Record<string, unknown>) => void;
  onError: (message: string) => void;
}

const API_BASE = import.meta.env.VITE_API_BASE || '';

export interface GenerateContext {
  currentVersion: string;
  skillPrompts?: Record<string, string>;
  codeTemplate?: string;
  presetDocs?: {
    pmDoc?: string;
    uiDoc?: string;
    qaReport?: string;
  };
}

export async function runGenerate(
  prompt: string,
  gameType: string,
  context: GenerateContext,
  callbacks: GenerateCallbacks,
  signal?: AbortSignal,
): Promise<void> {
  const requestId = `gen_${Date.now()}`;

  const resp = await fetch(`${API_BASE}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestId,
      prompt,
      gameType,
      context,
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
          case 'phase_start':
            callbacks.onPhaseStart(msg.role);
            break;
          case 'chunk':
            callbacks.onChunk(msg.role, msg.content);
            break;
          case 'phase_done':
            callbacks.onPhaseDone(msg.role, msg.content, msg.deliverable);
            break;
          case 'fix_start':
            callbacks.onFixStart(msg.round);
            break;
          case 'fix_done':
            callbacks.onFixDone(msg.round);
            break;
          case 'preview_ready':
            callbacks.onPreviewReady(msg.previewUrl);
            break;
          case 'all_done':
            callbacks.onAllDone(msg.metadata);
            break;
          case 'error':
            callbacks.onError(msg.message);
            break;
        }
      } catch (e) {
        if (e instanceof Error && e.message !== 'Unexpected end of JSON input') throw e;
      }
    }
  }
}
