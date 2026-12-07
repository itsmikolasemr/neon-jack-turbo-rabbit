import { SCORE_VALUES, TILE_SIZE } from '../core/constants';
import { WeaponId } from '../core/types';
import { GemColor, PickupKind } from '../levels/LevelTypes';
import type { PickupSpawn } from '../levels/LevelTypes';
import type { Player } from './Player';
import type { BirdCompanion } from './Companion';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';

const GEM_COLORS: readonly GemColor[] = [GemColor.RED, GemColor.GREEN, GemColor.BLUE];

export class Pickup {
  kind: PickupKind;
  gemColor: GemColor;
  x: number;
  y: number;
  baseY: number;
  radius: number;
  collected = false;
  bobPhase: number;

  private popVy = 0;
  private popping = false;
  collectDelay = 0;

  constructor(spawn: PickupSpawn) {
    this.kind = spawn.kind;
    const colorIdx = Math.abs(Math.round(spawn.tx * 3 + spawn.ty * 5)) % GEM_COLORS.length;
    this.gemColor = spawn.gemColor ?? GEM_COLORS[colorIdx];
    this.x = spawn.tx * TILE_SIZE + TILE_SIZE * 0.5;
    this.baseY = spawn.ty * TILE_SIZE + TILE_SIZE * 0.5;
    this.y = this.baseY;
    this.radius =
      spawn.kind === PickupKind.BIRD_CAGE
        ? 22
        : spawn.kind === PickupKind.SHIELD || spawn.kind === PickupKind.GOLDEN_CARROT
          ? 18
          : 15;
    this.bobPhase = (spawn.tx * 0.7 + spawn.ty * 0.4) % (Math.PI * 2);
  }

  static createPopped(
    kind: PickupKind,
    worldX: number,
    worldY: number,
    gemColor?: GemColor
  ): Pickup {
    const p = new Pickup({ kind, tx: 0, ty: 0, gemColor });
    p.x = worldX;
    p.y = worldY;
    p.baseY = worldY - 8;
    p.popVy = -265;
    p.popping = true;
    p.collectDelay = 0.14;
    p.bobPhase = Math.random() * Math.PI * 2;
    return p;
  }

  update(time: number, dt = 1 / 60): void {
    if (this.collected) return;
    if (this.collectDelay > 0) {
      this.collectDelay = Math.max(0, this.collectDelay - dt);
    }
    if (this.popping) {
      this.popVy += 920 * dt;
      this.y += this.popVy * dt;
      if (this.y >= this.baseY && this.popVy > 0) {
        this.y = this.baseY;
        this.popping = false;
        this.popVy = 0;
      }
      return;
    }
    this.y = this.baseY + Math.sin(time * 4.2 + this.bobPhase) * 5;
  }

  collect(
    player: Player,
    bird: BirdCompanion,
    particles: ParticleSystem,
    sound: SoundEngine
  ): { scoreDelta: number; isGem: boolean } {
    this.collected = true;

    switch (this.kind) {
      case PickupKind.GEM: {
        const sparkCol =
          this.gemColor === GemColor.RED
            ? '#ff4d6e'
            : this.gemColor === GemColor.GREEN
              ? '#42ff96'
              : '#3dc7ff';
        sound.playGem();
        particles.emitSparks(this.x, this.y, 10, sparkCol, 70, 210, 120);
        particles.addFloatingText(this.x, this.y - 10, `+${SCORE_VALUES.GEM}`, sparkCol, 0.95);
        return { scoreDelta: SCORE_VALUES.GEM, isGem: true };
      }

      case PickupKind.COIN:
        sound.playGem();
        particles.emitSparks(this.x, this.y, 8, '#ffe04b', 70, 190, 140);
        particles.addFloatingText(this.x, this.y - 10, `+${SCORE_VALUES.COIN}`, '#ffe04b', 0.9);
        return { scoreDelta: SCORE_VALUES.COIN, isGem: false };

      case PickupKind.CARROT:
        player.heal(1);
        sound.playHeal(false);
        particles.emitRing(this.x, this.y, '#ff9429', 42, 0.25);
        particles.emitSparks(this.x, this.y, 12, '#ff9429', 80, 220, 120);
        particles.addFloatingText(this.x, this.y - 14, '+1 HP', '#ffad42', 1.08);
        return { scoreDelta: SCORE_VALUES.CARROT, isGem: false };

      case PickupKind.GOLDEN_CARROT:
        player.heal(player.maxHp);
        sound.playHeal(true);
        particles.emitRing(this.x, this.y, '#ffe85c', 64, 0.34);
        particles.emitSparks(this.x, this.y, 20, '#ffe85c', 100, 280, 100);
        particles.addFloatingText(this.x, this.y - 16, 'FULL HP!', '#fff275', 1.25);
        return { scoreDelta: SCORE_VALUES.GOLDEN_CARROT, isGem: false };

      case PickupKind.AMMO_BOUNCER:
        player.addAmmo(WeaponId.BOUNCER, 20);
        sound.playPowerup();
        particles.emitSparks(this.x, this.y, 12, '#35b4ff', 80, 220, 160);
        particles.addFloatingText(this.x, this.y - 12, '+20 BOUNCER', '#52c8ff', 1.05);
        return { scoreDelta: SCORE_VALUES.AMMO, isGem: false };

      case PickupKind.AMMO_TOASTER:
        player.addAmmo(WeaponId.TOASTER, 25);
        sound.playPowerup();
        particles.emitSparks(this.x, this.y, 12, '#ff7b29', 80, 220, 160);
        particles.addFloatingText(this.x, this.y - 12, '+25 TOASTER', '#ff9242', 1.05);
        return { scoreDelta: SCORE_VALUES.AMMO, isGem: false };

      case PickupKind.AMMO_RF:
        player.addAmmo(WeaponId.RF_MISSILE, 12);
        sound.playPowerup();
        particles.emitSparks(this.x, this.y, 14, '#ff3b5c', 90, 240, 160);
        particles.addFloatingText(this.x, this.y - 12, '+12 RF MISSILES', '#ff5778', 1.08);
        return { scoreDelta: SCORE_VALUES.AMMO, isGem: false };

      case PickupKind.SHIELD:
        player.grantShield();
        sound.playPowerup();
        particles.emitRing(this.x, this.y, '#ffd84d', 68, 0.36);
        particles.emitSparks(this.x, this.y, 18, '#ffea75', 90, 250, 90);
        particles.addFloatingText(this.x, this.y - 16, 'GOLDEN SHIELD!', '#ffe766', 1.2);
        return { scoreDelta: SCORE_VALUES.SHIELD, isGem: false };

      case PickupKind.BIRD_CAGE:
        player.hasBird = true;
        bird.activate(this.x, this.y - 12);
        sound.playPowerup();
        particles.emitRing(this.x, this.y, '#4ad2ff', 72, 0.38);
        particles.emitSparks(this.x, this.y, 20, '#72e1ff', 100, 270, 90);
        particles.addFloatingText(this.x, this.y - 18, 'BLUE BIRD BUDDY!', '#6ce1ff', 1.22);
        return { scoreDelta: SCORE_VALUES.BIRD, isGem: false };
    }
  }
}
