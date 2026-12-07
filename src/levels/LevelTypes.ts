import type { Vec2, WeaponId } from '../core/types';

export const TileType = {
  EMPTY: 0,
  SOLID_GRASS: 1,       // Top surface tile (themed per world: jungle grass, cyber deck, castle stone, carrotus turf)
  SOLID_DIRT: 2,        // Deep underground / wall block (themed per world)
  SOLID_CRYSTAL: 3,     // Accent solid block (crystal, neon core, gothic brick, amber root)
  BRIDGE: 4,            // One-way platform (wooden bridge, energy grate, iron balcony, giant leaf)
  SLOPE_UP_1: 5,        // 45° ascending right (0 -> 48)
  SLOPE_DOWN_1: 6,      // 45° descending right (48 -> 0)
  SLOPE_UP_LOW: 7,      // Gentle ascending right first half (0 -> 24)
  SLOPE_UP_HIGH: 8,     // Gentle ascending right second half (24 -> 48)
  SLOPE_DOWN_HIGH: 9,   // Gentle descending right first half (48 -> 24)
  SLOPE_DOWN_LOW: 10,   // Gentle descending right second half (24 -> 0)
  SPIKES: 11,           // Hazard spikes (crystal spikes, electric coils, iron spikes, thorns)
  WATERFALL_BG: 12,     // Non-solid animated waterfall / energy stream
  CRYSTAL_DECO: 13,     // Non-solid glowing accent spire
  CONVEYOR_RIGHT: 14,   // Solid conveyor belt pushing right (World 2 Neon Metro)
  CONVEYOR_LEFT: 15,    // Solid conveyor belt pushing left (World 2 Neon Metro)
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

export const GemColor = {
  RED: 'red',
  GREEN: 'green',
  BLUE: 'blue',
} as const;
export type GemColor = (typeof GemColor)[keyof typeof GemColor];

export const PropKind = {
  SPRING_UP: 'spring_up',
  SPRING_DIAG_RIGHT: 'spring_diag_right',
  SPRING_DIAG_LEFT: 'spring_diag_left',
  BOOST_RIGHT: 'boost_right',
  BOOST_LEFT: 'boost_left',
  CHECKPOINT: 'checkpoint',
  GOAL_SIGN: 'goal_sign',
  VINE: 'vine',                     // Grabbable, climbable, swingable jungle vine / castle chain
  MAGIC_HAT: 'magic_hat',           // Purple & gold Magic Top Hat warping to secret vault / shortcut
  SPEED_TUBE: 'speed_tube',         // Transparent electric transport tube (World 2 Neon Metro)
  BOUNCY_MUSHROOM: 'bouncy_mushroom', // Giant organic springboard mushroom (World 4 Carrot Kingdom)
} as const;
export type PropKind = (typeof PropKind)[keyof typeof PropKind];

export const DecorKind = {
  CRYSTAL_CLUSTER: 'crystal_cluster',
  MOSSY_PILLAR: 'mossy_pillar',
  HANGING_VINE: 'hanging_vine',
  EXOTIC_FLOWER: 'exotic_flower',
  FOLIAGE_MASK: 'foliage_mask',     // Foreground lush ferns concealing hidden alcoves
  TORCH: 'torch',                   // Flickering medieval castle wall torch (World 3 Gothic Keep)
  NEON_PYLON: 'neon_pylon',         // Glowing cyber city light pylon (World 2 Neon Metro)
  GIANT_FLORA: 'giant_flora',       // Oversized whimsical carrot/flower stalk (World 4 Carrot Kingdom)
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
  gemColor?: GemColor;
}

export interface PropSpawn {
  kind: PropKind;
  tx: number;
  ty: number;
  id?: string;
  /** Length in tiles for interactive VINE */
  lengthTiles?: number;
  /** Destination tile coordinates for MAGIC_HAT warp */
  targetTx?: number;
  targetTy?: number;
  /** Optional floating label shown when warping through a Magic Hat */
  warpLabel?: string;
  /** Waypoints (in tile coordinates) for transparent SPEED_TUBE path */
  tubePath?: Vec2[];
  /** Custom bounce velocity for BOUNCY_MUSHROOM */
  bounceVy?: number;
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
  parTime: number;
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
