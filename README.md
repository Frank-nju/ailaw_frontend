# 数智衡刑 —— AI 辅助判决系统

基于 **React + Vite + Ant Design** 前端 与 **Node.js + Express + SQLite** 后端的全栈法律 AI 应用。

## 目录结构

```
ailaw_frontend/          # 前端（Vite + React）
├── src/
│   ├── pages/
│   │   ├── Home.tsx         首页
│   │   ├── Analysis.tsx     案件分析（调用 AI API）
│   │   └── History.tsx      历史记录（增删查）
│   ├── services/
│   │   └── api.ts           统一 API 请求层
│   └── layouts/
│       └── MainLayout.tsx
└── vite.config.ts           开发代理：/api → localhost:3001

backend/                 # 后端（Express + SQLite）
├── routes/
│   ├── analyze.js       POST /api/analyze
│   └── history.js       GET/DELETE /api/history
├── utils/
│   └── aiClient.js      AI API 客户端（兼容 OpenAI 格式）
├── db/
│   └── database.js      SQLite 初始化
├── server.js
├── .env.example         环境变量模板
└── package.json
```

## 快速开始

### 1. 配置 AI API

```bash
cd backend
copy .env.example .env
```

编辑 `backend/.env`，填写您的 AI API 信息：

```env
PORT=3001
AI_API_BASE_URL=https://api.openai.com/v1   # 替换为您的 API 地址
AI_API_KEY=sk-xxxx                           # 您的 API Key
AI_MODEL=gpt-4o                              # 使用的模型名称
CORS_ORIGIN=http://localhost:5173
```

> 支持所有兼容 OpenAI Chat Completions 格式的大模型 API（如 DeepSeek、Qwen、月之暗面等）。

### 2. 启动后端

```bash
cd backend
npm install
npm run dev       # 监听 http://localhost:3001
```

### 3. 启动前端

```bash
# 在项目根目录
npm install
npm run dev       # 监听 http://localhost:5173
```

### 4. 访问应用

打开浏览器访问：**http://localhost:5173**

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 健康检查 |
| POST | `/api/analyze` | 提交案情（JSON 或 FormData + 文件） |
| GET | `/api/history` | 分页查询历史记录 |
| GET | `/api/history/:id` | 查询单条详情 |
| DELETE | `/api/history/:id` | 删除历史记录 |

### POST /api/analyze

**JSON 请求：**
```json
{ "caseText": "被告人张三..." }
```

**FormData 请求（含文件）：**
- `caseText`：案情文本字段
- `file`：案卷文件（PDF / Word / TXT）

**响应：**
```json
{
  "id": "uuid",
  "createdAt": "ISO时间",
  "result": {
    "points": [...],
    "sentencing": { "recommendation": "...", "basis": [...], "factors": [...] },
    "cases": [...]
  }
}
```

## 技术栈

- **前端**：React 18 · TypeScript · Vite · Ant Design 5 · Tailwind CSS · React Router 6
- **后端**：Node.js · Express 4 · better-sqlite3 · multer · axios · dotenv
- **AI**：兼容 OpenAI Chat Completions API 格式
