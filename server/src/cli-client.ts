import { spawn } from 'child_process';
import os from 'os';
import { config } from './config.js';

// Kiro IDE 注入的系统提示，需要从输出中过滤
function cleanOutput(text: string): string {
  return text
    .replace(/【文件写入提示】[\s\S]*?写入成功率[^\n]*/g, '')
    .replace(/# 文件写入最佳实践[\s\S]*?写入成功率[^\n]*/g, '')
    .replace(/Shell cwd was reset to [^\n]*/g, '')
    .trim();
}

export interface CliOptions {
  disableTools?: boolean;
}

export async function streamCli(
  systemPrompt: string,
  userMessage: string,
  callbacks: { onText: (t: string) => void; onDone: (full: string) => void; onError: (e: Error) => void },
  signal?: AbortSignal,
  options?: CliOptions,
): Promise<string> {
  const claudePath = config.claudeCliPath;

  return new Promise((resolve, reject) => {
    const args = [
      '-p', userMessage,
      '--system-prompt', systemPrompt,
      '--output-format', 'stream-json',
      '--verbose',
      '--max-turns', '1',
    ];
    if (options?.disableTools) {
      args.push('--tools', '');
    }
    const proc = spawn(claudePath, args, {
      cwd: os.tmpdir(),
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    if (signal) {
      signal.addEventListener('abort', () => {
        proc.kill();
        reject(new DOMException('Aborted', 'AbortError'));
      }, { once: true });
    }

    let fullText = '';
    let buffer = '';

    proc.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const event = JSON.parse(trimmed);
          // stream-json emits: {"type":"assistant","message":{"type":"text","text":"..."}}
          // or: {"type":"assistant","message":{"type":"message","content":[{"type":"text","text":"..."}]}}
          // and also: {"type":"result","result":"...","duration_ms":...}
          if (event.type === 'assistant') {
            const msg = event.message;
            if (msg?.type === 'text') {
              fullText += msg.text;
              callbacks.onText(msg.text);
            } else if (msg?.type === 'message' && Array.isArray(msg.content)) {
              for (const block of msg.content) {
                if (block.type === 'text' && block.text) {
                  fullText += block.text;
                  callbacks.onText(block.text);
                }
              }
            }
          } else if (event.type === 'result') {
            // final result — fullText should already be complete from assistant events
            if (event.result && !fullText) {
              fullText = event.result;
              callbacks.onText(fullText);
            }
          }
        } catch {
          // Not JSON — treat as raw text (fallback for --print mode)
          fullText += trimmed + '\n';
          callbacks.onText(trimmed + '\n');
        }
      }
    });

    proc.stderr.on('data', (chunk: Buffer) => {
      console.error('[CLI stderr]', chunk.toString().substring(0, 500));
    });

    console.log(`[CLI] spawned pid=${proc.pid}, command=${claudePath} --output-format stream-json`);

    proc.on('close', (code) => {
      if (buffer.trim()) {
        try {
          const event = JSON.parse(buffer.trim());
          if (event.type === 'assistant') {
            const msg = event.message;
            if (msg?.type === 'text') {
              fullText += msg.text;
              callbacks.onText(msg.text);
            } else if (msg?.type === 'message' && Array.isArray(msg.content)) {
              for (const block of msg.content) {
                if (block.type === 'text' && block.text) {
                  fullText += block.text;
                  callbacks.onText(block.text);
                }
              }
            }
          } else if (event.type === 'result' && event.result && !fullText) {
            fullText = event.result;
            callbacks.onText(fullText);
          }
        } catch {
          fullText += buffer;
          callbacks.onText(buffer);
        }
      }
      if (code === 0 || fullText) {
        callbacks.onDone(fullText);
        resolve(fullText);
      } else {
        const err = new Error(`claude CLI 退出码: ${code}`);
        callbacks.onError(err);
        reject(err);
      }
    });

    proc.on('error', (err) => {
      callbacks.onError(err);
      reject(err);
    });
  });
}
