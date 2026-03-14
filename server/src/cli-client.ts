import { spawn } from 'child_process';
import { config } from './config.js';

export async function streamCli(
  systemPrompt: string,
  userMessage: string,
  callbacks: { onText: (t: string) => void; onDone: (full: string) => void; onError: (e: Error) => void },
  signal?: AbortSignal,
): Promise<string> {
  const fullPrompt = `${systemPrompt}\n\n${userMessage}`;
  const claudePath = config.claudeCliPath;

  return new Promise((resolve, reject) => {
    const proc = spawn(claudePath, ['--print'], { stdio: ['pipe', 'pipe', 'pipe'] });

    if (signal) {
      signal.addEventListener('abort', () => {
        proc.kill();
        reject(new DOMException('Aborted', 'AbortError'));
      }, { once: true });
    }

    proc.stdin.write(fullPrompt);
    proc.stdin.end();

    let fullText = '';
    let buffer = '';

    proc.stdout.on('data', (chunk: Buffer) => {
      const text = chunk.toString();
      buffer += text;
      // 按行推送，保留流式感
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const out = line + '\n';
        fullText += out;
        callbacks.onText(out);
      }
    });

    proc.stderr.on('data', (chunk: Buffer) => {
      console.error('[CLI stderr]', chunk.toString());
    });

    proc.on('close', (code) => {
      // 推送剩余 buffer
      if (buffer) {
        fullText += buffer;
        callbacks.onText(buffer);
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
