import type { WeaponId } from '../core/types';

export const TileType = {
  EMPTY: 0,
  SOLID_GRASS: 1,       // Top lush turf + rocky soil
  SOLID_DIRT: 2,        // Deep jungle rock / crystal veins
  SOLID_CRYSTAL: 3,     // Glowing turquoise crystal solid block
  BRIDGE: 4,            // One-way wooden rope bridge
  SLOPE_UP_1: 5,        // 45° ascending right (0 -> 48)
  SLOPE_DOWN_1: 6,      // 45° descending right (48 -> 0)
  SLOPE_UP_LOW: 7,      // Gentle ascending right first half (0 -> 24)
  SLOPE_UP_HIGH: 8,     // Gentle ascending right second half (24 -> 48)
  SLOPE_DOWN_HIGH: 9,   // Gentle descending right first half (48 -> 24)
  SLOPE_DOWN_LOW: 10,   // Gentle descending right second half (24 -> 48)
  SPIKES: 11,           // Glowing crystal hazard spikes
  WATERFALL_BG: 12,     // Non-solid animated waterfall decoration
  CRYSTAL_DECO: 13,     // Non-solid glowing decorative turquoise crystal spire
} as const;
export type TileType = (typeof TileType)[keyof typeof TileType];

export const WorldThemeId = {
  CRYSTAL_JUNGLE: 'crystal_jungle',
  NEON_METRO: 'neon_metro',
  GOTHIC_KEEP: 'gothic_keep',
  CARROT_KINGDOM: 'carrot_kingdom',
} as const;
export type WorldThemeId = (typeof WorldThemeId)[keyof typeof WorldThemeId];

export const EnemyKind = {
  GRUNT: 'grunt',
  JETPACK: 'jetpack',
  TURRET: 'turret',
} as const;
export type EnemyKind = (typeof EnemyKind)[keyof typeof EnemyKind];

export const PickupKind = {
  GEM: 'gem',
  COIN: 'coin',
  CARROT: 'carrot',
  GOLDEN_CARROT: 'golden_carrot',
  AMMO_BOUNCER: 'ammo_bouncer',
  AMMO_TOASTER: 'ammo_toaster',
  AMMO_RF: 'ammo_rf',
  SHIELD: 'shield',
  BIRD_CAGE: 'bird_cage',
} as const;
export type PickupKind = (typeof PickupKind)[keyof typeof PickupKind];

export const PropKind = {
  SPRING_UP: 'spring_up',
  SPRING_DIAG_RIGHT: 'spring_diag_right',
  SPRING_DIAG_LEFT: 'spring_diag_left',
  BOOST_RIGHT: 'boost_right',
  BOOST_LEFT: 'boost_left',
  CHECKPOINT: 'checkpoint',
  GOAL_SIGN: 'goal_sign',
} as const;
export type PropKind = (typeof PropKind)[keyof typeof PropKind];

export const DecorKind = {
  CRYSTAL_CLUSTER: 'crystal_cluster',
  MOSSY_PILLAR: 'mossy_pillar',
  HANGING_VINE: 'hanging_vine',
  EXOTIC_FLOWER: 'exotic_flower',
  FOLIAGE_MASK: 'foliage_mask', // Foreground lush ferns concealing hidden alcoves (fades when player enters!)
} as const;
export type DecorKind = (typeof DecorKind)[keyof typeof DecorKind];

export const DestructibleKind = {
  CRATE: 'crate',
  MONITOR: 'monitor',
} as const;
export type DestructibleKind = (typeof DestructibleKind)[keyof typeof DestructibleKind];

export interface EnemySpawn {
  kind: EnemyKind;
  tx: number;
  ty: number;
  patrolMinTx?: number;
  patrolMaxTx?: number;
  facing?: 1 | -1;
}

export interface PickupSpawn {
  kind: PickupKind;
  tx: number;
  ty: number;
  weapon?: WeaponId;
}

export interface PropSpawn {
  kind: PropKind;
  tx: number;
  ty: number;
  id?: string;
}

export interface DecorSpawn {
  kind: DecorKind;
  tx: number;
  ty: number;
  scale?: number;
  variant?: number;
  widthTiles?: number;
  heightTiles?: number;
}

export interface DestructibleSpawn {
  kind: DestructibleKind;
  tx: number;
  ty: number;
  reward: PickupKind;
}

export interface LevelData {
  id: string;
  worldIndex: number;
  levelIndex: number;
  worldTitle: string;
  levelTitle: string;
  theme: WorldThemeId;
  width: number;  // in tiles
  height: number; // in tiles
  parTime: number; // seconds for S-rank bonus
  spawn: { tx: number; ty: number };
  tiles: Uint8Array;
  enemies: EnemySpawn[];
  pickups: PickupSpawn[];
  props: PropSpawn[];
  decor: DecorSpawn[];
  destructibles: DestructibleSpawn[];
}

export interface WorldInfo {
  id: WorldThemeId;
  index: number;
  title: string;
  subtitle: string;
  inspiration: string;
  accentColor: string;
  secondaryColor: string;
  unlocked: boolean;
  levels: {
    id: string;
    title: string;
    unlocked: boolean;
  }[];
}
