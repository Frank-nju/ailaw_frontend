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
import { EnhancedVectorStore } from '../utils/enhancedVectorStore.js';
import { embedText } from '../utils/embedding.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CASES_LIBRARY_PATH = path.join(__dirname, '..', 'db', 'cases-library.json');
const VECTOR_STORE_PATH = path.join(__dirname, '..', 'db', 'case-vectors.json');

const router = express.Router();

let vectorStore = null;
function getVectorStore() {
  if (!vectorStore) {
    vectorStore = new EnhancedVectorStore();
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
    const { caseText, charges, keywords, searchMode = 'hybrid' } = req.body;
    
    if (!caseText && !charges && !keywords) {
      return res.status(400).json({ error: '请输入案情描述或提供筛选条件' });
    }

    // 如果有罪名或关键词筛选，使用筛选模式
    if (charges || keywords) {
      const filteredCases = filterCasesByCharges(charges, keywords);
      return res.json({ 
        result: { 
          similarCases: filteredCases,
          filterMode: true,
          count: filteredCases.length
        } 
      });
    }

    // 向量检索或混合检索
    const store = getVectorStore();
    if (store.size === 0) {
      console.warn('[类案推送] 向量存储为空，降级返回内置案例库');
      return res.json({ result: { similarCases: readCasesLibrary() } });
    }

    try {
      // 计算查询向量
      const queryEmbedding = await embedText(caseText);
      
      let results;
      
      if (searchMode === 'hybrid') {
        // 混合检索：向量 + 关键词
        results = store.searchHybrid(
          queryEmbedding,
          caseText,
          6,
          0.7, // 向量权重
          0.3  // 关键词权重
        );
      } else {
        // 纯向量检索
        results = store.searchByEmbedding(queryEmbedding, 6);
      }
      
      const similarCases = results.map(r => ({
        id: r.id,
        caseName: r.metadata.caseName,
        court: r.metadata.court,
        caseNo: r.metadata.caseNo,
        judgmentDate: r.metadata.judgmentDate,
        charges: r.metadata.charges || [],
        sentence: r.metadata.sentence || '',
        summary: r.metadata.summary || '',
        score: r.finalScore || r.vectorScore || 0,
        searchMode: searchMode,
      }));
      
      res.json({ 
        result: { 
          similarCases,
          searchMode,
          count: similarCases.length
        } 
      });
    } catch (embedError) {
      console.error('[类案推送] 嵌入计算失败:', embedError.message);
      // 降级到关键词检索
      const keywordResults = store.searchByKeyword(caseText, 6);
      const similarCases = keywordResults.map(r => ({
        id: r.id,
        caseName: r.metadata.caseName,
        court: r.metadata.court,
        caseNo: r.metadata.caseNo,
        judgmentDate: r.metadata.judgmentDate,
        charges: r.metadata.charges || [],
        sentence: r.metadata.sentence || '',
        summary: r.metadata.summary || '',
        score: r.keywordScore || 0,
        searchMode: 'keyword',
      }));
      
      res.json({ 
        result: { 
          similarCases,
          searchMode: 'keyword',
          count: similarCases.length
        } 
      });
    }
  } catch (err) {
    console.error('[类案推送] 检索失败:', err.message);
    return res.json({ result: { similarCases: readCasesLibrary() } });
  }
});

// ── GET /api/analyze/cases/list ─────────────────────────────
// 获取案例列表（支持分页和筛选）
router.get('/cases/list', (req, res) => {
  try {
    const { page = 1, pageSize = 20, charge, keyword } = req.query;
    
    let cases = readCasesLibrary();
    
    // 按罪名筛选
    if (charge) {
      cases = cases.filter(c => 
        c.charges && c.charges.some(ch => ch.includes(charge))
      );
    }
    
    // 按关键词筛选
    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      cases = cases.filter(c => 
        c.caseName?.toLowerCase().includes(lowerKeyword) ||
        c.summary?.toLowerCase().includes(lowerKeyword) ||
        c.keywords?.some(k => k.toLowerCase().includes(lowerKeyword))
      );
    }
    
    // 分页
    const start = (page - 1) * pageSize;
    const end = start + parseInt(pageSize);
    const paginatedCases = cases.slice(start, end);
    
    res.json({
      success: true,
      data: paginatedCases,
      pagination: {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        total: cases.length,
        totalPages: Math.ceil(cases.length / pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ── GET /api/analyze/cases/charges ──────────────────────────
// 获取所有罪名列表（用于筛选）
router.get('/cases/charges', (req, res) => {
  try {
    const cases = readCasesLibrary();
    const chargeCount = {};
    
    cases.forEach(case => {
      if (case.charges) {
        case.charges.forEach(charge => {
          chargeCount[charge] = (chargeCount[charge] || 0) + 1;
        });
      }
    });
    
    const charges = Object.entries(chargeCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    
    res.json({
      success: true,
      data: charges,
      total: charges.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * 根据罪名和关键词筛选案例
 */
function filterCasesByCharges(charges, keywords) {
  const cases = readCasesLibrary();
  
  if (!charges && !keywords) {
    return cases.slice(0, 10);
  }
  
  let filtered = cases;
  
  // 按罪名筛选
  if (charges && Array.isArray(charges) && charges.length > 0) {
    filtered = filtered.filter(c => 
      c.charges && c.charges.some(charge => 
        charges.some(filterCharge => charge.includes(filterCharge))
      )
    );
  }
  
  // 按关键词筛选
  if (keywords && Array.isArray(keywords) && keywords.length > 0) {
    filtered = filtered.filter(c => 
      c.keywords && c.keywords.some(keyword => 
        keywords.some(filterKeyword => keyword.includes(filterKeyword))
      )
    );
  }
  
  return filtered.slice(0, 20);
}

export default router;
