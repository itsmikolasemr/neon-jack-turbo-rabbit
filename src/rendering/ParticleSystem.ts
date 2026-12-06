export const ParticleKind = {
  SPARK: 'spark',
  CIRCLE: 'circle',
  FLAME: 'flame',
  RING: 'ring',
  SHARD: 'shard',
  SMOKE: 'smoke',
  AFTERIMAGE: 'afterimage',
} as const;
export type ParticleKind = (typeof ParticleKind)[keyof typeof ParticleKind];

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  gravity: number;
  drag: number;
  additive: boolean;
  rotation: number;
  vRot: number;
  facing?: 1 | -1;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface DynamicLight {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  particles: Particle[] = [];
  texts: FloatingText[] = [];
  lights: DynamicLight[] = [];

  clear(): void {
    this.particles.length = 0;
    this.texts.length = 0;
    this.lights.length = 0;
  }

  addLight(x: number, y: number, radius: number, color: string, life = 0.14, alpha = 0.65): void {
    if (this.lights.length > 48) this.lights.shift();
    this.lights.push({ x, y, radius, color, alpha, life, maxLife: life });
  }

  addFloatingText(x: number, y: number, text: string, color = '#ffffff', scale = 1): void {
    this.texts.push({
      x,
      y,
      vy: -56,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
      scale,
    });
  }

  emitSparks(
    x: number,
    y: number,
    count: number,
    color: string,
    speedMin = 90,
    speedMax = 280,
    gravity = 520
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this.push({
        kind: ParticleKind.SPARK,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 2.5,
        endSize: 0.4,
        life: 0.22 + Math.random() * 0.24,
        maxLife: 0.46,
        color,
        alpha: 1,
        gravity,
        drag: 0.94,
        additive: true,
        rotation: ang,
        vRot: 0,
      });
    }
  }

  emitDust(x: number, y: number, dirX: number, count = 4): void {
    for (let i = 0; i < count; i++) {
      this.push({
        kind: ParticleKind.SMOKE,
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 4,
        vx: dirX * (30 + Math.random() * 65) + (Math.random() - 0.5) * 40,
        vy: -20 - Math.random() * 50,
        size: 5 + Math.random() * 5,
        endSize: 13,
        life: 0.26 + Math.random() * 0.16,
        maxLife: 0.42,
        color: '#a8efe3',
        alpha: 0.42,
        gravity: -35,
        drag: 0.92,
        additive: false,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3,
      });
    }
  }

  emitMuzzleFlash(x: number, y: number, color: string): void {
    this.addLight(x, y, 72, color, 0.09, 0.6);
    this.push({
      kind: ParticleKind.RING,
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6,
      endSize: 22,
      life: 0.09,
      maxLife: 0.09,
      color,
      alpha: 0.9,
      gravity: 0,
      drag: 1,
      additive: true,
      rotation: 0,
      vRot: 0,
    });
    this.emitSparks(x, y, 4, color, 60, 180, 120);
  }

  emitExplosion(x: number, y: number, big = false, primaryColor = '#ff7b29'): void {
    const count = big ? 28 : 16;
    this.addLight(x, y, big ? 175 : 120, primaryColor, big ? 0.28 : 0.2, 0.85);

    this.push({
      kind: ParticleKind.RING,
      x,
      y,
      vx: 0,
      vy: 0,
      size: 10,
      endSize: big ? 84 : 52,
      life: big ? 0.28 : 0.2,
      maxLife: big ? 0.28 : 0.2,
      color: '#fff1a8',
      alpha: 0.95,
      gravity: 0,
      drag: 1,
      additive: true,
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (big ? 110 : 75) + Math.random() * (big ? 280 : 190);
      const isShard = i % 3 === 0;
      this.push({
        kind: isShard ? ParticleKind.SHARD : ParticleKind.FLAME,
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (isShard ? 70 : 20),
        size: isShard ? 5 + Math.random() * 4 : (big ? 14 : 10) + Math.random() * 8,
        endSize: isShard ? 2 : 2,
        life: (big ? 0.38 : 0.28) + Math.random() * 0.24,
        maxLife: 0.62,
        color: isShard ? '#5ef59b' : i % 2 === 0 ? primaryColor : '#ffe97d',
        alpha: 1,
        gravity: isShard ? 720 : -60,
        drag: isShard ? 0.98 : 0.92,
        additive: !isShard,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
      });
    }
  }

  emitRing(x: number, y: number, color: string, endSize = 48, life = 0.28): void {
    this.push({
      kind: ParticleKind.RING,
      x,
      y,
      vx: 0,
      vy: 0,
      size: 8,
      endSize,
      life,
      maxLife: life,
      color,
      alpha: 0.9,
      gravity: 0,
      drag: 1,
      additive: true,
      rotation: 0,
      vRot: 0,
    });
  }

  emitFlameTrail(x: number, y: number, vx: number, vy: number, color: string): void {
    this.push({
      kind: ParticleKind.FLAME,
      x,
      y,
      vx: vx * 0.2 + (Math.random() - 0.5) * 45,
      vy: vy * 0.2 + (Math.random() - 0.5) * 45 - 20,
      size: 9 + Math.random() * 5,
      endSize: 2,
      life: 0.16 + Math.random() * 0.08,
      maxLife: 0.24,
      color,
      alpha: 0.85,
      gravity: -80,
      drag: 0.91,
      additive: true,
      rotation: 0,
      vRot: 0,
    });
  }

  emitAfterimage(x: number, y: number, facing: 1 | -1, color = '#2bff9a'): void {
    this.push({
      kind: ParticleKind.AFTERIMAGE,
      x,
      y,
      vx: 0,
      vy: 0,
      size: 1,
      endSize: 1,
      life: 0.14,
      maxLife: 0.14,
      color,
      alpha: 0.42,
      gravity: 0,
      drag: 1,
      additive: true,
      rotation: 0,
      vRot: 0,
      facing,
    });
  }

  /** Swirling emerald/cyan wind wisps & sparkles drifting below Helicopter Ears */
  emitHelicopterSwirl(x: number, y: number, burst = false): void {
    const count = burst ? 10 : 2;
    for (let i = 0; i < count; i++) {
      const side = (i % 2 === 0 ? 1 : -1) * (burst ? 1 : Math.random() > 0.5 ? 1 : -1);
      const spreadX = (Math.random() - 0.5) * (burst ? 34 : 26);
      this.push({
        kind: i % 2 === 0 ? ParticleKind.SPARK : ParticleKind.CIRCLE,
        x: x + spreadX,
        y: y + (Math.random() - 0.5) * 6,
        vx: side * (35 + Math.random() * 55),
        vy: 55 + Math.random() * 75,
        size: burst ? 3.5 + Math.random() * 2 : 2.2 + Math.random() * 2,
        endSize: 0.4,
        life: 0.24 + Math.random() * 0.16,
        maxLife: 0.4,
        color: i % 2 === 0 ? '#9affdf' : '#42f8ff',
        alpha: 0.85,
        gravity: 90,
        drag: 0.92,
        additive: true,
        rotation: 0,
        vRot: 0,
      });
    }
    if (burst) {
      this.emitRing(x, y, '#6dffcf', 38, 0.2);
    }
  }

  /** Flying wood splinters or glowing crystal shards when breaking Crates / Crystal Monitors */
  emitCrateShatter(x: number, y: number, isCrystal: boolean): void {
    this.addLight(x, y, isCrystal ? 110 : 70, isCrystal ? '#48f8ff' : '#ffb85c', 0.18, 0.7);
    this.emitRing(x, y, isCrystal ? '#66ffff' : '#ffd27d', isCrystal ? 52 : 40, 0.24);
    const colors = isCrystal
      ? ['#42f8ff', '#a8ffff', '#14b8cc', '#5effb0']
      : ['#d98b3c', '#a85f24', '#f2bd6b', '#49e0d6'];

    for (let i = 0; i < 16; i++) {
      const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8 + (Math.random() - 0.5) * 0.8;
      const spd = 95 + Math.random() * 220;
      this.push({
        kind: ParticleKind.SHARD,
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 4.5 + Math.random() * 4.5,
        endSize: 1.5,
        life: 0.35 + Math.random() * 0.26,
        maxLife: 0.61,
        color: colors[i % colors.length],
        alpha: 1,
        gravity: 780,
        drag: 0.98,
        additive: isCrystal && i % 2 === 0,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 16,
      });
    }
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.94, dt * 60);
    }

    for (let i = this.lights.length - 1; i >= 0; i--) {
      const l = this.lights[i];
      l.life -= dt;
      if (l.life <= 0) {
        this.lights.splice(i, 1);
      }
    }
  }

  private push(p: Particle): void {
    if (this.particles.length > 360) {
      this.particles.shift();
    }
    this.particles.push(p);
  }
}
