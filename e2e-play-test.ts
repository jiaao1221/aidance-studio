import { chromium } from 'playwright';

const PREVIEW_URL = 'http://localhost:3001/preview/v1.1/index.html';

async function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  console.log('🎮 打开 v1.1 游戏页面进行可玩性测试...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);

  const jsErrors: string[] = [];
  const consoleLogs: string[] = [];
  page.on('pageerror', err => jsErrors.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') consoleLogs.push(msg.text());
  });

  try {
    // ── 1. 加载游戏页面 ──
    console.log('\n📌 Step 1: 加载游戏页面');
    const resp = await page.goto(PREVIEW_URL, { waitUntil: 'domcontentloaded' });
    console.log(`  HTTP 状态: ${resp?.status()}`);
    await sleep(1000);

    // 检查 canvas 是否存在
    const canvasCount = await page.locator('canvas').count();
    console.log(`  Canvas 元素: ${canvasCount > 0 ? '✅ 存在' : '❌ 缺失'}`);

    // 检查 canvas 尺寸
    const canvasSize = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      return c ? { w: c.width, h: c.height } : null;
    });
    console.log(`  Canvas 尺寸: ${canvasSize ? `${canvasSize.w}x${canvasSize.h}` : '无法获取'}`);

    await page.screenshot({ path: '/tmp/e2e-play-menu.png' });
    console.log('  截图(菜单): /tmp/e2e-play-menu.png');

    // ── 2. 检查菜单画面是否有内容渲染 ──
    console.log('\n📌 Step 2: 检查菜单画面渲染');
    const menuPixels = await page.evaluate(() => {
      const c = document.querySelector('canvas') as HTMLCanvasElement;
      if (!c) return { total: 0, nonBlack: 0 };
      const ctx = c.getContext('2d');
      if (!ctx) return { total: 0, nonBlack: 0 };
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let nonBlack = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i]! > 20 || data[i+1]! > 20 || data[i+2]! > 20) nonBlack++;
      }
      return { total: data.length / 4, nonBlack };
    });
    const renderPct = ((menuPixels.nonBlack / menuPixels.total) * 100).toFixed(1);
    console.log(`  非黑色像素: ${menuPixels.nonBlack}/${menuPixels.total} (${renderPct}%)`);
    console.log(`  菜单渲染: ${menuPixels.nonBlack > 1000 ? '✅ 有内容' : '⚠ 可能空白'}`);

    // ── 3. 点击/按键开始游戏 ──
    console.log('\n📌 Step 3: 开始游戏');
    // 先点击 canvas 激活焦点（AudioContext 需要用户交互）
    await page.click('canvas');
    await sleep(300);
    // 按 Enter 或 Space 开始
    await page.keyboard.press('Enter');
    await sleep(500);
    await page.keyboard.press('Space');
    await sleep(1000);

    // 检查游戏状态是否变化
    const afterStart = await page.evaluate(() => {
      // 尝试读取全局 state 变量
      return (window as any).state || (window as any).gameState || 'unknown';
    });
    console.log(`  游戏状态: ${afterStart}`);

    await page.screenshot({ path: '/tmp/e2e-play-start.png' });
    console.log('  截图(开始后): /tmp/e2e-play-start.png');

    // ── 4. 模拟玩家操作 3 秒 ──
    console.log('\n📌 Step 4: 模拟玩家操作');
    // 按住右移 + 间歇跳跃
    await page.keyboard.down('ArrowRight');
    for (let i = 0; i < 6; i++) {
      await sleep(500);
      await page.keyboard.press('Space');
      if (i === 2) {
        await page.keyboard.up('ArrowRight');
        await page.keyboard.down('ArrowLeft');
      }
      if (i === 4) {
        await page.keyboard.up('ArrowLeft');
        await page.keyboard.down('ArrowRight');
      }
    }
    await page.keyboard.up('ArrowRight');

    await page.screenshot({ path: '/tmp/e2e-play-action.png' });
    console.log('  截图(操作中): /tmp/e2e-play-action.png');

    // ── 5. 检查游戏画面是否在更新 ──
    console.log('\n📌 Step 5: 检查画面更新');
    const frame1 = await page.evaluate(() => {
      const c = document.querySelector('canvas') as HTMLCanvasElement;
      if (!c) return '';
      const ctx = c.getContext('2d');
      if (!ctx) return '';
      const d = ctx.getImageData(100, 100, 50, 50).data;
      return Array.from(d.slice(0, 40)).join(',');
    });
    await sleep(200);
    const frame2 = await page.evaluate(() => {
      const c = document.querySelector('canvas') as HTMLCanvasElement;
      if (!c) return '';
      const ctx = c.getContext('2d');
      if (!ctx) return '';
      const d = ctx.getImageData(100, 100, 50, 50).data;
      return Array.from(d.slice(0, 40)).join(',');
    });
    const framesChanged = frame1 !== frame2;
    console.log(`  画面动态更新: ${framesChanged ? '✅ 是（游戏循环运行中）' : '⚠ 否（可能卡住）'}`);

    // ── 6. 检查分数是否变化 ──
    console.log('\n📌 Step 6: 检查游戏数据');
    const gameData = await page.evaluate(() => {
      return {
        score: (window as any).score,
        lives: (window as any).lives,
        state: (window as any).state || (window as any).gameState,
        gameFrame: (window as any).gameFrame,
      };
    });
    console.log(`  分数: ${gameData.score}`);
    console.log(`  生命: ${gameData.lives}`);
    console.log(`  状态: ${gameData.state}`);
    console.log(`  帧数: ${gameData.gameFrame}`);
    console.log(`  游戏循环: ${gameData.gameFrame > 0 ? '✅ 正在运行' : '⚠ 未启动'}`);

    // ── 7. 汇总 ──
    console.log('\n═══════════════════════════════════');
    console.log('📊 可玩性测试结果:');
    console.log(`  JS 错误: ${jsErrors.length === 0 ? '✅ 无' : `❌ ${jsErrors.length} 个`}`);
    if (jsErrors.length > 0) {
      jsErrors.slice(0, 5).forEach(e => console.log(`    - ${e.substring(0, 120)}`));
    }
    console.log(`  Canvas 渲染: ${menuPixels.nonBlack > 1000 ? '✅' : '❌'}`);
    console.log(`  画面动态更新: ${framesChanged ? '✅' : '❌'}`);
    console.log(`  游戏循环: ${gameData.gameFrame > 0 ? '✅' : '❌'}`);

    const passed = jsErrors.length === 0 && menuPixels.nonBlack > 1000 && gameData.gameFrame > 0;
    console.log(`\n  ${passed ? '✅ 游戏可正常运行！' : '⚠ 存在问题，需要检查'}`);
    console.log('═══════════════════════════════════');

  } catch (err) {
    console.error('\n❌ 测试失败:', err instanceof Error ? err.message : err);
    await page.screenshot({ path: '/tmp/e2e-play-error.png' });
  } finally {
    await browser.close();
  }
}

main();
