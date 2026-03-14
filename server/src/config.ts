import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
  // ── Claude ──
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  anthropicAuthToken: process.env.ANTHROPIC_AUTH_TOKEN || undefined,
  anthropicBaseUrl: process.env.ANTHROPIC_BASE_URL || undefined,
  claudeModel: process.env.CLAUDE_MODEL || 'claude-opus-4-6',

  // ── OpenAI ──
  openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o',

  // ── Gemini ──
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiBaseUrl: process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',

  // ── CLI ──
  claudeBackend: (process.env.CLAUDE_BACKEND || 'claude') as 'claude' | 'cli',
  claudeCliPath: process.env.CLAUDE_CLI_PATH || 'claude',

  // ── 每个 role 的模型路由（claude | openai | gemini | cli）──
  roleBackends: {
    pm:  (process.env.ROLE_PM_BACKEND  || process.env.CLAUDE_BACKEND || 'claude') as string,
    ui:  (process.env.ROLE_UI_BACKEND  || process.env.CLAUDE_BACKEND || 'claude') as string,
    dev: (process.env.ROLE_DEV_BACKEND || process.env.CLAUDE_BACKEND || 'claude') as string,
    qa:  (process.env.ROLE_QA_BACKEND  || process.env.CLAUDE_BACKEND || 'claude') as string,
  },

  port: parseInt(process.env.PORT || '3001', 10),
  sandboxDir: path.resolve(__dirname, '../sandbox-output'),
};
