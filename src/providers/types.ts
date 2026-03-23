// Agent 角色类型
export type AgentRole = 'pm' | 'ui' | 'dev' | 'qa';

// Agent 执行状态
export type AgentStatus = 'idle' | 'running' | 'completed' | 'failed';

// Pipeline 阶段状态
export type StepStatus = 'pending' | 'running' | 'done' | 'failed';

// 日志级别
export type LogLevel = 'info' | 'success' | 'warning' | 'error';

// Agent 请求
export interface AgentRequest {
  role: AgentRole;
  prompt: string;
  context: {
    currentVersion: string;
    previousOutputs?: Partial<Record<AgentRole, string>>;
    skillPrompts?: string;
    codeTemplate?: string;
  };
}

// 流式输出块
export interface AgentChunk {
  type: 'text' | 'status' | 'metadata';
  content: string;
  metadata?: Record<string, unknown>;
}

// Agent 响应
export interface AgentResponse {
  role: AgentRole;
  status: 'completed' | 'failed';
  content: string;
  deliverable: string;
  metadata?: Record<string, unknown>;
}

// Provider 接口 — 所有 Agent 实现必须遵循
export interface AgentProvider {
  readonly name: string;
  invoke(
    request: AgentRequest,
    onChunk: (chunk: AgentChunk) => void,
    signal?: AbortSignal,
  ): Promise<AgentResponse>;
}
