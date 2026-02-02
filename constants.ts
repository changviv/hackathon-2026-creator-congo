
import { LevelConfig, FoodType } from './types';

export const GRID_SIZE = 25;
export const INITIAL_SPEED = 120; // ms

export const FOOD_CONFIG = {
  [FoodType.FOLLOWER]: { points: 10, growth: 1, probability: 0.65, color: '#00d2ff' },
  [FoodType.ENGAGEMENT]: { points: 20, growth: 1, probability: 0.25, color: '#ffcc00' },
  [FoodType.BRAND_DEAL]: { points: 50, growth: 0, probability: 0.05, color: '#ff00ff', lifespan: 5000, multiplierDuration: 10000 },
  [FoodType.CONTROVERSY]: { points: -30, growth: 0, probability: 0.05, color: '#ff3300', lifespan: 5000 }
};

export const DEFAULT_LEVELS: LevelConfig[] = [
  {
    id: 'classic',
    name: 'The Gamer',
    walls: [],
    gridSize: GRID_SIZE,
    initialSpeed: INITIAL_SPEED
  },
  {
    id: 'prison',
    name: 'The Travel',
    walls: [
      ...Array.from({ length: 15 }, (_, i) => ({ x: 5, y: 5 + i })),
      ...Array.from({ length: 15 }, (_, i) => ({ x: 19, y: 5 + i })),
    ],
    gridSize: GRID_SIZE,
    initialSpeed: INITIAL_SPEED
  },
  {
    id: 'maze',
    name: 'The Beauty',
    walls: [
       ...Array.from({ length: 10 }, (_, i) => ({ x: 7 + i, y: 12 })),
       ...Array.from({ length: 10 }, (_, i) => ({ x: 12, y: 7 + i })),
    ],
    gridSize: GRID_SIZE,
    initialSpeed: INITIAL_SPEED
  },
  {
    id: 'frenzy',
    name: 'Cancel Culture',
    walls: [],
    gridSize: GRID_SIZE,
    initialSpeed: 100,
    isFrenzy: true,
    frenzyChance: 0.8
  }
];
