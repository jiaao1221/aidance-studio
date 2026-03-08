import { GlassPanel } from '@/components/shared/GlassPanel';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { PromptInput } from '@/components/prompt/PromptInput';
import { PresetTags } from '@/components/prompt/PresetTags';
import { ControlButtons } from '@/components/prompt/ControlButtons';
import { useStore } from '@/store';

export function LeftPanel() {
  const currentVersion = useStore((s) => s.currentVersion);
  const isRunning = useStore((s) => s.isRunning);

  return (
    <div className="w-1/4 h-full flex flex-col gap-4">
      {/* 顶部 Workspace 信息 */}
      <GlassPanel className="p-5 flex flex-col gap-2 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-lightcyan dark:from-darkcyan to-lightpurple dark:to-darkpurple" />

        <div className="flex justify-between items-center mt-1">
          <div className="text-xs text-gray-500 font-mono font-semibold uppercase tracking-wider">
            Workspace
          </div>
          <ThemeToggle />
        </div>

        <h1 className="text-xl font-bold tracking-wide">
          AI Game Studio{' '}
          <span className="text-lightcyan dark:text-darkcyan">Console</span>
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
          Dance Game Live
        </p>

        <div className="flex items-center gap-3 mt-2">
          <span className="px-2 py-1 bg-white dark:bg-gray-800 rounded text-xs font-mono border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
            Version: {currentVersion || '--'}
</span>
          <span
            className={`flex items-center gap-2 text-xs font-bold ${
              isRunning
                ? 'text-lightcyan dark:text-darkcyan'
                : 'text-gray-500'
            }`}
          >
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                isRunning
                  ? 'bg-lightcyan dark:bg-darkcyan animate-ping'
                  : 'bg-gray-400'
              }`}
            />
            {isRunning ? 'RUNNING' : 'IDLE'}
          </span>
        </div>
      </GlassPanel>

      {/* Prompt 输入与控制 */}
      <GlassPanel className="p-5 flex flex-col gap-4 flex-1">
        <PromptInput />
        <PresetTags />
        <ControlButtons />
      </GlassPanel>
    </div>
  );
}
