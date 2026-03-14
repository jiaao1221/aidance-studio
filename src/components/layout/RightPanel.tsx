import { GlassPanel } from '@/components/shared/GlassPanel';
import { GamePreview } from '@/components/GamePreview';
import { SystemLog } from '@/components/SystemLog';

export function RightPanel() {
  return (
    <div className="w-[35%] h-full flex flex-col gap-4">
      {/* 游戏预览 */}
      <GlassPanel className="h-[60%] border-[4px] border-white dark:border-[#1F2937]">
        <GamePreview />
      </GlassPanel>

      {/* 系统日志 */}
      <GlassPanel className="flex-1 min-h-0 flex flex-col">
        <SystemLog />
      </GlassPanel>
    </div>
  );
}
