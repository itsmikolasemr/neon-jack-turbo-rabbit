import { TILE_SIZE } from '../core/constants';
import { DestructibleKind, PickupKind } from '../levels/LevelTypes';
import type { DestructibleSpawn } from '../levels/LevelTypes';
import { Pickup } from './Pickup';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';

let nextDestructibleId = 10000;

/**
 * Shootable Wooden Crates & Crystal Tech Monitors.
 * Players can blast them open with any weapon to pop out hidden Carrots, Gems, Shields, or Ammo!
 */
export class Destructible {
  id: number;
  kind: DestructibleKind;
  reward: PickupKind;
  x: number;
  y: number;
  w = 40;
  h = 40;
  hp: number;
  maxHp: number;
  broken = false;
  hitFlashTimer = 0;
  shakeTimer = 0;

  constructor(spawn: DestructibleSpawn) {
    this.id = nextDestructibleId++;
    this.kind = spawn.kind;
    this.reward = spawn.reward;
    this.w = spawn.kind === DestructibleKind.MONITOR ? 40 : 42;
    this.h = spawn.kind === DestructibleKind.MONITOR ? 42 : 42;
    this.x = spawn.tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
    this.y = (spawn.ty + 1) * TILE_SIZE - this.h;
    this.hp = 2;
    this.maxHp = 2;
  }

  get centerX(): number {
    return this.x + this.w * 0.5;
  }

  get centerY(): number {
    return this.y + this.h * 0.5;
  }

  update(dt: number): void {
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
  }

  takeDamage(
    amount: number,
    particles: ParticleSystem,
    sound: SoundEngine
  ): Pickup[] {
    if (this.broken) return [];
    const isCrystal = this.kind === DestructibleKind.MONITOR;
    this.hp -= amount;
    this.hitFlashTimer = 0.12;
    this.shakeTimer = 0.14;

    if (this.hp > 0) {
      sound.playCrateHit(isCrystal);
      particles.emitSparks(
        this.centerX,
        this.centerY,
        6,
        isCrystal ? '#62ffff' : '#f2be6b',
        65,
        175,
        280
      );
      return [];
    }

    this.broken = true;
    sound.playCrateBreak(isCrystal);
    particles.emitCrateShatter(this.centerX, this.centerY, isCrystal);

    // Pop out hidden reward (or a sparkling Red/Green/Blue triad for Gem crates!)
    const spawned: Pickup[] = [];
    if (this.reward === PickupKind.GEM) {
      spawned.push(Pickup.createPopped(PickupKind.GEM, this.centerX - 18, this.centerY, 'red'));
      spawned.push(Pickup.createPopped(PickupKind.GEM, this.centerX, this.centerY - 10, 'green'));
      spawned.push(Pickup.createPopped(PickupKind.GEM, this.centerX + 18, this.centerY, 'blue'));
    } else {
      spawned.push(Pickup.createPopped(this.reward, this.centerX, this.centerY));
    }
    return spawned;
  }
}
