import { RotateCcw, History, Cpu, Play, Square } from 'lucide-react';
import { useStore } from '@/store';
import { runIteration, resetDemo } from '@/orchestrator';

export function ControlButtons() {
  const isRunning = useStore((s) => s.isRunning);
  const currentVersionIndex = useStore((s) => s.currentVersionIndex);
  const iterationPrompt = useStore((s) => s.iterationPrompt);
  const rollbackToVersion = useStore((s) => s.rollbackToVersion);
  const initialPrompt = useStore((s) => s.initialPrompt);
  const hasGenerated = useStore((s) => s.hasGenerated);
  const selectedSkillId = useStore((s) => s.selectedSkillId);
  const stopGeneration = useStore((s) => s.stopGeneration);

  const handleIterate = () => {
    if (!iterationPrompt || isRunning) return;
    runIteration(iterationPrompt);
  };

  const handleGenerate = () => {
    if (isRunning) return;
    runIteration(initialPrompt);
  };

  const handleRollback = () => {
    if (currentVersionIndex > 0) {
      rollbackToVersion(currentVersionIndex - 1);
    }
  };

  const btnSecondary =
    'py-2.5 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg font-semibold text-gray-700 dark:text-gray-200 shadow-sm dark:shadow-none transition-all active:scale-95 disabled:opacity-50 flex justify-center items-center gap-2 text-sm';

  return (
    <div className="mt-auto flex flex-col gap-3">
      {isRunning ? (
        <button
          onClick={stopGeneration}
          className="w-full py-3 bg-red-500 dark:bg-red-600 text-white hover:bg-red-600 dark:hover:bg-red-500 rounded-lg font-bold transition-all shadow-md active:scale-95 flex justify-center items-center gap-2"
        >
          <Square className="w-4 h-4" /> 终止生成
        </button>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={handleGenerate} disabled={hasGenerated || !selectedSkillId} className={btnSecondary}>
              <Play className="w-4 h-4" /> 生成项目
            </button>
            <button
              onClick={handleRollback}
              disabled={!hasGenerated || currentVersionIndex <= 0}
              className={btnSecondary}
            >
              <History className="w-4 h-4" /> 回退版本
            </button>
          </div>
          <button
            onClick={handleIterate}
            disabled={!hasGenerated || !iterationPrompt}
            className="w-full py-3 bg-lightcyan dark:bg-darkcyan text-white dark:text-darkbg hover:bg-cyan-500 dark:hover:bg-cyan-300 rounded-lg font-bold transition-all shadow-md dark:shadow-[0_0_15px_rgba(69,243,255,0.4)] active:scale-95 disabled:opacity-50 flex justify-center items-center gap-2"
          >
            <Cpu className="w-4 h-4" /> 开始迭代构建
          </button>
          <button onClick={resetDemo} disabled={!hasGenerated} className={btnSecondary}>
            <RotateCcw className="w-4 h-4" /> 重置演示
          </button>
        </>
      )}
    </div>
  );
}
