import { WeaponId } from './types';
import type { WeaponSpec } from './types';
import { JUMP_CONFIG, MOVEMENT_CONFIG, TIMESTEP_CONFIG } from './physicsConfig';

export const TILE_SIZE = 48;
export const FIXED_DT = TIMESTEP_CONFIG.FIXED_DT;
export const MAX_FRAME_DT = TIMESTEP_CONFIG.MAX_FRAME_DT;

export const PHYSICS = {
  ...MOVEMENT_CONFIG,
  ...JUMP_CONFIG,

  // Player Dimensions
  PLAYER_WIDTH: 28,
  PLAYER_HEIGHT: 44,
  PLAYER_CROUCH_HEIGHT: 26,

  // Combat & Damage
  INVULN_DURATION: 1.5,
  KNOCKBACK_VX: 210,
  KNOCKBACK_VY: -380,
  MAX_HP: 5,
  SHIELD_MAX_HITS: 2,
} as const;

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  [WeaponId.BLASTER]: {
    id: WeaponId.BLASTER,
    name: 'LFG-2000 Blaster',
    shortName: 'BLASTER',
    cooldown: 0.145,
    damage: 1,
    speed: 860,
    color: '#63f8ff',
    glowColor: 'rgba(99, 248, 255, 0.88)',
    unlimited: true,
    maxAmmo: 999,
    startAmmo: 999,
  },
  [WeaponId.BOUNCER]: {
    id: WeaponId.BOUNCER,
    name: 'Hyper Bouncer',
    shortName: 'BOUNCER',
    cooldown: 0.21,
    damage: 2,
    speed: 620,
    color: '#2ca8ff',
    glowColor: 'rgba(44, 168, 255, 0.95)',
    unlimited: false,
    maxAmmo: 99,
    startAmmo: 25,
  },
  [WeaponId.TOASTER]: {
    id: WeaponId.TOASTER,
    name: 'Plasma Toaster',
    shortName: 'TOASTER',
    cooldown: 0.075,
    damage: 1.15,
    speed: 470,
    color: '#ff7828',
    glowColor: 'rgba(255, 118, 36, 0.92)',
    unlimited: false,
    maxAmmo: 99,
    startAmmo: 30,
  },
  [WeaponId.RF_MISSILE]: {
    id: WeaponId.RF_MISSILE,
    name: 'RF Twin Missiles',
    shortName: 'RF MISSILES',
    cooldown: 0.36,
    damage: 3,
    speed: 710,
    color: '#ff3858',
    glowColor: 'rgba(255, 56, 88, 0.95)',
    unlimited: false,
    maxAmmo: 60,
    startAmmo: 14,
  },
};

export const SCORE_VALUES = {
  GEM: 100,
  COIN: 50,
  CARROT: 150,
  GOLDEN_CARROT: 500,
  AMMO: 100,
  SHIELD: 300,
  BIRD: 500,
  ENEMY_GRUNT: 200,
  ENEMY_JETPACK: 350,
  ENEMY_TURRET: 300,
  CHECKPOINT: 250,
} as const;
