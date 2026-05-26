// ─── 类型定义 ─────────────────────────────────────────────────

export interface AnalysisPoint {
  type: 'fact' | 'circumstance';
  content: string;
}

export interface LegalBasis {
  title: string;
  content: string;
  reason: string;
}

export interface SimilarCase {
  id: string;
  caseName: string;
  court: string;
  caseNo: string;
  judgmentDate: string;
}

export interface AnalysisResult {
  points: AnalysisPoint[];
  legalBasis: LegalBasis[];
  similarCases: SimilarCase[];
}

export interface AnalysisResponse {
  result: AnalysisResult;
}

export interface SaveHistoryResponse {
  id: string;
  createdAt: string;
}

export interface HistoryItem {
  id: string;
  created_at: string;
  case_text: string;
  file_name: string | null;
}

export interface HistoryListResponse {
  total: number;
  page: number;
  limit: number;
  data: HistoryItem[];
}

export interface HistoryDetail extends HistoryItem {
  result_json: string;
  result: AnalysisResult;
}

import { getUserId } from '../utils/userId';

// ─── API Base URL ────────────────────────────────────────────
// 开发时通过 Vite proxy 转发到 localhost:3001
// 开发环境走 Vite proxy (/api → localhost:3001)
// 生产环境可设环境变量 VITE_API_BASE，如 https://xxx.onrender.com/api
const BASE = import.meta.env.VITE_API_BASE || '/api';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `请求失败 (${res.status})`);
  return data as T;
}

// ─── 案件分析 ────────────────────────────────────────────────

/**
 * 使用 FormData 提交（含文件可选）
 */
async function postAnalyzeWithFile<T>(path: string, caseText: string, file?: File): Promise<T> {
  const form = new FormData();
  form.append('caseText', caseText);
  if (file) form.append('file', file);

  const res = await fetch(`${BASE}${path}`, { method: 'POST', body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `请求失败 (${res.status})`);
  return data as T;
}

/**
 * 案件要素提取
 */
export async function analyzeExtractWithFile(caseText: string, file?: File): Promise<{ result: { points: AnalysisPoint[] } }> {
  return postAnalyzeWithFile('/analyze/extract', caseText, file);
}

/**
 * 相关法条判断
 */
export async function analyzeLegalWithFile(caseText: string, file?: File): Promise<{ result: { legalBasis: LegalBasis[] } }> {
  return postAnalyzeWithFile('/analyze/legal', caseText, file);
}

/**
 * 类案推送
 */
export async function analyzeCasesWithFile(caseText: string, file?: File): Promise<{ result: { similarCases: SimilarCase[] } }> {
  return postAnalyzeWithFile('/analyze/cases', caseText, file);
}

/**
 * 保存完整分析历史记录
 */
export async function saveHistoryRecord(
  caseText: string,
  fileName: string | null,
  result: AnalysisResult
): Promise<SaveHistoryResponse> {
  return request<SaveHistoryResponse>('/history', {
    method: 'POST',
    body: JSON.stringify({ caseText, fileName, result, userId: getUserId() }),
  });
}

// ─── 历史记录 ────────────────────────────────────────────────

export async function fetchHistory(page = 1, limit = 10): Promise<HistoryListResponse> {
  return request<HistoryListResponse>(`/history?page=${page}&limit=${limit}&userId=${getUserId()}`);
}

export async function fetchHistoryDetail(id: string): Promise<HistoryDetail> {
  return request<HistoryDetail>(`/history/${id}?userId=${getUserId()}`);
}

export async function deleteHistory(id: string): Promise<void> {
  await request(`/history/${id}?userId=${getUserId()}`, { method: 'DELETE' });
}
