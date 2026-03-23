import type { AgentRole, AgentStatus, StepStatus, LogLevel } from '@/providers/types';

// Pipeline 阶段
export interface PipelineStep {
  name: string;
  status: StepStatus;
}

// 单个 Agent 的 UI 状态
export interface AgentState {
  role: AgentRole;
  status: AgentStatus;
  content: string;
  deliverable: string;
  historyContent: string;
  historyDeliverable: string;
  updatedAt: string;
  startedAt?: number;
  elapsed?: number;
  error?: string;
}

// 预览区视觉状态
export interface PreviewState {
  bgClass: string;
  character: string;
  difficulty: string;
  isCyberpunk: boolean;
  neonScore: boolean;
  noteColors: [string, string, string, string];
}

// Diff 条目
export interface DiffItem {
  key: string;
  old: string;
  new: string;
}

// 版本快照
export interface VersionSnapshot {
  version: string;
  prompt: string;
  agentOutputs: Record<AgentRole, { content: string; deliverable: string }>;
  previewState: PreviewState;
  diffs: DiffItem[];
  createdAt: number;
}

// 日志条目
export interface LogEntry {
  time: string;
  msg: string;
  level: LogLevel;
}

// 完整 Store 类型
export interface AppStore {
  // Theme
  isDark: boolean;
  toggleTheme: () => void;

  // Pipeline
  pipelineSteps: PipelineStep[];
  setPipelineStatus: (index: number, status: StepStatus) => void;
  resetPipeline: (status?: StepStatus) => void;

  // Agents
  agents: Record<AgentRole, AgentState>;
  activeAgent: AgentRole;
  setActiveAgent: (role: AgentRole) => void;
  updateAgent: (role: AgentRole, partial: Partial<AgentState>) => void;
  appendAgentContent: (role: AgentRole, chunk: string) => void;

  // Versions
  versions: VersionSnapshot[];
  currentVersionIndex: number;
  currentVersion: string;
  versionCounter: number;
  pushVersion: (snapshot: VersionSnapshot) => void;
  rollbackToVersion: (index: number) => void;

  // Preview
  previewState: PreviewState;
  setPreviewState: (state: PreviewState) => void;
  previewUrl: string | null;
  setPreviewUrl: (url: string | null) => void;

  // Diffs
  currentDiffs: DiffItem[];
  setCurrentDiffs: (diffs: DiffItem[]) => void;

  // Logs
  logs: LogEntry[];
  addLog: (msg: string, level?: LogLevel) => void;
  clearLogs: () => void;

  // Prompt
  initialPrompt: string;
  iterationPrompt: string;
  setIterationPrompt: (val: string) => void;

  // Running
  isRunning: boolean;
  setIsRunning: (val: boolean) => void;

  // History view toggle
  viewingHistory: boolean;
  setViewingHistory: (val: boolean) => void;

  // Game Skills
  selectedSkillId: string | null;
  selectSkill: (id: string) => void;

  // Prompt
  setInitialPrompt: (val: string) => void;

  // Generation state
  hasGenerated: boolean;

  // Abort control
  abortController: AbortController | null;
  setAbortController: (ac: AbortController | null) => void;
  stopGeneration: () => void;
}
