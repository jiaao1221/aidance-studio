import type { AgentRole } from '@/providers/types';

export interface AgentConfig {
  role: AgentRole;
  label: string;
  roleDesc: string;
  icon: string;           // Lucide icon name
  color: string;          // Tailwind color key
  provider: string;       // provider name: 'mock' | 'claude' | 'openai'
  pipelineStage: number;
}

export const agentConfigs: AgentConfig[] = [
  {
    role: 'pm',
    label: '产品经理',
    roleDesc: 'AI 产品经理 (PM)',
    icon: 'Target',
    color: 'blue',
    provider: 'mock',
    pipelineStage: 0,
  },
  {
    role: 'ui',
    label: 'UI 设计师',
    roleDesc: 'AI 视觉设计师 (UI/UX)',
    icon: 'Palette',
    color: 'pink',
    provider: 'mock',
    pipelineStage: 1,
  },
  {
    role: 'dev',
    label: '全栈开发',
    roleDesc: 'AI 全栈工程师 (Dev)',
    icon: 'Code',
    color: 'cyan',
    provider: 'mock',
    pipelineStage: 2,
  },
  {
    role: 'qa',
    label: '测试工程师',
    roleDesc: 'AI 测试工程师 (QA)',
    icon: 'FlaskConical',
    color: 'green',
    provider: 'mock',
    pipelineStage: 3,
  },
];

export const agentRoles: AgentRole[] = ['pm', 'ui', 'dev', 'qa'];
