import { TILE_SIZE } from './constants';
import type { LevelData } from '../levels/LevelTypes';

export class Camera {
  x = 0;
  y = 0;
  width = 960;
  height = 540;

  private lookAheadX = 110;
  private lookAheadY = 0;
  private shakeIntensity = 0;
  private shakeTimer = 0;
  private shakeOffsetX = 0;
  private shakeOffsetY = 0;

  setViewport(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  snapTo(targetX: number, targetY: number, facing: 1 | -1, level: LevelData): void {
    this.lookAheadX = facing * Math.min(130, this.width * 0.16);
    this.lookAheadY = 0;
    this.x = targetX + this.lookAheadX - this.width * 0.5;
    this.y = targetY - this.height * 0.54;
    this.clampToLevel(level);
  }

  shake(intensity: number, duration = 0.22): void {
    if (intensity >= this.shakeIntensity) {
      this.shakeIntensity = intensity;
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }
  }

  update(
    targetX: number,
    targetY: number,
    targetVx: number,
    facing: 1 | -1,
    crouching: boolean,
    level: LevelData,
    dt: number
  ): void {
    // Dynamic forward look-ahead so high-speed movement gives generous reaction window
    const speedFactor = Math.min(1, Math.abs(targetVx) / 420);
    const baseLead = this.width * 0.125;
    const speedLead = this.width * 0.085 * speedFactor;
    const desiredLookAheadX = facing * (baseLead + speedLead);
    const lookSmooth = 1 - Math.exp(-5.5 * dt);
    this.lookAheadX += (desiredLookAheadX - this.lookAheadX) * lookSmooth;

    const desiredLookAheadY = crouching ? 46 : -14;
    this.lookAheadY += (desiredLookAheadY - this.lookAheadY) * (1 - Math.exp(-4.5 * dt));

    const desiredX = targetX + this.lookAheadX - this.width * 0.5;
    const desiredY = targetY + this.lookAheadY - this.height * 0.54;

    // Fast horizontal follow, smoother vertical follow with gentle deadzone feel
    const followX = 1 - Math.exp(-9.5 * dt);
    const followY = 1 - Math.exp(-6.5 * dt);

    this.x += (desiredX - this.x) * followX;
    this.y += (desiredY - this.y) * followY;

    this.clampToLevel(level);

    // Screen shake decay
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer > 0 ? this.shakeIntensity : 0;
      this.shakeOffsetX = (Math.random() * 2 - 1) * decay;
      this.shakeOffsetY = (Math.random() * 2 - 1) * decay;
      this.shakeIntensity *= Math.exp(-9 * dt);
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.shakeIntensity = 0;
    }
  }

  get renderX(): number {
    return Math.round(this.x + this.shakeOffsetX);
  }

  get renderY(): number {
    return Math.round(this.y + this.shakeOffsetY);
  }

  private clampToLevel(level: LevelData): void {
    const worldW = level.width * TILE_SIZE;
    const worldH = level.height * TILE_SIZE;
    const maxX = Math.max(0, worldW - this.width);
    const maxY = Math.max(0, worldH - this.height);
    this.x = Math.max(0, Math.min(maxX, this.x));
    this.y = Math.max(0, Math.min(maxY, this.y));
  }
}
