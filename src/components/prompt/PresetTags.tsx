import { useStore } from '@/store';
import { presetTags } from '@/config/pipeline';

export function PresetTags() {
  const iterationPrompt = useStore((s) => s.iterationPrompt);
  const setIterationPrompt = useStore((s) => s.setIterationPrompt);

  const handleClick = (tag: string) => {
    setIterationPrompt(iterationPrompt ? `${iterationPrompt}，${tag}` : tag);
  };

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {presetTags.map((tag) => (
        <button
          key={tag}
          onClick={() => handleClick(tag)}
          className="px-3 py-1 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full text-xs text-gray-600 dark:text-gray-300 shadow-sm dark:shadow-none transition-colors"
        >
          {tag}
        </button>
      ))}
    </div>
  );
}
