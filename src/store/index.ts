import { create } from 'zustand';
import type { AppStore, LogEntry, VersionSnapshot } from './types';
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
  versionCounter: 0,
  pushVersion: (snapshot: VersionSnapshot) => {
    set((state) => {
      // 如果从历史版本迭代，截断后续版本
      const base = state.currentVersionIndex >= 0
        ? state.versions.slice(0, state.currentVersionIndex + 1)
        : state.versions;
      return {
        versions: [...base, snapshot],
        currentVersionIndex: base.length,
        currentVersion: snapshot.version,
      };
    });
  },
  rollbackToVersion: (index: number) => {
    const { versions } = get();
    if (index < 0 || index >= versions.length) return;
    const snapshot = versions[index]!;

    // 恢复 agent 输出
    const agents = get().agents;
    const restored = {} as AppStore['agents'];
    for (const role of Object.keys(agents) as AgentRole[]) {
      const output = snapshot.agentOutputs[role];
      restored[role] = {
        ...agents[role],
        status: 'completed',
        content: output?.content ?? '',
        deliverable: output?.deliverable ?? '',
      };
    }

    set({
      currentVersionIndex: index,
      currentVersion: snapshot.version,
      previewState: { ...snapshot.previewState },
      currentDiffs: snapshot.diffs,
      viewingHistory: true,
      agents: restored,
    });
    get().resetPipeline('done');
    get().addLog(`已回退至 ${snapshot.version}`, 'warning');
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
  initialPrompt: '生成一个火柴人平台跳跃小游戏，火柴人角色在霓虹风格的平台间跳跃收集星星，有计分、连击和结束页，整体风格为深色背景+霓虹线条+粒子特效。',
  iterationPrompt: '增加双段跳能力，添加移动平台和尖刺障碍物，加入无敌星星道具，提升粒子特效密度。',
  setInitialPrompt: (val: string) => set({ initialPrompt: val }),
  setIterationPrompt: (val: string) => set({ iterationPrompt: val }),

  // ── Running ──
  isRunning: false,
  setIsRunning: (val: boolean) => set({ isRunning: val }),

  // ── History view ──
  viewingHistory: false,
  setViewingHistory: (val: boolean) => set({ viewingHistory: val }),

  // ── Game Skills ──
  selectedSkillId: null as string | null,
  selectSkill: (id: string) => {
    set({ selectedSkillId: id });
  },

  // ── Generation state ──
  hasGenerated: false,

  // ── Abort control ──
  abortController: null,
  setAbortController: (ac: AbortController | null) => set({ abortController: ac }),
  stopGeneration: () => {
    const ac = get().abortController;
    if (ac) {
      ac.abort();
      set({ abortController: null, isRunning: false });
      get().addLog('用户终止了生成流程。', 'warning');
    }
  },
}));
