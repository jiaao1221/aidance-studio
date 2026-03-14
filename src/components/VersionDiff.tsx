import { useStore } from '@/store';
import { GitMerge, ArrowRight } from 'lucide-react';

export function VersionDiff() {
  const diffs = useStore((s) => s.currentDiffs);
  const currentVersion = useStore((s) => s.currentVersion);

  return (
    <div className="p-4 flex flex-col h-full">
      <h2 className="text-xs text-gray-800 dark:text-gray-200 font-bold mb-3 flex items-center gap-2">
        <GitMerge className="w-3.5 h-3.5 text-blue-500" /> 代码变更 Diff
      </h2>
      <div className="flex-1 overflow-y-auto space-y-2 pr-2">
        {diffs.map((diff) => (
          <div
            key={diff.key}
            className="bg-gray-50 dark:bg-[#12141C] rounded border border-gray-200 dark:border-gray-800 p-2 flex justify-between items-center text-[11px] shadow-sm dark:shadow-none"
          >
            <span className="text-gray-600 dark:text-gray-400 font-bold w-16">
              {diff.key}
            </span>
            <div className="flex items-center gap-2 flex-1 justify-end font-mono">
              <span className="text-red-500 line-through decoration-red-500/50">
                {diff.old}
              </span>
              <ArrowRight className="w-3 h-3 text-gray-400 dark:text-gray-600" />
              <span className="text-emerald-600 dark:text-green-400 font-bold">
                {diff.new}
              </span>
            </div>
          </div>
        ))}
        {diffs.length === 0 && (
          <div className="h-full flex items-center justify-center text-gray-400 text-xs italic">
            版本 {currentVersion || 'v1.0'} 无历史变更。
          </div>
        )}
      </div>
    </div>
  );
}
