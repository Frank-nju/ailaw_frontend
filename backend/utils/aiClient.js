import axios from 'axios';

const BASE_URL = process.env.AI_API_BASE_URL || 'https://api.openai.com/v1';
const API_KEY  = process.env.AI_API_KEY || '';
const MODEL    = process.env.AI_MODEL || 'gpt-4o';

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
      timeout: 60000,
    }
  );

  return response.data.choices[0].message.content;
}

/**
 * 案件分析提示词，要求 AI 返回结构化 JSON
 */
export const SYSTEM_PROMPT = `你是一名资深刑事法律专家助手，精通中国刑法及司法实践。
用户将向你提交案情描述，你需要进行深度分析并严格按以下 JSON 结构返回结果，不得输出任何额外文字：

{
  "points": [
    { "type": "fact|circumstance", "content": "具体内容" }
  ],
  "sentencing": {
    "recommendation": "量刑建议（如：有期徒刑X年，并处罚金X元）",
    "basis": ["法律条文1", "法律条文2"],
    "factors": [
      { "name": "量刑因子名称", "impact": "从重|从轻|减轻|免除处罚|基准刑" }
    ]
  },
  "cases": [
    {
      "id": "唯一编号",
      "title": "案件名称",
      "caseNo": "案号（格式：（年份）地区+编号）",
      "similarity": 相似度整数0-100,
      "result": "判决结果",
      "reason": "推荐理由"
    }
  ]
}

字段说明：
- points.type: "fact" 表示客观事实，"circumstance" 表示量刑情节
- cases: 推送2-3个高度相似的参考案例（可根据常识构造合理虚拟案例）
- 所有内容使用中文
`;
