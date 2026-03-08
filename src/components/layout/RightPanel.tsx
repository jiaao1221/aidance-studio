import { GlassPanel } from '@/components/shared/GlassPanel';
import { GamePreview } from '@/components/preview/GamePreview';
import { VersionDiff } from '@/components/diff/VersionDiff';
import { SystemLog } from '@/components/logs/SystemLog';

export function RightPanel() {
  return (
    <div className="w-[35%] h-full flex flex-col gap-4">
      {/* 游戏预览 */}
      <GlassPanel className="h-[45%] border-[4px] border-white dark:border-[#1F2937]">
        <GamePreview />
      </GlassPanel>

      {/* 版本 Diff */}
      <GlassPanel className="h-[25%]">
        <VersionDiff />
      </GlassPanel>

      {/* 系统日志 */}
      <GlassPanel className="flex-1 min-h-0 flex flex-col">
        <SystemLog />
      </GlassPanel>
    </div>
  );
}
