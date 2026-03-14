import { config } from '../config.js';
import type { StreamCallbacks } from './types.js';

export async function streamGemini(
  systemPrompt: string,
  userMessage: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<string> {
  const url = `${config.geminiBaseUrl}/models/${config.geminiModel}:streamGenerateContent?alt=sse&key=${config.geminiApiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
    }),
    signal,
  });

  if (!response.ok) {
    const err = new Error(`Gemini API 错误: ${response.status} ${response.statusText}`);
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
      try {
        const json = JSON.parse(data);
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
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
