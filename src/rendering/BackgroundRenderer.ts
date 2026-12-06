/**
 * Upgraded 3-Layer+ Parallax Background Renderer for World 1: Crystal Jungle.
 * Uses deliberately softer/deeper atmospheric contrast so foreground collision platforms,
 * enemies, and projectiles remain razor-sharp and readable on iPhone screens.
 *
 * Layers:
 *  - Sky: Alien twilight gradient, twinkling stars, twin ringed moons, subtle volumetric light shafts
 *  - Layer 1 (0.10x): Distant alien peaks & luminous crystal cathedral spires
 *  - Layer 2 (0.25x): Overgrown jungle temple ruins (stepped ziggurats, archways, glowing runes) & waterfalls
 *  - Layer 3 (0.50x): Foreground dark-emerald jungle silhouettes, swaying glow-vines & ambient fireflies/pollen
 */
export class BackgroundRenderer {
  private fireflies: {
    x: number;
    y: number;
    r: number;
    spd: number;
    phase: number;
    warm: boolean;
  }[] = [];
  private stars: { x: number; y: number; r: number; twinkle: number }[] = [];

  constructor() {
    for (let i = 0; i < 62; i++) {
      this.fireflies.push({
        x: Math.random() * 1600,
        y: Math.random() * 680,
        r: 1.4 + Math.random() * 2.4,
        spd: 10 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2,
        warm: i % 3 === 0,
      });
    }
    for (let i = 0; i < 65; i++) {
      this.stars.push({
        x: Math.random() * 1600,
        y: Math.random() * 260,
        r: 0.8 + Math.random() * 1.4,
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
    // 1. Deep, lush alien twilight sky gradient (high contrast against bright foreground platforms)
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, '#03101d');
    sky.addColorStop(0.36, '#062535');
    sky.addColorStop(0.72, '#09434a');
    sky.addColorStop(1, '#0d5e57');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // Twinkling starlight
    for (const st of this.stars) {
      const sx = ((st.x - camX * 0.025) % vw + vw) % vw;
      const sy = st.y * (vh / 624);
      const alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(time * 2.2 + st.twinkle));
      ctx.fillStyle = `rgba(175, 255, 248, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    this.drawAlienMoons(ctx, camX, vw, vh);
    this.drawLightShafts(ctx, camX, vw, vh, time);

    // 2. PARALLAX LAYER 1 (0.10x): Distant alien peaks & giant crystal spires
    this.drawFarPeaksAndSpires(ctx, camX * 0.1, camY * 0.04, vw, vh);

    // 3. PARALLAX LAYER 2 (0.25x): Mid-ground overgrown jungle temple ruins & waterfalls
    this.drawMidTempleRuinsAndWaterfalls(ctx, camX * 0.25, camY * 0.1, vw, vh, time);

    // 4. PARALLAX LAYER 3 (0.50x): Near jungle silhouettes & swaying canopy vines
    this.drawNearJungleSilhouettes(ctx, camX * 0.5, camY * 0.18, vw, vh, time);

    // 5. Drifting ambient fireflies (warm golden) & bioluminescent pollen (cyan)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const ff of this.fireflies) {
      const x =
        (((ff.x - camX * 0.42 + Math.sin(time * 0.85 + ff.phase) * 28) % (vw + 60)) + (vw + 60)) %
          (vw + 60) -
        30;
      const y =
        (((ff.y - time * ff.spd - camY * 0.14 + Math.cos(time * 1.1 + ff.phase) * 10) % (vh + 40)) +
          (vh + 40)) %
          (vh + 40) -
        20;
      const pulse = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 3.4 + ff.phase));
      ctx.fillStyle = ff.warm
        ? `rgba(255, 232, 118, ${pulse.toFixed(2)})`
        : `rgba(74, 255, 224, ${(pulse * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, ff.r, 0, Math.PI * 2);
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
    const mx = vw * 0.78 - ((camX * 0.012) % 240);
    const my = vh * 0.19;

    const glow = ctx.createRadialGradient(mx, my, 12, mx, my, 114);
    glow.addColorStop(0, 'rgba(92, 255, 232, 0.36)');
    glow.addColorStop(0.5, 'rgba(34, 200, 208, 0.12)');
    glow.addColorStop(1, 'rgba(10, 60, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 114, 0, Math.PI * 2);
    ctx.fill();

    const moonGrad = ctx.createLinearGradient(mx - 36, my - 36, mx + 36, my + 36);
    moonGrad.addColorStop(0, '#c8fff6');
    moonGrad.addColorStop(0.55, '#42d8d4');
    moonGrad.addColorStop(1, '#10566b');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(mx, my, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(-0.3);
    ctx.strokeStyle = 'rgba(165, 255, 240, 0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 70, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Warm amber companion moon
    const m2x = mx - 96;
    const m2y = my + 34;
    const m2Grad = ctx.createLinearGradient(m2x - 14, m2y - 14, m2x + 14, m2y + 14);
    m2Grad.addColorStop(0, '#fff3b8');
    m2Grad.addColorStop(1, '#cc7632');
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
    const span = 360;
    const offset = -((camX * 0.14) % span);
    for (let x = offset - span; x < vw + span; x += span) {
      const alpha = 0.036 + 0.016 * Math.sin(time * 0.8 + x * 0.01);
      const grad = ctx.createLinearGradient(x, 0, x + 95, vh);
      grad.addColorStop(0, `rgba(110, 255, 232, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(18, 180, 160, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 40, 0);
      ctx.lineTo(x + 140, 0);
      ctx.lineTo(x + 25, vh);
      ctx.lineTo(x - 75, vh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFarPeaksAndSpires(
    ctx: CanvasRenderingContext2D,
    scrollX: number,
    scrollY: number,
    vw: number,
    vh: number
  ): void {
    const segW = 400;
    const baseY = vh * 0.8 - scrollY;
    const startIdx = Math.floor(scrollX / segW) - 1;
    const count = Math.ceil(vw / segW) + 3;

    for (let i = startIdx; i < startIdx + count; i++) {
      const x = i * segW - scrollX;
      const h1 = 160 + Math.abs(Math.sin(i * 1.9)) * 135;
      const h2 = 130 + Math.abs(Math.cos(i * 2.7)) * 115;

      // Distant jagged alien mountain range
      ctx.fillStyle = '#072c38';
      ctx.beginPath();
      ctx.moveTo(x, vh + 24);
      ctx.lineTo(x + 48, baseY - h1 * 0.72);
      ctx.lineTo(x + 148, baseY - h1);
      ctx.lineTo(x + 245, baseY - h2 * 0.86);
      ctx.lineTo(x + 345, baseY - h2);
      ctx.lineTo(x + segW + 20, vh + 24);
      ctx.closePath();
      ctx.fill();

      // Distant giant turquoise crystal spire emerging from ridge
      const cx = x + 148;
      const cy = baseY - h1 + 12;
      ctx.fillStyle = 'rgba(32, 198, 196, 0.24)';
      ctx.beginPath();
      ctx.moveTo(cx - 24, baseY + 20);
      ctx.lineTo(cx - 8, cy - 78);
      ctx.lineTo(cx + 14, cy - 104);
      ctx.lineTo(cx + 34, cy - 48);
      ctx.lineTo(cx + 44, baseY + 20);
      ctx.closePath();
      ctx.fill();

      // Crisp specular facet
      ctx.fillStyle = 'rgba(138, 255, 246, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 78);
      ctx.lineTo(cx + 14, cy - 104);
      ctx.lineTo(cx + 9, baseY + 20);
      ctx.lineTo(cx - 12, baseY + 20);
      ctx.closePath();
      ctx.fill();
    }

    // Soft teal atmospheric mist separating Layer 1 & Layer 2
    const mist = ctx.createLinearGradient(0, baseY - 70, 0, vh);
    mist.addColorStop(0, 'rgba(14, 118, 122, 0)');
    mist.addColorStop(0.55, 'rgba(14, 118, 122, 0.14)');
    mist.addColorStop(1, 'rgba(7, 56, 64, 0.34)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, baseY - 70, vw, vh - baseY + 70);
  }

  private drawMidTempleRuinsAndWaterfalls(
    ctx: CanvasRenderingContext2D,
    scrollX: number,
    scrollY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const segW = 480;
    const baseY = vh * 0.88 - scrollY;
    const startIdx = Math.floor(scrollX / segW) - 1;
    const count = Math.ceil(vw / segW) + 3;

    for (let i = startIdx; i < startIdx + count; i++) {
      const x = i * segW - scrollX;
      const cliffH = 128 + (Math.abs(i * 53) % 4) * 32;
      const topY = baseY - cliffH;

      // Cliff silhouette
      ctx.fillStyle = '#08363b';
      ctx.beginPath();
      ctx.moveTo(x - 10, vh + 24);
      ctx.lineTo(x + 24, topY);
      ctx.lineTo(x + 235, topY - 10);
      ctx.lineTo(x + 288, topY + 34);
      ctx.lineTo(x + 445, topY + 20);
      ctx.lineTo(x + segW + 10, vh + 24);
      ctx.closePath();
      ctx.fill();

      // Ancient Overgrown Jungle Temple Ziggurat / Archway on odd ridges!
      if (((i % 2) + 2) % 2 === 1) {
        const tx = x + 92;
        const ty = topY - 6;

        // Stepped stone ziggurat silhouette
        ctx.fillStyle = '#0b444b';
        ctx.fillRect(tx, ty - 28, 122, 34);
        ctx.fillRect(tx + 16, ty - 54, 90, 28);
        ctx.fillRect(tx + 34, ty - 76, 54, 24);

        // Weathered temple doorway arch
        ctx.fillStyle = '#041f27';
        ctx.beginPath();
        ctx.arc(tx + 61, ty - 16, 15, Math.PI, Math.PI * 2);
        ctx.lineTo(tx + 76, ty + 6);
        ctx.lineTo(tx + 46, ty + 6);
        ctx.closePath();
        ctx.fill();

        // Glowing ancient turquoise temple glyphs
        const runeAlpha = 0.35 + 0.25 * Math.sin(time * 2.4 + i);
        ctx.fillStyle = `rgba(66, 255, 236, ${runeAlpha.toFixed(2)})`;
        ctx.fillRect(tx + 54, ty - 66, 14, 4);
        ctx.fillRect(tx + 26, ty - 42, 10, 3);
        ctx.fillRect(tx + 86, ty - 42, 10, 3);

        // Moss drapes over temple tiers
        ctx.fillStyle = '#117058';
        ctx.fillRect(tx + 14, ty - 54, 94, 5);
        ctx.fillRect(tx + 32, ty - 76, 58, 5);
      } else {
        // Lush mossy cliff cap + seamless glowing waterfall
        ctx.fillStyle = '#106e58';
        ctx.beginPath();
        ctx.moveTo(x + 22, topY + 12);
        ctx.quadraticCurveTo(x + 125, topY - 26, x + 238, topY - 2);
        ctx.lineTo(x + 234, topY + 14);
        ctx.lineTo(x + 22, topY + 16);
        ctx.closePath();
        ctx.fill();

        const wx = x + 132;
        const wy = topY + 4;
        const ww = 48;
        const wh = vh - wy + 24;

        const wfGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy);
        wfGrad.addColorStop(0, 'rgba(24, 185, 200, 0.06)');
        wfGrad.addColorStop(0.22, 'rgba(66, 224, 232, 0.32)');
        wfGrad.addColorStop(0.5, 'rgba(130, 255, 250, 0.42)');
        wfGrad.addColorStop(0.78, 'rgba(66, 224, 232, 0.32)');
        wfGrad.addColorStop(1, 'rgba(24, 185, 200, 0.06)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(wx, wy, ww, wh);

        ctx.fillStyle = 'rgba(215, 255, 255, 0.42)';
        const streakOffset = (time * 130) % 48;
        for (let sy = wy + streakOffset - 48; sy < vh + 24; sy += 48) {
          ctx.fillRect(wx + 12, sy, 3.5, 22);
          ctx.fillRect(wx + 30, sy + 18, 4, 24);
        }
      }

      // Crumbling moss-draped stone obelisk beside cliff drop
      const ox = x + 355;
      const oy = topY + 20;
      ctx.fillStyle = '#0c474d';
      ctx.beginPath();
      ctx.moveTo(ox - 10, oy + 12);
      ctx.lineTo(ox - 6, oy - 48);
      ctx.lineTo(ox + 2, oy - 58);
      ctx.lineTo(ox + 10, oy - 46);
      ctx.lineTo(ox + 12, oy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(68, 255, 234, 0.34)';
      ctx.fillRect(ox - 2, oy - 36, 4, 16);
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
    const segW = 310;
    const baseY = vh - scrollY * 0.35;
    const startIdx = Math.floor(scrollX / segW) - 1;
    const count = Math.ceil(vw / segW) + 3;

    for (let i = startIdx; i < startIdx + count; i++) {
      const x = i * segW - scrollX;

      // Deep dark-teal foreground frond silhouettes (subtle contrast so gameplay pops)
      ctx.fillStyle = 'rgba(5, 36, 42, 0.72)';
      ctx.beginPath();
      ctx.moveTo(x + 28, baseY + 20);
      ctx.quadraticCurveTo(x + 68, baseY - 122, x + 144, baseY - 142);
      ctx.quadraticCurveTo(x + 92, baseY - 78, x + 80, baseY + 20);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + 64, baseY + 20);
      ctx.quadraticCurveTo(x + 22, baseY - 98, x - 38, baseY - 114);
      ctx.quadraticCurveTo(x + 14, baseY - 62, x + 36, baseY + 20);
      ctx.closePath();
      ctx.fill();

      // Hanging canopy vines with softly glowing blossoms
      const sway = Math.sin(time * 1.5 + i * 1.3) * 9;
      const vineLen = 72 + (Math.abs(i * 31) % 62);
      ctx.strokeStyle = 'rgba(18, 128, 102, 0.42)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 160, -10);
      ctx.quadraticCurveTo(x + 160 + sway * 0.5, vineLen * 0.5, x + 160 + sway, vineLen);
      ctx.stroke();

      ctx.fillStyle = 'rgba(84, 255, 224, 0.55)';
      ctx.beginPath();
      ctx.arc(x + 160 + sway, vineLen, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
