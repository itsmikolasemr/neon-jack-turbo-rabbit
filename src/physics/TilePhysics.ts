import { TILE_SIZE } from '../core/constants';
import { TileType } from '../levels/LevelTypes';
import type { LevelData } from '../levels/LevelTypes';
import type { Vec2 } from '../core/types';

export interface PhysicsBody {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  grounded: boolean;
  onSlope: boolean;
  slopeGrad: number; // dy/dx (-1, -0.5, 0, +0.5, +1)
  slopeAngle: number;
  hitWall: -1 | 0 | 1;
  hitCeiling: boolean;
  onBridge: boolean;
}

export function getTile(level: LevelData, tx: number, ty: number): TileType {
  if (tx < 0 || tx >= level.width) return TileType.SOLID_DIRT;
  if (ty < 0) return TileType.EMPTY;
  if (ty >= level.height) return TileType.EMPTY;
  return level.tiles[ty * level.width + tx] as TileType;
}

export function isFullSolid(tile: TileType): boolean {
  return (
    tile === TileType.SOLID_GRASS ||
    tile === TileType.SOLID_DIRT ||
    tile === TileType.SOLID_CRYSTAL
  );
}

export function isSlope(tile: TileType): boolean {
  return (
    tile === TileType.SLOPE_UP_1 ||
    tile === TileType.SLOPE_DOWN_1 ||
    tile === TileType.SLOPE_UP_LOW ||
    tile === TileType.SLOPE_UP_HIGH ||
    tile === TileType.SLOPE_DOWN_HIGH ||
    tile === TileType.SLOPE_DOWN_LOW
  );
}

export function isHazard(tile: TileType): boolean {
  return tile === TileType.SPIKES;
}

/**
 * Returns the world Y surface height and gradient (dy/dx) of a slope tile at local X in [0, TILE_SIZE].
 */
export function getSlopeSurface(
  tile: TileType,
  ty: number,
  localX: number
): { y: number; grad: number; normal: Vec2 } | null {
  const lx = Math.max(0, Math.min(TILE_SIZE, localX));
  const top = ty * TILE_SIZE;
  const bottom = top + TILE_SIZE;
  const mid = top + TILE_SIZE * 0.5;

  switch (tile) {
    case TileType.SLOPE_UP_1: {
      const inv = 1 / Math.SQRT2;
      return { y: bottom - lx, grad: -1, normal: { x: -inv, y: -inv } };
    }
    case TileType.SLOPE_DOWN_1: {
      const inv = 1 / Math.SQRT2;
      return { y: top + lx, grad: 1, normal: { x: inv, y: -inv } };
    }
    case TileType.SLOPE_UP_LOW: {
      const inv = 1 / Math.hypot(0.5, 1);
      return { y: bottom - 0.5 * lx, grad: -0.5, normal: { x: -0.5 * inv, y: -inv } };
    }
    case TileType.SLOPE_UP_HIGH: {
      const inv = 1 / Math.hypot(0.5, 1);
      return { y: mid - 0.5 * lx, grad: -0.5, normal: { x: -0.5 * inv, y: -inv } };
    }
    case TileType.SLOPE_DOWN_HIGH: {
      const inv = 1 / Math.hypot(0.5, 1);
      return { y: top + 0.5 * lx, grad: 0.5, normal: { x: 0.5 * inv, y: -inv } };
    }
    case TileType.SLOPE_DOWN_LOW: {
      const inv = 1 / Math.hypot(0.5, 1);
      return { y: mid + 0.5 * lx, grad: 0.5, normal: { x: 0.5 * inv, y: -inv } };
    }
    default:
      return null;
  }
}

/**
 * Checks whether a single world point (px, py) lies inside solid geometry (full solid or below a slope surface).
 */
export function isSolidPoint(level: LevelData, px: number, py: number): boolean {
  const tx = Math.floor(px / TILE_SIZE);
  const ty = Math.floor(py / TILE_SIZE);
  const tile = getTile(level, tx, ty);
  if (isFullSolid(tile)) return true;
  if (isSlope(tile)) {
    const localX = px - tx * TILE_SIZE;
    const surf = getSlopeSurface(tile, ty, localX);
    if (surf && py >= surf.y) return true;
  }
  return false;
}

/**
 * Returns the surface normal at point (px, py) for bouncing projectiles off slopes and walls.
 */
export function getImpactNormal(
  level: LevelData,
  px: number,
  py: number,
  vx: number,
  vy: number
): Vec2 {
  const tx = Math.floor(px / TILE_SIZE);
  const ty = Math.floor(py / TILE_SIZE);
  const tile = getTile(level, tx, ty);
  if (isSlope(tile)) {
    const surf = getSlopeSurface(tile, ty, px - tx * TILE_SIZE);
    if (surf) return surf.normal;
  }
  // Probe axis separation for full solid blocks
  const hitX = isSolidPoint(level, px, py - Math.sign(vy) * 6);
  const hitY = isSolidPoint(level, px - Math.sign(vx) * 6, py);
  if (hitX && !hitY) return { x: -Math.sign(vx) || 1, y: 0 };
  if (hitY && !hitX) return { x: 0, y: -Math.sign(vy) || -1 };
  return Math.abs(vx) > Math.abs(vy)
    ? { x: -Math.sign(vx) || 1, y: 0 }
    : { x: 0, y: -Math.sign(vy) || -1 };
}

/**
 * Resolves high-speed platformer movement against solid blocks, slopes, and one-way bridges.
 */
export function moveAndCollide(
  body: PhysicsBody,
  level: LevelData,
  dt: number,
  dropThroughBridge: boolean
): void {
  const wasGrounded = body.grounded;
  const prevBottom = body.y + body.h;

  body.hitWall = 0;
  body.hitCeiling = false;
  body.grounded = false;
  body.onSlope = false;
  body.onBridge = false;
  body.slopeGrad = 0;
  body.slopeAngle = 0;

  // --- 1. HORIZONTAL PASS ---
  body.x += body.vx * dt;

  // Clamp strictly to world left/right bounds
  const maxWorldX = level.width * TILE_SIZE - body.w;
  if (body.x < 0) {
    body.x = 0;
    body.vx = 0;
    body.hitWall = -1;
  } else if (body.x > maxWorldX) {
    body.x = maxWorldX;
    body.vx = 0;
    body.hitWall = 1;
  }

  // Trim bottom margin slightly when checking horizontal solid walls so stepping off a slope top
  // onto an adjacent flat solid tile never snags.
  const hTop = body.y + 3;
  const hBottom = body.y + body.h - 11;
  if (hBottom > hTop) {
    const minTy = Math.floor(hTop / TILE_SIZE);
    const maxTy = Math.floor(hBottom / TILE_SIZE);

    if (body.vx > 0) {
      const rightTx = Math.floor((body.x + body.w) / TILE_SIZE);
      for (let ty = minTy; ty <= maxTy; ty++) {
        if (isFullSolid(getTile(level, rightTx, ty))) {
          body.x = rightTx * TILE_SIZE - body.w - 0.01;
          body.vx = 0;
          body.hitWall = 1;
          break;
        }
      }
    } else if (body.vx < 0) {
      const leftTx = Math.floor(body.x / TILE_SIZE);
      for (let ty = minTy; ty <= maxTy; ty++) {
        if (isFullSolid(getTile(level, leftTx, ty))) {
          body.x = (leftTx + 1) * TILE_SIZE + 0.01;
          body.vx = 0;
          body.hitWall = -1;
          break;
        }
      }
    }
  }

  // --- 2. VERTICAL PASS ---
  body.y += body.vy * dt;

  const leftEdge = body.x + 3;
  const rightEdge = body.x + body.w - 3;
  const minTx = Math.floor(leftEdge / TILE_SIZE);
  const maxTx = Math.floor(rightEdge / TILE_SIZE);

  // Ceiling collision when moving upward
  if (body.vy < 0) {
    const topTy = Math.floor(body.y / TILE_SIZE);
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isFullSolid(getTile(level, tx, topTy))) {
        body.y = (topTy + 1) * TILE_SIZE + 0.01;
        body.vy = 0;
        body.hitCeiling = true;
        break;
      }
    }
  }

  // --- 3. SLOPE RESOLUTION (center foot sample) ---
  const footCenterX = body.x + body.w * 0.5;
  const footTx = Math.floor(footCenterX / TILE_SIZE);
  const currentBottom = body.y + body.h;
  const baseTy = Math.floor(currentBottom / TILE_SIZE);

  let snappedToSlope = false;
  if (body.vy >= 0) {
    // Check baseTy - 1, baseTy, baseTy + 1 to handle fast uphill and downhill transitions smoothly
    for (let dy = -1; dy <= 1; dy++) {
      const ty = baseTy + dy;
      const tile = getTile(level, footTx, ty);
      if (!isSlope(tile)) continue;

      const localX = footCenterX - footTx * TILE_SIZE;
      const surf = getSlopeSurface(tile, ty, localX);
      if (!surf) continue;

      const maxUpSnap = 26;
      const maxDownSnap = wasGrounded ? 26 : 6;
      const withinSnap =
        currentBottom >= surf.y - maxDownSnap && prevBottom <= surf.y + maxUpSnap;

      if (withinSnap && (wasGrounded || currentBottom >= surf.y - 2)) {
        body.y = surf.y - body.h;
        body.vy = 0;
        body.grounded = true;
        body.onSlope = true;
        body.slopeGrad = surf.grad;
        body.slopeAngle = Math.atan(surf.grad);
        snappedToSlope = true;
        break;
      }
    }
  }

  // --- 4. FLAT FLOOR & ONE-WAY BRIDGE RESOLUTION ---
  if (!snappedToSlope && body.vy >= 0) {
    const newBottom = body.y + body.h;
    const bottomTy = Math.floor(newBottom / TILE_SIZE);

    // Check tiles intersecting feet (and one row below if previously grounded for downhill flat snap)
    const maxCheckTy = wasGrounded ? bottomTy + 1 : bottomTy;
    let bestGroundY = Number.POSITIVE_INFINITY;
    let landedOnBridge = false;

    for (let ty = bottomTy; ty <= maxCheckTy; ty++) {
      const tileTop = ty * TILE_SIZE;
      // Only consider snap below feet if previously grounded and within 16px
      if (tileTop > newBottom && (!wasGrounded || tileTop - newBottom > 16)) {
        continue;
      }

      for (let tx = minTx; tx <= maxTx; tx++) {
        const tile = getTile(level, tx, ty);
        if (isFullSolid(tile)) {
          // Ensure we didn't approach from deep inside below
          if (prevBottom <= tileTop + 18 && tileTop < bestGroundY) {
            bestGroundY = tileTop;
            landedOnBridge = false;
          }
        } else if (tile === TileType.BRIDGE && !dropThroughBridge) {
          if (prevBottom <= tileTop + 8 && newBottom >= tileTop && tileTop < bestGroundY) {
            bestGroundY = tileTop;
            landedOnBridge = true;
          }
        }
      }
    }

    if (bestGroundY < Number.POSITIVE_INFINITY) {
      body.y = bestGroundY - body.h;
      body.vy = 0;
      body.grounded = true;
      body.onBridge = landedOnBridge;
    }
  }
}

/**
 * Checks if an entity AABB overlaps spike hazard tiles.
 */
export function touchesHazard(level: LevelData, x: number, y: number, w: number, h: number): boolean {
  const padX = 5;
  const padY = 6;
  const minTx = Math.floor((x + padX) / TILE_SIZE);
  const maxTx = Math.floor((x + w - padX) / TILE_SIZE);
  const minTy = Math.floor((y + padY) / TILE_SIZE);
  const maxTy = Math.floor((y + h - 2) / TILE_SIZE);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isHazard(getTile(level, tx, ty))) {
        // Spikes occupy lower 60% of the tile
        const spikeTop = ty * TILE_SIZE + TILE_SIZE * 0.38;
        if (y + h > spikeTop) return true;
      }
    }
  }
  return false;
}
