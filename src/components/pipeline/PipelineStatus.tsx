import { useStore } from '@/store';
import { Check } from 'lucide-react';

export function PipelineStatus() {
  const steps = useStore((s) => s.pipelineSteps);
  const doneCount = steps.filter((s) => s.status === 'done').length;
  const progress = Math.min((doneCount / (steps.length - 1)) * 100, 100);

  return (
    <div className="p-5">
      <h2 className="text-xs text-gray-500 font-bold mb-4 tracking-wider uppercase">
        Pipeline Status
      </h2>
      <div className="flex justify-between relative z-0 overflow-hidden">
        {/* 背景轨道 — 用 inset-x 匹配首尾节点中心 */}
        <div className="absolute top-4 left-[28px] right-[28px] h-1 bg-gray-200 dark:bg-gray-800 -z-10 rounded" />
        {/* 进度填充 */}
        <div
          className="absolute top-4 left-[28px] h-1 bg-lightcyan dark:bg-darkcyan -z-10 transition-all duration-700 rounded"
          style={{ width: `calc((100% - 56px) * ${progress / 100})` }}
        />

        {steps.map((step, index) => (
          <div key={index} className="flex flex-col items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                step.status === 'done'
                  ? 'bg-lightcyan text-white dark:bg-darkcyan dark:text-darkbg shadow-md dark:shadow-[0_0_10px_rgba(69,243,255,0.6)]'
                  : step.status === 'running'
                    ? 'bg-white dark:bg-darkbg border-2 border-lightcyan dark:border-darkcyan text-lightcyan dark:text-darkcyan animate-pulse shadow-sm'
                    : step.status === 'failed'
                      ? 'bg-red-500 text-white shadow-md'
                      : 'bg-white dark:bg-darkbg border border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500'
              }`}
            >
              {step.status === 'done' ? (
                <Check className="w-4 h-4" />
              ) : (
                <span>{index + 1}</span>
              )}
            </div>
            <span
              className={`text-[10px] font-mono font-semibold text-center w-14 ${
                step.status === 'running'
                  ? 'text-lightcyan dark:text-darkcyan'
                  : step.status === 'done'
                    ? 'text-gray-800 dark:text-gray-300'
                    : 'text-gray-400 dark:text-gray-600'
              }`}
            >
              {step.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
