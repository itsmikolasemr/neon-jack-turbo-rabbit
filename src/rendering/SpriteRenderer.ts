import { WEAPONS } from '../core/constants';
import { DestructibleKind, EnemyKind, PickupKind, PropKind } from '../levels/LevelTypes';
import type { Player } from '../entities/Player';
import type { Enemy } from '../entities/Enemy';
import type { BirdCompanion } from '../entities/Companion';
import type { Pickup } from '../entities/Pickup';
import type { InteractiveProp } from '../entities/Interactive';
import type { Destructible } from '../entities/Destructible';
import { ProjectileKind } from '../entities/Projectile';
import type { Projectile } from '../entities/Projectile';

/**
 * Rich HD Procedural Vector/Arcade Sprite Renderer.
 * Renders Neon Jack, all Robotic Turtles, Blue Bird, Pickups, Interactive Props, and Projectiles
 * with dynamic animation, lighting glints, and zero placeholder art.
 */
export class SpriteRenderer {
  drawPlayer(ctx: CanvasRenderingContext2D, player: Player, time: number, renderAlpha = 1): void {
    // Invulnerability blink effect
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0) {
      return;
    }

    const interpX = player.prevX + (player.x - player.prevX) * renderAlpha;
    const interpY = player.prevY + (player.y - player.prevY) * renderAlpha;
    const deltaX = interpX - player.x;
    const deltaY = interpY - player.y;

    // 1. Draw flowing red headband ribbon in world space behind Jack
    if (player.headbandNodes.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Secondary shadow tail
      ctx.strokeStyle = '#991029';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(player.headbandNodes[0].x + deltaX, player.headbandNodes[0].y + deltaY + 2);
      for (let i = 1; i < player.headbandNodes.length; i++) {
        ctx.lineTo(player.headbandNodes[i].x + deltaX, player.headbandNodes[i].y + deltaY + 3);
      }
      ctx.stroke();

      // Main vibrant crimson ribbon
      ctx.strokeStyle = '#ff284c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(player.headbandNodes[0].x + deltaX, player.headbandNodes[0].y + deltaY);
      for (let i = 1; i < player.headbandNodes.length; i++) {
        ctx.lineTo(player.headbandNodes[i].x + deltaX, player.headbandNodes[i].y + deltaY);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. Character body transform (anchored at interpolated feet center)
    const footX = interpX + player.w * 0.5;
    const footY = interpY + player.h;
    const speedRatio = Math.min(1, Math.abs(player.vx) / 365);
    const lean = player.grounded
      ? player.slopeAngle * 0.65 + player.facing * speedRatio * 0.14
      : player.facing * Math.max(-0.2, Math.min(0.2, player.vy * 0.00028));

    ctx.save();
    ctx.translate(footX, footY);
    ctx.rotate(lean);
    ctx.scale(player.facing * player.squashX, player.squashY);

    const crouchOffset = player.crouching ? 15 : 0;
    const breath = player.grounded && speedRatio < 0.1 ? Math.sin(time * 5.2) * 1.4 : 0;

    // Ground contact shadow
    if (player.grounded) {
      ctx.fillStyle = 'rgba(0, 12, 16, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- LEGS & SNEAKERS ---
    if (!player.crouching) {
      if (player.grounded && speedRatio > 0.88) {
        // Classic Jazz/Sonic blazing figure-8 speed blur legs!
        ctx.save();
        ctx.strokeStyle = 'rgba(65, 255, 148, 0.55)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, -10, 14, 9, time * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 52, 86, 0.72)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, -10, 12, 8, -time * 28, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();
      } else {
        const stride = player.grounded ? Math.sin(player.runCycle * 3.8) : 0.75;
        // Back leg
        this.drawJackLeg(ctx, -3 - stride * 8, -14, -4 - stride * 10, -2, '#18a855');
        // Front leg
        this.drawJackLeg(ctx, 3 + stride * 8, -14, 5 + stride * 10, -2, '#2df07c');
      }
    } else {
      // Crouched tucked boots
      ctx.fillStyle = '#ff2c4e';
      roundRect(ctx, -12, -8, 13, 8, 3);
      ctx.fill();
      roundRect(ctx, 1, -8, 14, 8, 3);
      ctx.fill();
    }

    // --- TORSO (Neon-green athletic rabbit) ---
    const torsoY = -30 + crouchOffset + breath;
    const torsoGrad = ctx.createLinearGradient(-10, torsoY, 10, torsoY + 20);
    torsoGrad.addColorStop(0, '#5eff9a');
    torsoGrad.addColorStop(1, '#12b85e');
    ctx.fillStyle = torsoGrad;
    roundRect(ctx, -10, torsoY, 20, 19 - crouchOffset * 0.35, 8);
    ctx.fill();

    // Bright chest stripe
    ctx.fillStyle = '#cfffdf';
    roundRect(ctx, 1, torsoY + 3, 8, 11 - crouchOffset * 0.25, 4);
    ctx.fill();

    // Crimson belt / tactical strap
    ctx.fillStyle = '#eb2649';
    ctx.fillRect(-10, torsoY + 13 - crouchOffset * 0.3, 20, 3.5);

    // --- EARS (expressive bounce/wind sweep OR rapid overhead Helicopter Ears spin!) ---
    const headY = -40 + crouchOffset + breath;
    if (player.isHelicoptering) {
      const spin = player.helicopterSpinPhase;
      const bladeSpan = Math.cos(spin) * 24;
      const bladeSpanAlt = Math.sin(spin) * 20;
      const energyFade = Math.min(1, player.helicopterRemainingRatio * 3.2);
      const rotorY = headY - 12;

      ctx.save();
      // Swirling wind downwash arcs below spinning ears
      ctx.strokeStyle = `rgba(92, 255, 240, ${(0.55 * energyFade).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, rotorY + 5, 19, 0.25 + (spin % 1.4), 1.4 + (spin % 1.4));
      ctx.stroke();

      // Translucent neon-green & white helicopter rotor motion blur disc
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(80, 255, 170, ${(0.42 * energyFade).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, rotorY, 27, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(225, 255, 248, ${(0.52 * energyFade).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, rotorY, 22, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ear stems connecting head crown to spinning rotor hub
      ctx.strokeStyle = '#2de67b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-3, headY - 4);
      ctx.lineTo(0, rotorY);
      ctx.moveTo(3, headY - 4);
      ctx.lineTo(0, rotorY);
      ctx.stroke();

      // Rapidly spinning opposing ear blades
      ctx.fillStyle = '#18b55d';
      ctx.beginPath();
      ctx.ellipse(bladeSpanAlt * 0.55, rotorY - 0.5, Math.abs(bladeSpanAlt * 0.6) + 5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4bff96';
      ctx.beginPath();
      ctx.ellipse(-bladeSpan * 0.55, rotorY + 0.5, Math.abs(bladeSpan * 0.65) + 6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d4ffe8';
      ctx.beginPath();
      ctx.ellipse(bladeSpan * 0.5, rotorY, Math.abs(bladeSpan * 0.45) + 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rotor hub highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, rotorY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const earTilt = -0.22 - speedRatio * 0.45 + Math.max(-0.25, Math.min(0.25, player.vy * 0.0004));

      // Back ear
      ctx.save();
      ctx.translate(-4, headY - 2);
      ctx.rotate(earTilt - 0.16);
      ctx.fillStyle = '#18b55d';
      ctx.beginPath();
      ctx.ellipse(-2, -11, 4.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#99ffc2';
      ctx.beginPath();
      ctx.ellipse(-1.5, -11, 2, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Front ear
      ctx.save();
      ctx.translate(2, headY - 3);
      ctx.rotate(earTilt + 0.08);
      ctx.fillStyle = '#40ff8d';
      ctx.beginPath();
      ctx.ellipse(0, -12, 4.8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbffe0';
      ctx.beginPath();
      ctx.ellipse(0.5, -12, 2.2, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- HEAD ---
    ctx.fillStyle = '#38f582';
    ctx.beginPath();
    ctx.arc(0, headY + 4, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Snout / muzzle
    ctx.fillStyle = '#dffff0';
    ctx.beginPath();
    ctx.ellipse(9, headY + 7.5, 6.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pink rabbit nose
    ctx.fillStyle = '#ff5488';
    ctx.beginPath();
    ctx.arc(14.5, headY + 6, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Crimson headband wrap around forehead
    ctx.fillStyle = '#f5274a';
    roundRect(ctx, -11.5, headY - 3.5, 22, 5.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ff8a9b';
    ctx.fillRect(-9, headY - 2.5, 17, 1.5);

    // Heroic eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(5.5, headY + 3.5, 4.2, 4.6, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071b2e';
    ctx.beginPath();
    ctx.arc(7.1, headY + 3.8, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#42ffff';
    ctx.beginPath();
    ctx.arc(7.8, headY + 2.8, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // --- ARM, WRIST GUARD & SCI-FI BLASTER ---
    const weaponSpec = WEAPONS[player.weapon];
    const recoil = player.muzzleTimer > 0 ? -3.5 : 0;

    ctx.save();
    ctx.translate(4, torsoY + 8);
    if (player.aimingUp) {
      ctx.rotate(-Math.PI / 2);
    }

    // Arm + crimson wrist guard
    ctx.fillStyle = '#3ef586';
    roundRect(ctx, -2 + recoil, -3, 11, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#f5274a';
    roundRect(ctx, 5 + recoil, -3.5, 5, 7, 1.8);
    ctx.fill();

    // Sleek Sci-Fi Blaster
    ctx.fillStyle = '#243a4d';
    roundRect(ctx, 8 + recoil, -5.5, 18, 9, 2.5);
    ctx.fill();
    ctx.fillStyle = '#7ea8c4';
    roundRect(ctx, 10 + recoil, -4.5, 13, 3.2, 1.5);
    ctx.fill();

    // Active weapon glowing plasma core & barrel tip
    ctx.fillStyle = weaponSpec.color;
    roundRect(ctx, 12 + recoil, -1, 10, 2.8, 1);
    ctx.fill();
    ctx.fillRect(24 + recoil, -4, 4, 6);

    // Crisp muzzle flash flare
    if (player.muzzleTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = weaponSpec.color;
      ctx.beginPath();
      ctx.arc(30, -1, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(29, -1, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();

    // 3. Energy Shield Aura (if active)
    if (player.shieldHits > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.72 + 0.28 * Math.sin(time * 7);
      const cx = interpX + player.w * 0.5;
      const cy = interpY + player.h * 0.5 - 2;
      const r = 30 + Math.sin(time * 5) * 1.8;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.45, cx, cy, r);
      grad.addColorStop(0, 'rgba(30, 240, 255, 0.04)');
      grad.addColorStop(0.75, `rgba(48, 255, 245, ${(0.28 * pulse).toFixed(2)})`);
      grad.addColorStop(1, `rgba(140, 255, 255, ${(0.72 * pulse).toFixed(2)})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = player.shieldHits > 1 ? '#62ffff' : '#ffcf54';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, time * 2, time * 2 + Math.PI * 1.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawJackLeg(
    ctx: CanvasRenderingContext2D,
    hx: number,
    hy: number,
    fx: number,
    fy: number,
    color: string
  ): void {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(fx, fy - 3);
    ctx.stroke();

    // Red-white turbo sneaker
    ctx.fillStyle = '#f5274a';
    roundRect(ctx, fx - 5, fy - 5, 13, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 4, fy + 0.5, 11, 2);
  }

  drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number): void {
    if (!enemy.alive) return;

    ctx.save();
    ctx.translate(enemy.centerX, enemy.y + enemy.h);
    ctx.scale(enemy.facing, 1);

    const flash = enemy.hitFlashTimer > 0;
    const bob = enemy.kind === EnemyKind.GRUNT ? Math.abs(Math.sin(enemy.animTime * 9)) * 2.5 : 0;

    if (enemy.kind === EnemyKind.GRUNT) {
      // Robotic legs
      const stride = Math.sin(enemy.animTime * 9) * 5;
      ctx.fillStyle = '#334d5c';
      roundRect(ctx, -12 - stride, -11, 9, 11, 3);
      ctx.fill();
      roundRect(ctx, 3 + stride, -11, 9, 11, 3);
      ctx.fill();

      // Armored mecha turtle shell
      ctx.fillStyle = flash ? '#ffffff' : '#1b6d4a';
      ctx.beginPath();
      ctx.ellipse(-3, -21 - bob, 16, 13, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(13, -11 - bob);
      ctx.lineTo(-19, -11 - bob);
      ctx.closePath();
      ctx.fill();

      // Metallic ridge plates on shell
      ctx.strokeStyle = flash ? '#fff' : '#6cf5a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-3, -20 - bob, 11, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Belly armor plate
      ctx.fillStyle = flash ? '#ffffff' : '#e0b84b';
      roundRect(ctx, -14, -14 - bob, 26, 6, 3);
      ctx.fill();

      // Cyber turtle head & glowing red visor
      ctx.fillStyle = flash ? '#ffffff' : '#40b86b';
      ctx.beginPath();
      ctx.arc(13, -22 - bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#182430';
      roundRect(ctx, 11, -26 - bob, 11, 6, 2);
      ctx.fill();
      ctx.fillStyle = '#ff3052';
      ctx.fillRect(14, -24.5 - bob, 7.5, 3);
    } else if (enemy.kind === EnemyKind.JETPACK) {
      // Twin chrome jetpack canisters behind shell
      ctx.fillStyle = '#536d80';
      roundRect(ctx, -20, -30, 10, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#92b4c9';
      ctx.fillRect(-18, -28, 3, 14);

      // Glowing jet thruster cone
      const flameH = 9 + Math.sin(time * 40) * 4;
      ctx.fillStyle = '#ff962e';
      ctx.beginPath();
      ctx.moveTo(-19, -10);
      ctx.lineTo(-15, -10 + flameH);
      ctx.lineTo(-11, -10);
      ctx.closePath();
      ctx.fill();

      // Sleek aerial purple-steel shell
      ctx.fillStyle = flash ? '#ffffff' : '#26617d';
      ctx.beginPath();
      ctx.ellipse(-2, -21, 14, 13, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3ef8ff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Head + pilot helmet + telegraph visor glow
      ctx.fillStyle = flash ? '#ffffff' : '#44cc7a';
      ctx.beginPath();
      ctx.arc(11, -25, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = enemy.telegraphTimer > 0 ? '#ffea4b' : '#ff325a';
      roundRect(ctx, 10, -28, 10, 4.5, 2);
      ctx.fill();

      // Underarm blaster
      ctx.fillStyle = '#1e2f3d';
      roundRect(ctx, 4, -15, 16, 6, 2);
      ctx.fill();
      ctx.fillStyle = '#ff486c';
      ctx.fillRect(18, -14, 3, 4);
    } else {
      // TURRET TURTLE (Fortified bunker artillery shell)
      // Hydraulic anchor legs
      ctx.fillStyle = '#394f60';
      ctx.fillRect(-20, -7, 40, 7);
      ctx.fillStyle = '#ff9c38';
      ctx.fillRect(-17, -5, 6, 3);
      ctx.fillRect(11, -5, 6, 3);

      // Heavy armored dome shell
      ctx.fillStyle = flash ? '#ffffff' : '#314e5e';
      ctx.beginPath();
      ctx.arc(0, -10, 20, Math.PI, Math.PI * 2);
      ctx.lineTo(20, -7);
      ctx.lineTo(-20, -7);
      ctx.closePath();
      ctx.fill();

      // Glowing energy ribs
      ctx.strokeStyle = enemy.telegraphTimer > 0 ? '#fff06b' : '#ff6b38';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -11, 14, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Extending plasma cannon barrel
      ctx.fillStyle = '#1d2d3b';
      roundRect(ctx, 4, -27, 22, 9, 2.5);
      ctx.fill();
      ctx.fillStyle = enemy.telegraphTimer > 0 ? '#ffffff' : '#ff9832';
      ctx.fillRect(22, -25.5, 5, 6);

      // Armored turtle eyes peeking above rim
      ctx.fillStyle = '#ff3858';
      ctx.fillRect(4, -18, 9, 3.5);
    }

    ctx.restore();

    // Subtle enemy health bar when damaged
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

    // Subtle glowing aura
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

    // Back wing
    ctx.fillStyle = '#1c86db';
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(-14, -9 - wingY * 0.8);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = '#38c7ff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail feathers
    ctx.fillStyle = '#1875c4';
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.lineTo(-18, -3);
    ctx.lineTo(-16, 5);
    ctx.closePath();
    ctx.fill();

    // Front flapping wing
    ctx.fillStyle = '#78ebff';
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(-9, -11 + wingY);
    ctx.lineTo(5, 3);
    ctx.closePath();
    ctx.fill();

    // Beak & visor eye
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

  drawPickup(ctx: CanvasRenderingContext2D, pickup: Pickup, time: number): void {
    if (pickup.collected) return;
    ctx.save();
    ctx.translate(pickup.x, pickup.y);

    switch (pickup.kind) {
      case PickupKind.GEM: {
        const glint = 0.75 + 0.25 * Math.sin(time * 6 + pickup.bobPhase);
        ctx.fillStyle = '#1de9f5';
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(10, -2);
        ctx.lineTo(0, 13);
        ctx.lineTo(-10, -2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = `rgba(220, 255, 255, ${glint.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(4, -2);
        ctx.lineTo(0, 10);
        ctx.lineTo(-4, -2);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case PickupKind.COIN: {
        const spinW = Math.max(0.28, Math.abs(Math.cos(time * 4.8 + pickup.bobPhase)));
        ctx.scale(spinW, 1);
        ctx.fillStyle = '#ffcf2e';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff5a6';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#d98a12';
        ctx.fillRect(-2, -5, 4, 10);
        break;
      }

      case PickupKind.CARROT:
      case PickupKind.GOLDEN_CARROT: {
        const golden = pickup.kind === PickupKind.GOLDEN_CARROT;
        if (golden) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
          halo.addColorStop(0, 'rgba(255, 232, 92, 0.7)');
          halo.addColorStop(1, 'rgba(255, 190, 40, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.rotate(-0.35);
        // Leafy crown
        ctx.fillStyle = golden ? '#6affb8' : '#28e674';
        ctx.beginPath();
        ctx.ellipse(-4, -12, 3, 6, -0.4, 0, Math.PI * 2);
        ctx.ellipse(0, -13, 3, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(4, -12, 3, 6, 0.4, 0, Math.PI * 2);
        ctx.fill();
        // Carrot body
        ctx.fillStyle = golden ? '#ffe44d' : '#ff7b24';
        ctx.beginPath();
        ctx.moveTo(-7, -8);
        ctx.lineTo(7, -8);
        ctx.lineTo(0, 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = golden ? '#fffad1' : '#ffb866';
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(0, -6);
        ctx.lineTo(-1, 8);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case PickupKind.AMMO_BOUNCER:
      case PickupKind.AMMO_TOASTER:
      case PickupKind.AMMO_RF: {
        const col =
          pickup.kind === PickupKind.AMMO_BOUNCER
            ? '#ccff3d'
            : pickup.kind === PickupKind.AMMO_TOASTER
              ? '#ff7b29'
              : '#ff3b6b';
        const label =
          pickup.kind === PickupKind.AMMO_BOUNCER
            ? 'B'
            : pickup.kind === PickupKind.AMMO_TOASTER
              ? 'T'
              : 'RF';

        ctx.fillStyle = '#142a38';
        roundRect(ctx, -13, -12, 26, 24, 5);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.font = '900 12px "Chakra Petch", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 1);
        break;
      }

      case PickupKind.SHIELD: {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
        g.addColorStop(0, 'rgba(120, 255, 255, 0.9)');
        g.addColorStop(0.6, 'rgba(30, 220, 240, 0.35)');
        g.addColorStop(1, 'rgba(30, 220, 240, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#62ffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + time * 1.4;
          const hx = Math.cos(a) * 14;
          const hy = Math.sin(a) * 14;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = '#d9ffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case PickupKind.BIRD_CAGE: {
        // Hovering cyan bird inside glowing energy cage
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

        // Neon cage bars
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

  drawProp(ctx: CanvasRenderingContext2D, prop: InteractiveProp, time: number): void {
    ctx.save();
    switch (prop.kind) {
      case PropKind.SPRING_UP: {
        const stretch = prop.bounceAnim * 16;
        const cx = prop.centerX;
        const bottom = prop.y + prop.h;
        // Metal base
        ctx.fillStyle = '#385060';
        roundRect(ctx, prop.x + 4, bottom - 7, prop.w - 8, 7, 2);
        ctx.fill();
        // Zig-zag coil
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
        // Vibrant bounce bumper pad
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
        // Base
        ctx.fillStyle = '#2d4657';
        roundRect(ctx, -18, -6, 36, 7, 2);
        ctx.fill();
        // Glowing launcher pad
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
        // Animated scrolling neon chevrons
        const phase = (time * 9) % 1;
        for (let i = 0; i < 4; i++) {
          const t = (i / 4 + phase) % 1;
          const cx = dir > 0 ? prop.x + 8 + t * (prop.w - 16) : prop.x + prop.w - 8 - t * (prop.w - 16);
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

      case PropKind.CHECKPOINT: {
        const cx = prop.centerX;
        const bottom = prop.y + prop.h;
        // Post
        ctx.fillStyle = '#536f82';
        ctx.fillRect(cx - 3.5, prop.y + 24, 7, prop.h - 24);
        ctx.fillStyle = '#243a47';
        roundRect(ctx, cx - 12, bottom - 7, 24, 7, 3);
        ctx.fill();

        // Spinning disc sign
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

        // Radiant celebration beacon behind Goal Sign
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

        // Chrome striped pillar
        ctx.fillStyle = '#92b4c9';
        ctx.fillRect(cx - 4.5, prop.y + 26, 9, prop.h - 26);
        ctx.fillStyle = '#273c4a';
        roundRect(ctx, cx - 18, bottom - 9, 36, 9, 4);
        ctx.fill();

        // Spinning Neon Goal Signboard
        const spinScale = Math.max(0.2, Math.abs(Math.cos(prop.spinAngle)));
        ctx.translate(cx, prop.y + 20);
        ctx.scale(spinScale, 1);
        ctx.fillStyle = prop.activated ? '#32ff95' : '#ffe03b';
        roundRect(ctx, -25, -20, 50, 40, 10);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner emblem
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
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 7);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, '#ccff3d');
        g.addColorStop(1, 'rgba(180, 255, 40, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e6ff8a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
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
        // Thruster flame
        ctx.fillStyle = '#ffbb38';
        ctx.beginPath();
        ctx.moveTo(-10, -4);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-10, 4);
        ctx.closePath();
        ctx.fill();
        // Missile fuselage
        ctx.fillStyle = '#e8f1f5';
        roundRect(ctx, -10, -4.5, 18, 9, 3);
        ctx.fill();
        // Crimson warhead tip & fins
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

  drawDestructible(ctx: CanvasRenderingContext2D, d: Destructible, time: number): void {
    if (d.broken) return;
    const shakeX = d.shakeTimer > 0 ? Math.sin(time * 75) * 3 : 0;
    const flash = d.hitFlashTimer > 0;

    ctx.save();
    ctx.translate(d.centerX + shakeX, d.centerY);

    if (d.kind === DestructibleKind.CRATE) {
      const hw = d.w * 0.5;
      const hh = d.h * 0.5;

      // Reinforced wooden crate body
      const woodGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      woodGrad.addColorStop(0, flash ? '#ffffff' : '#d68a3e');
      woodGrad.addColorStop(0.5, flash ? '#ffffff' : '#a85f24');
      woodGrad.addColorStop(1, flash ? '#ffffff' : '#6e3714');
      ctx.fillStyle = woodGrad;
      roundRect(ctx, -hw, -hh, d.w, d.h, 5);
      ctx.fill();

      // Diagonal wooden brace
      ctx.strokeStyle = flash ? '#ffffff' : '#e6aa5c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-hw + 5, hh - 5);
      ctx.lineTo(hw - 5, -hh + 5);
      ctx.stroke();

      // Teal-steel corner frame & rivets
      ctx.strokeStyle = '#3ad8d6';
      ctx.lineWidth = 2.5;
      roundRect(ctx, -hw + 1, -hh + 1, d.w - 2, d.h - 2, 5);
      ctx.stroke();

      // Subtle glowing "?" or crack when damaged
      if (d.hp < d.maxHp) {
        ctx.strokeStyle = '#180c06';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-8, -10);
        ctx.lineTo(0, -1);
        ctx.lineTo(-4, 7);
        ctx.lineTo(9, 12);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffe56b';
        ctx.font = '900 15px "Chakra Petch", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 1);
      }
    } else {
      // CRYSTAL TECH MONITOR (Classic Jazz/Sonic shootable reward pod!)
      const hw = d.w * 0.5;
      const hh = d.h * 0.5;
      const pulse = 0.72 + 0.28 * Math.sin(time * 5.2 + d.id);

      // Soft crystal halo
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
      glow.addColorStop(0, `rgba(56, 248, 255, ${(0.32 * pulse).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(20, 180, 210, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Pedestal feet
      ctx.fillStyle = '#244152';
      ctx.fillRect(-14, hh - 5, 28, 5);

      // Faceted crystal tech casing
      ctx.fillStyle = flash ? '#ffffff' : '#184b5c';
      roundRect(ctx, -hw, -hh, d.w, d.h - 4, 7);
      ctx.fill();
      ctx.strokeStyle = flash ? '#ffffff' : '#4df8ff';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Glowing CRT display screen
      ctx.fillStyle = '#06202b';
      roundRect(ctx, -hw + 5, -hh + 5, d.w - 10, d.h - 15, 4);
      ctx.fill();

      // Preview glyph of hidden reward inside the monitor!
      const iconSpec = getMonitorRewardBadge(d.reward);
      ctx.fillStyle = iconSpec.color;
      ctx.font = '900 12px "Chakra Petch", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(iconSpec.label, 0, -2);

      // Damage crack across screen after first hit
      if (d.hp < d.maxHp) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(1, 0);
        ctx.lineTo(10, 6);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

function getMonitorRewardBadge(reward: PickupKind): { label: string; color: string } {
  switch (reward) {
    case PickupKind.SHIELD:
      return { label: 'SHD', color: '#5cffff' };
    case PickupKind.GOLDEN_CARROT:
      return { label: 'HP+', color: '#ffe552' };
    case PickupKind.CARROT:
      return { label: '+HP', color: '#ff9638' };
    case PickupKind.AMMO_BOUNCER:
      return { label: 'BNC', color: '#ccff3d' };
    case PickupKind.AMMO_TOASTER:
      return { label: 'FLM', color: '#ff7b29' };
    case PickupKind.AMMO_RF:
      return { label: 'RF', color: '#ff4270' };
    case PickupKind.GEM:
      return { label: 'GEM', color: '#3df8ff' };
    default:
      return { label: '★', color: '#ffe552' };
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
