/**
 * 鏋勫缓澧炲己鐗堢煡璇嗗簱锛堝悜閲忓寲 + 鏂囨湰绱㈠紩锛? * 鏀寔娣峰悎妫€绱細鍚戦噺鐩镐技搴?+ 鍏抽敭璇嶅尮閰? */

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
 * 浠巆ases-library.json鎻愬彇鏂囨。
 */
function extractFromCasesLibrary(data) {
  if (!data || !Array.isArray(data.cases)) return [];
  
  return data.cases.filter(c => c?.caseName).map(c => {
    // 鏋勯€犳悳绱㈡枃鏈紙鐢ㄤ簬鍏抽敭璇嶅尮閰嶏級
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
    
    // 鏋勯€犲悜閲忓寲鏂囨湰锛堟洿绠€娲侊紝閫傚悎embedding锛?    const embeddingText = [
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
 * 浠庡巻鍙茶褰曟彁鍙栨枃妗? */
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
      points.map(p => p.content).join('锛?),
      legalBasis.map(l => l.title).join('锛?),
    ].filter(Boolean).join(' ');
    
    const embeddingText = [
      h.case_text?.slice(0, 300),
      points.map(p => p.content).join('锛?),
    ].filter(Boolean).join(' ');
    
    return {
      id: `HIST-${h.id}`,
      text: embeddingText,
      searchText: searchText,
      metadata: {
        caseName: `鍘嗗彶璁板綍 ${h.id.slice(0, 8)}`,
        court: '',
        caseNo: '',
        judgmentDate: h.created_at || '',
        source: 'history',
      },
    };
  });
}

export async function buildEnhancedKnowledgeBase() {
  console.log('=== 寮€濮嬫瀯寤哄寮虹増鐭ヨ瘑搴?===\n');
  
  const store = new EnhancedVectorStore();
  
  // 1. 璇诲彇鏁版嵁婧?  const libraryData = readJson(path.join(DB_DIR, 'cases-library.json'));
  const historyData = readJson(path.join(DB_DIR, 'ailaw.json'));
  
  // 2. 鎻愬彇鏂囨。
  const documents = [
    ...extractFromCasesLibrary(libraryData),
    ...extractFromHistory(historyData),
  ];
  
  if (documents.length === 0) {
    console.warn('[鐭ヨ瘑搴揮 鏃犳枃妗ｅ彲澶勭悊');
    store.saveToFile(OUTPUT_PATH);
    return store;
  }
  
  console.log(`[鐭ヨ瘑搴揮 鍏辨彁鍙?${documents.length} 鏉℃枃妗);
  console.log(`  - 妗堜緥搴? ${extractFromCasesLibrary(libraryData).length} 鏉);
  console.log(`  - 鍘嗗彶璁板綍: ${extractFromHistory(historyData).length} 鏉);
  
  // 3. 鎵归噺璁＄畻宓屽叆鍚戦噺
  console.log('\n[鐭ヨ瘑搴揮 姝ｅ湪璁＄畻宓屽叆鍚戦噺...');
  const texts = documents.map(d => d.text);
  
  try {
    const embeddings = await embedBatch(texts);
    
    // 4. 娣诲姞鍒板悜閲忓瓨鍌?    store.addBatch(documents.map((doc, idx) => ({
      id: doc.id,
      embedding: embeddings[idx],
      metadata: doc.metadata,
      searchText: doc.searchText,
    })));
    
    // 5. 淇濆瓨鍒版枃浠?    store.saveToFile(OUTPUT_PATH);
    
    console.log(`\n[鐭ヨ瘑搴揮 宸蹭繚瀛?${store.size} 鏉″悜閲廯);
    console.log(`[鐭ヨ瘑搴揮 鏂囨湰绱㈠紩: ${store.textIndex.size} 鏉);
    console.log('=== 澧炲己鐗堢煡璇嗗簱鏋勫缓瀹屾垚 ===\n');
    
    return store;
  } catch (error) {
    console.error('[鐭ヨ瘑搴揮 宓屽叆璁＄畻澶辫触:', error.message);
    console.log('[鐭ヨ瘑搴揮 灏嗕繚瀛樹笉甯﹀悜閲忕殑鏂囨湰绱㈠紩...');
    store.saveToFile(OUTPUT_PATH);
    return store;
  }
}

// 濡傛灉鐩存帴杩愯姝よ剼鏈?if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildEnhancedKnowledgeBase().catch(err => {
    console.error('[鐭ヨ瘑搴揮 鏋勫缓澶辫触:', err);
    process.exit(1);
  });
}
