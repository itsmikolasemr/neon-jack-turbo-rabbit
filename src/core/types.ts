export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const GameScreen = {
  TITLE: 'title',
  LEVEL_SELECT: 'level_select',
  PLAYING: 'playing',
  PAUSED: 'paused',
  STAGE_CLEAR: 'stage_clear',
  GAME_OVER: 'game_over',
} as const;
export type GameScreen = (typeof GameScreen)[keyof typeof GameScreen];

export const WeaponId = {
  BLASTER: 'blaster',
  BOUNCER: 'bouncer',
  TOASTER: 'toaster',
  RF_MISSILE: 'rf_missile',
} as const;
export type WeaponId = (typeof WeaponId)[keyof typeof WeaponId];

export const WEAPON_ORDER: readonly WeaponId[] = [
  WeaponId.BLASTER,
  WeaponId.BOUNCER,
  WeaponId.TOASTER,
  WeaponId.RF_MISSILE,
];

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  cooldown: number;
  damage: number;
  speed: number;
  color: string;
  glowColor: string;
  unlimited: boolean;
  maxAmmo: number;
  startAmmo: number;
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
  fire: boolean;
  switchWeaponPressed: boolean;
  pausePressed: boolean;
  weaponSlotPressed: number | null; // 0..3
}

export interface HudState {
  hp: number;
  maxHp: number;
  shieldHits: number;
  hasBird: boolean;
  weapon: WeaponId;
  ammo: Record<WeaponId, number>;
  score: number;
  gems: number;
  totalGems: number;
  elapsedTime: number;
  speedRatio: number;
  worldTitle: string;
  levelTitle: string;
  checkpointReached: number;
}

export interface StageClearSummary {
  worldTitle: string;
  levelTitle: string;
  baseScore: number;
  gemsCollected: number;
  totalGems: number;
  gemBonus: number;
  timeSeconds: number;
  timeBonus: number;
  hpRemaining: number;
  healthBonus: number;
  totalScore: number;
  rank: 'S' | 'A' | 'B' | 'C';
}

export interface BestRecord {
  score: number;
  bestTime: number;
  rank: 'S' | 'A' | 'B' | 'C';
}
