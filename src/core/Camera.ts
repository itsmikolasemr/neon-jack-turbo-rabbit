import { TILE_SIZE } from './constants';
import { CAMERA_CONFIG, MOVEMENT_CONFIG } from './physicsConfig';
import type { LevelData } from '../levels/LevelTypes';

/**
 * Rock-steady, jerk-free 2D Action Platformer Camera.
 * - Zero facing-based snapping: look-ahead is strictly tied to heavily smoothed velocity (`smoothedVx`).
 * - Horizontal deadzone (±52px) keeps micro-movements completely still.
 * - Per-second horizontal & vertical speed clamps guarantee the viewport can never whip or oscillate.
 * - Platform-aware vertical tracking ignores small hops and follows smoothly on new landings or fast falls.
 */
export class Camera {
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  width = 1109;
  height: number = CAMERA_CONFIG.TARGET_LOGICAL_HEIGHT;

  // World-space deadzone focus anchor
  private focusX = 0;
  private focusY = 0;

  // Heavily smoothed horizontal velocity (never driven by facing sign!)
  private smoothedVx = 0;
  private lookAheadX = 0;
  private lookAheadY = 0;

  // Screen shake
  private shakeIntensity = 0;
  private shakeTimer = 0;
  private shakeOffsetX = 0;
  private shakeOffsetY = 0;

  // Sub-frame interpolation factor for 120Hz ProMotion / 144Hz smoothness
  private renderAlpha = 1;

  setViewport(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  capturePrevious(): void {
    this.prevX = this.x;
    this.prevY = this.y;
  }

  setRenderAlpha(alpha: number): void {
    this.renderAlpha = Math.max(0, Math.min(1, alpha));
  }

  snapTo(targetX: number, targetY: number, level: LevelData): void {
    this.focusX = targetX;
    this.focusY = targetY;
    this.smoothedVx = 0;
    this.lookAheadX = 0;
    this.lookAheadY = 0;
    this.x = this.focusX - this.width * 0.5;
    this.y = this.focusY - this.height * CAMERA_CONFIG.VERTICAL_ANCHOR_RATIO;
    this.clampToLevel(level);
    this.prevX = this.x;
    this.prevY = this.y;
  }

  shake(intensity: number, duration = 0.2): void {
    if (intensity >= this.shakeIntensity) {
      this.shakeIntensity = intensity;
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }
  }

  update(
    targetX: number,
    targetY: number,
    targetVx: number,
    targetVy: number,
    grounded: boolean,
    crouching: boolean,
    level: LevelData,
    dt: number
  ): void {
    // 1. Horizontal deadzone (±52px): tiny left/right platform adjustments never move focusX
    const deadX = CAMERA_CONFIG.DEADZONE_HALF_WIDTH;
    if (targetX > this.focusX + deadX) {
      this.focusX = targetX - deadX;
    } else if (targetX < this.focusX - deadX) {
      this.focusX = targetX + deadX;
    }

    // 2. Purely velocity-based gentle look-ahead (NO facing multiplier -> zero turnaround whip!)
    const velAlpha = 1 - Math.exp(-CAMERA_CONFIG.VELOCITY_SMOOTH_RATE * dt);
    this.smoothedVx += (targetVx - this.smoothedVx) * velAlpha;

    // Tiny deadband near 0 velocity so camera settles completely steady when idle
    const effectiveVx = Math.abs(this.smoothedVx) < 12 ? 0 : this.smoothedVx;
    const velNorm = Math.max(
      -1,
      Math.min(1, effectiveVx / MOVEMENT_CONFIG.SPRINT_MAX_SPEED)
    );
    this.lookAheadX = velNorm * CAMERA_CONFIG.MAX_LOOK_AHEAD;

    // 3. Calm platform-aware vertical focus tracking
    if (grounded) {
      // Smoothly settle onto new platform height when landing
      const gAlpha = 1 - Math.exp(-CAMERA_CONFIG.FOLLOW_GROUND_Y * dt);
      this.focusY += (targetY - this.focusY) * gAlpha;
    } else {
      // Airborne: ignore normal jump arcs inside generous vertical band
      const isFallingFast = targetVy >= CAMERA_CONFIG.FAST_FALL_THRESHOLD;
      if (isFallingFast && targetY > this.focusY + 28) {
        const fAlpha = 1 - Math.exp(-CAMERA_CONFIG.FOLLOW_FAST_FALL_Y * dt);
        this.focusY += (targetY - this.focusY) * fAlpha;
      } else if (targetY < this.focusY - CAMERA_CONFIG.AIR_DEADZONE_UP) {
        const desiredUp = targetY + CAMERA_CONFIG.AIR_DEADZONE_UP;
        const aAlpha = 1 - Math.exp(-CAMERA_CONFIG.FOLLOW_AIR_Y * dt);
        this.focusY += (desiredUp - this.focusY) * aAlpha;
      } else if (targetY > this.focusY + CAMERA_CONFIG.AIR_DEADZONE_DOWN) {
        const desiredDown = targetY - CAMERA_CONFIG.AIR_DEADZONE_DOWN;
        const aAlpha = 1 - Math.exp(-CAMERA_CONFIG.FOLLOW_AIR_Y * 1.4 * dt);
        this.focusY += (desiredDown - this.focusY) * aAlpha;
      }
    }

    const desiredLookAheadY = crouching ? CAMERA_CONFIG.CROUCH_PEEK_OFFSET : -8;
    const crouchAlpha = 1 - Math.exp(-CAMERA_CONFIG.CROUCH_SMOOTH * dt);
    this.lookAheadY += (desiredLookAheadY - this.lookAheadY) * crouchAlpha;

    // 4. Smoothly advance camera position WITH hard per-second max speed clamps
    const desiredX = this.focusX + this.lookAheadX - this.width * 0.5;
    const desiredY =
      this.focusY + this.lookAheadY - this.height * CAMERA_CONFIG.VERTICAL_ANCHOR_RATIO;

    const rawStepX = (desiredX - this.x) * (1 - Math.exp(-CAMERA_CONFIG.FOLLOW_SMOOTH_X * dt));
    // Allow slightly higher speed cap only if player is being launched by boost/spring
    const dynamicMaxSpeedX = Math.max(
      CAMERA_CONFIG.MAX_CAMERA_SPEED_X,
      Math.abs(targetVx) * 1.08
    );
    const maxStepX = dynamicMaxSpeedX * dt;
    this.x += Math.max(-maxStepX, Math.min(maxStepX, rawStepX));

    const yRate =
      !grounded && targetVy >= CAMERA_CONFIG.FAST_FALL_THRESHOLD
        ? CAMERA_CONFIG.FOLLOW_FAST_FALL_Y
        : CAMERA_CONFIG.FOLLOW_GROUND_Y;
    const rawStepY = (desiredY - this.y) * (1 - Math.exp(-yRate * dt));
    const maxStepY =
      Math.max(CAMERA_CONFIG.MAX_CAMERA_SPEED_Y, Math.abs(targetVy) * 0.95) * dt;
    this.y += Math.max(-maxStepY, Math.min(maxStepY, rawStepY));

    this.clampToLevel(level);

    // 5. Screen shake decay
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
    const ix = this.prevX + (this.x - this.prevX) * this.renderAlpha;
    return ix + this.shakeOffsetX;
  }

  get renderY(): number {
    const iy = this.prevY + (this.y - this.prevY) * this.renderAlpha;
    return iy + this.shakeOffsetY;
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
