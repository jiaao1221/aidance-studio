import { GlassPanel } from '@/components/shared/GlassPanel';
import { PipelineStatus } from '@/components/pipeline/PipelineStatus';
import { AgentTabs } from '@/components/agents/AgentTabs';
import { AgentOutput } from '@/components/agents/AgentOutput';

export function CenterPanel() {
  return (
    <div className="w-[40%] h-full flex flex-col gap-4">
      {/* Pipeline 状态条 */}
      <GlassPanel>
        <PipelineStatus />
      </GlassPanel>

      {/* Agent 输出区 */}
      <GlassPanel className="flex-1 flex flex-col overflow-hidden">
        <AgentTabs />
        <AgentOutput />
      </GlassPanel>
    </div>
  );
}
