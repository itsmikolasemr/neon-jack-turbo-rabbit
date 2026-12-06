import { TILE_SIZE } from '../core/constants';
import { TileType } from '../levels/LevelTypes';
import type { LevelData } from '../levels/LevelTypes';
import { getTile } from '../physics/TilePhysics';

/**
 * Procedural HD Tile Renderer for World 1: Crystal Jungle.
 * Pre-bakes detailed static tile sprites (grass, beveled jungle stone, turquoise crystal,
 * rope bridges, 6 slope variants, and crystal hazard spikes) into offscreen canvases for 60 FPS performance.
 */
export class TileRenderer {
  private tileCache = new Map<TileType, HTMLCanvasElement>();

  constructor() {
    this.bakeStaticTiles();
  }

  render(
    ctx: CanvasRenderingContext2D,
    level: LevelData,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
    const endTx = Math.min(level.width - 1, Math.ceil((camX + vw) / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endTy = Math.min(level.height - 1, Math.ceil((camY + vh) / TILE_SIZE) + 1);

    // Pass 1: Non-solid animated background tiles (waterfalls & decorative crystals)
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = getTile(level, tx, ty);
        if (tile === TileType.WATERFALL_BG) {
          const leftSame = getTile(level, tx - 1, ty) === TileType.WATERFALL_BG;
          const rightSame = getTile(level, tx + 1, ty) === TileType.WATERFALL_BG;
          const topEmpty = getTile(level, tx, ty - 1) !== TileType.WATERFALL_BG;
          const bottomSolid =
            getTile(level, tx, ty + 1) === TileType.SOLID_GRASS ||
            getTile(level, tx, ty + 1) === TileType.SOLID_DIRT ||
            getTile(level, tx, ty + 1) === TileType.SOLID_CRYSTAL;
          this.drawWaterfallTile(
            ctx,
            tx * TILE_SIZE,
            ty * TILE_SIZE,
            time,
            tx,
            leftSame,
            rightSame,
            topEmpty,
            bottomSolid
          );
        } else if (tile === TileType.CRYSTAL_DECO) {
          this.drawDecorativeCrystal(ctx, tx * TILE_SIZE, ty * TILE_SIZE, time, tx);
        }
      }
    }

    // Pass 2: Solid geometry, slopes, bridges, spikes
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
        const sprite = this.tileCache.get(tile);
        if (sprite) {
          ctx.drawImage(sprite, tx * TILE_SIZE, ty * TILE_SIZE);
        }
      }
    }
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
    bottomSolid: boolean
  ): void {
    // Smooth unified translucent cascade (feathered only on outer waterfall edges)
    const grad = ctx.createLinearGradient(x, y, x + TILE_SIZE, y);
    grad.addColorStop(0, leftSame ? 'rgba(54, 224, 232, 0.36)' : 'rgba(24, 192, 212, 0.08)');
    grad.addColorStop(0.5, 'rgba(92, 245, 245, 0.4)');
    grad.addColorStop(1, rightSame ? 'rgba(54, 224, 232, 0.36)' : 'rgba(24, 192, 212, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    // Subtle vertical shimmer bands
    const scroll = (time * 210 + tx * 17) % TILE_SIZE;
    ctx.fillStyle = 'rgba(215, 255, 255, 0.38)';
    for (let i = 0; i < 2; i++) {
      const sx = x + 10 + i * 24 + ((tx * 7) % 6);
      const sy = y + ((scroll + i * 23) % TILE_SIZE);
      const h = Math.min(20, y + TILE_SIZE - sy);
      ctx.fillRect(sx, sy, 3, h);
    }

    // Soft top crest glow where waterfall begins
    if (topEmpty) {
      const crest = ctx.createLinearGradient(x, y, x, y + 18);
      crest.addColorStop(0, 'rgba(215, 255, 255, 0.65)');
      crest.addColorStop(1, 'rgba(92, 245, 245, 0)');
      ctx.fillStyle = crest;
      ctx.fillRect(x, y, TILE_SIZE, 18);
    }

    // Animated frothy splash mist at waterfall base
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
    seed: number
  ): void {
    const pulse = 0.65 + 0.35 * Math.sin(time * 3.2 + seed * 1.1);
    const cx = x + TILE_SIZE * 0.5;
    const baseY = y + TILE_SIZE;

    // Soft additive turquoise glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, y + 24, 4, cx, y + 24, 42);
    glow.addColorStop(0, `rgba(48, 255, 232, ${(0.34 * pulse).toFixed(2)})`);
    glow.addColorStop(1, 'rgba(16, 180, 190, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, y + 24, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Left shard
    ctx.fillStyle = '#0ea8b5';
    ctx.beginPath();
    ctx.moveTo(cx - 16, baseY);
    ctx.lineTo(cx - 18, y + 18);
    ctx.lineTo(cx - 6, y + 12);
    ctx.lineTo(cx - 2, baseY);
    ctx.closePath();
    ctx.fill();

    // Right shard
    ctx.fillStyle = '#12bfd0';
    ctx.beginPath();
    ctx.moveTo(cx + 2, baseY);
    ctx.lineTo(cx + 10, y + 14);
    ctx.lineTo(cx + 20, y + 24);
    ctx.lineTo(cx + 14, baseY);
    ctx.closePath();
    ctx.fill();

    // Main center spire
    ctx.fillStyle = '#2cf2ea';
    ctx.beginPath();
    ctx.moveTo(cx - 10, baseY);
    ctx.lineTo(cx - 7, y + 8);
    ctx.lineTo(cx + 1, y - 4);
    ctx.lineTo(cx + 10, y + 10);
    ctx.lineTo(cx + 10, baseY);
    ctx.closePath();
    ctx.fill();

    // Specular highlight facet
    ctx.fillStyle = 'rgba(220, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.moveTo(cx - 5, baseY - 2);
    ctx.lineTo(cx - 4, y + 10);
    ctx.lineTo(cx + 1, y - 2);
    ctx.lineTo(cx + 2, baseY - 2);
    ctx.closePath();
    ctx.fill();
  }

  private bakeStaticTiles(): void {
    const T = TILE_SIZE;

    const makeCanvas = (draw: (c: CanvasRenderingContext2D) => void) => {
      const cv = document.createElement('canvas');
      cv.width = T;
      cv.height = T;
      const c = cv.getContext('2d')!;
      draw(c);
      return cv;
    };

    // Helper: textured alien earth-stone body
    const drawRockFill = (c: CanvasRenderingContext2D) => {
      const g = c.createLinearGradient(0, 0, 0, T);
      g.addColorStop(0, '#19454e');
      g.addColorStop(0.55, '#11303a');
      g.addColorStop(1, '#0b222b');
      c.fillStyle = g;
      c.fillRect(0, 0, T, T);

      // Stylized stone strata blocks
      c.fillStyle = 'rgba(42, 112, 126, 0.34)';
      c.fillRect(3, 8, 19, 12);
      c.fillRect(26, 22, 18, 13);
      c.fillRect(5, 34, 15, 10);

      // Highlight cracks
      c.strokeStyle = 'rgba(10, 22, 28, 0.55)';
      c.lineWidth = 1.5;
      c.strokeRect(1, 1, T - 2, T - 2);

      // Tiny turquoise mineral flecks
      c.fillStyle = 'rgba(56, 245, 226, 0.36)';
      c.fillRect(10, 14, 3, 3);
      c.fillRect(34, 28, 3, 2);
    };

    // Helper: lush emerald neon turf cap
    const drawGrassCap = (c: CanvasRenderingContext2D) => {
      const cap = c.createLinearGradient(0, 0, 0, 15);
      cap.addColorStop(0, '#5eff9a');
      cap.addColorStop(0.45, '#1cd679');
      cap.addColorStop(1, '#0e8a5e');
      c.fillStyle = cap;
      c.fillRect(0, 0, T, 12);

      // Overhanging scalloped grass blades
      c.fillStyle = '#15ab66';
      for (let x = 2; x < T; x += 10) {
        c.beginPath();
        c.moveTo(x, 11);
        c.lineTo(x + 5, 18 + (x % 3));
        c.lineTo(x + 10, 11);
        c.closePath();
        c.fill();
      }

      // Bright top rim shimmer
      c.fillStyle = '#c8ffdc';
      c.fillRect(0, 0, T, 2.5);
    };

    // SOLID_DIRT
    this.tileCache.set(
      TileType.SOLID_DIRT,
      makeCanvas((c) => drawRockFill(c))
    );

    // SOLID_GRASS
    this.tileCache.set(
      TileType.SOLID_GRASS,
      makeCanvas((c) => {
        drawRockFill(c);
        drawGrassCap(c);
      })
    );

    // SOLID_CRYSTAL (Faceted glowing turquoise block)
    this.tileCache.set(
      TileType.SOLID_CRYSTAL,
      makeCanvas((c) => {
        const g = c.createLinearGradient(0, 0, T, T);
        g.addColorStop(0, '#3fffe8');
        g.addColorStop(0.45, '#12bcc8');
        g.addColorStop(1, '#0b5c78');
        c.fillStyle = g;
        c.fillRect(0, 0, T, T);

        // Diagonal crystal facets
        c.fillStyle = 'rgba(215, 255, 255, 0.35)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(T * 0.72, 0);
        c.lineTo(T * 0.25, T);
        c.lineTo(0, T);
        c.closePath();
        c.fill();

        c.fillStyle = 'rgba(6, 48, 68, 0.36)';
        c.beginPath();
        c.moveTo(T, 0);
        c.lineTo(T, T);
        c.lineTo(T * 0.48, T);
        c.closePath();
        c.fill();

        // Crisp glowing neon bevel
        c.strokeStyle = 'rgba(182, 255, 252, 0.85)';
        c.lineWidth = 2;
        c.strokeRect(1, 1, T - 2, T - 2);
      })
    );

    // BRIDGE (Wooden plank bridge with neon rope lashings)
    this.tileCache.set(
      TileType.BRIDGE,
      makeCanvas((c) => {
        // Support beams
        c.fillStyle = '#472515';
        c.fillRect(0, 12, T, 7);

        // Individual wooden planks
        const plankW = T / 3;
        for (let i = 0; i < 3; i++) {
          const px = i * plankW;
          const pg = c.createLinearGradient(px, 0, px, 13);
          pg.addColorStop(0, '#e39b4f');
          pg.addColorStop(0.5, '#b8682b');
          pg.addColorStop(1, '#6f3818');
          c.fillStyle = pg;
          c.fillRect(px + 1, 0, plankW - 2, 13);
          c.fillStyle = 'rgba(255, 228, 178, 0.45)';
          c.fillRect(px + 2, 1, plankW - 4, 2);
        }

        // Cyan-gold rope accents
        c.fillStyle = '#38f8ff';
        c.fillRect(6, 12, 4, 7);
        c.fillRect(T - 10, 12, 4, 7);

        // Hanging vine accent underneath
        c.strokeStyle = '#20cf7c';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, 19);
        c.quadraticCurveTo(T * 0.5, 25, T, 19);
        c.stroke();
      })
    );

    // Slope tile helper: clips rock fill + angled glowing grass cap!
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

        // Angled emerald grass ribbon along slope surface
        c.strokeStyle = '#14a664';
        c.lineWidth = 11;
        c.lineCap = 'square';
        c.beginPath();
        c.moveTo(-2, leftY + 5);
        c.lineTo(T + 2, rightY + 5);
        c.stroke();

        c.strokeStyle = '#49ff96';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-2, leftY + 2);
        c.lineTo(T + 2, rightY + 2);
        c.stroke();

        c.strokeStyle = '#d0ffe5';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-2, leftY + 0.5);
        c.lineTo(T + 2, rightY + 0.5);
        c.stroke();
      });

    this.tileCache.set(TileType.SLOPE_UP_1, bakeSlope(T, 0));
    this.tileCache.set(TileType.SLOPE_DOWN_1, bakeSlope(0, T));
    this.tileCache.set(TileType.SLOPE_UP_LOW, bakeSlope(T, T * 0.5));
    this.tileCache.set(TileType.SLOPE_UP_HIGH, bakeSlope(T * 0.5, 0));
    this.tileCache.set(TileType.SLOPE_DOWN_HIGH, bakeSlope(0, T * 0.5));
    this.tileCache.set(TileType.SLOPE_DOWN_LOW, bakeSlope(T * 0.5, T));

    // SPIKES (Razor glowing magenta-coral crystal spikes)
    this.tileCache.set(
      TileType.SPIKES,
      makeCanvas((c) => {
        const count = 3;
        const sw = T / count;
        for (let i = 0; i < count; i++) {
          const sx = i * sw;
          const grad = c.createLinearGradient(sx, 14, sx + sw, T);
          grad.addColorStop(0, '#ff8aa8');
          grad.addColorStop(0.5, '#ff2d60');
          grad.addColorStop(1, '#780b2c');
          c.fillStyle = grad;
          c.beginPath();
          c.moveTo(sx + 1, T);
          c.lineTo(sx + sw * 0.5, 14);
          c.lineTo(sx + sw - 1, T);
          c.closePath();
          c.fill();

          // Sharp white highlight edge
          c.fillStyle = 'rgba(255, 232, 240, 0.78)';
          c.beginPath();
          c.moveTo(sx + sw * 0.5, 14);
          c.lineTo(sx + sw * 0.28, T);
          c.lineTo(sx + sw * 0.5, T);
          c.closePath();
          c.fill();
        }
      })
    );
  }
}
