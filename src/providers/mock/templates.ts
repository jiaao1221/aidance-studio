import type { AgentRole } from '../types';

interface MockTemplate {
  content: string;
  deliverable: string;
}

// v1.0 基础版本内容（火柴人游戏风格）
const v1Templates: Record<AgentRole, MockTemplate> = {
  pm: {
    deliverable: '【产品需求文档 PRD】',
    content: `**版本 1.0 基础需求文档**

**1. 游戏目标**
玩家操控火柴人角色在霓虹风格的平台间跳跃，收集发光星星，躲避障碍物，在限定时间内获得尽可能高的分数。

**2. 核心玩法**
- 火柴人左右移动 + 跳跃，有重力物理系统。
- 多层霓虹发光平台，部分平台会移动或消失。
- 收集星星得分，碰到尖刺障碍物扣血。
- 单局时长 60 秒，结束后展示成绩页。

**3. 计分规则**
- 收集星星：+10 分。
- 连续收集加成：连续 5 个不落地 1.5 倍分。
- 最终评级：S / A / B / C 四档。

**4. 页面结构**
- 游戏主界面（深色背景 + 火柴人 + 平台 + 计分板）
- 开始页（标题 + 开始按钮）
- 结束页（得分 + 评级 + 重玩按钮）`,
  },
  ui: {
    deliverable: '【视觉设计说明与资产清单 v1】',
    content: `**视觉规范 v1.0**

**1. 主色调**
深色背景 (#0a0a0a → #1a1a2e)，霓虹线条为主视觉元素。

**2. 角色风格**
火柴人线条绘制，白色主体线条，关节用青色发光圆点标记。

**3. 背景风格**
纯黑背景，底部霓虹网格线透视滚动，零星粒子漂浮。

**4. 动效反馈**
- 跳跃时脚底产生青色粒子喷射。
- 收集星星时爆裂为金色粒子。
- 受伤时火柴人闪烁红色 0.5s。`,
  },
  dev: {
    deliverable: '【核心模块代码】',
    content: `**技术开发摘要 v1.0**

**技术栈:** Vanilla JS + Canvas

**已创建页面:**
- index.html — 游戏主入口（单文件）

**已实现组件:**
[x] \`GameLoop\` — 60fps 主循环，requestAnimationFrame 驱动。
[x] \`StickmanRenderer\` — 火柴人线条绘制 + 关节发光。
[x] \`PlatformManager\` — 霓虹平台生成与碰撞检测。
[x] \`ParticleSystem\` — 粒子特效（跳跃喷射、收集爆裂）。

**待优化内容:**
- 移动平台的碰撞边界需微调。
- 粒子数量在低端设备需限制。`,
  },
  qa: {
    deliverable: '【自动化测试报告 v1.0】',
    content: `**测试报告 v1.0**

**核心用例:**
- 火柴人移动跳跃测试（Pass）
- 平台碰撞检测（Pass）
- 星星收集计分（Pass）
- 60秒计时结束跳转结算页（Pass）

**边界场景:**
- 窗口缩放时 Canvas 重绘正常。
- 快速连续跳跃无穿模现象。

**当前发现问题:**
- 无严重缺陷。

**风险提示:**
- 粒子特效密集时低端设备可能掉帧，建议后续增加性能档位。`,
  },
};

// v1.3 迭代版本内容
const v1_3Templates: Record<AgentRole, MockTemplate> = {
  pm: {
    deliverable: '【PRD 更新说明 v1.3】',
    content: `**版本 1.3 需求更新说明**

**1. 核心调整**
- 新增双段跳能力，增加操作深度。
- 增加移动平台和尖刺障碍物类型。
- 新增无敌星星道具（持续 5 秒）。

**2. 视觉变更**
- 粒子特效密度提升 2 倍。
- 火柴人跳跃拖尾改为彩虹渐变。
- 新增霓虹脉冲背景动效。

**3. 页面结构调整**
- 游戏主界面新增道具状态栏。
- 结算页增加最远距离统计。`,
  },
  ui: {
    deliverable: '【视觉设计更新 v1.3】',
    content: `**视觉设计更新 v1.3**

**1. 粒子特效升级**
- 跳跃粒子从单色改为青/粉渐变拖尾。
- 背景增加脉冲式霓虹光波，从中心向外扩散。
- 无敌状态火柴人全身金色发光 + 粒子环绕。

**2. 新增视觉元素**
- 移动平台边缘有流动霓虹光带。
- 尖刺障碍物用红色脉冲发光标记。
- 道具星星有旋转 + 缩放呼吸动画。

**3. 资产清单**
- 彩虹拖尾粒子系统
- 霓虹脉冲背景动画
- 道具状态 UI 图标`,
  },
  dev: {
    deliverable: '【代码重构记录 v1.3】',
    content: `**代码重构记录 v1.3**

**已更新参数:**
[x] \`StickmanController\` — 新增双段跳逻辑，空中可二次跳跃。
[x] \`PlatformManager\` — 新增移动平台类型和尖刺碰撞。

**已实现组件:**
[x] \`PowerUpSystem\` — 无敌星星道具拾取与倒计时。
[x] \`ParticleSystem\` — 粒子密度翻倍，新增彩虹渐变模式。
[x] \`BackgroundFX\` — 霓虹脉冲波动画。

**待优化内容:**
- 双段跳动画过渡需更平滑。

**状态:** 编译通过，无报错。`,
  },
  qa: {
    deliverable: '【回归与特性测试 v1.3】',
    content: `**回归与特性测试 v1.3**

**核心用例:**
- 双段跳功能测试 (Pass)
- 移动平台碰撞检测 (Pass)
- 无敌道具持续时间准确 (Pass)

**边界场景:**
- 粒子特效翻倍后 FPS 稳定 58+ (Pass)
- 无敌状态结束瞬间碰撞判定正确 (Pass)

**当前发现问题:**
- 极端情况下双段跳 + 移动平台可能穿模，概率 <1%。

**风险提示:**
- 建议后续增加粒子数量上限配置。

**结论:** 达到发布标准，准予构建 v1.3。`,
  },
};

export function getMockTemplate(role: AgentRole, version: string): MockTemplate {
  if (version === 'v1.0') {
    return v1Templates[role];
  }
  // 动态版本：基于 v1.3 模板，替换版本号
  const base = v1_3Templates[role];
  return {
    deliverable: base.deliverable.replace(/v1\.3/g, version),
    content: base.content.replace(/v1\.3/g, version).replace(/版本 1\.3/g, `版本 ${version.replace('v', '')}`),
  };
}

export { v1Templates, v1_3Templates };
