# 数智衡刑 —— 基于垂域大模型的量刑辅助专家系统

基于 **React + Vite + TypeScript** 前端与 **Node.js + Express** 后端的全栈法律 AI 应用。

## 目录结构

```
ailaw_frontend/
├── src/
│   ├── pages/
│   │   ├── Home.tsx          首页（全屏翻页 + 四页布局）
│   │   ├── Analysis.tsx      案件分析（要素提取 / 法条判断 / 类案推送）
│   │   └── History.tsx       历史记录（分页查询 / 详情 / 删除）
│   ├── services/
│   │   └── api.ts            统一 API 请求层
│   ├── layouts/
│   │   └── MainLayout.tsx    全局布局 + 导航栏 + 路由过渡
│   └── index.css             Tailwind + 设计令牌 + 动画
├── public/
│   └── design_imgs/          设计稿图片资源
│       ├── canva_C.jpg       首页 Hero 背景（法槌）
│       └── canva_B.jpg       关于我们右侧图片
├── vite.config.ts            开发代理 /api → localhost:3001
├── package.json
└── tailwind.config.js

backend/
├── routes/
│   ├── analyze.js            AI 分析路由
│   └── history.js            历史记录 CRUD
├── utils/
│   └── aiClient.js           AI API 客户端（OpenAI 兼容格式）
├── db/
│   ├── database.js           数据库初始化
│   └── cases-library.json    类案库
├── server.js                 服务入口
├── .env                      环境变量（需自行创建）
└── package.json
```

## 快速开始

### 1. 配置后端环境变量

在 `backend/` 目录下创建 `.env`：

```env
PORT=3001
AI_API_BASE_URL=https://api.deepseek.com/v1
AI_API_KEY=your-api-key
AI_MODEL=deepseek-chat
CORS_ORIGIN=http://localhost:5173
```

> 支持所有兼容 OpenAI Chat Completions 格式的大模型 API。

### 2. 启动后端

```bash
cd backend
npm install
node server.js        # http://localhost:3001
```

### 3. 启动前端

```bash
npm install
npm run dev           # http://localhost:5173
```

## 页面功能

### 首页（/）
- **四页全屏布局**：Hero → 关于我们 → 智能办案辅助 → 往期案例
- **滚轮翻页**：累积阈值后 `scrollIntoView({ behavior: 'smooth' })` 自动翻页
- **左侧导航点**：点击跳转对应页，IntersectionObserver 高亮当前页
- **文字逐层动画**：第 2-4 页内容按延迟分层淡入
- **动态历史**：往期案例实时拉取最新 4 条历史记录

### 智能办案辅助（/analysis）
- 案情文本输入 / 文件上传（PDF / Word / TXT）
- 三步分析：要素提取 → 法条判断 + 类案推送
- 支持 `location.state.caseText` 从首页预填输入

### 历史记录（/history）
- 分页列表 + 详情模态框
- 支持删除，高亮从首页跳转的指定记录

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 健康检查 |
| POST | `/api/analyze/extract` | 案件要素提取 |
| POST | `/api/analyze/legal` | 相关法条判断 |
| POST | `/api/analyze/cases` | 类案推送 |
| POST | `/api/history` | 保存分析结果 |
| GET | `/api/history` | 分页查询历史 |
| GET | `/api/history/:id` | 查询单条详情 |
| DELETE | `/api/history/:id` | 删除历史记录 |

## 技术栈

- **前端**：React 18 · TypeScript · Vite 5 · Ant Design 5 · Tailwind CSS 3 · React Router 6 · GSAP 3 · Lucide React
- **后端**：Node.js · Express 4 · better-sqlite3 · multer · axios
- **AI**：兼容 OpenAI Chat Completions API
- **字体**：Noto Serif SC（思源宋体）
