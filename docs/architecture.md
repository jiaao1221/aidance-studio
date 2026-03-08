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
│   ├── pipeline.ts                  # Pipeline 阶段定义 + 预置标签
│   └── theme.ts                     # 预览状态 + Diff 数据（按版本）
├── providers/
│   ├── types.ts                     # AgentProvider 接口定义
│   ├── registry.ts                  # AgentRegistry 注册中心
│   ├── index.ts                     # 注册 MockProvider
│   └── mock/
│       ├── index.ts                 # MockProvider 实现（30ms 分块流式）
│       └── templates.ts             # v1.0 / v1.3 Mock 数据模板
├── store/
│   ├── types.ts                     # 完整 Store 类型定义
│   └── index.ts                     # Zustand Store 实现
├── orchestrator/
│   └── index.ts                     # Pipeline 编排（顺序执行 Agent）
└── components/
    ├── layout/
    │   ├── LeftPanel.tsx            # 左栏：Workspace + Prompt + 控制
    │   ├── CenterPanel.tsx          # 中栏：Pipeline + Agent 输出
    │   └── RightPanel.tsx           # 右栏：预览 + Diff + 日志
    ├── prompt/
    │   ├── PromptInput.tsx          # 初始 Prompt + 迭代 Prompt 输入
    │   ├── PresetTags.tsx           # 预置模板标签
    │   └── ControlButtons.tsx       # 生成/迭代/回退/重置按钮
    ├── pipeline/
    │   └── PipelineStatus.tsx       # 5 阶段进度条
    ├── agents/
    │   ├── AgentTabs.tsx            # Agent Tab 切换栏（含实时计时）
    │   └── AgentOutput.tsx          # Agent 输出内容（Markdown 渲染）
    ├── preview/
    │   └── GamePreview.tsx          # 游戏预览（占位 / 运行态）
    ├── diff/
    │   └── VersionDiff.tsx          # 版本变更 Diff 展示
    ├── logs/
    │   └── SystemLog.tsx            # 系统日志（自动滚动 + 清除）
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
- 当前实现：`MockProvider`（30ms 分块模拟流式输出）
- 未来扩展：`ClaudeProvider`、`OpenAIProvider`
- 每个 Agent 角色可独立配置使用哪个 Provider（在 `config/agents.ts` 中）

### 3.2 Pipeline 编排

`orchestrator/index.ts` 负责顺序执行：
1. 重置所有 Agent 和 Pipeline 状态
2. 按 PM → UI → Dev → QA 顺序调用 Provider
3. 每个 Agent 执行时：更新 Pipeline 状态、切换 Tab、流式写入内容
4. 全部完成后执行构建阶段，更新版本/预览/Diff

区分首次生成（v1.0）和迭代（v1.3），通过 `hasGenerated` 标志判断。

### 3.3 状态管理

Zustand Store 包含：
- 主题状态（isDark）
- Pipeline 步骤状态
- 4 个 Agent 的完整状态（content、status、elapsed、startedAt 等）
- 版本信息（currentVersion、hasGenerated）
- 预览状态（PreviewState）
- Diff 数据
- 日志列表
- Prompt 输入值
- 运行状态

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

# 开发模式
npm run dev

# 类型检查
npx tsc --noEmit

# 生产构建
npm run build

# 预览构建产物
npm run preview
```
