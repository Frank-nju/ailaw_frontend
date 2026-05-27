/**
 * 构建增强版知识库（向量化 + 文本索引）
 * 支持混合检索：向量相似度 + 关键词匹配
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { EnhancedVectorStore } from '../utils/enhancedVectorStore.js';
import { embedBatch } from '../utils/embedding.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, '..', 'db');
const OUTPUT_PATH = path.join(DB_DIR, 'case-vectors.json');

function readJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 从cases-library.json提取文档
 */
function extractFromCasesLibrary(data) {
  if (!data || !Array.isArray(data.cases)) return [];
  
  return data.cases.filter(c => c?.caseName).map(c => {
    // 构造搜索文本（用于关键词匹配）
    const searchText = [
      c.caseName,
      c.court || '',
      c.caseNo || '',
      c.summary || '',
      (c.charges || []).join(' '),
      (c.keywords || []).join(' '),
      c.sentence || '',
      (c.laws || []).join(' '),
    ].filter(Boolean).join(' ');
    
    // 构造向量化文本（更简洁，适合embedding）
    const embeddingText = [
      c.caseName,
      c.summary?.slice(0, 200) || '',
      (c.charges || []).join(' '),
    ].filter(Boolean).join(' ');
    
    return {
      id: c.id || generateId('LIB'),
      text: embeddingText,
      searchText: searchText,
      metadata: {
        caseName: c.caseName,
        court: c.court || '',
        caseNo: c.caseNo || '',
        judgmentDate: c.judgmentDate || '',
        charges: c.charges || [],
        keywords: c.keywords || [],
        summary: c.summary || '',
        sentence: c.sentence || '',
        laws: c.laws || [],
        source: c.source || 'cases-library',
      },
    };
  });
}

/**
 * 从历史记录提取文档
 */
function extractFromHistory(data) {
  if (!data || !Array.isArray(data.history)) return [];
  
  return data.history.filter(h => h?.case_text?.trim().length > 10).map(h => {
    let points = [], legalBasis = [], similarCases = [];
    try {
      const r = JSON.parse(h.result_json);
      points = r.points || [];
      legalBasis = r.legalBasis || [];
      similarCases = r.similarCases || [];
    } catch {}
    
    const searchText = [
      h.case_text,
      points.map(p => p.content).join('；'),
      legalBasis.map(l => l.title).join('；'),
    ].filter(Boolean).join(' ');
    
    const embeddingText = [
      h.case_text?.slice(0, 300),
      points.map(p => p.content).join('；'),
    ].filter(Boolean).join(' ');
    
    return {
      id: `HIST-${h.id}`,
      text: embeddingText,
      searchText: searchText,
      metadata: {
        caseName: `历史记录 ${h.id.slice(0, 8)}`,
        court: '',
        caseNo: '',
        judgmentDate: h.created_at || '',
        source: 'history',
      },
    };
  });
}

export async function buildEnhancedKnowledgeBase() {
  console.log('=== 开始构建增强版知识库 ===\n');
  
  const store = new EnhancedVectorStore();
  
  // 1. 读取数据源
  const libraryData = readJson(path.join(DB_DIR, 'cases-library.json'));
  const historyData = readJson(path.join(DB_DIR, 'ailaw.json'));
  
  // 2. 提取文档
  const documents = [
    ...extractFromCasesLibrary(libraryData),
    ...extractFromHistory(historyData),
  ];
  
  if (documents.length === 0) {
    console.warn('[知识库] 无文档可处理');
    store.saveToFile(OUTPUT_PATH);
    return store;
  }
  
  console.log(`[知识库] 共提取 ${documents.length} 条文档`);
  console.log(`  - 案例库: ${extractFromCasesLibrary(libraryData).length} 条`);
  console.log(`  - 历史记录: ${extractFromHistory(historyData).length} 条`);
  
  // 3. 批量计算嵌入向量
  console.log('\n[知识库] 正在计算嵌入向量...');
  const texts = documents.map(d => d.text);
  
  try {
    const embeddings = await embedBatch(texts);
    
    // 4. 添加到向量存储
    store.addBatch(documents.map((doc, idx) => ({
      id: doc.id,
      embedding: embeddings[idx],
      metadata: doc.metadata,
      searchText: doc.searchText,
    })));
    
    // 5. 保存到文件
    store.saveToFile(OUTPUT_PATH);
    
    console.log(`\n[知识库] 已保存 ${store.size} 条向量`);
    console.log(`[知识库] 文本索引: ${store.textIndex.size} 条`);
    console.log('=== 增强版知识库构建完成 ===\n');
    
    return store;
  } catch (error) {
    console.error('[知识库] 嵌入计算失败:', error.message);
    console.log('[知识库] 将保存不带向量的文本索引...');
    store.saveToFile(OUTPUT_PATH);
    return store;
  }
}

// 如果直接运行此脚本
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildEnhancedKnowledgeBase().catch(err => {
    console.error('[知识库] 构建失败:', err);
    process.exit(1);
  });
}
