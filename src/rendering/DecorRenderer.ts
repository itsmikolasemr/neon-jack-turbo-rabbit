import { TILE_SIZE } from '../core/constants';
import { DecorKind } from '../levels/LevelTypes';
import type { DecorSpawn } from '../levels/LevelTypes';
import type { Player } from '../entities/Player';

/**
 * Renders rich Crystal Jungle environmental props cleanly separated from solid terrain:
 * - Background/midground platform scenery: pulsing crystal clusters, mossy ancient pillars,
 *   swaying hanging vines, and vibrant exotic jungle flowers.
 * - Foreground secret foliage curtains (`FOLIAGE_MASK`) that smoothly fade out when Neon Jack
 *   steps inside hidden alcoves!
 */
export class DecorRenderer {
  private maskAlpha = new Map<number, number>();

  renderBackgroundDecor(
    ctx: CanvasRenderingContext2D,
    decor: DecorSpawn[],
    camX: number,
    vw: number,
    time: number
  ): void {
    for (let i = 0; i < decor.length; i++) {
      const d = decor[i];
      if (d.kind === DecorKind.FOLIAGE_MASK) continue;

      const x = d.tx * TILE_SIZE;
      const y = d.ty * TILE_SIZE;
      if (x < camX - 140 || x > camX + vw + 140) continue;

      switch (d.kind) {
        case DecorKind.CRYSTAL_CLUSTER:
          this.drawCrystalCluster(ctx, x, y, d.scale ?? 1, time, i);
          break;
        case DecorKind.MOSSY_PILLAR:
          this.drawMossyPillar(ctx, x, y, d.heightTiles ?? 3, time, i);
          break;
        case DecorKind.HANGING_VINE:
          this.drawHangingVine(ctx, x, y, d.heightTiles ?? 2.4, time, i);
          break;
        case DecorKind.EXOTIC_FLOWER:
          this.drawExoticFlower(ctx, x, y, d.variant ?? 0, time, i);
          break;
      }
    }
  }

  /**
   * Renders lush foreground foliage curtains concealing hidden alcoves.
   * Smoothly fades to ~24% opacity when Neon Jack enters or glides behind the foliage!
   */
  renderForegroundFoliage(
    ctx: CanvasRenderingContext2D,
    decor: DecorSpawn[],
    player: Player,
    camX: number,
    vw: number,
    time: number,
    dt: number
  ): void {
    for (let i = 0; i < decor.length; i++) {
      const d = decor[i];
      if (d.kind !== DecorKind.FOLIAGE_MASK) continue;

      const x = d.tx * TILE_SIZE;
      const y = d.ty * TILE_SIZE;
      const w = (d.widthTiles ?? 3) * TILE_SIZE;
      const h = (d.heightTiles ?? 2) * TILE_SIZE;

      if (x + w < camX - 60 || x > camX + vw + 60) continue;

      const playerInside =
        player.x + player.w > x - 10 &&
        player.x < x + w + 10 &&
        player.y + player.h > y - 10 &&
        player.y < y + h + 10;

      const cur = this.maskAlpha.get(i) ?? 0.94;
      const target = playerInside ? 0.22 : 0.94;
      const next = cur + (target - cur) * (1 - Math.exp(-8 * dt));
      this.maskAlpha.set(i, next);

      ctx.save();
      ctx.globalAlpha = next;
      const sway = Math.sin(time * 2.1 + i) * 3.5;

      // Dense overlapping lush emerald fern curtain
      ctx.fillStyle = '#093836';
      ctx.beginPath();
      ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 14);
      ctx.fill();

      const leafCols = Math.max(3, Math.round(w / 28));
      for (let c = 0; c < leafCols; c++) {
        const lx = x + (c + 0.5) * (w / leafCols);
        const ly = y + h * 0.5;
        const leafSway = sway * (c % 2 === 0 ? 1 : -0.7);

        ctx.fillStyle = c % 2 === 0 ? '#116d52' : '#188f64';
        ctx.beginPath();
        ctx.ellipse(lx + leafSway, ly, 22, h * 0.48, (c % 2 === 0 ? -0.18 : 0.18), 0, Math.PI * 2);
        ctx.fill();

        // Crisp highlighted fern leaf midrib
        ctx.strokeStyle = 'rgba(116, 255, 190, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx + leafSway * 0.4, y + 6);
        ctx.lineTo(lx + leafSway, y + h - 6);
        ctx.stroke();
      }

      // Subtle glowing turquoise firefly/blossom hint inviting curious players to peek inside!
      const hintPulse = 0.5 + 0.5 * Math.sin(time * 4 + i * 2);
      ctx.fillStyle = `rgba(92, 255, 236, ${(0.55 * hintPulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.45, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawCrystalCluster(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    time: number,
    seed: number
  ): void {
    const cx = x + TILE_SIZE * 0.5;
    const baseY = y + TILE_SIZE;
    const pulse = 0.65 + 0.35 * Math.sin(time * 2.8 + seed * 1.3);

    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    // Subtle pulsing turquoise aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, -22, 4, 0, -22, 48);
    glow.addColorStop(0, `rgba(54, 255, 238, ${(0.34 * pulse).toFixed(2)})`);
    glow.addColorStop(1, 'rgba(12, 160, 178, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -22, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Left angled shard
    ctx.fillStyle = '#0c8b9e';
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-24, -26);
    ctx.lineTo(-12, -32);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();

    // Right angled shard
    ctx.fillStyle = '#11aac0';
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(14, -34);
    ctx.lineTo(24, -22);
    ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();

    // Central tall faceted crystal
    ctx.fillStyle = '#2cf2ea';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-8, -38);
    ctx.lineTo(0, -52);
    ctx.lineTo(10, -36);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();

    // Bright specular ridge
    ctx.fillStyle = `rgba(224, 255, 255, ${(0.62 + 0.25 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-4, -36);
    ctx.lineTo(0, -50);
    ctx.lineTo(3, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawMossyPillar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    heightTiles: number,
    time: number,
    seed: number
  ): void {
    const h = heightTiles * TILE_SIZE;
    const baseY = y + TILE_SIZE;
    const topY = baseY - h;
    const cx = x + TILE_SIZE * 0.5;
    const colW = 30;

    ctx.save();
    // Stone column shaft (darker muted stone so player & enemies clearly stand out in front)
    const grad = ctx.createLinearGradient(cx - colW * 0.5, topY, cx + colW * 0.5, topY);
    grad.addColorStop(0, '#10353e');
    grad.addColorStop(0.45, '#1d5460');
    grad.addColorStop(1, '#0b262e');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - colW * 0.5, topY + 8, colW, h - 14);

    // Pedestal base & capital
    ctx.fillStyle = '#184954';
    ctx.fillRect(cx - colW * 0.65, baseY - 10, colW * 1.3, 10);
    ctx.fillRect(cx - colW * 0.65, topY, colW * 1.3, 10);

    // Carved block seams
    ctx.strokeStyle = 'rgba(5, 20, 26, 0.6)';
    ctx.lineWidth = 1.5;
    for (let sy = topY + 34; sy < baseY - 16; sy += 28) {
      ctx.beginPath();
      ctx.moveTo(cx - colW * 0.5, sy);
      ctx.lineTo(cx + colW * 0.5, sy);
      ctx.stroke();
    }

    // Glowing carved turquoise temple rune strip
    const glow = 0.4 + 0.3 * Math.sin(time * 2.5 + seed);
    ctx.fillStyle = `rgba(56, 248, 232, ${glow.toFixed(2)})`;
    ctx.fillRect(cx - 5, topY + 20, 10, 4);
    ctx.fillRect(cx - 2, topY + 28, 4, 14);

    // Hanging emerald moss draped over pillar cap
    ctx.fillStyle = '#18a866';
    ctx.beginPath();
    ctx.moveTo(cx - colW * 0.65, topY);
    ctx.lineTo(cx + colW * 0.65, topY);
    ctx.lineTo(cx + colW * 0.55, topY + 18);
    ctx.lineTo(cx + 4, topY + 12);
    ctx.lineTo(cx - 6, topY + 24);
    ctx.lineTo(cx - colW * 0.55, topY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawHangingVine(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    heightTiles: number,
    time: number,
    seed: number
  ): void {
    const startX = x + TILE_SIZE * 0.5;
    const startY = y + 12;
    const len = heightTiles * TILE_SIZE;
    const sway = Math.sin(time * 2.2 + seed * 1.7) * 11;

    ctx.save();
    ctx.strokeStyle = '#15a86a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(startX + sway * 0.45, startY + len * 0.5, startX + sway, startY + len);
    ctx.stroke();

    // Small leaves along vine
    ctx.fillStyle = '#38e892';
    for (let t = 0.25; t <= 0.8; t += 0.28) {
      const vx = startX + sway * t * t;
      const vy = startY + len * t;
      const side = t > 0.5 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(vx + side * 6, vy, 6, 3, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing cyan jungle blossom at tip
    ctx.fillStyle = '#62fff0';
    ctx.beginPath();
    ctx.arc(startX + sway, startY + len, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawExoticFlower(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    variant: number,
    time: number,
    seed: number
  ): void {
    const cx = x + TILE_SIZE * 0.5;
    const baseY = y + TILE_SIZE;
    const sway = Math.sin(time * 2.6 + seed * 1.4) * 3.5;

    ctx.save();
    // Curved stem
    ctx.strokeStyle = '#1ec772';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway * 0.4, baseY - 12, cx + sway, baseY - 22);
    ctx.stroke();

    // Base leaves
    ctx.fillStyle = '#2be888';
    ctx.beginPath();
    ctx.ellipse(cx - 7, baseY - 4, 7, 3, -0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, baseY - 4, 7, 3, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Vibrant exotic petals (coral-pink or sunlit-gold variants)
    const fx = cx + sway;
    const fy = baseY - 23;
    const petalColor = variant % 2 === 0 ? '#ff4f8b' : '#ffba38';
    const centerColor = variant % 2 === 0 ? '#ffe86b' : '#5cf8ff';

    ctx.fillStyle = petalColor;
    for (let p = 0; p < 5; p++) {
      const ang = (p * Math.PI * 2) / 5 + sway * 0.03;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(ang) * 6, fy + Math.sin(ang) * 6, 5.2, 3.2, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
