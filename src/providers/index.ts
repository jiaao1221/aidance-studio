import { registry } from './registry';
import { MockProvider } from './mock';

// 注册所有 provider
registry.register('mock', new MockProvider());

// 未来扩展：
// registry.register('claude', new ClaudeProvider({ apiKey: '...' }));
// registry.register('openai', new OpenAIProvider({ apiKey: '...' }));

export { registry };
export type { AgentProvider, AgentRequest, AgentChunk, AgentResponse, AgentRole, AgentStatus } from './types';
