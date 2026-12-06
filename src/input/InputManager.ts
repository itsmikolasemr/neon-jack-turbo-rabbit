import type { InputSnapshot } from '../core/types';

export interface TouchControlsDom {
  dpadZone: HTMLElement;
  dpadKnob: HTMLElement;
  dpadArrows: {
    left: HTMLElement;
    right: HTMLElement;
    up: HTMLElement;
    down: HTMLElement;
  };
  btnJump: HTMLElement;
  btnFire: HTMLElement;
  btnSwitch: HTMLElement;
}

/**
 * Zero-latency multi-touch + keyboard input manager.
 * Tracks individual touch/pointer IDs independently so the player can run, aim,
 * jump, rapid-fire, and switch weapons simultaneously on iOS Safari.
 */
export class InputManager {
  private keys = new Set<string>();
  private jumpEdgeQueued = false;
  private switchEdgeQueued = false;
  private pauseEdgeQueued = false;
  private weaponSlotQueued: number | null = null;

  // Multi-touch state
  private dpadPointerId: number | null = null;
  private touchDir = { left: false, right: false, up: false, down: false };
  private jumpPointers = new Set<number>();
  private firePointers = new Set<number>();
  private dom: TouchControlsDom | null = null;
  private onFirstGesture: (() => void) | null = null;

  constructor(onFirstGesture?: () => void) {
    this.onFirstGesture = onFirstGesture ?? null;
    this.bindKeyboard();
  }

  bindTouchControls(dom: TouchControlsDom): void {
    this.dom = dom;
    this.bindDpad(dom.dpadZone);
    this.bindActionButton(dom.btnJump, 'jump');
    this.bindActionButton(dom.btnFire, 'fire');
    this.bindSwitchButton(dom.btnSwitch);
  }

  clearTransient(): void {
    this.jumpEdgeQueued = false;
    this.switchEdgeQueued = false;
    this.pauseEdgeQueued = false;
    this.weaponSlotQueued = null;
  }

  resetAll(): void {
    this.keys.clear();
    this.dpadPointerId = null;
    this.touchDir = { left: false, right: false, up: false, down: false };
    this.jumpPointers.clear();
    this.firePointers.clear();
    this.clearTransient();
    this.updateDpadVisual(0, 0);
    this.dom?.btnJump.classList.remove('active');
    this.dom?.btnFire.classList.remove('active');
  }

  poll(): InputSnapshot {
    const left =
      this.touchDir.left ||
      this.keys.has('ArrowLeft') ||
      this.keys.has('KeyA');
    const right =
      this.touchDir.right ||
      this.keys.has('ArrowRight') ||
      this.keys.has('KeyD');
    const up =
      this.touchDir.up ||
      this.keys.has('ArrowUp') ||
      this.keys.has('KeyW');
    const down =
      this.touchDir.down ||
      this.keys.has('ArrowDown') ||
      this.keys.has('KeyS');
    const jump =
      this.jumpPointers.size > 0 ||
      this.keys.has('Space') ||
      this.keys.has('KeyZ') ||
      this.keys.has('KeyK');
    const fire =
      this.firePointers.size > 0 ||
      this.keys.has('KeyX') ||
      this.keys.has('KeyJ') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('ControlLeft');

    const snapshot: InputSnapshot = {
      left,
      right,
      up,
      down,
      jump,
      jumpPressed: this.jumpEdgeQueued,
      fire,
      switchWeaponPressed: this.switchEdgeQueued,
      pausePressed: this.pauseEdgeQueued,
      weaponSlotPressed: this.weaponSlotQueued,
    };

    this.clearTransient();
    return snapshot;
  }

  private notifyGesture(): void {
    if (this.onFirstGesture) {
      this.onFirstGesture();
    }
  }

  private bindKeyboard(): void {
    const gameCodes = new Set([
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Space',
      'KeyA',
      'KeyD',
      'KeyW',
      'KeyS',
      'KeyZ',
      'KeyX',
      'KeyJ',
      'KeyK',
      'KeyQ',
      'KeyE',
      'KeyC',
      'ShiftLeft',
      'ShiftRight',
      'ControlLeft',
      'Digit1',
      'Digit2',
      'Digit3',
      'Digit4',
      'Escape',
      'KeyP',
    ]);

    window.addEventListener('keydown', (e) => {
      this.notifyGesture();
      if (gameCodes.has(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyK') {
          this.jumpEdgeQueued = true;
        }
        if (e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'KeyC' || e.code === 'Tab') {
          this.switchEdgeQueued = true;
        }
        if (e.code === 'Escape' || e.code === 'KeyP') {
          this.pauseEdgeQueued = true;
        }
        if (e.code === 'Digit1') this.weaponSlotQueued = 0;
        if (e.code === 'Digit2') this.weaponSlotQueued = 1;
        if (e.code === 'Digit3') this.weaponSlotQueued = 2;
        if (e.code === 'Digit4') this.weaponSlotQueued = 3;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.resetAll();
    });
  }

  private bindDpad(zone: HTMLElement): void {
    const updateFromPoint = (clientX: number, clientY: number) => {
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const maxR = rect.width * 0.36;
      const dist = Math.hypot(dx, dy);
      const deadZone = rect.width * 0.11;

      if (dist < deadZone) {
        this.touchDir = { left: false, right: false, up: false, down: false };
        this.updateDpadVisual(0, 0);
        return;
      }

      const nx = dx / dist;
      const ny = dy / dist;

      // Generous horizontal cone for fast platforming, plus clean up/down aim & crouch
      this.touchDir.left = nx < -0.34;
      this.touchDir.right = nx > 0.34;
      this.touchDir.up = ny < -0.52;
      this.touchDir.down = ny > 0.52;

      const clamped = Math.min(dist, maxR);
      this.updateDpadVisual(nx * clamped, ny * clamped);
    };

    const releaseDpad = (pointerId: number) => {
      if (this.dpadPointerId !== pointerId) return;
      this.dpadPointerId = null;
      this.touchDir = { left: false, right: false, up: false, down: false };
      this.updateDpadVisual(0, 0);
    };

    zone.addEventListener(
      'pointerdown',
      (e) => {
        e.preventDefault();
        this.notifyGesture();
        if (this.dpadPointerId !== null) return;
        this.dpadPointerId = e.pointerId;
        try {
          zone.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic events
        }
        updateFromPoint(e.clientX, e.clientY);
      },
      { passive: false }
    );

    zone.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerId !== this.dpadPointerId) return;
        e.preventDefault();
        updateFromPoint(e.clientX, e.clientY);
      },
      { passive: false }
    );

    zone.addEventListener('pointerup', (e) => releaseDpad(e.pointerId));
    zone.addEventListener('pointercancel', (e) => releaseDpad(e.pointerId));
  }

  private updateDpadVisual(ox: number, oy: number): void {
    if (!this.dom) return;
    this.dom.dpadKnob.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
    this.dom.dpadArrows.left.classList.toggle('lit', this.touchDir.left);
    this.dom.dpadArrows.right.classList.toggle('lit', this.touchDir.right);
    this.dom.dpadArrows.up.classList.toggle('lit', this.touchDir.up);
    this.dom.dpadArrows.down.classList.toggle('lit', this.touchDir.down);
  }

  private bindActionButton(btn: HTMLElement, kind: 'jump' | 'fire'): void {
    const set = kind === 'jump' ? this.jumpPointers : this.firePointers;

    const release = (pointerId: number) => {
      if (!set.has(pointerId)) return;
      set.delete(pointerId);
      if (set.size === 0) btn.classList.remove('active');
    };

    btn.addEventListener(
      'pointerdown',
      (e) => {
        e.preventDefault();
        this.notifyGesture();
        if (kind === 'jump' && set.size === 0) {
          this.jumpEdgeQueued = true;
        }
        set.add(e.pointerId);
        btn.classList.add('active');
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic events
        }
      },
      { passive: false }
    );

    btn.addEventListener('pointerup', (e) => release(e.pointerId));
    btn.addEventListener('pointercancel', (e) => release(e.pointerId));
  }

  private bindSwitchButton(btn: HTMLElement): void {
    btn.addEventListener(
      'pointerdown',
      (e) => {
        e.preventDefault();
        this.notifyGesture();
        this.switchEdgeQueued = true;
        btn.classList.add('active');
      },
      { passive: false }
    );
    const clear = () => btn.classList.remove('active');
    btn.addEventListener('pointerup', clear);
    btn.addEventListener('pointercancel', clear);
    btn.addEventListener('pointerleave', clear);
  }
}
