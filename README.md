# AI Dance Studio

面向现场演示的 AI 开发导演台 Web 控制台，展示"AI 辅助研发一款舞蹈小游戏"的全过程。

## 功能概览

- 自然语言 Prompt 驱动多 Agent 协作（产品经理 / UI 设计师 / 全栈开发 / 测试工程师）
- 5 阶段 Pipeline 状态可视化（需求分析 → UI 设计 → 代码开发 → 测试验证 → 构建运行）
- Agent 输出 Markdown 实时流式渲染
- 舞蹈节奏小游戏实时预览（角色弹跳、音符下落、分数变化、Perfect/Good 反馈）
- 版本变更 Diff 展示
- 系统日志自动滚动
- 浅色 / 深色主题切换
- 可插拔 Agent Provider 架构（Mock / Claude / OpenAI）

## 技术栈

React 18 · TypeScript · Vite · Tailwind CSS 3 · Zustand · Lucide React · react-markdown

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 生产构建
npm run build

# 预览构建产物
npm run preview
```

## 项目结构

```
src/
├── config/          # Agent 角色、Pipeline、主题配置
├── providers/       # 可插拔 Agent Provider（Mock / 未来 Claude / OpenAI）
├── store/           # Zustand 状态管理
├── orchestrator/    # Pipeline 编排
├── components/
│   ├── layout/      # 三栏布局
│   ├── prompt/      # Prompt 输入与控制按钮
│   ├── pipeline/    # Pipeline 状态条
│   ├── agents/      # Agent Tab 与输出
│   ├── preview/     # 游戏预览
│   ├── diff/        # 版本变更
│   ├── logs/        # 系统日志
│   └── shared/      # 通用组件
└── styles/          # 全局样式与动画
```

## 文档

- [产品需求文档](docs/requirements.md)
- [技术架构文档](docs/architecture.md)
- [工作进度与计划](docs/progress.md)
