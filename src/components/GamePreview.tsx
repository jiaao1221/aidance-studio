import React, { useState, useEffect } from 'react';
import { useStore } from '@/store';
import { Video, ArrowLeft, ArrowUp, ArrowDown, ArrowRight, Gamepad2, ExternalLink } from 'lucide-react';

const arrowIcons = [ArrowLeft, ArrowUp, ArrowDown, ArrowRight];

function buildMockHtml(previewState: { bgClass: string; character: string; difficulty: string; isCyberpunk: boolean; neonScore: boolean; noteColors: string[] }): string {
  return `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<title>舞蹈节奏游戏 - Mock Preview</title>
<style>
  body { margin: 0; background: #111; display: flex; align-items: center; justify-content: center; height: 100vh; font-family: monospace; }
  .game { width: 400px; height: 600px; background: ${previewState.isCyberpunk ? 'linear-gradient(135deg,#0F0C29,#302B63,#24243E)' : 'linear-gradient(180deg,#4c1d95,#312e81)'}; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 24px; position: relative; overflow: hidden; }
  .score { color: ${previewState.neonScore ? '#06B6D4' : '#fff'}; font-size: 20px; font-weight: bold; text-shadow: ${previewState.neonScore ? '0 0 10px #06B6D4' : 'none'}; }
  .combo { color: #facc15; font-size: 24px; font-weight: bold; text-shadow: ${previewState.neonScore ? '0 0 10px #EC4899' : 'none'}; }
  .character { font-size: 80px; animation: bounce 0.8s infinite alternate; }
  @keyframes bounce { from { transform: translateY(0); } to { transform: translateY(-16px); } }
  .difficulty { color: rgba(255,255,255,0.7); font-size: 11px; background: rgba(0,0,0,0.5); padding: 2px 8px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.2); }
  .keys { display: flex; gap: 16px; }
  .key { width: 44px; height: 44px; border-radius: 50%; border: 2px solid ${previewState.isCyberpunk ? '#06B6D4' : 'rgba(255,255,255,0.6)'}; display: flex; align-items: center; justify-content: center; color: ${previewState.isCyberpunk ? '#06B6D4' : '#fff'}; font-size: 18px; box-shadow: ${previewState.isCyberpunk ? '0 0 10px rgba(6,182,212,0.5)' : 'none'}; }
  .header { width: 100%; display: flex; justify-content: space-between; align-items: flex-start; }
  ${previewState.isCyberpunk ? '.cyber-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(6,182,212,0.1) 1px,transparent 1px),linear-gradient(90deg,rgba(6,182,212,0.1) 1px,transparent 1px); background-size: 30px 30px; pointer-events: none; }' : ''}
</style>
</head>
<body>
<div class="game">
  ${previewState.isCyberpunk ? '<div class="cyber-grid"></div>' : ''}
  <div class="header">
    <div class="score" id="score">SCORE: 0</div>
    <div style="text-align:right">
      <div class="combo" id="combo">0 COMBO!</div>
      <div class="difficulty">Difficulty: ${previewState.difficulty}</div>
    </div>
  </div>
  <div class="character">${previewState.character}</div>
  <div class="keys">
    <div class="key">←</div>
    <div class="key">↑</div>
    <div class="key">↓</div>
    <div class="key">→</div>
  </div>
</div>
<script>
  let score = 0, combo = 0;
  setInterval(() => {
    score += 100; combo++;
    document.getElementById('score').textContent = 'SCORE: ' + score;
    document.getElementById('combo').textContent = combo + ' COMBO!';
  }, 1500);
  document.addEventListener('keydown', (e) => {
    if (['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.key)) {
      score += 50; combo++;
      document.getElementById('score').textContent = 'SCORE: ' + score;
      document.getElementById('combo').textContent = combo + ' COMBO!';
    }
  });
</script>
</body>
</html>`;
}

export function GamePreview() {
  const previewState = useStore((s) => s.previewState);
  const previewUrl = useStore((s) => s.previewUrl);
  const hasGenerated = useStore((s) => s.hasGenerated);
  const isRunning = useStore((s) => s.isRunning);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState('Perfect!');

  useEffect(() => {
    if (!hasGenerated || previewUrl) return;
    const interval = setInterval(() => {
      setScore((s) => s + 100);
      setCombo((c) => c + 1);
      setFeedbackText(Math.random() > 0.3 ? 'Perfect!' : 'Good!');
      setShowFeedback(true);
      setTimeout(() => setShowFeedback(false), 800);
    }, 3000);
    return () => clearInterval(interval);
  }, [hasGenerated, previewUrl]);

  const handleOpenGame = () => {
    if (previewUrl) {
      window.open(previewUrl, '_blank');
    } else if (hasGenerated) {
      const html = buildMockHtml(previewState);
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    }
  };

  return (
    <div className="p-2 flex flex-col h-full">
      {/* 标题栏 */}
      <div className="flex justify-between items-center px-3 py-1.5 bg-gray-100 dark:bg-black rounded-t-lg">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
        </div>
        <span className="text-[10px] font-mono font-bold uppercase text-gray-500 dark:text-gray-400">
          Live Preview
        </span>
        <div className="flex items-center gap-2">
          {(hasGenerated || previewUrl) && (
            <button
              onClick={handleOpenGame}
              className="flex items-center gap-1 text-[10px] font-bold text-lightcyan dark:text-darkcyan hover:opacity-80 transition-opacity"
              title="在新窗口打开游戏"
            >
              <ExternalLink className="w-3 h-3" /> 打开
            </button>
          )}
          {(hasGenerated || previewUrl) ? (
            <span className="text-red-500 text-[10px] font-bold flex items-center gap-1 animate-pulse">
              <Video className="w-3 h-3" /> REC
            </span>
          ) : (
            <span className="text-gray-400 text-[10px] font-bold">OFFLINE</span>
          )}
        </div>
      </div>

      {/* 内容区 */}
      {previewUrl ? (
        /* Claude 模式：iframe 渲染真实游戏 */
        <iframe
          src={previewUrl}
          className="flex-1 rounded-b-lg border-0 bg-white"
          allow="keyboard-map"
          title="游戏预览"
        />
      ) : !hasGenerated ? (
        <div className="flex-1 rounded-b-lg bg-gray-100 dark:bg-gray-900 flex flex-col items-center justify-center gap-4">
          <Gamepad2 className={`w-16 h-16 text-gray-400 dark:text-gray-600 ${isRunning ? 'animate-pulse' : ''}`} />
          <p className="text-gray-500 dark:text-gray-500 text-sm font-mono">
            {isRunning ? '正在生成游戏...' : '等待生成项目'}
          </p>
          {!isRunning && (
            <p className="text-gray-400 dark:text-gray-600 text-[10px] font-mono">
              点击左侧「生成项目」按钮开始
            </p>
          )}
        </div>
      ) : (
        <div
          className={`flex-1 rounded-b-lg overflow-hidden relative flex flex-col items-center justify-between p-4 bg-gray-900 ${previewState.bgClass}`}
          style={{ transition: 'all 1s ease' }}
        >
          {/* 分数 */}
        <div className="w-full flex justify-between items-start z-10 font-mono">
          <div className={`font-bold text-lg text-white ${previewState.neonScore ? 'neon-text-cyan' : ''}`}>
            SCORE: {score}
          </div>
          <div className="text-right">
            <div className={`font-bold text-xl text-yellow-400 ${previewState.neonScore ? 'neon-text-pink' : ''}`}>
              {combo} COMBO!
            </div>
            <div className="text-[10px] text-white/80 mt-1 uppercase bg-black/50 px-2 py-0.5 rounded border border-white/20 inline-block">
              Difficulty: {previewState.difficulty}
            </div>
          </div>
        </div>

        {/* 赛博网格 */}
        {previewState.isCyberpunk && <div className="cyber-grid z-0" />}

        {/* 角色 */}
        <div className="text-7xl z-10 bounce transition-all duration-1000 select-none drop-shadow-xl">
          {previewState.character}
        </div>

        {/* 反馈文字 */}
        {showFeedback && (
          <div
            className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 text-4xl font-black italic pop-in text-white ${
              previewState.neonScore ? 'neon-text-pink' : ''
            }`}
          >
            {feedbackText}
          </div>
        )}

        {/* 下落音符 */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          {[20, 40, 60, 80].map((left, i) => (
            <div
              key={i}
              className={`falling-note text-3xl opacity-90 drop-shadow-md ${previewState.noteColors[i as 0|1|2|3]}`}
              style={{ left: `${left}%`, animationDelay: `${[0, 0.5, 1, 0.2][i]}s` }}
            >
              {React.createElement(arrowIcons[i]!, { className: 'w-7 h-7' })}
            </div>
          ))}
        </div>

        {/* 底部按键 */}
        <div className="w-full flex justify-around items-end z-10 pb-2">
          {arrowIcons.map((Icon, i) => (
            <div
              key={i}
              className={`w-10 h-10 rounded-full border-2 bg-black/30 backdrop-blur-sm flex items-center justify-center transition-all ${
                previewState.isCyberpunk
                  ? 'border-lightcyan text-lightcyan dark:border-darkcyan dark:text-darkcyan shadow-[0_0_10px_rgba(69,243,255,0.5)]'
                  : 'border-white/60 text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>
          ))}
        </div>
        </div>
      )}
    </div>
  );
}
