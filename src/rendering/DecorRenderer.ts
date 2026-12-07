import { TILE_SIZE } from '../core/constants';
import { DecorKind } from '../levels/LevelTypes';
import type { DecorSpawn } from '../levels/LevelTypes';
import type { Player } from '../entities/Player';

/**
 * Multi-World Environmental Scenery & Foreground Secret Foliage Renderer:
 * - World 1 (Crystal Jungle): Pulsing crystal clusters, mossy pillars, hanging vines, exotic flowers, foliage curtains
 * - World 2 (Neon Metro): Glowing electric neon city pylons & holo beacons
 * - World 3 (Gothic Keep): Flickering medieval wall torches with warm radial firelight glow
 * - World 4 (Carrot Kingdom): Giant oversized whimsical flora & giant carrot/leaf stalks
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
      if (x < camX - 150 || x > camX + vw + 150) continue;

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
        case DecorKind.TORCH:
          this.drawCastleTorch(ctx, x, y, time, i);
          break;
        case DecorKind.NEON_PYLON:
          this.drawNeonPylon(ctx, x, y, d.heightTiles ?? 3, time, i);
          break;
        case DecorKind.GIANT_FLORA:
          this.drawGiantFlora(ctx, x, y, d.scale ?? 1.2, d.variant ?? 0, time, i);
          break;
      }
    }
  }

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
        ctx.ellipse(lx + leafSway, ly, 22, h * 0.48, c % 2 === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(116, 255, 190, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx + leafSway * 0.4, y + 6);
        ctx.lineTo(lx + leafSway, y + h - 6);
        ctx.stroke();
      }

      const hintPulse = 0.5 + 0.5 * Math.sin(time * 4 + i * 2);
      ctx.fillStyle = `rgba(92, 255, 236, ${(0.55 * hintPulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.45, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCastleTorch(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    seed: number
  ): void {
    const cx = x + TILE_SIZE * 0.5;
    const baseY = y + TILE_SIZE;
    const flick = Math.sin(time * 17 + seed * 2.1) * 2.5 + Math.cos(time * 27 + seed) * 1.4;

    // Warm flickering firelight halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, baseY - 34, 4, cx, baseY - 34, 72 + flick * 2);
    glow.addColorStop(0, 'rgba(255, 185, 62, 0.46)');
    glow.addColorStop(0.5, 'rgba(255, 92, 28, 0.16)');
    glow.addColorStop(1, 'rgba(255, 50, 10, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, baseY - 34, 72 + flick * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Iron wall sconce & wooden torch staff
    ctx.fillStyle = '#383e4d';
    ctx.fillRect(cx - 8, baseY - 12, 16, 6);
    ctx.fillStyle = '#6b3e1e';
    ctx.fillRect(cx - 3.5, baseY - 30, 7, 24);
    ctx.fillStyle = '#535c70';
    ctx.fillRect(cx - 7, baseY - 32, 14, 5);

    // Animated torch flame
    ctx.fillStyle = '#ff6d24';
    ctx.beginPath();
    ctx.moveTo(cx - 7, baseY - 32);
    ctx.quadraticCurveTo(cx - 9, baseY - 46, cx + flick * 0.5, baseY - 54 - Math.abs(flick));
    ctx.quadraticCurveTo(cx + 9, baseY - 46, cx + 7, baseY - 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffea70';
    ctx.beginPath();
    ctx.moveTo(cx - 4, baseY - 32);
    ctx.quadraticCurveTo(cx - 4, baseY - 41, cx + flick * 0.3, baseY - 46);
    ctx.quadraticCurveTo(cx + 4, baseY - 41, cx + 4, baseY - 32);
    ctx.closePath();
    ctx.fill();
  }

  private drawNeonPylon(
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
    const pulse = 0.65 + 0.35 * Math.sin(time * 4.5 + seed);

    ctx.fillStyle = '#1b2d47';
    ctx.fillRect(cx - 9, topY + 12, 18, h - 12);
    ctx.fillStyle = '#36547a';
    ctx.fillRect(cx - 14, baseY - 10, 28, 10);

    // Vertical glowing electric cyan strip
    ctx.fillStyle = `rgba(66, 240, 255, ${(0.55 * pulse).toFixed(2)})`;
    ctx.fillRect(cx - 2.5, topY + 16, 5, h - 28);

    // Beacon orb at top
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, topY + 8, 2, cx, topY + 8, 34);
    glow.addColorStop(0, `rgba(255, 224, 88, ${(0.55 * pulse).toFixed(2)})`);
    glow.addColorStop(1, 'rgba(60, 220, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, topY + 8, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#ffdf52';
    ctx.beginPath();
    ctx.arc(cx, topY + 8, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawGiantFlora(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    variant: number,
    time: number,
    seed: number
  ): void {
    const cx = x + TILE_SIZE * 0.5;
    const baseY = y + TILE_SIZE;
    const sway = Math.sin(time * 2.1 + seed) * 5;

    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    // Thick whimsical emerald stalk
    ctx.strokeStyle = '#18a85a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway * 0.4, -36, sway, -68);
    ctx.stroke();

    // Big oversized leaves
    ctx.fillStyle = '#32e078';
    ctx.beginPath();
    ctx.ellipse(-16, -22, 16, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(16, -34, 16, 7, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Oversized bright blossom or glowing bulb!
    const col = variant % 2 === 0 ? '#ff69a8' : '#ffaa38';
    ctx.fillStyle = col;
    for (let p = 0; p < 6; p++) {
      const a = (p * Math.PI * 2) / 6 + sway * 0.02;
      ctx.beginPath();
      ctx.ellipse(sway + Math.cos(a) * 12, -70 + Math.sin(a) * 12, 9, 5.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff078';
    ctx.beginPath();
    ctx.arc(sway, -70, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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

    ctx.fillStyle = '#0c8b9e';
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-24, -26);
    ctx.lineTo(-12, -32);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#11aac0';
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(14, -34);
    ctx.lineTo(24, -22);
    ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2cf2ea';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-8, -38);
    ctx.lineTo(0, -52);
    ctx.lineTo(10, -36);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();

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
    const grad = ctx.createLinearGradient(cx - colW * 0.5, topY, cx + colW * 0.5, topY);
    grad.addColorStop(0, '#10353e');
    grad.addColorStop(0.45, '#1d5460');
    grad.addColorStop(1, '#0b262e');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - colW * 0.5, topY + 8, colW, h - 14);

    ctx.fillStyle = '#184954';
    ctx.fillRect(cx - colW * 0.65, baseY - 10, colW * 1.3, 10);
    ctx.fillRect(cx - colW * 0.65, topY, colW * 1.3, 10);

    ctx.strokeStyle = 'rgba(5, 20, 26, 0.6)';
    ctx.lineWidth = 1.5;
    for (let sy = topY + 34; sy < baseY - 16; sy += 28) {
      ctx.beginPath();
      ctx.moveTo(cx - colW * 0.5, sy);
      ctx.lineTo(cx + colW * 0.5, sy);
      ctx.stroke();
    }

    const glow = 0.4 + 0.3 * Math.sin(time * 2.5 + seed);
    ctx.fillStyle = `rgba(56, 248, 232, ${glow.toFixed(2)})`;
    ctx.fillRect(cx - 5, topY + 20, 10, 4);
    ctx.fillRect(cx - 2, topY + 28, 4, 14);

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

    ctx.fillStyle = '#38e892';
    for (let t = 0.25; t <= 0.8; t += 0.28) {
      const vx = startX + sway * t * t;
      const vy = startY + len * t;
      const side = t > 0.5 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(vx + side * 6, vy, 6, 3, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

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
    ctx.strokeStyle = '#1ec772';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway * 0.4, baseY - 12, cx + sway, baseY - 22);
    ctx.stroke();

    ctx.fillStyle = '#2be888';
    ctx.beginPath();
    ctx.ellipse(cx - 7, baseY - 4, 7, 3, -0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, baseY - 4, 7, 3, 0.35, 0, Math.PI * 2);
    ctx.fill();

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
