import type { AgentProvider, AgentRequest, AgentChunk, AgentResponse } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001/ws';

let ws: WebSocket | null = null;
let wsReady: Promise<void> | null = null;
const pendingRequests = new Map<string, {
  resolve: (resp: AgentResponse) => void;
  reject: (err: Error) => void;
  onChunk: (chunk: AgentChunk) => void;
  content: string;
}>();

function getWs(): Promise<WebSocket> {
  if (ws && ws.readyState === WebSocket.OPEN) return Promise.resolve(ws);
  if (ws && ws.readyState === WebSocket.CONNECTING) return wsReady!.then(() => ws!);

  return new Promise((resolve, reject) => {
    const socket = new WebSocket(WS_URL);
    ws = socket;

    wsReady = new Promise<void>((res) => {
      socket.onopen = () => { res(); resolve(socket); };
    });

    socket.onerror = () => {
      reject(new Error('无法连接到后端服务，请确认 server 已启动'));
    };

    socket.onclose = () => {
      ws = null;
      wsReady = null;
      // Reject all pending requests
      for (const [id, req] of pendingRequests) {
        req.reject(new Error('WebSocket 连接已断开'));
        pendingRequests.delete(id);
      }
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        const pending = pendingRequests.get(msg.requestId);
        if (!pending) return;

        switch (msg.type) {
          case 'chunk':
            pending.content += msg.content;
            pending.onChunk({ type: msg.chunkType, content: msg.content });
            break;
          case 'done':
            pendingRequests.delete(msg.requestId);
            pending.resolve({
              role: msg.role,
              status: msg.status,
              content: msg.content,
              deliverable: msg.deliverable,
              metadata: msg.metadata,
            });
            break;
          case 'error':
            pendingRequests.delete(msg.requestId);
            pending.reject(new Error(msg.message));
            break;
        }
      } catch { /* ignore parse errors */ }
    };
  });
}

let reqCounter = 0;

export class ClaudeProvider implements AgentProvider {
  readonly name = 'claude';

  async invoke(
    request: AgentRequest,
    onChunk: (chunk: AgentChunk) => void,
    signal?: AbortSignal,
  ): Promise<AgentResponse> {
    const socket = await getWs();
    const requestId = `req_${Date.now()}_${++reqCounter}`;

    return new Promise<AgentResponse>((resolve, reject) => {
      pendingRequests.set(requestId, { resolve, reject, onChunk, content: '' });

      // Handle abort
      if (signal) {
        signal.addEventListener('abort', () => {
          socket.send(JSON.stringify({ type: 'abort', requestId }));
          pendingRequests.delete(requestId);
          reject(new DOMException('Aborted', 'AbortError'));
        }, { once: true });
      }

      socket.send(JSON.stringify({
        type: 'agent_invoke',
        requestId,
        role: request.role,
        prompt: request.prompt,
        context: request.context,
      }));
    });
  }
}
