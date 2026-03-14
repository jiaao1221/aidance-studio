# AI Dance Studio — 工作进度与计划

## 当前状态：Step 4 已完成 + 多项功能增强，准备进入 Step 5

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

### Step 3：接入真实 Claude LLM
- [x] Node.js 后端（Express + WebSocket + Anthropic SDK）
- [x] 4 个角色的 system prompt 设计（PM/UI/Dev/QA）
- [x] 流式响应通过 WebSocket 传输
- [x] Dev Agent HTML 代码提取 + 沙盒文件写入
- [x] Express 静态服务提供游戏预览
- [x] 前端 ClaudeProvider 实现（WebSocket 客户端）
- [x] 环境变量驱动 Provider 切换（VITE_PROVIDER=mock|claude）
- [x] GamePreview iframe 渲染真实游戏（Claude 模式）
- [x] 版本号自动递增（Claude 模式：v1.0 → v1.1 → v1.2 ...）
- [x] WebSocket 断线自动拒绝 pending 请求
- [x] 中文错误提示
- [x] 根目录 package.json 添加 dev:server / build:server 脚本

### 目录结构优化（Step 3 后）
- [x] server: 合并 `sandbox/builder.ts` 到 `sandbox/manager.ts`（getPreviewUrl）
- [x] server: 重命名 `prompts/index.ts` → `prompts/types.ts`
- [x] 前端: `config/theme.ts` → `config/mock-data.ts`（名称更准确）
- [x] 前端: 从 `config/pipeline.ts` 拆出 `presetTags` 到 `config/presets.ts`
- [x] 前端: 组件扁平化 — GamePreview/PipelineStatus/VersionDiff/SystemLog 提升到 `components/`
- [x] 删除空目录 preview/, pipeline/, diff/, logs/
- [x] 更新所有受影响的 import 路径
- [x] 同步更新 architecture.md 项目结构树

## 未完成工作

### Step 3：接入真实 LLM Agent（核心价值）— 已完成
- [x] 见上方 Step 3 完成记录

### Step 4：动态版本系统
- [x] 统一版本号自动递增（Mock 和 Claude 模式均为 v1.0 → v1.1 → v1.2 ...）
- [x] 版本快照存储（每次迭代完成后保存 VersionSnapshot 到版本链）
- [x] 多级回退支持（rollbackToVersion 可回退到任意历史版本）
- [x] 从历史版本迭代时自动截断后续版本链
- [x] Mock 数据从硬编码改为动态生成函数（getPreviewState / getDiffs）
- [x] Mock 模板支持动态版本号替换（不再只有 v1.0 / v1.3）
- [x] 左栏新增版本历史按钮列表，支持点击切换到任意版本
- [x] VersionDiff 空状态文案适配动态版本号
- [x] ControlButtons 回退按钮基于 currentVersionIndex 判断 disabled
- [x] resetDemo 清空版本链和版本计数器

### Step 4 改动文件清单
- `src/store/types.ts` — rollback → rollbackToVersion，versionCounter 移入 Versions 区
- `src/store/index.ts` — 重写版本管理逻辑，pushVersion 支持截断，rollbackToVersion 恢复完整快照
- `src/config/mock-data.ts` — 硬编码 → getPreviewState() / getDiffs() 动态函数
- `src/providers/mock/templates.ts` — getMockTemplate 支持动态版本号替换
- `src/orchestrator/index.ts` — 统一版本号递增 + Build 后调用 pushVersion 保存快照
- `src/components/prompt/ControlButtons.tsx` — 适配 rollbackToVersion + currentVersionIndex
- `src/components/VersionDiff.tsx` — 空状态文案显示当前版本号
- `src/components/layout/LeftPanel.tsx` — 新增版本历史按钮列表 UI

### Step 4 后续功能增强
- [x] 顶部 slogan 横幅"用 AI 所长，高效生产"（App.tsx）
- [x] 去除 VersionDiff 区域，预览区扩大至 60%（RightPanel.tsx）
- [x] GamePreview 新增"打开"按钮，mock 模式生成 blob HTML 新窗口运行游戏
- [x] 多模型路由：PM→ChatGPT / UI→Gemini / Dev/QA→Claude，环境变量独立配置每个 role
- [x] 新增 OpenAI / Gemini / CLI 客户端（server/src/clients/）
- [x] 新增 router.ts，getStreamFn(role) 按配置路由到对应模型
- [x] AgentTabs 每个 tab 下方显示 modelLabel（从环境变量读取）
- [x] 4 个 Agent 新增 SKILL 职责说明（agents.ts skill 字段）
- [x] 游戏 SKILL 预置系统：6 个内置 skill + 远程加载（src/config/game-skills.ts）
- [x] GameSkillSelector 可视化卡片选择组件（src/components/GameSkillSelector.tsx）
- [x] selectedSkillIds 状态管理（store）
- [x] orchestrator 收集选中 skill，注入到 dev agent context.skillPrompts
- [x] server dev prompt 读取 skillPrompts 追加到 system prompt 约束段
- [x] AgentRequest / AgentInvokeMessage context 类型加入 skillPrompts? 字段
- [x] LeftPanel 集成 GameSkillSelector（PresetTags 和 ControlButtons 之间）
- [x] LeftPanel 布局优化：移除 "Workspace" 标签，标题与 ThemeToggle 同行
- [x] LeftPanel Workspace 卡片改为 overflow-y-auto，版本历史多时可滚动不挤压下方区域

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
| LLM 选型 | Claude (Anthropic SDK) | 支持流式输出，通过镜像站点访问 |
| 前后端通信 | WebSocket | 支持双向流式传输，比 SSE 更灵活 |
| 游戏代码格式 | 单文件 HTML | 无外部依赖，iframe 直接加载 |
| Provider 切换 | 环境变量 VITE_PROVIDER | 零代码切换 mock/claude，默认 mock 不影响开发 |
| 版本号策略 | 统一自动递增 | Mock 和 Claude 使用相同逻辑，消除硬编码差异 |
| 版本快照 | VersionSnapshot[] 数组 | 完整保存 Agent 输出 + 预览 + Diff，支持任意版本恢复 |
| 版本链截断 | 从历史版本迭代时截断 | 类似 git 分支行为，避免版本树分叉复杂度 |
| Mock Diff 生成 | 动态函数而非硬编码 | getPreviewState/getDiffs 支持任意版本号 |
| 多模型路由 | 环境变量 ROLE_*_BACKEND | 每个 Agent 角色独立配置模型，零代码切换 |
| 游戏 SKILL | 内置 + 远程加载 | mock 可用内置，生产可通过 VITE_SKILLS_URL 覆盖 |
| SKILL 注入 | context.skillPrompts → dev system prompt | 只注入 dev agent，不影响其他角色 |

## 参考文件

- `reference/original-requirements.txt`：原始需求文档（中文）
- `reference/gemini-vue3-demo.html`：Gemini 生成的 618 行 Vue 3 单文件参考（有已知 bug，仅作视觉参考）
