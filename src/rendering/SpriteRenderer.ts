import { WEAPONS } from '../core/constants';
import {
  DestructibleKind,
  EnemyKind,
  GemColor,
  PickupKind,
  PropKind,
  WorldThemeId,
} from '../levels/LevelTypes';
import type { Vec2 } from '../core/types';
import type { Player } from '../entities/Player';
import type { Enemy } from '../entities/Enemy';
import type { BirdCompanion } from '../entities/Companion';
import type { Pickup } from '../entities/Pickup';
import type { InteractiveProp } from '../entities/Interactive';
import type { Destructible } from '../entities/Destructible';
import { ProjectileKind } from '../entities/Projectile';
import type { Projectile } from '../entities/Projectile';

const OUTLINE = '#062019';

/**
 * Modernized HD 2D Arcade Sprite Renderer.
 * Renders classic Jazz Jackrabbit-inspired Neon Jack (cel-shaded outlines, twin headband tails,
 * LFG-2000 sci-fi blaster, Helicopter Ears, Vine Swing, Tube Dash), themed turtle variants across
 * all 4 worlds, iconic NO-TEXT weapon/item pickups, breakable icon crates, Vines, Magic Hats,
 * Speed Tubes, and Giant Bouncy Mushrooms.
 */
export class SpriteRenderer {
  drawPlayer(ctx: CanvasRenderingContext2D, player: Player, time: number, renderAlpha = 1): void {
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0) {
      return;
    }

    const interpX = player.prevX + (player.x - player.prevX) * renderAlpha;
    const interpY = player.prevY + (player.y - player.prevY) * renderAlpha;
    const deltaX = interpX - player.x;
    const deltaY = interpY - player.y;

    // Special World 2 Speed Tube glowing energy-streak capsule!
    if (player.activeTube) {
      const cx = interpX + player.w * 0.5;
      const cy = interpY + player.h * 0.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, '#48ffae');
      grad.addColorStop(0.75, 'rgba(56, 248, 255, 0.55)');
      grad.addColorStop(1, 'rgba(56, 248, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 24 * player.facing);
      ctx.fillStyle = '#32f282';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ff2b4e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 1.1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 1. TWO physics-animated trailing crimson headband cloth tails!
    this.drawHeadbandRibbon(ctx, player.headbandLower, deltaX, deltaY, '#b51434', '#ff2d52', 4.6);
    this.drawHeadbandRibbon(ctx, player.headbandUpper, deltaX, deltaY, '#8c0d26', '#ff3b5c', 5.6);

    // 2. Character body transform (anchored at interpolated feet center)
    const footX = interpX + player.w * 0.5;
    const footY = interpY + player.h;
    const speedRatio = Math.min(1, Math.abs(player.vx) / 365);
    const sprinting = player.grounded && speedRatio > 0.72 && !player.crouching;

    // Classic forward-leaning Jazz sprint tilt!
    let lean = 0;
    if (player.attachedVine) {
      lean = player.attachedVine.vineAngle * 0.75;
    } else if (player.grounded) {
      lean = player.slopeAngle * 0.65 + player.facing * (sprinting ? 0.24 : speedRatio * 0.13);
    } else if (player.isHelicoptering) {
      lean = player.facing * speedRatio * 0.1;
    } else {
      lean = player.facing * Math.max(-0.22, Math.min(0.24, player.vy * 0.0003));
    }

    ctx.save();
    ctx.translate(footX, footY);
    ctx.rotate(lean);
    ctx.scale(player.facing * player.squashX, player.squashY);

    const crouchOffset = player.crouching ? 15 : 0;
    const breath = player.grounded && speedRatio < 0.08 ? Math.sin(time * 5.2) * 1.3 : 0;

    // Ground contact shadow
    if (player.grounded) {
      ctx.fillStyle = 'rgba(0, 12, 16, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- BACK ARM (red wristband; raised to grip vine when swinging!) ---
    const torsoY = -31 + crouchOffset + breath;
    if (player.attachedVine) {
      ctx.save();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2, torsoY + 6);
      ctx.lineTo(0, -47);
      ctx.stroke();
      ctx.strokeStyle = '#23c968';
      ctx.lineWidth = 4.8;
      ctx.stroke();
      // Red wristband at vine grip
      ctx.fillStyle = '#f22446';
      roundRect(ctx, -4, -44, 8, 5, 2);
      ctx.fill();
      ctx.restore();
    }

    // --- LEGS & TURBO SNEAKERS ---
    if (!player.crouching) {
      if (player.grounded && speedRatio > 0.86) {
        // Classic 90s Jazz/Sonic blazing figure-8 speed-blur sneakers!
        ctx.save();
        ctx.strokeStyle = 'rgba(48, 255, 140, 0.62)';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.ellipse(0, -10, 15, 9.5, time * 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 44, 78, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -10, 13, 8.5, -time * 30, 0, Math.PI * 1.55);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -10, 10, 6.5, time * 32, 0, Math.PI * 1.1);
        ctx.stroke();
        ctx.restore();
      } else {
        const stride = player.attachedVine
          ? Math.sin(time * 9) * 0.45
          : player.isHelicoptering
            ? Math.sin(time * 18) * 0.55
            : player.grounded
              ? Math.sin(player.runCycle * 4.1)
              : player.vy < 0
                ? 0.85
                : -0.45;
        this.drawJackLeg(ctx, -3 - stride * 7, -14, -5 - stride * 11, -2, '#149e4f');
        this.drawJackLeg(ctx, 3 + stride * 7, -14, 5 + stride * 11, -2, '#2ef07d');
      }
    } else {
      // Tactical crouched sneakers with crisp dark outline
      ctx.fillStyle = '#f22748';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.8;
      roundRect(ctx, -13, -9, 14, 9, 3.5);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, 1, -9, 15, 9, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-11, -2.5, 10, 2);
      ctx.fillRect(3, -2.5, 11, 2);
    }

    // --- ATHLETIC TORSO (Cel-shaded emerald/neon-green + cream belly + rim highlight) ---
    const torsoH = 20 - crouchOffset * 0.35;
    const torsoGrad = ctx.createLinearGradient(-11, torsoY, 11, torsoY + torsoH);
    torsoGrad.addColorStop(0, '#62ff9e');
    torsoGrad.addColorStop(0.55, '#22db71');
    torsoGrad.addColorStop(1, '#0e8f48');
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    roundRect(ctx, -10.5, torsoY, 21, torsoH, 8);
    ctx.fill();
    ctx.stroke();

    // Rim-light edge highlight on back shoulder
    ctx.strokeStyle = 'rgba(195, 255, 224, 0.62)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, torsoY + 3);
    ctx.lineTo(-8, torsoY + torsoH - 5);
    ctx.stroke();

    // Sculpted light-cream belly/chest accent
    ctx.fillStyle = '#e7ffef';
    roundRect(ctx, 1, torsoY + 2.5, 8.5, Math.max(6, torsoH - 7), 4);
    ctx.fill();

    // Crimson tactical belt + gold buckle
    ctx.fillStyle = '#e81f42';
    ctx.fillRect(-10, torsoY + torsoH - 6.5, 20, 4);
    ctx.fillStyle = '#ffd94a';
    roundRect(ctx, 2, torsoY + torsoH - 7, 5, 5, 1);
    ctx.fill();

    // --- EARS (Swept back heroic rabbit ears OR rapid overhead Helicopter Ears blur!) ---
    const headY = -41 + crouchOffset + breath;
    if (player.isHelicoptering) {
      this.drawHelicopterEars(ctx, player, headY);
    } else {
      const earTilt =
        -0.24 - speedRatio * 0.56 + Math.max(-0.24, Math.min(0.24, player.vy * 0.00038));

      // Back ear (darker emerald + cream-mint inner + dark outline)
      ctx.save();
      ctx.translate(-4.5, headY - 2);
      ctx.rotate(earTilt - 0.18);
      ctx.fillStyle = '#15a854';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-2, -12, 4.8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9effc8';
      ctx.beginPath();
      ctx.ellipse(-1.4, -12, 2.2, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Front ear (bright neon-emerald + rim highlight)
      ctx.save();
      ctx.translate(2, headY - 3);
      ctx.rotate(earTilt + 0.08);
      ctx.fillStyle = '#42ff8e';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -13, 5.1, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d4ffe6';
      ctx.beginPath();
      ctx.ellipse(0.6, -13, 2.4, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- HEAD (Layered shaded emerald + cream muzzle + determined heroic brows!) ---
    const headGrad = ctx.createRadialGradient(-3, headY, 2, 0, headY + 4, 13);
    headGrad.addColorStop(0, '#6effa8');
    headGrad.addColorStop(0.65, '#2be677');
    headGrad.addColorStop(1, '#129c4e');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, headY + 4, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sculpted light-cream muzzle & heroic smirk
    ctx.fillStyle = '#eaffe8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(8.8, headY + 7.6, 7, 5.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Classic confident smile line + subtle rabbit tooth
    ctx.strokeStyle = '#093022';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(6.5, headY + 10.2);
    ctx.quadraticCurveTo(10.5, headY + 11.4, 13.5, headY + 9.4);
    ctx.stroke();

    // Pink rabbit nose with highlight
    ctx.fillStyle = '#ff4f82';
    ctx.beginPath();
    ctx.ellipse(15, headY + 6.2, 2.7, 2.1, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffc2d4';
    ctx.beginPath();
    ctx.arc(14.5, headY + 5.6, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eye + bold pupil + cyan catchlight + determined brow!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(5.5, headY + 3.2, 4.4, 5.0, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#071c2e';
    ctx.beginPath();
    ctx.arc(7.1, headY + 3.6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5cf8ff';
    ctx.beginPath();
    ctx.arc(7.9, headY + 2.4, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Crimson headband wrapped tightly across forehead (with crisp dark outline + knot!)
    ctx.fillStyle = '#f21f44';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.7;
    roundRect(ctx, -12, headY - 3.8, 23, 5.8, 2.6);
    ctx.fill();
    ctx.stroke();
    // Bright headband cloth highlight + knot at back
    ctx.fillStyle = '#ff8b9d';
    ctx.fillRect(-9.5, headY - 2.6, 17.5, 1.5);
    ctx.fillStyle = '#d91638';
    ctx.beginPath();
    ctx.arc(-11.5, headY - 1, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Determined angled eyebrow cutting heroically over upper eye
    ctx.strokeStyle = '#07241a';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(1.5, headY - 0.8);
    ctx.lineTo(10.5, headY + 1.4);
    ctx.stroke();

    // --- FRONT ARM, RED WRISTBAND & METALLIC BLUE/SILVER LFG-2000 SCI-FI BLASTER ---
    const weaponSpec = WEAPONS[player.weapon];
    const recoil = player.muzzleTimer > 0 ? -3.5 : 0;

    ctx.save();
    ctx.translate(4, torsoY + 8);
    if (player.aimingUp && !player.attachedVine) {
      ctx.rotate(-Math.PI / 2);
    }

    // Athletic forearm + matching crimson wristband
    ctx.fillStyle = '#38f282';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.7;
    roundRect(ctx, -3 + recoil, -3.5, 11, 6.5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f22446';
    roundRect(ctx, 4.5 + recoil, -4, 5.5, 7.5, 1.8);
    ctx.fill();
    ctx.stroke();

    // LFG-2000 Sci-Fi Blaster: metallic steel-blue body + bright silver top rail + cooling fins
    const gunGrad = ctx.createLinearGradient(8 + recoil, -7, 8 + recoil, 5);
    gunGrad.addColorStop(0, '#cfe8ff');
    gunGrad.addColorStop(0.35, '#5992c7');
    gunGrad.addColorStop(0.75, '#254a73');
    gunGrad.addColorStop(1, '#142a45');
    ctx.fillStyle = gunGrad;
    ctx.strokeStyle = '#091829';
    ctx.lineWidth = 1.8;
    roundRect(ctx, 8 + recoil, -6.2, 20, 10.2, 3);
    ctx.fill();
    ctx.stroke();

    // Silver specular upper barrel shroud
    ctx.fillStyle = '#d9efff';
    roundRect(ctx, 10 + recoil, -5.2, 15, 2.8, 1.2);
    ctx.fill();

    // Handle grip
    ctx.fillStyle = '#1b314a';
    ctx.fillRect(10 + recoil, 3.5, 5, 4.5);

    // Active weapon glowing plasma chamber & barrel emitter tip
    ctx.fillStyle = weaponSpec.color;
    roundRect(ctx, 13 + recoil, -1.2, 10, 3.2, 1.2);
    ctx.fill();
    ctx.fillStyle = '#c8e4fa';
    ctx.fillRect(26 + recoil, -4.8, 3.5, 7.2);
    ctx.fillStyle = weaponSpec.color;
    ctx.fillRect(28.5 + recoil, -3.6, 2.8, 4.8);

    // Crisp muzzle flash flare
    if (player.muzzleTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = weaponSpec.color;
      ctx.beginPath();
      ctx.arc(33, -1, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(32, -1, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();

    // 3. Golden Energy Shield Aura (if active)
    if (player.shieldHits > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.72 + 0.28 * Math.sin(time * 7);
      const cx = interpX + player.w * 0.5;
      const cy = interpY + player.h * 0.5 - 2;
      const r = 31 + Math.sin(time * 5) * 1.8;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.45, cx, cy, r);
      grad.addColorStop(0, 'rgba(255, 224, 90, 0.05)');
      grad.addColorStop(0.75, `rgba(255, 212, 68, ${(0.3 * pulse).toFixed(2)})`);
      grad.addColorStop(1, `rgba(255, 245, 165, ${(0.76 * pulse).toFixed(2)})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = player.shieldHits > 1 ? '#ffe866' : '#ff9c42';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, time * 2.2, time * 2.2 + Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawHeadbandRibbon(
    ctx: CanvasRenderingContext2D,
    nodes: Vec2[],
    deltaX: number,
    deltaY: number,
    shadowColor: string,
    mainColor: string,
    width: number
  ): void {
    if (nodes.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Dark crisp outline for cloth ribbon
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = width + 2.6;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x + deltaX, nodes[0].y + deltaY);
    for (let i = 1; i < nodes.length; i++) {
      ctx.lineTo(nodes[i].x + deltaX, nodes[i].y + deltaY);
    }
    ctx.stroke();

    // Lower shading edge
    ctx.strokeStyle = shadowColor;
    ctx.lineWidth = width + 0.6;
    ctx.stroke();

    // Main vibrant crimson ribbon
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = width - 0.8;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x + deltaX, nodes[0].y + deltaY - 0.6);
    for (let i = 1; i < nodes.length; i++) {
      ctx.lineTo(nodes[i].x + deltaX, nodes[i].y + deltaY - 0.6);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawHelicopterEars(ctx: CanvasRenderingContext2D, player: Player, headY: number): void {
    const spin = player.helicopterSpinPhase;
    const bladeSpan = Math.cos(spin) * 26;
    const bladeSpanAlt = Math.sin(spin) * 21;
    const energyFade = Math.min(1, player.helicopterRemainingRatio * 3.2);
    const rotorY = headY - 13;

    ctx.save();
    // Swirling wind downwash arcs below spinning ears
    ctx.strokeStyle = `rgba(92, 255, 240, ${(0.58 * energyFade).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, rotorY + 5, 20, 0.25 + (spin % 1.4), 1.45 + (spin % 1.4));
    ctx.stroke();

    // Translucent neon-green & white helicopter rotor motion blur disc
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(80, 255, 170, ${(0.45 * energyFade).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, rotorY, 29, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(225, 255, 248, ${(0.56 * energyFade).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, rotorY, 23, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ear stems connecting head crown to spinning rotor hub
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-3, headY - 4);
    ctx.lineTo(0, rotorY);
    ctx.moveTo(3, headY - 4);
    ctx.lineTo(0, rotorY);
    ctx.stroke();
    ctx.strokeStyle = '#32f282';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rapidly spinning opposing ear blades with crisp dark outlines
    ctx.fillStyle = '#15a854';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(
      bladeSpanAlt * 0.55,
      rotorY - 0.5,
      Math.abs(bladeSpanAlt * 0.62) + 5,
      3.5,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4bff96';
    ctx.beginPath();
    ctx.ellipse(
      -bladeSpan * 0.55,
      rotorY + 0.5,
      Math.abs(bladeSpan * 0.68) + 6,
      4,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d4ffe8';
    ctx.beginPath();
    ctx.ellipse(bladeSpan * 0.5, rotorY, Math.abs(bladeSpan * 0.45) + 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, rotorY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawJackLeg(
    ctx: CanvasRenderingContext2D,
    hx: number,
    hy: number,
    fx: number,
    fy: number,
    color: string
  ): void {
    // Outlined athletic leg
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 7.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(fx, fy - 3);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Red & white classic turbo sneaker with crisp outline
    ctx.fillStyle = '#f22446';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.7;
    roundRect(ctx, fx - 5.5, fy - 6, 14.5, 7.5, 3.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 4.5, fy - 0.5, 12, 2.2);
    ctx.fillStyle = '#ffe252';
    ctx.fillRect(fx + 2, fy - 4.2, 4, 1.8);
  }

  drawEnemy(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    time: number,
    theme: WorldThemeId = WorldThemeId.CRYSTAL_JUNGLE
  ): void {
    if (!enemy.alive) return;

    // Theme-specific turtle armor palettes!
    const isCyber = theme === WorldThemeId.NEON_METRO;
    const isKnight = theme === WorldThemeId.GOTHIC_KEEP;
    const isCarrot = theme === WorldThemeId.CARROT_KINGDOM;

    const shellColor = isCyber
      ? '#213654'
      : isKnight
        ? '#4c5a69'
        : isCarrot
          ? '#1e8a52'
          : '#1b6d4a';
    const trimColor = isCyber
      ? '#42f8ff'
      : isKnight
        ? '#ffb84d'
        : isCarrot
          ? '#ffaa38'
          : '#6cf5a6';
    const visorColor = isCyber ? '#ff38c8' : isKnight ? '#ff9d2e' : '#ff3052';

    ctx.save();
    ctx.translate(enemy.centerX, enemy.y + enemy.h);
    ctx.scale(enemy.facing, 1);

    const flash = enemy.hitFlashTimer > 0;
    const bob = enemy.kind === EnemyKind.GRUNT ? Math.abs(Math.sin(enemy.animTime * 9)) * 2.5 : 0;

    if (enemy.kind === EnemyKind.GRUNT) {
      const stride = Math.sin(enemy.animTime * 9) * 5;
      ctx.fillStyle = '#2d4452';
      ctx.strokeStyle = '#081820';
      ctx.lineWidth = 1.6;
      roundRect(ctx, -12 - stride, -11, 9, 11, 3);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, 3 + stride, -11, 9, 11, 3);
      ctx.fill();
      ctx.stroke();

      // Armored shell
      ctx.fillStyle = flash ? '#ffffff' : shellColor;
      ctx.beginPath();
      ctx.ellipse(-3, -21 - bob, 16, 13, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(13, -11 - bob);
      ctx.lineTo(-19, -11 - bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shell accent circuit/ridge trim
      ctx.strokeStyle = flash ? '#fff' : trimColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-3, -20 - bob, 11, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Belly plate
      ctx.fillStyle = flash ? '#ffffff' : isKnight ? '#9ab0c2' : '#e0b84b';
      roundRect(ctx, -14, -14 - bob, 26, 6, 3);
      ctx.fill();

      // Head
      ctx.fillStyle = flash ? '#ffffff' : isKnight ? '#708496' : '#40b86b';
      ctx.beginPath();
      ctx.arc(13, -22 - bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Knight plume crest in World 3 Gothic Keep!
      if (isKnight && !flash) {
        ctx.fillStyle = '#e82a4c';
        ctx.beginPath();
        ctx.moveTo(10, -31 - bob);
        ctx.quadraticCurveTo(4, -40 - bob, -2, -33 - bob);
        ctx.quadraticCurveTo(6, -33 - bob, 13, -30 - bob);
        ctx.closePath();
        ctx.fill();
      }

      // Visor
      ctx.fillStyle = '#182430';
      roundRect(ctx, 11, -26 - bob, 11, 6, 2);
      ctx.fill();
      ctx.fillStyle = visorColor;
      ctx.fillRect(14, -24.5 - bob, 7.5, 3);
    } else if (enemy.kind === EnemyKind.JETPACK) {
      ctx.fillStyle = '#536d80';
      ctx.strokeStyle = '#081820';
      ctx.lineWidth = 1.6;
      roundRect(ctx, -20, -30, 10, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92b4c9';
      ctx.fillRect(-18, -28, 3, 14);

      const flameH = 9 + Math.sin(time * 40) * 4;
      ctx.fillStyle = isCyber ? '#48f8ff' : '#ff962e';
      ctx.beginPath();
      ctx.moveTo(-19, -10);
      ctx.lineTo(-15, -10 + flameH);
      ctx.lineTo(-11, -10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flash ? '#ffffff' : isCyber ? '#1b3d63' : isKnight ? '#4a5766' : '#26617d';
      ctx.beginPath();
      ctx.ellipse(-2, -21, 14, 13, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = flash ? '#ffffff' : isKnight ? '#7b8fa1' : '#44cc7a';
      ctx.beginPath();
      ctx.arc(11, -25, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = enemy.telegraphTimer > 0 ? '#ffea4b' : visorColor;
      roundRect(ctx, 10, -28, 10, 4.5, 2);
      ctx.fill();

      ctx.fillStyle = '#1e2f3d';
      roundRect(ctx, 4, -15, 16, 6, 2);
      ctx.fill();
      ctx.fillStyle = visorColor;
      ctx.fillRect(18, -14, 3, 4);
    } else {
      // TURRET TURTLE
      ctx.fillStyle = '#394f60';
      ctx.fillRect(-20, -7, 40, 7);
      ctx.fillStyle = trimColor;
      ctx.fillRect(-17, -5, 6, 3);
      ctx.fillRect(11, -5, 6, 3);

      ctx.fillStyle = flash ? '#ffffff' : isCyber ? '#223859' : isKnight ? '#4d5764' : '#314e5e';
      ctx.strokeStyle = '#081820';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -10, 20, Math.PI, Math.PI * 2);
      ctx.lineTo(20, -7);
      ctx.lineTo(-20, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = enemy.telegraphTimer > 0 ? '#fff06b' : isCyber ? '#48f8ff' : '#ff6b38';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -11, 14, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      ctx.fillStyle = '#1d2d3b';
      roundRect(ctx, 4, -27, 22, 9, 2.5);
      ctx.fill();
      ctx.fillStyle = enemy.telegraphTimer > 0 ? '#ffffff' : '#ff9832';
      ctx.fillRect(22, -25.5, 5, 6);

      ctx.fillStyle = visorColor;
      ctx.fillRect(4, -18, 9, 3.5);
    }

    ctx.restore();

    if (enemy.hp < enemy.maxHp) {
      const bw = 32;
      const bx = enemy.centerX - bw * 0.5;
      const by = enemy.y - 10;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = '#ff5470';
      ctx.fillRect(bx, by, bw * Math.max(0, enemy.hp / enemy.maxHp), 4);
    }
  }

  drawBird(ctx: CanvasRenderingContext2D, bird: BirdCompanion): void {
    if (!bird.active) return;

    const wingY = Math.sin(bird.flapPhase) * 9;
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.scale(bird.facing, 1);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    aura.addColorStop(0, 'rgba(92, 225, 255, 0.45)');
    aura.addColorStop(1, 'rgba(30, 140, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#1c86db';
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(-14, -9 - wingY * 0.8);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38c7ff';
    ctx.strokeStyle = '#072236';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1875c4';
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.lineTo(-18, -3);
    ctx.lineTo(-16, 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#78ebff';
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(-9, -11 + wingY);
    ctx.lineTo(5, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffcb38';
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(17, 1);
    ctx.lineTo(9, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5, -2.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#081b2e';
    ctx.beginPath();
    ctx.arc(5.8, -2.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Iconic floating glowing pickups inspired by classic Jazz Jackrabbit (ZERO text labels!).
   */
  drawPickup(ctx: CanvasRenderingContext2D, pickup: Pickup, time: number): void {
    if (pickup.collected) return;
    ctx.save();
    ctx.translate(pickup.x, pickup.y);

    switch (pickup.kind) {
      case PickupKind.GEM:
        this.drawGemIcon(ctx, pickup.gemColor, 1.0, time + pickup.bobPhase);
        break;

      case PickupKind.COIN: {
        const spinW = Math.max(0.28, Math.abs(Math.cos(time * 4.8 + pickup.bobPhase)));
        ctx.scale(spinW, 1);
        ctx.fillStyle = '#ffcf2e';
        ctx.strokeStyle = '#663c05';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fff5a6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#d98a12';
        ctx.fillRect(-1.8, -4.5, 3.6, 9);
        break;
      }

      case PickupKind.CARROT:
        this.drawCarrotIcon(ctx, false, 1.05, time);
        break;

      case PickupKind.GOLDEN_CARROT:
        this.drawCarrotIcon(ctx, true, 1.15, time);
        break;

      case PickupKind.AMMO_BOUNCER:
        this.drawBouncerIcon(ctx, 1.15, time + pickup.bobPhase);
        break;

      case PickupKind.AMMO_TOASTER:
        this.drawToasterIcon(ctx, 1.12, time + pickup.bobPhase);
        break;

      case PickupKind.AMMO_RF:
        this.drawRfMissileIcon(ctx, 1.15, time + pickup.bobPhase);
        break;

      case PickupKind.SHIELD:
        this.drawGoldenShieldIcon(ctx, 1.12, time + pickup.bobPhase);
        break;

      case PickupKind.BIRD_CAGE: {
        ctx.fillStyle = '#38c7ff';
        ctx.beginPath();
        ctx.ellipse(0, 1, 9, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffcb38';
        ctx.beginPath();
        ctx.moveTo(7, -1);
        ctx.lineTo(13, 1);
        ctx.lineTo(7, 3);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#73f0ff';
        ctx.lineWidth = 2;
        roundRect(ctx, -15, -16, 30, 32, 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5, -16);
        ctx.lineTo(-5, 16);
        ctx.moveTo(5, -16);
        ctx.lineTo(5, 16);
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  /**
   * Classic Jazz-style Wooden/Sci-Fi Breakable Ammo & Supply Crates with NO TEXT — crisp vector icons only!
   */
  drawDestructible(ctx: CanvasRenderingContext2D, d: Destructible, time: number): void {
    if (d.broken) return;
    const shakeX = d.shakeTimer > 0 ? Math.sin(time * 75) * 3 : 0;
    const flash = d.hitFlashTimer > 0;
    const hw = d.w * 0.5;
    const hh = d.h * 0.5;

    ctx.save();
    ctx.translate(d.centerX + shakeX, d.centerY);

    if (d.kind === DestructibleKind.CRATE) {
      // Classic beveled wooden crate with metallic corner straps
      const woodGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      woodGrad.addColorStop(0, flash ? '#ffffff' : '#d98e40');
      woodGrad.addColorStop(0.5, flash ? '#ffffff' : '#aa6124');
      woodGrad.addColorStop(1, flash ? '#ffffff' : '#693412');
      ctx.fillStyle = woodGrad;
      ctx.strokeStyle = '#241106';
      ctx.lineWidth = 2;
      roundRect(ctx, -hw, -hh, d.w, d.h, 5);
      ctx.fill();
      ctx.stroke();

      // Horizontal wood plank grooves
      if (!flash) {
        ctx.strokeStyle = 'rgba(56, 24, 6, 0.5)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-hw + 4, -hh + 13);
        ctx.lineTo(hw - 4, -hh + 13);
        ctx.moveTo(-hw + 4, hh - 13);
        ctx.lineTo(hw - 4, hh - 13);
        ctx.stroke();
      }

      // Metallic rim & corner bolts
      const accent = getRewardAccentColor(d.reward);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      roundRect(ctx, -hw + 2.5, -hh + 2.5, d.w - 5, d.h - 5, 4);
      ctx.stroke();

      // Dark recessed center badge hosting the iconic visual emblem
      ctx.fillStyle = 'rgba(8, 22, 30, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      this.drawRewardIcon(ctx, d.reward, 0.68, time + d.id);
    } else {
      // Sci-Fi Supply Crate / Crystal Pod with glowing emblem (zero text!)
      const accent = getRewardAccentColor(d.reward);
      const pulse = 0.7 + 0.3 * Math.sin(time * 5 + d.id);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
      glow.addColorStop(0, `${accent}55`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = pulse;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bodyGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      bodyGrad.addColorStop(0, flash ? '#ffffff' : '#355f78');
      bodyGrad.addColorStop(0.55, flash ? '#ffffff' : '#1b384a');
      bodyGrad.addColorStop(1, flash ? '#ffffff' : '#0f2230');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#07131c';
      ctx.lineWidth = 2;
      roundRect(ctx, -hw, -hh, d.w, d.h, 7);
      ctx.fill();
      ctx.stroke();

      // Glowing color-coded trim frame
      ctx.strokeStyle = flash ? '#ffffff' : accent;
      ctx.lineWidth = 2.2;
      roundRect(ctx, -hw + 2.5, -hh + 2.5, d.w - 5, d.h - 5, 5);
      ctx.stroke();

      // Inner dark display bay with crisp visual weapon/item icon
      ctx.fillStyle = '#061a24';
      roundRect(ctx, -hw + 6, -hh + 6, d.w - 12, d.h - 12, 4);
      ctx.fill();
      this.drawRewardIcon(ctx, d.reward, 0.72, time + d.id);
    }

    // Crack lines after taking 1st hit
    if (d.hp < d.maxHp) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -11);
      ctx.lineTo(-1, -1);
      ctx.lineTo(-5, 7);
      ctx.lineTo(10, 12);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawRewardIcon(
    ctx: CanvasRenderingContext2D,
    reward: PickupKind,
    scale: number,
    time: number
  ): void {
    switch (reward) {
      case PickupKind.AMMO_BOUNCER:
        this.drawBouncerIcon(ctx, scale, time);
        break;
      case PickupKind.AMMO_TOASTER:
        this.drawToasterIcon(ctx, scale, time);
        break;
      case PickupKind.AMMO_RF:
        this.drawRfMissileIcon(ctx, scale, time);
        break;
      case PickupKind.CARROT:
        this.drawCarrotIcon(ctx, false, scale, time);
        break;
      case PickupKind.GOLDEN_CARROT:
        this.drawCarrotIcon(ctx, true, scale, time);
        break;
      case PickupKind.SHIELD:
        this.drawGoldenShieldIcon(ctx, scale, time);
        break;
      case PickupKind.GEM:
        this.drawGemIcon(ctx, GemColor.RED, scale, time);
        break;
      default:
        this.drawGemIcon(ctx, GemColor.BLUE, scale, time);
        break;
    }
  }

  /** Glowing electric-blue bouncing plasma orb with spinning rings */
  private drawBouncerIcon(ctx: CanvasRenderingContext2D, scale: number, time: number): void {
    ctx.save();
    ctx.scale(scale, scale);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
    g.addColorStop(0, 'rgba(180, 240, 255, 0.92)');
    g.addColorStop(0.5, 'rgba(38, 168, 255, 0.55)');
    g.addColorStop(1, 'rgba(20, 100, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dual tilted orbital rings
    ctx.strokeStyle = '#7ce4ff';
    ctx.lineWidth = 1.8;
    ctx.save();
    ctx.rotate(time * 2.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 5.2, 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 5.2, -0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Electric-blue energy core
    const orb = ctx.createRadialGradient(-2, -2, 1, 0, 0, 8.5);
    orb.addColorStop(0, '#ffffff');
    orb.addColorStop(0.45, '#3dc4ff');
    orb.addColorStop(1, '#0c52d6');
    ctx.fillStyle = orb;
    ctx.strokeStyle = '#072252';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** Red/orange pressurized flame canister with fire emblem */
  private drawToasterIcon(ctx: CanvasRenderingContext2D, scale: number, time: number): void {
    ctx.save();
    ctx.scale(scale, scale);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
    glow.addColorStop(0, 'rgba(255, 138, 42, 0.65)');
    glow.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Silver nozzle valve cap
    ctx.fillStyle = '#c4d9e8';
    ctx.strokeStyle = '#240b06';
    ctx.lineWidth = 1.4;
    roundRect(ctx, -4, -14.5, 8, 4, 1.5);
    ctx.fill();
    ctx.stroke();

    // Pressurized crimson/orange fuel canister body
    const body = ctx.createLinearGradient(-9, -10, 9, 12);
    body.addColorStop(0, '#ff6a2e');
    body.addColorStop(0.55, '#e82e24');
    body.addColorStop(1, '#8c1414');
    ctx.fillStyle = body;
    roundRect(ctx, -8.5, -10.5, 17, 23, 4.5);
    ctx.fill();
    ctx.stroke();

    // Blazing animated flame emblem on canister
    const flicker = Math.sin(time * 14) * 0.8;
    ctx.fillStyle = '#ffe552';
    ctx.beginPath();
    ctx.moveTo(0, -6.5 + flicker);
    ctx.quadraticCurveTo(6, -1, 4.5, 5.5);
    ctx.quadraticCurveTo(0, 9, -4.5, 5.5);
    ctx.quadraticCurveTo(-6, -1, 0, -6.5 + flicker);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 3.2, 2.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Twin red-and-white winged mini-rockets */
  private drawRfMissileIcon(ctx: CanvasRenderingContext2D, scale: number, time: number): void {
    ctx.save();
    ctx.scale(scale, scale);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
    glow.addColorStop(0, 'rgba(255, 72, 108, 0.58)');
    glow.addColorStop(1, 'rgba(255, 40, 72, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const drawMiniRocket = (ox: number, oy: number, rot: number) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);

      // Flame puff
      ctx.fillStyle = '#ffcb38';
      ctx.beginPath();
      ctx.moveTo(-2.5, 8);
      ctx.lineTo(0, 13 + Math.sin(time * 22) * 1.5);
      ctx.lineTo(2.5, 8);
      ctx.closePath();
      ctx.fill();

      // Side fins
      ctx.fillStyle = '#ff2b4e';
      ctx.beginPath();
      ctx.moveTo(-3.5, 2);
      ctx.lineTo(-7.5, 8);
      ctx.lineTo(-3.5, 7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(3.5, 2);
      ctx.lineTo(7.5, 8);
      ctx.lineTo(3.5, 7);
      ctx.closePath();
      ctx.fill();

      // White fuselage
      ctx.fillStyle = '#f5f9fc';
      ctx.strokeStyle = '#290d16';
      ctx.lineWidth = 1.3;
      roundRect(ctx, -3.5, -5, 7, 13, 2);
      ctx.fill();
      ctx.stroke();

      // Red warhead nose cone
      ctx.fillStyle = '#ff284c';
      ctx.beginPath();
      ctx.moveTo(-3.5, -4);
      ctx.lineTo(0, -11.5);
      ctx.lineTo(3.5, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    drawMiniRocket(-5.5, 1.5, -0.35);
    drawMiniRocket(5.5, -1.5, 0.35);
    ctx.restore();
  }

  /** Multi-faceted sparkling Red, Green, or Blue Gem */
  private drawGemIcon(
    ctx: CanvasRenderingContext2D,
    gemColor: GemColor,
    scale: number,
    time: number
  ): void {
    const palette =
      gemColor === GemColor.RED
        ? { outer: '#e81c4b', mid: '#ff527a', spec: '#ffd6e2', glow: 'rgba(255, 58, 108, 0.55)' }
        : gemColor === GemColor.GREEN
          ? { outer: '#0fc768', mid: '#48ff9b', spec: '#d6ffe9', glow: 'rgba(62, 255, 152, 0.55)' }
          : { outer: '#1484eb', mid: '#45d4ff', spec: '#d9f8ff', glow: 'rgba(56, 214, 255, 0.55)' };

    const glint = 0.72 + 0.28 * Math.sin(time * 6);
    ctx.save();
    ctx.scale(scale, scale);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 17);
    g.addColorStop(0, palette.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Octagonal diamond cut silhouette
    ctx.fillStyle = palette.outer;
    ctx.strokeStyle = '#071b24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(10, -4);
    ctx.lineTo(8, 5);
    ctx.lineTo(0, 13);
    ctx.lineTo(-8, 5);
    ctx.lineTo(-10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright crown facet
    ctx.fillStyle = palette.mid;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, -3);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, -3);
    ctx.closePath();
    ctx.fill();

    // Specular sparkle glint
    ctx.fillStyle = palette.spec;
    ctx.globalAlpha = glint;
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(0, -9);
    ctx.lineTo(2, -3);
    ctx.lineTo(-2, -1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /** Crisp shaded orange (or radiant Golden) Carrot with leafy green sprout top */
  private drawCarrotIcon(
    ctx: CanvasRenderingContext2D,
    golden: boolean,
    scale: number,
    time: number
  ): void {
    ctx.save();
    ctx.scale(scale, scale);

    if (golden) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
      halo.addColorStop(0, 'rgba(255, 232, 92, 0.78)');
      halo.addColorStop(1, 'rgba(255, 190, 40, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.rotate(-0.34);
    // Lush leafy green tops with dark outline
    ctx.fillStyle = golden ? '#62ffad' : '#24db6f';
    ctx.strokeStyle = '#07301a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-4.5, -12, 3.2, 6.2, -0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(4.5, -12, 3.2, 6.2, 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -13.5, 3.4, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shaded carrot body
    const bodyGrad = ctx.createLinearGradient(-7, -8, 7, 14);
    if (golden) {
      bodyGrad.addColorStop(0, '#fff7a8');
      bodyGrad.addColorStop(0.5, '#ffd838');
      bodyGrad.addColorStop(1, '#d68914');
    } else {
      bodyGrad.addColorStop(0, '#ffb454');
      bodyGrad.addColorStop(0.5, '#ff771c');
      bodyGrad.addColorStop(1, '#c4420a');
    }
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#401704';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7.2, -8);
    ctx.quadraticCurveTo(0, -10.5, 7.2, -8);
    ctx.lineTo(1.2, 13.5);
    ctx.quadraticCurveTo(0, 15.5, -1.2, 13.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Carrot surface ridges & highlight
    ctx.strokeStyle = golden ? 'rgba(255, 255, 225, 0.7)' : 'rgba(255, 220, 175, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-3.5, -4);
    ctx.lineTo(1.5, -4);
    ctx.moveTo(-2.5, 1.5);
    ctx.lineTo(2, 1.5);
    ctx.moveTo(-1.5, 7);
    ctx.lineTo(1, 7);
    ctx.stroke();

    if (golden) {
      const s = 0.7 + 0.3 * Math.sin(time * 8);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-2, -5, 2 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /** Floating glowing Golden Energy Shield Orb */
  private drawGoldenShieldIcon(ctx: CanvasRenderingContext2D, scale: number, time: number): void {
    ctx.save();
    ctx.scale(scale, scale);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
    g.addColorStop(0, 'rgba(255, 248, 175, 0.95)');
    g.addColorStop(0.55, 'rgba(255, 198, 48, 0.45)');
    g.addColorStop(1, 'rgba(255, 165, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rotating golden hexagonal barrier
    ctx.strokeStyle = '#ffe566';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + time * 1.5;
      const hx = Math.cos(a) * 13;
      const hy = Math.sin(a) * 13;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner golden crest shield
    ctx.fillStyle = '#ffcf38';
    ctx.strokeStyle = '#663c05';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, -5);
    ctx.lineTo(6, 2);
    ctx.lineTo(0, 9);
    ctx.lineTo(-6, 2);
    ctx.lineTo(-7, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff9c4';
    ctx.beginPath();
    ctx.arc(-1.5, -2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawProp(
    ctx: CanvasRenderingContext2D,
    prop: InteractiveProp,
    time: number,
    theme: WorldThemeId = WorldThemeId.CRYSTAL_JUNGLE
  ): void {
    ctx.save();
    switch (prop.kind) {
      case PropKind.SPRING_UP: {
        const stretch = prop.bounceAnim * 16;
        const cx = prop.centerX;
        const bottom = prop.y + prop.h;
        ctx.fillStyle = '#385060';
        roundRect(ctx, prop.x + 4, bottom - 7, prop.w - 8, 7, 2);
        ctx.fill();
        ctx.strokeStyle = '#b9d9eb';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const topY = prop.y + 8 - stretch;
        const segs = 4;
        for (let i = 0; i <= segs; i++) {
          const py = bottom - 6 - ((bottom - 6 - topY) * i) / segs;
          const px = cx + (i % 2 === 0 ? -9 : 9);
          if (i === 0) ctx.moveTo(cx, bottom - 6);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.fillStyle = '#ff365e';
        roundRect(ctx, prop.x, topY - 7, prop.w, 10, 4);
        ctx.fill();
        ctx.fillStyle = '#ffe552';
        ctx.fillRect(prop.x + 8, topY - 5, prop.w - 16, 3);
        break;
      }

      case PropKind.SPRING_DIAG_RIGHT:
      case PropKind.SPRING_DIAG_LEFT: {
        const dir = prop.kind === PropKind.SPRING_DIAG_RIGHT ? 1 : -1;
        const stretch = prop.bounceAnim * 14;
        ctx.translate(prop.centerX, prop.y + prop.h - 4);
        ctx.rotate(dir * 0.52);
        ctx.fillStyle = '#2d4657';
        roundRect(ctx, -18, -6, 36, 7, 2);
        ctx.fill();
        ctx.fillStyle = '#ffd638';
        roundRect(ctx, -20, -18 - stretch, 40, 10, 4);
        ctx.fill();
        ctx.fillStyle = '#38f8ff';
        ctx.fillRect(-13, -15 - stretch, 26, 3.5);
        break;
      }

      case PropKind.BOOST_RIGHT:
      case PropKind.BOOST_LEFT: {
        const dir = prop.kind === PropKind.BOOST_RIGHT ? 1 : -1;
        ctx.fillStyle = '#112c3b';
        roundRect(ctx, prop.x, prop.y + 5, prop.w, prop.h - 5, 4);
        ctx.fill();
        const phase = (time * 9) % 1;
        for (let i = 0; i < 4; i++) {
          const t = (i / 4 + phase) % 1;
          const cx =
            dir > 0 ? prop.x + 8 + t * (prop.w - 16) : prop.x + prop.w - 8 - t * (prop.w - 16);
          ctx.strokeStyle = i % 2 === 0 ? '#38f8ff' : '#42ff9a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx - dir * 6, prop.y + 7);
          ctx.lineTo(cx + dir * 2, prop.y + 11.5);
          ctx.lineTo(cx - dir * 6, prop.y + 16);
          ctx.stroke();
        }
        break;
      }

      case PropKind.VINE: {
        const isChain = theme === WorldThemeId.GOTHIC_KEEP;
        const segs = 10;
        const pts: Vec2[] = [];
        for (let i = 0; i <= segs; i++) {
          pts.push(prop.getVinePoint(i / segs));
        }

        // Top wooden/iron anchor bracket
        ctx.fillStyle = isChain ? '#5a6a78' : '#7a4522';
        ctx.beginPath();
        ctx.arc(prop.anchorX, prop.anchorY, 6, 0, Math.PI * 2);
        ctx.fill();

        if (isChain) {
          // Gothic iron hanging chain
          ctx.strokeStyle = '#9db2c4';
          ctx.lineWidth = 4.5;
          ctx.setLineDash([7, 4]);
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          // Lush grabbable jungle vine with dark outline & bright emerald leaves
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#073620';
          ctx.lineWidth = 8.5;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();

          ctx.strokeStyle = '#2de67d';
          ctx.lineWidth = 4.8;
          ctx.stroke();

          for (let i = 2; i < pts.length - 1; i += 2) {
            const p = pts[i];
            const side = i % 4 === 0 ? 1 : -1;
            ctx.fillStyle = '#52ff9b';
            ctx.beginPath();
            ctx.ellipse(p.x + side * 8, p.y, 7.5, 3.6, side * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Glowing interactive grab knot at tip so players instantly recognize grabbable vines!
        const tip = pts[pts.length - 1];
        ctx.fillStyle = isChain ? '#ffba42' : '#78fff0';
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case PropKind.MAGIC_HAT: {
        // Iconic Jazz Jackrabbit Purple & Gold Magic Top Hat with sparkling aura!
        const bob = Math.sin(time * 3.8 + prop.x * 0.02) * 4.5;
        const cx = prop.centerX;
        const cy = prop.centerY + bob;
        const bounceScale = 1 + prop.bounceAnim * 0.25;

        ctx.translate(cx, cy);
        ctx.scale(bounceScale, 1 / bounceScale);

        // Magical violet/gold ambient glow
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
        aura.addColorStop(0, 'rgba(218, 108, 255, 0.55)');
        aura.addColorStop(0.6, 'rgba(255, 224, 88, 0.22)');
        aura.addColorStop(1, 'rgba(130, 40, 220, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Wide curved top-hat brim
        ctx.fillStyle = '#541b8c';
        ctx.strokeStyle = '#1a0630';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 12, 23, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tall tapered purple velvet crown
        const crownGrad = ctx.createLinearGradient(-14, -18, 14, 12);
        crownGrad.addColorStop(0, '#9e47f5');
        crownGrad.addColorStop(0.55, '#6820b0');
        crownGrad.addColorStop(1, '#3b0e6b');
        ctx.fillStyle = crownGrad;
        ctx.beginPath();
        ctx.moveTo(-16, -15);
        ctx.lineTo(16, -15);
        ctx.lineTo(13, 12);
        ctx.lineTo(-13, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Golden silk hatband + gleaming star buckle
        ctx.fillStyle = '#ffd638';
        ctx.fillRect(-13.5, 4, 27, 6);
        ctx.fillStyle = '#fff5ad';
        ctx.beginPath();
        ctx.arc(0, 7, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Orbiting magic star sparkles around hat
        for (let s = 0; s < 3; s++) {
          const ang = time * 2.6 + (s * Math.PI * 2) / 3;
          const sx = Math.cos(ang) * 24;
          const sy = Math.sin(ang) * 14 - 4;
          ctx.fillStyle = s % 2 === 0 ? '#ffe966' : '#f2a8ff';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case PropKind.SPEED_TUBE: {
        // World 2 Neon Metro Transparent Electric Glass Transport Tube!
        const pts = prop.tubePoints;
        if (pts.length >= 2) {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          // Outer neon cyan glow
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(48, 224, 255, 0.22)';
          ctx.lineWidth = 44;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
          ctx.restore();

          // Transparent glass tube casing
          ctx.strokeStyle = 'rgba(14, 52, 74, 0.56)';
          ctx.lineWidth = 34;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();

          // Crisp glass wall rims
          ctx.strokeStyle = 'rgba(130, 248, 255, 0.72)';
          ctx.lineWidth = 36;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(8, 28, 46, 0.72)';
          ctx.lineWidth = 30;
          ctx.stroke();

          // Animated rushing energy pulses along the inside of the glass tube!
          const pulseCount = Math.max(3, Math.floor(prop.tubeTotalLength / 130));
          for (let i = 0; i < pulseCount; i++) {
            const dist = ((time * 320 + (i * prop.tubeTotalLength) / pulseCount) % prop.tubeTotalLength);
            const s = prop.sampleTubeAt(dist);
            ctx.fillStyle = 'rgba(110, 255, 255, 0.78)';
            ctx.beginPath();
            ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
            ctx.fill();
          }

          // Entry & Exit Chrome Portal Rings
          const drawRing = (pt: Vec2, color: string) => {
            ctx.fillStyle = '#2d4d66';
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          };
          drawRing(pts[0], '#42ff9a');
          drawRing(pts[pts.length - 1], '#ffd638');
        }
        break;
      }

      case PropKind.BOUNCY_MUSHROOM: {
        // World 4 Carrot Kingdom Giant Organic Bouncy Mushroom!
        const wobble = Math.sin(prop.bounceAnim * Math.PI * 3) * prop.bounceAnim * 0.22;
        const cx = prop.centerX;
        const bottom = prop.y + prop.h;

        ctx.translate(cx, bottom);
        ctx.scale(1 + wobble, 1 - wobble);

        // Cream mushroom stalk
        ctx.fillStyle = '#f5e2c4';
        ctx.strokeStyle = '#472814';
        ctx.lineWidth = 2;
        roundRect(ctx, -11, -24, 22, 24, 6);
        ctx.fill();
        ctx.stroke();

        // Underside golden gills
        ctx.fillStyle = '#ffcb6b';
        ctx.beginPath();
        ctx.ellipse(0, -18, 28, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Giant domed coral-orange spotted mushroom cap!
        const capGrad = ctx.createLinearGradient(0, -40, 0, -16);
        capGrad.addColorStop(0, '#ff8f38');
        capGrad.addColorStop(0.6, '#ff4838');
        capGrad.addColorStop(1, '#bd2222');
        ctx.fillStyle = capGrad;
        ctx.beginPath();
        ctx.ellipse(0, -18, 32, 20, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Iconic cream mushroom spots
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath();
        ctx.ellipse(-14, -27, 5.5, 4, -0.3, 0, Math.PI * 2);
        ctx.ellipse(3, -32, 6, 4.2, 0.1, 0, Math.PI * 2);
        ctx.ellipse(17, -25, 4.8, 3.6, 0.35, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case PropKind.CHECKPOINT: {
        const cx = prop.centerX;
        const bottom = prop.y + prop.h;
        ctx.fillStyle = '#536f82';
        ctx.fillRect(cx - 3.5, prop.y + 24, 7, prop.h - 24);
        ctx.fillStyle = '#243a47';
        roundRect(ctx, cx - 12, bottom - 7, 24, 7, 3);
        ctx.fill();

        const spinScale = Math.max(0.18, Math.abs(Math.cos(prop.spinAngle)));
        ctx.translate(cx, prop.y + 20);
        ctx.scale(spinScale, 1);
        ctx.fillStyle = prop.activated ? '#28f58d' : '#ff476c';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#062426';
        ctx.font = '900 13px "Chakra Petch", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prop.activated ? 'OK' : 'CP', 0, 1);
        break;
      }

      case PropKind.GOAL_SIGN: {
        const cx = prop.centerX;
        const bottom = prop.y + prop.h;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.72 + 0.28 * Math.sin(time * 5);
        const halo = ctx.createRadialGradient(cx, prop.y + 20, 6, cx, prop.y + 20, 66);
        halo.addColorStop(0, `rgba(72, 255, 210, ${(0.52 * pulse).toFixed(2)})`);
        halo.addColorStop(0.5, `rgba(255, 224, 72, ${(0.22 * pulse).toFixed(2)})`);
        halo.addColorStop(1, 'rgba(0, 255, 190, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, prop.y + 20, 66, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#92b4c9';
        ctx.fillRect(cx - 4.5, prop.y + 26, 9, prop.h - 26);
        ctx.fillStyle = '#273c4a';
        roundRect(ctx, cx - 18, bottom - 9, 36, 9, 4);
        ctx.fill();

        const spinScale = Math.max(0.2, Math.abs(Math.cos(prop.spinAngle)));
        ctx.translate(cx, prop.y + 20);
        ctx.scale(spinScale, 1);
        ctx.fillStyle = prop.activated ? '#32ff95' : '#ffe03b';
        roundRect(ctx, -25, -20, 50, 40, 10);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#07242c';
        roundRect(ctx, -20, -14, 40, 28, 6);
        ctx.fill();
        ctx.fillStyle = prop.activated ? '#48ff9f' : '#ffe652';
        ctx.font = '900 13px "Chakra Petch", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prop.activated ? 'CLEAR' : 'GOAL', 0, 1);
        break;
      }
    }
    ctx.restore();
  }

  drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile): void {
    ctx.save();
    ctx.translate(p.x, p.y);
    const angle = Math.atan2(p.vy, p.vx);

    switch (p.kind) {
      case ProjectileKind.BLASTER:
      case ProjectileKind.BIRD_BOLT: {
        ctx.rotate(angle);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.glowColor;
        roundRect(ctx, -14, -4.5, 24, 9, 4.5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, -7, -2, 14, 4, 2);
        ctx.fill();
        break;
      }

      case ProjectileKind.BOUNCER: {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 8);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, '#3dc4ff');
        g.addColorStop(1, 'rgba(38, 160, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9ceeff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius + 3, p.radius * 0.5, p.age * 16, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case ProjectileKind.TOASTER: {
        ctx.globalCompositeOperation = 'lighter';
        const lifeT = p.life / p.maxLife;
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 4);
        g.addColorStop(0, `rgba(255, 252, 196, ${lifeT.toFixed(2)})`);
        g.addColorStop(0.45, `rgba(255, 130, 36, ${(lifeT * 0.9).toFixed(2)})`);
        g.addColorStop(1, 'rgba(255, 36, 72, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case ProjectileKind.RF_MISSILE: {
        ctx.rotate(angle);
        ctx.fillStyle = '#ffbb38';
        ctx.beginPath();
        ctx.moveTo(-10, -4);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-10, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f2f7fa';
        roundRect(ctx, -10, -4.5, 18, 9, 3);
        ctx.fill();
        ctx.fillStyle = '#ff2c58';
        ctx.beginPath();
        ctx.moveTo(6, -4.5);
        ctx.lineTo(14, 0);
        ctx.lineTo(6, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-11, -7.5, 5, 3);
        ctx.fillRect(-11, 4.5, 5, 3);
        break;
      }

      case ProjectileKind.ENEMY_BOLT: {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 12);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, p.color);
        g.addColorStop(1, 'rgba(255, 40, 80, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }
}

function getRewardAccentColor(reward: PickupKind): string {
  switch (reward) {
    case PickupKind.AMMO_BOUNCER:
      return '#38bfff';
    case PickupKind.AMMO_TOASTER:
      return '#ff7828';
    case PickupKind.AMMO_RF:
      return '#ff385c';
    case PickupKind.SHIELD:
    case PickupKind.GOLDEN_CARROT:
      return '#ffd94a';
    case PickupKind.CARROT:
      return '#ff8f32';
    default:
      return '#45f5de';
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
