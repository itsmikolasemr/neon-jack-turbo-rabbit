import { WorldThemeId } from '../levels/LevelTypes';

/**
 * Multi-World 3-Layer+ Parallax Background Renderer.
 * Renders a genuinely distinct atmosphere and architecture for each of the 4 Worlds:
 *  - World 1 (Crystal Jungle): Alien twilight, twin moons, crystal peaks, overgrown jungle temple ruins & waterfalls
 *  - World 2 (Neon Metro): Electric midnight-blue megacity, neon skyscrapers, skyway monorails & lightning sparks
 *  - World 3 (Gothic Keep): Storm-lit giant harvest moon, haunted cathedral spires, drifting mist & bats
 *  - World 4 (Carrot Kingdom): Sunlit emerald-amber alien meadow, giant carrot hills & colossal mushroom silhouettes
 */
export class BackgroundRenderer {
  private motes: {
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
      this.motes.push({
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
    time: number,
    theme: WorldThemeId = WorldThemeId.CRYSTAL_JUNGLE
  ): void {
    switch (theme) {
      case WorldThemeId.NEON_METRO:
        this.renderNeonMetro(ctx, camX, camY, vw, vh, time);
        return;
      case WorldThemeId.GOTHIC_KEEP:
        this.renderGothicKeep(ctx, camX, camY, vw, vh, time);
        return;
      case WorldThemeId.CARROT_KINGDOM:
        this.renderCarrotKingdom(ctx, camX, camY, vw, vh, time);
        return;
      default:
        this.renderCrystalJungle(ctx, camX, camY, vw, vh, time);
        return;
    }
  }

  // =========================================================================
  // WORLD 1: CRYSTAL JUNGLE (DIAMONDUS STYLE)
  // =========================================================================
  private renderCrystalJungle(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, '#03101d');
    sky.addColorStop(0.36, '#062535');
    sky.addColorStop(0.72, '#09434a');
    sky.addColorStop(1, '#0d5e57');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    this.drawStars(ctx, camX, vw, vh, time, '175, 255, 248');
    this.drawAlienMoons(ctx, camX, vw, vh);
    this.drawLightShafts(ctx, camX, vw, vh, time, '110, 255, 232');
    this.drawFarPeaksAndSpires(ctx, camX * 0.1, camY * 0.04, vw, vh);
    this.drawMidTempleRuinsAndWaterfalls(ctx, camX * 0.25, camY * 0.1, vw, vh, time);
    this.drawNearJungleSilhouettes(ctx, camX * 0.5, camY * 0.18, vw, vh, time);
    this.drawAmbientMotes(ctx, camX, camY, vw, vh, time, '255, 232, 118', '74, 255, 224');
  }

  // =========================================================================
  // WORLD 2: NEON METRO (TUBELECTRIC STYLE)
  // =========================================================================
  private renderNeonMetro(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, '#040c1f');
    sky.addColorStop(0.45, '#0b1e42');
    sky.addColorStop(0.82, '#103561');
    sky.addColorStop(1, '#154d75');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    this.drawStars(ctx, camX, vw, vh, time, '170, 230, 255');

    // Layer 1 (0.12x): Distant gleaming cyber megacity skyline
    const farX = camX * 0.12;
    const bW = 86;
    const baseFar = vh * 0.86 - camY * 0.04;
    const start1 = Math.floor(farX / bW) - 1;
    const count1 = Math.ceil(vw / bW) + 3;
    for (let i = start1; i < start1 + count1; i++) {
      const x = i * bW - farX;
      const h = 140 + ((Math.abs(i * 97) % 7) * 36);
      ctx.fillStyle = '#091b38';
      ctx.fillRect(x, baseFar - h, bW - 6, h + 140);
      // Neon spire antenna
      if (i % 3 === 0) {
        ctx.fillStyle = '#38d8ff';
        ctx.fillRect(x + bW * 0.44, baseFar - h - 42, 3, 42);
      }
      // Subtle lit skyscraper window rows
      ctx.fillStyle = i % 2 === 0 ? 'rgba(66, 230, 255, 0.25)' : 'rgba(255, 212, 72, 0.24)';
      for (let wy = baseFar - h + 14; wy < baseFar - 20; wy += 18) {
        ctx.fillRect(x + 10, wy, bW - 26, 4);
      }
    }

    // Layer 2 (0.28x): Midground cyber towers + glowing high-speed skyway track
    const midX = camX * 0.28;
    const segW = 240;
    const start2 = Math.floor(midX / segW) - 1;
    const count2 = Math.ceil(vw / segW) + 3;
    const trackY = vh * 0.56 - camY * 0.1;

    // Illuminated horizontal skyway rail
    ctx.fillStyle = '#112c4f';
    ctx.fillRect(0, trackY, vw, 14);
    ctx.fillStyle = 'rgba(72, 245, 255, 0.55)';
    ctx.fillRect(0, trackY + 5, vw, 3);

    // Zipping distant monorail light streak
    const trainX = ((time * 380 - midX * 0.5) % (vw + 340) + (vw + 340)) % (vw + 340) - 170;
    ctx.fillStyle = '#ffe55c';
    ctx.fillRect(trainX, trackY - 8, 95, 7);
    ctx.fillStyle = '#52f8ff';
    ctx.fillRect(trainX + 6, trackY - 6, 78, 3);

    for (let i = start2; i < start2 + count2; i++) {
      const x = i * segW - midX;
      const th = 155 + ((Math.abs(i * 61) % 4) * 38);
      ctx.fillStyle = '#0d2645';
      ctx.fillRect(x + 30, vh - th, 118, th + 60);
      ctx.fillStyle = 'rgba(68, 242, 255, 0.35)';
      ctx.fillRect(x + 36, vh - th + 6, 4, th - 12);
      ctx.fillRect(x + 138, vh - th + 6, 4, th - 12);
    }

    // Layer 3 (0.50x): Electric power arches & sparks
    this.drawAmbientMotes(ctx, camX, camY, vw, vh, time, '255, 224, 88', '72, 245, 255');
  }

  // =========================================================================
  // WORLD 3: GOTHIC KEEP (MEDIVO STYLE)
  // =========================================================================
  private renderGothicKeep(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, '#0a0e1a');
    sky.addColorStop(0.45, '#192136');
    sky.addColorStop(0.8, '#283148');
    sky.addColorStop(1, '#363b4f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    this.drawStars(ctx, camX, vw, vh, time, '220, 228, 255');

    // Giant luminous harvest moon
    const mx = vw * 0.72 - ((camX * 0.01) % 180);
    const my = vh * 0.22;
    const halo = ctx.createRadialGradient(mx, my, 24, mx, my, 150);
    halo.addColorStop(0, 'rgba(255, 226, 165, 0.42)');
    halo.addColorStop(0.55, 'rgba(220, 140, 88, 0.14)');
    halo.addColorStop(1, 'rgba(40, 32, 56, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff0c4';
    ctx.beginPath();
    ctx.arc(mx, my, 52, 0, Math.PI * 2);
    ctx.fill();

    // Layer 1 (0.12x): Distant Gothic cathedral spires & castle keeps
    const farX = camX * 0.12;
    const seg1 = 360;
    const base1 = vh * 0.82 - camY * 0.04;
    const start1 = Math.floor(farX / seg1) - 1;
    for (let i = start1; i < start1 + Math.ceil(vw / seg1) + 3; i++) {
      const x = i * seg1 - farX;
      ctx.fillStyle = '#141929';
      ctx.fillRect(x + 30, base1 - 150, 120, 260);
      ctx.beginPath();
      ctx.moveTo(x + 30, base1 - 150);
      ctx.lineTo(x + 90, base1 - 245);
      ctx.lineTo(x + 150, base1 - 150);
      ctx.closePath();
      ctx.fill();

      ctx.fillRect(x + 210, base1 - 190, 80, 300);
      ctx.beginPath();
      ctx.moveTo(x + 210, base1 - 190);
      ctx.lineTo(x + 250, base1 - 270);
      ctx.lineTo(x + 290, base1 - 190);
      ctx.closePath();
      ctx.fill();

      // Glowing stained glass castle window
      ctx.fillStyle = 'rgba(255, 162, 68, 0.45)';
      ctx.beginPath();
      ctx.arc(x + 90, base1 - 95, 10, Math.PI, Math.PI * 2);
      ctx.lineTo(x + 100, base1 - 65);
      ctx.lineTo(x + 80, base1 - 65);
      ctx.closePath();
      ctx.fill();
    }

    // Layer 2 (0.28x): Castle battlements & arched colonnades
    const midX = camX * 0.28;
    const seg2 = 300;
    const base2 = vh * 0.9 - camY * 0.1;
    const start2 = Math.floor(midX / seg2) - 1;
    for (let i = start2; i < start2 + Math.ceil(vw / seg2) + 3; i++) {
      const x = i * seg2 - midX;
      ctx.fillStyle = '#1c2133';
      ctx.fillRect(x, base2 - 110, seg2 + 2, 190);
      // Crenellations
      for (let c = 0; c < seg2; c += 36) {
        ctx.fillRect(x + c, base2 - 128, 20, 20);
      }
    }

    // Fluttering distant silhouette bats
    ctx.fillStyle = '#090c14';
    for (let b = 0; b < 6; b++) {
      const bx = (((b * 260 + time * (48 + b * 6) - camX * 0.2) % (vw + 100)) + (vw + 100)) % (vw + 100) - 50;
      const by = vh * 0.28 + Math.sin(time * 2.5 + b) * 32 + (b % 3) * 28;
      const wing = Math.sin(time * 14 + b * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 9, by - 4 + wing);
      ctx.lineTo(bx - 3, by + 3);
      ctx.lineTo(bx + 3, by + 3);
      ctx.lineTo(bx + 9, by - 4 + wing);
      ctx.closePath();
      ctx.fill();
    }

    // Warm floating torch embers & castle mist
    this.drawAmbientMotes(ctx, camX, camY, vw, vh, time, '255, 162, 68', '195, 205, 230');
  }

  // =========================================================================
  // WORLD 4: CARROT KINGDOM (CARROTUS STYLE)
  // =========================================================================
  private renderCarrotKingdom(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number
  ): void {
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, '#0a334a');
    sky.addColorStop(0.42, '#146670');
    sky.addColorStop(0.76, '#2a8f6f');
    sky.addColorStop(1, '#5fa858');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // Radiant golden meadow sun
    const sx = vw * 0.76 - ((camX * 0.012) % 200);
    const sy = vh * 0.2;
    const sunGlow = ctx.createRadialGradient(sx, sy, 18, sx, sy, 130);
    sunGlow.addColorStop(0, 'rgba(255, 240, 155, 0.72)');
    sunGlow.addColorStop(0.5, 'rgba(255, 178, 72, 0.22)');
    sunGlow.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sx, sy, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff2a6';
    ctx.beginPath();
    ctx.arc(sx, sy, 38, 0, Math.PI * 2);
    ctx.fill();

    this.drawLightShafts(ctx, camX, vw, vh, time, '255, 236, 152');

    // Layer 1 (0.12x): Rolling giant emerald & carrot-orange whimsical hills
    const farX = camX * 0.12;
    const seg1 = 380;
    const base1 = vh * 0.86 - camY * 0.05;
    const start1 = Math.floor(farX / seg1) - 1;
    for (let i = start1; i < start1 + Math.ceil(vw / seg1) + 3; i++) {
      const x = i * seg1 - farX;
      ctx.fillStyle = '#125c4c';
      ctx.beginPath();
      ctx.ellipse(x + 190, base1 + 30, 230, 175 + ((Math.abs(i * 37) % 3) * 32), 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Whimsical giant carrot monument peaking above hills
      const cx = x + 190;
      const cy = base1 - 125;
      ctx.fillStyle = 'rgba(240, 126, 40, 0.35)';
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 50);
      ctx.lineTo(cx, cy - 60);
      ctx.lineTo(cx + 22, cy + 50);
      ctx.closePath();
      ctx.fill();
    }

    // Layer 2 (0.28x): Giant whimsical mushroom silhouettes & lush ridges
    const midX = camX * 0.28;
    const seg2 = 340;
    const base2 = vh * 0.92 - camY * 0.12;
    const start2 = Math.floor(midX / seg2) - 1;
    for (let i = start2; i < start2 + Math.ceil(vw / seg2) + 3; i++) {
      const x = i * seg2 - midX;
      const mh = 110 + ((Math.abs(i * 43) % 3) * 38);
      // Giant mushroom stalk
      ctx.fillStyle = '#166e4e';
      ctx.fillRect(x + 125, base2 - mh, 28, mh + 60);
      // Oversized mushroom dome
      ctx.fillStyle = i % 2 === 0 ? '#a8422b' : '#b86824';
      ctx.beginPath();
      ctx.ellipse(x + 139, base2 - mh, 78, 42, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    this.drawAmbientMotes(ctx, camX, camY, vw, vh, time, '255, 240, 125', '120, 255, 170');
  }

  // ==================== SHARED HELPERS ====================

  private drawStars(
    ctx: CanvasRenderingContext2D,
    camX: number,
    vw: number,
    vh: number,
    time: number,
    rgb: string
  ): void {
    for (const st of this.stars) {
      const sx = ((st.x - camX * 0.025) % vw + vw) % vw;
      const sy = st.y * (vh / 624);
      const alpha = 0.24 + 0.48 * (0.5 + 0.5 * Math.sin(time * 2.2 + st.twinkle));
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number,
    warmRgb: string,
    coolRgb: string
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const ff of this.motes) {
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
        ? `rgba(${warmRgb}, ${pulse.toFixed(2)})`
        : `rgba(${coolRgb}, ${(pulse * 0.85).toFixed(2)})`;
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
    time: number,
    rgb: string
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const span = 360;
    const offset = -((camX * 0.14) % span);
    for (let x = offset - span; x < vw + span; x += span) {
      const alpha = 0.036 + 0.016 * Math.sin(time * 0.8 + x * 0.01);
      const grad = ctx.createLinearGradient(x, 0, x + 95, vh);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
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
    }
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

      if (((i % 2) + 2) % 2 === 1) {
        const tx = x + 92;
        const ty = topY - 6;
        ctx.fillStyle = '#0b444b';
        ctx.fillRect(tx, ty - 28, 122, 34);
        ctx.fillRect(tx + 16, ty - 54, 90, 28);
        ctx.fillRect(tx + 34, ty - 76, 54, 24);
        ctx.fillStyle = '#041f27';
        ctx.beginPath();
        ctx.arc(tx + 61, ty - 16, 15, Math.PI, Math.PI * 2);
        ctx.lineTo(tx + 76, ty + 6);
        ctx.lineTo(tx + 46, ty + 6);
        ctx.closePath();
        ctx.fill();
        const runeAlpha = 0.35 + 0.25 * Math.sin(time * 2.4 + i);
        ctx.fillStyle = `rgba(66, 255, 236, ${runeAlpha.toFixed(2)})`;
        ctx.fillRect(tx + 54, ty - 66, 14, 4);
        ctx.fillStyle = '#117058';
        ctx.fillRect(tx + 14, ty - 54, 94, 5);
      } else {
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
        wfGrad.addColorStop(0.5, 'rgba(130, 255, 250, 0.42)');
        wfGrad.addColorStop(1, 'rgba(24, 185, 200, 0.06)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(wx, wy, ww, wh);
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
    const segW = 310;
    const baseY = vh - scrollY * 0.35;
    const startIdx = Math.floor(scrollX / segW) - 1;
    const count = Math.ceil(vw / segW) + 3;

    for (let i = startIdx; i < startIdx + count; i++) {
      const x = i * segW - scrollX;
      ctx.fillStyle = 'rgba(5, 36, 42, 0.72)';
      ctx.beginPath();
      ctx.moveTo(x + 28, baseY + 20);
      ctx.quadraticCurveTo(x + 68, baseY - 122, x + 144, baseY - 142);
      ctx.quadraticCurveTo(x + 92, baseY - 78, x + 80, baseY + 20);
      ctx.closePath();
      ctx.fill();

      const sway = Math.sin(time * 1.5 + i * 1.3) * 9;
      const vineLen = 72 + (Math.abs(i * 31) % 62);
      ctx.strokeStyle = 'rgba(18, 128, 102, 0.42)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 160, -10);
      ctx.quadraticCurveTo(x + 160 + sway * 0.5, vineLen * 0.5, x + 160 + sway, vineLen);
      ctx.stroke();
    }
  }
}
