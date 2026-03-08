# AI Dance Studio — 工作进度与计划

## 当前状态：Step 2 已完成，准备进入 Step 3

## 已完成工作

### Step 1：项目脚手架 + 核心架构
- [x] React 18 + TypeScript + Vite + Tailwind CSS 3 项目初始化
- [x] Zustand 状态管理 Store 设计与实现
- [x] 可插拔 Agent Provider 架构（AgentProvider 接口 + AgentRegistry）
- [x] MockProvider 实现（30ms 分块流式模拟）
- [x] Pipeline 编排器（orchestrator）
- [x] 路径别名 `@/*` 配置
- [x] 自定义 Tailwind 主题色 + 字体

### Step 2：UI 组件 + Mock 数据 + 交互 + 视觉微调
- [x] 三栏布局（LeftPanel / CenterPanel / RightPanel）
- [x] 所有 UI 组件实现（共 15 个组件）
- [x] 深色/浅色主题切换
- [x] CSS 动画迁移（cyber-grid、falling-note、bounce、pop-in 等）
- [x] v1.0 和 v1.3 两套完整 Mock 数据
- [x] 完整交互流程：生成 → 迭代 → 回退 → 重置

#### 视觉微调记录
- [x] 修复 Pipeline 横线溢出（progress clamp 到 100%，轨道对齐节点中心）
- [x] 移除 "Demo" 字样
- [x] 日志区增加清除按钮，修复溢出问题（min-h-0）
- [x] Agent 输出从纯文本改为 Markdown 渲染（react-markdown + @tailwindcss/typography）
- [x] "前端开发" 改为 "全栈开发"
- [x] 首次加载为空状态，需点击「生成项目」才开始
- [x] 按钮 enable/disable 逻辑（hasGenerated 标志）
- [x] 预览区占位界面（Gamepad2 图标 + 提示文字，适配双主题）
- [x] Agent Tab 显示实时计时（running 时每 100ms 刷新，完成后显示总耗时）
- [x] GamePreview 的 feedbackText 随机 Perfect/Good
- [x] "Diff:" 改为 "Difficulty:"
- [x] Agent 输出头部增加 updatedAt 时间显示
- [x] ControlButtons 增加「生成项目」按钮

## 未完成工作

### Step 3：接入真实 LLM Agent（核心价值）
- [ ] 实现 `ClaudeProvider`（调用 Claude API，流式响应）
- [ ] 或实现 `OpenAIProvider`（调用 OpenAI API）
- [ ] 为每个角色设计 system prompt 模板（PM/UI/Dev/QA）
- [ ] API Key 管理方案（环境变量 / 前端设置面板 / 轻量后端代理）
- [ ] 流式响应对接（SSE / streaming）
- [ ] 错误处理与重试机制
- [ ] 待确认：用哪个 LLM？纯前端直连还是后端代理？

### Step 4：动态版本系统
- [ ] 支持多次迭代产生动态版本链（不再硬编码 v1.0 → v1.3）
- [ ] 多级回退支持
- [ ] Diff 数据由 LLM 输出动态生成
- [ ] 版本快照存储与恢复

### Step 5：部署与打磨
- [ ] 1440px ~ 1920px 响应式适配
- [ ] 性能优化（React.memo、组件懒加载）
- [ ] 部署配置（Vercel / Cloudflare Pages）
- [ ] 可选：添加音效反馈

## 关键决策记录

| 决策 | 选择 | 原因 |
|------|------|------|
| 状态管理 | Zustand | 轻量、无 boilerplate、支持 getState 在组件外使用 |
| Agent 架构 | Provider + Registry | 运行时可切换 mock/real，每个角色可独立配置 |
| Markdown 渲染 | react-markdown | 轻量、支持流式内容实时渲染 |
| Agent 进度展示 | 实时计时器 | LLM 调用无确定性进度，计时比进度条更真实 |
| 首次加载 | 空状态 | 演示时需要展示从零生成的完整流程 |

## 参考文件

- `reference/original-requirements.txt`：原始需求文档（中文）
- `reference/gemini-vue3-demo.html`：Gemini 生成的 618 行 Vue 3 单文件参考（有已知 bug，仅作视觉参考）
