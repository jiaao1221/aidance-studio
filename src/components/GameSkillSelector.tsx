import { useState, useEffect } from 'react';
import { useStore } from '@/store';
import { loadSkills } from '@/config/game-skills';
import type { GameSkill } from '@/config/game-skills';
import { Sparkles, ChevronDown, ChevronUp, Check } from 'lucide-react';

export function GameSkillSelector() {
  const selectedSkillId = useStore((s) => s.selectedSkillId);
  const selectSkill = useStore((s) => s.selectSkill);
  const setInitialPrompt = useStore((s) => s.setInitialPrompt);
  const [skills, setSkills] = useState<GameSkill[]>([]);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    loadSkills().then(setSkills);
  }, []);

  const selectedSkill = skills.find((s) => s.id === selectedSkillId);

  const handleSelect = (skill: GameSkill) => {
    selectSkill(skill.id);
    setInitialPrompt(skill.prompt);
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center justify-between text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-lightcyan dark:text-darkcyan" />
          游戏 SKILL
          {selectedSkill && (
            <span className="px-1.5 py-0.5 bg-lightcyan/20 dark:bg-darkcyan/20 text-lightcyan dark:text-darkcyan rounded text-[10px] font-bold">
              {selectedSkill.name}
            </span>
          )}
        </span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {expanded && (
      <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
        {skills.map((skill) => {
          const selected = skill.id === selectedSkillId;
          return (
            <button
              key={skill.id}
              onClick={() => handleSelect(skill)}
              title={skill.desc}
              className={`relative text-left rounded-lg px-2.5 py-2 border transition-all ${
                selected
                  ? 'bg-lightcyan/10 dark:bg-darkcyan/10 border-lightcyan/50 dark:border-darkcyan/50'
                  : 'bg-white dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              {selected && (
                <span className="absolute top-1 right-1.5">
                  <Check className="w-2.5 h-2.5 text-lightcyan dark:text-darkcyan" />
                </span>
              )}
              <div className="text-base leading-none mb-1">{skill.icon}</div>
              <div className={`text-[10px] font-semibold leading-tight ${
                selected ? 'text-lightcyan dark:text-darkcyan' : 'text-gray-700 dark:text-gray-200'
              }`}>
                {skill.name}
              </div>
              <div className="text-[9px] text-gray-400 dark:text-gray-500 mt-0.5 leading-tight line-clamp-2">
                {skill.desc}
              </div>
            </button>
          );
        })}
      </div>
      )}
    </div>
  );
}
