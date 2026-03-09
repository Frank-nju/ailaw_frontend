import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import { chatCompletion, SYSTEM_PROMPT } from '../utils/aiClient.js';
import { getDb } from '../db/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// ── 文件上传配置 ─────────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    // 避免中文文件名乱码
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error(`不支持的文件类型: ${ext}，仅支持 PDF、Word、TXT`));
  },
});

// ── POST /api/analyze ────────────────────────────────────────
// Body: { caseText: string } 或 multipart: file + caseText
router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    let caseText = req.body.caseText || '';
    let fileName = null;

    // 如果上传了文件，读取文本内容（当前仅支持 TXT，PDF/Word 需额外解析库）
    if (req.file) {
      fileName = req.file.originalname;
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (ext === '.txt') {
        caseText = fs.readFileSync(req.file.path, 'utf-8');
      } else {
        // PDF/Word 暂用占位提示，实际可接入 pdf-parse、mammoth 等库
        caseText = caseText || `[已上传文件：${fileName}，请同时在文本框中补充案情摘要以供分析]`;
      }
    }

    if (!caseText.trim()) {
      return res.status(400).json({ error: '请输入案情描述或上传案卷文件' });
    }

    // 调用 AI
    const aiContent = await chatCompletion(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `请分析以下案情：\n\n${caseText}` },
      ],
      { json: true }
    );

    // 解析 AI 返回的 JSON
    let result;
    try {
      result = JSON.parse(aiContent);
    } catch {
      throw new Error('AI 返回数据格式异常，请重试');
    }

    // 持久化到历史记录
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    const db = await getDb();
    db.data.history.unshift({
      id,
      created_at: createdAt,
      case_text: caseText.slice(0, 2000),
      file_name: fileName,
      result_json: JSON.stringify(result),
    });
    await db.write();

    res.json({ id, createdAt, result });
  } catch (err) {
    next(err);
  }
});

export default router;
