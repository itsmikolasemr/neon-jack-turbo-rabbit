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
 * WORLD 3: GOTHIC KEEP (Medivo-inspired)
 * Moonlit medieval castle featuring flickering wall torches, stone battlements,
 * iron hanging chains over spiked moats, Magic Hats warping to Secret Bell-Towers,
 * and Armored Knight-Turtles!
 */
export function createWorld3Level1(): LevelData {
  const b = new LevelGridBuilder(234, 26);

  // =========================================================================
  // ZONE 1: MOONLIT COURTYARD & GRAND STONE STAIRCASE (x = 0..42)
  // =========================================================================
  b.fillGround(0, 14, 18);
  for (let y = 0; y < 18; y++) b.set(0, y, TileType.SOLID_DIRT);

  // Smooth ascending castle stone staircase!
  b.gentleSlopeUp(15, 18, 2); // x=15..18 -> y=16
  b.fillGround(19, 34, 16);
  b.bridge(22, 31, 12);
  // High battlement perch holding Magic Hat #1 -> Secret Bell-Tower!
  b.solidPlatform(25, 31, 8, true);

  b.steepSlopeDown(35, 16, 3);
  b.fillGround(38, 46, 19);

  // =========================================================================
  // ZONE 2: SPIKED CASTLE MOAT & HANGING IRON CHAINS (x = 47..86)
  // =========================================================================
  b.fillGround(47, 74, 22, true);
  b.spikes(48, 56, 21);
  b.spikes(62, 72, 21);
  b.fillGround(57, 61, 18); // Mid-moat stone island!
  b.bridge(49, 55, 13);
  b.bridge(63, 70, 12);

  b.fillGround(75, 92, 17);

  // =========================================================================
  // ZONE 3: CHECKPOINT 1 & TORCHLIT CITADEL TOWERS (x = 93..146)
  // =========================================================================
  b.steepSlopeUp(93, 17, 3);
  b.fillGround(96, 114, 14);
  b.bridge(100, 110, 10);
  b.steepSlopeDown(115, 14, 4);
  b.fillGround(119, 142, 18);
  b.bridge(123, 134, 14);
  b.bridge(126, 136, 10);
  b.solidPlatform(136, 142, 13, true);

  // =========================================================================
  // ZONE 4: CHECKPOINT 2, INNER RAMPARTS & ROYAL KEEP (x = 143..208)
  // =========================================================================
  b.fillGround(143, 164, 18);
  b.spikes(151, 154, 17);
  b.bridge(149, 156, 15);
  b.steepSlopeUp(165, 18, 3);
  b.fillGround(168, 194, 15);
  b.bridge(174, 188, 11);
  b.steepSlopeUp(195, 15, 2);
  b.fillGround(197, 209, 13, true);
  for (let y = 0; y < 26; y++) b.set(210, y, TileType.SOLID_CRYSTAL);

  // =========================================================================
  // SECRET MAGIC HAT HAUNTED BELL-TOWER VAULT (x = 213..232)
  // =========================================================================
  b.secretVault(213, 232, 20, 9);
  b.bridge(217, 228, 16);
  b.bridge(219, 226, 12);

  const props: PropSpawn[] = [
    // Iron chains (VINE prop themed as castle chains!) spanning the spiked moat!
    { kind: PropKind.VINE, tx: 51, ty: 8, lengthTiles: 5.5 },
    { kind: PropKind.VINE, tx: 66, ty: 7, lengthTiles: 5.5 },
    { kind: PropKind.VINE, tx: 152, ty: 10, lengthTiles: 4.5 },

    // Magic Hat #1 on Zone 1 Upper Battlement -> Warps into Secret Haunted Bell-Tower!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 29,
      ty: 7,
      targetTx: 216,
      targetTy: 18,
      warpLabel: 'SECRET TOWER!',
    },
    // Return Hat inside Bell-Tower -> Warps cleanly back onto Moat Mid-Island!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 229,
      ty: 19,
      targetTx: 59,
      targetTy: 16,
      warpLabel: 'MOAT RETURN!',
    },
    // Magic Hat #2 in Zone 3 Tower -> Shortcut to Checkpoint 2!
    {
      kind: PropKind.MAGIC_HAT,
      tx: 139,
      ty: 12,
      targetTx: 146,
      targetTy: 16,
      warpLabel: 'KEEP SHORTCUT!',
    },

    { kind: PropKind.SPRING_UP, tx: 20, ty: 15 },
    { kind: PropKind.SPRING_UP, tx: 59, ty: 17 },
    { kind: PropKind.CHECKPOINT, tx: 82, ty: 16, id: 'w3-cp1' },
    { kind: PropKind.SPRING_UP, tx: 121, ty: 17 },
    { kind: PropKind.CHECKPOINT, tx: 146, ty: 17, id: 'w3-cp2' },
    { kind: PropKind.SPRING_UP, tx: 171, ty: 14 },
    { kind: PropKind.GOAL_SIGN, tx: 204, ty: 12, id: 'goal-w3-l1' },
  ];

  const destructibles: DestructibleSpawn[] = [
    { kind: DestructibleKind.CRATE, tx: 11, ty: 17, reward: PickupKind.AMMO_TOASTER },
    { kind: DestructibleKind.MONITOR, tx: 26, ty: 11, reward: PickupKind.AMMO_BOUNCER },
    { kind: DestructibleKind.CRATE, tx: 60, ty: 17, reward: PickupKind.CARROT },
    { kind: DestructibleKind.MONITOR, tx: 105, ty: 9, reward: PickupKind.SHIELD },
    { kind: DestructibleKind.CRATE, tx: 130, ty: 13, reward: PickupKind.AMMO_RF },
    { kind: DestructibleKind.CRATE, tx: 161, ty: 17, reward: PickupKind.GEM },
    { kind: DestructibleKind.MONITOR, tx: 181, ty: 10, reward: PickupKind.GOLDEN_CARROT },
    { kind: DestructibleKind.MONITOR, tx: 222, ty: 11, reward: PickupKind.SHIELD },
  ];

  const decor: DecorSpawn[] = [
    { kind: DecorKind.TORCH, tx: 5, ty: 17 },
    { kind: DecorKind.TORCH, tx: 13, ty: 17 },
    { kind: DecorKind.TORCH, tx: 23, ty: 15 },
    { kind: DecorKind.TORCH, tx: 33, ty: 15 },
    { kind: DecorKind.TORCH, tx: 58, ty: 17 },
    { kind: DecorKind.TORCH, tx: 78, ty: 16 },
    { kind: DecorKind.TORCH, tx: 88, ty: 16 },
    { kind: DecorKind.TORCH, tx: 99, ty: 13 },
    { kind: DecorKind.TORCH, tx: 111, ty: 13 },
    { kind: DecorKind.TORCH, tx: 124, ty: 17 },
    { kind: DecorKind.TORCH, tx: 144, ty: 17 },
    { kind: DecorKind.TORCH, tx: 158, ty: 17 },
    { kind: DecorKind.TORCH, tx: 173, ty: 14 },
    { kind: DecorKind.TORCH, tx: 188, ty: 14 },
    { kind: DecorKind.TORCH, tx: 200, ty: 12 },
    { kind: DecorKind.TORCH, tx: 207, ty: 12 },
    { kind: DecorKind.TORCH, tx: 216, ty: 19 },
    { kind: DecorKind.TORCH, tx: 228, ty: 19 },
  ];

  const enemies: EnemySpawn[] = [
    { kind: EnemyKind.GRUNT, tx: 28, ty: 15, patrolMinTx: 20, patrolMaxTx: 33, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 60, ty: 9, patrolMinTx: 50, patrolMaxTx: 70, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 89, ty: 16, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 104, ty: 13, patrolMinTx: 97, patrolMaxTx: 112, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 129, ty: 8, patrolMinTx: 121, patrolMaxTx: 139, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 138, ty: 17, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 178, ty: 14, patrolMinTx: 170, patrolMaxTx: 186, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 185, ty: 8, patrolMinTx: 174, patrolMaxTx: 192, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 191, ty: 14, facing: -1 },
  ];

  const pickups: PickupSpawn[] = [
    { kind: PickupKind.GEM, tx: 16, ty: 16 },
    { kind: PickupKind.GEM, tx: 18, ty: 15 },
    { kind: PickupKind.AMMO_TOASTER, tx: 24, ty: 11 },
    { kind: PickupKind.GEM, tx: 27, ty: 7 },
    { kind: PickupKind.GEM, tx: 52, ty: 12 },
    { kind: PickupKind.GEM, tx: 66, ty: 11 },
    { kind: PickupKind.BIRD_CAGE, tx: 78, ty: 15 },
    { kind: PickupKind.CARROT, tx: 85, ty: 16 },
    { kind: PickupKind.GEM, tx: 94, ty: 14 },
    { kind: PickupKind.GEM, tx: 102, ty: 9 },
    { kind: PickupKind.GEM, tx: 108, ty: 9 },
    { kind: PickupKind.AMMO_RF, tx: 127, ty: 9 },
    { kind: PickupKind.GEM, tx: 131, ty: 9 },
    { kind: PickupKind.CARROT, tx: 150, ty: 14 },
    { kind: PickupKind.GEM, tx: 166, ty: 15 },
    { kind: PickupKind.GEM, tx: 177, ty: 10 },
    { kind: PickupKind.GEM, tx: 184, ty: 10 },

    // Secret Bell-Tower treasure
    { kind: PickupKind.GEM, tx: 218, ty: 19 },
    { kind: PickupKind.GEM, tx: 220, ty: 19 },
    { kind: PickupKind.GEM, tx: 222, ty: 19 },
    { kind: PickupKind.GEM, tx: 224, ty: 19 },
    { kind: PickupKind.GEM, tx: 226, ty: 19 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 220, ty: 15 },
    { kind: PickupKind.AMMO_RF, tx: 225, ty: 15 },
  ];

  return {
    id: 'w3-l1',
    worldIndex: 3,
    levelIndex: 1,
    worldTitle: 'World 3: Gothic Keep',
    levelTitle: 'Act 1 — Ember Ramparts',
    theme: WorldThemeId.GOTHIC_KEEP,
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
