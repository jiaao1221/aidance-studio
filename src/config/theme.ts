import type { PreviewState, DiffItem } from '@/store/types';

export const previewStates: Record<string, PreviewState> = {
  'v1.0': {
    bgClass: 'bg-gradient-to-b from-purple-800 to-indigo-900',
    character: '🕺',
    difficulty: 'NORMAL',
    isCyberpunk: false,
    neonScore: false,
    noteColors: ['text-white', 'text-white', 'text-white', 'text-white'],
  },
  'v1.3': {
    bgClass: 'bg-gradient-to-br from-[#0F0C29] via-[#302B63] to-[#24243E]',
    character: '🐼',
    difficulty: 'EASY',
    isCyberpunk: true,
    neonScore: true,
    noteColors: ['text-[#06B6D4]', 'text-[#EC4899]', 'text-[#8B5CF6]', 'text-[#10B981]'],
  },
};

export const diffsData: Record<string, DiffItem[]> = {
  'v1.0': [],
  'v1.3': [
    { key: '角色', old: '默认舞者 (🕺)', new: '熊猫 (🐼)' },
    { key: '背景', old: '经典紫渐变舞台', new: '赛博深空 + 动态网格' },
    { key: '难度', old: 'Normal', new: 'Easy (音符速度 -20%)' },
    { key: '评分', old: '无反馈文案', new: '新增 Perfect / Good 弹出反馈' },
    { key: 'UI', old: '基础白色调', new: '增加彩色霓虹描边与光效' },
  ],
};
