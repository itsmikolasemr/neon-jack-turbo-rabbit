import {
  DecorKind,
  DestructibleKind,
  EnemyKind,
  PickupKind,
  PropKind,
  TileType,
  WorldThemeId,
} from './LevelTypes';
import type {
  DecorSpawn,
  DestructibleSpawn,
  EnemySpawn,
  LevelData,
  PickupSpawn,
  PropSpawn,
} from './LevelTypes';
import { LevelGridBuilder } from './levelBuilder';

/**
 * WORLD 4: CARROT KINGDOM (Carrotus-inspired)
 * Vibrant oversized botanical wonderland featuring Giant Bouncy Mushrooms (organic springboards),
 * floating sky islands, vertical vine-climbing sections, and the Royal Golden Carrot Treasury!
 */
export function createWorld4Level1(): LevelData {
  const b = new LevelGridBuilder(236, 26);

  // =========================================================================
  // ZONE 1: SUNLIT MEADOW & FIRST MUSHROOM BOUNCE (x = 0..42)
  // =========================================================================
  b.fillGround(0, 14, 18);
  for (let y = 0; y < 18; y++) b.set(0, y, TileType.SOLID_DIRT);

  b.gentleSlopeDown(15, 18, 2);
  b.fillGround(19, 36, 20);
  // Floating canopy leaf islands reached via Giant Bouncy Mushroom!
  b.bridge(24, 32, 13);
  b.solidPlatform(34, 41, 10, true);

  b.gentleSlopeUp(37, 20, 2);
  b.fillGround(41, 50, 18);

  // =========================================================================
  // ZONE 2: FLOATING ISLAND ARCHIPELAGO & BOUNCY MUSHROOM CHAIN (x = 51..98)
  // =========================================================================
  b.fillGround(51, 92, 22, true);
  b.spikes(55, 62, 21);
  b.spikes(72, 80, 21);

  // Floating sky islands linked by Giant Bouncy Mushrooms!
  b.solidPlatform(52, 59, 15);
  b.solidPlatform(63, 71, 12);
  b.solidPlatform(75, 83, 14);
  b.solidPlatform(85, 92, 10, true); // High sky garden holding Magic Hat!
  b.bridge(64, 70, 19); // Lower safety deck with rescue mushroom

  b.fillGround(93, 108, 17);

  // =========================================================================
  // ZONE 3: CHECKPOINT 1 & VERTICAL VINE-CLIMBING TOWER (x = 109..156)
  // =========================================================================
  b.fillGround(109, 132, 20);
  b.steepSlopeDown(106, 17, 3);
  // Multi-tier floating leaf balconies scaled via Vertical Vines!
  b.bridge(112, 120, 15);
  b.bridge(122, 130, 11);
  b.solidPlatform(113, 121, 7, true); // Towering vine-summit garden!
  b.bridge(133, 142, 10);
  b.bridge(144, 152, 13);

  // Lower meadow route so you can climb or explore freely!
  b.fillGround(133, 154, 19);
  b.waterfall(140, 144, 6, 18);

  // =========================================================================
  // ZONE 4: CHECKPOINT 2, ROLLING CARROT HILLS & ROYAL PEDESTAL (x = 155..210)
  // =========================================================================
  b.fillGround(155, 166, 16);
  b.steepSlopeDown(167, 16, 4);
  b.fillGround(171, 192, 20);
  b.bridge(175, 186, 14);
  b.bridge(179, 188, 9);

  b.steepSlopeUp(193, 20, 4);
  b.fillGround(197, 210, 16, true);
  b.waterfall(198, 200, 4, 15);
  b.waterfall(206, 208, 4, 15);
  for (let y = 0; y < 26; y++) b.set(211, y, TileType.SOLID_CRYSTAL);

  // =========================================================================
  // SECRET MAGIC HAT ROYAL GOLDEN CARROT TREASURY (x = 214..234)
  // =========================================================================
  b.secretVault(214, 234, 19, 10);
  b.bridge(218, 230, 15);

  const props: PropSpawn[] = [
    // Giant Organic Bouncy Mushrooms!
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 22, ty: 19, bounceVy: -1080 },
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 46, ty: 17, bounceVy: -1060 },
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 56, ty: 14, bounceVy: -1020 },
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 67, ty: 18, bounceVy: -1160 },
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 79, ty: 13, bounceVy: -1060 },
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 148, ty: 18, bounceVy: -1120 },
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 174, ty: 19, bounceVy: -1120 },
    { kind: PropKind.BOUNCY_MUSHROOM, tx: 188, ty: 19, bounceVy: -1120 },

    // Vertical Vine-Climbing Tower!
    { kind: PropKind.VINE, tx: 116, ty: 13, lengthTiles: 5.5 },
    { kind: PropKind.VINE, tx: 126, ty: 8, lengthTiles: 6.0 },
    { kind: PropKind.VINE, tx: 118, ty: 4, lengthTiles: 5.5 },
    { kind: PropKind.VINE, tx: 137, ty: 6, lengthTiles: 5.0 },

    // Magic Top Hat on Zone 2 High Sky Garden -> Royal Carrot Treasury!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 90,
      ty: 9,
      targetTx: 217,
      targetTy: 17,
      warpLabel: 'CARROT VAULT!',
    },
    // Return Hat -> Warps cleanly to Checkpoint 1!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 231,
      ty: 18,
      targetTx: 99,
      targetTy: 15,
      warpLabel: 'MEADOW RETURN!',
    },

    { kind: PropKind.CHECKPOINT, tx: 99, ty: 16, id: 'w4-cp1' },
    { kind: PropKind.CHECKPOINT, tx: 160, ty: 15, id: 'w4-cp2' },
    { kind: PropKind.BOOST_RIGHT, tx: 181, ty: 19 },
    { kind: PropKind.GOAL_SIGN, tx: 204, ty: 15, id: 'goal-w4-l1' },
  ];

  const destructibles: DestructibleSpawn[] = [
    { kind: DestructibleKind.CRATE, tx: 11, ty: 17, reward: PickupKind.GEM },
    { kind: DestructibleKind.MONITOR, tx: 28, ty: 12, reward: PickupKind.AMMO_BOUNCER },
    { kind: DestructibleKind.CRATE, tx: 38, ty: 9, reward: PickupKind.GOLDEN_CARROT },
    { kind: DestructibleKind.MONITOR, tx: 67, ty: 11, reward: PickupKind.SHIELD },
    { kind: DestructibleKind.CRATE, tx: 116, ty: 6, reward: PickupKind.AMMO_RF },
    { kind: DestructibleKind.MONITOR, tx: 137, ty: 9, reward: PickupKind.AMMO_TOASTER },
    { kind: DestructibleKind.CRATE, tx: 182, ty: 13, reward: PickupKind.CARROT },
    { kind: DestructibleKind.MONITOR, tx: 224, ty: 14, reward: PickupKind.GOLDEN_CARROT },
  ];

  const decor: DecorSpawn[] = [
    { kind: DecorKind.GIANT_FLORA, tx: 4, ty: 17, scale: 1.25, variant: 0 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 8, ty: 17, variant: 1 },
    { kind: DecorKind.GIANT_FLORA, tx: 30, ty: 19, scale: 1.3, variant: 1 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 43, ty: 17, variant: 0 },
    { kind: DecorKind.GIANT_FLORA, tx: 95, ty: 16, scale: 1.2, variant: 0 },
    { kind: DecorKind.GIANT_FLORA, tx: 112, ty: 19, scale: 1.35, variant: 1 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 135, ty: 18, variant: 0 },
    { kind: DecorKind.GIANT_FLORA, tx: 157, ty: 15, scale: 1.25, variant: 0 },
    { kind: DecorKind.GIANT_FLORA, tx: 178, ty: 19, scale: 1.3, variant: 1 },
    { kind: DecorKind.GIANT_FLORA, tx: 201, ty: 15, scale: 1.4, variant: 0 },
    { kind: DecorKind.GIANT_FLORA, tx: 207, ty: 15, scale: 1.4, variant: 1 },
  ];

  const enemies: EnemySpawn[] = [
    { kind: EnemyKind.GRUNT, tx: 29, ty: 19, patrolMinTx: 24, patrolMaxTx: 35, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 66, ty: 7, patrolMinTx: 55, patrolMaxTx: 78, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 81, ty: 13, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 122, ty: 19, patrolMinTx: 112, patrolMaxTx: 130, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 132, ty: 6, patrolMinTx: 120, patrolMaxTx: 145, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 142, ty: 18, patrolMinTx: 134, patrolMaxTx: 147, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 183, ty: 19, patrolMinTx: 176, patrolMaxTx: 187, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 184, ty: 7, patrolMinTx: 174, patrolMaxTx: 192, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 191, ty: 19, facing: -1 },
  ];

  const pickups: PickupSpawn[] = [
    { kind: PickupKind.GEM, tx: 16, ty: 18 },
    { kind: PickupKind.GEM, tx: 18, ty: 19 },
    { kind: PickupKind.GEM, tx: 25, ty: 12 },
    { kind: PickupKind.GEM, tx: 31, ty: 12 },
    { kind: PickupKind.AMMO_BOUNCER, tx: 36, ty: 9 },
    { kind: PickupKind.GEM, tx: 54, ty: 14 },
    { kind: PickupKind.GEM, tx: 64, ty: 11 },
    { kind: PickupKind.BIRD_CAGE, tx: 70, ty: 11 },
    { kind: PickupKind.GEM, tx: 87, ty: 9 },
    { kind: PickupKind.CARROT, tx: 102, ty: 16 },
    { kind: PickupKind.GEM, tx: 114, ty: 14 },
    { kind: PickupKind.GEM, tx: 124, ty: 10 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 119, ty: 6 },
    { kind: PickupKind.GEM, tx: 147, ty: 12 },
    { kind: PickupKind.CARROT, tx: 163, ty: 15 },
    { kind: PickupKind.GEM, tx: 168, ty: 17 },
    { kind: PickupKind.GEM, tx: 170, ty: 19 },
    { kind: PickupKind.AMMO_RF, tx: 178, ty: 13 },
    { kind: PickupKind.GEM, tx: 181, ty: 8 },
    { kind: PickupKind.GEM, tx: 185, ty: 8 },
    { kind: PickupKind.GEM, tx: 194, ty: 17 },
    { kind: PickupKind.GEM, tx: 196, ty: 15 },

    // Royal Golden Carrot Treasury!
    { kind: PickupKind.GOLDEN_CARROT, tx: 220, ty: 18 },
    { kind: PickupKind.GEM, tx: 222, ty: 18 },
    { kind: PickupKind.GEM, tx: 224, ty: 18 },
    { kind: PickupKind.GEM, tx: 226, ty: 18 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 228, ty: 18 },
    { kind: PickupKind.AMMO_RF, tx: 221, ty: 14 },
    { kind: PickupKind.SHIELD, tx: 227, ty: 14 },
  ];

  return {
    id: 'w4-l1',
    worldIndex: 4,
    levelIndex: 1,
    worldTitle: 'World 4: Carrot Kingdom',
    levelTitle: 'Act 1 — Canopy Bounce',
    theme: WorldThemeId.CARROT_KINGDOM,
    width: b.width,
    height: b.height,
    parTime: 78,
    spawn: { tx: 3, ty: 16 },
    tiles: b.tiles,
    enemies,
    pickups,
    props,
    decor,
    destructibles,
  };
}
