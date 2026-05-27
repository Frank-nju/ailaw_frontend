import express from 'express';

const router = express.Router();

// 法条检索路由（占位）
router.get('/articles', (req, res) => {
  res.json({ success: true, data: [] });
});

export default router;
