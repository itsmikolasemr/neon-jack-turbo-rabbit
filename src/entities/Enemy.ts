import { PHYSICS, SCORE_VALUES, TILE_SIZE } from '../core/constants';
import { EnemyKind, TileType } from '../levels/LevelTypes';
import type { EnemySpawn, LevelData } from '../levels/LevelTypes';
import { getTile, isFullSolid, isSlope, moveAndCollide } from '../physics/TilePhysics';
import type { PhysicsBody } from '../physics/TilePhysics';
import { spawnEnemyBolt } from './Projectile';
import type { Projectile } from './Projectile';
import type { Player } from './Player';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';

let nextEnemyId = 1;

export class Enemy implements PhysicsBody {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx = 0;
  vy = 0;
  grounded = false;
  onSlope = false;
  slopeGrad = 0;
  slopeAngle = 0;
  hitWall: -1 | 0 | 1 = 0;
  hitCeiling = false;
  onBridge = false;

  facing: 1 | -1;
  hp: number;
  maxHp: number;
  alive = true;
  hitFlashTimer = 0;
  animTime = 0;
  fireCooldown: number;
  telegraphTimer = 0;

  patrolMinX: number;
  patrolMaxX: number;
  anchorY: number;

  constructor(spawn: EnemySpawn) {
    this.id = nextEnemyId++;
    this.kind = spawn.kind;
    this.facing = spawn.facing ?? -1;

    if (spawn.kind === EnemyKind.GRUNT) {
      this.w = 38;
      this.h = 36;
      this.hp = 3;
      this.fireCooldown = 999;
    } else if (spawn.kind === EnemyKind.JETPACK) {
      this.w = 38;
      this.h = 38;
      this.hp = 3;
      this.fireCooldown = 1.1 + Math.random() * 0.6;
    } else {
      // TURRET
      this.w = 42;
      this.h = 38;
      this.hp = 4;
      this.fireCooldown = 1.2 + Math.random() * 0.5;
    }

    this.maxHp = this.hp;
    this.x = spawn.tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
    this.y = (spawn.ty + 1) * TILE_SIZE - this.h;
    this.anchorY = this.y;

    this.patrolMinX = (spawn.patrolMinTx ?? Math.max(1, spawn.tx - 4)) * TILE_SIZE;
    this.patrolMaxX = (spawn.patrolMaxTx ?? spawn.tx + 4) * TILE_SIZE + TILE_SIZE - this.w;
    this.animTime = Math.random() * 6;
  }

  get centerX(): number {
    return this.x + this.w * 0.5;
  }

  get centerY(): number {
    return this.y + this.h * 0.5;
  }

  get scoreValue(): number {
    if (this.kind === EnemyKind.JETPACK) return SCORE_VALUES.ENEMY_JETPACK;
    if (this.kind === EnemyKind.TURRET) return SCORE_VALUES.ENEMY_TURRET;
    return SCORE_VALUES.ENEMY_GRUNT;
  }

  takeDamage(
    amount: number,
    particles: ParticleSystem,
    sound: SoundEngine
  ): boolean {
    if (!this.alive) return false;
    this.hp -= amount;
    this.hitFlashTimer = 0.11;
    particles.emitSparks(this.centerX, this.centerY, 6, '#7dffb2', 80, 220, 320);

    if (this.hp <= 0) {
      this.alive = false;
      particles.emitExplosion(this.centerX, this.centerY, this.kind === EnemyKind.TURRET, '#ff6d3b');
      particles.addFloatingText(this.centerX, this.y - 6, `+${this.scoreValue}`, '#fff06b', 1.05);
      sound.playExplosion(this.kind === EnemyKind.TURRET);
      return true;
    }

    sound.playEnemyHit();
    return false;
  }

  update(
    player: Player,
    level: LevelData,
    particles: ParticleSystem,
    dt: number
  ): Projectile | null {
    if (!this.alive) return null;

    this.animTime += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);

    const distToPlayer = Math.hypot(player.centerX - this.centerX, player.centerY - this.centerY);
    // Keep distant offscreen enemies sleeping gently to save CPU & avoid surprise offscreen shots
    if (distToPlayer > 1100) return null;

    if (this.kind === EnemyKind.GRUNT) {
      this.updateGrunt(player, level, dt);
      return null;
    }

    if (this.kind === EnemyKind.JETPACK) {
      return this.updateJetpack(player, particles, distToPlayer, dt);
    }

    return this.updateTurret(player, level, particles, distToPlayer, dt);
  }

  private updateGrunt(player: Player, level: LevelData, dt: number): void {
    const dx = player.centerX - this.centerX;
    const dy = Math.abs(player.centerY - this.centerY);
    const seesPlayer = Math.abs(dx) < 280 && dy < 72;

    const speed = seesPlayer ? 175 : 98;
    if (seesPlayer && Math.abs(dx) > 16) {
      const desired = dx > 0 ? 1 : -1;
      // Only chase if inside patrol range
      if ((desired > 0 && this.x < this.patrolMaxX) || (desired < 0 && this.x > this.patrolMinX)) {
        this.facing = desired;
      }
    }

    this.vx = this.facing * speed;
    this.vy = Math.min(PHYSICS.MAX_FALL_SPEED, this.vy + PHYSICS.GRAVITY * dt);
    moveAndCollide(this, level, dt, false);

    // Reverse at walls, patrol bounds, or cliff edges
    let shouldTurn = false;
    if (this.hitWall !== 0) shouldTurn = true;
    if (this.x <= this.patrolMinX && this.facing < 0) shouldTurn = true;
    if (this.x >= this.patrolMaxX && this.facing > 0) shouldTurn = true;

    if (this.grounded && !shouldTurn) {
      const probeX = this.facing > 0 ? this.x + this.w + 8 : this.x - 8;
      const probeTx = Math.floor(probeX / TILE_SIZE);
      const footTy = Math.floor((this.y + this.h + 4) / TILE_SIZE);
      const below = getTile(level, probeTx, footTy);
      const below2 = getTile(level, probeTx, footTy + 1);
      const hasFloor =
        isFullSolid(below) ||
        isSlope(below) ||
        below === TileType.BRIDGE ||
        isSlope(below2);
      if (!hasFloor) shouldTurn = true;
    }

    if (shouldTurn) {
      this.facing = this.facing === 1 ? -1 : 1;
    }
  }

  private updateJetpack(
    player: Player,
    particles: ParticleSystem,
    distToPlayer: number,
    dt: number
  ): Projectile | null {
    // Horizontal patrol + smooth sinusoidal hover
    const hoverSpeed = 108;
    this.x += this.facing * hoverSpeed * dt;
    if (this.x <= this.patrolMinX) {
      this.x = this.patrolMinX;
      this.facing = 1;
    } else if (this.x >= this.patrolMaxX) {
      this.x = this.patrolMaxX;
      this.facing = -1;
    }

    this.y = this.anchorY + Math.sin(this.animTime * 3.1) * 26;

    // Thruster flame particles
    if (Math.random() < 0.45) {
      particles.emitFlameTrail(
        this.centerX - this.facing * 12,
        this.y + this.h - 4,
        -this.facing * 20,
        120,
        '#ff8b2b'
      );
    }

    // Aim & fire plasma bolts when Jack is within engagement range
    if (distToPlayer < 460) {
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0.35 && this.fireCooldown > 0) {
        this.telegraphTimer = 0.35;
      }
      if (this.fireCooldown <= 0) {
        this.fireCooldown = 1.95;
        this.telegraphTimer = 0;
        const dx = player.centerX - this.centerX;
        const dy = player.centerY - this.centerY;
        const len = Math.hypot(dx, dy) || 1;
        const speed = 340;
        const muzzleX = this.centerX + (dx >= 0 ? 14 : -14);
        const muzzleY = this.centerY + 4;
        particles.emitMuzzleFlash(muzzleX, muzzleY, '#ff456e');
        return spawnEnemyBolt(muzzleX, muzzleY, (dx / len) * speed, (dy / len) * speed, '#ff456e');
      }
    } else {
      this.telegraphTimer = 0;
    }
    return null;
  }

  private updateTurret(
    player: Player,
    level: LevelData,
    particles: ParticleSystem,
    distToPlayer: number,
    dt: number
  ): Projectile | null {
    // Keep anchored firmly on ground
    this.vx = 0;
    this.vy = Math.min(PHYSICS.MAX_FALL_SPEED, this.vy + PHYSICS.GRAVITY * dt);
    moveAndCollide(this, level, dt, false);

    if (distToPlayer < 520) {
      this.facing = player.centerX >= this.centerX ? 1 : -1;
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0.38 && this.fireCooldown > 0) {
        this.telegraphTimer = 0.38;
      }
      if (this.fireCooldown <= 0) {
        this.fireCooldown = 1.75;
        this.telegraphTimer = 0;
        const muzzleX = this.centerX + this.facing * 22;
        const muzzleY = this.y + 14;
        particles.emitMuzzleFlash(muzzleX, muzzleY, '#ff9c38');
        return spawnEnemyBolt(muzzleX, muzzleY, this.facing * 410, 0, '#ff9c38');
      }
    } else {
      this.telegraphTimer = 0;
    }
    return null;
  }
}
