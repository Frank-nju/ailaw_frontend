import axios from 'axios';

const BASE_URL = process.env.AI_API_BASE_URL;
const API_KEY  = process.env.AI_API_KEY;
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-v4';

export async function embedText(text) {
  if (!API_KEY) throw new Error('未配置 AI_API_KEY');
  const response = await axios.post(
    `${BASE_URL}/embeddings`,
    { model: EMBEDDING_MODEL, input: text },
    { headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` }, timeout: 30000 }
  );
  return response.data.data[0].embedding;
}

export async function embedBatch(texts) {
  if (!API_KEY) throw new Error('未配置 AI_API_KEY');
  const batchSize = 10;
  const allEmbeddings = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    console.log(`  正在嵌入第 ${Math.floor(i / batchSize) + 1} 批，共 ${batch.length} 条...`);
    const response = await axios.post(
      `${BASE_URL}/embeddings`,
      { model: EMBEDDING_MODEL, input: batch },
      { headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` }, timeout: 120000 }
    );
    const sorted = response.data.data.sort((a, b) => a.index - b.index);
    allEmbeddings.push(...sorted.map(item => item.embedding));
  }
  return allEmbeddings;
}
