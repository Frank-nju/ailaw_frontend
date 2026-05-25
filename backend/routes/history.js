import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database.js';

const router = express.Router();

function normalizeResult(raw) {
  const points = Array.isArray(raw?.points) ? raw.points : [];

  const legalBasis = Array.isArray(raw?.legalBasis)
    ? raw.legalBasis
    : (Array.isArray(raw?.sentencing?.basis)
      ? raw.sentencing.basis.map((item) => {
          if (typeof item === 'string') {
            return { title: item, content: '', reason: '历史记录兼容数据' };
          }
          return {
            title: item?.title || '',
            content: item?.content || '',
            reason: item?.reason || '历史记录兼容数据',
          };
        })
      : []);

  const sourceCases = Array.isArray(raw?.similarCases)
    ? raw.similarCases
    : (Array.isArray(raw?.cases) ? raw.cases : []);

  const similarCases = sourceCases.map((item, idx) => ({
    id: item?.id || `HISTORY-${idx + 1}`,
    caseName: item?.caseName || item?.title || '',
    court: item?.court || '',
    caseNo: item?.caseNo || '',
    judgmentDate: item?.judgmentDate || '',
  }));

  return { points, legalBasis, similarCases };
}

// ── POST /api/history  ── 新增记录 ────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const caseText = (req.body.caseText || '').trim();
    const fileName = req.body.fileName || null;
    const result = req.body.result;
    const userId = (req.body.userId || '').trim();

    if (!caseText) {
      return res.status(400).json({ error: 'caseText 不能为空' });
    }
    if (!result || typeof result !== 'object') {
      return res.status(400).json({ error: 'result 格式无效' });
    }
    if (!userId) {
      return res.status(400).json({ error: 'userId 不能为空' });
    }

    const normalized = normalizeResult(result);
    const id = uuidv4();
    const createdAt = new Date().toISOString();

    const db = await getDb();
    db.data.history.unshift({
      id,
      created_at: createdAt,
      case_text: caseText.slice(0, 2000),
      file_name: fileName,
      result_json: JSON.stringify(normalized),
      user_id: userId,
    });
    await db.write();

    res.status(201).json({ id, createdAt });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/history  ── 分页列表 ─────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const userId = (req.query.userId || '').trim();

    if (!userId) {
      return res.status(400).json({ error: 'userId 不能为空' });
    }

    const db = await getDb();
    const mine = db.data.history.filter(h => h.user_id === userId);
    const total = mine.length;
    const data = mine.slice(offset, offset + limit).map(({ id, created_at, case_text, file_name }) => ({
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
    const userId = (req.query.userId || '').trim();
    const db  = await getDb();
    const row = db.data.history.find(h => h.id === req.params.id);
    if (!row) return res.status(404).json({ error: '记录不存在' });
    if (userId && row.user_id !== userId) return res.status(404).json({ error: '记录不存在' });

    const parsed = JSON.parse(row.result_json);
    res.json({ ...row, result: normalizeResult(parsed) });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/history/:id  ── 删除单条 ──────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const userId = (req.query.userId || '').trim();
    const db = await getDb();
    const idx = db.data.history.findIndex(h => h.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: '记录不存在' });
    if (userId && db.data.history[idx].user_id !== userId) return res.status(404).json({ error: '记录不存在' });

    db.data.history.splice(idx, 1);
    await db.write();
    res.json({ message: '删除成功' });
  } catch (err) {
    next(err);
  }
});

export default router;
