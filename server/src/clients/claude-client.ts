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

export interface StreamResult {
  text: string;
  stopReason: string;
}

function isRetryable(err: unknown): boolean {
  if (err instanceof Anthropic.APIError) return err.status >= 500;
  if (err instanceof Error && err.message.includes('500')) return true;
  return false;
}

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

export async function streamClaude(
  systemPrompt: string,
  userMessage: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<StreamResult> {
  const MAX_RETRIES = 2;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const anthropic = getClient();
      let fullText = '';
      let stopReason = 'end_turn';

      const stream = anthropic.messages.stream({
        model: config.claudeModel,
        max_tokens: 64000,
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
        } else if (event.type === 'message_delta') {
          stopReason = (event as unknown as { delta: { stop_reason?: string } }).delta.stop_reason ?? stopReason;
        }
      }

      callbacks.onDone(fullText);
      return { text: fullText, stopReason };
    } catch (err) {
      if (attempt < MAX_RETRIES - 1 && isRetryable(err) && !signal?.aborted) {
        console.warn(`[Claude] API 5xx error, retrying in 3s (attempt ${attempt + 1})...`);
        await sleep(3000);
        continue;
      }
      throw err;
    }
  }
  throw new Error('Unreachable');
}

export async function streamClaudeMultiTurn(
  systemPrompt: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<StreamResult> {
  const MAX_RETRIES = 2;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const anthropic = getClient();
      let fullText = '';
      let stopReason = 'end_turn';

      const stream = anthropic.messages.stream({
        model: config.claudeModel,
        max_tokens: 64000,
        system: systemPrompt,
        messages,
      });

      if (signal) {
        signal.addEventListener('abort', () => stream.abort(), { once: true });
      }

      for await (const event of stream) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          fullText += event.delta.text;
          callbacks.onText(event.delta.text);
        } else if (event.type === 'message_delta') {
          stopReason = (event as unknown as { delta: { stop_reason?: string } }).delta.stop_reason ?? stopReason;
        }
      }

      callbacks.onDone(fullText);
      return { text: fullText, stopReason };
    } catch (err) {
      if (attempt < MAX_RETRIES - 1 && isRetryable(err) && !signal?.aborted) {
        console.warn(`[Claude] MultiTurn API 5xx error, retrying in 3s (attempt ${attempt + 1})...`);
        await sleep(3000);
        continue;
      }
      throw err;
    }
  }
  throw new Error('Unreachable');
}
