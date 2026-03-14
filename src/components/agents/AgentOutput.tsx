import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { useStore } from '@/store';
import { agentConfigs } from '@/config/agents';
import { FileOutput, Clock } from 'lucide-react';

export function AgentOutput() {
  const agents = useStore((s) => s.agents);
  const activeAgent = useStore((s) => s.activeAgent);
  const currentVersion = useStore((s) => s.currentVersion);
  const versions = useStore((s) => s.versions);
  const currentVersionIndex = useStore((s) => s.currentVersionIndex);
  const rollbackToVersion = useStore((s) => s.rollbackToVersion);
  const containerRef = useRef<HTMLDivElement>(null);

  const agent = agents[activeAgent];
  const config = agentConfigs.find((c) => c.role === activeAgent);

  // 自动滚动到底部
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [agent.content]);

  return (
    <div
      ref={containerRef}
      className="flex-1 p-6 overflow-y-auto relative bg-white dark:bg-[#0d0f16]"
    >
      <div className="h-full flex flex-col">
        {/* 头部 */}
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              {config?.roleDesc}
            </h3>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5 max-w-xs">
              {config?.skill}
            </p>
            <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-400 font-mono">
              <Clock className="w-3 h-3" />
              最近更新: {agent.updatedAt}
            </div>
          </div>
          {/* 版本切换 tabs */}
          {versions.length > 0 && (
            <div className="flex bg-gray-100 dark:bg-gray-800 p-0.5 rounded text-[11px] font-medium gap-0.5 max-w-[200px] overflow-x-auto">
              {versions.map((v, i) => (
                <button
                  key={v.version}
                  onClick={() => rollbackToVersion(i)}
                  className={`px-2.5 py-1 rounded transition whitespace-nowrap ${
                    i === currentVersionIndex
                      ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white'
                      : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  {v.version}
                </button>
              ))}
            </div>
          )}
          {versions.length === 0 && currentVersion && (
            <span className="text-[11px] font-mono text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
              {currentVersion}
            </span>
          )}
        </div>

        {/* 内容 */}
        <div className="flex-1 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
          <div className="inline-block px-2.5 py-1 bg-gray-50 dark:bg-gray-800 rounded text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-3 border border-gray-200 dark:border-gray-700">
            <FileOutput className="w-3 h-3 inline mr-1" />
            {agent.deliverable}
          </div>

          <div
            className={`prose prose-sm dark:prose-invert max-w-none ${
              agent.status === 'running' ? 'typing-cursor' : ''
            }`}
          >
            {agent.content && <ReactMarkdown>{agent.content}</ReactMarkdown>}
            {agent.content === '' && agent.status === 'idle' && (
              <span className="text-gray-400 italic">
                等待上游节点执行完毕...
              </span>
            )}
            {agent.status === 'failed' && (
              <span className="text-red-500 font-bold">
                执行失败: {agent.error}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
