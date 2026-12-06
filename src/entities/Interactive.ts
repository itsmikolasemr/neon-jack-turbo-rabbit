import { PHYSICS, SCORE_VALUES, TILE_SIZE } from '../core/constants';
import { PropKind } from '../levels/LevelTypes';
import type { PropSpawn } from '../levels/LevelTypes';
import type { Player } from './Player';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';

export class InteractiveProp {
  kind: PropKind;
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  activated = false;
  cooldown = 0;
  bounceAnim = 0; // 0..1 spring extension or signpost spin
  spinSpeed = 0;
  spinAngle = 0;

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

  update(dt: number): void {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.bounceAnim > 0) this.bounceAnim = Math.max(0, this.bounceAnim - dt * 3.8);
    if (this.spinSpeed > 0) {
      this.spinAngle += this.spinSpeed * dt;
      this.spinSpeed = Math.max(0, this.spinSpeed - dt * 16);
      if (this.spinSpeed === 0) {
        this.spinAngle = 0;
      }
    }
  }

  interact(
    player: Player,
    particles: ParticleSystem,
    sound: SoundEngine,
    onCameraShake: (intensity: number, duration?: number) => void
  ): { scoreDelta: number; checkpointHit: boolean; goalReached: boolean } {
    if (this.cooldown > 0) {
      return { scoreDelta: 0, checkpointHit: false, goalReached: false };
    }

    switch (this.kind) {
      case PropKind.SPRING_UP:
        player.launch(null, PHYSICS.SPRING_UP_VY, 0.34);
        this.bounceAnim = 1;
        this.cooldown = 0.16;
        sound.playSpring(false);
        particles.emitRing(this.centerX, this.y, '#3df8ff', 54, 0.25);
        particles.emitSparks(this.centerX, this.y, 12, '#ff4d6d', 110, 270, 260);
        onCameraShake(3, 0.1);
        return { scoreDelta: 0, checkpointHit: false, goalReached: false };

      case PropKind.SPRING_DIAG_RIGHT:
        player.facing = 1;
        player.launch(PHYSICS.SPRING_DIAG_VX, PHYSICS.SPRING_DIAG_VY, 0.52);
        this.bounceAnim = 1;
        this.cooldown = 0.2;
        sound.playSpring(true);
        particles.emitRing(this.centerX, this.y, '#ffe04b', 62, 0.28);
        particles.emitSparks(this.centerX, this.y, 16, '#3df8ff', 140, 320, 220);
        onCameraShake(4.2, 0.14);
        return { scoreDelta: 0, checkpointHit: false, goalReached: false };

      case PropKind.SPRING_DIAG_LEFT:
        player.facing = -1;
        player.launch(-PHYSICS.SPRING_DIAG_VX, PHYSICS.SPRING_DIAG_VY, 0.52);
        this.bounceAnim = 1;
        this.cooldown = 0.2;
        sound.playSpring(true);
        particles.emitRing(this.centerX, this.y, '#ffe04b', 62, 0.28);
        particles.emitSparks(this.centerX, this.y, 16, '#3df8ff', 140, 320, 220);
        onCameraShake(4.2, 0.14);
        return { scoreDelta: 0, checkpointHit: false, goalReached: false };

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
        return { scoreDelta: 0, checkpointHit: false, goalReached: false };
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
        return { scoreDelta: 0, checkpointHit: false, goalReached: false };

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
        return { scoreDelta: 0, checkpointHit: false, goalReached: false };
    }
  }
}
