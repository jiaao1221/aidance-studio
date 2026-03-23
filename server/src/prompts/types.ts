import type { AgentRole } from '../types.js';

export interface PromptPair {
  system: string;
  userMessage: string;
}

export type PromptBuilder = (
  prompt: string,
  context: { currentVersion: string; previousOutputs?: Partial<Record<AgentRole, string>>; skillPrompts?: string; codeTemplate?: string },
) => PromptPair;
