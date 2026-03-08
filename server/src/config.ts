import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  anthropicBaseUrl: process.env.ANTHROPIC_BASE_URL || undefined,
  claudeModel: process.env.CLAUDE_MODEL || 'claude-opus-4-6',
  port: parseInt(process.env.PORT || '3001', 10),
  sandboxDir: path.resolve(__dirname, '../sandbox-output'),
};
