import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { VectorStore } from '../utils/vectorStore.js';
import { embedBatch } from '../utils/embedding.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, '..', 'db');
const OUTPUT_PATH = path.join(DB_DIR, 'case-vectors.json');

function readJson(filePath) {
  try { if (!fs.existsSync(filePath)) return null; return JSON.parse(fs.readFileSync(filePath, 'utf-8')); } catch { return null; }
}

function generateId(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

function extractFromCasesData(data) {
  if (!data) return [];
  const cases = Array.isArray(data) ? data : (data.cases || []);
  return cases.filter(c => c && (c.caseText || c.caseName)).map(c => ({
    id: c.id || generateId('EXT'),
    text: c.caseText || `${c.caseName} ${c.court || ''} ${c.charges || ''}`,
    metadata: { caseName: c.caseName || '未知', court: c.court || '', caseNo: c.caseNo || '', judgmentDate: c.judgmentDate || '', charges: c.charges || '', source: c.source || 'cases-data' }
  }));
}

function extractFromHistory(data) {
  if (!data || !Array.isArray(data.history)) return [];
  return data.history.filter(h => h?.case_text?.trim().length > 10).map(h => {
    let points = [], legalBasis = [];
    try { const r = JSON.parse(h.result_json); points = r.points || []; legalBasis = r.legalBasis || []; } catch {}
    return {
      id: `HIST-${h.id}`,
      text: `${h.case_text} [要素]${points.map(p => p.content).join('；')} [法条]${legalBasis.map(l => l.title).join('；')}`,
      metadata: { caseName: `历史记录 ${h.id.slice(0, 8)}`, court: '', caseNo: '', judgmentDate: h.created_at || '', source: 'history' }
    };
  });
}

function extractFromCasesLibrary(data) {
  if (!data || !Array.isArray(data.cases)) return [];
  return data.cases.filter(c => c?.caseName).map(c => ({
    id: c.id || generateId('LIB'),
    text: `${c.caseName} ${c.court || ''} ${c.caseNo || ''}`,
    metadata: { caseName: c.caseName, court: c.court || '', caseNo: c.caseNo || '', judgmentDate: c.judgmentDate || '', source: 'cases-library' }
  }));
}

export async function buildKnowledgeBase() {
  console.log('=== 开始构建知识库 ===\n');
  const store = new VectorStore();
  const casesData = readJson(path.join(DB_DIR, 'cases-data.json'));
  const historyData = readJson(path.join(DB_DIR, 'ailaw.json'));
  const libraryData = readJson(path.join(DB_DIR, 'cases-library.json'));
  const documents = [...extractFromCasesData(casesData), ...extractFromHistory(historyData), ...extractFromCasesLibrary(libraryData)];
  if (documents.length === 0) { console.warn('[知识库] 无文档'); store.saveToFile(OUTPUT_PATH); return store; }
  console.log(`[知识库] 共提取 ${documents.length} 条文档`);
  console.log('\n[知识库] 正在计算嵌入向量...');
  const embeddings = await embedBatch(documents.map(d => d.text));
  store.addBatch(documents.map((doc, idx) => ({ id: doc.id, embedding: embeddings[idx], metadata: doc.metadata })));
  store.saveToFile(OUTPUT_PATH);
  console.log(`\n[知识库] 已保存 ${store.size} 条向量`);
  console.log('=== 知识库构建完成 ===\n');
  return store;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildKnowledgeBase().catch(err => { console.error('[知识库] 构建失败:', err); process.exit(1); });
}
