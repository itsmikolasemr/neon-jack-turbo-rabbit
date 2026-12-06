import { TILE_SIZE } from './constants';
import { CAMERA_CONFIG, MOVEMENT_CONFIG } from './physicsConfig';
import type { LevelData } from '../levels/LevelTypes';

export class Camera {
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  width = 1109;
  height: number = CAMERA_CONFIG.TARGET_LOGICAL_HEIGHT;

  // Deadzone focus anchor in world space
  private focusX = 0;
  private focusY = 0;

  // Gradual look-ahead state with turnaround delay so quick taps never whip the camera
  private lookAheadX = 0;
  private lookAheadY = 0;
  private committedFacing: 1 | -1 = 1;
  private pendingFacing: 1 | -1 = 1;
  private turnHoldTimer = 0;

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

  snapTo(targetX: number, targetY: number, facing: 1 | -1, level: LevelData): void {
    this.focusX = targetX;
    this.focusY = targetY;
    this.committedFacing = facing;
    this.pendingFacing = facing;
    this.turnHoldTimer = 0;
    this.lookAheadX = facing * CAMERA_CONFIG.LOOK_AHEAD_BASE;
    this.lookAheadY = 0;
    this.x = this.focusX + this.lookAheadX - this.width * 0.5;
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
    facing: 1 | -1,
    crouching: boolean,
    level: LevelData,
    dt: number
  ): void {
    // 1. Horizontal & vertical deadzone: small micro-movements do not shift the camera focus
    const deadX = CAMERA_CONFIG.DEADZONE_HALF_WIDTH;
    if (targetX > this.focusX + deadX) {
      this.focusX = targetX - deadX;
    } else if (targetX < this.focusX - deadX) {
      this.focusX = targetX + deadX;
    }

    if (targetY < this.focusY - CAMERA_CONFIG.DEADZONE_UP) {
      this.focusY = targetY + CAMERA_CONFIG.DEADZONE_UP;
    } else if (targetY > this.focusY + CAMERA_CONFIG.DEADZONE_DOWN) {
      this.focusY = targetY - CAMERA_CONFIG.DEADZONE_DOWN;
    }

    // 2. Gradual look-ahead with turnaround grace period (prevents camera whip on quick turns)
    if (facing !== this.committedFacing) {
      if (facing === this.pendingFacing) {
        this.turnHoldTimer += dt;
        if (this.turnHoldTimer >= CAMERA_CONFIG.LOOK_AHEAD_TURN_DELAY) {
          this.committedFacing = facing;
          this.turnHoldTimer = 0;
        }
      } else {
        this.pendingFacing = facing;
        this.turnHoldTimer = 0;
      }
    } else {
      this.pendingFacing = facing;
      this.turnHoldTimer = 0;
    }

    // Extra look-ahead only grows when moving steadily toward sprint speed in committed direction
    const directionalSpeed = Math.max(0, targetVx * this.committedFacing);
    const sprintNorm = Math.min(
      1,
      Math.max(
        0,
        (directionalSpeed - MOVEMENT_CONFIG.BASE_MAX_RUN_SPEED * 0.65) /
          (MOVEMENT_CONFIG.SPRINT_MAX_SPEED - MOVEMENT_CONFIG.BASE_MAX_RUN_SPEED * 0.65)
      )
    );
    const desiredLookAheadX =
      this.committedFacing *
      (CAMERA_CONFIG.LOOK_AHEAD_BASE + CAMERA_CONFIG.LOOK_AHEAD_SPRINT_EXTRA * sprintNorm);

    const lookSmooth = 1 - Math.exp(-CAMERA_CONFIG.LOOK_AHEAD_SMOOTH * dt);
    this.lookAheadX += (desiredLookAheadX - this.lookAheadX) * lookSmooth;

    const desiredLookAheadY = crouching ? CAMERA_CONFIG.CROUCH_PEEK_OFFSET : -8;
    const crouchSmooth = 1 - Math.exp(-CAMERA_CONFIG.CROUCH_SMOOTH * dt);
    this.lookAheadY += (desiredLookAheadY - this.lookAheadY) * crouchSmooth;

    // 3. Soft, buttery horizontal & vertical camera follow
    const desiredX = this.focusX + this.lookAheadX - this.width * 0.5;
    const desiredY = this.focusY + this.lookAheadY - this.height * CAMERA_CONFIG.VERTICAL_ANCHOR_RATIO;

    const followX = 1 - Math.exp(-CAMERA_CONFIG.FOLLOW_SMOOTH_X * dt);
    const followY = 1 - Math.exp(-CAMERA_CONFIG.FOLLOW_SMOOTH_Y * dt);

    this.x += (desiredX - this.x) * followX;
    this.y += (desiredY - this.y) * followY;

    this.clampToLevel(level);

    // 4. Screen shake decay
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
