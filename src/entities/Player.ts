import { PHYSICS, WEAPONS } from '../core/constants';
import { HELICOPTER_CONFIG } from '../core/physicsConfig';
import { WEAPON_ORDER, WeaponId } from '../core/types';
import type { InputSnapshot, Vec2 } from '../core/types';
import type { LevelData } from '../levels/LevelTypes';
import { moveAndCollide, touchesHazard } from '../physics/TilePhysics';
import type { PhysicsBody } from '../physics/TilePhysics';
import type { ParticleSystem } from '../rendering/ParticleSystem';
import type { SoundEngine } from '../audio/SoundEngine';
import { spawnPlayerWeaponProjectiles } from './Projectile';
import type { Projectile } from './Projectile';
import type { InteractiveProp } from './Interactive';

export class Player implements PhysicsBody {
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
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
  conveyorVx = 0;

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
  warpCooldown = 0;

  // Interactive Jungle Vine hanging / swinging / climbing state
  attachedVine: InteractiveProp | null = null;
  vineClimbRatio = 0.65;
  vineGrabCooldown = 0;

  // World 2 Neon Metro Speed-Tube transport state
  activeTube: InteractiveProp | null = null;
  tubeProgress = 0;
  tubeCooldown = 0;

  // Two-stage speed curve state (controlled run -> gradual turbo sprint)
  runHoldTimer = 0;
  sprintFactor = 0;
  private lastRunDir: -1 | 0 | 1 = 0;

  // Signature Helicopter Ears state (double-jump lift + hold-to-glide up to 1.8s)
  helicopterAvailable = true;
  isHelicoptering = false;
  helicopterTimer = 0;
  helicopterSpinPhase = 0;
  private helicopterWhirTimer = 0;
  private helicopterWhirTick = 0;
  private helicopterParticleTimer = 0;

  // Animation state
  animTime = 0;
  runCycle = 0;
  squashX = 1;
  squashY = 1;
  afterimageTimer = 0;
  skidDustTimer = 0;

  // Classic Jazz Jackrabbit TWO physics-animated trailing crimson headband cloth tails!
  headbandUpper: Vec2[] = [];
  headbandLower: Vec2[] = [];

  // Respawn anchor (updated by checkpoints)
  spawnX = 0;
  spawnY = 0;
  dead = false;

  constructor(spawnX: number, spawnY: number) {
    this.resetFull(spawnX, spawnY);
  }

  capturePrevious(): void {
    this.prevX = this.x;
    this.prevY = this.y;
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
    this.prevX = this.spawnX;
    this.prevY = this.spawnY;
    this.w = PHYSICS.PLAYER_WIDTH;
    this.h = PHYSICS.PLAYER_HEIGHT;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.crouching = false;
    this.aimingUp = false;
    this.grounded = false;
    this.onSlope = false;
    this.conveyorVx = 0;
    this.invulnTimer = 1.1;
    this.fireCooldown = 0;
    this.hurtTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.boostTimer = 0;
    this.warpCooldown = 0;
    this.attachedVine = null;
    this.vineGrabCooldown = 0;
    this.activeTube = null;
    this.tubeProgress = 0;
    this.tubeCooldown = 0;
    this.runHoldTimer = 0;
    this.sprintFactor = 0;
    this.lastRunDir = 0;
    this.helicopterAvailable = true;
    this.isHelicoptering = false;
    this.helicopterTimer = 0;
    this.helicopterSpinPhase = 0;
    this.dead = false;
    this.squashX = 1;
    this.squashY = 1;
    this.initHeadbands();
  }

  get centerX(): number {
    return this.x + this.w * 0.5;
  }

  get centerY(): number {
    return this.y + this.h * 0.5;
  }

  get speedRatio(): number {
    return Math.min(1.4, Math.abs(this.vx) / PHYSICS.SPRINT_MAX_SPEED);
  }

  get helicopterRemainingRatio(): number {
    return this.isHelicoptering
      ? Math.max(0, this.helicopterTimer / HELICOPTER_CONFIG.MAX_GLIDE_DURATION)
      : 0;
  }

  grabVine(vine: InteractiveProp, ratio: number, sound: SoundEngine): void {
    this.attachedVine = vine;
    this.vineClimbRatio = Math.max(0.18, Math.min(0.95, ratio));
    this.setCrouching(false);
    this.isHelicoptering = false;
    this.helicopterAvailable = true;
    // Transfer part of Jack's horizontal speed into pendulum swing!
    vine.vineAngVel += Math.max(-3.2, Math.min(3.2, this.vx * 0.0085));
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    sound.playVineGrab();
  }

  enterSpeedTube(tube: InteractiveProp): void {
    this.attachedVine = null;
    this.setCrouching(false);
    this.isHelicoptering = false;
    this.helicopterAvailable = true;
    this.activeTube = tube;
    this.tubeProgress = 0;
    this.grounded = false;
  }

  warpTo(worldX: number, worldY: number): void {
    this.attachedVine = null;
    this.activeTube = null;
    this.setCrouching(false);
    this.isHelicoptering = false;
    this.helicopterAvailable = true;
    this.x = worldX - this.w * 0.5;
    this.y = worldY - this.h * 0.5;
    this.prevX = this.x;
    this.prevY = this.y;
    this.vx = 0;
    this.vy = -420;
    this.grounded = false;
    this.initHeadbands();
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
    if (this.warpCooldown > 0) this.warpCooldown = Math.max(0, this.warpCooldown - dt);
    if (this.vineGrabCooldown > 0) this.vineGrabCooldown = Math.max(0, this.vineGrabCooldown - dt);
    if (this.tubeCooldown > 0) this.tubeCooldown = Math.max(0, this.tubeCooldown - dt);

    // Weapon switching works anytime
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

    // --- MODE A: TRANSPARENT SPEED TUBE TRANSPORT (World 2 Neon Metro) ---
    if (this.activeTube) {
      const tubeSpeed = 760;
      this.tubeProgress += tubeSpeed * dt;
      const sample = this.activeTube.sampleTubeAt(this.tubeProgress);
      this.x = sample.x - this.w * 0.5;
      this.y = sample.y - this.h * 0.5;
      this.vx = sample.dx * tubeSpeed;
      this.vy = sample.dy * tubeSpeed;
      if (Math.abs(sample.dx) > 0.2) this.facing = sample.dx >= 0 ? 1 : -1;

      if (Math.random() < 0.7) {
        particles.emitSparks(sample.x, sample.y, 2, '#48f8ff', 40, 120, 40);
      }

      if (this.tubeProgress >= this.activeTube.tubeTotalLength) {
        const exitVx = sample.dx * 460;
        const exitVy = Math.min(-340, sample.dy * 480 - 220);
        this.activeTube = null;
        this.tubeCooldown = 0.45;
        this.launch(exitVx, exitVy, 0.35);
        particles.emitRing(this.centerX, this.centerY, '#48f8ff', 58, 0.26);
        sound.playBoost();
      }
      this.updateHeadbands(dt);
      return firedProjectiles;
    }

    // --- MODE B: INTERACTIVE JUNGLE VINE (SWING / CLIMB / LEAP / FIRE!) ---
    if (this.attachedVine) {
      const vine = this.attachedVine;
      const moveDir = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) as -1 | 0 | 1;
      if (moveDir !== 0) {
        this.facing = moveDir > 0 ? 1 : -1;
        // Pump pendulum swing cleanly in input direction
        vine.vineAngVel += moveDir * 4.8 * dt;
      }

      // Climb up/down along vine length
      if (input.up) {
        this.vineClimbRatio = Math.max(0.16, this.vineClimbRatio - 0.78 * dt);
      } else if (input.down) {
        this.vineClimbRatio = Math.min(0.96, this.vineClimbRatio + 0.85 * dt);
      }

      const pt = vine.getVinePoint(this.vineClimbRatio);
      this.x = pt.x - this.w * 0.5;
      this.y = pt.y - 6;
      this.vx = Math.cos(vine.vineAngle) * vine.vineAngVel * (vine.vineLength * this.vineClimbRatio);
      this.vy = 0;
      this.grounded = false;

      // Allow shooting while hanging on vines!
      if (input.fire && this.fireCooldown <= 0) {
        firedProjectiles.push(...this.fireCurrentWeapon(particles, sound, onCameraShake));
      }

      // Jump cleanly off the vine with swing momentum + reset Helicopter Ears!
      if (input.jumpPressed) {
        const swingBoostX = Math.max(-360, Math.min(360, this.vx * 1.15 + moveDir * 150));
        this.attachedVine = null;
        this.vineGrabCooldown = 0.28;
        this.helicopterAvailable = true;
        this.vx = swingBoostX;
        this.vy = input.down ? -220 : -720;
        this.squashX = 0.8;
        this.squashY = 1.24;
        particles.emitDust(this.centerX, this.centerY, -Math.sign(swingBoostX) || 0, 5);
        sound.playJump();
      }

      this.updateHeadbands(dt);
      return firedProjectiles;
    }

    // --- MODE C: NORMAL RUN / SLOPE / JUMP / HELICOPTER EARS ---
    const moveDir = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) as -1 | 0 | 1;
    if (moveDir !== 0 && this.hurtTimer <= 0.12) {
      this.facing = moveDir > 0 ? 1 : -1;
    }

    const wantsCrouch = input.down && this.grounded && this.hurtTimer <= 0;
    this.setCrouching(wantsCrouch);
    this.aimingUp = input.up && !this.crouching;

    if (this.grounded) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
      this.helicopterAvailable = true;
      this.isHelicoptering = false;
      this.helicopterTimer = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      if (input.down && this.onBridge) {
        this.dropBridgeTimer = 0.22;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.y += 4;
      } else if (
        !this.grounded &&
        this.coyoteTimer <= 0 &&
        this.helicopterAvailable &&
        this.hurtTimer <= 0.1
      ) {
        this.activateHelicopter(particles, sound);
      } else {
        this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
      }
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Two-stage speed curve
    const maxHoldTime = PHYSICS.SPRINT_DELAY_SECONDS + PHYSICS.SPRINT_RAMP_SECONDS;
    if (this.hurtTimer > 0.1 || this.crouching || moveDir === 0) {
      this.runHoldTimer = Math.max(0, this.runHoldTimer - PHYSICS.SPRINT_DECAY_RATE * dt);
      if (moveDir === 0 && Math.abs(this.vx) < 20) {
        this.lastRunDir = 0;
      }
    } else if (moveDir !== this.lastRunDir && this.lastRunDir !== 0) {
      this.runHoldTimer = 0;
      this.lastRunDir = moveDir;
    } else {
      this.lastRunDir = moveDir;
      if (this.grounded && this.hitWall === 0) {
        this.runHoldTimer = Math.min(maxHoldTime, this.runHoldTimer + dt);
      }
    }

    if (this.hitWall !== 0) {
      this.runHoldTimer = 0;
    }

    const rawSprintT = Math.max(
      0,
      Math.min(1, (this.runHoldTimer - PHYSICS.SPRINT_DELAY_SECONDS) / PHYSICS.SPRINT_RAMP_SECONDS)
    );
    this.sprintFactor = rawSprintT * rawSprintT * (3 - 2 * rawSprintT);
    const currentRunCap =
      PHYSICS.BASE_MAX_RUN_SPEED +
      (PHYSICS.SPRINT_MAX_SPEED - PHYSICS.BASE_MAX_RUN_SPEED) * this.sprintFactor;
    const topSpeed =
      this.boostTimer > 0
        ? PHYSICS.BOOST_MAX_SPEED
        : this.isHelicoptering
          ? Math.max(HELICOPTER_CONFIG.GLIDE_MAX_SPEED, currentRunCap)
          : currentRunCap;

    if (this.hurtTimer <= 0.1) {
      if (this.crouching) {
        const decel = PHYSICS.CROUCH_FRICTION * dt;
        if (Math.abs(this.vx) <= decel) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * decel;
      } else if (moveDir !== 0) {
        const reversing = this.vx !== 0 && Math.sign(this.vx) !== moveDir;
        const accel = this.grounded
          ? reversing
            ? PHYSICS.GROUND_SKID_DECEL
            : PHYSICS.GROUND_ACCEL
          : this.isHelicoptering
            ? HELICOPTER_CONFIG.GLIDE_AIR_ACCEL
            : PHYSICS.AIR_ACCEL;

        if (reversing && this.grounded && Math.abs(this.vx) > 190) {
          this.skidDustTimer -= dt;
          if (this.skidDustTimer <= 0) {
            this.skidDustTimer = 0.055;
            particles.emitDust(this.centerX, this.y + this.h - 2, -moveDir, 2);
          }
        }

        if (Math.sign(this.vx) === moveDir && Math.abs(this.vx) > topSpeed) {
          const decay = this.boostTimer > 0 ? 280 : 640;
          this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx) - topSpeed, decay * dt);
        } else {
          this.vx += moveDir * accel * dt;
          if (Math.abs(this.vx) > topSpeed) {
            this.vx = Math.sign(this.vx) * topSpeed;
          }
        }
      } else {
        const airStop = this.isHelicoptering ? PHYSICS.AIR_DECEL * 1.35 : PHYSICS.AIR_DECEL;
        const decel = (this.grounded ? PHYSICS.GROUND_DECEL : airStop) * dt;
        if (Math.abs(this.vx) <= decel) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Slope momentum influence
    if (this.grounded && this.onSlope && !this.crouching) {
      const slopePush = this.slopeGrad * PHYSICS.SLOPE_DOWN_ACCEL * dt;
      if (Math.abs(this.vx) > 45) {
        const movingDownhill = Math.sign(this.vx) === Math.sign(this.slopeGrad);
        this.vx += movingDownhill
          ? slopePush
          : -Math.sign(this.vx) * Math.abs(this.slopeGrad) * PHYSICS.SLOPE_UP_DRAG * dt;
        const slopeCap = Math.max(topSpeed, PHYSICS.SPRINT_MAX_SPEED * 1.12);
        this.vx = Math.max(-slopeCap, Math.min(slopeCap, this.vx));
      }
    }

    // Execute buffered primary ground jump
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.setCrouching(false);
      this.vy = PHYSICS.JUMP_VELOCITY;
      this.grounded = false;
      this.onSlope = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashX = 0.8;
      this.squashY = 1.22;
      particles.emitDust(this.centerX, this.y + this.h, -Math.sign(this.vx) || 0, 5);
      sound.playJump();
    }

    // Update active Helicopter Ears glide
    if (this.isHelicoptering) {
      if (!input.jump || this.helicopterTimer <= 0 || this.hurtTimer > 0.1 || this.hitCeiling) {
        this.isHelicoptering = false;
      } else {
        this.helicopterTimer = Math.max(0, this.helicopterTimer - dt);
        this.helicopterSpinPhase += HELICOPTER_CONFIG.SPIN_SPEED * dt;

        this.helicopterParticleTimer -= dt;
        if (this.helicopterParticleTimer <= 0) {
          this.helicopterParticleTimer = 0.055;
          particles.emitHelicopterSwirl(this.centerX, this.y - 4, false);
        }

        this.helicopterWhirTimer -= dt;
        if (this.helicopterWhirTimer <= 0) {
          this.helicopterWhirTimer = 0.08;
          sound.playHelicopterWhir(this.helicopterWhirTick++);
        }
      }
    }

    if (!this.isHelicoptering && !input.jump && this.vy < -240 && this.boostTimer <= 0) {
      this.vy *= Math.pow(PHYSICS.JUMP_CUT_MULTIPLIER, dt * 15);
    }

    if (this.isHelicoptering) {
      const hGrav =
        this.vy < -40 ? HELICOPTER_CONFIG.LIFT_GRAVITY : HELICOPTER_CONFIG.GLIDE_GRAVITY;
      this.vy = Math.min(HELICOPTER_CONFIG.GLIDE_MAX_FALL_SPEED, this.vy + hGrav * dt);
    } else {
      const grav =
        this.vy > 0 ? PHYSICS.GRAVITY * PHYSICS.FALL_GRAVITY_MULTIPLIER : PHYSICS.GRAVITY;
      this.vy = Math.min(PHYSICS.MAX_FALL_SPEED, this.vy + grav * dt);
    }

    // Move & resolve terrain, uphill/downhill slopes, conveyors, and bridges
    const wasGrounded = this.grounded;
    const preVy = this.vy;
    moveAndCollide(this, level, dt, this.dropBridgeTimer > 0);

    if (!wasGrounded && this.grounded) {
      this.helicopterAvailable = true;
      this.isHelicoptering = false;
      if (preVy > 220) {
        this.squashX = 1.2;
        this.squashY = 0.82;
        particles.emitDust(this.centerX, this.y + this.h, 0, 5);
      }
    }

    const sqSmooth = 1 - Math.exp(-14 * dt);
    this.squashX += (1 - this.squashX) * sqSmooth;
    this.squashY += (1 - this.squashY) * sqSmooth;

    if (this.grounded && Math.abs(this.vx) > 20 && !this.crouching) {
      this.runCycle += (Math.abs(this.vx) / 36) * dt;
    } else if (this.grounded) {
      this.runCycle = 0;
    }

    if (Math.abs(this.vx) >= PHYSICS.SPRINT_MAX_SPEED * 0.9 || this.boostTimer > 0) {
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.055;
        particles.emitAfterimage(
          this.centerX,
          this.centerY,
          this.facing,
          this.boostTimer > 0 ? '#38f8ff' : '#35ff8d'
        );
      }
    }

    if (touchesHazard(level, this.x, this.y, this.w, this.h)) {
      this.takeDamage(1, this.centerX + this.facing * 20, particles, sound, onCameraShake);
    }

    if (input.fire && this.fireCooldown <= 0 && this.hurtTimer <= 0.15) {
      firedProjectiles.push(...this.fireCurrentWeapon(particles, sound, onCameraShake));
    }

    this.updateHeadbands(dt);
    return firedProjectiles;
  }

  private activateHelicopter(particles: ParticleSystem, sound: SoundEngine): void {
    this.setCrouching(false);
    this.helicopterAvailable = false;
    this.isHelicoptering = true;
    this.helicopterTimer = HELICOPTER_CONFIG.MAX_GLIDE_DURATION;
    this.helicopterSpinPhase = 0;
    this.helicopterWhirTimer = 0.06;
    this.helicopterWhirTick = 0;
    this.helicopterParticleTimer = 0.02;
    this.vy = HELICOPTER_CONFIG.LIFT_VELOCITY;
    this.squashX = 0.85;
    this.squashY = 1.18;
    particles.emitHelicopterSwirl(this.centerX, this.y - 4, true);
    sound.playHelicopterStart();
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
    this.attachedVine = null;
    this.setCrouching(false);
    if (vx !== null) this.vx = vx;
    this.vy = vy;
    this.grounded = false;
    this.onSlope = false;
    this.coyoteTimer = 0;
    this.helicopterAvailable = true;
    this.isHelicoptering = false;
    this.helicopterTimer = 0;
    this.boostTimer = Math.max(this.boostTimer, boostDuration);
    this.squashX = 0.74;
    this.squashY = 1.28;
  }

  takeDamage(
    amount: number,
    sourceX: number,
    particles: ParticleSystem,
    sound: SoundEngine,
    onCameraShake: (intensity: number, duration?: number) => void
  ): boolean {
    if (this.invulnTimer > 0 || this.dead || this.activeTube) return false;

    const knockDir = this.centerX < sourceX ? -1 : 1;
    this.isHelicoptering = false;
    this.attachedVine = null;

    if (this.shieldHits > 0) {
      this.shieldHits--;
      this.invulnTimer = 0.9;
      this.vx = knockDir * PHYSICS.KNOCKBACK_VX * 0.7;
      this.vy = PHYSICS.KNOCKBACK_VY * 0.65;
      this.grounded = false;
      this.runHoldTimer = 0;
      sound.playHurt(true);
      particles.emitRing(this.centerX, this.centerY, '#ffd84d', 68, 0.32);
      particles.emitSparks(this.centerX, this.centerY, 14, '#ffeb7a', 120, 320, 180);
      particles.addFloatingText(
        this.centerX,
        this.y - 12,
        this.shieldHits > 0 ? 'SHIELD!' : 'SHIELD BREAK',
        '#ffe766',
        1.05
      );
      onCameraShake(4.5, 0.16);
      return true;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = PHYSICS.INVULN_DURATION;
    this.hurtTimer = 0.28;
    this.runHoldTimer = 0;
    this.vx = knockDir * PHYSICS.KNOCKBACK_VX;
    this.vy = PHYSICS.KNOCKBACK_VY;
    this.grounded = false;
    this.setCrouching(false);
    sound.playHurt(false);
    particles.emitSparks(this.centerX, this.centerY, 16, '#ff4568', 110, 290, 420);
    onCameraShake(7, 0.22);

    if (this.hp <= 0) {
      this.dead = true;
    }
    return true;
  }

  getMuzzlePosition(): { x: number; y: number; dirX: number; dirY: number } {
    if (this.aimingUp && !this.attachedVine) {
      return {
        x: this.centerX + this.facing * 5,
        y: this.y - 8,
        dirX: 0,
        dirY: -1,
      };
    }
    return {
      x: this.centerX + this.facing * 26,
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
        onCameraShake(3, 0.12);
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

  private initHeadbands(): void {
    this.headbandUpper = [];
    this.headbandLower = [];
    const anchor = this.getHeadbandAnchor();
    for (let i = 0; i < 6; i++) {
      this.headbandUpper.push({ x: anchor.x - this.facing * i * 6, y: anchor.y - i * 1.1 });
      this.headbandLower.push({ x: anchor.x - this.facing * i * 5.2, y: anchor.y + 2 + i * 1.2 });
    }
  }

  private getHeadbandAnchor(): Vec2 {
    return {
      x: this.centerX - this.facing * 7,
      y: this.crouching ? this.y + 4 : this.y + 8,
    };
  }

  private updateHeadbands(dt: number): void {
    const anchor = this.getHeadbandAnchor();
    if (this.headbandUpper.length === 0 || this.headbandLower.length === 0) {
      this.initHeadbands();
      return;
    }

    this.stepRibbon(this.headbandUpper, anchor.x, anchor.y - 1, 6.2, 1.0, 0, dt);
    this.stepRibbon(this.headbandLower, anchor.x, anchor.y + 2.5, 5.4, 1.35, 2.1, dt);
  }

  private stepRibbon(
    nodes: Vec2[],
    ax: number,
    ay: number,
    segLen: number,
    freqScale: number,
    phaseOffset: number,
    dt: number
  ): void {
    nodes[0].x = ax;
    nodes[0].y = ay;

    const windX = -this.facing * (95 + Math.abs(this.vx) * 0.55);
    const downDraft = this.isHelicoptering ? 78 : 20 + phaseOffset * 6;
    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const cur = nodes[i];
      const wave =
        Math.sin(this.animTime * 15 * freqScale - i * 1.15 + phaseOffset) *
        (22 + Math.abs(this.vx) * 0.09);
      cur.x += windX * dt;
      cur.y += (wave + downDraft) * dt;

      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      cur.x = prev.x + (dx / dist) * segLen;
      cur.y = prev.y + (dy / dist) * segLen;
    }
  }
}
