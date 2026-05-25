import fs from 'fs';
import path from 'path';

function cosineSimilarity(a, b) {
  if (a.length !== b.length) throw new Error('向量维度不匹配');
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; normA += a[i] * a[i]; normB += b[i] * b[i]; }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : (dot / denom + 1) / 2;
}

export class VectorStore {
  constructor() { this.vectors = []; }
  add(id, embedding, metadata) {
    const idx = this.vectors.findIndex(v => v.id === id);
    if (idx !== -1) this.vectors[idx] = { id, embedding, metadata };
    else this.vectors.push({ id, embedding, metadata });
  }
  addBatch(items) { items.forEach(item => this.add(item.id, item.embedding, item.metadata)); }
  searchByEmbedding(queryEmbedding, topK = 3) {
    const scored = this.vectors.map(v => ({ id: v.id, metadata: v.metadata, score: cosineSimilarity(queryEmbedding, v.embedding) }));
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }
  get size() { return this.vectors.length; }
  saveToFile(filePath) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify({ version: 1, createdAt: new Date().toISOString(), count: this.vectors.length, vectors: this.vectors }, null, 2), 'utf-8');
  }
  loadFromFile(filePath) {
    try {
      if (!fs.existsSync(filePath)) return false;
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (Array.isArray(data.vectors)) { this.vectors = data.vectors; console.log(`[向量存储] 已加载 ${this.vectors.length} 条向量`); return true; }
      return false;
    } catch (e) { console.error('[向量存储] 加载失败:', e.message); return false; }
  }
}
export { cosineSimilarity };
