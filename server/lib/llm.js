// Thin client for Groq's free tier, running open-weight models (default: OpenAI's gpt-oss-120b,
// Apache-2.0). Groq exposes an OpenAI-compatible API, so swapping to a local Ollama server
// (http://localhost:11434/v1) only needs LLM_BASE_URL + GROQ_MODEL changed.

const BASE_URL = process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1';
export const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const isReasoningModel = /gpt-oss|qwen3/i.test(MODEL);

export const llmEnabled = () => Boolean(process.env.GROQ_API_KEY || process.env.LLM_BASE_URL);

export async function chatJSON(system, user, { temperature = 0.3, maxTokens = 1200 } = {}) {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.GROQ_API_KEY ? { Authorization: `Bearer ${process.env.GROQ_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: MODEL,
      temperature,
      // reasoning models spend tokens "thinking" before answering, so give them headroom
      max_tokens: isReasoningModel ? maxTokens + 2000 : maxTokens,
      ...(isReasoningModel && BASE_URL.includes('groq') ? { reasoning_effort: 'low' } : {}),
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`LLM error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const text = data.choices[0].message.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}
