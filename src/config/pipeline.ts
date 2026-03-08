import type { PipelineStep } from '@/store/types';

export const defaultPipelineSteps: PipelineStep[] = [
  { name: '需求分析', status: 'pending' },
  { name: 'UI设计', status: 'pending' },
  { name: '代码开发', status: 'pending' },
  { name: '测试验证', status: 'pending' },
  { name: '构建运行', status: 'pending' },
];

export const presetTags = ['赛博朋克风', '熊猫角色', '双人模式', '降低难度'];
