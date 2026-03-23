import { registry } from '@/providers';
import { agentConfigs, agentRoles } from '@/config/agents';
import { getPreviewState, getDiffs, previewStates } from '@/config/mock-data';
import { getCachedSkills } from '@/config/game-skills';
import { runGenerate } from '@/providers/claude/generate';
import type { GenerateContext } from '@/providers/claude/generate';
import { useStore } from '@/store';
import type { AgentRole } from '@/providers/types';
import type { VersionSnapshot } from '@/store/types';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const now = (): string => new Date().toTimeString().split(' ')[0] ?? '';

const isClaude = () => agentConfigs[0]?.provider === 'claude';

const ROLE_LABELS: Record<AgentRole, string> = {
  pm: '产品经理', ui: 'UI 设计师', dev: '全栈开发', qa: '测试工程师',
};
const PIPELINE_STAGES: Record<AgentRole, number> = {
  pm: 0, ui: 1, dev: 2, qa: 3,
};

function deployPreview(
  targetVersion: string,
  metadata: Record<string, unknown> | undefined,
) {
  const { addLog, setPipelineStatus } = useStore.getState();
  setPipelineStatus(4, 'running');
  addLog('正在部署到沙盒预览区...', 'warning');

  if (isClaude()) {
    const previewUrl = metadata?.previewUrl as string | undefined;
    if (previewUrl) {
      const serverBase = import.meta.env.VITE_API_BASE || '';
      useStore.setState({ previewUrl: serverBase + previewUrl });
      addLog(`游戏预览已就绪: ${previewUrl}`, 'success');
    }
  } else {
    const preview = getPreviewState(targetVersion);
    const diffs = getDiffs(targetVersion);
    useStore.setState({ previewState: { ...preview }, currentDiffs: diffs });
  }

  setPipelineStatus(4, 'done');
}

function saveSnapshot(targetVersion: string, prompt: string) {
  const currentAgents = useStore.getState().agents;
  const agentOutputs = {} as VersionSnapshot['agentOutputs'];
  for (const role of agentRoles) {
    agentOutputs[role] = {
      content: currentAgents[role].content,
      deliverable: currentAgents[role].deliverable,
    };
  }
  const snapshot: VersionSnapshot = {
    version: targetVersion,
    prompt,
    agentOutputs,
    previewState: { ...useStore.getState().previewState },
    diffs: [...useStore.getState().currentDiffs],
    createdAt: Date.now(),
  };
  useStore.getState().pushVersion(snapshot);
}

/**
 * Claude 模式：一次调用 CLI stickman-game skill，按阶段分发输出
 */
async function runClaudeIteration(prompt: string, targetVersion: string, isFirstGen: boolean): Promise<void> {
  const { addLog, setPipelineStatus, updateAgent, appendAgentContent, setActiveAgent } = useStore.getState();

  // 创建 AbortController 供用户终止
  const ac = new AbortController();
  useStore.getState().setAbortController(ac);

  // 获取游戏类型
  const selectedSkillId = useStore.getState().selectedSkillId;
  const selectedSkill = selectedSkillId
    ? getCachedSkills().find((s) => s.id === selectedSkillId)
    : null;
  const gameType = selectedSkill?.id || 'platform';

  if (selectedSkill) {
    addLog(`已加载游戏 SKILL: ${selectedSkill.name}`, 'info');
  }

  // 预置内容仅在首次生成时使用，迭代时走模型调用
  const hasPresetDocs = isFirstGen && (selectedSkill?.pmDoc || selectedSkill?.uiDoc || selectedSkill?.qaReport);

  const generateContext: GenerateContext = {
    currentVersion: targetVersion,
    skillPrompts: selectedSkill ? {
      pm: selectedSkill.pmHint ?? '',
      ui: selectedSkill.uiHint ?? '',
      dev: selectedSkill.prompt ?? '',
      qa: selectedSkill.qaHint ?? '',
    } : undefined,
    codeTemplate: selectedSkill?.codeTemplate,
    presetDocs: hasPresetDocs ? {
      pmDoc: selectedSkill?.pmDoc,
      uiDoc: selectedSkill?.uiDoc,
      qaReport: selectedSkill?.qaReport,
    } : undefined,
  };

  const phaseStartTimes: Partial<Record<AgentRole, number>> = {};

  await runGenerate(prompt, gameType, generateContext, {
    onPhaseStart: (role) => {
      const label = ROLE_LABELS[role];
      const stage = PIPELINE_STAGES[role];
      phaseStartTimes[role] = Date.now();

      setPipelineStatus(stage, 'running');
      addLog(`${label} Agent 正在工作...`, 'info');
      setActiveAgent(role);
      updateAgent(role, { status: 'running', content: '', updatedAt: now(), startedAt: Date.now(), elapsed: undefined });
    },

    onChunk: (role, text) => {
      appendAgentContent(role, text);
    },

    onPhaseDone: (role, content, deliverable) => {
      const label = ROLE_LABELS[role];
      const stage = PIPELINE_STAGES[role];
      const elapsed = Date.now() - (phaseStartTimes[role] ?? Date.now());

      // PM/UI: 用后端清理后的 content 覆盖流式累积的原始内容（去除意外输出的代码块）
      if ((role === 'pm' || role === 'ui') && content) {
        updateAgent(role, { status: 'completed', content, deliverable, updatedAt: now(), elapsed });
      } else {
        updateAgent(role, { status: 'completed', deliverable, updatedAt: now(), elapsed });
      }
      setPipelineStatus(stage, 'done');
      addLog(`${label} Agent 完成交付。`, 'success');
    },

    onFixStart: (round) => {
      addLog(`QA 发现严重问题，打回给开发修复（第 ${round} 轮）...`, 'warning');
      // Dev 回到 running 状态
      setPipelineStatus(PIPELINE_STAGES.dev, 'running');
      setPipelineStatus(PIPELINE_STAGES.qa, 'running');
      setActiveAgent('dev');
      updateAgent('dev', { status: 'running', content: '', updatedAt: now(), startedAt: Date.now(), elapsed: undefined });
    },

    onFixDone: (round) => {
      addLog(`修复轮次 ${round} 完成，重新验证中...`, 'info');
      setPipelineStatus(PIPELINE_STAGES.dev, 'done');
      updateAgent('dev', { status: 'completed', updatedAt: now() });
    },

    onPreviewReady: (previewUrl) => {
      const serverBase = import.meta.env.VITE_API_BASE || '';
      const { addLog, setPipelineStatus } = useStore.getState();
      setPipelineStatus(4, 'running');
      addLog('正在部署到沙盒预览区...', 'warning');
      useStore.setState({ previewUrl: serverBase + previewUrl + '?t=' + Date.now() });
      setPipelineStatus(4, 'done');
      addLog(`游戏预览已就绪: ${previewUrl}`, 'success');
    },

    onAllDone: (_metadata) => {
      // 确保所有未完成的 agent 标记为完成
      for (const role of agentRoles) {
        const agent = useStore.getState().agents[role];
        if (agent.status === 'running') {
          updateAgent(role, { status: 'completed', updatedAt: now() });
          setPipelineStatus(PIPELINE_STAGES[role], 'done');
        }
      }

      saveSnapshot(targetVersion, prompt);
      useStore.setState({ isRunning: false, hasGenerated: true });
      addLog(`${isFirstGen ? '项目生成' : '迭代'}成功！已更新至 ${targetVersion}`, 'success');
    },

    onError: (message) => {
      addLog(`生成失败: ${message}`, 'error');
      useStore.setState({ isRunning: false });
    },
  }, ac.signal).catch((err) => {
    // 用户终止时 fetch 会抛 AbortError，静默处理
    if (err instanceof DOMException && err.name === 'AbortError') return;
    if (err instanceof Error && err.name === 'AbortError') return;
    // 其他错误已由 onError 回调处理
    console.error('[Orchestrator] runGenerate error:', err);
  });
  // 清理 AbortController
  useStore.getState().setAbortController(null);
}

/**
 * Mock 模式：按顺序逐个调用 Agent
 */
async function runMockIteration(prompt: string, targetVersion: string, isFirstGen: boolean): Promise<void> {
  const { addLog, setPipelineStatus, updateAgent, appendAgentContent, setActiveAgent } = useStore.getState();

  let devMetadata: Record<string, unknown> | undefined;

  const selectedSkillId = useStore.getState().selectedSkillId;
  const selectedSkill = selectedSkillId
    ? getCachedSkills().find((s) => s.id === selectedSkillId)
    : null;

  if (selectedSkill) {
    addLog(`已加载游戏 SKILL 约束: ${selectedSkill.name}`, 'info');
  }

  for (const config of agentConfigs) {
    const { role, label, provider: providerName, pipelineStage } = config;
    const provider = registry.get(providerName);

    setPipelineStatus(pipelineStage, 'running');
    addLog(`${label} Agent 正在工作...`, 'info');
    setActiveAgent(role);
    updateAgent(role, { status: 'running', content: '', updatedAt: now(), startedAt: Date.now(), elapsed: undefined });

    try {
      const response = await provider.invoke(
        {
          role, prompt,
          context: {
            currentVersion: targetVersion,
            skillPrompts: selectedSkill
              ? (role === 'pm' ? selectedSkill.pmHint
                : role === 'ui' ? selectedSkill.uiHint
                : role === 'qa' ? selectedSkill.qaHint
                : selectedSkill.prompt) ?? ''
              : '',
            codeTemplate: role === 'dev' ? (selectedSkill?.codeTemplate ?? '') : undefined,
          },
        },
        (chunk) => { if (chunk.type === 'text') appendAgentContent(role, chunk.content); },
      );

      const agentElapsed = Date.now() - (useStore.getState().agents[role].startedAt ?? Date.now());
      updateAgent(role, { status: 'completed', deliverable: response.deliverable, updatedAt: now(), elapsed: agentElapsed });
      if (role === 'dev' && response.metadata) devMetadata = response.metadata;
      setPipelineStatus(pipelineStage, 'done');
      addLog(`${label} Agent 完成交付。`, 'success');

      if (role === 'dev') deployPreview(targetVersion, devMetadata);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      const failElapsed = Date.now() - (useStore.getState().agents[role].startedAt ?? Date.now());
      updateAgent(role, { status: 'failed', error: msg, updatedAt: now(), elapsed: failElapsed });
      setPipelineStatus(pipelineStage, 'failed');
      addLog(`${label} Agent 执行失败: ${msg}`, 'error');
      useStore.setState({ isRunning: false });
      return;
    }
    await sleep(300);
  }

  saveSnapshot(targetVersion, prompt);
  useStore.setState({ isRunning: false, hasGenerated: true });
  addLog(`${isFirstGen ? '项目生成' : '迭代'}成功！已更新至 ${targetVersion}`, 'success');
}

export async function runIteration(prompt: string): Promise<void> {
  const store = useStore.getState();
  const { addLog } = store;
  const isFirstGen = !store.hasGenerated;

  let targetVersion: string;
  if (isFirstGen) {
    targetVersion = 'v1.0';
    useStore.setState({ versionCounter: 1 });
  } else {
    const currentCounter = useStore.getState().versionCounter;
    useStore.setState({ versionCounter: currentCounter + 1 });
    targetVersion = `v1.${currentCounter}`;
  }

  useStore.setState({ isRunning: true, viewingHistory: false });
  addLog(isFirstGen ? '开始生成项目...' : '收到新的需求变更...', 'info');
  addLog(`Prompt: "${prompt}"`, 'info');

  for (const role of agentRoles) {
    useStore.getState().updateAgent(role, { status: 'idle', content: '', error: undefined });
  }
  useStore.getState().resetPipeline('pending');

  if (isClaude()) {
    await runClaudeIteration(prompt, targetVersion, isFirstGen);
  } else {
    await runMockIteration(prompt, targetVersion, isFirstGen);
  }
}

export function resetDemo(): void {
  const store = useStore.getState();
  const roles: AgentRole[] = ['pm', 'ui', 'dev', 'qa'];
  const emptyAgents = {} as Record<AgentRole, { role: AgentRole; status: 'idle'; content: string; deliverable: string; historyContent: string; historyDeliverable: string; updatedAt: string }>;
  for (const role of roles) {
    emptyAgents[role] = { role, status: 'idle', content: '', deliverable: '', historyContent: '', historyDeliverable: '', updatedAt: '' };
  }
  useStore.setState({
    hasGenerated: false, currentVersion: '', viewingHistory: false,
    versionCounter: 0, versions: [], currentVersionIndex: -1,
    previewUrl: null,
    iterationPrompt: '把角色改成熊猫，背景改成赛博朋克风，降低难度，增加 Perfect / Good 评分反馈。',
    selectedSkillId: null, initialPrompt: '',
    previewState: { ...previewStates['v1.0']! },
    currentDiffs: [], agents: emptyAgents,
  });
  store.resetPipeline('pending');
  store.addLog('系统已重置，请点击「生成项目」重新开始。', 'warning');
}
