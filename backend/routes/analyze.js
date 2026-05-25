import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import {
  chatCompletion,
  EXTRACTION_PROMPT,
  LEGAL_PROMPT,
} from '../utils/aiClient.js';
import { VectorStore } from '../utils/vectorStore.js';
import { embedText } from '../utils/embedding.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CASES_LIBRARY_PATH = path.join(__dirname, '..', 'db', 'cases-library.json');
const VECTOR_STORE_PATH = path.join(__dirname, '..', 'db', 'case-vectors.json');

const router = express.Router();

let vectorStore = null;
function getVectorStore() {
  if (!vectorStore) {
    vectorStore = new VectorStore();
    vectorStore.loadFromFile(VECTOR_STORE_PATH);
  }
  return vectorStore;
}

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

function parseAiJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('AI 返回数据格式异常，请重试');
  }
}

function getCaseTextFromRequest(req) {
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

  return { caseText, fileName };
}

async function analyzeByPrompt(prompt, caseText) {
  const aiContent = await chatCompletion(
    [
      { role: 'system', content: prompt },
      { role: 'user', content: `请分析以下案情：\n\n${caseText}` },
    ],
    { json: true }
  );

  return parseAiJson(aiContent);
}

function readCasesLibrary() {
  try {
    const raw = fs.readFileSync(CASES_LIBRARY_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    const cases = Array.isArray(parsed?.cases) ? parsed.cases : [];

    return cases
      .filter((item) => item && item.caseName && item.court && item.caseNo && item.judgmentDate)
      .map((item, idx) => ({
        id: item.id || `LOCAL-${idx + 1}`,
        caseName: item.caseName,
        court: item.court,
        caseNo: item.caseNo,
        judgmentDate: item.judgmentDate,
      }));
  } catch (error) {
    console.error('[案件库读取失败]', error);
    return [];
  }
}

// ── POST /api/analyze/extract ───────────────────────────────
router.post('/extract', upload.single('file'), async (req, res, next) => {
  try {
    const { caseText } = getCaseTextFromRequest(req);
    if (!caseText.trim()) {
      return res.status(400).json({ error: '请输入案情描述或上传案卷文件' });
    }

    const result = await analyzeByPrompt(EXTRACTION_PROMPT, caseText);
    res.json({
      result: {
        points: Array.isArray(result.points) ? result.points : [],
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/analyze/legal ─────────────────────────────────
router.post('/legal', upload.single('file'), async (req, res, next) => {
  try {
    const { caseText } = getCaseTextFromRequest(req);
    if (!caseText.trim()) {
      return res.status(400).json({ error: '请输入案情描述或上传案卷文件' });
    }

    const result = await analyzeByPrompt(LEGAL_PROMPT, caseText);
    res.json({
      result: {
        legalBasis: Array.isArray(result.legalBasis) ? result.legalBasis : [],
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/analyze/cases ─────────────────────────────────
router.post('/cases', upload.single('file'), async (req, res, next) => {
  try {
    const { caseText } = getCaseTextFromRequest(req);
    if (!caseText.trim()) {
      return res.status(400).json({ error: '请输入案情描述或上传案卷文件' });
    }

    const store = getVectorStore();
    if (store.size === 0) {
      console.warn('[类案推送] 向量存储为空，降级返回内置案例库');
      return res.json({ result: { similarCases: readCasesLibrary() } });
    }

    const queryEmbedding = await embedText(caseText);
    const results = store.searchByEmbedding(queryEmbedding, 3);
    const similarCases = results.map(r => ({
      id: r.metadata.caseNo || r.id,
      caseName: r.metadata.caseName,
      court: r.metadata.court,
      caseNo: r.metadata.caseNo,
      judgmentDate: r.metadata.judgmentDate,
    }));
    res.json({ result: { similarCases } });
  } catch (err) {
    console.error('[类案推送] 向量搜索失败:', err.message);
    return res.json({ result: { similarCases: readCasesLibrary() } });
  }
});

export default router;
