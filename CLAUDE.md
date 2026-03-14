# CLAUDE.md — AI Dance Studio 项目上下文

## 项目概述
AI Dance Studio 是一个面向现场演示的 AI 开发导演台 Web 控制台，展示 AI 辅助研发舞蹈小游戏的全过程。
用户输入 Prompt → 多 Agent 协作（PM/UI/Dev/QA）→ 流式输出 → Pipeline 状态 → 游戏预览 → 版本 Diff → 系统日志。

## 技术栈
React 18 + TypeScript + Vite 6 + Tailwind CSS 3 + Zustand 5 + react-markdown + Lucide React + @tailwindcss/typography

## 当前进度
- Step 1 (完成)：项目脚手架 + 可插拔 Agent Provider 架构（MockProvider）
- Step 2 (完成)：全部 15 个 UI 组件 + Mock 数据 + 完整交互流程 + 多轮视觉微调
- Step 3 (完成)：Node.js 后端 + Claude API 接入 + WebSocket 流式传输 + 沙盒预览 + 目录结构优化
- Step 4 (完成)：动态版本系统 — 统一版本号自动递增、版本快照存储与恢复、多级回退、版本历史 UI
- Step 5 (待做)：部署与响应式适配

详细进度和已完成微调项见 `docs/progress.md`。

## 关键文档
- `docs/requirements.md` — 完整产品需求文档
- `docs/architecture.md` — 技术架构（含完整项目结构树）
- `docs/progress.md` — 详细工作进度、待做事项、关键决策记录
- `reference/original-requirements.txt` — 原始需求文档（中文）
- `reference/gemini-vue3-demo.html` — Gemini 生成的 Vue 3 参考文件（仅视觉参考，有已知 bug）

## 核心架构
- Agent Provider 可插拔：`src/providers/types.ts` 定义接口，`src/providers/registry.ts` 管理注册
- MockProvider：`src/providers/mock/`，30ms 分块流式模拟
- ClaudeProvider：`src/providers/claude/`，通过 WebSocket 连接后端
- 后端：`server/src/`，Express + WebSocket + @anthropic-ai/sdk，端口 3001
- Provider 切换：环境变量 `VITE_PROVIDER=mock|claude`（默认 mock）
- Orchestrator：`src/orchestrator/index.ts`，顺序执行 PM→UI→Dev→QA→Build
- Store：`src/store/index.ts`，Zustand 管理，`hasGenerated` 区分首次生成和迭代，`versions[]` 存储完整版本快照链
- 版本系统：统一自动递增（mock/claude 均为 v1.0 → v1.1 → v1.2 ...），每次迭代保存 VersionSnapshot，支持多级回退到任意历史版本
- 前端 config：`agents.ts`（角色配置）、`pipeline.ts`（阶段定义）、`presets.ts`（预置标签）、`mock-data.ts`（动态预览/Diff 生成函数）
- 后端 prompts 类型在 `server/src/prompts/types.ts`，sandbox 功能在 `server/src/sandbox/manager.ts`
- Agent 输出用 react-markdown 渲染，Tab 栏有实时计时器

## 开发约定
- 界面文字优先简体中文，通用专业词汇用英文
- 不要出现 "Demo" 字样在界面上
- 需求变更时同步更新 `docs/` 下的文档
- 每次改动后验证：`npx tsc --noEmit` + `npx vite build`
- 大文件分块写入，每次控制在 200 行左右
