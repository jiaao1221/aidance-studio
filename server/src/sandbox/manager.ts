import fs from 'fs';
import path from 'path';
import { config } from '../config.js';
import { validateAndFixHtmlJs } from './js-validator.js';

/**
 * Extract HTML code from markdown ```html code block
 */
export function extractHtml(content: string): string | null {
  // 策略1: 匹配 ```html ... ``` 代码块（贪婪匹配到最后一个 ```）
  const match = content.match(/```[Hh][Tt][Mm][Ll]?\s*\n([\s\S]*)```/);
  if (match?.[1]) {
    const html = match[1].trim();
    if (html.length > 200) return html;
  }
  // 策略2: 代码块被截断（没有结尾 ```），提取 ```html 之后的所有内容
  const fallback = content.match(/```[Hh][Tt][Mm][Ll]?\s*\n([\s\S]+)/);
  if (fallback?.[1]) {
    const html = fallback[1].trim();
    if (html.length > 200) {
      console.log('[Sandbox] HTML 代码块被截断，使用兜底提取');
      return html;
    }
  }
  // 策略3: 直接查找 <!DOCTYPE 到 </html>（纯 HTML 输出，无 markdown 包裹）
  const directMatch = content.match(/(<!DOCTYPE\s+html[\s\S]*<\/html>)/i);
  if (directMatch?.[1]) return directMatch[1].trim();
  return null;
}

/**
 * Write HTML file to sandbox directory (with auto-fix)
 */
export function writeSandboxFile(version: string, html: string): string {
  const dir = path.join(config.sandboxDir, version);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'index.html');
  const fixed = autoFixHtml(html);
  fs.writeFileSync(filePath, fixed, 'utf-8');
  console.log(`[Sandbox] 已写入: ${filePath}`);
  return filePath;
}

/**
 * Lightweight auto-fix for common generated game code issues
 */
function autoFixHtml(html: string): string {
  let result = html;
  const fixes: string[] = [];

  // Fix 1: Ensure </html> closing tag — but only if JS logic is complete
  if (!result.match(/<\/html>\s*$/i)) {
    // Check if JS braces are balanced — if not, code is truncated and we shouldn't mask it
    const scriptMatch = result.match(/<script[^>]*>([\s\S]*)/i);
    let jsTruncated = false;
    if (scriptMatch) {
      let depth = 0;
      for (const ch of scriptMatch[1]) {
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
      }
      jsTruncated = depth > 2; // allow minor imbalance (1-2) from partial close
    }
    if (!jsTruncated) {
      const missing: string[] = [];
      if (!result.includes('</script>') && result.includes('<script>')) missing.push('</script>');
      if (!result.includes('</body>')) missing.push('</body>');
      missing.push('</html>');
      result += '\n' + missing.join('\n');
      fixes.push('补全闭合标签');
    } else {
      console.warn('[Sandbox] JS 代码严重截断（大括号不匹配），跳过自动补全闭合标签');
    }
  }

  // Fix 2: AudioContext autoplay policy — ensure resume on user interaction
  if (result.includes('new AudioContext') || result.includes('new webkitAudioContext')) {
    if (!result.includes('.resume()')) {
      const inject = `\n;(function(){var _ac=window.AudioContext||window.webkitAudioContext;if(_ac){var _orig=_ac.prototype.createOscillator;_ac.prototype.createOscillator=function(){if(this.state==='suspended')this.resume();return _orig.call(this);}}})();\n`;
      result = result.replace('<script>', '<script>' + inject);
      fixes.push('注入 AudioContext resume');
    }
  }

  // Fix 3: If HTML has overlay buttons without click handlers, inject basic handlers
  const hasStartBtn = result.includes('id="startBtn"') || result.includes("id='startBtn'");
  const hasStartHandler = result.includes('startBtn.addEventListener') || result.includes('startBtn.onclick');
  if (hasStartBtn && !hasStartHandler) {
    const patch = `
;(function(){
  var sb=document.getElementById('startBtn');
  var rb=document.getElementById('restartBtn');
  var ss=document.getElementById('start-screen');
  var ds=document.getElementById('death-screen');
  if(sb&&ss){sb.addEventListener('click',function(){ss.style.display='none';if(typeof audioCtx!=='undefined'&&audioCtx.state==='suspended')audioCtx.resume();});}
  if(rb&&ds){rb.addEventListener('click',function(){ds.style.display='none';if(typeof initGame==='function')initGame();if(typeof audioCtx!=='undefined'&&audioCtx.state==='suspended')audioCtx.resume();});}
})();
`;
    result = result.replace('</script>', patch + '</script>');
    fixes.push('注入按钮事件绑定');
  }

  // Fix 4: JS 语法校验 + 自动修复（重复声明、未声明变量）
  const jsResult = validateAndFixHtmlJs(result);
  if (jsResult.fixesApplied.length > 0) {
    result = jsResult.html;
    fixes.push(...jsResult.fixesApplied);
  }

  if (fixes.length) console.log(`[Sandbox] 自动修复: ${fixes.join(', ')}`);
  return result;
}

/**
 * Read the HTML file from a previous version's sandbox
 */
export function readSandboxFile(version: string): string | null {
  const filePath = path.join(config.sandboxDir, version, 'index.html');
  try {
    return fs.readFileSync(filePath, 'utf-8');
  } catch {
    return null;
  }
}

/**
 * Get preview URL for a given version
 */
export function getPreviewUrl(version: string): string {
  return `/preview/${version}/index.html`;
}
