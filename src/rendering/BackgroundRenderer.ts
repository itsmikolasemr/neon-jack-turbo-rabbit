/**
 * 3-Layer+ Parallax Background Renderer for World 1: Crystal Jungle (Diamondus-inspired).
 * Features twin alien moons, distant crystal spires, cascading waterfalls, hanging vines,
 * volumetric light beams, and floating bioluminescent spores.
 */
export class BackgroundRenderer {
  private spores: { x: number; y: number; r: number; spd: number; phase: number }[] = [];
  private stars: { x: number; y: number; r: number; twinkle: number }[] = [];

  constructor() {
    for (let i = 0; i < 48; i++) {
      this.spores.push({
        x: Math.random() * 1400,
        y: Math.random() * 640,
        r: 1.5 + Math.random() * 2.6,
        spd: 14 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 55; i++) {
      this.stars.push({
        x: Math.random() * 1400,
        y: Math.random() * 240,
        r: 0.9 + Math.random() * 1.5,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    // 1. Vibrant alien twilight-jungle sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, '#041424');
    sky.addColorStop(0.36, '#083244');
    sky.addColorStop(0.72, '#0c595c');
    sky.addColorStop(1, '#127d6b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // Subtle twinkling stars in upper sky
    for (const st of this.stars) {
      const sx = ((st.x - camX * 0.03) % vw + vw) % vw;
      const sy = st.y * (vh / 540);
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.4 + st.twinkle));
      ctx.fillStyle = `rgba(175, 255, 248, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Twin alien moons
    this.drawAlienMoons(ctx, camX, vw, vh);

    // Volumetric emerald/cyan light shafts
    this.drawLightShafts(ctx, camX, vw, vh, time);

    // 2. PARALLAX LAYER 1 (0.12x): Distant giant crystal spires & alien mountain ridges
    this.drawFarCrystalMountains(ctx, camX * 0.12, camY * 0.05, vw, vh);

    // 3. PARALLAX LAYER 2 (0.30x): Midground jade cliffs & cascading glowing waterfalls
    this.drawMidCliffsAndWaterfalls(ctx, camX * 0.3, camY * 0.12, vw, vh, time);

    // 4. PARALLAX LAYER 3 (0.58x): Foreground jungle canopy, alien ferns & luminous crystal clusters
    this.drawNearJungleSilhouettes(ctx, camX * 0.58, camY * 0.22, vw, vh, time);

    // 5. Drifting bioluminescent spores
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sp of this.spores) {
      const x = ((sp.x - camX * 0.45 + Math.sin(time * 0.9 + sp.phase) * 24) % (vw + 60) + (vw + 60)) % (vw + 60) - 30;
      const y = ((sp.y - time * sp.spd - camY * 0.18) % (vh + 40) + (vh + 40)) % (vh + 40) - 20;
      const pulse = 0.35 + 0.45 * Math.sin(time * 3.5 + sp.phase);
      ctx.fillStyle = `rgba(74, 255, 224, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAlienMoons(
    ctx: CanvasRenderingContext2D,
    camX: number,
    vw: number,
    vh: number
  ): void {
    const mx = vw * 0.78 - (camX * 0.015) % 240;
    const my = vh * 0.21;

    // Large ringed turquoise moon
    const glow = ctx.createRadialGradient(mx, my, 12, mx, my, 108);
    glow.addColorStop(0, 'rgba(92, 255, 232, 0.45)');
    glow.addColorStop(0.45, 'rgba(34, 200, 208, 0.16)');
    glow.addColorStop(1, 'rgba(10, 60, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 108, 0, Math.PI * 2);
    ctx.fill();

    const moonGrad = ctx.createLinearGradient(mx - 34, my - 34, mx + 34, my + 34);
    moonGrad.addColorStop(0, '#c2fff5');
    moonGrad.addColorStop(0.55, '#4ee2db');
    moonGrad.addColorStop(1, '#126478');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(mx, my, 38, 0, Math.PI * 2);
    ctx.fill();

    // Tilted planetary ring
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(165, 255, 240, 0.48)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 68, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Smaller amber companion moon
    const m2x = mx - 92;
    const m2y = my + 32;
    const m2Grad = ctx.createLinearGradient(m2x - 14, m2y - 14, m2x + 14, m2y + 14);
    m2Grad.addColorStop(0, '#fff3b8');
    m2Grad.addColorStop(1, '#d67e36');
    ctx.fillStyle = m2Grad;
    ctx.beginPath();
    ctx.arc(m2x, m2y, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawLightShafts(
    ctx: CanvasRenderingContext2D,
    camX: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const span = 320;
    const offset = -((camX * 0.16) % span);
    for (let x = offset - span; x < vw + span; x += span) {
      const alpha = 0.045 + 0.02 * Math.sin(time * 0.9 + x * 0.01);
      const grad = ctx.createLinearGradient(x, 0, x + 90, vh);
      grad.addColorStop(0, `rgba(110, 255, 232, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(18, 180, 160, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 40, 0);
      ctx.lineTo(x + 130, 0);
      ctx.lineTo(x + 25, vh);
      ctx.lineTo(x - 65, vh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFarCrystalMountains(
    ctx: CanvasRenderingContext2D,
    scrollX: number,
    scrollY: number,
    vw: number,
    vh: number
  ): void {
    const segW = 360;
    const baseY = vh * 0.78 - scrollY;
    const startIdx = Math.floor(scrollX / segW) - 1;
    const count = Math.ceil(vw / segW) + 3;

    for (let i = startIdx; i < startIdx + count; i++) {
      const x = i * segW - scrollX;
      const h1 = 150 + Math.abs(Math.sin(i * 1.9)) * 120;
      const h2 = 120 + Math.abs(Math.cos(i * 2.7)) * 105;

      // Distant jade mountain silhouette
      ctx.fillStyle = '#093944';
      ctx.beginPath();
      ctx.moveTo(x, vh + 20);
      ctx.lineTo(x + 45, baseY - h1 * 0.72);
      ctx.lineTo(x + 135, baseY - h1);
      ctx.lineTo(x + 225, baseY - h2 * 0.88);
      ctx.lineTo(x + 315, baseY - h2);
      ctx.lineTo(x + segW + 20, vh + 20);
      ctx.closePath();
      ctx.fill();

      // Giant translucent turquoise crystal spire emerging from ridge
      const cx = x + 135;
      const cy = baseY - h1 + 10;
      ctx.fillStyle = 'rgba(38, 224, 214, 0.32)';
      ctx.beginPath();
      ctx.moveTo(cx - 22, baseY + 20);
      ctx.lineTo(cx - 8, cy - 72);
      ctx.lineTo(cx + 12, cy - 92);
      ctx.lineTo(cx + 32, cy - 42);
      ctx.lineTo(cx + 42, baseY + 20);
      ctx.closePath();
      ctx.fill();

      // Lit crystal facet edge
      ctx.fillStyle = 'rgba(145, 255, 245, 0.34)';
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 72);
      ctx.lineTo(cx + 12, cy - 92);
      ctx.lineTo(cx + 8, baseY + 20);
      ctx.lineTo(cx - 12, baseY + 20);
      ctx.closePath();
      ctx.fill();
    }

    // Horizon mist band for atmospheric depth
    const mist = ctx.createLinearGradient(0, baseY - 60, 0, vh);
    mist.addColorStop(0, 'rgba(20, 150, 148, 0)');
    mist.addColorStop(0.6, 'rgba(20, 150, 148, 0.16)');
    mist.addColorStop(1, 'rgba(10, 82, 86, 0.35)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, baseY - 60, vw, vh - baseY + 60);
  }

  private drawMidCliffsAndWaterfalls(
    ctx: CanvasRenderingContext2D,
    scrollX: number,
    scrollY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const segW = 420;
    const baseY = vh * 0.86 - scrollY;
    const startIdx = Math.floor(scrollX / segW) - 1;
    const count = Math.ceil(vw / segW) + 3;

    for (let i = startIdx; i < startIdx + count; i++) {
      const x = i * segW - scrollX;
      const cliffH = 120 + ((Math.abs(i * 53) % 4) * 32);

      // Cliff mass
      ctx.fillStyle = '#0a4648';
      ctx.beginPath();
      ctx.moveTo(x - 10, vh + 20);
      ctx.lineTo(x + 20, baseY - cliffH);
      ctx.lineTo(x + 195, baseY - cliffH - 12);
      ctx.lineTo(x + 245, baseY - cliffH + 34);
      ctx.lineTo(x + 390, baseY - cliffH + 22);
      ctx.lineTo(x + segW + 10, vh + 20);
      ctx.closePath();
      ctx.fill();

      // Lush emerald canopy cap
      ctx.fillStyle = '#158f6c';
      ctx.beginPath();
      ctx.moveTo(x + 18, baseY - cliffH + 12);
      ctx.quadraticCurveTo(x + 108, baseY - cliffH - 28, x + 200, baseY - cliffH);
      ctx.lineTo(x + 195, baseY - cliffH + 14);
      ctx.lineTo(x + 18, baseY - cliffH + 18);
      ctx.closePath();
      ctx.fill();

      // Cascading glowing waterfall on alternating ridges
      if (((i % 2) + 2) % 2 === 0) {
        const wx = x + 118;
        const wy = baseY - cliffH + 4;
        const ww = 42;
        const wh = vh - wy + 20;

        const wfGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy);
        wfGrad.addColorStop(0, 'rgba(32, 210, 224, 0.22)');
        wfGrad.addColorStop(0.5, 'rgba(130, 255, 250, 0.56)');
        wfGrad.addColorStop(1, 'rgba(32, 210, 224, 0.22)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(wx, wy, ww, wh);

        // Animated falling foam streaks
        ctx.fillStyle = 'rgba(215, 255, 255, 0.55)';
        const streakOffset = (time * 135) % 44;
        for (let sy = wy + streakOffset - 44; sy < vh + 20; sy += 44) {
          ctx.fillRect(wx + 8, sy, 4, 22);
          ctx.fillRect(wx + 24, sy + 16, 5, 26);
        }
      }
    }
  }

  private drawNearJungleSilhouettes(
    ctx: CanvasRenderingContext2D,
    scrollX: number,
    scrollY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const segW = 290;
    const baseY = vh - scrollY * 0.4;
    const startIdx = Math.floor(scrollX / segW) - 1;
    const count = Math.ceil(vw / segW) + 3;

    for (let i = startIdx; i < startIdx + count; i++) {
      const x = i * segW - scrollX;

      // Silhouetted giant alien palm/fern fronds rising from bottom
      ctx.fillStyle = '#072f34';
      ctx.beginPath();
      ctx.moveTo(x + 30, baseY + 20);
      ctx.quadraticCurveTo(x + 65, baseY - 115, x + 135, baseY - 135);
      ctx.quadraticCurveTo(x + 88, baseY - 75, x + 78, baseY + 20);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + 64, baseY + 20);
      ctx.quadraticCurveTo(x + 25, baseY - 95, x - 35, baseY - 110);
      ctx.quadraticCurveTo(x + 15, baseY - 60, x + 36, baseY + 20);
      ctx.closePath();
      ctx.fill();

      // Glowing crystal node tucked in foliage
      const gx = x + 195;
      const gy = baseY - 38;
      ctx.fillStyle = 'rgba(24, 226, 206, 0.28)';
      ctx.beginPath();
      ctx.moveTo(gx - 12, gy + 45);
      ctx.lineTo(gx - 2, gy - 26);
      ctx.lineTo(gx + 14, gy + 45);
      ctx.closePath();
      ctx.fill();

      // Hanging glowing vine from top canopy
      const sway = Math.sin(time * 1.6 + i * 1.3) * 8;
      const vineLen = 65 + (Math.abs(i * 29) % 55);
      ctx.strokeStyle = 'rgba(20, 148, 118, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 145, -10);
      ctx.quadraticCurveTo(x + 145 + sway * 0.5, vineLen * 0.5, x + 145 + sway, vineLen);
      ctx.stroke();

      // Glowing vine blossom
      ctx.fillStyle = 'rgba(84, 255, 224, 0.65)';
      ctx.beginPath();
      ctx.arc(x + 145 + sway, vineLen, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
