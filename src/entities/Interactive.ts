import { PHYSICS, SCORE_VALUES, TILE_SIZE } from '../core/constants';
import type { Vec2 } from '../core/types';
import { PropKind } from '../levels/LevelTypes';
import type { PropSpawn } from '../levels/LevelTypes';
import type { Player } from './Player';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';

export interface PropInteractResult {
  scoreDelta: number;
  checkpointHit: boolean;
  goalReached: boolean;
  warpedTo?: Vec2;
  enteredTube?: InteractiveProp;
}

export class InteractiveProp {
  kind: PropKind;
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  activated = false;
  cooldown = 0;
  bounceAnim = 0;
  spinSpeed = 0;
  spinAngle = 0;

  // Interactive Vine pendulum state
  anchorX = 0;
  anchorY = 0;
  vineLength = TILE_SIZE * 4;
  vineAngle = 0;
  vineAngVel = 0;

  // Magic Top Hat destination
  targetX = 0;
  targetY = 0;
  warpLabel = 'SECRET!';

  // Speed Tube polyline waypoints (World 2 Neon Metro)
  tubePoints: Vec2[] = [];
  tubeSegLengths: number[] = [];
  tubeTotalLength = 0;

  // Custom bounce strength (World 4 Bouncy Mushrooms)
  customBounceVy: number = PHYSICS.SPRING_UP_VY;

  constructor(spawn: PropSpawn, index: number) {
    this.kind = spawn.kind;
    this.id = spawn.id ?? `${spawn.kind}_${index}`;

    if (spawn.kind === PropKind.CHECKPOINT || spawn.kind === PropKind.GOAL_SIGN) {
      this.w = 44;
      this.h = 78;
      this.x = spawn.tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
      this.y = (spawn.ty + 1) * TILE_SIZE - this.h;
    } else if (spawn.kind === PropKind.BOOST_RIGHT || spawn.kind === PropKind.BOOST_LEFT) {
      this.w = TILE_SIZE * 1.4;
      this.h = 18;
      this.x = spawn.tx * TILE_SIZE - TILE_SIZE * 0.2;
      this.y = (spawn.ty + 1) * TILE_SIZE - this.h;
    } else if (spawn.kind === PropKind.VINE) {
      this.vineLength = (spawn.lengthTiles ?? 4.2) * TILE_SIZE;
      this.anchorX = spawn.tx * TILE_SIZE + TILE_SIZE * 0.5;
      this.anchorY = spawn.ty * TILE_SIZE + 8;
      this.w = 36;
      this.h = this.vineLength;
      this.x = this.anchorX - this.w * 0.5;
      this.y = this.anchorY;
      this.vineAngle = Math.sin(index * 1.7) * 0.12;
    } else if (spawn.kind === PropKind.MAGIC_HAT) {
      this.w = 46;
      this.h = 44;
      this.x = spawn.tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
      this.y = (spawn.ty + 1) * TILE_SIZE - this.h;
      this.targetX = (spawn.targetTx ?? spawn.tx) * TILE_SIZE + TILE_SIZE * 0.5;
      this.targetY = (spawn.targetTy ?? spawn.ty) * TILE_SIZE + TILE_SIZE * 0.5;
      this.warpLabel = spawn.warpLabel ?? 'MAGIC WARP!';
    } else if (spawn.kind === PropKind.SPEED_TUBE) {
      this.w = 44;
      this.h = 44;
      this.x = spawn.tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
      this.y = spawn.ty * TILE_SIZE + (TILE_SIZE - this.h) * 0.5;
      const raw = spawn.tubePath ?? [
        { x: spawn.tx, y: spawn.ty },
        { x: spawn.tx + 12, y: spawn.ty },
      ];
      this.tubePoints = raw.map((pt) => ({
        x: pt.x * TILE_SIZE + TILE_SIZE * 0.5,
        y: pt.y * TILE_SIZE + TILE_SIZE * 0.5,
      }));
      this.tubeSegLengths = [];
      this.tubeTotalLength = 0;
      for (let i = 0; i < this.tubePoints.length - 1; i++) {
        const len = Math.hypot(
          this.tubePoints[i + 1].x - this.tubePoints[i].x,
          this.tubePoints[i + 1].y - this.tubePoints[i].y
        );
        this.tubeSegLengths.push(len);
        this.tubeTotalLength += len;
      }
    } else if (spawn.kind === PropKind.BOUNCY_MUSHROOM) {
      this.w = 62;
      this.h = 38;
      this.x = spawn.tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
      this.y = (spawn.ty + 1) * TILE_SIZE - this.h;
      this.customBounceVy = spawn.bounceVy ?? -1110;
    } else {
      // Springs
      this.w = 42;
      this.h = 26;
      this.x = spawn.tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
      this.y = (spawn.ty + 1) * TILE_SIZE - this.h;
    }
  }

  get centerX(): number {
    return this.x + this.w * 0.5;
  }

  get centerY(): number {
    return this.y + this.h * 0.5;
  }

  /** World point along an interactive swaying VINE at normalized ratio (0 = top anchor, 1 = bottom tip). */
  getVinePoint(ratio: number): Vec2 {
    const r = Math.max(0, Math.min(1, ratio));
    const len = this.vineLength * r;
    // Slight natural curve along the lower half of the hanging vine
    const bend = this.vineAngle * (0.85 + 0.25 * r);
    return {
      x: this.anchorX + Math.sin(bend) * len,
      y: this.anchorY + Math.cos(bend) * len,
    };
  }

  /** Samples world position & unit tangent vector along a World 2 Speed Tube at pixel distance `dist`. */
  sampleTubeAt(dist: number): { x: number; y: number; dx: number; dy: number } {
    if (this.tubePoints.length < 2) {
      return { x: this.centerX, y: this.centerY, dx: 1, dy: 0 };
    }
    let rem = Math.max(0, Math.min(this.tubeTotalLength, dist));
    for (let i = 0; i < this.tubeSegLengths.length; i++) {
      const segLen = this.tubeSegLengths[i] || 1;
      if (rem <= segLen || i === this.tubeSegLengths.length - 1) {
        const t = Math.max(0, Math.min(1, rem / segLen));
        const a = this.tubePoints[i];
        const b = this.tubePoints[i + 1];
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          dx: (b.x - a.x) / segLen,
          dy: (b.y - a.y) / segLen,
        };
      }
      rem -= segLen;
    }
    const last = this.tubePoints[this.tubePoints.length - 1];
    return { x: last.x, y: last.y, dx: 1, dy: 0 };
  }

  update(dt: number, isHeldByPlayer = false): void {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.bounceAnim > 0) this.bounceAnim = Math.max(0, this.bounceAnim - dt * 3.8);
    if (this.spinSpeed > 0) {
      this.spinAngle += this.spinSpeed * dt;
      this.spinSpeed = Math.max(0, this.spinSpeed - dt * 16);
      if (this.spinSpeed === 0) this.spinAngle = 0;
    }

    if (this.kind === PropKind.VINE) {
      // Gentle natural pendulum physics
      const gravityRestore = -11.5 * Math.sin(this.vineAngle);
      this.vineAngVel += gravityRestore * dt;
      this.vineAngVel *= Math.pow(isHeldByPlayer ? 0.985 : 0.96, dt * 60);
      this.vineAngle += this.vineAngVel * dt;
      this.vineAngle = Math.max(-0.92, Math.min(0.92, this.vineAngle));
    }
  }

  interact(
    player: Player,
    particles: ParticleSystem,
    sound: SoundEngine,
    onCameraShake: (intensity: number, duration?: number) => void
  ): PropInteractResult {
    const noop: PropInteractResult = { scoreDelta: 0, checkpointHit: false, goalReached: false };
    if (this.cooldown > 0) return noop;

    switch (this.kind) {
      case PropKind.SPRING_UP:
        player.launch(null, PHYSICS.SPRING_UP_VY, 0.34);
        this.bounceAnim = 1;
        this.cooldown = 0.16;
        sound.playSpring(false);
        particles.emitRing(this.centerX, this.y, '#3df8ff', 54, 0.25);
        particles.emitSparks(this.centerX, this.y, 12, '#ff4d6d', 110, 270, 260);
        onCameraShake(3, 0.1);
        return noop;

      case PropKind.SPRING_DIAG_RIGHT:
        player.facing = 1;
        player.launch(PHYSICS.SPRING_DIAG_VX, PHYSICS.SPRING_DIAG_VY, 0.52);
        this.bounceAnim = 1;
        this.cooldown = 0.2;
        sound.playSpring(true);
        particles.emitRing(this.centerX, this.y, '#ffe04b', 62, 0.28);
        particles.emitSparks(this.centerX, this.y, 16, '#3df8ff', 140, 320, 220);
        onCameraShake(4.2, 0.14);
        return noop;

      case PropKind.SPRING_DIAG_LEFT:
        player.facing = -1;
        player.launch(-PHYSICS.SPRING_DIAG_VX, PHYSICS.SPRING_DIAG_VY, 0.52);
        this.bounceAnim = 1;
        this.cooldown = 0.2;
        sound.playSpring(true);
        particles.emitRing(this.centerX, this.y, '#ffe04b', 62, 0.28);
        particles.emitSparks(this.centerX, this.y, 16, '#3df8ff', 140, 320, 220);
        onCameraShake(4.2, 0.14);
        return noop;

      case PropKind.BOUNCY_MUSHROOM:
        player.launch(null, this.customBounceVy, 0.34);
        this.bounceAnim = 1;
        this.cooldown = 0.18;
        sound.playMushroomBounce();
        particles.emitRing(this.centerX, this.y + 4, '#ffb838', 62, 0.28);
        particles.emitSparks(this.centerX, this.y + 4, 14, '#ffe570', 90, 240, 200);
        onCameraShake(3.2, 0.12);
        return noop;

      case PropKind.BOOST_RIGHT:
      case PropKind.BOOST_LEFT: {
        const dir = this.kind === PropKind.BOOST_RIGHT ? 1 : -1;
        player.facing = dir;
        player.vx = dir * PHYSICS.BOOST_PAD_SPEED;
        player.boostTimer = 0.65;
        this.bounceAnim = 1;
        this.cooldown = 0.28;
        sound.playBoost();
        particles.emitSparks(this.centerX, this.y, 14, '#38f8ff', 130, 310, 120);
        particles.emitRing(this.centerX, this.y, '#35ff96', 48, 0.22);
        return noop;
      }

      case PropKind.MAGIC_HAT: {
        if (player.warpCooldown > 0) return noop;
        this.cooldown = 0.7;
        this.bounceAnim = 1;
        player.warpCooldown = 0.75;
        // Star-burst VFX at entry hat & destination!
        sound.playMagicWarp();
        particles.emitRing(this.centerX, this.centerY, '#d86bff', 68, 0.38);
        particles.emitSparks(this.centerX, this.centerY, 22, '#ffe55c', 90, 280, 110);
        particles.emitRing(this.targetX, this.targetY, '#ffe55c', 74, 0.42);
        particles.emitSparks(this.targetX, this.targetY, 24, '#d86bff', 95, 290, 110);
        particles.addFloatingText(this.targetX, this.targetY - 26, this.warpLabel, '#ffe866', 1.2);
        onCameraShake(3.5, 0.14);
        return {
          scoreDelta: 150,
          checkpointHit: false,
          goalReached: false,
          warpedTo: { x: this.targetX, y: this.targetY },
        };
      }

      case PropKind.SPEED_TUBE: {
        if (player.activeTube || player.tubeCooldown > 0) return noop;
        this.cooldown = 0.4;
        sound.playSpeedTube();
        particles.emitRing(this.centerX, this.centerY, '#48f8ff', 58, 0.28);
        particles.emitSparks(this.centerX, this.centerY, 16, '#48f8ff', 110, 290, 80);
        return {
          scoreDelta: 50,
          checkpointHit: false,
          goalReached: false,
          enteredTube: this,
        };
      }

      case PropKind.CHECKPOINT:
        if (!this.activated) {
          this.activated = true;
          this.spinSpeed = 28;
          player.spawnX = this.centerX - player.w * 0.5;
          player.spawnY = this.y + this.h - PHYSICS.PLAYER_HEIGHT - 2;
          sound.playCheckpoint();
          particles.emitRing(this.centerX, this.y + 20, '#35ff96', 76, 0.4);
          particles.emitSparks(this.centerX, this.y + 20, 22, '#35ff96', 110, 290, 220);
          particles.addFloatingText(this.centerX, this.y - 12, 'CHECKPOINT!', '#42ff9e', 1.25);
          return { scoreDelta: SCORE_VALUES.CHECKPOINT, checkpointHit: true, goalReached: false };
        }
        return noop;

      case PropKind.GOAL_SIGN:
        if (!this.activated) {
          this.activated = true;
          this.spinSpeed = 42;
          sound.playVictory();
          particles.emitExplosion(this.centerX, this.y + 18, true, '#35ff96');
          particles.emitSparks(this.centerX, this.y + 18, 36, '#38f8ff', 140, 360, 240);
          particles.emitSparks(this.centerX, this.y + 18, 28, '#ffe552', 120, 340, 220);
          particles.addFloatingText(this.centerX, this.y - 22, 'STAGE CLEAR!', '#ffe959', 1.45);
          onCameraShake(6, 0.25);
          return { scoreDelta: 0, checkpointHit: false, goalReached: true };
        }
        return noop;

      default:
        return noop;
    }
  }
}
