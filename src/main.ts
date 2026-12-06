import './style.css';
import { GameEngine } from './core/GameEngine';
import { UIManager } from './ui/UIManager';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  let engine: GameEngine | null = null;

  const ui = new UIManager({
    onPlayNow: () => engine?.startLevel('w1-l1'),
    onSelectLevel: (levelId) => engine?.startLevel(levelId),
    onOpenLevelSelect: () => engine?.openLevelSelect(),
    onReturnTitle: () => engine?.returnToTitle(),
    onTogglePause: () => engine?.togglePause(),
    onRestart: () => engine?.restartLevel(),
    onCycleWeapon: () => engine?.cycleWeaponFromHud(),
    onToggleMute: () => engine?.sound.toggleMute() ?? false,
    onToggleMusic: () => {
      if (!engine) return true;
      const next = !engine.sound.isMusicEnabled();
      engine.sound.setMusicEnabled(next);
      return next;
    },
    getBestRecord: (levelId) => engine?.getBestRecord(levelId) ?? null,
  });

  engine = new GameEngine(canvas, {
    onScreenChange: (screen) => ui.setScreen(screen),
    onHudUpdate: (hud) => ui.updateHud(hud),
    onStageClear: (summary) => ui.showStageClear(summary),
    onGameOver: (score, gems, time) => ui.showGameOver(score, gems, time),
  });

  engine.input.bindTouchControls(ui.getTouchDom());
  engine.start();

  // Attempt native landscape screen orientation lock when running installed fullscreen PWA
  const orient = screen.orientation as ScreenOrientation & {
    lock?: (orientation: string) => Promise<void>;
  };
  if (orient?.lock) {
    window.addEventListener(
      'pointerdown',
      () => {
        orient.lock?.('landscape').catch(() => {});
      },
      { once: true }
    );
  }

  // Register Service Worker for offline-ready iOS/PWA installation
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

bootstrap();
