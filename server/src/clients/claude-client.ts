import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import type { StreamCallbacks } from './types.js';

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: config.anthropicAuthToken || config.anthropicApiKey,
      baseURL: config.anthropicBaseUrl,
    });
  }
  return client;
}

export async function streamClaude(
  systemPrompt: string,
  userMessage: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<string> {
  const anthropic = getClient();
  let fullText = '';

  const stream = anthropic.messages.stream({
    model: config.claudeModel,
    max_tokens: 32000,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  if (signal) {
    signal.addEventListener('abort', () => stream.abort(), { once: true });
  }

  for await (const event of stream) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      fullText += event.delta.text;
      callbacks.onText(event.delta.text);
    }
  }

  callbacks.onDone(fullText);
  return fullText;
}
