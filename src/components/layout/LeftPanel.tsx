import { GlassPanel } from '@/components/shared/GlassPanel';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { PromptInput } from '@/components/prompt/PromptInput';
import { PresetTags } from '@/components/prompt/PresetTags';
import { ControlButtons } from '@/components/prompt/ControlButtons';
import { useStore } from '@/store';
import { History } from 'lucide-react';

export function LeftPanel() {
  const currentVersion = useStore((s) => s.currentVersion);
  const isRunning = useStore((s) => s.isRunning);
  const versions = useStore((s) => s.versions);
  const currentVersionIndex = useStore((s) => s.currentVersionIndex);
  const rollbackToVersion = useStore((s) => s.rollbackToVersion);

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

        {/* 版本历史列表 */}
        {versions.length > 1 && (
          <div className="mt-2">
            <div className="text-[10px] text-gray-500 font-mono flex items-center gap-1 mb-1">
              <History className="w-3 h-3" /> 版本历史
            </div>
            <div className="flex flex-wrap gap-1">
              {versions.map((v, i) => (
                <button
                  key={v.version}
                  onClick={() => !isRunning && rollbackToVersion(i)}
                  disabled={isRunning}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-all ${
                    i === currentVersionIndex
                      ? 'bg-lightcyan/20 dark:bg-darkcyan/20 text-lightcyan dark:text-darkcyan border border-lightcyan/40 dark:border-darkcyan/40'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700'
                  } disabled:opacity-50`}
                >
                  {v.version}
                </button>
              ))}
            </div>
          </div>
        )}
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
