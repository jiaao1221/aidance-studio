import type { AgentRole } from '@/providers/types';

// 环境变量驱动 provider 选择：VITE_PROVIDER=mock|claude，默认 mock
const activeProvider = import.meta.env.VITE_PROVIDER || 'claude';
const isMock = activeProvider === 'mock';

// 每个 role 对应的模型标签（生产环境从环境变量读取，mock 时显示 Mock）
const roleModelLabels: Record<AgentRole, string> = {
  pm:  isMock ? 'Mock' : (import.meta.env.VITE_ROLE_PM_MODEL  || 'ChatGPT'),
  ui:  isMock ? 'Mock' : (import.meta.env.VITE_ROLE_UI_MODEL  || 'Gemini'),
  dev: isMock ? 'Mock' : (import.meta.env.VITE_ROLE_DEV_MODEL || 'Claude Opus 4.6'),
  qa:  isMock ? 'Mock' : (import.meta.env.VITE_ROLE_QA_MODEL  || 'Claude Opus 4.6'),
};

export interface AgentConfig {
  role: AgentRole;
  label: string;
  roleDesc: string;
  skill: string;          // 职责说明
  modelLabel: string;     // 使用的模型名称（界面展示用）
  icon: string;           // Lucide icon name
  color: string;          // Tailwind color key
  provider: string;       // provider name: 'mock' | 'claude'
  pipelineStage: number;
}

export const agentConfigs: AgentConfig[] = [
  {
    role: 'pm',
    label: '产品经理',
    roleDesc: 'AI 产品经理 (PM)',
    skill: '负责理解用户需求，输出结构化 PRD，定义游戏目标、核心玩法、计分规则与交互流程，为后续设计和开发提供明确依据。',
    modelLabel: roleModelLabels.pm,
    icon: 'Target',
    color: 'blue',
    provider: activeProvider,
    pipelineStage: 0,
  },
  {
    role: 'ui',
    label: 'UI 设计师',
    roleDesc: 'AI 视觉设计师 (UI/UX)',
    skill: '基于 PRD 输出视觉设计规范，包括配色方案、角色风格、背景场景、动效反馈与 UI 布局，确保游戏视觉活泼炫酷。',
    modelLabel: roleModelLabels.ui,
    icon: 'Palette',
    color: 'pink',
    provider: activeProvider,
    pipelineStage: 1,
  },
  {
    role: 'dev',
    label: '全栈开发',
    roleDesc: 'AI 全栈工程师 (Dev)',
    skill: '依据 PRD 与设计规范，实现完整可运行的单文件 HTML 游戏，包含开始页、游戏主界面、计分连击系统与结束页，所有资源内联。',
    modelLabel: roleModelLabels.dev,
    icon: 'Code',
    color: 'cyan',
    provider: activeProvider,
    pipelineStage: 2,
  },
  {
    role: 'qa',
    label: '测试工程师',
    roleDesc: 'AI 测试工程师 (QA)',
    skill: '对产品需求、设计规范和开发代码进行全面评审，输出测试用例、边界场景分析、UI 验证、性能评估与改进建议，给出代码质量评分。',
    modelLabel: roleModelLabels.qa,
    icon: 'FlaskConical',
    color: 'green',
    provider: activeProvider,
    pipelineStage: 3,
  },
];

export const agentRoles: AgentRole[] = ['pm', 'ui', 'dev', 'qa'];
