import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'ailaw.json');

/**
 * history[i].result_json 结构（字符串化 JSON）：
 * { points: [], legalBasis: [], similarCases: [] }
 */
/** @type {Low<{ history: Array }>} */
let db;

export async function getDb() {
  if (!db) {
    const adapter = new JSONFile(DB_PATH);
    db = new Low(adapter, { history: [] });
    await db.read();
    db.data.history ??= [];
  }
  return db;
}

export async function initDb() {
  await getDb();
  console.log('📦  数据库初始化完成:', DB_PATH);
}
