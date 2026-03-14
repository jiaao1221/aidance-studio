# AI Dance Studio — 技术架构文档

## 一、技术栈

| 类别 | 选型 | 版本 |
|------|------|------|
| 框架 | React | 18.3 |
| 语言 | TypeScript | 5.7 |
| 构建 | Vite | 6.x |
| 样式 | Tailwind CSS | 3.4 |
| 排版 | @tailwindcss/typography | 0.5 |
| 状态管理 | Zustand | 5.0 |
| 图标 | Lucide React | 0.468 |
| Markdown 渲染 | react-markdown | 10.1 |
| 后端运行时 | Node.js + Express | 4.21 |
| WebSocket | ws | 8.18 |
| AI SDK | @anthropic-ai/sdk | 0.39 |

## 二、项目结构

```
src/
├── App.tsx                          # 根组件，三栏布局
├── main.tsx                         # 入口
├── vite-env.d.ts
├── styles/
│   └── globals.css                  # 全局样式 + CSS 动画
├── config/
│   ├── agents.ts                    # Agent 角色配置（PM/UI/Dev/QA）
│   ├── pipeline.ts                  # Pipeline 阶段定义
│   ├── presets.ts                   # 预置模板标签
│   └── mock-data.ts                 # Mock 模式预览状态 + Diff 动态生成函数
├── providers/
│   ├── types.ts                     # AgentProvider 接口定义
│   ├── registry.ts                  # AgentRegistry 注册中心
│   ├── index.ts                     # 注册 MockProvider + ClaudeProvider
│   ├── mock/
│   │   ├── index.ts                 # MockProvider 实现（30ms 分块流式）
│   │   └── templates.ts             # Mock 数据模板（v1.0 基础 + 动态版本号替换）
│   └── claude/
│       └── index.ts                 # ClaudeProvider（WebSocket 连接后端）
├── store/
│   ├── types.ts                     # 完整 Store 类型定义
│   └── index.ts                     # Zustand Store 实现
├── orchestrator/
│   └── index.ts                     # Pipeline 编排（顺序执行 Agent）
└── components/
    ├── layout/
    │   ├── LeftPanel.tsx            # 左栏：Workspace + 版本历史 + Prompt + 控制
    │   ├── CenterPanel.tsx          # 中栏：Pipeline + Agent 输出
    │   └── RightPanel.tsx           # 右栏：预览 + Diff + 日志
    ├── prompt/
    │   ├── PromptInput.tsx          # 初始 Prompt + 迭代 Prompt 输入
    │   ├── PresetTags.tsx           # 预置模板标签
    │   └── ControlButtons.tsx       # 生成/迭代/回退/重置按钮
    ├── agents/
    │   ├── AgentTabs.tsx            # Agent Tab 切换栏（含实时计时）
    │   └── AgentOutput.tsx          # Agent 输出内容（Markdown 渲染）
    ├── GamePreview.tsx              # 游戏预览（占位 / 运行态）
    ├── PipelineStatus.tsx           # 5 阶段进度条
    ├── VersionDiff.tsx              # 版本变更 Diff 展示
    ├── SystemLog.tsx                # 系统日志（自动滚动 + 清除）
    └── shared/
        ├── GlassPanel.tsx           # 毛玻璃卡片容器
        └── ThemeToggle.tsx          # 主题切换按钮
```

## 三、核心架构设计

### 3.1 可插拔 Agent Provider

```typescript
// providers/types.ts
interface AgentProvider {
  readonly name: string;
  invoke(
    request: AgentRequest,
    onChunk: (chunk: AgentChunk) => void,
    signal?: AbortSignal
  ): Promise<AgentResponse>;
}
```

- `AgentRegistry` 管理所有 Provider 的注册和获取
- 当前实现：`MockProvider`（30ms 分块模拟流式输出）、`ClaudeProvider`（WebSocket 连接后端）
- 通过环境变量 `VITE_PROVIDER=mock|claude` 切换（默认 mock）
- 每个 Agent 角色可独立配置使用哪个 Provider（在 `config/agents.ts` 中）

### 3.2 Pipeline 编排

`orchestrator/index.ts` 负责顺序执行：
1. 重置所有 Agent 和 Pipeline 状态
2. 按 PM → UI → Dev → QA 顺序调用 Provider
3. 每个 Agent 执行时：更新 Pipeline 状态、切换 Tab、流式写入内容
4. 全部完成后执行构建阶段，更新版本/预览/Diff

区分首次生成（v1.0）和迭代，通过 `hasGenerated` 标志判断。
Mock 和 Claude 模式均使用统一的版本号自动递增（v1.0 → v1.1 → v1.2 ...）。
每次迭代完成后保存 VersionSnapshot 到版本链，支持多级回退到任意历史版本。

### 3.3 后端架构（server/）

```
server/
├── src/
│   ├── index.ts              # Express + WebSocket 启动
│   ├── config.ts             # 环境变量加载
│   ├── types.ts              # WS 协议消息类型
│   ├── claude-client.ts      # Anthropic SDK 流式封装
│   ├── ws-handler.ts         # WebSocket 消息路由
│   ├── prompts/
│   │   ├── types.ts          # Prompt 类型定义
│   │   ├── pm.ts             # PM system prompt
│   │   ├── ui.ts             # UI system prompt
│   │   ├── dev.ts            # Dev system prompt
│   │   └── qa.ts             # QA system prompt
│   └── sandbox/
│       └── manager.ts        # HTML 提取 + 文件写入 + 预览 URL
```

前端通过 WebSocket 连接后端，后端调用 Anthropic SDK 流式生成内容。
Dev Agent 生成的 HTML 代码自动提取并写入沙盒目录，通过 Express 静态服务提供预览。

### 3.4 状态管理

Zustand Store 包含：
- 主题状态（isDark）
- Pipeline 步骤状态
- 4 个 Agent 的完整状态（content、status、elapsed、startedAt 等）
- 版本链（versions: VersionSnapshot[]）、当前版本索引（currentVersionIndex）、版本计数器（versionCounter）
- 预览状态（PreviewState）
- Diff 数据
- 日志列表
- Prompt 输入值
- 运行状态

### 3.5 版本快照系统

每次迭代完成后，orchestrator 将当前所有 Agent 输出、预览状态、Diff 数据打包为 `VersionSnapshot` 存入 `versions[]`。
- `pushVersion(snapshot)` — 保存快照并更新 currentVersionIndex
- `rollbackToVersion(index)` — 恢复指定版本的完整状态（Agent 输出、预览、Diff）
- 从历史版本再次迭代时，自动截断后续版本链
- 左栏显示版本历史按钮列表，支持点击切换到任意版本

### 3.4 CSS 动画

在 `globals.css` 中定义，从原始 New_4.html 迁移：
- `cyber-grid`：赛博朋克网格动画
- `falling-note`：音符下落动画
- `bounce`：角色弹跳
- `pop-in`：反馈文字弹出
- `typing-cursor`：打字光标效果
- `neon-text-cyan` / `neon-text-pink`：霓虹文字发光

## 四、构建与运行

```bash
# 安装依赖
npm install
cd server && npm install

# 开发模式（Mock，默认）
npm run dev

# 开发模式（Claude，需先配置 server/.env）
npm run dev:server          # 终端 1：启动后端
VITE_PROVIDER=claude npm run dev  # 终端 2：启动前端

# 类型检查
npx tsc --noEmit            # 前端
cd server && npx tsc --noEmit  # 后端

# 生产构建
npm run build
npm run build:server
```

### 环境变量

前端（`.env` 或命令行）：
- `VITE_PROVIDER=mock|claude` — Provider 选择（默认 mock）
- `VITE_WS_URL=ws://localhost:3001/ws` — 后端 WebSocket 地址

后端（`server/.env`）：
- `ANTHROPIC_API_KEY` — Anthropic API Key（必填）
- `ANTHROPIC_BASE_URL` — API 镜像地址（可选）
- `CLAUDE_MODEL` — 模型名称（默认 claude-opus-4-6）
- `PORT` — 服务端口（默认 3001）
