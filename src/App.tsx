import { LeftPanel } from '@/components/layout/LeftPanel';
import { CenterPanel } from '@/components/layout/CenterPanel';
import { RightPanel } from '@/components/layout/RightPanel';

export default function App() {
  return (
    <div className="w-screen h-screen flex flex-col text-sm font-sans bg-lightbg dark:bg-darkbg text-gray-900 dark:text-gray-100">
      {/* 顶部 Slogan 横幅 */}
      <div className="relative w-full h-8 flex-shrink-0 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-lightcyan/10 dark:from-darkcyan/10 via-lightpurple/10 dark:via-darkpurple/10 to-lightcyan/10 dark:to-darkcyan/10" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-lightcyan/40 dark:via-darkcyan/40 to-transparent" />
        <span className="relative text-xs font-bold tracking-[0.2em] bg-gradient-to-r from-lightcyan dark:from-darkcyan to-lightpurple dark:to-darkpurple bg-clip-text text-transparent">
          用 AI 所长，高效生产
        </span>
        <span className="absolute right-6 text-[10px] font-mono text-gray-400 dark:text-gray-500 uppercase tracking-wider">
          Multi-Agent · Claude Router
        </span>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 min-h-0 p-4 pt-3">
        <div className="w-full h-full flex gap-4 max-w-[1920px] mx-auto">
          <LeftPanel />
          <CenterPanel />
          <RightPanel />
        </div>
      </div>
    </div>
  );
}
