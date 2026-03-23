import { GlassPanel } from '@/components/shared/GlassPanel';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { PromptInput } from '@/components/prompt/PromptInput';
import { PresetTags } from '@/components/prompt/PresetTags';
import { ControlButtons } from '@/components/prompt/ControlButtons';
import { GameSkillSelector } from '@/components/GameSkillSelector';
import { useStore } from '@/store';
import { History, GitBranch } from 'lucide-react';

export function LeftPanel() {
  const currentVersion = useStore((s) => s.currentVersion);
  const isRunning = useStore((s) => s.isRunning);
  const versions = useStore((s) => s.versions);
  const currentVersionIndex = useStore((s) => s.currentVersionIndex);
  const rollbackToVersion = useStore((s) => s.rollbackToVersion);

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-1/4 h-full flex flex-col gap-4">
      {/* 顶部 Workspace 信息 */}
      <GlassPanel className="flex flex-col relative overflow-hidden max-h-[55%]">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-lightcyan dark:from-darkcyan to-lightpurple dark:to-darkpurple z-10" />
        <div className="flex flex-col gap-2 p-5 overflow-y-auto flex-1">
        <div className="flex justify-between items-center mt-3">
          <h1 className="text-xl font-bold tracking-wide">
            AI Game Studio{' '}
            <span className="text-lightcyan dark:text-darkcyan">Console</span>
          </h1>
          <ThemeToggle />
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
          Stickman Game Live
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

        {/* 版本时间线 */}
        {versions.length >= 1 && (
          <div className="mt-3">
            <div className="text-[10px] text-gray-500 font-mono flex items-center gap-1 mb-2">
              <History className="w-3 h-3" /> 版本历史
              <span className="ml-auto text-gray-400">{versions.length} 个版本</span>
            </div>
            <div className="relative pl-4">
              {/* 时间线竖线 */}
              <div className="absolute left-1.5 top-1 bottom-1 w-px bg-gray-200 dark:bg-gray-700" />
              <div className="flex flex-col gap-2">
                {[...versions].reverse().map((v, ri) => {
                  const i = versions.length - 1 - ri;
                  const isCurrent = i === currentVersionIndex;
                  return (
                    <button
                      key={v.version}
                      onClick={() => !isRunning && rollbackToVersion(i)}
                      disabled={isRunning || isCurrent}
                      className={`relative text-left rounded-md px-2 py-1.5 transition-all border ${
                        isCurrent
                          ? 'bg-lightcyan/10 dark:bg-darkcyan/10 border-lightcyan/40 dark:border-darkcyan/40'
                          : 'bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700/60'
                      } disabled:cursor-default`}
                    >
                      {/* 时间线圆点 */}
                      <span
                        className={`absolute -left-[11px] top-1/2 -translate-y-1/2 w-2 h-2 rounded-full border-2 ${
                          isCurrent
                            ? 'bg-lightcyan dark:bg-darkcyan border-lightcyan dark:border-darkcyan'
                            : 'bg-white dark:bg-gray-900 border-gray-400 dark:border-gray-600'
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono font-bold text-[11px] ${
                          isCurrent
                            ? 'text-lightcyan dark:text-darkcyan'
                            : 'text-gray-600 dark:text-gray-300'
                        }`}>
                          {v.version}
                        </span>
                        <span className="text-[9px] text-gray-400 font-mono">
                          {formatTime(v.createdAt)}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-400 dark:text-gray-500 truncate mt-0.5 flex items-center gap-1">
                        <GitBranch className="w-2.5 h-2.5 flex-shrink-0" />
                        <span className="truncate">{v.prompt.slice(0, 20)}{v.prompt.length > 20 ? '…' : ''}</span>
                      </div>
                      {isCurrent && (
                        <span className="absolute right-1.5 top-1 text-[8px] font-bold text-lightcyan dark:text-darkcyan uppercase tracking-wider">
                          当前
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        </div>
      </GlassPanel>

      {/* Prompt 输入与控制 */}
      <GlassPanel className="p-5 flex flex-col gap-4 flex-1">
        <PromptInput />
        <PresetTags />
        <GameSkillSelector />
        <ControlButtons />
      </GlassPanel>
    </div>
  );
}
