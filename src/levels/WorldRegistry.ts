import { WorldThemeId } from './LevelTypes';
import type { WorldInfo } from './LevelTypes';

export const WORLDS: readonly WorldInfo[] = [
  {
    id: WorldThemeId.CRYSTAL_JUNGLE,
    index: 1,
    title: 'Crystal Jungle',
    subtitle: 'Turquoise crystals, waterfalls, hanging vines & magic warp hats',
    inspiration: 'Diamondus',
    accentColor: '#24f0c8',
    secondaryColor: '#12c970',
    unlocked: true,
    levels: [{ id: 'w1-l1', title: 'Act 1: Emerald Velocity', unlocked: true }],
  },
  {
    id: WorldThemeId.NEON_METRO,
    index: 2,
    title: 'Neon Metro',
    subtitle: 'Electric skyline, transparent speed-tubes, conveyors & cyber-turtles',
    inspiration: 'Tubelectric',
    accentColor: '#3ecbff',
    secondaryColor: '#ffbf2b',
    unlocked: true,
    levels: [{ id: 'w2-l1', title: 'Act 1: Hyperloop Rush', unlocked: true }],
  },
  {
    id: WorldThemeId.GOTHIC_KEEP,
    index: 3,
    title: 'Gothic Keep',
    subtitle: 'Moonlit castle, flickering torches, secret towers & knight-turtles',
    inspiration: 'Medivo',
    accentColor: '#ff7b3b',
    secondaryColor: '#e23d5a',
    unlocked: true,
    levels: [{ id: 'w3-l1', title: 'Act 1: Ember Ramparts', unlocked: true }],
  },
  {
    id: WorldThemeId.CARROT_KINGDOM,
    index: 4,
    title: 'Carrot Kingdom',
    subtitle: 'Oversized flora, giant bouncy mushrooms & sky vine climbs',
    inspiration: 'Carrotus',
    accentColor: '#ff962e',
    secondaryColor: '#45eb82',
    unlocked: true,
    levels: [{ id: 'w4-l1', title: 'Act 1: Canopy Bounce', unlocked: true }],
  },
];

export const LEVEL_PLAY_ORDER: readonly string[] = ['w1-l1', 'w2-l1', 'w3-l1', 'w4-l1'];
