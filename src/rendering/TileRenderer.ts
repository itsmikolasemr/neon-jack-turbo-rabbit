import { TILE_SIZE } from '../core/constants';
import { TileType, WorldThemeId } from '../levels/LevelTypes';
import type { LevelData } from '../levels/LevelTypes';
import { getTile } from '../physics/TilePhysics';

interface ThemeTilePalette {
  rockTop: string;
  rockMid: string;
  rockBot: string;
  strata: string;
  fleck: string;
  capTop: string;
  capMid: string;
  capBot: string;
  capEdge: string;
  capTrim: string;
  accentA: string;
  accentB: string;
  accentC: string;
  accentBorder: string;
  bridgeA: string;
  bridgeB: string;
  bridgeC: string;
  bridgeAccent: string;
  spikeA: string;
  spikeB: string;
  spikeC: string;
}

const THEME_PALETTES: Record<WorldThemeId, ThemeTilePalette> = {
  [WorldThemeId.CRYSTAL_JUNGLE]: {
    rockTop: '#19454e',
    rockMid: '#11303a',
    rockBot: '#0b222b',
    strata: 'rgba(42, 112, 126, 0.34)',
    fleck: 'rgba(56, 245, 226, 0.36)',
    capTop: '#5eff9a',
    capMid: '#1cd679',
    capBot: '#0e8a5e',
    capEdge: '#15ab66',
    capTrim: '#c8ffdc',
    accentA: '#3fffe8',
    accentB: '#12bcc8',
    accentC: '#0b5c78',
    accentBorder: 'rgba(182, 255, 252, 0.85)',
    bridgeA: '#e39b4f',
    bridgeB: '#b8682b',
    bridgeC: '#6f3818',
    bridgeAccent: '#38f8ff',
    spikeA: '#ff8aa8',
    spikeB: '#ff2d60',
    spikeC: '#780b2c',
  },
  [WorldThemeId.NEON_METRO]: {
    rockTop: '#243652',
    rockMid: '#18253b',
    rockBot: '#0f1829',
    strata: 'rgba(66, 115, 168, 0.36)',
    fleck: 'rgba(72, 240, 255, 0.55)',
    capTop: '#6ceeff',
    capMid: '#249ad9',
    capBot: '#144d78',
    capEdge: '#1d7ab8',
    capTrim: '#e0fbff',
    accentA: '#ffdf4d',
    accentB: '#ff9524',
    accentC: '#78340b',
    accentBorder: 'rgba(255, 242, 168, 0.9)',
    bridgeA: '#78a8cc',
    bridgeB: '#3d688a',
    bridgeC: '#1f374d',
    bridgeAccent: '#ffd845',
    spikeA: '#8cf8ff',
    spikeB: '#26b8ff',
    spikeC: '#0c3e8a',
  },
  [WorldThemeId.GOTHIC_KEEP]: {
    rockTop: '#3e4252',
    rockMid: '#2b2e3b',
    rockBot: '#1b1d26',
    strata: 'rgba(92, 98, 122, 0.42)',
    fleck: 'rgba(255, 162, 72, 0.32)',
    capTop: '#9da5ba',
    capMid: '#646c80',
    capBot: '#393e4d',
    capEdge: '#4d5366',
    capTrim: '#dce2f0',
    accentA: '#c4523b',
    accentB: '#7a2520',
    accentC: '#401112',
    accentBorder: 'rgba(255, 164, 112, 0.7)',
    bridgeA: '#7d8799',
    bridgeB: '#4c5363',
    bridgeC: '#282c36',
    bridgeAccent: '#ff8a38',
    spikeA: '#e8eef5',
    spikeB: '#8e9bab',
    spikeC: '#363d47',
  },
  [WorldThemeId.CARROT_KINGDOM]: {
    rockTop: '#7a3e22',
    rockMid: '#592914',
    rockBot: '#3b180a',
    strata: 'rgba(186, 102, 42, 0.36)',
    fleck: 'rgba(255, 184, 66, 0.5)',
    capTop: '#7eff63',
    capMid: '#2ee068',
    capBot: '#149949',
    capEdge: '#20ba58',
    capTrim: '#deffd1',
    accentA: '#ffb845',
    accentB: '#f2781c',
    accentC: '#9c3c0a',
    accentBorder: 'rgba(255, 232, 168, 0.85)',
    bridgeA: '#64eb7a',
    bridgeB: '#2ab859',
    bridgeC: '#136e36',
    bridgeAccent: '#ffe252',
    spikeA: '#ff966b',
    spikeB: '#d92b48',
    spikeC: '#5e0f20',
  },
};

/**
 * Multi-World Procedural HD Tile Renderer.
 * Caches baked static tiles per WorldThemeId (Crystal Jungle, Neon Metro, Gothic Keep, Carrot Kingdom)
 * and renders animated conveyors, waterfalls, electric coils, and glowing crystals at 60 FPS.
 */
export class TileRenderer {
  private caches = new Map<WorldThemeId, Map<TileType, HTMLCanvasElement>>();

  render(
    ctx: CanvasRenderingContext2D,
    level: LevelData,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const tileCache = this.getCacheForTheme(level.theme);

    const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endTx = Math.min(level.width - 1, Math.ceil((camX + vw) / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endTy = Math.min(level.height - 1, Math.ceil((camY + vh) / TILE_SIZE) + 1);

    // Pass 1: Non-solid animated background tiles (waterfalls / energy streams & decorative crystals)
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = getTile(level, tx, ty);
        if (tile === TileType.WATERFALL_BG) {
          const leftSame = getTile(level, tx - 1, ty) === TileType.WATERFALL_BG;
          const rightSame = getTile(level, tx + 1, ty) === TileType.WATERFALL_BG;
          const topEmpty = getTile(level, tx, ty - 1) !== TileType.WATERFALL_BG;
          const below = getTile(level, tx, ty + 1);
          const bottomSolid =
            below === TileType.SOLID_GRASS ||
            below === TileType.SOLID_DIRT ||
            below === TileType.SOLID_CRYSTAL;
          this.drawWaterfallTile(
            ctx,
            tx * TILE_SIZE,
            ty * TILE_SIZE,
            time,
            tx,
            leftSame,
            rightSame,
            topEmpty,
            bottomSolid,
            level.theme
          );
        } else if (tile === TileType.CRYSTAL_DECO) {
          this.drawDecorativeCrystal(ctx, tx * TILE_SIZE, ty * TILE_SIZE, time, tx, level.theme);
        }
      }
    }

    // Pass 2: Solid geometry, slopes, bridges, animated conveyors & hazards
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = getTile(level, tx, ty);
        if (
          tile === TileType.EMPTY ||
          tile === TileType.WATERFALL_BG ||
          tile === TileType.CRYSTAL_DECO
        ) {
          continue;
        }
        if (tile === TileType.CONVEYOR_RIGHT || tile === TileType.CONVEYOR_LEFT) {
          this.drawConveyorTile(
            ctx,
            tx * TILE_SIZE,
            ty * TILE_SIZE,
            tile === TileType.CONVEYOR_RIGHT ? 1 : -1,
            time
          );
          continue;
        }
        const sprite = tileCache.get(tile);
        if (sprite) {
          ctx.drawImage(sprite, tx * TILE_SIZE, ty * TILE_SIZE);
        }
      }
    }
  }

  private drawConveyorTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    time: number
  ): void {
    const T = TILE_SIZE;
    // Industrial cyber chassis
    ctx.fillStyle = '#18283d';
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = '#2c4463';
    ctx.fillRect(x, y, T, 16);

    // Animated rolling neon belt treads
    const offset = (((time * 125 * dir) % 16) + 16) % 16;
    ctx.fillStyle = '#ffd845';
    for (let cx = offset - 16; cx < T; cx += 16) {
      const rx = Math.max(0, cx);
      const rw = Math.min(T - rx, Math.min(8, cx + 8 - rx));
      if (rw > 0) ctx.fillRect(x + rx, y + 2, rw, 5);
    }

    // Glowing cyan direction chevron & roller gears
    ctx.fillStyle = '#48f8ff';
    ctx.fillRect(x, y + 10, T, 2.5);
    ctx.strokeStyle = '#6ceeff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + T * 0.5 - dir * 5, y + 24);
    ctx.lineTo(x + T * 0.5 + dir * 4, y + 30);
    ctx.lineTo(x + T * 0.5 - dir * 5, y + 36);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 240, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
  }

  private drawWaterfallTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    tx: number,
    leftSame: boolean,
    rightSame: boolean,
    topEmpty: boolean,
    bottomSolid: boolean,
    theme: WorldThemeId
  ): void {
    const isCarrot = theme === WorldThemeId.CARROT_KINGDOM;
    const midCol = isCarrot ? 'rgba(135, 255, 232, 0.42)' : 'rgba(92, 245, 245, 0.4)';
    const edgeCol = isCarrot ? 'rgba(60, 224, 210, 0.36)' : 'rgba(54, 224, 232, 0.36)';

    const grad = ctx.createLinearGradient(x, y, x + TILE_SIZE, y);
    grad.addColorStop(0, leftSame ? edgeCol : 'rgba(24, 192, 212, 0.08)');
    grad.addColorStop(0.5, midCol);
    grad.addColorStop(1, rightSame ? edgeCol : 'rgba(24, 192, 212, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    const scroll = (time * 210 + tx * 17) % TILE_SIZE;
    ctx.fillStyle = 'rgba(220, 255, 255, 0.38)';
    for (let i = 0; i < 2; i++) {
      const sx = x + 10 + i * 24 + ((tx * 7) % 6);
      const sy = y + ((scroll + i * 23) % TILE_SIZE);
      const h = Math.min(20, y + TILE_SIZE - sy);
      ctx.fillRect(sx, sy, 3, h);
    }

    if (topEmpty) {
      const crest = ctx.createLinearGradient(x, y, x, y + 18);
      crest.addColorStop(0, 'rgba(215, 255, 255, 0.65)');
      crest.addColorStop(1, 'rgba(92, 245, 245, 0)');
      ctx.fillStyle = crest;
      ctx.fillRect(x, y, TILE_SIZE, 18);
    }

    if (bottomSolid) {
      const bob = Math.sin(time * 9 + tx * 1.4) * 3;
      ctx.fillStyle = 'rgba(215, 255, 255, 0.62)';
      ctx.beginPath();
      ctx.arc(x + 12, y + TILE_SIZE - 4 + bob * 0.5, 11, 0, Math.PI * 2);
      ctx.arc(x + 28, y + TILE_SIZE - 6 - bob * 0.5, 13, 0, Math.PI * 2);
      ctx.arc(x + 42, y + TILE_SIZE - 3 + bob * 0.3, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawDecorativeCrystal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    seed: number,
    theme: WorldThemeId
  ): void {
    const pulse = 0.65 + 0.35 * Math.sin(time * 3.2 + seed * 1.1);
    const cx = x + TILE_SIZE * 0.5;
    const baseY = y + TILE_SIZE;
    const mainCol =
      theme === WorldThemeId.NEON_METRO
        ? '#ffd94a'
        : theme === WorldThemeId.GOTHIC_KEEP
          ? '#ff7842'
          : theme === WorldThemeId.CARROT_KINGDOM
            ? '#ff9838'
            : '#2cf2ea';
    const sideCol =
      theme === WorldThemeId.NEON_METRO
        ? '#26b4ff'
        : theme === WorldThemeId.GOTHIC_KEEP
          ? '#a83632'
          : theme === WorldThemeId.CARROT_KINGDOM
            ? '#38e882'
            : '#12bfd0';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, y + 24, 4, cx, y + 24, 42);
    glow.addColorStop(0, `${mainCol}55`);
    glow.addColorStop(1, 'rgba(16, 180, 190, 0)');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, y + 24, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = sideCol;
    ctx.beginPath();
    ctx.moveTo(cx - 16, baseY);
    ctx.lineTo(cx - 18, y + 18);
    ctx.lineTo(cx - 6, y + 12);
    ctx.lineTo(cx - 2, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + 2, baseY);
    ctx.lineTo(cx + 10, y + 14);
    ctx.lineTo(cx + 20, y + 24);
    ctx.lineTo(cx + 14, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.moveTo(cx - 10, baseY);
    ctx.lineTo(cx - 7, y + 8);
    ctx.lineTo(cx + 1, y - 4);
    ctx.lineTo(cx + 10, y + 10);
    ctx.lineTo(cx + 10, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(cx - 5, baseY - 2);
    ctx.lineTo(cx - 4, y + 10);
    ctx.lineTo(cx + 1, y - 2);
    ctx.lineTo(cx + 2, baseY - 2);
    ctx.closePath();
    ctx.fill();
  }

  private getCacheForTheme(theme: WorldThemeId): Map<TileType, HTMLCanvasElement> {
    let cache = this.caches.get(theme);
    if (!cache) {
      cache = this.bakeThemeTiles(theme);
      this.caches.set(theme, cache);
    }
    return cache;
  }

  private bakeThemeTiles(theme: WorldThemeId): Map<TileType, HTMLCanvasElement> {
    const T = TILE_SIZE;
    const pal = THEME_PALETTES[theme];
    const cache = new Map<TileType, HTMLCanvasElement>();

    const makeCanvas = (draw: (c: CanvasRenderingContext2D) => void) => {
      const cv = document.createElement('canvas');
      cv.width = T;
      cv.height = T;
      const c = cv.getContext('2d')!;
      draw(c);
      return cv;
    };

    const drawRockFill = (c: CanvasRenderingContext2D) => {
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, pal.rockTop);
      g.addColorStop(0.55, pal.rockMid);
      g.addColorStop(1, pal.rockBot);
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      c.fillStyle = pal.strata;
      if (theme === WorldThemeId.GOTHIC_KEEP) {
        // Medieval ashlar stone brick pattern
        c.fillRect(2, 4, 21, 18);
        c.fillRect(26, 4, 20, 18);
        c.fillRect(10, 26, 24, 18);
      } else if (theme === WorldThemeId.NEON_METRO) {
        // Brushed cyber steel panels + neon circuit line
        c.fillRect(4, 6, 40, 16);
        c.fillRect(4, 26, 40, 16);
        c.fillStyle = pal.fleck;
        c.fillRect(6, 23, 36, 2);
      } else {
        c.fillRect(3, 8, 19, 12);
        c.fillRect(26, 22, 18, 13);
        c.fillRect(5, 34, 15, 10);
      }

      c.strokeStyle = 'rgba(8, 16, 24, 0.55)';
      c.lineWidth = 1.5;
      c.strokeRect(1, 1, T - 2, T - 2);

      c.fillStyle = pal.fleck;
      c.fillRect(10, 14, 3, 3);
      c.fillRect(34, 28, 3, 2);
    };

    const drawTopCap = (c: CanvasRenderingContext2D) => {
      const cap = c.createLinearGradient(0, 0, 0, 15);
      cap.addColorStop(0, pal.capTop);
      cap.addColorStop(0.45, pal.capMid);
      cap.addColorStop(1, pal.capBot);
      c.fillStyle = cap;
      c.fillRect(0, 0, T, 12);

      c.fillStyle = pal.capEdge;
      if (theme === WorldThemeId.NEON_METRO || theme === WorldThemeId.GOTHIC_KEEP) {
        c.fillRect(0, 11, T, 4);
      } else {
        for (let x = 2; x < T; x += 10) {
          c.beginPath();
          c.moveTo(x, 11);
          c.lineTo(x + 5, 18 + (x % 3));
          c.lineTo(x + 10, 11);
          c.closePath();
          c.fill();
        }
      }

      c.fillStyle = pal.capTrim;
      c.fillRect(0, 0, T, 2.5);
    };

    cache.set(TileType.SOLID_DIRT, makeCanvas((c) => drawRockFill(c)));

    cache.set(
      TileType.SOLID_GRASS,
      makeCanvas((c) => {
        drawRockFill(c);
        drawTopCap(c);
      })
    );

    cache.set(
      TileType.SOLID_CRYSTAL,
      makeCanvas((c) => {
        const g = c.createLinearGradient(0, 0, T, T);
        g.addColorStop(0, pal.accentA);
        g.addColorStop(0.45, pal.accentB);
        g.addColorStop(1, pal.accentC);
        c.fillStyle = g;
        c.fillRect(0, 0, T, T);

        c.fillStyle = 'rgba(255, 255, 255, 0.3)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(T * 0.72, 0);
        c.lineTo(T * 0.25, T);
        c.lineTo(0, T);
        c.closePath();
        c.fill();

        c.strokeStyle = pal.accentBorder;
        c.lineWidth = 2;
        c.strokeRect(1, 1, T - 2, T - 2);
      })
    );

    cache.set(
      TileType.BRIDGE,
      makeCanvas((c) => {
        c.fillStyle = pal.bridgeC;
        c.fillRect(0, 12, T, 7);

        const plankW = T / 3;
        for (let i = 0; i < 3; i++) {
          const px = i * plankW;
          const pg = c.createLinearGradient(px, 0, px, 13);
          pg.addColorStop(0, pal.bridgeA);
          pg.addColorStop(0.55, pal.bridgeB);
          pg.addColorStop(1, pal.bridgeC);
          c.fillStyle = pg;
          c.fillRect(px + 1, 0, plankW - 2, 13);
          c.fillStyle = 'rgba(255, 255, 255, 0.38)';
          c.fillRect(px + 2, 1, plankW - 4, 2);
        }

        c.fillStyle = pal.bridgeAccent;
        c.fillRect(6, 12, 4, 7);
        c.fillRect(T - 10, 12, 4, 7);
      })
    );

    const bakeSlope = (leftY: number, rightY: number) =>
      makeCanvas((c) => {
        c.save();
        c.beginPath();
        c.moveTo(0, leftY);
        c.lineTo(T, rightY);
        c.lineTo(T, T);
        c.lineTo(0, T);
        c.closePath();
        c.clip();
        drawRockFill(c);
        c.restore();

        c.strokeStyle = pal.capBot;
        c.lineWidth = 11;
        c.lineCap = 'square';
        c.beginPath();
        c.moveTo(-2, leftY + 5);
        c.lineTo(T + 2, rightY + 5);
        c.stroke();

        c.strokeStyle = pal.capTop;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-2, leftY + 2);
        c.lineTo(T + 2, rightY + 2);
        c.stroke();

        c.strokeStyle = pal.capTrim;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-2, leftY + 0.5);
        c.lineTo(T + 2, rightY + 0.5);
        c.stroke();
      });

    cache.set(TileType.SLOPE_UP_1, bakeSlope(T, 0));
    cache.set(TileType.SLOPE_DOWN_1, bakeSlope(0, T));
    cache.set(TileType.SLOPE_UP_LOW, bakeSlope(T, T * 0.5));
    cache.set(TileType.SLOPE_UP_HIGH, bakeSlope(T * 0.5, 0));
    cache.set(TileType.SLOPE_DOWN_HIGH, bakeSlope(0, T * 0.5));
    cache.set(TileType.SLOPE_DOWN_LOW, bakeSlope(T * 0.5, T));

    cache.set(
      TileType.SPIKES,
      makeCanvas((c) => {
        const count = 3;
        const sw = T / count;
        for (let i = 0; i < count; i++) {
          const sx = i * sw;
          const grad = c.createLinearGradient(sx, 14, sx + sw, T);
          grad.addColorStop(0, pal.spikeA);
          grad.addColorStop(0.5, pal.spikeB);
          grad.addColorStop(1, pal.spikeC);
          c.fillStyle = grad;
          c.beginPath();
          c.moveTo(sx + 1, T);
          c.lineTo(sx + sw * 0.5, 14);
          c.lineTo(sx + sw - 1, T);
          c.closePath();
          c.fill();

          c.fillStyle = 'rgba(255, 255, 255, 0.72)';
          c.beginPath();
          c.moveTo(sx + sw * 0.5, 14);
          c.lineTo(sx + sw * 0.28, T);
          c.lineTo(sx + sw * 0.5, T);
          c.closePath();
          c.fill();
        }
      })
    );

    return cache;
  }
}
