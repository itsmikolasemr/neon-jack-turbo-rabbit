import { BackgroundRenderer } from './BackgroundRenderer';
import { TileRenderer } from './TileRenderer';
import { DecorRenderer } from './DecorRenderer';
import { SpriteRenderer } from './SpriteRenderer';
import { ParticleKind } from './ParticleSystem';
import type { ParticleSystem } from './ParticleSystem';
import { CAMERA_CONFIG } from '../core/physicsConfig';
import type { Camera } from '../core/Camera';
import type { LevelData } from '../levels/LevelTypes';
import type { Player } from '../entities/Player';
import type { Enemy } from '../entities/Enemy';
import type { BirdCompanion } from '../entities/Companion';
import type { Pickup } from '../entities/Pickup';
import type { InteractiveProp } from '../entities/Interactive';
import type { Destructible } from '../entities/Destructible';
import type { Projectile } from '../entities/Projectile';

export interface RenderScene {
  level: LevelData;
  camera: Camera;
  player: Player;
  bird: BirdCompanion;
  enemies: Enemy[];
  pickups: Pickup[];
  props: InteractiveProp[];
  destructibles: Destructible[];
  projectiles: Projectile[];
  particles: ParticleSystem;
  time: number;
  dt: number;
  renderAlpha: number;
}

/**
 * Main 60 FPS / 120Hz Interpolated High-DPI Canvas Compositor.
 * Maintains a zoomed-out widescreen FOV with clear visual separation between softer parallax
 * backdrops, lush environmental props, crisp collision terrain, interactive destructibles,
 * and fading foreground secret foliage curtains.
 */
export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bg = new BackgroundRenderer();
  private tiles = new TileRenderer();
  private decor = new DecorRenderer();
  private sprites = new SpriteRenderer();

  logicalWidth = 1109;
  logicalHeight: number = CAMERA_CONFIG.TARGET_LOGICAL_HEIGHT;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Unable to acquire 2D canvas context');
    this.ctx = ctx;
    this.resize();
  }

  resize(): { width: number; height: number } {
    const cssW = Math.max(320, window.innerWidth);
    const cssH = Math.max(240, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    const targetLogicalH = CAMERA_CONFIG.TARGET_LOGICAL_HEIGHT;
    const aspect = cssW / cssH;
    this.logicalHeight = targetLogicalH;
    this.logicalWidth = Math.round(targetLogicalH * Math.max(1.25, Math.min(2.4, aspect)));

    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    return { width: this.logicalWidth, height: this.logicalHeight };
  }

  render(scene: RenderScene): void {
    const ctx = this.ctx;
    const scaleX = this.canvas.width / this.logicalWidth;
    const scaleY = this.canvas.height / this.logicalHeight;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    const camX = scene.camera.renderX;
    const camY = scene.camera.renderY;

    // 1. Multi-layer Parallax Backdrop (themed per world!)
    this.bg.render(
      ctx,
      camX,
      camY,
      this.logicalWidth,
      this.logicalHeight,
      scene.time,
      scene.level.theme
    );

    // 2. World-space layers
    ctx.save();
    ctx.translate(-camX, -camY);

    // Solid tiles, slopes, bridges, conveyors, waterfalls, crystal spires
    this.tiles.render(
      ctx,
      scene.level,
      camX,
      camY,
      this.logicalWidth,
      this.logicalHeight,
      scene.time
    );

    // Non-blocking environmental scenery (pillars, crystals, vines, flowers, torches, pylons, giant flora)
    this.decor.renderBackgroundDecor(ctx, scene.level.decor, camX, this.logicalWidth, scene.time);

    // Interactive props (springs, boost pads, vines, magic hats, speed tubes, bouncy mushrooms, checkpoints, goal)
    for (const prop of scene.props) {
      if (
        prop.tubePoints.length === 0 &&
        (prop.x + prop.w < camX - 120 || prop.x > camX + this.logicalWidth + 120)
      ) {
        continue;
      }
      this.sprites.drawProp(ctx, prop, scene.time, scene.level.theme);
    }

    // Destructible Wooden & Sci-Fi Icon Crates
    for (const d of scene.destructibles) {
      if (d.broken) continue;
      if (d.x + d.w < camX - 60 || d.x > camX + this.logicalWidth + 60) continue;
      this.sprites.drawDestructible(ctx, d, scene.time);
    }

    // Pickups & power-ups
    for (const pickup of scene.pickups) {
      if (pickup.collected) continue;
      if (pickup.x < camX - 50 || pickup.x > camX + this.logicalWidth + 50) continue;
      this.sprites.drawPickup(ctx, pickup, scene.time);
    }

    // Speed afterimages behind Neon Jack
    this.drawAfterimages(ctx, scene.particles);

    // Themed Robotic Turtle enemies (Armored, Cyber, Knight, Botanical)
    for (const enemy of scene.enemies) {
      if (!enemy.alive) continue;
      if (enemy.x + enemy.w < camX - 80 || enemy.x > camX + this.logicalWidth + 80) continue;
      this.sprites.drawEnemy(ctx, enemy, scene.time, scene.level.theme);
    }

    // Hero: Neon Jack & Blue Bird Companion
    this.sprites.drawBird(ctx, scene.bird);
    this.sprites.drawPlayer(ctx, scene.player, scene.time, scene.renderAlpha);

    // Projectiles
    for (const proj of scene.projectiles) {
      if (proj.x < camX - 60 || proj.x > camX + this.logicalWidth + 60) continue;
      this.sprites.drawProjectile(ctx, proj);
    }

    // Foreground secret foliage curtains (smoothly fade out when Neon Jack enters hidden alcoves!)
    this.decor.renderForegroundFoliage(
      ctx,
      scene.level.decor,
      scene.player,
      camX,
      this.logicalWidth,
      scene.time,
      scene.dt
    );

    // Particles, Dynamic Additive Lighting & Floating Score Popups
    this.drawParticles(ctx, scene.particles);
    this.drawDynamicLights(ctx, scene.particles);
    this.drawFloatingTexts(ctx, scene.particles);

    ctx.restore();

    // 3. Screen-space turbo speedlines only when hitting Stage-2 turbo sprint or boost pads
    if (scene.player.speedRatio > 0.92 || scene.player.boostTimer > 0) {
      this.drawSpeedLines(ctx, scene.player.speedRatio, scene.time);
    }

    ctx.restore();
  }

  private drawAfterimages(ctx: CanvasRenderingContext2D, particles: ParticleSystem): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles.particles) {
      if (p.kind !== ParticleKind.AFTERIMAGE) continue;
      const t = p.life / p.maxLife;
      ctx.globalAlpha = p.alpha * t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 13, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(
        p.x - (p.facing ?? 1) * 5,
        p.y - 24,
        4,
        11,
        -(p.facing ?? 1) * 0.45,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: ParticleSystem): void {
    for (const p of particles.particles) {
      if (p.kind === ParticleKind.AFTERIMAGE) continue;
      const t = Math.max(0, p.life / p.maxLife);
      const size = p.endSize + (p.size - p.endSize) * t;

      ctx.save();
      if (p.additive) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * t));

      if (p.kind === ParticleKind.RING) {
        const ringR = p.size + (p.endSize - p.size) * (1 - t);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, 4.5 * t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === ParticleKind.SPARK) {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.fillRect(-size * 1.8, -size * 0.45, size * 3.6, size * 0.9);
      } else if (p.kind === ParticleKind.SHARD) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.85, size * 0.6);
        ctx.lineTo(-size * 0.85, size * 0.6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, size), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawDynamicLights(ctx: CanvasRenderingContext2D, particles: ParticleSystem): void {
    if (particles.lights.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of particles.lights) {
      const t = Math.max(0, l.life / l.maxLife);
      const grad = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.radius);
      grad.addColorStop(0, l.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = l.alpha * t;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, particles: ParticleSystem): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of particles.texts) {
      const t = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = Math.min(1, t * 1.4);
      const px = Math.round(14 * ft.scale);
      ctx.font = `900 ${px}px "Chakra Petch", system-ui, sans-serif`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(4, 16, 24, 0.88)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private drawSpeedLines(
    ctx: CanvasRenderingContext2D,
    speedRatio: number,
    time: number
  ): void {
    const intensity = Math.min(0.42, (speedRatio - 0.88) * 0.8);
    if (intensity <= 0.02) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(92, 255, 240, ${intensity.toFixed(2)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const y = ((i * 71 + time * 120) % (this.logicalHeight - 40)) + 20;
      const side = i % 2 === 0 ? 0 : this.logicalWidth - 85;
      const len = 48 + ((i * 23) % 45);
      ctx.beginPath();
      ctx.moveTo(side, y);
      ctx.lineTo(side + len, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
