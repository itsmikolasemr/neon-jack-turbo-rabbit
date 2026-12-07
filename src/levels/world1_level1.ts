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

export function createWorld1Level1(): LevelData {
  // 224 main level tiles + sealed Secret Magic Hat Crystal Gem Vault at x=226..244!
  const b = new LevelGridBuilder(246, 26);

  // =========================================================================
  // ZONE 1: EMERALD AWAKENING, SMOOTH UPHILL/DOWNHILL SLOPES & CANOPY HAT
  // =========================================================================
  b.fillGround(0, 11, 16);
  for (let y = 0; y < 16; y++) b.set(0, y, TileType.SOLID_DIRT);
  b.crystalSpire(2, 15);
  b.waterfall(8, 10, 5, 15);

  // Smooth gentle downhill slope (x = 12..17, y = 16 -> 19)
  b.gentleSlopeDown(12, 16, 3);
  b.fillGround(18, 34, 19);
  b.crystalSpire(31, 18);

  // Multi-tier wooden bridges + HIGH HELICOPTER CANOPY PERCH with Magic Top Hat!
  b.bridge(18, 20, 17);
  b.bridge(21, 28, 15);
  b.bridge(30, 36, 11);

  // Gentle uphill slope back up to Zone 2 entry (x = 35..38, y = 19 -> 17)
  b.gentleSlopeUp(35, 19, 2);

  // =========================================================================
  // ZONE 2: WATERFALL TEMPLE, INTERACTIVE SWINGING VINES & HIDDEN ALCOVE
  // =========================================================================
  b.fillGround(39, 45, 17);
  b.waterfall(47, 51, 4, 19);
  b.waterfall(61, 65, 4, 19);

  // High Canopy Route linked with Interactive Vines!
  b.bridge(44, 53, 10);
  b.bridge(58, 67, 9);
  b.bridge(72, 79, 11);

  // High Helicopter Sky-Islands
  b.solidPlatform(48, 52, 6, true);
  b.solidPlatform(61, 65, 5, true);

  // Low Crystal Valley Route (45° downhill slope + hidden foliage alcove!)
  b.steepSlopeDown(46, 17, 3);
  b.fillGround(49, 68, 20);
  b.spikes(55, 56, 19);
  b.bridge(53, 58, 17);
  b.crystalSpire(63, 19);

  b.fillGround(71, 74, 18);
  b.fillGround(76, 79, 17);
  b.fillGround(80, 90, 16);
  b.crystalSpire(81, 15);

  // =========================================================================
  // ZONE 3: CHECKPOINT 1, TURBO CANYON & RUIN BALCONY
  // =========================================================================
  b.steepSlopeDown(91, 16, 4);
  b.fillGround(95, 103, 20);

  b.fillGround(104, 113, 22, true);
  for (let x = 104; x <= 113; x++) {
    if (x !== 108 && x !== 109) b.set(x, 21, TileType.SPIKES);
  }
  b.bridge(107, 110, 19);
  b.bridge(106, 111, 10);

  b.fillGround(114, 132, 17);
  b.crystalSpire(115, 16);
  b.bridge(114, 116, 15);
  b.solidPlatform(117, 126, 13, true);
  b.bridge(120, 128, 9);

  // =========================================================================
  // ZONE 4: ANCIENT TEMPLE SPIRES, VINE SWING & CHECKPOINT 2
  // =========================================================================
  b.fillGround(133, 148, 17);
  b.waterfall(139, 143, 4, 16);
  b.steepSlopeDown(149, 17, 2);
  b.fillGround(151, 164, 19);

  b.solidPlatform(138, 145, 11, true);
  b.bridge(150, 156, 10);
  b.bridge(158, 164, 12);
  b.solidPlatform(148, 153, 6, true);
  b.solidPlatform(153, 160, 15, true);

  b.fillGround(165, 173, 14);
  b.crystalSpire(166, 13);

  // =========================================================================
  // ZONE 5: VELOCITY FINALE & GOAL TEMPLE PEDESTAL
  // =========================================================================
  b.steepSlopeDown(174, 14, 6);
  b.fillGround(180, 190, 20);
  b.steepSlopeUp(191, 20, 2);
  b.fillGround(193, 209, 18);

  b.bridge(196, 205, 14);
  b.bridge(198, 204, 10);

  b.steepSlopeUp(210, 18, 2);
  b.fillGround(212, 222, 16, true);
  b.waterfall(212, 213, 4, 15);
  b.waterfall(218, 220, 4, 15);
  b.crystalSpire(213, 15);
  b.crystalSpire(218, 15);
  for (let y = 0; y < 26; y++) b.set(223, y, TileType.SOLID_CRYSTAL);

  // =========================================================================
  // SECRET MAGIC HAT CRYSTAL GEM VAULT (x = 226..244, y = 10..20)
  // =========================================================================
  b.secretVault(226, 244, 20, 10);
  b.bridge(230, 240, 16);

  // =========================================================================
  // INTERACTIVE PROPS (VINES, MAGIC TOP HATS, SPRINGS, BOOST PADS, CHECKPOINTS, GOAL)
  // =========================================================================
  const props: PropSpawn[] = [
    // Interactive Jungle Vines (grab, climb up/down, swing, and jump off!)
    { kind: PropKind.VINE, tx: 29, ty: 10, lengthTiles: 4.5 },
    { kind: PropKind.VINE, tx: 55, ty: 6, lengthTiles: 5.0 },
    { kind: PropKind.VINE, tx: 69, ty: 6, lengthTiles: 5.0 },
    { kind: PropKind.VINE, tx: 147, ty: 6, lengthTiles: 5.2 },

    // Iconic Purple & Gold Magic Top Hats!
    // Hat #1 on Zone 1 Helicopter Canopy -> Warps to Secret Crystal Gem Vault!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 35,
      ty: 10,
      targetTx: 229,
      targetTy: 18,
      warpLabel: 'CRYSTAL VAULT!',
    },
    // Return Hat inside Secret Vault -> Warps cleanly back to Zone 2 Canopy!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 241,
      ty: 19,
      targetTx: 47,
      targetTy: 8,
      warpLabel: 'CANOPY RETURN!',
    },
    // Hat #2 in Zone 4 Sky Perch -> High shortcut toward Checkpoint 2!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 152,
      ty: 5,
      targetTx: 166,
      targetTy: 12,
      warpLabel: 'TEMPLE WARP!',
    },

    { kind: PropKind.SPRING_UP, tx: 42, ty: 16 },
    { kind: PropKind.SPRING_DIAG_RIGHT, tx: 67, ty: 19 },
    { kind: PropKind.CHECKPOINT, tx: 84, ty: 15, id: 'cp-1' },
    { kind: PropKind.BOOST_RIGHT, tx: 97, ty: 19 },
    { kind: PropKind.SPRING_DIAG_RIGHT, tx: 102, ty: 19 },
    { kind: PropKind.SPRING_UP, tx: 108, ty: 18 },
    { kind: PropKind.SPRING_UP, tx: 136, ty: 16 },
    { kind: PropKind.SPRING_UP, tx: 162, ty: 18 },
    { kind: PropKind.CHECKPOINT, tx: 167, ty: 13, id: 'cp-2' },
    { kind: PropKind.BOOST_RIGHT, tx: 181, ty: 19 },
    { kind: PropKind.BOOST_RIGHT, tx: 187, ty: 19 },
    { kind: PropKind.GOAL_SIGN, tx: 216, ty: 15, id: 'goal-w1-l1' },
  ];

  // =========================================================================
  // DESTRUCTIBLE ICON CRATES (NO TEXT LABELS — VISUAL EMBLEMS ONLY!)
  // =========================================================================
  const destructibles: DestructibleSpawn[] = [
    { kind: DestructibleKind.CRATE, tx: 10, ty: 15, reward: PickupKind.GEM },
    { kind: DestructibleKind.MONITOR, tx: 25, ty: 14, reward: PickupKind.AMMO_BOUNCER },
    { kind: DestructibleKind.MONITOR, tx: 32, ty: 10, reward: PickupKind.SHIELD },
    { kind: DestructibleKind.CRATE, tx: 50, ty: 19, reward: PickupKind.GOLDEN_CARROT },
    { kind: DestructibleKind.MONITOR, tx: 63, ty: 4, reward: PickupKind.GEM },
    { kind: DestructibleKind.CRATE, tx: 65, ty: 19, reward: PickupKind.AMMO_RF },
    { kind: DestructibleKind.MONITOR, tx: 121, ty: 12, reward: PickupKind.SHIELD },
    { kind: DestructibleKind.CRATE, tx: 129, ty: 16, reward: PickupKind.CARROT },
    { kind: DestructibleKind.MONITOR, tx: 141, ty: 10, reward: PickupKind.AMMO_TOASTER },
    { kind: DestructibleKind.MONITOR, tx: 149, ty: 5, reward: PickupKind.GOLDEN_CARROT },
    { kind: DestructibleKind.CRATE, tx: 159, ty: 18, reward: PickupKind.GEM },
    { kind: DestructibleKind.CRATE, tx: 189, ty: 19, reward: PickupKind.CARROT },
    { kind: DestructibleKind.MONITOR, tx: 201, ty: 9, reward: PickupKind.GOLDEN_CARROT },
    // Secret Crystal Vault bonus crates!
    { kind: DestructibleKind.MONITOR, tx: 235, ty: 15, reward: PickupKind.SHIELD },
  ];

  const decor: DecorSpawn[] = [
    { kind: DecorKind.MOSSY_PILLAR, tx: 1, ty: 15, heightTiles: 3.4 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 5, ty: 15, variant: 0 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 6, ty: 15, scale: 1.05 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 19, ty: 18, variant: 1 },
    { kind: DecorKind.HANGING_VINE, tx: 22, ty: 15, heightTiles: 2.3 },
    { kind: DecorKind.HANGING_VINE, tx: 27, ty: 15, heightTiles: 2.6 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 29, ty: 18, heightTiles: 3.2 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 34, ty: 10, scale: 0.85 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 34, ty: 18, variant: 0 },

    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 40, ty: 16, scale: 1.1 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 44, ty: 16, variant: 1 },
    { kind: DecorKind.HANGING_VINE, tx: 45, ty: 10, heightTiles: 3.0 },
    { kind: DecorKind.HANGING_VINE, tx: 59, ty: 9, heightTiles: 3.1 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 49, ty: 5, scale: 0.9 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 60, ty: 19, heightTiles: 2.8 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 62, ty: 19, variant: 0 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 82, ty: 15, heightTiles: 3.6 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 88, ty: 15, variant: 1 },
    { kind: DecorKind.FOLIAGE_MASK, tx: 49, ty: 18, widthTiles: 3, heightTiles: 2 },

    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 96, ty: 19, scale: 1.15 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 100, ty: 19, variant: 0 },
    { kind: DecorKind.HANGING_VINE, tx: 107, ty: 10, heightTiles: 2.7 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 117, ty: 16, heightTiles: 3.0 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 118, ty: 12, scale: 0.95 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 125, ty: 12, scale: 0.95 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 131, ty: 16, variant: 1 },

    { kind: DecorKind.MOSSY_PILLAR, tx: 134, ty: 16, heightTiles: 3.5 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 139, ty: 10, scale: 1.0 },
    { kind: DecorKind.HANGING_VINE, tx: 151, ty: 10, heightTiles: 2.6 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 153, ty: 18, scale: 1.05 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 165, ty: 13, heightTiles: 3.2 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 171, ty: 13, variant: 0 },
    { kind: DecorKind.FOLIAGE_MASK, tx: 158, ty: 17, widthTiles: 3, heightTiles: 2 },

    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 184, ty: 19, scale: 1.2 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 186, ty: 19, variant: 1 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 194, ty: 17, heightTiles: 3.6 },
    { kind: DecorKind.HANGING_VINE, tx: 197, ty: 14, heightTiles: 2.3 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 207, ty: 17, variant: 0 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 213, ty: 15, heightTiles: 4.0 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 219, ty: 15, heightTiles: 4.0 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 214, ty: 15, scale: 1.25 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 220, ty: 15, scale: 1.25 },

    // Secret Vault decor
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 228, ty: 19, scale: 1.15 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 242, ty: 19, scale: 1.15 },
  ];

  const enemies: EnemySpawn[] = [
    { kind: EnemyKind.GRUNT, tx: 26, ty: 18, patrolMinTx: 20, patrolMaxTx: 32, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 58, ty: 6, patrolMinTx: 52, patrolMaxTx: 66, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 53, ty: 19, patrolMinTx: 51, patrolMaxTx: 54, facing: 1 },
    { kind: EnemyKind.GRUNT, tx: 61, ty: 19, patrolMinTx: 58, patrolMaxTx: 66, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 120, ty: 16, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 127, ty: 16, patrolMinTx: 122, patrolMaxTx: 131, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 123, ty: 8, patrolMinTx: 117, patrolMaxTx: 128, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 141, ty: 16, patrolMinTx: 138, patrolMaxTx: 147, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 144, ty: 10, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 153, ty: 7, patrolMinTx: 147, patrolMaxTx: 161, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 156, ty: 18, patrolMinTx: 151, patrolMaxTx: 158, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 197, ty: 17, patrolMinTx: 194, patrolMaxTx: 202, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 201, ty: 11, patrolMinTx: 195, patrolMaxTx: 207, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 206, ty: 17, facing: -1 },
  ];

  const pickups: PickupSpawn[] = [
    { kind: PickupKind.GEM, tx: 12, ty: 15 },
    { kind: PickupKind.GEM, tx: 14, ty: 16 },
    { kind: PickupKind.GEM, tx: 16, ty: 17 },
    { kind: PickupKind.GEM, tx: 18, ty: 18 },
    { kind: PickupKind.AMMO_BOUNCER, tx: 22, ty: 14 },
    { kind: PickupKind.COIN, tx: 27, ty: 14 },
    { kind: PickupKind.GEM, tx: 31, ty: 10 },
    { kind: PickupKind.AMMO_TOASTER, tx: 33, ty: 18 },

    { kind: PickupKind.GEM, tx: 46, ty: 9 },
    { kind: PickupKind.GEM, tx: 50, ty: 5 },
    { kind: PickupKind.GEM, tx: 55, ty: 8 },
    { kind: PickupKind.BIRD_CAGE, tx: 62, ty: 8 },
    { kind: PickupKind.GEM, tx: 66, ty: 8 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 75, ty: 10 },
    { kind: PickupKind.CARROT, tx: 53, ty: 16 },
    { kind: PickupKind.AMMO_RF, tx: 56, ty: 16 },
    { kind: PickupKind.GEM, tx: 72, ty: 17 },
    { kind: PickupKind.GEM, tx: 77, ty: 16 },

    { kind: PickupKind.CARROT, tx: 87, ty: 15 },
    { kind: PickupKind.GEM, tx: 92, ty: 15 },
    { kind: PickupKind.GEM, tx: 94, ty: 17 },
    { kind: PickupKind.GEM, tx: 104, ty: 15 },
    { kind: PickupKind.GEM, tx: 107, ty: 9 },
    { kind: PickupKind.GEM, tx: 109, ty: 9 },
    { kind: PickupKind.GEM, tx: 112, ty: 14 },
    { kind: PickupKind.AMMO_BOUNCER, tx: 124, ty: 12 },
    { kind: PickupKind.GEM, tx: 122, ty: 8 },
    { kind: PickupKind.GEM, tx: 125, ty: 8 },

    { kind: PickupKind.GEM, tx: 142, ty: 10 },
    { kind: PickupKind.GEM, tx: 151, ty: 9 },
    { kind: PickupKind.GEM, tx: 154, ty: 9 },
    { kind: PickupKind.CARROT, tx: 156, ty: 14 },
    { kind: PickupKind.GEM, tx: 160, ty: 18 },
    { kind: PickupKind.CARROT, tx: 169, ty: 13 },
    { kind: PickupKind.AMMO_RF, tx: 171, ty: 13 },

    { kind: PickupKind.GEM, tx: 175, ty: 13 },
    { kind: PickupKind.GEM, tx: 177, ty: 15 },
    { kind: PickupKind.GEM, tx: 179, ty: 17 },
    { kind: PickupKind.GEM, tx: 183, ty: 19 },
    { kind: PickupKind.GEM, tx: 185, ty: 19 },
    { kind: PickupKind.GEM, tx: 198, ty: 13 },
    { kind: PickupKind.GEM, tx: 202, ty: 13 },
    { kind: PickupKind.GEM, tx: 199, ty: 9 },
    { kind: PickupKind.GEM, tx: 203, ty: 9 },

    // Secret Magic Hat Crystal Gem Vault treasure trove!
    { kind: PickupKind.GEM, tx: 231, ty: 19 },
    { kind: PickupKind.GEM, tx: 233, ty: 19 },
    { kind: PickupKind.GEM, tx: 235, ty: 19 },
    { kind: PickupKind.GEM, tx: 237, ty: 19 },
    { kind: PickupKind.GEM, tx: 239, ty: 19 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 232, ty: 15 },
    { kind: PickupKind.AMMO_RF, tx: 238, ty: 15 },
  ];

  return {
    id: 'w1-l1',
    worldIndex: 1,
    levelIndex: 1,
    worldTitle: 'World 1: Crystal Jungle',
    levelTitle: 'Act 1 — Emerald Velocity',
    theme: WorldThemeId.CRYSTAL_JUNGLE,
    width: b.width,
    height: b.height,
    parTime: 75,
    spawn: { tx: 3, ty: 14 },
    tiles: b.tiles,
    enemies,
    pickups,
    props,
    decor,
    destructibles,
  };
}
