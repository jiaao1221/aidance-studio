import { LeftPanel } from '@/components/layout/LeftPanel';
import { CenterPanel } from '@/components/layout/CenterPanel';
import { RightPanel } from '@/components/layout/RightPanel';

export default function App() {
  return (
    <div className="w-screen h-screen p-4 flex gap-4 text-sm font-sans bg-lightbg dark:bg-darkbg text-gray-900 dark:text-gray-100">
      <div className="w-full h-full flex gap-4 max-w-[1920px] mx-auto">
        <LeftPanel />
        <CenterPanel />
        <RightPanel />
      </div>
    </div>
  );
}
