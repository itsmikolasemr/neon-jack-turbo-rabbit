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
  conveyorVx?: number;
}

const CONVEYOR_SPEED = 145;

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
    tile === TileType.SOLID_CRYSTAL ||
    tile === TileType.CONVEYOR_RIGHT ||
    tile === TileType.CONVEYOR_LEFT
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
 * Samples the interpolated slope height y = slopeY(worldX) near reference bottom Y.
 */
function sampleSlopeAtX(
  level: LevelData,
  worldX: number,
  refBottomY: number,
  wasGrounded: boolean
): { y: number; grad: number; tx: number; ty: number; tile: TileType } | null {
  const tx = Math.floor(worldX / TILE_SIZE);
  const baseTy = Math.floor((refBottomY - 1) / TILE_SIZE);
  const localX = worldX - tx * TILE_SIZE;

  const maxUpSnap = wasGrounded ? 28 : 16;
  const maxDownSnap = wasGrounded ? 28 : 8;

  let best: { y: number; grad: number; tx: number; ty: number; tile: TileType; dist: number } | null = null;

  for (let dy = -1; dy <= 1; dy++) {
    const ty = baseTy + dy;
    const tile = getTile(level, tx, ty);
    if (!isSlope(tile)) continue;

    const surf = getSlopeSurface(tile, ty, localX);
    if (!surf) continue;

    const delta = surf.y - refBottomY; // negative = slope is above feet (uphill), positive = below (downhill)
    if (delta >= -maxUpSnap && delta <= maxDownSnap) {
      const dist = Math.abs(delta);
      if (!best || dist < best.dist) {
        best = { y: surf.y, grad: surf.grad, tx, ty, tile, dist };
      }
    }
  }

  return best ? { y: best.y, grad: best.grad, tx: best.tx, ty: best.ty, tile: best.tile } : null;
}

/**
 * Checks whether a full-solid tile (tx, ty) is the flat top crest seamlessly continuing an adjacent
 * uphill slope (so the rabbit's leading edge steps smoothly onto the flat top instead of snagging!).
 */
function isSlopeCrestContinuation(
  level: LevelData,
  tx: number,
  ty: number,
  moveDir: 1 | -1
): boolean {
  // Tile directly above the crest must be open so it's a walkable floor top, not a tall wall
  if (isFullSolid(getTile(level, tx, ty - 1))) return false;
  const prevTile = getTile(level, tx - moveDir, ty);
  if (moveDir > 0) {
    return prevTile === TileType.SLOPE_UP_1 || prevTile === TileType.SLOPE_UP_HIGH;
  }
  return prevTile === TileType.SLOPE_DOWN_1 || prevTile === TileType.SLOPE_DOWN_HIGH;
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
  const hitX = isSolidPoint(level, px, py - Math.sign(vy) * 6);
  const hitY = isSolidPoint(level, px - Math.sign(vx) * 6, py);
  if (hitX && !hitY) return { x: -Math.sign(vx) || 1, y: 0 };
  if (hitY && !hitX) return { x: 0, y: -Math.sign(vy) || -1 };
  return Math.abs(vx) > Math.abs(vy)
    ? { x: -Math.sign(vx) || 1, y: 0 }
    : { x: 0, y: -Math.sign(vy) || -1 };
}

/**
 * Resolves high-speed platformer movement with SLOPES-FIRST resolution:
 * 1. Advances horizontally (including conveyor belt carry).
 * 2. Evaluates slopes FIRST with smooth step-up tolerance onto uphill slope seams and slope crests.
 * 3. Resolves horizontal wall blocking AFTER slope projection (skipping walkable slope crests & step-ups).
 * 4. Resolves vertical movement, ceilings, flat floors, one-way bridges, conveyors, and downhill snapping.
 */
export function moveAndCollide(
  body: PhysicsBody,
  level: LevelData,
  dt: number,
  dropThroughBridge: boolean
): void {
  const wasGrounded = body.grounded;
  const wasOnSlope = body.onSlope;
  const prevBottom = body.y + body.h;
  const carryVx = body.conveyorVx ?? 0;

  body.hitWall = 0;
  body.hitCeiling = false;
  body.grounded = false;
  body.onSlope = false;
  body.onBridge = false;
  body.slopeGrad = 0;
  body.slopeAngle = 0;
  body.conveyorVx = 0;

  // --- 1. HORIZONTAL ADVANCE (prior to wall clipping) ---
  const totalVx = body.vx + carryVx;
  body.x += totalVx * dt;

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

  // --- 2. SLOPES-FIRST EVALUATION (before horizontal wall blocking!) ---
  // Project feet onto interpolated slope surface y = slopeY(centerX), plus leading-edge step-up check
  // so transitioning from flat ground -> uphill slope or uphill slope -> flat crest NEVER snags.
  let snappedToSlope = false;
  if (body.vy >= 0) {
    const footCenterX = body.x + body.w * 0.5;
    let slopeHit = sampleSlopeAtX(level, footCenterX, prevBottom, wasGrounded);

    // Step-up entry tolerance: when running from flat ground into the foot of an uphill slope,
    // check the leading foot edge so Jack climbs onto the slope seam seamlessly.
    if (!slopeHit && wasGrounded && totalVx !== 0) {
      const leadX = totalVx > 0 ? body.x + body.w - 3 : body.x + 3;
      const edgeHit = sampleSlopeAtX(level, leadX, prevBottom, true);
      if (edgeHit && edgeHit.y <= prevBottom + 4 && prevBottom - edgeHit.y <= 12) {
        slopeHit = edgeHit;
      }
    }

    if (slopeHit) {
      const currentBottom = body.y + body.h + body.vy * dt;
      if (wasGrounded || currentBottom >= slopeHit.y - 2) {
        body.y = slopeHit.y - body.h;
        body.vy = 0;
        body.grounded = true;
        body.onSlope = true;
        body.slopeGrad = slopeHit.grad;
        body.slopeAngle = Math.atan(slopeHit.grad);
        snappedToSlope = true;
      }
    }
  }

  // --- 3. HORIZONTAL WALL RESOLUTION (evaluated AFTER slope elevation!) ---
  // Step-up tolerance (10px on flat ground, 22px while riding slopes) + slope-crest immunity
  // guarantees 45° and 26.5° uphill transitions never trigger false wall stops.
  const stepUpTolerance = body.onSlope || wasOnSlope ? 22 : 10;
  const hTop = body.y + 3;
  const hBottom = body.y + body.h - stepUpTolerance;

  if (hBottom > hTop && totalVx !== 0) {
    const minTy = Math.floor(hTop / TILE_SIZE);
    const maxTy = Math.floor(hBottom / TILE_SIZE);

    if (totalVx > 0) {
      const rightTx = Math.floor((body.x + body.w) / TILE_SIZE);
      for (let ty = minTy; ty <= maxTy; ty++) {
        if (!isFullSolid(getTile(level, rightTx, ty))) continue;
        const tileTop = ty * TILE_SIZE;
        // Never block horizontally against the flat top crest of an uphill slope we are climbing
        if (
          (body.onSlope || wasOnSlope) &&
          isSlopeCrestContinuation(level, rightTx, ty, 1) &&
          body.y + body.h - tileTop <= 28
        ) {
          continue;
        }
        // Step up smoothly if tile top is within step-up lip tolerance and space above is open
        if (
          wasGrounded &&
          body.y + body.h - tileTop <= 10 &&
          !isFullSolid(getTile(level, rightTx, ty - 1))
        ) {
          body.y = tileTop - body.h;
          body.grounded = true;
          continue;
        }
        body.x = rightTx * TILE_SIZE - body.w - 0.01;
        body.vx = 0;
        body.hitWall = 1;
        break;
      }
    } else if (totalVx < 0) {
      const leftTx = Math.floor(body.x / TILE_SIZE);
      for (let ty = minTy; ty <= maxTy; ty++) {
        if (!isFullSolid(getTile(level, leftTx, ty))) continue;
        const tileTop = ty * TILE_SIZE;
        if (
          (body.onSlope || wasOnSlope) &&
          isSlopeCrestContinuation(level, leftTx, ty, -1) &&
          body.y + body.h - tileTop <= 28
        ) {
          continue;
        }
        if (
          wasGrounded &&
          body.y + body.h - tileTop <= 10 &&
          !isFullSolid(getTile(level, leftTx, ty - 1))
        ) {
          body.y = tileTop - body.h;
          body.grounded = true;
          continue;
        }
        body.x = (leftTx + 1) * TILE_SIZE + 0.01;
        body.vx = 0;
        body.hitWall = -1;
        break;
      }
    }
  }

  // --- 4. VERTICAL PASS ---
  if (!snappedToSlope) {
    body.y += body.vy * dt;
  }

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

  // Re-check slope after vertical fall (handles landing from mid-air directly onto a slope!)
  if (!snappedToSlope && body.vy >= 0) {
    const footCenterX = body.x + body.w * 0.5;
    const currentBottom = body.y + body.h;
    const airSlopeHit = sampleSlopeAtX(level, footCenterX, currentBottom, wasGrounded);
    if (airSlopeHit && currentBottom >= airSlopeHit.y - (wasGrounded ? 24 : 3) && prevBottom <= airSlopeHit.y + 24) {
      body.y = airSlopeHit.y - body.h;
      body.vy = 0;
      body.grounded = true;
      body.onSlope = true;
      body.slopeGrad = airSlopeHit.grad;
      body.slopeAngle = Math.atan(airSlopeHit.grad);
      snappedToSlope = true;
    }
  }

  // --- 5. FLAT FLOOR, CONVEYOR BELTS & ONE-WAY BRIDGES ---
  if (body.vy >= 0) {
    const newBottom = body.y + body.h;
    const bottomTy = Math.floor(newBottom / TILE_SIZE);
    const maxCheckTy = wasGrounded ? bottomTy + 1 : bottomTy;

    let bestGroundY = snappedToSlope ? body.y + body.h : Number.POSITIVE_INFINITY;
    let landedOnBridge = false;
    let landedConveyor = 0;

    for (let ty = Math.max(0, bottomTy - 1); ty <= maxCheckTy; ty++) {
      const tileTop = ty * TILE_SIZE;
      // Ignore floors deeper than downward snap tolerance
      if (tileTop > newBottom && (!wasGrounded || tileTop - newBottom > 22)) {
        continue;
      }

      for (let tx = minTx; tx <= maxTx; tx++) {
        const tile = getTile(level, tx, ty);
        if (isFullSolid(tile)) {
          // Ensure we didn't approach from deep underneath
          const allowStep = wasOnSlope || body.onSlope ? 26 : 18;
          if (prevBottom <= tileTop + allowStep && newBottom >= tileTop - (wasGrounded ? 22 : 0)) {
            if (tileTop < bestGroundY) {
              bestGroundY = tileTop;
              landedOnBridge = false;
              landedConveyor =
                tile === TileType.CONVEYOR_RIGHT
                  ? CONVEYOR_SPEED
                  : tile === TileType.CONVEYOR_LEFT
                    ? -CONVEYOR_SPEED
                    : 0;
            }
          }
        } else if (tile === TileType.BRIDGE && !dropThroughBridge) {
          if (prevBottom <= tileTop + 8 && newBottom >= tileTop && tileTop < bestGroundY) {
            bestGroundY = tileTop;
            landedOnBridge = true;
            landedConveyor = 0;
          }
        }
      }
    }

    if (bestGroundY < Number.POSITIVE_INFINITY && (!snappedToSlope || bestGroundY < body.y + body.h - 0.5)) {
      body.y = bestGroundY - body.h;
      body.vy = 0;
      body.grounded = true;
      body.onSlope = false;
      body.slopeGrad = 0;
      body.slopeAngle = 0;
      body.onBridge = landedOnBridge;
      body.conveyorVx = landedConveyor;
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
        const spikeTop = ty * TILE_SIZE + TILE_SIZE * 0.38;
        if (y + h > spikeTop) return true;
      }
    }
  }
  return false;
}
