import { config } from '../config.js';
import type { StreamCallbacks } from './types.js';

export async function streamOpenAI(
  systemPrompt: string,
  userMessage: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch(`${config.openaiBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiModel,
      stream: true,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    }),
    signal,
  });

  if (!response.ok) {
    const err = new Error(`OpenAI API 错误: ${response.status} ${response.statusText}`);
    callbacks.onError(err);
    throw err;
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    for (const line of chunk.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (data === '[DONE]') continue;
      try {
        const json = JSON.parse(data);
        const text = json.choices?.[0]?.delta?.content ?? '';
        if (text) {
          fullText += text;
          callbacks.onText(text);
        }
      } catch { /* skip malformed lines */ }
    }
  }

  callbacks.onDone(fullText);
  return fullText;
}
