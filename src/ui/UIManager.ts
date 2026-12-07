import { WEAPONS } from '../core/constants';
import { GameScreen } from '../core/types';
import type { BestRecord, HudState, StageClearSummary, WeaponId } from '../core/types';
import { WORLDS } from '../levels/WorldRegistry';
import type { TouchControlsDom } from '../input/InputManager';

export interface UIActions {
  onPlayNow: () => void;
  onSelectLevel: (levelId: string) => void;
  onNextLevel: () => void;
  onOpenLevelSelect: () => void;
  onReturnTitle: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onCycleWeapon: () => void;
  onToggleMute: () => boolean;
  onToggleMusic: () => boolean;
  getBestRecord: (levelId: string) => BestRecord | null;
}

export class UIManager {
  private actions: UIActions;
  private hudEl: HTMLElement;
  private touchLayerEl: HTMLElement;
  private titleEl: HTMLElement;
  private levelSelectEl: HTMLElement;
  private pauseEl: HTMLElement;
  private stageClearEl: HTMLElement;
  private gameOverEl: HTMLElement;
  private worldGridEl: HTMLElement;

  // HUD elements
  private hudCarrotsEl: HTMLElement;
  private hudBadgesEl: HTMLElement;
  private hudWeaponPillEl: HTMLElement;
  private hudWeaponNameEl: HTMLElement;
  private hudWeaponAmmoEl: HTMLElement;
  private hudWeaponDotEl: HTMLElement;
  private hudScoreEl: HTMLElement;
  private hudGemsEl: HTMLElement;
  private hudTimerEl: HTMLElement;
  private hudMuteBtn: HTMLButtonElement;
  private switchBtnBadgeEl: HTMLElement;

  private touchVisible = true;
  private lastWeapon: WeaponId | null = null;
  private lastHp = -1;
  private lastShield = -1;
  private lastBird = false;

  constructor(actions: UIActions) {
    this.actions = actions;

    this.hudEl = must('game-hud');
    this.touchLayerEl = must('touch-controls');
    this.titleEl = must('screen-title');
    this.levelSelectEl = must('screen-level-select');
    this.pauseEl = must('screen-pause');
    this.stageClearEl = must('screen-stage-clear');
    this.gameOverEl = must('screen-game-over');
    this.worldGridEl = must('world-grid');

    this.hudCarrotsEl = must('hud-carrots');
    this.hudBadgesEl = must('hud-badges');
    this.hudWeaponPillEl = must('hud-weapon-pill');
    this.hudWeaponNameEl = must('hud-weapon-name');
    this.hudWeaponAmmoEl = must('hud-weapon-ammo');
    this.hudWeaponDotEl = must('hud-weapon-dot');
    this.hudScoreEl = must('hud-score');
    this.hudGemsEl = must('hud-gems');
    this.hudTimerEl = must('hud-timer');
    this.hudMuteBtn = must('btn-hud-mute') as HTMLButtonElement;
    this.switchBtnBadgeEl = must('btn-switch-weapon-tag');

    this.bindButtons();
  }

  getTouchDom(): TouchControlsDom {
    return {
      dpadZone: must('touch-dpad-zone'),
      dpadKnob: must('touch-dpad-knob'),
      dpadArrows: {
        left: must('dpad-left'),
        right: must('dpad-right'),
        up: must('dpad-up'),
        down: must('dpad-down'),
      },
      btnJump: must('btn-touch-jump'),
      btnFire: must('btn-touch-fire'),
      btnSwitch: must('btn-touch-switch'),
    };
  }

  setScreen(screen: GameScreen): void {
    const show = (el: HTMLElement, visible: boolean) => el.classList.toggle('hidden', !visible);

    show(this.titleEl, screen === GameScreen.TITLE);
    show(this.levelSelectEl, screen === GameScreen.LEVEL_SELECT);
    show(this.pauseEl, screen === GameScreen.PAUSED);
    show(this.stageClearEl, screen === GameScreen.STAGE_CLEAR);
    show(this.gameOverEl, screen === GameScreen.GAME_OVER);

    const inGame =
      screen === GameScreen.PLAYING ||
      screen === GameScreen.PAUSED ||
      screen === GameScreen.STAGE_CLEAR;
    show(this.hudEl, inGame);
    show(this.touchLayerEl, screen === GameScreen.PLAYING && this.touchVisible);

    if (screen === GameScreen.LEVEL_SELECT) {
      this.renderWorldCards();
    }
  }

  updateHud(hud: HudState): void {
    if (hud.hp !== this.lastHp) {
      this.lastHp = hud.hp;
      let html = '';
      for (let i = 0; i < hud.maxHp; i++) {
        const filled = i < hud.hp;
        html += `<span class="carrot-slot ${filled ? 'filled' : 'empty'}" aria-hidden="true">${CARROT_SVG}</span>`;
      }
      this.hudCarrotsEl.innerHTML = html;
    }

    if (hud.shieldHits !== this.lastShield || hud.hasBird !== this.lastBird) {
      this.lastShield = hud.shieldHits;
      this.lastBird = hud.hasBird;
      const parts: string[] = [];
      if (hud.shieldHits > 0) {
        parts.push(`<span class="status-chip chip-shield">SHIELD x${hud.shieldHits}</span>`);
      }
      if (hud.hasBird) {
        parts.push(`<span class="status-chip chip-bird">BIRDY</span>`);
      }
      this.hudBadgesEl.innerHTML = parts.join('');
    }

    const spec = WEAPONS[hud.weapon];
    if (hud.weapon !== this.lastWeapon) {
      this.lastWeapon = hud.weapon;
      this.hudWeaponNameEl.textContent = spec.shortName;
      this.hudWeaponDotEl.style.backgroundColor = spec.color;
      this.hudWeaponDotEl.style.boxShadow = `0 0 10px ${spec.color}`;
      this.hudWeaponPillEl.style.setProperty('--weapon-accent', spec.color);
      this.switchBtnBadgeEl.textContent = spec.shortName;
      this.switchBtnBadgeEl.style.color = spec.color;
    }
    this.hudWeaponAmmoEl.textContent = spec.unlimited ? '∞' : String(hud.ammo[hud.weapon]);

    this.hudScoreEl.textContent = String(hud.score).padStart(6, '0');
    this.hudGemsEl.textContent = `${hud.gems}/${hud.totalGems}`;
    this.hudTimerEl.textContent = formatTime(hud.elapsedTime);
  }

  showStageClear(summary: StageClearSummary, hasNextWorld: boolean): void {
    must('clear-level-subtitle').textContent = `${summary.worldTitle} · ${summary.levelTitle}`;
    must('clear-rank').textContent = summary.rank;
    must('clear-rank').dataset.rank = summary.rank;
    must('clear-base-score').textContent = summary.baseScore.toLocaleString();
    must('clear-gems').textContent = `${summary.gemsCollected}/${summary.totalGems} (+${summary.gemBonus})`;
    must('clear-time').textContent = `${formatTime(summary.timeSeconds)} (+${summary.timeBonus})`;
    must('clear-health').textContent = `${summary.hpRemaining} HP (+${summary.healthBonus})`;
    must('clear-total-score').textContent = summary.totalScore.toLocaleString();
    const nextBtn = document.getElementById('btn-clear-next');
    if (nextBtn) nextBtn.classList.toggle('hidden', !hasNextWorld);
  }

  showGameOver(score: number, gems: number, timeSeconds: number): void {
    must('gameover-score').textContent = score.toLocaleString();
    must('gameover-gems').textContent = String(gems);
    must('gameover-time').textContent = formatTime(timeSeconds);
  }

  private renderWorldCards(): void {
    this.worldGridEl.innerHTML = '';
    for (const world of WORLDS) {
      const card = document.createElement('article');
      card.className = `world-card ${world.unlocked ? 'unlocked' : 'locked'}`;
      card.style.setProperty('--world-accent', world.accentColor);
      card.style.setProperty('--world-secondary', world.secondaryColor);

      const levelButtonsHtml = world.levels
        .map((lvl) => {
          const rec = this.actions.getBestRecord(lvl.id);
          const recBadge = rec
            ? `<span class="level-record">BEST ${rec.score.toLocaleString()} · RANK ${rec.rank}</span>`
            : '';
          if (lvl.unlocked) {
            return `
              <button class="level-play-btn" data-level-id="${lvl.id}" id="btn-level-${lvl.id}">
                <span class="level-btn-title">${lvl.title}</span>
                ${recBadge || '<span class="level-record">PLAYABLE NOW</span>'}
              </button>
            `;
          }
          return `
            <div class="level-locked-row">
              <span>${lvl.title}</span>
              <span class="phase-tag">PHASE 2</span>
            </div>
          `;
        })
        .join('');

      card.innerHTML = `
        <div class="world-card-head">
          <div>
            <div class="world-index">WORLD ${world.index} · ${world.inspiration.toUpperCase()}</div>
            <h3 class="world-title">${world.title}</h3>
          </div>
          <span class="world-badge ${world.unlocked ? 'live' : ''}">
            ${world.unlocked ? 'READY' : 'LOCKED'}
          </span>
        </div>
        <p class="world-desc">${world.subtitle}</p>
        <div class="world-levels">${levelButtonsHtml}</div>
      `;

      this.worldGridEl.appendChild(card);
    }

    this.worldGridEl.querySelectorAll<HTMLButtonElement>('[data-level-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.levelId;
        if (id) this.actions.onSelectLevel(id);
      });
    });
  }

  private bindButtons(): void {
    must('btn-title-play').addEventListener('click', () => this.actions.onPlayNow());
    must('btn-title-levels').addEventListener('click', () => this.actions.onOpenLevelSelect());
    must('btn-levels-back').addEventListener('click', () => this.actions.onReturnTitle());

    must('btn-hud-pause').addEventListener('click', () => this.actions.onTogglePause());
    this.hudWeaponPillEl.addEventListener('click', () => this.actions.onCycleWeapon());

    this.hudMuteBtn.addEventListener('click', () => {
      const muted = this.actions.onToggleMute();
      this.hudMuteBtn.textContent = muted ? 'MUTE' : 'SFX';
      this.hudMuteBtn.classList.toggle('is-muted', muted);
    });

    // Pause menu buttons
    must('btn-pause-resume').addEventListener('click', () => this.actions.onTogglePause());
    must('btn-pause-restart').addEventListener('click', () => this.actions.onRestart());
    must('btn-pause-levels').addEventListener('click', () => this.actions.onOpenLevelSelect());
    must('btn-pause-title').addEventListener('click', () => this.actions.onReturnTitle());

    const musicBtn = must('btn-pause-music') as HTMLButtonElement;
    musicBtn.addEventListener('click', () => {
      const on = this.actions.onToggleMusic();
      musicBtn.textContent = `Music: ${on ? 'ON' : 'OFF'}`;
    });

    const touchBtn = must('btn-pause-touch') as HTMLButtonElement;
    touchBtn.addEventListener('click', () => {
      this.touchVisible = !this.touchVisible;
      touchBtn.textContent = `Touch Controls: ${this.touchVisible ? 'ON' : 'OFF'}`;
    });

    // Stage Clear buttons
    document.getElementById('btn-clear-next')?.addEventListener('click', () => {
      this.actions.onNextLevel();
    });
    must('btn-clear-replay').addEventListener('click', () => this.actions.onRestart());
    must('btn-clear-levels').addEventListener('click', () => this.actions.onOpenLevelSelect());

    // Game Over buttons
    must('btn-gameover-retry').addEventListener('click', () => this.actions.onRestart());
    must('btn-gameover-levels').addEventListener('click', () => this.actions.onOpenLevelSelect());

    // Landscape orientation dismiss fallback (for narrow preview panes)
    const dismissRotate = document.getElementById('btn-rotate-dismiss');
    dismissRotate?.addEventListener('click', () => {
      document.getElementById('rotate-overlay')?.classList.add('dismissed');
    });
  }
}

function must(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required UI element #${id}`);
  return el;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const CARROT_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none">
  <path d="M14.5 4.5C15.5 2.5 18 2 19.5 2.5C19 4.5 18 6 16.5 6.5" stroke="#36f58c" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M12.5 5.2C12 3.2 13 1.8 14.5 1.5C15 3 15 4.8 14 6" stroke="#6affad" stroke-width="2" stroke-linecap="round"/>
  <path d="M11 7.2C12.7 5.6 15.6 5.9 17 7.4C18.4 8.9 18.2 11.7 16.4 13.5L8.2 21.3C7.2 22.2 5.6 21.8 5.2 20.5L4.5 18.2C4.2 17.2 4.5 16.1 5.3 15.4L11 7.2Z" fill="currentColor"/>
</svg>`;
