import { FIXED_DT, MAX_FRAME_DT, PHYSICS, TILE_SIZE } from './constants';
import { TIMESTEP_CONFIG } from './physicsConfig';
import { GameScreen } from './types';
import type { BestRecord, HudState, StageClearSummary } from './types';
import { Camera } from './Camera';
import { InputManager } from '../input/InputManager';
import { SoundEngine } from '../audio/SoundEngine';
import { Renderer } from '../rendering/Renderer';
import { ParticleSystem } from '../rendering/ParticleSystem';
import { Player } from '../entities/Player';
import { BirdCompanion } from '../entities/Companion';
import { Enemy } from '../entities/Enemy';
import { Pickup } from '../entities/Pickup';
import { InteractiveProp } from '../entities/Interactive';
import { Destructible } from '../entities/Destructible';
import { ProjectileKind, updateProjectile } from '../entities/Projectile';
import type { Projectile } from '../entities/Projectile';
import { PickupKind, PropKind } from '../levels/LevelTypes';
import type { LevelData } from '../levels/LevelTypes';
import { getNextLevelId, loadLevelById } from '../levels/LevelLoader';

export interface EngineCallbacks {
  onScreenChange: (screen: GameScreen) => void;
  onHudUpdate: (hud: HudState) => void;
  onStageClear: (summary: StageClearSummary, hasNextWorld: boolean) => void;
  onGameOver: (score: number, gems: number, timeSeconds: number) => void;
}

const STORAGE_KEY = 'neon_jack_records_v1';

export class GameEngine {
  readonly input: InputManager;
  readonly sound: SoundEngine;
  readonly renderer: Renderer;
  readonly camera = new Camera();
  readonly particles = new ParticleSystem();

  private callbacks: EngineCallbacks;
  private screen: GameScreen = GameScreen.TITLE;
  private level: LevelData;
  private player: Player;
  private bird = new BirdCompanion();
  private enemies: Enemy[] = [];
  private pickups: Pickup[] = [];
  private props: InteractiveProp[] = [];
  private destructibles: Destructible[] = [];
  private projectiles: Projectile[] = [];

  private score = 0;
  private gemsCollected = 0;
  private totalGems = 0;
  private elapsedTime = 0;
  private checkpointsHit = 0;
  private goalClearTimer = -1;
  private animTime = 0;
  private accumulator = 0;
  private renderAlpha = 1;
  private lastFrameDt = FIXED_DT;
  private lastTimestamp = 0;
  private rafId: number | null = null;
  private hudSyncTimer = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    this.sound = new SoundEngine();
    this.input = new InputManager(() => this.sound.unlock());
    this.renderer = new Renderer(canvas);

    this.level = loadLevelById('w1-l1');
    this.player = new Player(
      this.level.spawn.tx * TILE_SIZE,
      this.level.spawn.ty * TILE_SIZE
    );
    this.loadLevel(this.level);

    const vp = this.renderer.resize();
    this.camera.setViewport(vp.width, vp.height);
    this.camera.snapTo(this.player.centerX, this.player.centerY, this.level);

    window.addEventListener('resize', () => {
      const dims = this.renderer.resize();
      this.camera.setViewport(dims.width, dims.height);
    });
  }

  start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const frameDt = Math.min(MAX_FRAME_DT, Math.max(0, rawDt));
      this.lastFrameDt = frameDt;

      this.stepFrame(frameDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
    this.callbacks.onScreenChange(this.screen);
    this.emitHud();
  }

  getScreen(): GameScreen {
    return this.screen;
  }

  startLevel(levelId: string): void {
    this.sound.unlock();
    this.level = loadLevelById(levelId);
    this.loadLevel(this.level);
    this.setScreen(GameScreen.PLAYING);
    this.sound.startMusic();
    this.emitHud();
  }

  startNextLevel(): void {
    const nextId = getNextLevelId(this.level.id);
    if (nextId) {
      this.startLevel(nextId);
    } else {
      this.openLevelSelect();
    }
  }

  restartLevel(): void {
    this.startLevel(this.level.id);
  }

  openLevelSelect(): void {
    this.sound.unlock();
    this.input.resetAll();
    this.setScreen(GameScreen.LEVEL_SELECT);
  }

  returnToTitle(): void {
    this.sound.stopMusic();
    this.input.resetAll();
    this.loadLevel(loadLevelById('w1-l1'));
    this.setScreen(GameScreen.TITLE);
  }

  togglePause(): void {
    if (this.screen === GameScreen.PLAYING) {
      this.input.resetAll();
      this.setScreen(GameScreen.PAUSED);
    } else if (this.screen === GameScreen.PAUSED) {
      this.input.clearTransient();
      this.accumulator = 0;
      this.setScreen(GameScreen.PLAYING);
    }
  }

  cycleWeaponFromHud(): void {
    if (this.screen !== GameScreen.PLAYING) return;
    this.sound.unlock();
    this.player.cycleWeapon(this.sound);
    this.emitHud();
  }

  getBestRecord(levelId: string): BestRecord | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const map = JSON.parse(raw) as Record<string, BestRecord>;
      return map[levelId] ?? null;
    } catch {
      return null;
    }
  }

  private saveBestRecord(levelId: string, summary: StageClearSummary): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const map: Record<string, BestRecord> = raw ? (JSON.parse(raw) as Record<string, BestRecord>) : {};
      const prev = map[levelId];
      const rankWeight = { S: 4, A: 3, B: 2, C: 1 };
      const bestRank =
        prev && rankWeight[prev.rank] > rankWeight[summary.rank] ? prev.rank : summary.rank;
      map[levelId] = {
        score: Math.max(prev?.score ?? 0, summary.totalScore),
        bestTime: prev ? Math.min(prev.bestTime, summary.timeSeconds) : summary.timeSeconds,
        rank: bestRank,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore private browsing storage failures
    }
  }

  private loadLevel(level: LevelData): void {
    this.level = level;
    this.particles.clear();
    this.projectiles = [];
    this.bird.deactivate();

    const spawnX = level.spawn.tx * TILE_SIZE + (TILE_SIZE - PHYSICS.PLAYER_WIDTH) * 0.5;
    const spawnY = (level.spawn.ty + 1) * TILE_SIZE - PHYSICS.PLAYER_HEIGHT;
    this.player.resetFull(spawnX, spawnY);

    this.enemies = level.enemies.map((s) => new Enemy(s));
    this.pickups = level.pickups.map((s) => new Pickup(s));
    this.props = level.props.map((s, idx) => new InteractiveProp(s, idx));
    this.destructibles = level.destructibles.map((s) => new Destructible(s));

    // Count loose gems + hidden gem triads inside destructible crates/monitors
    const looseGems = this.pickups.filter((p) => p.kind === PickupKind.GEM).length;
    const hiddenGemSets =
      this.destructibles.filter((d) => d.reward === PickupKind.GEM).length * 3;
    this.totalGems = looseGems + hiddenGemSets;
    this.gemsCollected = 0;
    this.score = 0;
    this.elapsedTime = 0;
    this.checkpointsHit = 0;
    this.goalClearTimer = -1;
    this.accumulator = 0;
    this.renderAlpha = 1;

    this.camera.snapTo(this.player.centerX, this.player.centerY, this.level);
  }

  private setScreen(next: GameScreen): void {
    this.screen = next;
    this.callbacks.onScreenChange(next);
  }

  private stepFrame(frameDt: number): void {
    this.accumulator += frameDt;
    const maxAccum = FIXED_DT * TIMESTEP_CONFIG.MAX_STEPS_PER_FRAME;
    if (this.accumulator > maxAccum) {
      this.accumulator = maxAccum;
    }

    if (this.screen === GameScreen.PAUSED) {
      this.accumulator = 0;
      this.renderAlpha = 1;
      const input = this.input.poll();
      if (input.pausePressed) this.togglePause();
      return;
    }

    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < TIMESTEP_CONFIG.MAX_STEPS_PER_FRAME) {
      this.animTime += FIXED_DT;
      this.accumulator -= FIXED_DT;
      steps++;

      if (this.screen === GameScreen.TITLE || this.screen === GameScreen.LEVEL_SELECT) {
        this.camera.capturePrevious();
        const showcaseX = 320 + ((this.animTime * 34) % 1600);
        this.camera.update(showcaseX, 15.5 * TILE_SIZE, 34, 0, true, false, this.level, FIXED_DT);
        for (const pickup of this.pickups) pickup.update(this.animTime, FIXED_DT);
        this.particles.update(FIXED_DT);
      } else if (this.screen === GameScreen.PLAYING) {
        this.player.capturePrevious();
        this.camera.capturePrevious();
        this.fixedUpdate(FIXED_DT);
        if (this.screen !== GameScreen.PLAYING) {
          this.accumulator = 0;
          break;
        }
      } else {
        this.particles.update(FIXED_DT);
      }
    }

    this.renderAlpha =
      this.screen === GameScreen.PLAYING ||
      this.screen === GameScreen.TITLE ||
      this.screen === GameScreen.LEVEL_SELECT
        ? this.accumulator / FIXED_DT
        : 1;
    this.camera.setRenderAlpha(this.renderAlpha);

    if (this.screen === GameScreen.PLAYING) {
      this.hudSyncTimer += frameDt;
      if (this.hudSyncTimer >= 0.06) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    }
  }

  private fixedUpdate(dt: number): void {
    const input = this.input.poll();

    if (input.pausePressed && this.goalClearTimer < 0) {
      this.togglePause();
      return;
    }

    // Celebration countdown after touching Goal Sign
    if (this.goalClearTimer >= 0) {
      this.goalClearTimer -= dt;
      this.player.vx *= Math.pow(0.88, dt * 60);
      this.particles.update(dt);
      for (const prop of this.props) prop.update(dt);
      if (Math.random() < 0.16) {
        const fx = this.player.centerX + (Math.random() - 0.5) * 260;
        const fy = this.player.y - 40 - Math.random() * 140;
        const colors = ['#38f8ff', '#42ff96', '#ffe552', '#ff4778'];
        this.particles.emitExplosion(fx, fy, false, colors[Math.floor(Math.random() * colors.length)]);
      }
      if (this.goalClearTimer <= 0) {
        this.completeStage();
      }
      return;
    }

    this.elapsedTime += dt;

    // 1. Update Neon Jack
    const newShots = this.player.update(
      input,
      this.level,
      this.particles,
      this.sound,
      dt,
      (intensity, duration) => this.camera.shake(intensity, duration)
    );
    if (newShots.length > 0) {
      this.projectiles.push(...newShots);
    }

    // Fall-out-of-world safety net
    if (this.player.y > this.level.height * TILE_SIZE + 80) {
      this.player.shieldHits = 0;
      this.player.invulnTimer = 0;
      this.player.takeDamage(
        1,
        this.player.centerX,
        this.particles,
        this.sound,
        (i, d) => this.camera.shake(i, d)
      );
      if (!this.player.dead) {
        this.player.respawnAtCheckpoint();
        this.camera.snapTo(this.player.centerX, this.player.centerY, this.level);
      }
    }

    // Check death / game over
    if (this.player.dead) {
      this.sound.stopMusic();
      this.particles.emitExplosion(this.player.centerX, this.player.centerY, true, '#ff385c');
      this.emitHud();
      this.setScreen(GameScreen.GAME_OVER);
      this.callbacks.onGameOver(this.score, this.gemsCollected, this.elapsedTime);
      return;
    }

    // 2. Update Blue Bird Companion
    const birdShot = this.bird.update(this.player, this.enemies, this.particles, this.sound, dt);
    if (birdShot) {
      this.projectiles.push(birdShot);
    }

    // 3. Update Interactive Props (vines, magic hats, speed tubes, mushrooms, springs, boosts, checkpoints, goal)
    for (const prop of this.props) {
      prop.update(dt, this.player.attachedVine === prop);

      // Interactive Vine grab check (grab when jumping/airborne near swaying vine)
      if (prop.kind === PropKind.VINE) {
        if (
          !this.player.attachedVine &&
          !this.player.activeTube &&
          !this.player.grounded &&
          this.player.vineGrabCooldown <= 0
        ) {
          const handX = this.player.centerX;
          const handY = this.player.y + 10;
          for (let s = 2; s <= 10; s++) {
            const ratio = s / 10;
            const pt = prop.getVinePoint(ratio);
            if (Math.hypot(handX - pt.x, handY - pt.y) < 25) {
              this.player.grabVine(prop, ratio, this.sound);
              break;
            }
          }
        }
        continue;
      }

      if (this.player.activeTube) continue;

      if (
        aabbOverlap(
          this.player.x,
          this.player.y,
          this.player.w,
          this.player.h,
          prop.x,
          prop.y,
          prop.w,
          prop.h
        )
      ) {
        const res = prop.interact(this.player, this.particles, this.sound, (i, d) =>
          this.camera.shake(i, d)
        );
        this.score += res.scoreDelta;
        if (res.checkpointHit) this.checkpointsHit++;
        if (res.warpedTo) {
          this.player.warpTo(res.warpedTo.x, res.warpedTo.y);
          this.camera.snapTo(this.player.centerX, this.player.centerY, this.level);
        }
        if (res.enteredTube) {
          this.player.enterSpeedTube(res.enteredTube);
        }
        if (res.goalReached) {
          this.goalClearTimer = 1.45;
          this.emitHud();
        }
      }
    }

    // 4. Update Destructible Crates & Crystal Monitors
    for (const d of this.destructibles) {
      if (!d.broken) d.update(dt);
    }

    // 5. Update & Collect Pickups
    for (const pickup of this.pickups) {
      if (pickup.collected) continue;
      pickup.update(this.animTime, dt);
      if (pickup.collectDelay > 0) continue;
      if (
        circleRectOverlap(
          pickup.x,
          pickup.y,
          pickup.radius + 4,
          this.player.x,
          this.player.y,
          this.player.w,
          this.player.h
        )
      ) {
        const res = pickup.collect(this.player, this.bird, this.particles, this.sound);
        this.score += res.scoreDelta;
        if (res.isGem) this.gemsCollected++;
      }
    }

    // 6. Update Robotic Turtles & Player Contact
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const enemyShot = enemy.update(this.player, this.level, this.particles, dt);
      if (enemyShot) {
        this.projectiles.push(enemyShot);
      }

      if (
        aabbOverlap(
          this.player.x + 2,
          this.player.y + 2,
          this.player.w - 4,
          this.player.h - 4,
          enemy.x + 3,
          enemy.y + 4,
          enemy.w - 6,
          enemy.h - 6
        )
      ) {
        this.player.takeDamage(
          1,
          enemy.centerX,
          this.particles,
          this.sound,
          (i, d) => this.camera.shake(i, d)
        );
      }
    }

    // 7. Update Projectiles & Combat Collisions (Enemies + Destructible Crates/Monitors)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      const step = updateProjectile(proj, this.level, this.particles, this.sound, dt);

      if (step.explodedAt && proj.splashRadius > 0) {
        this.applySplashDamage(step.explodedAt.x, step.explodedAt.y, proj.splashRadius, proj.damage);
      }

      if (step.remove) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromPlayer) {
        let removeNow = false;

        // Check enemies
        for (const enemy of this.enemies) {
          if (!enemy.alive || proj.hitIds.has(enemy.id)) continue;
          if (
            circleRectOverlap(proj.x, proj.y, proj.radius, enemy.x, enemy.y, enemy.w, enemy.h)
          ) {
            proj.hitIds.add(enemy.id);
            const killed = enemy.takeDamage(proj.damage, this.particles, this.sound);
            if (killed) {
              this.score += enemy.scoreValue;
              this.camera.shake(4, 0.14);
            }

            if (proj.kind === ProjectileKind.RF_MISSILE) {
              this.particles.emitExplosion(proj.x, proj.y, true, '#ff486c');
              this.sound.playExplosion(true);
              this.camera.shake(5.5, 0.18);
              this.applySplashDamage(proj.x, proj.y, proj.splashRadius, proj.damage * 0.7, enemy.id);
              removeNow = true;
              break;
            }

            if (!proj.pierce) {
              removeNow = true;
              break;
            }
          }
        }

        // Check destructible Crates & Crystal Monitors
        if (!removeNow) {
          for (const d of this.destructibles) {
            if (d.broken || proj.hitIds.has(d.id)) continue;
            if (circleRectOverlap(proj.x, proj.y, proj.radius, d.x, d.y, d.w, d.h)) {
              proj.hitIds.add(d.id);
              const popped = d.takeDamage(proj.damage, this.particles, this.sound);
              if (popped.length > 0) {
                this.pickups.push(...popped);
                this.score += 50;
                this.camera.shake(2.6, 0.1);
              }

              if (proj.kind === ProjectileKind.RF_MISSILE) {
                this.particles.emitExplosion(proj.x, proj.y, true, '#ff486c');
                this.sound.playExplosion(true);
                this.camera.shake(5, 0.16);
                this.applySplashDamage(proj.x, proj.y, proj.splashRadius, proj.damage * 0.7);
                removeNow = true;
                break;
              }

              if (!proj.pierce) {
                removeNow = true;
                break;
              }
            }
          }
        }

        if (removeNow) {
          this.projectiles.splice(i, 1);
        }
      } else {
        // Enemy bolt vs Player
        if (
          circleRectOverlap(
            proj.x,
            proj.y,
            proj.radius,
            this.player.x,
            this.player.y,
            this.player.w,
            this.player.h
          )
        ) {
          this.player.takeDamage(
            1,
            proj.x,
            this.particles,
            this.sound,
            (i2, d2) => this.camera.shake(i2, d2)
          );
          this.particles.emitSparks(proj.x, proj.y, 8, proj.color, 70, 190, 200);
          this.projectiles.splice(i, 1);
        }
      }
    }

    // 8. Update Particles & Calm Velocity-Biased Camera (NO facing snap!)
    this.particles.update(dt);
    this.camera.update(
      this.player.centerX,
      this.player.centerY,
      this.player.vx,
      this.player.vy,
      this.player.grounded,
      this.player.crouching,
      this.level,
      dt
    );
  }

  private applySplashDamage(
    x: number,
    y: number,
    radius: number,
    damage: number,
    ignoreId?: number
  ): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive || enemy.id === ignoreId) continue;
      const dist = Math.hypot(enemy.centerX - x, enemy.centerY - y);
      if (dist <= radius + 16) {
        const killed = enemy.takeDamage(damage, this.particles, this.sound);
        if (killed) this.score += enemy.scoreValue;
      }
    }

    for (const d of this.destructibles) {
      if (d.broken) continue;
      const dist = Math.hypot(d.centerX - x, d.centerY - y);
      if (dist <= radius + 16) {
        const popped = d.takeDamage(damage, this.particles, this.sound);
        if (popped.length > 0) {
          this.pickups.push(...popped);
          this.score += 50;
        }
      }
    }
  }

  private completeStage(): void {
    this.sound.stopMusic();
    const gemBonus = this.gemsCollected * 120;
    const timeBonus = Math.max(0, Math.round((this.level.parTime * 1.9 - this.elapsedTime) * 35));
    const healthBonus = this.player.hp * 250 + this.player.shieldHits * 200;
    const totalScore = this.score + gemBonus + timeBonus + healthBonus;

    let rank: 'S' | 'A' | 'B' | 'C' = 'C';
    if (totalScore >= 8600 && this.elapsedTime <= this.level.parTime * 1.25) {
      rank = 'S';
    } else if (totalScore >= 6000) {
      rank = 'A';
    } else if (totalScore >= 3800) {
      rank = 'B';
    }

    const summary: StageClearSummary = {
      worldTitle: this.level.worldTitle,
      levelTitle: this.level.levelTitle,
      baseScore: this.score,
      gemsCollected: this.gemsCollected,
      totalGems: this.totalGems,
      gemBonus,
      timeSeconds: this.elapsedTime,
      timeBonus,
      hpRemaining: this.player.hp,
      healthBonus,
      totalScore,
      rank,
    };

    this.saveBestRecord(this.level.id, summary);
    this.setScreen(GameScreen.STAGE_CLEAR);
    this.callbacks.onStageClear(summary, Boolean(getNextLevelId(this.level.id)));
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      shieldHits: this.player.shieldHits,
      hasBird: this.player.hasBird,
      weapon: this.player.weapon,
      ammo: { ...this.player.ammo },
      score: this.score,
      gems: this.gemsCollected,
      totalGems: this.totalGems,
      elapsedTime: this.elapsedTime,
      speedRatio: this.player.speedRatio,
      worldTitle: this.level.worldTitle,
      levelTitle: this.level.levelTitle,
      checkpointReached: this.checkpointsHit,
    });
  }

  private render(): void {
    this.renderer.render({
      level: this.level,
      camera: this.camera,
      player: this.player,
      bird: this.bird,
      enemies: this.enemies,
      pickups: this.pickups,
      props: this.props,
      destructibles: this.destructibles,
      projectiles: this.projectiles,
      particles: this.particles,
      time: this.animTime,
      dt: this.lastFrameDt,
      renderAlpha: this.renderAlpha,
    });
  }
}

function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function circleRectOverlap(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}
