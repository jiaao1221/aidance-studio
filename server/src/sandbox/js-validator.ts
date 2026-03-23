/**
 * JS 语法校验 + 自动修复层
 *
 * 在 Dev agent 生成的 HTML 写入 sandbox 之前，检测并修复常见 JS 问题：
 * 1. 重复的顶层 let/const 声明 → 转为赋值
 * 2. 未声明的变量 → 在顶部补 let 声明
 * 3. 不可修复的语法错误 → 返回 errors 供 fix loop 使用
 */
import vm from 'node:vm';

// ── Types ──

export interface JsValidationResult {
  html: string;           // 修复后的完整 HTML（或原样返回）
  valid: boolean;         // 修复后 JS 是否语法正确
  errors: string[];       // 剩余无法自动修复的错误
  fixesApplied: string[]; // 已自动修复的问题列表
}

interface ScriptExtract {
  js: string;
  startIdx: number;
  endIdx: number;
}

interface SyntaxResult {
  valid: boolean;
  error?: string;
  line?: number;
}

// ── 浏览器/游戏全局变量白名单 ──

const BROWSER_GLOBALS = new Set([
  // DOM
  'document', 'window', 'navigator',
  'localStorage', 'sessionStorage', 'console', 'alert', 'confirm',
  // Timers
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame',
  // Constructors
  'AudioContext', 'webkitAudioContext', 'Audio', 'Image', 'Event',
  'KeyboardEvent', 'MouseEvent', 'TouchEvent', 'CustomEvent',
  'Map', 'Set', 'WeakMap', 'WeakSet', 'Promise', 'Proxy', 'Symbol',
  'ArrayBuffer', 'DataView', 'Float32Array', 'Float64Array',
  'Int8Array', 'Int16Array', 'Int32Array', 'Uint8Array', 'Uint16Array', 'Uint32Array',
  // Math/JSON/etc
  'Math', 'JSON', 'Date', 'RegExp', 'Error', 'TypeError', 'RangeError',
  'Number', 'String', 'Boolean', 'Array', 'Object', 'Function',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'NaN', 'Infinity',
  'undefined', 'null', 'true', 'false', 'this', 'globalThis',
  // Canvas API constructors (NOT 'canvas' or 'ctx' — those are user variables)
  'CanvasRenderingContext2D', 'WebGLRenderingContext',
  'OffscreenCanvas', 'Path2D', 'ImageData',
  // Fetch/XHR
  'fetch', 'XMLHttpRequest', 'Headers', 'Request', 'Response', 'URL',
  // Performance
  'performance', 'PerformanceObserver',
  // Misc
  'atob', 'btoa', 'encodeURIComponent', 'decodeURIComponent',
  'encodeURI', 'decodeURI', 'eval',
  'MutationObserver', 'ResizeObserver', 'IntersectionObserver',
]);

// ── 内部函数 ──

/** 提取 HTML 中最后一个 <script>...</script> 的 JS 内容及位置 */
function extractScriptContent(html: string): ScriptExtract | null {
  // 找最后一个 <script> 块（游戏主逻辑通常在最后）
  let lastStart = -1;
  let lastEnd = -1;
  const openRe = /<script[^>]*>/gi;
  const closeTag = '</script>';
  let m: RegExpExecArray | null;
  while ((m = openRe.exec(html)) !== null) {
    const contentStart = m.index + m[0].length;
    const closeIdx = html.indexOf(closeTag, contentStart);
    if (closeIdx !== -1) {
      lastStart = contentStart;
      lastEnd = closeIdx;
    }
  }
  if (lastStart === -1 || lastEnd === -1) return null;
  return { js: html.substring(lastStart, lastEnd), startIdx: lastStart, endIdx: lastEnd };
}

/** 用 vm.compileFunction 检测 JS 语法错误 */
function checkSyntax(js: string): SyntaxResult {
  try {
    vm.compileFunction(js);
    return { valid: true };
  } catch (e: any) {
    const msg = e.message || 'Unknown syntax error';
    // 从 error stack 提取行号
    let line: number | undefined;
    const lineMatch = e.stack?.match(/:(\d+)\n/);
    if (lineMatch) line = parseInt(lineMatch[1], 10);
    return { valid: false, error: msg, line };
  }
}

/** 修复顶层作用域的重复 let/const 声明 → 转为赋值 */
function fixDuplicateDeclarations(js: string): { fixed: string; fixes: string[] } {
  const lines = js.split('\n');
  const seen = new Set<string>();
  const fixes: string[] = [];
  let depth = 0;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // 逐字符处理，跟踪深度，在深度 0 时检测 let/const 声明
    let j = 0;
    while (j < line.length) {
      const ch = line[j];
      if (ch === '{') { depth++; j++; continue; }
      if (ch === '}') { depth--; if (depth < 0) depth = 0; j++; continue; }

      // 只在顶层作用域处理
      if (depth > 0) { j++; continue; }

      // 检测 let/const 关键字
      const rest = line.substring(j);
      const declMatch = rest.match(/^(let|const)\s+(\w+)/);
      if (declMatch) {
        const keyword = declMatch[1];
        const varName = declMatch[2];
        if (seen.has(varName)) {
          // 替换这个 let/const 为空（变成赋值）
          line = line.substring(0, j) + rest.replace(new RegExp(`^${keyword}\\s+`), '');
          lines[i] = line;
          fixes.push(`重复声明 ${varName}: ${keyword}→赋值`);
          // 不移动 j，继续扫描同一位置（现在是变量名）
          continue;
        } else {
          seen.add(varName);
          // 处理逗号分隔的多变量：let a=1,b=2 中的 b
          const fullDecl = rest.match(new RegExp(`^${keyword}\\s+\\w+[^;\\n]*`));
          if (fullDecl) {
            const commaVars = [...fullDecl[0].matchAll(/,\s*(\w+)\s*(?:=|,|$)/g)];
            for (const cv of commaVars) {
              if (cv[1]) seen.add(cv[1]);
            }
          }
        }
      }
      j++;
    }
  }

  return { fixed: lines.join('\n'), fixes };
}

/** 启发式检测未声明变量，在 JS 顶部补 let 声明 */
function fixUndeclaredVariables(js: string): { fixed: string; fixes: string[] } {
  // 1. 收集所有声明的变量名
  const declared = new Set<string>();

  // let/const/var 声明（包括逗号分隔的多变量、同一行多个声明语句）
  // 用 matchAll 找到所有 let/const/var 声明，逐个提取变量名
  const jsLines = js.split('\n');
  let m: RegExpExecArray | null;
  for (const line of jsLines) {
    // 找到行内所有 let/const/var 声明（可能一行有多个，如 const a=1;let b=2;）
    const declRe = /\b(let|const|var)\s+/g;
    let declMatch: RegExpExecArray | null;
    while ((declMatch = declRe.exec(line)) !== null) {
      const afterKeyword = line.substring(declMatch.index + declMatch[0].length);

      // 用状态机按逗号分割（跳过括号/大括号内的逗号），到分号或行尾停止
      let parenDepth = 0, braceDepth = 0, bracketDepth = 0, segStart = 0;
      let endIdx = afterKeyword.length;
      // 找到这个声明语句的结束位置（分号，但跳过括号内的分号）
      for (let i = 0; i < afterKeyword.length; i++) {
        const ch = afterKeyword[i];
        if (ch === '(') parenDepth++;
        else if (ch === ')') parenDepth--;
        else if (ch === '{') braceDepth++;
        else if (ch === '}') braceDepth--;
        else if (ch === '[') bracketDepth++;
        else if (ch === ']') bracketDepth--;
        else if (ch === ';' && parenDepth === 0 && braceDepth === 0 && bracketDepth === 0) {
          endIdx = i;
          break;
        }
      }
      const content = afterKeyword.substring(0, endIdx);

      // 提取变量名：先取第一个变量名（一定在 content 开头）
      const firstNameMatch = content.trim().match(/^(\w+)/);
      if (firstNameMatch) declared.add(firstNameMatch[1]);

      // 处理逗号分隔的多变量（let a=1, b=2），按逗号分割提取后续变量名
      // 只在括号平衡时才分割（跨行声明不处理逗号，但第一个变量名已提取）
      let parenDepth2 = 0, braceDepth2 = 0, bracketDepth2 = 0;
      for (let i = 0; i < content.length; i++) {
        const ch = content[i];
        if (ch === '(') parenDepth2++;
        else if (ch === ')') parenDepth2--;
        else if (ch === '{') braceDepth2++;
        else if (ch === '}') braceDepth2--;
        else if (ch === '[') bracketDepth2++;
        else if (ch === ']') bracketDepth2--;
        else if (ch === ',' && parenDepth2 === 0 && braceDepth2 === 0 && bracketDepth2 === 0) {
          const seg = content.substring(i + 1).trim();
          const nameMatch = seg.match(/^(\w+)/);
          if (nameMatch) declared.add(nameMatch[1]);
        }
      }
    }
  }

  // function 声明
  const funcRe = /\bfunction\s+(\w+)/g;
  while ((m = funcRe.exec(js)) !== null) declared.add(m[1]);

  // class 声明
  const classRe = /\bclass\s+(\w+)/g;
  while ((m = classRe.exec(js)) !== null) declared.add(m[1]);

  // 函数参数
  const paramRe = /function\s*\w*\s*\(([^)]*)\)/g;
  while ((m = paramRe.exec(js)) !== null) {
    m[1].split(',').forEach(p => {
      const name = p.trim().replace(/\s*=.*/, '').replace(/\.\.\./, '');
      if (name && /^\w+$/.test(name)) declared.add(name);
    });
  }

  // 箭头函数参数 (name)=> 或 (a,b)=>
  const arrowRe = /\(([^)]*)\)\s*=>/g;
  while ((m = arrowRe.exec(js)) !== null) {
    m[1].split(',').forEach(p => {
      const name = p.trim().replace(/\s*=.*/, '').replace(/\.\.\./, '');
      if (name && /^\w+$/.test(name)) declared.add(name);
    });
  }

  // for...of/in 中的声明
  const forRe = /\bfor\s*\(\s*(?:let|const|var)\s+(\w+)/g;
  while ((m = forRe.exec(js)) !== null) declared.add(m[1]);

  // 2. 扫描使用但未声明的标识符
  // 保守策略：只检测赋值左侧（xxx = value）和独立调用（xxx(）的未声明变量
  // 排除属性访问（.xxx）、字符串内容、对象 key 等
  const undeclared = new Set<string>();

  const lines = js.split('\n');
  for (const line of lines) {
    // 跳过注释行
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue;

    // 模式1: 顶层赋值 — "identifier = value"（不是 ==, ===, !=, !==, <=, >=, =>）
    const assignRe = /(?<![.\w=!<>])([a-zA-Z_$]\w*)\s*=(?![=>])/g;
    let am: RegExpExecArray | null;
    while ((am = assignRe.exec(line)) !== null) {
      const name = am[1];
      if (name.length <= 1) continue;
      if (declared.has(name)) continue;
      if (BROWSER_GLOBALS.has(name)) continue;
      if (['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue',
           'return', 'throw', 'try', 'catch', 'finally', 'new', 'delete', 'typeof',
           'instanceof', 'in', 'of', 'void', 'yield', 'await', 'async', 'class',
           'extends', 'super', 'import', 'export', 'default', 'from', 'as',
           'let', 'const', 'var', 'function'].includes(name)) continue;
      undeclared.add(name);
    }

    // 模式2: 属性访问 — "identifier.prop"（前面不是 .）
    // 排除版本号模式如 v1.0、v2.3（标识符后跟 .数字）
    const propRe = /(?<![.\w])([a-zA-Z_$]\w*)\s*\.(?!\d)/g;
    let pm: RegExpExecArray | null;
    while ((pm = propRe.exec(line)) !== null) {
      const name = pm[1];
      if (name.length <= 1) continue;
      if (declared.has(name)) continue;
      if (BROWSER_GLOBALS.has(name)) continue;
      if (['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue',
           'return', 'throw', 'try', 'catch', 'finally', 'new', 'delete', 'typeof',
           'instanceof', 'in', 'of', 'void', 'yield', 'await', 'async', 'class',
           'extends', 'super', 'import', 'export', 'default', 'from', 'as',
           'let', 'const', 'var', 'function'].includes(name)) continue;
      undeclared.add(name);
    }
  }

  if (undeclared.size === 0) return { fixed: js, fixes: [] };

  // 3. 在 JS 顶部补声明（用 var 而非 let，避免与已有声明冲突）
  const declarations = Array.from(undeclared).map(n => `var ${n};`).join('\n');
  const fixes = Array.from(undeclared).map(n => `补充声明: var ${n}`);
  return { fixed: `${declarations}\n${js}`, fixes };
}

// ── 主入口 ──

/** 校验 HTML 中的 JS 语法，尝试自动修复，返回结果 */
export function validateAndFixHtmlJs(html: string): JsValidationResult {
  const extract = extractScriptContent(html);
  if (!extract) {
    return { html, valid: true, errors: [], fixesApplied: [] };
  }

  // 先检查原始语法
  let syntax = checkSyntax(extract.js);

  // 即使语法正确，也做预防性修复（未声明变量是运行时错误，checkSyntax 检测不到）
  let currentJs = extract.js;
  const allFixes: string[] = [];

  // 预防性：补充未声明变量
  const preUndeclResult = fixUndeclaredVariables(currentJs);
  if (preUndeclResult.fixes.length > 0) {
    currentJs = preUndeclResult.fixed;
    allFixes.push(...preUndeclResult.fixes);
  }

  if (syntax.valid) {
    if (allFixes.length === 0) {
      return { html, valid: true, errors: [], fixesApplied: [] };
    }
    // 有预防性修复，重新验证语法
    syntax = checkSyntax(currentJs);
    const fixedHtml = html.substring(0, extract.startIdx) + currentJs + html.substring(extract.endIdx);
    return { html: fixedHtml, valid: syntax.valid, errors: syntax.valid ? [] : [syntax.error || 'Unknown'], fixesApplied: allFixes };
  }

  // 有语法错误，尝试修复（最多 3 轮）

  for (let round = 0; round < 3; round++) {
    const prevJs = currentJs;

    // 尝试修复重复声明
    if (syntax.error?.includes('already been declared') || syntax.error?.includes('has already been')) {
      const dupResult = fixDuplicateDeclarations(currentJs);
      if (dupResult.fixes.length > 0) {
        currentJs = dupResult.fixed;
        allFixes.push(...dupResult.fixes);
      }
    }

    // 尝试补充未声明变量
    const undeclResult = fixUndeclaredVariables(currentJs);
    if (undeclResult.fixes.length > 0) {
      currentJs = undeclResult.fixed;
      allFixes.push(...undeclResult.fixes);
    }

    // 重新检查
    syntax = checkSyntax(currentJs);
    if (syntax.valid) break;

    // 如果这轮没有任何修复，不再继续
    if (currentJs === prevJs) break;
  }

  // 构建结果
  const fixedHtml = currentJs !== extract.js
    ? html.substring(0, extract.startIdx) + currentJs + html.substring(extract.endIdx)
    : html;

  return {
    html: fixedHtml,
    valid: syntax.valid,
    errors: syntax.valid ? [] : [syntax.error || 'Unknown JS syntax error'],
    fixesApplied: allFixes,
  };
}
