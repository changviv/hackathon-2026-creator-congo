
export type Point = {
  x: number;
  y: number;
};

export enum FoodType {
  FOLLOWER = 'FOLLOWER',
  ENGAGEMENT = 'ENGAGEMENT',
  BRAND_DEAL = 'BRAND_DEAL',
  CONTROVERSY = 'CONTROVERSY'
}

export interface FoodItem extends Point {
  type: FoodType;
  expiresAt?: number;
}

export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT'
}

export enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  PAUSED = 'PAUSED'
}

export interface LevelConfig {
  id: string;
  name: string;
  walls: Point[];
  gridSize: number;
  initialSpeed: number;
  isFrenzy?: boolean;
  frenzyChance?: number; // 0 to 1
}
