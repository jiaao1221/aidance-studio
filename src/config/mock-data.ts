import type { PreviewState, DiffItem } from '@/store/types';

// v1.0 基础预览状态
const basePreviewState: PreviewState = {
  bgClass: 'bg-gradient-to-b from-purple-800 to-indigo-900',
  character: '🕺',
  difficulty: 'NORMAL',
  isCyberpunk: false,
  neonScore: false,
  noteColors: ['text-white', 'text-white', 'text-white', 'text-white'],
};

// 迭代后的预览状态
const iteratedPreviewState: PreviewState = {
  bgClass: 'bg-gradient-to-br from-[#0F0C29] via-[#302B63] to-[#24243E]',
  character: '🐼',
  difficulty: 'EASY',
  isCyberpunk: true,
  neonScore: true,
  noteColors: ['text-[#06B6D4]', 'text-[#EC4899]', 'text-[#8B5CF6]', 'text-[#10B981]'],
};

// 迭代版本的 Diff 数据
const iterationDiffs: DiffItem[] = [
  { key: '角色', old: '默认舞者 (🕺)', new: '熊猫 (🐼)' },
  { key: '背景', old: '经典紫渐变舞台', new: '赛博深空 + 动态网格' },
  { key: '难度', old: 'Normal', new: 'Easy (音符速度 -20%)' },
  { key: '评分', old: '无反馈文案', new: '新增 Perfect / Good 弹出反馈' },
  { key: 'UI', old: '基础白色调', new: '增加彩色霓虹描边与光效' },
];

/** 根据版本号动态获取预览状态 */
export function getPreviewState(version: string): PreviewState {
  if (version === 'v1.0') return { ...basePreviewState };
  return { ...iteratedPreviewState };
}

/** 根据版本号动态获取 Diff 数据 */
export function getDiffs(version: string): DiffItem[] {
  if (version === 'v1.0') return [];
  return [...iterationDiffs];
}

// 保留静态导出供初始化使用
export const previewStates: Record<string, PreviewState> = {
  'v1.0': basePreviewState,
};
