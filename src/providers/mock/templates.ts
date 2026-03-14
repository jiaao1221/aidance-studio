import type { AgentRole } from '../types';

interface MockTemplate {
  content: string;
  deliverable: string;
}

// v1.0 基础版本内容（丰富版，对齐 demo_req.txt 要求）
const v1Templates: Record<AgentRole, MockTemplate> = {
  pm: {
    deliverable: '【产品需求文档 PRD】',
    content: `**版本 1.0 基础需求文档**

**1. 游戏目标**
玩家需根据屏幕提示按下方向键完成舞步，在限定时间内获得尽可能高的分数。

**2. 核心玩法**
- 4 轨道音符下落机制（←↑↓→）。
- 音符到达判定区时按下对应方向键得分。
- 漏掉音符连击(Combo)归零。
- 单局时长 60 秒，结束后展示成绩页。

**3. 计分规则**
- 基础击中：+10 分。
- 连击加成：Combo > 10 时 1.5 倍分。
- 最终评级：S / A / B / C 四档。

**4. 页面结构**
- 游戏主界面（背景 + 角色 + 4轨道 + 计分板）
- 开始页（标题 + 开始按钮）
- 结束页（得分 + 评级 + 重玩按钮）`,
  },
  ui: {
    deliverable: '【视觉设计说明与资产清单 v1】',
    content: `**视觉规范 v1.0**

**1. 主色调**
深紫渐变 (#7C3AED → #312E81)，突出夜店活泼氛围。

**2. 角色风格**
采用默认矢量 3D 舞者 (🕺)，居中展示，带轻微阴影。

**3. 背景风格**
紫色渐变舞台，无额外粒子特效，保持简洁。

**4. 动效反馈**
- 击中时按键轻微缩放 (scale 1.2 → 1.0)。
- 角色随节奏 Bounce 弹动（0.5s 周期）。
- 音符下落速度：1.5s 从顶部到判定区。`,
  },
  dev: {
    deliverable: '【核心模块代码】',
    content: `**技术开发摘要 v1.0**

**技术栈:** Vanilla JS + Canvas

**已创建页面:**
- index.html — 游戏主入口
- result.html — 结算页面

**已实现组件:**
[x] \`GameLoop.js\` — 60fps 主循环，requestAnimationFrame 驱动。
[x] \`NoteSpawner.js\` — 固定间隔生成音符，4轨道随机分配。
[x] \`Collision.js\` — 矩形重叠检测，判定区 ±30px 容差。
[x] \`UIManager.js\` — DOM 分数/Combo 实时更新。

**待优化内容:**
- 音符生成节奏尚未与音乐 BPM 同步。
- 移动端触控适配未完成。`,
  },
  qa: {
    deliverable: '【自动化测试报告 v1.0】',
    content: `**测试报告 v1.0**

**核心用例:**
- 单击命中测试（Pass）
- 多键同时按下冲突测试（Pass）
- Combo 归零逻辑（Pass）
- 60秒计时结束跳转结算页（Pass）

**边界场景:**
- 窗口缩放时重绘正常，性能维持稳定。
- 快速连续按键无丢帧现象。

**当前发现问题:**
- 无严重缺陷。

**风险提示:**
- 音符密度较高时低端设备可能掉帧，建议后续增加性能档位。`,
  },
};

// v1.3 迭代版本内容
const v1_3Templates: Record<AgentRole, MockTemplate> = {
  pm: {
    deliverable: '【PRD 更新说明 v1.3】',
    content: `**版本 1.3 需求更新说明**

**1. 核心调整**
- 难度降低：全局音符下落速度系数调至 0.8。
- 增加精度判定：Perfect (中心 ±15px, +100), Good (边缘 ±30px, +50), Miss (归零)。

**2. 视觉变更**
- 主角更换为"熊猫" (🐼)。
- 整体氛围采用"赛博朋克风"。
- 增加 Perfect/Good 的屏幕弹出反馈动效。

**3. 页面结构调整**
- 游戏主界面新增反馈文字层 (z-index: 20)。
- 底部按键区增加霓虹发光效果。`,
  },
  ui: {
    deliverable: '【视觉设计更新 v1.3】',
    content: `**视觉设计更新 v1.3**

**1. 赛博朋克重构**
- 背景置换为深空色盘 (#0F0C29 → #302B63 → #24243E)。
- 底部加入 3D Neon Grid 网格动画，透视 60° 无限滚动。
- 角色替换为 🐼 资产，保持 Bounce 弹动。

**2. 霓虹反馈体系**
- 四条轨道赋予独立的发光色 (Cyan, Pink, Purple, Emerald)。
- 增加大号斜体 Pop-in 弹出动画作为 Perfect 评价反馈。
- 底部方向键增加 10px 霓虹外发光 (box-shadow)。

**3. 资产清单**
- 背景网格 CSS 动画 (cyber-grid)
- 角色 emoji 🐼
- 反馈文字动画 (pop-in keyframes)`,
  },
  dev: {
    deliverable: '【代码重构记录 v1.3】',
    content: `**代码重构记录 v1.3**

**已更新参数:**
[x] \`NoteSpawner.js\` — 速度系数从 1.0 降至 0.8。
[x] \`Collision.js\` — 扩展 hitZone，新增 center (±15px) 与 margin (±30px) 双级判定。

**已实现组件:**
[x] \`CSS/DOM\` — 注入赛博网格 Keyframes 与霓虹滤镜。
[x] \`UIManager.js\` — 新增 \`renderFeedbackText()\` 飘字动画触发。
[x] \`ThemeManager.js\` — 角色/背景资产热替换逻辑。

**待优化内容:**
- 霓虹滤镜在 Safari 下有轻微闪烁，需加 will-change 优化。

**状态:** 编译通过，无报错。`,
  },
  qa: {
    deliverable: '【回归与特性测试 v1.3】',
    content: `**回归与特性测试 v1.3**

**核心用例:**
- 熊猫资产加载测试 (Pass, 无跨域/体积异常)
- 多级判定边界测试：准确输出 Perfect / Good (Pass)
- 降速后计时同步检测 (Pass)

**边界场景:**
- 霓虹动效性能监控：FPS 稳定 60 (Pass)
- 快速切换版本无残留动画 (Pass)

**当前发现问题:**
- Safari 下网格动画偶现 1px 抖动，非阻塞性问题。

**风险提示:**
- 建议后续增加 Good/Perfect 判定的可配置阈值。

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
