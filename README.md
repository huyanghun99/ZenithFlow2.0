# ZenithFlow 2.0

> 让 AI 成为你的外骨骼 — 一款集成 GTD + Timeboxing + 甘特图的智能任务管理工具。

## 功能特性

- **GTD 工作流**：收件箱 → 下一步行动 → 日程 → 等待 → 将来，完整覆盖任务生命周期
- **多视图切换**：日历视图（日/周/月）、甘特图视图、看板视图
- **拖放交互**：日历拖放调整时间、看板拖放切换状态
- **AI 智能助手**：任务自动拆解、优先级智能建议（支持任意 OpenAI 兼容 LLM）
- **番茄钟**：内置计时器，含音效提醒和系统通知
- **循环任务**：支持每日/每周/每月自动预生成任务实例
- **数据持久化**：SQLite (WASM) + IndexedDB 双模式存储，自动降级保护
- **数据导入导出**：支持 SQLite 数据库文件备份与恢复
- **亮/暗主题**：一键切换，平滑过渡

## 技术栈

- **前端**：React 19 + TypeScript + Vite + Tailwind CSS
- **后端**：Express 5 + tsx（开发热重载）
- **数据存储**：sql.js (SQLite WASM) + IndexedDB + LocalStorage 降级
- **AI 集成**：OpenAI 兼容协议（支持 OpenAI / DeepSeek / 通义千问 / Claude 等任意提供商）

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装与运行

```bash
npm install
npm run dev
```

启动后访问 http://localhost:3000

### 环境变量

在项目根目录创建 `.env` 文件：

```
LLM_API_KEY=your-api-key-here
```

也可在应用内设置界面中自定义 API Base URL、模型名称和 API Key，优先级高于环境变量。

## AI 配置说明

本项目使用 OpenAI 兼容协议，支持任意 LLM 提供商：

| 提供商 | Base URL | 模型示例 |
|--------|----------|----------|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o`, `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Kimi | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |

在应用设置中填入对应的 Base URL、API Key 和模型名称即可切换。

## 项目结构

```
ZenithFlow2.0/
├── App.tsx                  # 主应用组件，全局状态管理
├── server.ts                # Express 服务端 + AI API 路由
├── types.ts                 # TypeScript 类型定义
├── constants.ts             # 初始数据常量
├── index.html               # HTML 模板 + Tailwind 配置
├── index.tsx                # 应用入口
├── vite.config.ts           # Vite 构建配置
├── services/
│   ├── aiService.ts         # AI 服务客户端（任务拆解/优先级建议）
│   └── db.ts                # 数据库服务（SQLite + LocalStorage）
├── components/
│   ├── Header.tsx           # 顶栏（品牌/番茄钟/导入导出/设置）
│   ├── Sidebar.tsx          # 侧边栏（GTD 导航/项目管理）
│   ├── Workspace.tsx        # 工作区容器（视图切换）
│   ├── CalendarView.tsx     # 日历视图（日/周/月 + 拖放）
│   ├── GanttView.tsx        # 甘特图视图
│   ├── KanbanView.tsx       # 看板视图（6列 GTD 状态）
│   ├── RightPanel.tsx       # 右侧面板（任务详情/AI 功能）
│   ├── TaskCard.tsx         # 任务卡片
│   ├── ConfirmModal.tsx     # 确认弹窗
│   ├── ProjectModal.tsx     # 项目编辑弹窗
│   └── SettingsModal.tsx    # 设置弹窗（主题/模型/提供商）
```

## 开发

```bash
npm run build    # 生产构建
npm start        # 启动生产服务
```

## License

MIT
