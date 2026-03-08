import React, { useState, useEffect } from 'react';
import { useStore } from '@/store';
import { Video, ArrowLeft, ArrowUp, ArrowDown, ArrowRight, Gamepad2 } from 'lucide-react';

const arrowIcons = [ArrowLeft, ArrowUp, ArrowDown, ArrowRight];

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
        {hasGenerated ? (
          <span className="text-red-500 text-[10px] font-bold flex items-center gap-1 animate-pulse">
            <Video className="w-3 h-3" /> REC
          </span>
        ) : (
          <span className="text-gray-400 text-[10px] font-bold">OFFLINE</span>
        )}
      </div>

      {/* 内容区 */}
      {!hasGenerated ? (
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
      ) : previewUrl ? (
        /* Claude 模式：iframe 渲染真实游戏 */
        <iframe
          src={previewUrl}
          className="flex-1 rounded-b-lg border-0 bg-white"
          sandbox="allow-scripts allow-same-origin"
          title="游戏预览"
        />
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
