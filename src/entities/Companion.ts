import type { Player } from './Player';
import type { Enemy } from './Enemy';
import { spawnBirdBolt } from './Projectile';
import type { Projectile } from './Projectile';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';

/**
 * Flying Blue Bird Companion (homage to Jazz Jackrabbit's Birdy).
 * Flutters smoothly near Neon Jack and auto-targets nearby turtles with rapid plasma feathers.
 */
export class BirdCompanion {
  active = false;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  flapPhase = 0;
  fireCooldown = 0;

  activate(startX: number, startY: number): void {
    this.active = true;
    this.x = startX;
    this.y = startY;
    this.vx = 0;
    this.vy = 0;
    this.fireCooldown = 0.25;
  }

  deactivate(): void {
    this.active = false;
  }

  update(
    player: Player,
    enemies: Enemy[],
    particles: ParticleSystem,
    sound: SoundEngine,
    dt: number
  ): Projectile | null {
    if (!this.active) return null;

    this.flapPhase += dt * 16;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;

    // Hover dynamically behind and above Neon Jack's shoulder
    const targetX = player.centerX - player.facing * 42;
    const targetY = player.y - 24 + Math.sin(this.flapPhase * 0.35) * 9;

    const spring = 1 - Math.exp(-8.5 * dt);
    const prevX = this.x;
    this.x += (targetX - this.x) * spring;
    this.y += (targetY - this.y) * spring;
    this.vx = (this.x - prevX) / Math.max(dt, 0.001);

    // Find closest living enemy within 440px
    let nearest: Enemy | null = null;
    let bestDist = 440;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const d = Math.hypot(enemy.centerX - this.x, enemy.centerY - this.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = enemy;
      }
    }

    if (nearest) {
      this.facing = nearest.centerX >= this.x ? 1 : -1;
      if (this.fireCooldown <= 0) {
        this.fireCooldown = 0.42;
        particles.emitMuzzleFlash(this.x + this.facing * 12, this.y, '#63d7ff');
        sound.playBirdShot();
        return spawnBirdBolt(
          this.x + this.facing * 12,
          this.y,
          nearest.centerX,
          nearest.centerY
        );
      }
    } else {
      this.facing = player.facing;
    }

    return null;
  }
}
