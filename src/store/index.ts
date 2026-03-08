import { create } from 'zustand';
import type { AppStore, LogEntry } from './types';
import type { AgentRole, StepStatus, LogLevel } from '@/providers/types';
import type { PreviewState, DiffItem } from './types';
import { defaultPipelineSteps } from '@/config/pipeline';
import { previewStates } from '@/config/mock-data';

const formatTime = (): string => new Date().toTimeString().split(' ')[0] ?? '';

const makeEmptyAgents = () => {
  const roles: AgentRole[] = ['pm', 'ui', 'dev', 'qa'];
  const result = {} as AppStore['agents'];
  for (const role of roles) {
    result[role] = {
      role,
      status: 'idle',
      content: '',
      deliverable: '',
      historyContent: '',
      historyDeliverable: '',
      updatedAt: '',
    };
  }
  return result;
};

export const useStore = create<AppStore>((set, get) => ({
  // ── Theme ──
  isDark: true,
  toggleTheme: () => {
    const next = !get().isDark;
    set({ isDark: next });
    if (next) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  // ── Pipeline ──
  pipelineSteps: defaultPipelineSteps.map((s) => ({ ...s, status: 'pending' as StepStatus })),
  setPipelineStatus: (index: number, status: StepStatus) => {
    set((state) => {
      const steps = state.pipelineSteps.map((s, i) =>
        i === index ? { ...s, status } : s,
      );
      return { pipelineSteps: steps };
    });
  },
  resetPipeline: (status: StepStatus = 'done') => {
    set({
      pipelineSteps: defaultPipelineSteps.map((s) => ({ ...s, status })),
    });
  },

  // ── Agents ──
  agents: makeEmptyAgents(),
  activeAgent: 'pm' as AgentRole,
  setActiveAgent: (role: AgentRole) => set({ activeAgent: role }),
  updateAgent: (role: AgentRole, partial: Partial<AppStore['agents'][AgentRole]>) => {
    set((state) => ({
      agents: {
        ...state.agents,
        [role]: { ...state.agents[role], ...partial },
      },
    }));
  },
  appendAgentContent: (role: AgentRole, chunk: string) => {
    set((state) => ({
      agents: {
        ...state.agents,
        [role]: {
          ...state.agents[role],
          content: state.agents[role].content + chunk,
        },
      },
    }));
  },

  // ── Versions ──
  versions: [],
  currentVersionIndex: -1,
  currentVersion: '',
  pushVersion: (snapshot) => {
    set((state) => ({
      versions: [...state.versions, snapshot],
      currentVersionIndex: state.versions.length,
      currentVersion: snapshot.version,
    }));
  },
  rollback: () => {
    set({
      currentVersion: 'v1.0',
      previewState: { ...previewStates['v1.0']! },
      currentDiffs: [],
      viewingHistory: true,
    });
    // 恢复 agent 到历史内容
    const agents = get().agents;
    const restored = {} as AppStore['agents'];
    for (const role of Object.keys(agents) as AgentRole[]) {
      const a = agents[role];
      restored[role] = {
        ...a,
        status: 'completed',
        content: a.historyContent,
        deliverable: a.historyDeliverable,
      };
    }
    set({ agents: restored });
    get().resetPipeline('done');
    get().addLog('系统已回滚至基础版本 v1.0。', 'warning');
  },

  // ── Preview ──
  previewState: { ...previewStates['v1.0']! },
  setPreviewState: (state: PreviewState) => set({ previewState: state }),
  previewUrl: null,
  setPreviewUrl: (url: string | null) => set({ previewUrl: url }),

  // ── Diffs ──
  currentDiffs: [] as DiffItem[],
  setCurrentDiffs: (diffs: DiffItem[]) => set({ currentDiffs: diffs }),

  // ── Logs ──
  logs: [
    { time: formatTime(), msg: '系统已就绪，请点击「生成项目」开始。', level: 'info' },
  ] as LogEntry[],
  addLog: (msg: string, level: LogLevel = 'info') => {
    set((state) => ({
      logs: [...state.logs, { time: formatTime(), msg, level }],
    }));
  },
  clearLogs: () => set({ logs: [] }),

  // ── Prompt ──
  initialPrompt: '生成一个舞蹈节奏小游戏，玩家根据方向键完成舞步，有计分、连击和结束页，整体风格活泼炫酷。',
  iterationPrompt: '把角色改成熊猫，背景改成赛博朋克风，降低难度，增加 Perfect / Good 评分反馈。',
  setIterationPrompt: (val: string) => set({ iterationPrompt: val }),

  // ── Running ──
  isRunning: false,
  setIsRunning: (val: boolean) => set({ isRunning: val }),

  // ── History view ──
  viewingHistory: false,
  setViewingHistory: (val: boolean) => set({ viewingHistory: val }),

  // ── Generation state ──
  hasGenerated: false,

  // ── Version counter ──
  versionCounter: 0,
}));
