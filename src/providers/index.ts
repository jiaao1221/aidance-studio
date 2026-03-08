import { registry } from './registry';
import { MockProvider } from './mock';
import { ClaudeProvider } from './claude';

// 注册所有 provider
registry.register('mock', new MockProvider());
registry.register('claude', new ClaudeProvider());

export { registry };
export type { AgentProvider, AgentRequest, AgentChunk, AgentResponse, AgentRole, AgentStatus } from './types';
