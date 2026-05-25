/**
 * 增强版向量存储 - 支持混合检索（向量相似度 + 关键词匹配）
 */

import fs from 'fs';
import path from 'path';

/**
 * 计算余弦相似度
 */
function cosineSimilarity(a, b) {
  if (a.length !== b.length) throw new Error('向量维度不匹配');
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : (dot / denom + 1) / 2;
}

/**
 * 简单的BM25关键词评分
 */
function bm25Score(query, text, avgDocLength = 200) {
  if (!query || !text) return 0;
  
  const k1 = 1.5; // 词频饱和参数
  const b = 0.75; // 文档长度归一化参数
  
  const queryTerms = query.toLowerCase().split(/\s+/);
  const docTerms = text.toLowerCase().split(/\s+/);
  const docLength = docTerms.length;
  
  let score = 0;
  for (const term of queryTerms) {
    if (term.length < 2) continue;
    
    // 计算词频
    let tf = 0;
    for (const t of docTerms) {
      if (t.includes(term)) tf++;
    }
    
    // 简化的IDF（假设所有词都重要）
    const idf = Math.log(2); // 简化为常数
    
    // BM25公式
    const termScore = idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docLength / avgDocLength)));
    score += termScore;
  }
  
  return score;
}

/**
 * 增强版向量存储类
 */
export class EnhancedVectorStore {
  constructor() {
    this.vectors = [];
    this.textIndex = new Map(); // 用于关键词检索的文本索引
  }

  /**
   * 添加一条文档及其向量
   */
  add(id, embedding, metadata, searchText = '') {
    const idx = this.vectors.findIndex(v => v.id === id);
    const item = { id, embedding, metadata };
    
    if (searchText) {
      this.textIndex.set(id, searchText.toLowerCase());
    }
    
    if (idx !== -1) {
      this.vectors[idx] = item;
    } else {
      this.vectors.push(item);
    }
  }

  /**
   * 批量添加文档
   */
  addBatch(items) {
    for (const item of items) {
      this.add(
        item.id,
        item.embedding,
        item.metadata,
        item.searchText || `${item.metadata.caseName || ''} ${item.metadata.summary || ''} ${item.metadata.charges?.join(' ') || ''}`
      );
    }
  }

  /**
   * 纯向量检索
   */
  searchByEmbedding(queryEmbedding, topK = 5) {
    const scored = this.vectors.map(v => ({
      id: v.id,
      metadata: v.metadata,
      vectorScore: cosineSimilarity(queryEmbedding, v.embedding),
      keywordScore: 0,
      finalScore: 0,
    }));
    
    scored.sort((a, b) => b.vectorScore - a.vectorScore);
    return scored.slice(0, topK);
  }

  /**
   * 纯关键词检索
   */
  searchByKeyword(query, topK = 5) {
    const scored = [];
    
    for (const v of this.vectors) {
      const searchText = this.textIndex.get(v.id) || '';
      const score = bm25Score(query, searchText);
      
      if (score > 0) {
        scored.push({
          id: v.id,
          metadata: v.metadata,
          vectorScore: 0,
          keywordScore: score,
          finalScore: score,
        });
      }
    }
    
    scored.sort((a, b) => b.keywordScore - a.keywordScore);
    return scored.slice(0, topK);
  }

  /**
   * 混合检索：向量 + 关键词
   * @param {number[]} queryEmbedding - 查询向量
   * @param {string} queryText - 查询文本（用于关键词匹配）
   * @param {number} topK - 返回结果数量
   * @param {number} vectorWeight - 向量权重（默认0.7）
   * @param {number} keywordWeight - 关键词权重（默认0.3）
   */
  searchHybrid(queryEmbedding, queryText, topK = 5, vectorWeight = 0.7, keywordWeight = 0.3) {
    const results = new Map();
    
    // 1. 向量检索
    const vectorResults = this.searchByEmbedding(queryEmbedding, topK * 2);
    for (const r of vectorResults) {
      results.set(r.id, {
        ...r,
        finalScore: r.vectorScore * vectorWeight,
      });
    }
    
    // 2. 关键词检索
    const keywordResults = this.searchByKeyword(queryText, topK * 2);
    for (const r of keywordResults) {
      const existing = results.get(r.id);
      if (existing) {
        // 合并分数
        existing.keywordScore = r.keywordScore;
        existing.finalScore = existing.vectorScore * vectorWeight + r.keywordScore * keywordWeight;
      } else {
        results.set(r.id, {
          ...r,
          finalScore: r.keywordScore * keywordWeight,
        });
      }
    }
    
    // 3. 归一化分数并排序
    const allResults = Array.from(results.values());
    
    // 归一化到 [0, 1]
    let maxScore = 0;
    for (const r of allResults) {
      if (r.finalScore > maxScore) maxScore = r.finalScore;
    }
    
    if (maxScore > 0) {
      for (const r of allResults) {
        r.finalScore = r.finalScore / maxScore;
      }
    }
    
    // 排序并返回topK
    allResults.sort((a, b) => b.finalScore - a.finalScore);
    return allResults.slice(0, topK);
  }

  /**
   * 获取存储中的文档总数
   */
  get size() {
    return this.vectors.length;
  }

  /**
   * 持久化到 JSON 文件
   */
  saveToFile(filePath) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      filePath,
      JSON.stringify({
        version: 2,
        createdAt: new Date().toISOString(),
        count: this.vectors.length,
        vectors: this.vectors,
        textIndex: Array.from(this.textIndex.entries()),
      }, null, 2),
      'utf-8'
    );
  }

  /**
   * 从 JSON 文件加载
   */
  loadFromFile(filePath) {
    try {
      if (!fs.existsSync(filePath)) {
        return false;
      }

      const raw = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(raw);

      if (Array.isArray(data.vectors)) {
        this.vectors = data.vectors;
        
        // 加载文本索引
        if (Array.isArray(data.textIndex)) {
          this.textIndex = new Map(data.textIndex);
        } else {
          // 兼容旧版本：从metadata重建文本索引
          for (const v of this.vectors) {
            const searchText = `${v.metadata.caseName || ''} ${v.metadata.summary || ''} ${v.metadata.charges?.join(' ') || ''}`;
            this.textIndex.set(v.id, searchText.toLowerCase());
          }
        }
        
        console.log(`[增强向量存储] 已加载 ${this.vectors.length} 条向量`);
        return true;
      }

      return false;
    } catch (error) {
      console.error('[增强向量存储] 加载文件失败:', error.message);
      return false;
    }
  }
}

export { cosineSimilarity, bm25Score };
