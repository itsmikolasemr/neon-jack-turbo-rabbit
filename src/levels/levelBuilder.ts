import { TileType } from './LevelTypes';

/**
 * Shared modular tilemap construction helpers used across all 4 Worlds.
 * Guarantees pixel-perfect slope continuity and zero seam gaps.
 */
export class LevelGridBuilder {
  readonly width: number;
  readonly height: number;
  readonly tiles: Uint8Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.tiles = new Uint8Array(width * height);
  }

  set(tx: number, ty: number, type: TileType): void {
    if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return;
    this.tiles[ty * this.width + tx] = type;
  }

  get(tx: number, ty: number): TileType {
    if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return TileType.EMPTY;
    return this.tiles[ty * this.width + tx] as TileType;
  }

  fillRect(x1: number, y1: number, x2: number, y2: number, type: TileType): void {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        this.set(x, y, type);
      }
    }
  }

  fillGround(x1: number, x2: number, topY: number, accentTop = false): void {
    for (let x = x1; x <= x2; x++) {
      this.set(x, topY, accentTop ? TileType.SOLID_CRYSTAL : TileType.SOLID_GRASS);
      for (let y = topY + 1; y < this.height; y++) {
        const hash = (x * 73 + y * 137) % 19;
        this.set(x, y, hash === 0 && y > topY + 1 ? TileType.SOLID_CRYSTAL : TileType.SOLID_DIRT);
      }
    }
  }

  fillDirtBelow(tx: number, belowY: number): void {
    for (let y = belowY; y < this.height; y++) {
      const hash = (tx * 73 + y * 137) % 19;
      this.set(tx, y, hash === 0 ? TileType.SOLID_CRYSTAL : TileType.SOLID_DIRT);
    }
  }

  bridge(x1: number, x2: number, y: number): void {
    for (let x = x1; x <= x2; x++) this.set(x, y, TileType.BRIDGE);
  }

  solidPlatform(x1: number, x2: number, y: number, accent = false): void {
    for (let x = x1; x <= x2; x++) {
      this.set(x, y, accent ? TileType.SOLID_CRYSTAL : TileType.SOLID_GRASS);
    }
  }

  conveyor(x1: number, x2: number, y: number, dir: 1 | -1): void {
    const t = dir > 0 ? TileType.CONVEYOR_RIGHT : TileType.CONVEYOR_LEFT;
    for (let x = x1; x <= x2; x++) {
      this.set(x, y, t);
    }
  }

  spikes(x1: number, x2: number, y: number): void {
    for (let x = x1; x <= x2; x++) this.set(x, y, TileType.SPIKES);
  }

  waterfall(x1: number, x2: number, y1: number, y2: number): void {
    for (let x = x1; x <= x2; x++) {
      for (let y = y1; y <= y2; y++) {
        if (this.get(x, y) === TileType.EMPTY) this.set(x, y, TileType.WATERFALL_BG);
      }
    }
  }

  crystalSpire(tx: number, ty: number): void {
    if (this.get(tx, ty) === TileType.EMPTY) this.set(tx, ty, TileType.CRYSTAL_DECO);
  }

  gentleSlopeDown(startX: number, startY: number, drops: number): void {
    for (let i = 0; i < drops; i++) {
      const xA = startX + i * 2;
      const xB = xA + 1;
      const y = startY + i;
      this.set(xA, y, TileType.SLOPE_DOWN_HIGH);
      this.set(xB, y, TileType.SLOPE_DOWN_LOW);
      this.fillDirtBelow(xA, y + 1);
      this.fillDirtBelow(xB, y + 1);
    }
  }

  gentleSlopeUp(startX: number, startFlatY: number, rises: number): void {
    for (let i = 0; i < rises; i++) {
      const xA = startX + i * 2;
      const xB = xA + 1;
      const y = startFlatY - 1 - i;
      this.set(xA, y, TileType.SLOPE_UP_LOW);
      this.set(xB, y, TileType.SLOPE_UP_HIGH);
      this.fillDirtBelow(xA, y + 1);
      this.fillDirtBelow(xB, y + 1);
    }
  }

  steepSlopeDown(startX: number, startY: number, drops: number): void {
    for (let i = 0; i < drops; i++) {
      const x = startX + i;
      const y = startY + i;
      this.set(x, y, TileType.SLOPE_DOWN_1);
      this.fillDirtBelow(x, y + 1);
    }
  }

  steepSlopeUp(startX: number, startFlatY: number, rises: number): void {
    for (let i = 0; i < rises; i++) {
      const x = startX + i;
      const y = startFlatY - 1 - i;
      this.set(x, y, TileType.SLOPE_UP_1);
      this.fillDirtBelow(x, y + 1);
    }
  }

  /** Builds a self-contained Magic Hat secret treasure vault room off to the right edge of the level! */
  secretVault(x1: number, x2: number, floorY: number, ceilingY: number): void {
    // Solid walls & ceiling framing the secret room
    this.fillRect(x1, ceilingY, x2, ceilingY, TileType.SOLID_CRYSTAL);
    this.fillRect(x1, ceilingY, x1, floorY, TileType.SOLID_CRYSTAL);
    this.fillRect(x2, ceilingY, x2, floorY, TileType.SOLID_CRYSTAL);
    this.fillGround(x1, x2, floorY, true);
    // Clear interior
    this.fillRect(x1 + 1, ceilingY + 1, x2 - 1, floorY - 1, TileType.EMPTY);
  }
}
