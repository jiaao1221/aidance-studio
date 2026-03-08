import fs from 'fs';
import path from 'path';
import { config } from '../config.js';

/**
 * Extract HTML code from markdown ```html code block
 */
export function extractHtml(content: string): string | null {
  const match = content.match(/```html\s*\n([\s\S]*?)```/);
  return match?.[1]?.trim() ?? null;
}

/**
 * Write HTML file to sandbox directory
 */
export function writeSandboxFile(version: string, html: string): string {
  const dir = path.join(config.sandboxDir, version);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'index.html');
  fs.writeFileSync(filePath, html, 'utf-8');
  console.log(`[Sandbox] 已写入: ${filePath}`);
  return filePath;
}

/**
 * Get preview URL for a given version
 */
export function getPreviewUrl(version: string): string {
  return `/preview/${version}/index.html`;
}
