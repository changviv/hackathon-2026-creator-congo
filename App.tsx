
import React, { useState, useEffect } from 'react';
import SnakeEngine from './components/SnakeEngine';
import { LevelConfig } from './types';
import { DEFAULT_LEVELS } from './constants';

type AppView = 'SELECTION' | 'GAME';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('SELECTION');
  const [currentLevel, setCurrentLevel] = useState<LevelConfig>(DEFAULT_LEVELS[0]);
  const [highScore, setHighScore] = useState(0);

  // Load high score from LocalStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('retro_snake_highscore');
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
  }, []);

  const handleLevelSelect = (level: LevelConfig) => {
    setCurrentLevel(level);
    setView('GAME');
  };

  const handleGameOver = (score: number) => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('retro_snake_highscore', score.toString());
    }
  };

  const handleBackToMenu = () => {
    setView('SELECTION');
  };

  return (
    <div className="min-h-screen text-white flex flex-col items-center justify-center p-6 bg-[#0a0a0a]">
      {view === 'SELECTION' ? (
        <div className="w-full max-w-lg flex flex-col gap-10 items-center animate-in fade-in duration-500">
          <div className="retro-border bg-[#111] p-10 w-full text-center shadow-[0_0_30px_rgba(0,255,65,0.1)]">
            <h1 className="text-2xl md:text-4xl text-[#00ff41] mb-2 pixel-text leading-tight drop-shadow-[0_0_10px_#00ff41]">
              INFLUENCER SNAKE
            </h1>
            <p className="text-[8px] text-gray-500 mb-12 pixel-text">CREATOR EDITION v1.0</p>
            
            <div className="space-y-8">
              <h3 className="text-xs text-yellow-400 pixel-text animate-pulse">SELECT CHANNEL TO STREAM</h3>
              <div className="flex flex-col gap-4">
                {DEFAULT_LEVELS.map(lvl => (
                  <button
                    key={lvl.id}
                    onClick={() => handleLevelSelect(lvl)}
                    className="group relative w-full text-center p-6 text-[10px] border-4 border-gray-800 text-gray-400 pixel-text transition-all duration-300 hover:border-[#00ff41] hover:text-[#00ff41] hover:bg-[#00ff41]/5 active:translate-y-1"
                  >
                    <span className="relative z-10">{lvl.name}</span>
                    <div className="absolute inset-0 bg-[#00ff41]/0 group-hover:bg-[#00ff41]/5 transition-colors"></div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-gray-800 flex justify-between items-center">
              <div className="text-left">
                <div className="text-[8px] text-gray-500 pixel-text mb-2">ALL-TIME PEAK</div>
                <div className="text-[#00ff41] text-lg pixel-text tracking-widest">
                  {highScore.toString().padStart(6, '0')}
                </div>
              </div>
              <div className="text-right opacity-50">
                <div className="text-[6px] text-gray-400 pixel-text">INSERT COIN</div>
                <div className="text-[6px] text-gray-400 pixel-text">© 2025 PIXELCORP</div>
              </div>
            </div>
          </div>
          
          <div className="text-[8px] text-gray-600 pixel-text animate-bounce">
            CHOOSE A NICHE AND START YOUR CAREER
          </div>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center animate-in zoom-in-95 duration-300">
          <div className="mb-6 w-full max-w-[500px] flex justify-between items-center px-4">
            <button 
              onClick={handleBackToMenu}
              className="text-[8px] text-gray-500 hover:text-white pixel-text flex items-center gap-2 group transition-colors"
            >
              <span className="group-hover:-translate-x-1 transition-transform">{"<"}</span> BACK TO STUDIO
            </button>
          </div>

          <SnakeEngine 
            key={currentLevel.id} 
            level={currentLevel} 
            onGameOver={handleGameOver}
            externalHighScore={highScore}
          />
        </div>
      )}
    </div>
  );
};

export default App;
