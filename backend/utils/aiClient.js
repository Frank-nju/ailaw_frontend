import axios from 'axios';

const BASE_URL = process.env.AI_API_BASE_URL;
const API_KEY  = process.env.AI_API_KEY;
const MODEL    = process.env.AI_MODEL;

/**
 * 发送 Chat Completion 请求到 AI API（兼容 OpenAI 格式）
 * @param {Array} messages  - 消息数组 [{role, content}]
 * @param {Object} options  - 额外参数（temperature, max_tokens 等）
 * @returns {Promise<string>} AI 回复文本
 */
export async function chatCompletion(messages, options = {}) {
  if (!API_KEY) {
    throw new Error('未配置 AI_API_KEY，请在 backend/.env 中填写您的 API Key');
  }

  const response = await axios.post(
    `${BASE_URL}/chat/completions`,
    {
      model: MODEL,
      messages,
      temperature: options.temperature ?? 0.3,
      max_tokens: options.max_tokens ?? 2000,
      response_format: options.json ? { type: 'json_object' } : undefined,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      timeout: 600000,
    }
  );

  return response.data.choices[0].message.content;
}

/**
 * 三类分析提示词（去除量刑判决建议）
 */
export const EXTRACTION_PROMPT = `你是一名资深刑事法律专家助手，精通中国刑法及司法实践。
用户将提交案情描述，请仅执行“案件要素提取”，并严格按以下 JSON 结构返回，不得输出任何额外文字：

{
  "points": [
    { "type": "fact|circumstance", "content": "具体内容" }
  ]
}

要求：
- points.type 仅允许 "fact" 或 "circumstance"
- points 至少返回 3 条
- content 用中文，简洁且可直接用于办案摘要
`;

export const LEGAL_PROMPT = `你是一名资深刑事法律专家助手，精通中国刑法及司法实践。
用户将提交案情描述，请仅执行“相关法条判断”，并严格按以下 JSON 结构返回，不得输出任何额外文字：

{
  "legalBasis": [
    { "title": "法条名称（如：《中华人民共和国刑法》第X条）", "content": "法条原文", "reason": "与本案关联理由" }
  ]
}

要求：
- legalBasis 返回 2-5 条
- 优先输出与案情高度相关的实体法条
- content 应给出法条核心条文原文（可为关键条款）
- reason 用中文简要说明适用关联
`;

export const CASES_PROMPT = `你是一名资深刑事法律专家助手，精通中国刑法及司法实践。
用户将提交案情描述，请仅执行“类案推送”，并严格按以下 JSON 结构返回，不得输出任何额外文字：

{
  "similarCases": [
    {
      "id": "唯一编号",
      "title": "案件名称",
      "caseNo": "案号（格式：（年份）地区+编号）",
      "similarity": 相似度整数0-100,
      "result": "判决结果摘要",
      "reason": "推荐理由"
    }
  ]
}

要求：
- similarCases 返回 2-3 条
- similarity 为整数，范围 0-100
- 所有字段使用中文（id 除外）
- 仅输出与案情高度相关的类案
`;
