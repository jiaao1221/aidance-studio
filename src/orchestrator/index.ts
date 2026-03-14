import { registry } from '@/providers';
import { agentConfigs, agentRoles } from '@/config/agents';
import { getPreviewState, getDiffs, previewStates } from '@/config/mock-data';
import { getCachedSkills } from '@/config/game-skills';
import { useStore } from '@/store';
import type { AgentRole } from '@/providers/types';
import type { VersionSnapshot } from '@/store/types';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const now = (): string => new Date().toTimeString().split(' ')[0] ?? '';

const isClaude = () => agentConfigs[0]?.provider === 'claude';

/**
 * 执行一次完整的迭代构建流程
 * Pipeline: PM → UI → Dev → QA → Build
 */
export async function runIteration(prompt: string): Promise<void> {
  const store = useStore.getState();
  const { addLog, setPipelineStatus, updateAgent, appendAgentContent, setActiveAgent } = store;
  const isFirstGen = !store.hasGenerated;

  // 版本号：统一自动递增（从最新状态读取 versionCounter，避免闭包旧值）
  let targetVersion: string;
  if (isFirstGen) {
    targetVersion = 'v1.0';
    useStore.setState({ versionCounter: 1 });
  } else {
    const currentCounter = useStore.getState().versionCounter;
    const nextCounter = currentCounter + 1;
    useStore.setState({ versionCounter: nextCounter });
    targetVersion = `v1.${currentCounter}`;
  }

  useStore.setState({ isRunning: true, viewingHistory: false });

  addLog(isFirstGen ? '开始生成项目...' : '收到新的需求变更...', 'info');
  addLog(`Prompt: "${prompt}"`, 'info');

  // 重置所有 agent 和 pipeline
  for (const role of agentRoles) {
    updateAgent(role, { status: 'idle', content: '', error: undefined });
  }
  useStore.getState().resetPipeline('pending');

  const previousOutputs: Partial<Record<AgentRole, string>> = {};
  let devMetadata: Record<string, unknown> | undefined;

  // 收集选中的 skill prompts
  const selectedSkillIds = useStore.getState().selectedSkillIds;
  const skillPrompts = selectedSkillIds.length > 0
    ? getCachedSkills()
        .filter((s) => selectedSkillIds.includes(s.id))
        .map((s) => s.prompt)
        .join('\n')
    : '';

  if (skillPrompts) {
    addLog(`已加载 ${selectedSkillIds.length} 个游戏 SKILL 约束`, 'info');
  }

  // 按顺序执行每个 Agent
  for (const config of agentConfigs) {
    const { role, label, provider: providerName, pipelineStage } = config;
    const provider = registry.get(providerName);

    // 更新 pipeline 状态
    setPipelineStatus(pipelineStage, 'running');
    addLog(`${label} Agent 正在工作...`, 'info');

    // 切换到当前 agent tab
    setActiveAgent(role);
    updateAgent(role, { status: 'running', content: '', updatedAt: now(), startedAt: Date.now(), elapsed: undefined });

    try {
      const response = await provider.invoke(
        {
          role,
          prompt,
          context: {
            currentVersion: targetVersion,
            previousOutputs,
            skillPrompts: role === 'dev' ? skillPrompts : '',
          },
        },
        (chunk) => {
          if (chunk.type === 'text') {
            appendAgentContent(role, chunk.content);
          }
        },
      );

      const agentElapsed = Date.now() - (useStore.getState().agents[role].startedAt ?? Date.now());
      updateAgent(role, {
        status: 'completed',
        deliverable: response.deliverable,
        updatedAt: now(),
        elapsed: agentElapsed,
      });
      previousOutputs[role] = response.content;
      if (role === 'dev' && response.metadata) {
        devMetadata = response.metadata;
      }
      setPipelineStatus(pipelineStage, 'done');
      addLog(`${label} Agent 完成交付。`, 'success');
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

  // 构建阶段
  setPipelineStatus(4, 'running');
  addLog('正在构建新版本并部署到沙盒预览区...', 'warning');
  await sleep(1000);

  if (isClaude()) {
    // Claude 模式：使用后端返回的 previewUrl
    const previewUrl = devMetadata?.previewUrl as string | undefined;
    if (previewUrl) {
      const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3001/ws';
      const serverBase = wsUrl.replace(/^ws/, 'http').replace(/\/ws$/, '');
      useStore.setState({ previewUrl: serverBase + previewUrl });
      addLog(`游戏预览已就绪: ${previewUrl}`, 'success');
    }
  } else {
    // Mock 模式：使用动态生成的预览状态和 Diff
    const preview = getPreviewState(targetVersion);
    const diffs = getDiffs(targetVersion);
    useStore.setState({ previewState: { ...preview }, currentDiffs: diffs });
  }

  // 保存版本快照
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

  setPipelineStatus(4, 'done');
  useStore.setState({ isRunning: false, hasGenerated: true });
  addLog(`${isFirstGen ? '项目生成' : '迭代'}成功！已更新至 ${targetVersion}`, 'success');
}

/**
 * 重置演示到初始状态
 */
export function resetDemo(): void {
  const store = useStore.getState();
  const roles: AgentRole[] = ['pm', 'ui', 'dev', 'qa'];
  const emptyAgents = {} as Record<AgentRole, { role: AgentRole; status: 'idle'; content: string; deliverable: string; historyContent: string; historyDeliverable: string; updatedAt: string }>;
  for (const role of roles) {
    emptyAgents[role] = { role, status: 'idle', content: '', deliverable: '', historyContent: '', historyDeliverable: '', updatedAt: '' };
  }
  useStore.setState({
    hasGenerated: false,
    currentVersion: '',
    viewingHistory: false,
    versionCounter: 0,
    versions: [],
    currentVersionIndex: -1,
    previewUrl: null,
    iterationPrompt: '把角色改成熊猫，背景改成赛博朋克风，降低难度，增加 Perfect / Good 评分反馈。',
    previewState: { ...previewStates['v1.0']! },
    currentDiffs: [],
    agents: emptyAgents,
  });
  store.resetPipeline('pending');
  store.addLog('系统已重置，请点击「生成项目」重新开始。', 'warning');
}
