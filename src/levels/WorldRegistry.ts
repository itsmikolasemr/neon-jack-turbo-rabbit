import { WorldThemeId } from './LevelTypes';
import type { WorldInfo } from './LevelTypes';

export const WORLDS: readonly WorldInfo[] = [
  {
    id: WorldThemeId.CRYSTAL_JUNGLE,
    index: 1,
    title: 'Crystal Jungle',
    subtitle: 'Lush alien greenery, glowing turquoise spires & turbo slopes',
    inspiration: 'Diamondus',
    accentColor: '#24f0c8',
    secondaryColor: '#12c970',
    unlocked: true,
    levels: [
      { id: 'w1-l1', title: 'Act 1: Emerald Velocity', unlocked: true },
      { id: 'w1-l2', title: 'Act 2: Crystal Caverns', unlocked: false },
    ],
  },
  {
    id: WorldThemeId.NEON_METRO,
    index: 2,
    title: 'Neon Metro',
    subtitle: 'Electric sci-fi skyline, transport tubes & cyber-turtles',
    inspiration: 'Tubelectric',
    accentColor: '#3ecbff',
    secondaryColor: '#ffbf2b',
    unlocked: false,
    levels: [
      { id: 'w2-l1', title: 'Act 1: Hyperloop Rush', unlocked: false },
      { id: 'w2-l2', title: 'Act 2: Reactor Spire', unlocked: false },
    ],
  },
  {
    id: WorldThemeId.GOTHIC_KEEP,
    index: 3,
    title: 'Gothic Keep',
    subtitle: 'Torch-lit stone citadel, moving platforms & knight-turtles',
    inspiration: 'Medivo',
    accentColor: '#ff7b3b',
    secondaryColor: '#e23d5a',
    unlocked: false,
    levels: [
      { id: 'w3-l1', title: 'Act 1: Ember Ramparts', unlocked: false },
      { id: 'w3-l2', title: 'Act 2: Iron Throne Boss', unlocked: false },
    ],
  },
  {
    id: WorldThemeId.CARROT_KINGDOM,
    index: 4,
    title: 'Carrot Kingdom',
    subtitle: 'Oversized flora, bouncy mushrooms & skyward exploration',
    inspiration: 'Carrotus',
    accentColor: '#ff962e',
    secondaryColor: '#45eb82',
    unlocked: false,
    levels: [
      { id: 'w4-l1', title: 'Act 1: Canopy Bounce', unlocked: false },
      { id: 'w4-l2', title: 'Act 2: Mad Scientist Showdown', unlocked: false },
    ],
  },
];
