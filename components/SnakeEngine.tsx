
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Point, Direction, GameStatus, LevelConfig, FoodType, FoodItem } from '../types';
import { getRetroTaunt } from '../services/geminiService';
import { FOOD_CONFIG } from '../constants';

interface SnakeEngineProps {
  level: LevelConfig;
  onGameOver?: (score: number) => void;
  externalHighScore: number;
}

interface LeaderboardEntry {
  name: string;
  score: number;
  isPlayer?: boolean;
  rank: number;
}

const FAKE_COMPETITORS = [
  { name: "NEO_SLAYER", score: 1200 },
  { name: "PIXEL_KING", score: 850 },
  { name: "RETRO_GURU", score: 600 },
  { name: "SNAKE_CHARM", score: 450 },
  { name: "ARCADE_BOT", score: 300 },
  { name: "NOOB_TUBER", score: 150 },
  { name: "ZERO_COOL", score: 50 },
];

const SnakeEngine: React.FC<SnakeEngineProps> = ({ level, onGameOver, externalHighScore }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<GameStatus>(GameStatus.IDLE);
  const statusRef = useRef<GameStatus>(GameStatus.IDLE);
  const [score, setScore] = useState(0);
  const [taunt, setTaunt] = useState("PRESS START TO GO VIRAL!");
  const [multiplier, setMultiplier] = useState(1);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  
  const snakeRef = useRef<Point[]>([{ x: 12, y: 12 }]);
  const foodRef = useRef<FoodItem>({ x: 5, y: 5, type: FoodType.FOLLOWER });
  const hazardsRef = useRef<FoodItem[]>([]);
  const directionRef = useRef<Direction>(Direction.RIGHT);
  const lastUpdateRef = useRef<number>(0);
  const lastFrenzyRef = useRef<number>(0);
  const scoreRef = useRef(0);
  const multiplierRef = useRef(1);
  const multiplierEndRef = useRef(0);
  const requestRef = useRef<number>(0);

  // Sync status to ref for the animation loop
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const cellSize = 20;
  const gridCount = level.gridSize;

  const getRandomPos = useCallback((): Point => {
    let newPos: Point;
    const isOccupied = (p: Point) => 
      snakeRef.current.some(s => s.x === p.x && s.y === p.y) || 
      level.walls.some(w => w.x === p.x && w.y === p.y) ||
      (foodRef.current.x === p.x && foodRef.current.y === p.y) ||
      hazardsRef.current.some(h => h.x === p.x && h.y === p.y);

    let attempts = 0;
    do {
      newPos = {
        x: Math.floor(Math.random() * gridCount),
        y: Math.floor(Math.random() * gridCount)
      };
      attempts++;
    } while (isOccupied(newPos) && attempts < 100);

    return newPos;
  }, [gridCount, level.walls]);

  const getRandomFood = useCallback((): FoodItem => {
    const newPos = getRandomPos();
    const rand = Math.random();
    let cumulative = 0;
    let type = FoodType.FOLLOWER;

    for (const key of Object.keys(FOOD_CONFIG) as FoodType[]) {
      cumulative += FOOD_CONFIG[key].probability;
      if (rand <= cumulative) {
        type = key;
        break;
      }
    }

    const config = FOOD_CONFIG[type] as any;
    const expiresAt = config.lifespan ? Date.now() + config.lifespan : undefined;
    
    return { ...newPos, type, expiresAt };
  }, [getRandomPos]);

  const spawnFrenzyHazards = useCallback(() => {
    if (!level.isFrenzy) return;
    
    const count = Math.floor(Math.random() * 5) + 3; // 3-8 hazards
    const newHazards: FoodItem[] = [];
    for (let i = 0; i < count; i++) {
      const pos = getRandomPos();
      newHazards.push({
        ...pos,
        type: FoodType.CONTROVERSY,
        expiresAt: Date.now() + 4000 // Last 4 seconds
      });
    }
    hazardsRef.current = [...hazardsRef.current, ...newHazards];
  }, [level.isFrenzy, getRandomPos]);

  const calculateLeaderboard = (finalScore: number) => {
    const stored = localStorage.getItem('influencer_leaderboard');
    let allScores = stored ? JSON.parse(stored) : FAKE_COMPETITORS;
    
    const playerEntry = { name: "YOU", score: finalScore, isPlayer: true };
    allScores.push(playerEntry);
    allScores.sort((a: any, b: any) => b.score - a.score);
    
    const ranked = allScores.map((entry: any, index: number) => ({
      ...entry,
      rank: index + 1
    }));
    
    localStorage.setItem('influencer_leaderboard', JSON.stringify(ranked.slice(0, 50).map((e: any) => ({ name: e.name, score: e.score }))));

    const pIndex = ranked.findIndex((e: any) => e.isPlayer && e.score === finalScore);
    let start = pIndex - 1;
    if (start < 0) start = 0;
    if (start + 3 > ranked.length) start = Math.max(0, ranked.length - 3);
    
    setLeaderboard(ranked.slice(start, start + 3));
  };

  const drawFood = (ctx: CanvasRenderingContext2D, item: FoodItem) => {
    const config = FOOD_CONFIG[item.type];
    const x = item.x * cellSize;
    const y = item.y * cellSize;
    const center = cellSize / 2;

    if (item.type === FoodType.CONTROVERSY) {
      ctx.globalAlpha = Math.sin(Date.now() / 50) > 0 ? 1.0 : 0.4;
    }

    ctx.fillStyle = config.color;
    ctx.shadowBlur = (item.type === FoodType.BRAND_DEAL || item.type === FoodType.CONTROVERSY) ? 10 : 0;
    ctx.shadowColor = config.color;

    const sizeMod = (item.type === FoodType.BRAND_DEAL) ? Math.sin(Date.now() / 100) * 2 : 0;

    if (item.type === FoodType.FOLLOWER) {
      const thickness = 4; const length = 12;
      ctx.fillRect(x + center - thickness / 2, y + center - length / 2, thickness, length);
      ctx.fillRect(x + center - length / 2, y + center - thickness / 2, length, thickness);
    } else if (item.type === FoodType.ENGAGEMENT) {
      const hX = x + center; const hY = y + center + 2; const hSize = 10;
      ctx.beginPath(); ctx.moveTo(hX, hY);
      ctx.bezierCurveTo(hX - hSize / 2, hY - hSize / 2, hX - hSize, hY + hSize / 3, hX, hY + hSize);
      ctx.bezierCurveTo(hX + hSize, hY + hSize / 3, hX + hSize / 2, hY - hSize / 2, hX, hY);
      ctx.fill();
    } else if (item.type === FoodType.BRAND_DEAL) {
      ctx.font = `${14 + sizeMod}px 'Press Start 2P'`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('$', x + center, y + center);
    } else if (item.type === FoodType.CONTROVERSY) {
      ctx.beginPath(); ctx.arc(x + center, y + center, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.fillRect(x + center - 4, y + center - 3, 2, 2); ctx.fillRect(x + center + 2, y + center - 3, 2, 2);
      ctx.beginPath(); ctx.arc(x + center, y + center + 5, 4, Math.PI, 0); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.stroke();
    }

    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= gridCount; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0); ctx.lineTo(i * cellSize, canvas.height); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize); ctx.lineTo(canvas.width, i * cellSize); ctx.stroke();
    }

    ctx.fillStyle = '#444';
    level.walls.forEach(w => {
      ctx.fillRect(w.x * cellSize + 1, w.y * cellSize + 1, cellSize - 2, cellSize - 2);
    });

    drawFood(ctx, foodRef.current);
    hazardsRef.current.forEach(h => drawFood(ctx, h));

    snakeRef.current.forEach((p, i) => {
      const sx = p.x * cellSize;
      const sy = p.y * cellSize;

      if (i === 0) {
        ctx.fillStyle = multiplierRef.current > 1 ? '#ff00ff' : '#00ff41';
        ctx.fillRect(sx + 3, sy + 3, 14, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 1, sy + 6, 3, 8); 
        ctx.fillRect(sx + 16, sy + 6, 3, 8); 
        ctx.fillRect(sx + 4, sy + 2, 12, 2); 
        ctx.fillStyle = '#000';
        ctx.fillRect(sx + 6, sy + 8, 2, 2);
        ctx.fillRect(sx + 12, sy + 8, 2, 2);
      } else {
        ctx.fillStyle = '#008f11';
        ctx.fillRect(sx + 7, sy + 3, 6, 6);
        ctx.fillRect(sx + 4, sy + 10, 12, 6);
        ctx.fillRect(sx + 6, sy + 16, 3, 3);
        ctx.fillRect(sx + 11, sy + 16, 3, 3);
      }
    });
  }, [level.walls, gridCount]);

  const update = useCallback((time: number) => {
    if (statusRef.current !== GameStatus.PLAYING) return;

    // Frenzy Spawning
    if (level.isFrenzy && time - lastFrenzyRef.current > 3000) { // Every 3 seconds
      if (Math.random() < (level.frenzyChance || 0.5)) {
        spawnFrenzyHazards();
      }
      lastFrenzyRef.current = time;
    }

    // Clean up expired items
    if (foodRef.current.expiresAt && Date.now() > foodRef.current.expiresAt) {
      foodRef.current = getRandomFood();
    }
    hazardsRef.current = hazardsRef.current.filter(h => !h.expiresAt || Date.now() < h.expiresAt);

    if (multiplierRef.current > 1 && time > multiplierEndRef.current) {
      multiplierRef.current = 1;
      setMultiplier(1);
    }

    if (time - lastUpdateRef.current < level.initialSpeed) {
      requestRef.current = requestAnimationFrame(update);
      return;
    }
    lastUpdateRef.current = time;

    const head = { ...snakeRef.current[0] };
    switch (directionRef.current) {
      case Direction.UP: head.y -= 1; break;
      case Direction.DOWN: head.y += 1; break;
      case Direction.LEFT: head.x -= 1; break;
      case Direction.RIGHT: head.x += 1; break;
    }

    const checkCollision = (head: Point) => {
      if (head.x < 0 || head.x >= gridCount || head.y < 0 || head.y >= gridCount) return true;
      if (level.walls.some(w => w.x === head.x && w.y === head.y)) return true;
      if (snakeRef.current.some((s, i) => i !== 0 && s.x === head.x && s.y === head.y)) return true;
      return false;
    };

    if (checkCollision(head)) {
      setStatus(GameStatus.GAME_OVER);
      statusRef.current = GameStatus.GAME_OVER;
      const finalScore = scoreRef.current;
      calculateLeaderboard(finalScore);
      getRetroTaunt(finalScore).then(setTaunt);
      if (onGameOver) onGameOver(finalScore);
      return;
    }

    const newSnake = [head, ...snakeRef.current];

    // Check food collection
    let ate = false;
    if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
      const config = FOOD_CONFIG[foodRef.current.type];
      const pointsToAdd = config.points * (config.points > 0 ? multiplierRef.current : 1);
      scoreRef.current = Math.max(0, scoreRef.current + pointsToAdd);
      setScore(scoreRef.current);

      if (foodRef.current.type === FoodType.BRAND_DEAL) {
        multiplierRef.current = 2;
        multiplierEndRef.current = time + FOOD_CONFIG[FoodType.BRAND_DEAL].multiplierDuration;
        setMultiplier(2);
      }

      if (config.growth > 0) ate = true;
      foodRef.current = getRandomFood();
    }

    // Check hazards collection
    const hazardIndex = hazardsRef.current.findIndex(h => h.x === head.x && h.y === head.y);
    if (hazardIndex !== -1) {
      const hazard = hazardsRef.current[hazardIndex];
      const config = FOOD_CONFIG[hazard.type];
      scoreRef.current = Math.max(0, scoreRef.current + config.points);
      setScore(scoreRef.current);
      hazardsRef.current.splice(hazardIndex, 1);
      // No growth from hazards
    }

    if (!ate) {
      newSnake.pop();
    }

    snakeRef.current = newSnake;
    draw();
    requestRef.current = requestAnimationFrame(update);
  }, [level, getRandomFood, spawnFrenzyHazards, onGameOver, gridCount, draw]);

  const resetGame = useCallback(() => {
    snakeRef.current = [{ x: 12, y: 12 }];
    foodRef.current = getRandomFood();
    hazardsRef.current = [];
    directionRef.current = Direction.RIGHT;
    scoreRef.current = 0;
    multiplierRef.current = 1;
    multiplierEndRef.current = 0;
    lastFrenzyRef.current = 0;
    setScore(0);
    setMultiplier(1);
    setTaunt("GET VIRAL!");
    setStatus(GameStatus.PLAYING);
    statusRef.current = GameStatus.PLAYING;
  }, [getRandomFood]);

  const togglePause = useCallback(() => {
    setStatus(prev => {
      const next = prev === GameStatus.PLAYING ? GameStatus.PAUSED : (prev === GameStatus.PAUSED ? GameStatus.PLAYING : prev);
      statusRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
        return;
      }
      
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        if (directionRef.current !== Direction.DOWN) directionRef.current = Direction.UP;
      } else if (key === 'arrowdown' || key === 's') {
        if (directionRef.current !== Direction.UP) directionRef.current = Direction.DOWN;
      } else if (key === 'arrowleft' || key === 'a') {
        if (directionRef.current !== Direction.RIGHT) directionRef.current = Direction.LEFT;
      } else if (key === 'arrowright' || key === 'd') {
        if (directionRef.current !== Direction.LEFT) directionRef.current = Direction.RIGHT;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePause]);

  useEffect(() => {
    if (status === GameStatus.PLAYING) {
      requestRef.current = requestAnimationFrame(update);
      return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
      };
    } else {
      draw();
    }
  }, [status, update, draw]);

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex flex-col w-full max-w-[500px] px-4">
        <div className="flex justify-between items-end mb-4">
          <div className="flex flex-col gap-2">
            <div className="text-[#00ff41] text-[8px] pixel-text">
              REACH: {score.toString().padStart(6, '0')}
            </div>
            <div className="text-gray-600 text-[6px] pixel-text">
              PEAK: {externalHighScore.toString().padStart(6, '0')}
            </div>
          </div>
          <div className="text-yellow-400 text-[8px] pixel-text text-right">{level.name.toUpperCase()}</div>
        </div>

        <div className="grid grid-cols-2 gap-y-2 text-[6px] opacity-80 mb-6 pixel-text justify-items-center">
          <div className="flex items-center gap-2" style={{color: FOOD_CONFIG[FoodType.FOLLOWER].color}}>
            <span className="w-2 h-2 bg-[#00d2ff]"></span> +FOLLOWER
          </div>
          <div className="flex items-center gap-2" style={{color: FOOD_CONFIG[FoodType.ENGAGEMENT].color}}>
            <span className="w-2 h-2 bg-[#ffcc00]"></span> +ENGAGEMENT
          </div>
          <div className="flex items-center gap-2" style={{color: FOOD_CONFIG[FoodType.BRAND_DEAL].color}}>
            <span className="w-2 h-2 bg-[#ff00ff]"></span> $BRAND DEAL
          </div>
          <div className="flex items-center gap-2 animate-pulse" style={{color: FOOD_CONFIG[FoodType.CONTROVERSY].color}}>
            <span className="w-2 h-2 bg-[#ff3300]"></span> CONTROVERSY
          </div>
        </div>
      </div>

      <div 
        className="relative retro-border bg-black overflow-hidden"
        style={{ width: gridCount * cellSize, height: gridCount * cellSize }}
      >
        <canvas 
          ref={canvasRef}
          width={gridCount * cellSize}
          height={gridCount * cellSize}
          className="block"
        />

        {status === GameStatus.PLAYING && multiplier > 1 && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 pointer-events-none">
            <div className="text-pink-500 text-[8px] pixel-text animate-retro-flash bg-black/80 px-4 py-2 border-2 border-pink-500 shadow-[0_0_15px_#ff00ff]">
              VIRAL MOMENT! 2X GAINS
            </div>
          </div>
        )}

        {status === GameStatus.PAUSED && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-center p-6 z-20">
            <h2 className="text-xl mb-4 pixel-text text-white animate-pulse">PAUSED</h2>
            <p className="text-[7px] text-gray-400 pixel-text">PRESS 'SPACE' TO RESUME</p>
          </div>
        )}

        {(status === GameStatus.IDLE || status === GameStatus.GAME_OVER) && (
          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center text-center p-8 z-20">
            <h2 className={`text-lg mb-4 pixel-text leading-relaxed ${status === GameStatus.GAME_OVER ? 'text-yellow-400' : 'text-[#00ff41]'}`}>
              {status === GameStatus.GAME_OVER ? 'CHANNEL STATS' : 'GO VIRAL'}
            </h2>
            
            {status === GameStatus.GAME_OVER && (
              <div className="w-full mb-8">
                <div className="text-[#00ff41] text-[10px] mb-6 pixel-text">FINAL REACH: {score}</div>
                
                <div className="bg-[#111] border-2 border-gray-800 p-4 w-full">
                  <div className="text-[6px] text-gray-500 mb-4 pixel-text">TOP CREATORS</div>
                  <div className="flex flex-col gap-3">
                    {leaderboard.map((entry, i) => (
                      <div key={i} className={`flex justify-between text-[6px] pixel-text ${entry.isPlayer ? 'text-[#00ff41] animate-pulse' : 'text-gray-400'}`}>
                        <span>#{entry.rank} {entry.name}</span>
                        <span>{entry.score}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <p className="text-[7px] text-white/80 mb-8 leading-loose max-w-[280px] pixel-text">
              {taunt}
            </p>
            
            <button 
              onClick={resetGame}
              className="px-8 py-4 bg-[#00ff41] text-black hover:bg-[#00cc33] active:translate-y-1 transition-all pixel-text text-[10px] border-b-4 border-green-900"
            >
              {status === GameStatus.GAME_OVER ? 'GO AGAIN' : 'START STREAM'}
            </button>
          </div>
        )}
      </div>

      <div className="text-[7px] text-gray-600 max-w-[400px] text-center leading-relaxed pixel-text">
        {status === GameStatus.PLAYING 
          ? "WASD TO MOVE // SPACE TO PAUSE" 
          : "COLLECT FOLLOWERS // AVOID THE DRAMA"}
      </div>
    </div>
  );
};

export default SnakeEngine;
