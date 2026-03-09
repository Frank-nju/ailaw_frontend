import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './db/database.js';
import analyzeRouter from './routes/analyze.js';
import historyRouter from './routes/history.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// ── 中间件 ──────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 上传文件存放目录
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── 路由 ────────────────────────────────────────────────────
app.use('/api/analyze', analyzeRouter);
app.use('/api/history', historyRouter);

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// 全局错误处理
app.use((err, _req, res, _next) => {
  console.error('[错误]', err);
  res.status(err.status || 500).json({ error: err.message || '服务器内部错误' });
});

// ── 启动 ────────────────────────────────────────────────────
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`\n✅  数智衡刑后端服务已启动`);
    console.log(`   地址: http://localhost:${PORT}/api`);
    console.log(`   环境: ${process.env.NODE_ENV || 'development'}\n`);
  });
});
