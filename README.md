# AI Dance Studio

面向现场演示的 AI 开发导演台 Web 控制台，展示"AI 辅助研发一款舞蹈小游戏"的全过程。

用户输入 Prompt → 多 Agent 协作（PM / UI / Dev / QA）→ 流式输出 → Pipeline 状态 → 游戏预览 → 版本 Diff → 系统日志。

## 功能概览

- 自然语言 Prompt 驱动多 Agent 协作（产品经理 / UI 设计师 / 全栈开发 / 测试工程师）
- 5 阶段 Pipeline 状态可视化（需求分析 → UI 设计 → 代码开发 → 测试验证 → 构建运行）
- Agent 输出 Markdown 实时流式渲染
- 舞蹈节奏小游戏实时预览（Mock 模式内置动画 / Claude 模式 iframe 渲染真实游戏）
- 版本变更 Diff 展示
- 系统日志自动滚动
- 浅色 / 深色主题切换
- 可插拔 Agent Provider 架构（Mock / Claude）

## 技术栈

| 类别 | 选型 |
|------|------|
| 前端框架 | React 18 + TypeScript |
| 构建工具 | Vite 6 |
| 样式 | Tailwind CSS 3 + @tailwindcss/typography |
| 状态管理 | Zustand 5 |
| 图标 | Lucide React |
| Markdown | react-markdown |
| 后端 | Node.js + Express + WebSocket (ws) |
| AI SDK | @anthropic-ai/sdk |

## 快速开始

### Mock 模式（默认，无需后端和 API Key）

```bash
npm install
npm run dev
```

### Claude 模式（接入真实 LLM）

1. 安装后端依赖并配置环境变量：

```bash
cd server
npm install
# 编辑 server/.env，填入 ANTHROPIC_API_KEY（必填）
```

2. 启动后端（终端 1）：

```bash
npm run dev:server
```

3. 启动前端（终端 2）：

```bash
VITE_PROVIDER=claude npm run dev
```

## 环境变量

### 前端（`.env` 或命令行）

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_PROVIDER` | Provider 选择（`mock` / `claude`） | `mock` |
| `VITE_WS_URL` | 后端 WebSocket 地址 | `ws://localhost:3001/ws` |

### 后端（`server/.env`）

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `ANTHROPIC_API_KEY` | Anthropic API Key（必填） | — |
| `ANTHROPIC_BASE_URL` | API 镜像地址（可选） | — |
| `CLAUDE_MODEL` | 模型名称 | `claude-opus-4-6` |
| `PORT` | 服务端口 | `3001` |

## 构建与检查

```bash
# 类型检查
npx tsc --noEmit              # 前端
cd server && npx tsc --noEmit # 后端

# 生产构建
npm run build                 # 前端
npm run build:server          # 后端
```

## 项目结构

```
src/
├── config/          # 配置（Agent 角色、Pipeline、预置标签、Mock 数据）
├── providers/       # 可插拔 Agent Provider（mock / claude）
├── orchestrator/    # Pipeline 编排（PM → UI → Dev → QA → Build）
├── store/           # Zustand 状态管理
└── components/      # UI 组件
    ├── layout/      # 三栏布局
    ├── prompt/      # Prompt 输入 + 控制按钮
    ├── agents/      # Agent Tab + 输出
    ├── shared/      # 通用组件（GlassPanel、ThemeToggle）
    ├── GamePreview.tsx
    ├── PipelineStatus.tsx
    ├── VersionDiff.tsx
    └── SystemLog.tsx

server/src/
├── prompts/         # 4 个角色的 system prompt
├── sandbox/         # HTML 提取 + 沙盒文件管理
├── claude-client.ts # Anthropic SDK 流式封装
└── ws-handler.ts    # WebSocket 消息路由
```

## 文档

- [产品需求文档](docs/requirements.md)
- [技术架构文档](docs/architecture.md)
- [工作进度与计划](docs/progress.md)
