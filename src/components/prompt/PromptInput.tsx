import { useStore } from '@/store';

export function PromptInput() {
  const initialPrompt = useStore((s) => s.initialPrompt);
  const setInitialPrompt = useStore((s) => s.setInitialPrompt);
  const iterationPrompt = useStore((s) => s.iterationPrompt);
  const setIterationPrompt = useStore((s) => s.setIterationPrompt);
  const isRunning = useStore((s) => s.isRunning);

  return (
    <>
      <div>
        <h2 className="text-sm font-semibold mb-2 flex items-center gap-2 text-gray-700 dark:text-gray-300">
          <span className="text-lightpurple dark:text-darkpurple">◆</span> 初始产品需求
        </h2>
        <textarea
          value={initialPrompt}
          onChange={(e) => setInitialPrompt(e.target.value)}
          disabled={isRunning}
          className="w-full h-24 bg-white dark:bg-[#0A0B10] border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-gray-200 font-mono text-xs focus:outline-none focus:border-lightpurple dark:focus:border-darkpurple transition-all resize-none shadow-sm dark:shadow-inner"
          placeholder="选择游戏 SKILL 自动填充，或手动输入需求..."
        />
      </div>

      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold flex items-center gap-2 text-gray-800 dark:text-gray-200">
            <span className="text-lightpink dark:text-darkpink">✦</span> 需求变更
          </h2>
        </div>
        <textarea
          value={iterationPrompt}
          onChange={(e) => setIterationPrompt(e.target.value)}
          disabled={isRunning}
          className="w-full flex-1 bg-white dark:bg-[#0A0B10] border border-gray-300 dark:border-gray-700 rounded-lg p-3 text-gray-900 dark:text-white font-mono text-xs focus:outline-none focus:border-lightcyan dark:focus:border-darkcyan transition-all resize-none shadow-sm dark:shadow-inner"
          placeholder="输入你想让 AI 修改的内容..."
        />
      </div>
    </>
  );
}
