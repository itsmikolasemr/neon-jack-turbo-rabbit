import type { LevelData } from './LevelTypes';
import { LEVEL_PLAY_ORDER } from './WorldRegistry';
import { createWorld1Level1 } from './world1_level1';
import { createWorld2Level1 } from './world2_level1';
import { createWorld3Level1 } from './world3_level1';
import { createWorld4Level1 } from './world4_level1';

export function loadLevelById(levelId: string): LevelData {
  switch (levelId) {
    case 'w2-l1':
      return createWorld2Level1();
    case 'w3-l1':
      return createWorld3Level1();
    case 'w4-l1':
      return createWorld4Level1();
    case 'w1-l1':
    default:
      return createWorld1Level1();
  }
}

export function getNextLevelId(currentLevelId: string): string | null {
  const idx = LEVEL_PLAY_ORDER.indexOf(currentLevelId);
  if (idx < 0 || idx >= LEVEL_PLAY_ORDER.length - 1) return null;
  return LEVEL_PLAY_ORDER[idx + 1];
}
