import { useState, useEffect } from 'react';
import { useStore } from '@/store';
import { agentConfigs } from '@/config/agents';
import { Target, Palette, Code, FlaskConical, Loader2 } from 'lucide-react';
import type { AgentRole } from '@/providers/types';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Target,
  Palette,
  Code,
  FlaskConical,
};

const colorMap: Record<string, string> = {
  blue: 'text-blue-500 dark:text-blue-400',
  pink: 'text-lightpink dark:text-darkpink',
  cyan: 'text-lightcyan dark:text-darkcyan',
  green: 'text-emerald-500 dark:text-green-400',
};

function formatElapsed(ms: number): string {
  return (ms / 1000).toFixed(1) + 's';
}

export function AgentTabs() {
  const agents = useStore((s) => s.agents);
  const activeAgent = useStore((s) => s.activeAgent);
  const setActiveAgent = useStore((s) => s.setActiveAgent);
  const [, setTick] = useState(0);

  // 有 agent 在 running 时每 100ms 刷新一次
  const hasRunning = Object.values(agents).some((a) => a.status === 'running');
  useEffect(() => {
    if (!hasRunning) return;
    const id = setInterval(() => setTick((t) => t + 1), 100);
    return () => clearInterval(id);
  }, [hasRunning]);

  return (
    <div className="flex border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50">
      {agentConfigs.map((config) => {
        const agent = agents[config.role];
        const Icon = iconMap[config.icon];
        const isActive = activeAgent === config.role;
        const activeColor = colorMap[config.color] ?? '';

        const liveElapsed = agent.status === 'running' && agent.startedAt
          ? Date.now() - agent.startedAt
          : undefined;

        return (
          <button
            key={config.role}
            onClick={() => setActiveAgent(config.role as AgentRole)}
            className={`flex-1 py-3 px-2 flex flex-col items-center gap-1 transition-colors border-b-2 ${
              isActive
                ? 'border-lightcyan dark:border-darkcyan bg-white dark:bg-gray-800/50 text-gray-900 dark:text-white shadow-sm dark:shadow-none z-10'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/30'
            }`}
          >
            <div className="flex items-center gap-2">
              {Icon && (
                <Icon className={`w-4 h-4 ${isActive ? activeColor : ''}`} />
              )}
              <span className="font-semibold text-xs">{config.label}</span>
            </div>
            <div className="text-[9px] font-mono text-gray-400 dark:text-gray-500">
              {config.modelLabel}
            </div>
            <div className="text-[10px] flex items-center gap-1 font-mono">
              {agent.status === 'running' && (
                <Loader2 className={`w-3 h-3 animate-spin ${activeColor}`} />
              )}
              <span
                className={
                  agent.status === 'completed'
                    ? 'text-emerald-600 dark:text-green-400'
                    : agent.status === 'running'
                      ? activeColor
                      : agent.status === 'failed'
                        ? 'text-red-500'
                        : 'text-gray-400 dark:text-gray-600'
                }
              >
                {agent.status === 'idle' && 'Waiting'}
                {agent.status === 'running' && `${formatElapsed(liveElapsed ?? 0)}`}
                {agent.status === 'completed' && `${formatElapsed(agent.elapsed ?? 0)}`}
                {agent.status === 'failed' && 'Failed'}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
