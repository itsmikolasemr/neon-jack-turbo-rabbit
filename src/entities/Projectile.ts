import { WeaponId } from '../core/types';
import { getImpactNormal, isSolidPoint } from '../physics/TilePhysics';
import type { LevelData } from '../levels/LevelTypes';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';

export const ProjectileKind = {
  BLASTER: 'blaster',
  BOUNCER: 'bouncer',
  TOASTER: 'toaster',
  RF_MISSILE: 'rf_missile',
  BIRD_BOLT: 'bird_bolt',
  ENEMY_BOLT: 'enemy_bolt',
} as const;
export type ProjectileKind = (typeof ProjectileKind)[keyof typeof ProjectileKind];

export interface Projectile {
  id: number;
  kind: ProjectileKind;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  bouncesLeft: number;
  color: string;
  glowColor: string;
  pierce: boolean;
  hitIds: Set<number>;
  wavePhase: number;
  baseSpeed: number;
  splashRadius: number;
  age: number;
}

let nextProjectileId = 1;

export function spawnPlayerWeaponProjectiles(
  weapon: WeaponId,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  playerVx: number
): Projectile[] {
  const created: Projectile[] = [];
  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  // Inherit modest horizontal momentum so high-speed shots always outpace Jack cleanly
  const carryVx = Math.abs(ny) < 0.5 ? playerVx * 0.28 : playerVx * 0.12;

  switch (weapon) {
    case WeaponId.BLASTER: {
      const speed = 880;
      created.push({
        id: nextProjectileId++,
        kind: ProjectileKind.BLASTER,
        fromPlayer: true,
        x,
        y,
        vx: nx * speed + carryVx,
        vy: ny * speed,
        radius: 6,
        damage: 1,
        life: 0.72,
        maxLife: 0.72,
        bouncesLeft: 0,
        color: '#4bf8ff',
        glowColor: 'rgba(56, 248, 255, 0.9)',
        pierce: false,
        hitIds: new Set(),
        wavePhase: 0,
        baseSpeed: speed,
        splashRadius: 0,
        age: 0,
      });
      break;
    }

    case WeaponId.BOUNCER: {
      const speed = 640;
      created.push({
        id: nextProjectileId++,
        kind: ProjectileKind.BOUNCER,
        fromPlayer: true,
        x,
        y,
        vx: nx * speed + carryVx * 0.7,
        vy: ny * speed - (Math.abs(ny) < 0.2 ? 95 : 0),
        radius: 8,
        damage: 2,
        life: 1.85,
        maxLife: 1.85,
        bouncesLeft: 4,
        color: '#2ca8ff',
        glowColor: 'rgba(44, 168, 255, 0.95)',
        pierce: false,
        hitIds: new Set(),
        wavePhase: 0,
        baseSpeed: speed,
        splashRadius: 0,
        age: 0,
      });
      break;
    }

    case WeaponId.TOASTER: {
      const speed = 470;
      const spread = (Math.random() - 0.5) * 0.16;
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      const rx = nx * cos - ny * sin;
      const ry = nx * sin + ny * cos;
      created.push({
        id: nextProjectileId++,
        kind: ProjectileKind.TOASTER,
        fromPlayer: true,
        x,
        y,
        vx: rx * speed + carryVx * 0.5,
        vy: ry * speed,
        radius: 11,
        damage: 1.25,
        life: 0.36,
        maxLife: 0.36,
        bouncesLeft: 0,
        color: '#ff7b29',
        glowColor: 'rgba(255, 118, 32, 0.95)',
        pierce: true,
        hitIds: new Set(),
        wavePhase: Math.random() * Math.PI * 2,
        baseSpeed: speed,
        splashRadius: 0,
        age: 0,
      });
      break;
    }

    case WeaponId.RF_MISSILE: {
      const speed = 690;
      // Dual spreading rockets (classic Jazz Jackrabbit RF Missile twin V-spread)
      const spreadAngles = [-0.145, 0.145];
      for (const ang of spreadAngles) {
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        const rx = nx * cos - ny * sin;
        const ry = nx * sin + ny * cos;
        created.push({
          id: nextProjectileId++,
          kind: ProjectileKind.RF_MISSILE,
          fromPlayer: true,
          x,
          y,
          vx: rx * speed + carryVx * 0.4,
          vy: ry * speed,
          radius: 8,
          damage: 2.5,
          life: 1.15,
          maxLife: 1.15,
          bouncesLeft: 0,
          color: '#ff3b6b',
          glowColor: 'rgba(255, 68, 108, 0.95)',
          pierce: false,
          hitIds: new Set(),
          wavePhase: ang > 0 ? 0 : Math.PI,
          baseSpeed: speed,
          splashRadius: 64,
          age: 0,
        });
      }
      break;
    }
  }

  return created;
}

export function spawnBirdBolt(x: number, y: number, targetX: number, targetY: number): Projectile {
  const dx = targetX - x;
  const dy = targetY - y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = 780;
  return {
    id: nextProjectileId++,
    kind: ProjectileKind.BIRD_BOLT,
    fromPlayer: true,
    x,
    y,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    radius: 5,
    damage: 1,
    life: 0.78,
    maxLife: 0.78,
    bouncesLeft: 0,
    color: '#63d7ff',
    glowColor: 'rgba(99, 215, 255, 0.9)',
    pierce: false,
    hitIds: new Set(),
    wavePhase: 0,
    baseSpeed: speed,
    splashRadius: 0,
    age: 0,
  };
}

export function spawnEnemyBolt(
  x: number,
  y: number,
  vx: number,
  vy: number,
  color = '#ff4468'
): Projectile {
  return {
    id: nextProjectileId++,
    kind: ProjectileKind.ENEMY_BOLT,
    fromPlayer: false,
    x,
    y,
    vx,
    vy,
    radius: 6,
    damage: 1,
    life: 2.1,
    maxLife: 2.1,
    bouncesLeft: 0,
    color,
    glowColor: 'rgba(255, 68, 104, 0.92)',
    pierce: false,
    hitIds: new Set(),
    wavePhase: 0,
    baseSpeed: Math.hypot(vx, vy),
    splashRadius: 0,
    age: 0,
  };
}

/**
 * Updates projectile physics, bouncer ricochets against tiles & slopes, flame wave growth, and rocket trails.
 * Returns true if the projectile should be removed.
 */
export function updateProjectile(
  p: Projectile,
  level: LevelData,
  particles: ParticleSystem,
  sound: SoundEngine,
  dt: number
): { remove: boolean; explodedAt?: { x: number; y: number } } {
  p.life -= dt;
  p.age += dt;
  if (p.life <= 0) {
    return { remove: true };
  }

  // Gravity for bouncer orbs gives juicy arc + floor ricochets
  if (p.kind === ProjectileKind.BOUNCER) {
    p.vy += 1280 * dt;
  }

  // Toaster flame wave expands slightly and slows down organically
  if (p.kind === ProjectileKind.TOASTER) {
    const progress = 1 - p.life / p.maxLife;
    p.radius = 10 + progress * 16;
    p.vx *= Math.pow(0.95, dt * 60);
    p.vy *= Math.pow(0.95, dt * 60);
    if (Math.random() < 0.55) {
      particles.emitFlameTrail(p.x, p.y, p.vx, p.vy, progress > 0.5 ? '#ff3f52' : '#ffae2b');
    }
  }

  // RF missiles accelerate slightly & leave glowing exhaust puffs
  if (p.kind === ProjectileKind.RF_MISSILE) {
    const boost = 1 + 0.65 * dt;
    p.vx *= boost;
    p.vy *= boost;
    if (Math.random() < 0.78) {
      particles.emitFlameTrail(p.x, p.y, -p.vx * 0.15, -p.vy * 0.15, '#ff693b');
    }
  }

  // Step projectile with sub-stepping for fast shots so thin walls aren't tunneled
  const steps = p.kind === ProjectileKind.BLASTER ? 2 : 1;
  const subDt = dt / steps;

  for (let s = 0; s < steps; s++) {
    const nextX = p.x + p.vx * subDt;
    const nextY = p.y + p.vy * subDt;

    if (isSolidPoint(level, nextX, nextY)) {
      if (p.kind === ProjectileKind.BOUNCER && p.bouncesLeft > 0) {
        const normal = getImpactNormal(level, nextX, nextY, p.vx, p.vy);
        const dot = p.vx * normal.x + p.vy * normal.y;
        p.vx = (p.vx - 2 * dot * normal.x) * 0.94;
        p.vy = (p.vy - 2 * dot * normal.y) * 0.94;
        // Ensure lively bounce upward on flat floors
        if (normal.y < -0.5 && Math.abs(p.vy) < 340) {
          p.vy = -420;
        }
        p.x += normal.x * 4;
        p.y += normal.y * 4;
        p.bouncesLeft--;
        particles.emitSparks(p.x, p.y, 7, p.color, 70, 210, 240);
        particles.addLight(p.x, p.y, 56, p.color, 0.1, 0.5);
        sound.playBouncerRicochet();
        continue;
      }

      // Impact terrain
      if (p.kind === ProjectileKind.RF_MISSILE) {
        particles.emitExplosion(p.x, p.y, true, '#ff486c');
        sound.playExplosion(true);
        return { remove: true, explodedAt: { x: p.x, y: p.y } };
      }

      if (p.kind === ProjectileKind.TOASTER) {
        particles.emitFlameTrail(p.x, p.y, 0, -40, '#ff8f2b');
      } else {
        particles.emitSparks(p.x, p.y, 6, p.color, 60, 180, 220);
        particles.addLight(p.x, p.y, 44, p.color, 0.08, 0.45);
      }
      return { remove: true };
    }

    p.x = nextX;
    p.y = nextY;
  }

  return { remove: false };
}
