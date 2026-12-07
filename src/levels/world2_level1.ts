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
 * WORLD 2: NEON METRO (Tubelectric-inspired)
 * Electric sci-fi megacity featuring transparent glowing Speed-Tubes, animated Conveyor Belts,
 * electric coil hazards, Cyber-Turtles, and a rooftop Magic Hat Cyber Vault!
 */
export function createWorld2Level1(): LevelData {
  const b = new LevelGridBuilder(232, 26);

  // =========================================================================
  // ZONE 1: SKYWAY LAUNCHPAD & FIRST CONVEYOR HIGHWAY (x = 0..42)
  // =========================================================================
  b.fillGround(0, 12, 17);
  for (let y = 0; y < 17; y++) b.set(0, y, TileType.SOLID_DIRT);
  b.crystalSpire(4, 16);

  // Turbo Conveyor Belt Runway pushing Jack forward!
  b.fillGround(13, 28, 17);
  b.conveyor(14, 26, 17, 1);
  b.bridge(18, 25, 13);

  // Smooth downhill steel ramp into Speed-Tube Station #1
  b.gentleSlopeDown(29, 17, 2);
  b.fillGround(33, 42, 19);

  // =========================================================================
  // ZONE 2: HYPERLOOP SPEED-TUBE CANYON & UPPER ROOFTOP (x = 43..90)
  // =========================================================================
  // Electric chasm bridged by Speed-Tube #1 (plus safe lower recovery deck!)
  b.fillGround(43, 60, 22, true);
  b.spikes(45, 51, 21);
  b.spikes(54, 59, 21);
  b.bridge(51, 54, 19);

  // High rooftop deck where Speed-Tube #1 shoots Jack out!
  b.fillGround(61, 84, 14);
  b.conveyor(66, 75, 14, -1); // Reverse conveyor combat zone against Cyber-Turtles!
  b.bridge(68, 76, 10);
  // Magic Top Hat rooftop perch!
  b.solidPlatform(78, 84, 9, true);

  b.steepSlopeDown(85, 14, 3);
  b.fillGround(88, 98, 17);

  // =========================================================================
  // ZONE 3: CHECKPOINT 1 & DUAL CONVEYOR REACTOR (x = 99..148)
  // =========================================================================
  b.fillGround(99, 124, 17);
  b.conveyor(101, 109, 17, 1);
  b.spikes(110, 111, 16);
  b.conveyor(112, 120, 17, 1);
  b.bridge(106, 117, 13);
  b.bridge(110, 119, 9);

  // Uphill cyber ramp leading into Speed-Tube #2!
  b.steepSlopeUp(125, 17, 3);
  b.fillGround(128, 138, 14);

  // Electric gap spanned by Speed-Tube #2 (looping up and over into Zone 4!)
  b.fillGround(139, 155, 22, true);
  b.spikes(141, 146, 21);
  b.spikes(149, 154, 21);
  b.bridge(146, 149, 19);

  // =========================================================================
  // ZONE 4: CHECKPOINT 2, SKYLINE DECK & FINALE EXPRESS (x = 156..206)
  // =========================================================================
  b.fillGround(156, 172, 16);
  b.steepSlopeDown(173, 16, 4);
  b.fillGround(177, 194, 20);
  b.conveyor(179, 191, 20, 1);
  b.bridge(182, 192, 15);

  b.steepSlopeUp(195, 20, 3);
  b.fillGround(198, 208, 17, true);
  for (let y = 0; y < 26; y++) b.set(209, y, TileType.SOLID_CRYSTAL);

  // =========================================================================
  // SECRET MAGIC HAT NEON PENTHOUSE VAULT (x = 212..230)
  // =========================================================================
  b.secretVault(212, 230, 19, 10);
  b.bridge(216, 226, 15);

  const props: PropSpawn[] = [
    // Speed-Tube #1: Curves sky-high across the electric skyline canyon onto the Zone 2 deck!
    {
      kind: PropKind.SPEED_TUBE,
      tx: 40,
      ty: 17,
      tubePath: [
        { x: 40, y: 17 },
        { x: 45, y: 11 },
        { x: 54, y: 8 },
        { x: 60, y: 12 },
        { x: 63, y: 12 },
      ],
    },
    // Canyon rescue spring
    { kind: PropKind.SPRING_UP, tx: 52, ty: 18 },

    // Magic Top Hat on Zone 2 Rooftop -> Warps to Secret Neon Penthouse Vault!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 82,
      ty: 8,
      targetTx: 215,
      targetTy: 17,
      warpLabel: 'NEON VAULT!',
    },
    // Return Hat back to Checkpoint 1!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 227,
      ty: 18,
      targetTx: 93,
      targetTy: 15,
      warpLabel: 'SKYWAY RETURN!',
    },

    { kind: PropKind.CHECKPOINT, tx: 93, ty: 16, id: 'w2-cp1' },
    { kind: PropKind.SPRING_UP, tx: 103, ty: 16 },
    { kind: PropKind.BOOST_RIGHT, tx: 122, ty: 16 },

    // Speed-Tube #2: S-curve electric hyperloop over the reactor abyss!
    {
      kind: PropKind.SPEED_TUBE,
      tx: 136,
      ty: 12,
      tubePath: [
        { x: 136, y: 12 },
        { x: 142, y: 7 },
        { x: 150, y: 7 },
        { x: 156, y: 13 },
        { x: 159, y: 14 },
      ],
    },
    { kind: PropKind.SPRING_UP, tx: 147, ty: 18 },
    { kind: PropKind.CHECKPOINT, tx: 162, ty: 15, id: 'w2-cp2' },
    { kind: PropKind.BOOST_RIGHT, tx: 185, ty: 19 },
    { kind: PropKind.GOAL_SIGN, tx: 204, ty: 16, id: 'goal-w2-l1' },
  ];

  const destructibles: DestructibleSpawn[] = [
    { kind: DestructibleKind.MONITOR, tx: 10, ty: 16, reward: PickupKind.AMMO_BOUNCER },
    { kind: DestructibleKind.MONITOR, tx: 22, ty: 12, reward: PickupKind.GEM },
    { kind: DestructibleKind.CRATE, tx: 37, ty: 18, reward: PickupKind.AMMO_TOASTER },
    { kind: DestructibleKind.MONITOR, tx: 72, ty: 9, reward: PickupKind.SHIELD },
    { kind: DestructibleKind.CRATE, tx: 108, ty: 12, reward: PickupKind.AMMO_RF },
    { kind: DestructibleKind.MONITOR, tx: 115, ty: 8, reward: PickupKind.GOLDEN_CARROT },
    { kind: DestructibleKind.CRATE, tx: 168, ty: 15, reward: PickupKind.CARROT },
    { kind: DestructibleKind.MONITOR, tx: 188, ty: 14, reward: PickupKind.AMMO_RF },
    { kind: DestructibleKind.MONITOR, tx: 221, ty: 14, reward: PickupKind.SHIELD },
  ];

  const decor: DecorSpawn[] = [
    { kind: DecorKind.NEON_PYLON, tx: 2, ty: 16, heightTiles: 3.2 },
    { kind: DecorKind.NEON_PYLON, tx: 13, ty: 16, heightTiles: 2.8 },
    { kind: DecorKind.NEON_PYLON, tx: 34, ty: 18, heightTiles: 3.4 },
    { kind: DecorKind.NEON_PYLON, tx: 64, ty: 13, heightTiles: 3.0 },
    { kind: DecorKind.NEON_PYLON, tx: 90, ty: 16, heightTiles: 3.2 },
    { kind: DecorKind.NEON_PYLON, tx: 130, ty: 13, heightTiles: 3.5 },
    { kind: DecorKind.NEON_PYLON, tx: 160, ty: 15, heightTiles: 3.2 },
    { kind: DecorKind.NEON_PYLON, tx: 200, ty: 16, heightTiles: 4.0 },
    { kind: DecorKind.NEON_PYLON, tx: 207, ty: 16, heightTiles: 4.0 },
  ];

  const enemies: EnemySpawn[] = [
    { kind: EnemyKind.GRUNT, tx: 20, ty: 16, patrolMinTx: 14, patrolMaxTx: 26, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 31, ty: 11, patrolMinTx: 26, patrolMaxTx: 38, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 71, ty: 13, patrolMinTx: 65, patrolMaxTx: 78, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 81, ty: 13, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 109, ty: 7, patrolMinTx: 102, patrolMaxTx: 120, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 118, ty: 16, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 132, ty: 13, patrolMinTx: 128, patrolMaxTx: 135, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 170, ty: 10, patrolMinTx: 163, patrolMaxTx: 178, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 184, ty: 19, patrolMinTx: 179, patrolMaxTx: 192, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 192, ty: 19, facing: -1 },
  ];

  const pickups: PickupSpawn[] = [
    { kind: PickupKind.GEM, tx: 16, ty: 16 },
    { kind: PickupKind.GEM, tx: 19, ty: 16 },
    { kind: PickupKind.GEM, tx: 23, ty: 16 },
    { kind: PickupKind.AMMO_BOUNCER, tx: 20, ty: 12 },
    { kind: PickupKind.GEM, tx: 30, ty: 16 },
    { kind: PickupKind.GEM, tx: 32, ty: 17 },
    { kind: PickupKind.BIRD_CAGE, tx: 79, ty: 8 },
    { kind: PickupKind.GEM, tx: 69, ty: 9 },
    { kind: PickupKind.GEM, tx: 75, ty: 9 },
    { kind: PickupKind.CARROT, tx: 96, ty: 16 },
    { kind: PickupKind.GEM, tx: 104, ty: 16 },
    { kind: PickupKind.GEM, tx: 114, ty: 16 },
    { kind: PickupKind.AMMO_TOASTER, tx: 112, ty: 12 },
    { kind: PickupKind.GEM, tx: 126, ty: 14 },
    { kind: PickupKind.GEM, tx: 127, ty: 13 },
    { kind: PickupKind.CARROT, tx: 165, ty: 15 },
    { kind: PickupKind.GEM, tx: 174, ty: 16 },
    { kind: PickupKind.GEM, tx: 176, ty: 18 },
    { kind: PickupKind.GEM, tx: 181, ty: 19 },
    { kind: PickupKind.GEM, tx: 188, ty: 19 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 185, ty: 14 },

    // Secret Neon Vault gems
    { kind: PickupKind.GEM, tx: 217, ty: 18 },
    { kind: PickupKind.GEM, tx: 219, ty: 18 },
    { kind: PickupKind.GEM, tx: 221, ty: 18 },
    { kind: PickupKind.GEM, tx: 223, ty: 18 },
    { kind: PickupKind.GEM, tx: 225, ty: 18 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 218, ty: 14 },
    { kind: PickupKind.AMMO_RF, tx: 224, ty: 14 },
  ];

  return {
    id: 'w2-l1',
    worldIndex: 2,
    levelIndex: 1,
    worldTitle: 'World 2: Neon Metro',
    levelTitle: 'Act 1 — Hyperloop Rush',
    theme: WorldThemeId.NEON_METRO,
    width: b.width,
    height: b.height,
    parTime: 72,
    spawn: { tx: 3, ty: 15 },
    tiles: b.tiles,
    enemies,
    pickups,
    props,
    decor,
    destructibles,
  };
}
