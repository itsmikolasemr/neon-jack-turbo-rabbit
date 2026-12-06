import { WeaponId } from './types';
import type { WeaponSpec } from './types';

export const TILE_SIZE = 48;
export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const PHYSICS = {
  GRAVITY: 1950,
  MAX_FALL_SPEED: 980,

  // High-speed Jazz Jackrabbit momentum tuning
  GROUND_ACCEL: 2450,
  GROUND_DECEL: 2250,
  GROUND_SKID_DECEL: 3900,
  AIR_ACCEL: 1550,
  AIR_DECEL: 380,
  MAX_RUN_SPEED: 465,
  BOOST_MAX_SPEED: 740,
  SLOPE_DOWN_ACCEL: 320,
  SLOPE_UP_DRAG: 95,
  CROUCH_FRICTION: 1200,

  // Snappy high jump + variable jump cut + forgiveness windows
  JUMP_VELOCITY: -825,
  JUMP_CUT_MULTIPLIER: 0.48,
  COYOTE_TIME: 0.095,
  JUMP_BUFFER_TIME: 0.115,

  // Springs & Launchers
  SPRING_UP_VY: -1190,
  SPRING_DIAG_VX: 660,
  SPRING_DIAG_VY: -960,
  BOOST_PAD_SPEED: 700,

  // Player Dimensions
  PLAYER_WIDTH: 28,
  PLAYER_HEIGHT: 44,
  PLAYER_CROUCH_HEIGHT: 26,

  // Combat & Damage
  INVULN_DURATION: 1.5,
  KNOCKBACK_VX: 250,
  KNOCKBACK_VY: -410,
  MAX_HP: 5,
  SHIELD_MAX_HITS: 2,
} as const;

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  [WeaponId.BLASTER]: {
    id: WeaponId.BLASTER,
    name: 'Plasma Blaster',
    shortName: 'BLASTER',
    cooldown: 0.145,
    damage: 1,
    speed: 860,
    color: '#38f8ff',
    glowColor: 'rgba(56, 248, 255, 0.85)',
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
    color: '#c8ff3d',
    glowColor: 'rgba(186, 255, 58, 0.9)',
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
    color: '#ff7b29',
    glowColor: 'rgba(255, 110, 36, 0.92)',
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
    color: '#ff3b6b',
    glowColor: 'rgba(255, 59, 107, 0.95)',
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
