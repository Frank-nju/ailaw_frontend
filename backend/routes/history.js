import express from 'express';
import { getDb } from '../db/database.js';

const router = express.Router();

// ── GET /api/history  ── 分页列表 ─────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const db = await getDb();
    const all = db.data.history;
    const total = all.length;
    const data = all.slice(offset, offset + limit).map(({ id, created_at, case_text, file_name }) => ({
      id, created_at, case_text, file_name,
    }));

    res.json({ total, page, limit, data });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/history/:id  ── 单条详情 ─────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const db  = await getDb();
    const row = db.data.history.find(h => h.id === req.params.id);
    if (!row) return res.status(404).json({ error: '记录不存在' });

    res.json({ ...row, result: JSON.parse(row.result_json) });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/history/:id  ── 删除单条 ──────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const db = await getDb();
    const idx = db.data.history.findIndex(h => h.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: '记录不存在' });

    db.data.history.splice(idx, 1);
    await db.write();
    res.json({ message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

export default router;
