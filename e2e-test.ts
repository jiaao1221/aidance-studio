import { chromium } from 'playwright';

const BASE = 'http://localhost:5173';
const TIMEOUT = 480_000; // 8 min for generation (iteration needs 4 agents + fix rounds)

async function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  console.log('🚀 启动浏览器...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(TIMEOUT);

  // 监听 console 输出
  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`  [页面错误] ${msg.text()}`);
  });

  try {
    // ── 1. 打开首页 ──
    console.log('\n📌 Step 1: 打开首页');
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const title = await page.title();
    console.log(`  页面标题: ${title}`);

    // ── 2. 选择一个 skill ──
    console.log('\n📌 Step 2: 选择游戏 skill');
    // skill 选择器默认展开，grid 内的 skill 按钮应该可见
    // 使用文字匹配找到 skill 按钮（Tailwind 动态 class 不适合做选择器）
    const skillItems = page.locator('button').filter({ hasText: /平台跳跃|格斗|跑酷|射击|节奏|剑术|篮球|闪避|攀爬|竞速|射箭/ });
    const skillCount = await skillItems.count();
    console.log(`  找到 ${skillCount} 个 skill 按钮`);
    if (skillCount > 0) {
      const skillName = await skillItems.first().textContent();
      await skillItems.first().click();
      console.log(`  已选择 skill: ${skillName?.trim().substring(0, 20)}`);
    } else {
      console.log('  ⚠ 未找到 skill 按钮，可能 skills 还未加载');
      // 等待 skills 加载后重试
      await sleep(3000);
      const retryItems = page.locator('button').filter({ hasText: /平台跳跃|格斗|跑酷|射击|节奏|剑术|篮球|闪避|攀爬|竞速|射箭/ });
      const retryCount = await retryItems.count();
      console.log(`  重试: 找到 ${retryCount} 个 skill 按钮`);
      if (retryCount > 0) {
        await retryItems.first().click();
        console.log('  已选择第一个 skill');
      }
    }
    await sleep(1000);

    await page.screenshot({ path: '/tmp/e2e-step2.png', fullPage: true });
    console.log('  截图: /tmp/e2e-step2.png');

    // ── 3. 点击生成按钮（首次生成）──
    console.log('\n📌 Step 3: 首次生成');
    const generateBtn = page.locator('button').filter({ hasText: '生成项目' }).first();
    const btnVisible = await generateBtn.isVisible().catch(() => false);
    const btnDisabled = await generateBtn.isDisabled().catch(() => true);
    console.log(`  生成按钮: visible=${btnVisible}, disabled=${btnDisabled}`);

    if (btnVisible && !btnDisabled) {
      await generateBtn.click();
      console.log('  已点击生成按钮');
    } else {
      console.log('  ⚠ 生成按钮不可用，截图分析');
      await page.screenshot({ path: '/tmp/e2e-no-btn.png', fullPage: true });
    }

    // 等待生成完成：检查 font-mono 日志容器中是否有包含"成功"的 font-bold span
    console.log('  等待生成完成...');
    await page.waitForFunction(() => {
      // 方法1: 检查日志容器中的成功消息（font-bold span 包含"成功"）
      const container = document.querySelector('.font-mono.space-y-2');
      if (container) {
        const boldSpans = container.querySelectorAll('.font-bold');
        for (const span of boldSpans) {
          if (span.textContent?.includes('成功')) return true;
        }
      }
      // 方法2: 检查是否有游戏预览 iframe
      const iframe = document.querySelector('iframe[title="游戏预览"]');
      if (iframe && (iframe as HTMLIFrameElement).src?.includes('preview')) return true;
      // 方法3: 检查状态从 RUNNING 变回 IDLE
      const statusEl = document.querySelector('.text-xs.font-bold');
      if (statusEl?.textContent?.includes('IDLE') && document.querySelector('iframe')) return true;
      return false;
    }, { timeout: TIMEOUT });
    console.log('  ✅ 首次生成完成');

    await sleep(2000);
    await page.screenshot({ path: '/tmp/e2e-step3.png', fullPage: true });
    console.log('  截图: /tmp/e2e-step3.png');

    // ── 4. 检查预览 ──
    console.log('\n📌 Step 4: 检查预览');
    const iframe = page.locator('iframe[title="游戏预览"]').first();
    const iframeVisible = await iframe.isVisible().catch(() => false);
    const iframeSrc = await iframe.getAttribute('src').catch(() => null);
    console.log(`  预览 iframe: visible=${iframeVisible}, src=${iframeSrc}`);

    if (iframeSrc) {
      const previewPage = await browser.newPage();
      const previewUrl = iframeSrc.startsWith('http') ? iframeSrc : `${BASE}${iframeSrc}`;
      const errors: string[] = [];
      previewPage.on('pageerror', err => errors.push(err.message));

      const resp = await previewPage.goto(previewUrl, { waitUntil: 'domcontentloaded' });
      console.log(`  预览页面状态: ${resp?.status()}`);
      await sleep(3000);

      if (errors.length > 0) {
        console.log(`  ⚠ 预览页面 JS 错误 (${errors.length}个): ${errors.slice(0, 3).join('; ')}`);
      } else {
        console.log('  ✅ 预览页面无 JS 错误');
      }

      const hasCanvas = await previewPage.locator('canvas').count();
      console.log(`  Canvas 元素: ${hasCanvas > 0 ? '✅ 存在' : '❌ 缺失'}`);

      await previewPage.screenshot({ path: '/tmp/e2e-preview.png', fullPage: true });
      console.log('  预览截图: /tmp/e2e-preview.png');
      await previewPage.close();
    }

    // ── 5. 需求变更（迭代）──
    console.log('\n📌 Step 5: 需求变更迭代');
    // 迭代输入框：placeholder 包含 "输入你想让 AI 修改的内容"
    const iterInput = page.locator('textarea[placeholder*="修改"]').first();
    const iterInputVisible = await iterInput.isVisible().catch(() => false);

    if (iterInputVisible) {
      await iterInput.fill('把角色改成熊猫，背景改成赛博朋克风');
      console.log('  已输入迭代需求');

      // 点击 "开始迭代构建" 按钮
      const iterBtn = page.locator('button').filter({ hasText: '开始迭代构建' }).first();
      const iterBtnVisible = await iterBtn.isVisible().catch(() => false);
      const iterBtnDisabled = await iterBtn.isDisabled().catch(() => true);
      console.log(`  迭代按钮: visible=${iterBtnVisible}, disabled=${iterBtnDisabled}`);

      if (iterBtnVisible && !iterBtnDisabled) {
        await iterBtn.click();
        console.log('  已点击迭代按钮');
      }
    } else {
      console.log('  ⚠ 未找到迭代输入框');
      await page.screenshot({ path: '/tmp/e2e-no-input.png', fullPage: true });
    }

    // 等待迭代完成：检查"迭代成功"日志 或 iframe src 更新到 v1.1+
    console.log('  等待迭代完成...');
    await page.waitForFunction(() => {
      // 信号1: 日志中出现"迭代成功"
      const container = document.querySelector('.font-mono.space-y-2');
      if (container) {
        const boldSpans = container.querySelectorAll('.font-bold');
        for (const span of boldSpans) {
          if (span.textContent?.includes('迭代成功')) return true;
        }
      }
      // 信号2: iframe src 包含 v1.1 或更高版本
      const iframe = document.querySelector('iframe[title="游戏预览"]') as HTMLIFrameElement;
      if (iframe?.src?.match(/v1\.[1-9]/)) return true;
      return false;
    }, { timeout: TIMEOUT }).catch(() => {
      console.log('  ⚠ 迭代超时，继续检查...');
    });

    await sleep(2000);
    await page.screenshot({ path: '/tmp/e2e-step5.png', fullPage: true });
    console.log('  截图: /tmp/e2e-step5.png');

    // ── 6. 检查迭代后的预览 ──
    console.log('\n📌 Step 6: 检查迭代后预览');
    const iframe2 = page.locator('iframe[title="游戏预览"]').first();
    const iframeSrc2 = await iframe2.getAttribute('src').catch(() => null);
    console.log(`  迭代后预览 src: ${iframeSrc2}`);

    if (iframeSrc2 && iframeSrc2.includes('v1.1')) {
      console.log('  ✅ 预览已更新到 v1.1');
    } else if (iframeSrc2) {
      console.log(`  预览 URL: ${iframeSrc2}`);
    }

    // ── 7. 检查版本历史 ──
    console.log('\n📌 Step 7: 检查版本历史');
    const versionBtns = page.locator('span.font-mono.font-bold');
    const versionCount = await versionBtns.count();
    console.log(`  版本数量: ${versionCount}`);
    for (let i = 0; i < Math.min(versionCount, 5); i++) {
      const text = await versionBtns.nth(i).textContent();
      console.log(`  版本 ${i}: ${text}`);
    }

    console.log('\n✅ 端到端测试完成');

  } catch (err) {
    console.error('\n❌ 测试失败:', err instanceof Error ? err.message : err);
    await page.screenshot({ path: '/tmp/e2e-error.png', fullPage: true });
    console.log('  错误截图: /tmp/e2e-error.png');
  } finally {
    await browser.close();
  }
}

main();
