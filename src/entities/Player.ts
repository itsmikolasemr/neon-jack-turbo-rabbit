import { PHYSICS, WEAPONS } from '../core/constants';
import { WEAPON_ORDER, WeaponId } from '../core/types';
import type { InputSnapshot, Vec2 } from '../core/types';
import type { LevelData } from '../levels/LevelTypes';
import { moveAndCollide, touchesHazard } from '../physics/TilePhysics';
import type { PhysicsBody } from '../physics/TilePhysics';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';
import { spawnPlayerWeaponProjectiles } from './Projectile';
import type { Projectile } from './Projectile';

export class Player implements PhysicsBody {
  x = 0;
  y = 0;
  w: number = PHYSICS.PLAYER_WIDTH;
  h: number = PHYSICS.PLAYER_HEIGHT;
  vx = 0;
  vy = 0;

  grounded = false;
  onSlope = false;
  slopeGrad = 0;
  slopeAngle = 0;
  hitWall: -1 | 0 | 1 = 0;
  hitCeiling = false;
  onBridge = false;

  facing: 1 | -1 = 1;
  crouching = false;
  aimingUp = false;
  hp: number = PHYSICS.MAX_HP;
  maxHp: number = PHYSICS.MAX_HP;
  shieldHits = 0;
  hasBird = false;

  weapon: WeaponId = WeaponId.BLASTER;
  ammo: Record<WeaponId, number> = {
    [WeaponId.BLASTER]: WEAPONS[WeaponId.BLASTER].startAmmo,
    [WeaponId.BOUNCER]: WEAPONS[WeaponId.BOUNCER].startAmmo,
    [WeaponId.TOASTER]: WEAPONS[WeaponId.TOASTER].startAmmo,
    [WeaponId.RF_MISSILE]: WEAPONS[WeaponId.RF_MISSILE].startAmmo,
  };

  invulnTimer = 0;
  fireCooldown = 0;
  muzzleTimer = 0;
  hurtTimer = 0;
  coyoteTimer = 0;
  jumpBufferTimer = 0;
  dropBridgeTimer = 0;
  boostTimer = 0;

  // Animation state
  animTime = 0;
  runCycle = 0;
  squashX = 1;
  squashY = 1;
  afterimageTimer = 0;
  skidDustTimer = 0;

  // Dynamic flowing crimson headband segments (world coordinates)
  headbandNodes: Vec2[] = [];

  // Respawn anchor (updated by checkpoints)
  spawnX = 0;
  spawnY = 0;
  dead = false;

  constructor(spawnX: number, spawnY: number) {
    this.resetFull(spawnX, spawnY);
  }

  resetFull(spawnX: number, spawnY: number): void {
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.hp = PHYSICS.MAX_HP;
    this.maxHp = PHYSICS.MAX_HP;
    this.shieldHits = 0;
    this.hasBird = false;
    this.weapon = WeaponId.BLASTER;
    this.ammo = {
      [WeaponId.BLASTER]: WEAPONS[WeaponId.BLASTER].startAmmo,
      [WeaponId.BOUNCER]: WEAPONS[WeaponId.BOUNCER].startAmmo,
      [WeaponId.TOASTER]: WEAPONS[WeaponId.TOASTER].startAmmo,
      [WeaponId.RF_MISSILE]: WEAPONS[WeaponId.RF_MISSILE].startAmmo,
    };
    this.respawnAtCheckpoint();
  }

  respawnAtCheckpoint(): void {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.w = PHYSICS.PLAYER_WIDTH;
    this.h = PHYSICS.PLAYER_HEIGHT;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.crouching = false;
    this.aimingUp = false;
    this.grounded = false;
    this.onSlope = false;
    this.invulnTimer = 1.1;
    this.fireCooldown = 0;
    this.hurtTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.boostTimer = 0;
    this.dead = false;
    this.squashX = 1;
    this.squashY = 1;
    this.initHeadband();
  }

  get centerX(): number {
    return this.x + this.w * 0.5;
  }

  get centerY(): number {
    return this.y + this.h * 0.5;
  }

  get speedRatio(): number {
    return Math.min(1.4, Math.abs(this.vx) / PHYSICS.MAX_RUN_SPEED);
  }

  update(
    input: InputSnapshot,
    level: LevelData,
    particles: ParticleSystem,
    sound: SoundEngine,
    dt: number,
    onCameraShake: (intensity: number, duration?: number) => void
  ): Projectile[] {
    const firedProjectiles: Projectile[] = [];
    this.animTime += dt;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.muzzleTimer > 0) this.muzzleTimer = Math.max(0, this.muzzleTimer - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.dropBridgeTimer > 0) this.dropBridgeTimer = Math.max(0, this.dropBridgeTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    // Weapon switching
    if (input.weaponSlotPressed !== null) {
      const target = WEAPON_ORDER[input.weaponSlotPressed];
      if (target && (WEAPONS[target].unlimited || this.ammo[target] > 0)) {
        if (this.weapon !== target) {
          this.weapon = target;
          sound.playWeaponSwitch();
        }
      }
    } else if (input.switchWeaponPressed) {
      this.cycleWeapon(sound);
    }

    // Horizontal input
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0 && this.hurtTimer <= 0.12) {
      this.facing = moveDir > 0 ? 1 : -1;
    }

    // Crouch handling (smooth hitbox adjustment anchored to feet)
    const wantsCrouch = input.down && this.grounded && this.hurtTimer <= 0;
    this.setCrouching(wantsCrouch);
    this.aimingUp = input.up && !this.crouching;

    // Coyote time & jump buffering
    if (this.grounded) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      // Down + Jump on a wooden bridge drops through smoothly
      if (input.down && this.onBridge) {
        this.dropBridgeTimer = 0.22;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.y += 4;
      } else {
        this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
      }
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Horizontal momentum acceleration / deceleration
    const topSpeed = this.boostTimer > 0 ? PHYSICS.BOOST_MAX_SPEED : PHYSICS.MAX_RUN_SPEED;
    if (this.hurtTimer <= 0.1) {
      if (this.crouching) {
        // Crouch slide deceleration
        const decel = PHYSICS.CROUCH_FRICTION * dt;
        if (Math.abs(this.vx) <= decel) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * decel;
      } else if (moveDir !== 0) {
        const reversing = this.vx !== 0 && Math.sign(this.vx) !== moveDir;
        const accel = this.grounded
          ? reversing
            ? PHYSICS.GROUND_SKID_DECEL
            : PHYSICS.GROUND_ACCEL
          : PHYSICS.AIR_ACCEL;

        if (reversing && this.grounded && Math.abs(this.vx) > 220) {
          this.skidDustTimer -= dt;
          if (this.skidDustTimer <= 0) {
            this.skidDustTimer = 0.05;
            particles.emitDust(this.centerX, this.y + this.h - 2, -moveDir, 2);
          }
        }

        // Preserve speed above maxRunSpeed briefly during turbo boosts/springs
        if (Math.sign(this.vx) === moveDir && Math.abs(this.vx) > topSpeed) {
          this.vx -= Math.sign(this.vx) * 520 * dt;
        } else {
          this.vx += moveDir * accel * dt;
          if (Math.abs(this.vx) > topSpeed) {
            this.vx = Math.sign(this.vx) * topSpeed;
          }
        }
      } else {
        const decel = (this.grounded ? PHYSICS.GROUND_DECEL : PHYSICS.AIR_DECEL) * dt;
        if (Math.abs(this.vx) <= decel) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Slope momentum influence (downhill turbo thrill!)
    if (this.grounded && this.onSlope && !this.crouching) {
      const slopePush = this.slopeGrad * PHYSICS.SLOPE_DOWN_ACCEL * dt;
      if (Math.abs(this.vx) > 35) {
        const movingDownhill = Math.sign(this.vx) === Math.sign(this.slopeGrad);
        this.vx += movingDownhill ? slopePush : -Math.sign(this.vx) * Math.abs(this.slopeGrad) * PHYSICS.SLOPE_UP_DRAG * dt;
        const cap = Math.max(topSpeed, PHYSICS.MAX_RUN_SPEED * 1.18);
        this.vx = Math.max(-cap, Math.min(cap, this.vx));
      }
    }

    // Execute buffered jump
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.setCrouching(false);
      this.vy = PHYSICS.JUMP_VELOCITY;
      this.grounded = false;
      this.onSlope = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashX = 0.78;
      this.squashY = 1.24;
      particles.emitDust(this.centerX, this.y + this.h, -Math.sign(this.vx) || 0, 5);
      sound.playJump();
    }

    // Variable jump height cut when releasing jump early
    if (!input.jump && this.vy < -260 && this.boostTimer <= 0) {
      this.vy *= Math.pow(PHYSICS.JUMP_CUT_MULTIPLIER, dt * 16);
    }

    // Gravity
    this.vy = Math.min(PHYSICS.MAX_FALL_SPEED, this.vy + PHYSICS.GRAVITY * dt);

    // Move & resolve terrain/slope/bridge collisions
    const wasGrounded = this.grounded;
    const preVy = this.vy;
    moveAndCollide(this, level, dt, this.dropBridgeTimer > 0);

    // Landing impact juice
    if (!wasGrounded && this.grounded && preVy > 220) {
      this.squashX = 1.22;
      this.squashY = 0.8;
      particles.emitDust(this.centerX, this.y + this.h, 0, 5);
    }

    // Springy squash & stretch return
    const sqSmooth = 1 - Math.exp(-14 * dt);
    this.squashX += (1 - this.squashX) * sqSmooth;
    this.squashY += (1 - this.squashY) * sqSmooth;

    // Run animation phase & turbo afterimages
    if (this.grounded && Math.abs(this.vx) > 25 && !this.crouching) {
      this.runCycle += (Math.abs(this.vx) / 42) * dt;
    } else if (this.grounded) {
      this.runCycle = 0;
    }

    if (Math.abs(this.vx) > PHYSICS.MAX_RUN_SPEED * 0.84 || this.boostTimer > 0) {
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.045;
        particles.emitAfterimage(
          this.centerX,
          this.centerY,
          this.facing,
          this.boostTimer > 0 ? '#38f8ff' : '#35ff8d'
        );
      }
    }

    // Spike hazard check
    if (touchesHazard(level, this.x, this.y, this.w, this.h)) {
      this.takeDamage(1, this.centerX + this.facing * 20, particles, sound, onCameraShake);
    }

    // Weapon firing (supports rapid hold-to-autofire!)
    if (input.fire && this.fireCooldown <= 0 && this.hurtTimer <= 0.15) {
      const fired = this.fireCurrentWeapon(particles, sound, onCameraShake);
      firedProjectiles.push(...fired);
    }

    // Update flowing red headband ribbon physics
    this.updateHeadband(dt);

    return firedProjectiles;
  }

  cycleWeapon(sound: SoundEngine): void {
    const idx = WEAPON_ORDER.indexOf(this.weapon);
    for (let offset = 1; offset <= WEAPON_ORDER.length; offset++) {
      const candidate = WEAPON_ORDER[(idx + offset) % WEAPON_ORDER.length];
      if (WEAPONS[candidate].unlimited || this.ammo[candidate] > 0) {
        if (candidate !== this.weapon) {
          this.weapon = candidate;
          sound.playWeaponSwitch();
        }
        return;
      }
    }
  }

  addAmmo(weapon: WeaponId, amount: number): void {
    const spec = WEAPONS[weapon];
    this.ammo[weapon] = Math.min(spec.maxAmmo, this.ammo[weapon] + amount);
  }

  heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  grantShield(): void {
    this.shieldHits = PHYSICS.SHIELD_MAX_HITS;
  }

  launch(vx: number | null, vy: number, boostDuration = 0.36): void {
    this.setCrouching(false);
    if (vx !== null) this.vx = vx;
    this.vy = vy;
    this.grounded = false;
    this.onSlope = false;
    this.coyoteTimer = 0;
    this.boostTimer = Math.max(this.boostTimer, boostDuration);
    this.squashX = 0.72;
    this.squashY = 1.32;
  }

  takeDamage(
    amount: number,
    sourceX: number,
    particles: ParticleSystem,
    sound: SoundEngine,
    onCameraShake: (intensity: number, duration?: number) => void
  ): boolean {
    if (this.invulnTimer > 0 || this.dead) return false;

    const knockDir = this.centerX < sourceX ? -1 : 1;

    // Energy shield absorbs hits cleanly before HP takes damage
    if (this.shieldHits > 0) {
      this.shieldHits--;
      this.invulnTimer = 0.9;
      this.vx = knockDir * PHYSICS.KNOCKBACK_VX * 0.7;
      this.vy = PHYSICS.KNOCKBACK_VY * 0.65;
      this.grounded = false;
      sound.playHurt(true);
      particles.emitRing(this.centerX, this.centerY, '#3df8ff', 68, 0.32);
      particles.emitSparks(this.centerX, this.centerY, 14, '#56ffff', 120, 320, 180);
      particles.addFloatingText(
        this.centerX,
        this.y - 12,
        this.shieldHits > 0 ? 'SHIELD!' : 'SHIELD BREAK',
        '#4bf8ff',
        1.05
      );
      onCameraShake(5, 0.16);
      return true;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = PHYSICS.INVULN_DURATION;
    this.hurtTimer = 0.3;
    this.vx = knockDir * PHYSICS.KNOCKBACK_VX;
    this.vy = PHYSICS.KNOCKBACK_VY;
    this.grounded = false;
    this.setCrouching(false);
    sound.playHurt(false);
    particles.emitSparks(this.centerX, this.centerY, 16, '#ff4568', 110, 290, 420);
    onCameraShake(8, 0.24);

    if (this.hp <= 0) {
      this.dead = true;
    }
    return true;
  }

  getMuzzlePosition(): { x: number; y: number; dirX: number; dirY: number } {
    if (this.aimingUp) {
      return {
        x: this.centerX + this.facing * 5,
        y: this.y - 8,
        dirX: 0,
        dirY: -1,
      };
    }
    return {
      x: this.centerX + this.facing * 24,
      y: this.crouching ? this.y + 11 : this.y + 21,
      dirX: this.facing,
      dirY: 0,
    };
  }

  private fireCurrentWeapon(
    particles: ParticleSystem,
    sound: SoundEngine,
    onCameraShake: (intensity: number, duration?: number) => void
  ): Projectile[] {
    const spec = WEAPONS[this.weapon];
    if (!spec.unlimited && this.ammo[this.weapon] <= 0) {
      this.weapon = WeaponId.BLASTER;
      return this.fireCurrentWeapon(particles, sound, onCameraShake);
    }

    const muzzle = this.getMuzzlePosition();
    const list = spawnPlayerWeaponProjectiles(
      this.weapon,
      muzzle.x,
      muzzle.y,
      muzzle.dirX,
      muzzle.dirY,
      this.vx
    );

    if (!spec.unlimited) {
      this.ammo[this.weapon] = Math.max(0, this.ammo[this.weapon] - 1);
      if (this.ammo[this.weapon] === 0) {
        // Smooth auto-fallback to Blaster when out of special ammo
        this.weapon = WeaponId.BLASTER;
      }
    }

    this.fireCooldown = spec.cooldown;
    this.muzzleTimer = 0.08;
    particles.emitMuzzleFlash(muzzle.x, muzzle.y, spec.color);

    switch (spec.id) {
      case WeaponId.BLASTER:
        sound.playBlaster();
        break;
      case WeaponId.BOUNCER:
        sound.playBouncerShoot();
        break;
      case WeaponId.TOASTER:
        sound.playToasterFlame();
        break;
      case WeaponId.RF_MISSILE:
        sound.playMissileLaunch();
        onCameraShake(3.2, 0.12);
        break;
    }

    return list;
  }

  private setCrouching(next: boolean): void {
    if (this.crouching === next) return;
    const bottom = this.y + this.h;
    this.crouching = next;
    this.h = next ? PHYSICS.PLAYER_CROUCH_HEIGHT : PHYSICS.PLAYER_HEIGHT;
    this.y = bottom - this.h;
  }

  private initHeadband(): void {
    this.headbandNodes = [];
    const anchor = this.getHeadbandAnchor();
    for (let i = 0; i < 6; i++) {
      this.headbandNodes.push({ x: anchor.x - this.facing * i * 6, y: anchor.y });
    }
  }

  private getHeadbandAnchor(): Vec2 {
    return {
      x: this.centerX - this.facing * 5,
      y: this.crouching ? this.y + 4 : this.y + 9,
    };
  }

  private updateHeadband(dt: number): void {
    const anchor = this.getHeadbandAnchor();
    if (this.headbandNodes.length === 0) {
      this.initHeadband();
      return;
    }

    this.headbandNodes[0].x = anchor.x;
    this.headbandNodes[0].y = anchor.y;

    const segLen = 5.8;
    const windX = -this.facing * (95 + Math.abs(this.vx) * 0.45);
    for (let i = 1; i < this.headbandNodes.length; i++) {
      const prev = this.headbandNodes[i - 1];
      const cur = this.headbandNodes[i];
      const wave = Math.sin(this.animTime * 15 - i * 1.1) * (18 + Math.abs(this.vx) * 0.08);
      cur.x += windX * dt;
      cur.y += (wave + 24) * dt;

      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      cur.x = prev.x + (dx / dist) * segLen;
      cur.y = prev.y + (dy / dist) * segLen;
    }
  }
}
