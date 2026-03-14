// Agent 角色
export type AgentRole = 'pm' | 'ui' | 'dev' | 'qa';

// ── 前端 → 后端 ──

export interface AgentInvokeMessage {
  type: 'agent_invoke';
  requestId: string;
  role: AgentRole;
  prompt: string;
  context: {
    currentVersion: string;
    previousOutputs: Partial<Record<AgentRole, string>>;
    skillPrompts?: string;
  };
}

export interface AbortMessage {
  type: 'abort';
  requestId: string;
}

export type ClientMessage = AgentInvokeMessage | AbortMessage;

// ── 后端 → 前端 ──

export interface ChunkMessage {
  type: 'chunk';
  requestId: string;
  chunkType: 'text' | 'status' | 'metadata';
  content: string;
}

export interface DoneMessage {
  type: 'done';
  requestId: string;
  role: AgentRole;
  status: 'completed' | 'failed';
  content: string;
  deliverable: string;
  metadata?: Record<string, unknown>;
}

export interface ErrorMessage {
  type: 'error';
  requestId: string;
  message: string;
  code?: string;
}

export type ServerMessage = ChunkMessage | DoneMessage | ErrorMessage;
