import {
  EnemyKind,
  PickupKind,
  PropKind,
  TileType,
  WorldThemeId,
} from './LevelTypes';
import type { EnemySpawn, LevelData, PickupSpawn, PropSpawn } from './LevelTypes';

export function createWorld1Level1(): LevelData {
  const W = 220;
  const H = 26;
  const tiles = new Uint8Array(W * H);

  const setTile = (tx: number, ty: number, type: TileType) => {
    if (tx < 0 || tx >= W || ty < 0 || ty >= H) return;
    tiles[ty * W + tx] = type;
  };

  const getT = (tx: number, ty: number): TileType => {
    if (tx < 0 || tx >= W || ty < 0 || ty >= H) return TileType.EMPTY;
    return tiles[ty * W + tx] as TileType;
  };

  const fillGround = (x1: number, x2: number, topY: number, crystalTop = false) => {
    for (let x = x1; x <= x2; x++) {
      setTile(x, topY, crystalTop ? TileType.SOLID_CRYSTAL : TileType.SOLID_GRASS);
      for (let y = topY + 1; y < H; y++) {
        // Embed shimmering crystal veins in deep soil for rich underground detail
        const hash = (x * 73 + y * 137) % 19;
        setTile(x, y, hash === 0 && y > topY + 1 ? TileType.SOLID_CRYSTAL : TileType.SOLID_DIRT);
      }
    }
  };

  const fillDirtBelow = (tx: number, belowY: number) => {
    for (let y = belowY; y < H; y++) {
      const hash = (tx * 73 + y * 137) % 19;
      setTile(tx, y, hash === 0 ? TileType.SOLID_CRYSTAL : TileType.SOLID_DIRT);
    }
  };

  const bridge = (x1: number, x2: number, y: number) => {
    for (let x = x1; x <= x2; x++) setTile(x, y, TileType.BRIDGE);
  };

  const solidPlatform = (x1: number, x2: number, y: number, crystal = false) => {
    for (let x = x1; x <= x2; x++) {
      setTile(x, y, crystal ? TileType.SOLID_CRYSTAL : TileType.SOLID_GRASS);
    }
  };

  const waterfallColumn = (x1: number, x2: number, y1: number, y2: number) => {
    for (let x = x1; x <= x2; x++) {
      for (let y = y1; y <= y2; y++) {
        if (getT(x, y) === TileType.EMPTY) {
          setTile(x, y, TileType.WATERFALL_BG);
        }
      }
    }
  };

  const crystalSpire = (tx: number, ty: number) => {
    if (getT(tx, ty) === TileType.EMPTY) setTile(tx, ty, TileType.CRYSTAL_DECO);
  };

  // Gentle downhill slope (2 tiles per 1 tile drop)
  const gentleSlopeDown = (startX: number, startY: number, drops: number) => {
    for (let i = 0; i < drops; i++) {
      const xA = startX + i * 2;
      const xB = xA + 1;
      const y = startY + i;
      setTile(xA, y, TileType.SLOPE_DOWN_HIGH);
      setTile(xB, y, TileType.SLOPE_DOWN_LOW);
      fillDirtBelow(xA, y + 1);
      fillDirtBelow(xB, y + 1);
    }
  };

  // Gentle uphill slope (2 tiles per 1 tile rise, starting from flat ground at startY)
  const gentleSlopeUp = (startX: number, startFlatY: number, rises: number) => {
    for (let i = 0; i < rises; i++) {
      const xA = startX + i * 2;
      const xB = xA + 1;
      const y = startFlatY - 1 - i;
      setTile(xA, y, TileType.SLOPE_UP_LOW);
      setTile(xB, y, TileType.SLOPE_UP_HIGH);
      fillDirtBelow(xA, y + 1);
      fillDirtBelow(xB, y + 1);
    }
  };

  // 45° downhill slope (1 tile per 1 tile drop)
  const steepSlopeDown = (startX: number, startY: number, drops: number) => {
    for (let i = 0; i < drops; i++) {
      const x = startX + i;
      const y = startY + i;
      setTile(x, y, TileType.SLOPE_DOWN_1);
      fillDirtBelow(x, y + 1);
    }
  };

  // 45° uphill slope (1 tile per 1 tile rise, starting from flat ground at startFlatY)
  const steepSlopeUp = (startX: number, startFlatY: number, rises: number) => {
    for (let i = 0; i < rises; i++) {
      const x = startX + i;
      const y = startFlatY - 1 - i;
      setTile(x, y, TileType.SLOPE_UP_1);
      fillDirtBelow(x, y + 1);
    }
  };

  // =========================================================================
  // ZONE 1: EMERALD AWAKENING (x = 0..40)
  // =========================================================================
  fillGround(0, 11, 16);
  // Decorative cliff wall at world left edge
  for (let y = 0; y < 16; y++) {
    setTile(0, y, TileType.SOLID_DIRT);
  }
  crystalSpire(2, 15);
  crystalSpire(7, 15);
  waterfallColumn(8, 10, 6, 15);

  // Smooth gentle downhill turbo slope (x = 12..17, y = 16 -> 19)
  gentleSlopeDown(12, 16, 3);

  // Fast emerald runway (x = 18..34, y = 19)
  fillGround(18, 34, 19);
  crystalSpire(20, 18);
  crystalSpire(31, 18);

  // Elevated wooden bridge with early Bouncer crate
  bridge(21, 28, 15);
  // Stepping bridge to reach upper bridge easily
  bridge(18, 20, 17);

  // Gentle uphill slope back up to Zone 2 entry (x = 35..38, y = 19 -> 17)
  gentleSlopeUp(35, 19, 2);

  // =========================================================================
  // ZONE 2: WATERFALL SPLIT-PATH CANOPY (x = 39..83)
  // =========================================================================
  fillGround(39, 45, 17);
  crystalSpire(40, 16);

  // Backdrop lush waterfalls across the canyon
  waterfallColumn(47, 51, 5, 19);
  waterfallColumn(61, 65, 4, 19);

  // High Canopy Route (reached by vertical spring at x=42)
  bridge(44, 54, 10);
  bridge(57, 68, 9);
  bridge(71, 79, 11);

  // Low Crystal Valley Route (fast steep slope down!)
  steepSlopeDown(46, 17, 3); // x=46..48 -> y=17..20
  fillGround(49, 68, 20);
  // Small jumpable crystal spike pit with wooden safety bridge above
  setTile(55, 19, TileType.SPIKES);
  setTile(56, 19, TileType.SPIKES);
  bridge(53, 58, 17);
  crystalSpire(50, 19);
  crystalSpire(63, 19);

  // Stepping islands + slope to rejoin main plateau smoothly
  fillGround(71, 74, 18);
  fillGround(76, 79, 17);
  fillGround(80, 90, 16);
  crystalSpire(81, 15);
  crystalSpire(89, 15);

  // =========================================================================
  // ZONE 3: CHECKPOINT 1 & TURBO CANYON (x = 84..132)
  // =========================================================================
  // Exhilarating 45° drop into Boost Pad + Diagonal Spring launch!
  steepSlopeDown(91, 16, 4); // x=91..94 -> y=16..20
  fillGround(95, 103, 20);
  crystalSpire(96, 19);

  // Crystal Spike Canyon (x=104..113) with rescue deck + spring so no cheap instadeaths
  fillGround(104, 113, 22, true);
  for (let x = 104; x <= 113; x++) {
    if (x !== 108 && x !== 109) setTile(x, 21, TileType.SPIKES);
  }
  bridge(107, 110, 19);

  // Landing Crystal Fortress Plateau (x=114..132, y=17)
  fillGround(114, 132, 17);
  crystalSpire(115, 16);
  crystalSpire(130, 16);

  // Elevated crystal balcony with Energy Shield (reachable via side step bridge)
  bridge(114, 116, 15);
  solidPlatform(117, 126, 13, true);
  crystalSpire(118, 12);
  crystalSpire(125, 12);

  // =========================================================================
  // ZONE 4: TWIN CRYSTAL SPIRES & CHECKPOINT 2 (x = 133..173)
  // =========================================================================
  fillGround(133, 148, 17);
  waterfallColumn(139, 143, 5, 16);

  // Lower crystal floor under spires
  steepSlopeDown(149, 17, 2); // x=149..150 -> y=19
  fillGround(151, 164, 19);
  crystalSpire(154, 18);

  // Upper Spire Tier 1 (reached by vertical spring at x=136)
  solidPlatform(138, 147, 11, true);
  bridge(149, 156, 10);
  bridge(158, 164, 12);

  // Mid-height bouncer alcove ledge (great for ricochet shots!)
  solidPlatform(153, 160, 15, true);

  // Checkpoint 2 Plateau (x=165..173, y=14)
  fillGround(165, 173, 14);
  crystalSpire(166, 13);
  crystalSpire(172, 13);

  // =========================================================================
  // ZONE 5: CRYSTAL VELOCITY RUN & GOAL PEDESTAL (x = 174..219)
  // =========================================================================
  // Massive 6-tile downhill roller-coaster slope! (y = 14 -> 20)
  steepSlopeDown(174, 14, 6); // x=174..179

  // High-speed crystal turbo runway!
  fillGround(180, 190, 20);
  crystalSpire(184, 19);
  crystalSpire(189, 19);

  // Ramp up to Final Turtle Arena (x=191..192 -> y=18)
  steepSlopeUp(191, 20, 2);
  fillGround(193, 208, 18);
  crystalSpire(194, 17);
  crystalSpire(207, 17);

  // Arena canopy bridge (bonus Golden Carrot)
  bridge(196, 204, 14);

  // Ascent to Victory Crystal Pedestal!
  steepSlopeUp(209, 18, 2); // x=209..210 -> y=16
  fillGround(211, 219, 16, true);
  waterfallColumn(211, 212, 4, 15);
  waterfallColumn(216, 218, 4, 15);
  crystalSpire(212, 15);
  crystalSpire(216, 15);

  // Right boundary crystal wall
  for (let y = 0; y < 16; y++) {
    setTile(219, y, TileType.SOLID_CRYSTAL);
  }

  // =========================================================================
  // INTERACTIVE PROPS (SPRINGS, BOOST PADS, CHECKPOINTS, GOAL SIGN)
  // =========================================================================
  const props: PropSpawn[] = [
    // Zone 2 high-route vertical spring
    { kind: PropKind.SPRING_UP, tx: 42, ty: 16 },
    // Zone 2 low-route diagonal exit launcher
    { kind: PropKind.SPRING_DIAG_RIGHT, tx: 67, ty: 19 },
    // Zone 3 Checkpoint 1
    { kind: PropKind.CHECKPOINT, tx: 84, ty: 15, id: 'cp-1' },
    // Zone 3 Turbo Canyon boost + diagonal launcher
    { kind: PropKind.BOOST_RIGHT, tx: 97, ty: 19 },
    { kind: PropKind.SPRING_DIAG_RIGHT, tx: 102, ty: 19 },
    // Canyon rescue vertical spring
    { kind: PropKind.SPRING_UP, tx: 108, ty: 18 },
    // Zone 4 Spire vertical springs (entry + lower recovery)
    { kind: PropKind.SPRING_UP, tx: 136, ty: 16 },
    { kind: PropKind.SPRING_UP, tx: 162, ty: 18 },
    // Zone 4 Checkpoint 2
    { kind: PropKind.CHECKPOINT, tx: 167, ty: 13, id: 'cp-2' },
    // Zone 5 Finale velocity boost pads
    { kind: PropKind.BOOST_RIGHT, tx: 181, ty: 19 },
    { kind: PropKind.BOOST_RIGHT, tx: 187, ty: 19 },
    // End-of-Level Goal Sign!
    { kind: PropKind.GOAL_SIGN, tx: 214, ty: 15, id: 'goal-w1-l1' },
  ];

  // =========================================================================
  // ENEMIES (ROBOTIC ARMORED TURTLE ARMY)
  // =========================================================================
  const enemies: EnemySpawn[] = [
    // Zone 1
    { kind: EnemyKind.GRUNT, tx: 26, ty: 18, patrolMinTx: 20, patrolMaxTx: 32, facing: -1 },
    // Zone 2
    { kind: EnemyKind.JETPACK, tx: 58, ty: 6, patrolMinTx: 52, patrolMaxTx: 66, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 52, ty: 19, patrolMinTx: 49, patrolMaxTx: 54, facing: 1 },
    { kind: EnemyKind.GRUNT, tx: 61, ty: 19, patrolMinTx: 58, patrolMaxTx: 66, facing: -1 },
    // Zone 3
    { kind: EnemyKind.TURRET, tx: 120, ty: 16, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 127, ty: 16, patrolMinTx: 122, patrolMaxTx: 131, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 123, ty: 9, patrolMinTx: 117, patrolMaxTx: 128, facing: -1 },
    // Zone 4
    { kind: EnemyKind.GRUNT, tx: 141, ty: 16, patrolMinTx: 138, patrolMaxTx: 147, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 145, ty: 10, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 153, ty: 7, patrolMinTx: 147, patrolMaxTx: 161, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 156, ty: 18, patrolMinTx: 151, patrolMaxTx: 161, facing: -1 },
    // Zone 5 Final Gauntlet
    { kind: EnemyKind.GRUNT, tx: 197, ty: 17, patrolMinTx: 194, patrolMaxTx: 202, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 201, ty: 11, patrolMinTx: 195, patrolMaxTx: 207, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 205, ty: 17, facing: -1 },
  ];

  // =========================================================================
  // PICKUPS & POWER-UPS (GEMS, COINS, CARROTS, AMMO, SHIELD, BLUE BIRD)
  // =========================================================================
  const pickups: PickupSpawn[] = [
    // Zone 1 opening gem trail along slope
    { kind: PickupKind.GEM, tx: 12, ty: 14 },
    { kind: PickupKind.GEM, tx: 14, ty: 15 },
    { kind: PickupKind.GEM, tx: 16, ty: 16 },
    { kind: PickupKind.GEM, tx: 18, ty: 17 },
    // Zone 1 canopy bridge rewards
    { kind: PickupKind.COIN, tx: 22, ty: 14 },
    { kind: PickupKind.AMMO_BOUNCER, tx: 24, ty: 14 },
    { kind: PickupKind.COIN, tx: 26, ty: 14 },
    { kind: PickupKind.AMMO_TOASTER, tx: 33, ty: 18 },
    // Zone 2 High Canopy Route (Blue Bird Companion + Golden Carrot!)
    { kind: PickupKind.GEM, tx: 46, ty: 9 },
    { kind: PickupKind.GEM, tx: 49, ty: 9 },
    { kind: PickupKind.GEM, tx: 52, ty: 9 },
    { kind: PickupKind.BIRD_CAGE, tx: 62, ty: 8 },
    { kind: PickupKind.GEM, tx: 65, ty: 8 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 75, ty: 10 },
    // Zone 2 Low Route rewards
    { kind: PickupKind.CARROT, tx: 52, ty: 18 },
    { kind: PickupKind.COIN, tx: 55, ty: 16 },
    { kind: PickupKind.COIN, tx: 56, ty: 16 },
    { kind: PickupKind.AMMO_RF, tx: 64, ty: 19 },
    { kind: PickupKind.GEM, tx: 72, ty: 17 },
    { kind: PickupKind.GEM, tx: 77, ty: 16 },
    // Zone 3 Checkpoint + Canyon parabolic gem arc!
    { kind: PickupKind.CARROT, tx: 87, ty: 15 },
    { kind: PickupKind.GEM, tx: 92, ty: 15 },
    { kind: PickupKind.GEM, tx: 94, ty: 17 },
    { kind: PickupKind.GEM, tx: 104, ty: 15 },
    { kind: PickupKind.GEM, tx: 106, ty: 13 },
    { kind: PickupKind.GEM, tx: 108, ty: 12 },
    { kind: PickupKind.GEM, tx: 110, ty: 13 },
    { kind: PickupKind.GEM, tx: 112, ty: 15 },
    // Zone 3 Fortress Balcony (Energy Shield + Bouncer!)
    { kind: PickupKind.SHIELD, tx: 121, ty: 12 },
    { kind: PickupKind.AMMO_BOUNCER, tx: 124, ty: 12 },
    { kind: PickupKind.COIN, tx: 119, ty: 12 },
    // Zone 4 Twin Spires
    { kind: PickupKind.AMMO_TOASTER, tx: 140, ty: 10 },
    { kind: PickupKind.GEM, tx: 142, ty: 10 },
    { kind: PickupKind.GEM, tx: 151, ty: 9 },
    { kind: PickupKind.GEM, tx: 154, ty: 9 },
    { kind: PickupKind.CARROT, tx: 156, ty: 14 },
    { kind: PickupKind.GEM, tx: 160, ty: 11 },
    { kind: PickupKind.CARROT, tx: 169, ty: 13 },
    { kind: PickupKind.AMMO_RF, tx: 171, ty: 13 },
    // Zone 5 Velocity Finale
    { kind: PickupKind.GEM, tx: 175, ty: 13 },
    { kind: PickupKind.GEM, tx: 177, ty: 15 },
    { kind: PickupKind.GEM, tx: 179, ty: 17 },
    { kind: PickupKind.GEM, tx: 183, ty: 19 },
    { kind: PickupKind.GEM, tx: 185, ty: 19 },
    { kind: PickupKind.GEM, tx: 188, ty: 19 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 200, ty: 13 },
    { kind: PickupKind.GEM, tx: 198, ty: 13 },
    { kind: PickupKind.GEM, tx: 202, ty: 13 },
  ];

  return {
    id: 'w1-l1',
    worldIndex: 1,
    levelIndex: 1,
    worldTitle: 'World 1: Crystal Jungle',
    levelTitle: 'Act 1 — Emerald Velocity',
    theme: WorldThemeId.CRYSTAL_JUNGLE,
    width: W,
    height: H,
    parTime: 65,
    spawn: { tx: 3, ty: 14 },
    tiles,
    enemies,
    pickups,
    props,
  };
}
