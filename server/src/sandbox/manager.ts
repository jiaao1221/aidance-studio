import fs from 'fs';
import path from 'path';
import { config } from '../config.js';

/**
 * Extract HTML code from markdown ```html code block
 */
export function extractHtml(content: string): string | null {
  // 优先匹配完整的 ```html ... ``` 代码块
  const match = content.match(/```[Hh][Tt][Mm][Ll]?\s*\n([\s\S]*?)```/);
  if (match?.[1]) return match[1].trim();
  // 兜底：如果代码块被截断（没有结尾 ```），提取 ```html 之后的所有内容
  const fallback = content.match(/```[Hh][Tt][Mm][Ll]?\s*\n([\s\S]+)/);
  const html = fallback?.[1]?.trim();
  if (html && html.length > 200) {
    console.log('[Sandbox] HTML 代码块被截断，使用兜底提取');
    return html;
  }
  return null;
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
