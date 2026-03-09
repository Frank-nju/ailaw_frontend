// ─── 类型定义 ─────────────────────────────────────────────────

export interface AnalysisPoint {
  type: 'fact' | 'circumstance';
  content: string;
}

export interface SentencingFactor {
  name: string;
  impact: string;
}

export interface AnalysisSentencing {
  recommendation: string;
  basis: string[];
  factors: SentencingFactor[];
}

export interface SimilarCase {
  id: string;
  title: string;
  caseNo: string;
  similarity: number;
  result: string;
  reason: string;
}

export interface AnalysisResult {
  points: AnalysisPoint[];
  sentencing: AnalysisSentencing;
  cases: SimilarCase[];
}

export interface AnalysisResponse {
  id: string;
  createdAt: string;
  result: AnalysisResult;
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

// ─── API Base URL ────────────────────────────────────────────
// 开发时通过 Vite proxy 转发到 localhost:3001
const BASE = '/api';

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
 * 以纯文本提交案情进行分析
 */
export async function analyzeCase(caseText: string): Promise<AnalysisResponse> {
  return request<AnalysisResponse>('/analyze', {
    method: 'POST',
    body: JSON.stringify({ caseText }),
  });
}

/**
 * 以 FormData 提交（含文件）
 */
export async function analyzeCaseWithFile(
  caseText: string,
  file?: File
): Promise<AnalysisResponse> {
  const form = new FormData();
  form.append('caseText', caseText);
  if (file) form.append('file', file);

  const res = await fetch(`${BASE}/analyze`, { method: 'POST', body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `请求失败 (${res.status})`);
  return data as AnalysisResponse;
}

// ─── 历史记录 ────────────────────────────────────────────────

export async function fetchHistory(page = 1, limit = 10): Promise<HistoryListResponse> {
  return request<HistoryListResponse>(`/history?page=${page}&limit=${limit}`);
}

export async function fetchHistoryDetail(id: string): Promise<HistoryDetail> {
  return request<HistoryDetail>(`/history/${id}`);
}

export async function deleteHistory(id: string): Promise<void> {
  await request(`/history/${id}`, { method: 'DELETE' });
}
