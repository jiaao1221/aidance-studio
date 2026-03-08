import { useEffect, useRef } from 'react';
import { useStore } from '@/store';
import { Terminal, Trash2 } from 'lucide-react';

const levelColorMap: Record<string, string> = {
  info: 'text-gray-500',
  success: 'text-emerald-600 dark:text-green-400 font-bold',
  warning: 'text-yellow-600 dark:text-yellow-400',
  error: 'text-red-500 font-bold',
};

export function SystemLog() {
  const logs = useStore((s) => s.logs);
  const clearLogs = useStore((s) => s.clearLogs);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs.length]);

  return (
    <div className="flex-1 min-h-0 p-4 flex flex-col">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-xs text-gray-800 dark:text-gray-200 font-bold flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-gray-500" /> 执行日志
        </h2>
        <button
          onClick={clearLogs}
          className="text-gray-400 hover:text-red-500 transition-colors"
          title="清除日志"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div
        ref={containerRef}
        className="flex-1 min-h-0 overflow-y-auto bg-gray-50 dark:bg-black/50 rounded-lg border border-gray-200 dark:border-gray-800 p-3 font-mono text-[10px] space-y-2 shadow-inner"
      >
        {logs.map((log, idx) => (
          <div key={idx} className="flex gap-3 leading-relaxed">
            <span className="text-gray-400 shrink-0">[{log.time}]</span>
            <span className={levelColorMap[log.level] ?? 'text-gray-500'}>
              {log.msg}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
