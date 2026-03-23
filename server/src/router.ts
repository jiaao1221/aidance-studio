import { streamClaude, streamClaudeMultiTurn } from './clients/claude-client.js';
import { streamOpenAI } from './clients/openai-client.js';
import { streamGemini } from './clients/gemini-client.js';
import { streamCli } from './cli-client.js';
import { config } from './config.js';
import type { StreamCallbacks } from './clients/types.js';
import type { AgentRole } from './types.js';

// 每个 role 对应的后端模型，通过环境变量配置
// 可选值：claude | openai | gemini | cli
export function getStreamFn(role: AgentRole) {
  const backend = config.roleBackends[role];
  switch (backend) {
    case 'openai':  return streamOpenAI;
    case 'gemini':  return streamGemini;
    case 'cli':     return streamCli;
    case 'claude':
    default:        return streamClaude;
  }
}

export { streamClaudeMultiTurn };
export type { StreamCallbacks };
