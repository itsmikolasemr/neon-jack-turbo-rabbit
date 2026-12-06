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

export function createWorld1Level1(): LevelData {
  const W = 224;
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

  const steepSlopeDown = (startX: number, startY: number, drops: number) => {
    for (let i = 0; i < drops; i++) {
      const x = startX + i;
      const y = startY + i;
      setTile(x, y, TileType.SLOPE_DOWN_1);
      fillDirtBelow(x, y + 1);
    }
  };

  const steepSlopeUp = (startX: number, startFlatY: number, rises: number) => {
    for (let i = 0; i < rises; i++) {
      const x = startX + i;
      const y = startFlatY - 1 - i;
      setTile(x, y, TileType.SLOPE_UP_1);
      fillDirtBelow(x, y + 1);
    }
  };

  // =========================================================================
  // ZONE 1: EMERALD AWAKENING & FIRST HELICOPTER CANOPY (x = 0..40)
  // =========================================================================
  fillGround(0, 11, 16);
  for (let y = 0; y < 16; y++) {
    setTile(0, y, TileType.SOLID_DIRT);
  }
  crystalSpire(2, 15);
  waterfallColumn(8, 10, 5, 15);

  // Smooth gentle downhill slope (x = 12..17, y = 16 -> 19)
  gentleSlopeDown(12, 16, 3);

  // Fast emerald runway (x = 18..34, y = 19)
  fillGround(18, 34, 19);
  crystalSpire(31, 18);

  // Multi-tier wooden bridges + HIGH HELICOPTER CANOPY PERCH (x = 30..36, y = 11)
  bridge(18, 20, 17);
  bridge(21, 28, 15);
  bridge(30, 36, 11); // Rewarding Helicopter Ears glide ledge!

  // Gentle uphill slope back up to Zone 2 entry (x = 35..38, y = 19 -> 17)
  gentleSlopeUp(35, 19, 2);

  // =========================================================================
  // ZONE 2: WATERFALL TEMPLE CANOPY & HIDDEN ALCOVE (x = 39..83)
  // =========================================================================
  fillGround(39, 45, 17);
  waterfallColumn(47, 51, 4, 19);
  waterfallColumn(61, 65, 4, 19);

  // Mid-High Canopy Route (via Spring or Helicopter climb)
  bridge(44, 54, 10);
  bridge(57, 68, 9);
  bridge(71, 79, 11);

  // EXTRA HIGH HELICOPTER SKY-ISLANDS (above canopy bridges — pure Helicopter glide fun!)
  solidPlatform(48, 52, 6, true);
  solidPlatform(61, 65, 5, true);

  // Low Crystal Valley Route (steep slope down + hidden foliage alcove!)
  steepSlopeDown(46, 17, 3); // x=46..48 -> y=17..20
  fillGround(49, 68, 20);
  // Carve a lush secret alcove nook at x=49..52 covered by foreground foliage!
  setTile(55, 19, TileType.SPIKES);
  setTile(56, 19, TileType.SPIKES);
  bridge(53, 58, 17);
  crystalSpire(63, 19);

  // Stepping islands to rejoin main plateau smoothly
  fillGround(71, 74, 18);
  fillGround(76, 79, 17);
  fillGround(80, 90, 16);
  crystalSpire(81, 15);

  // =========================================================================
  // ZONE 3: CHECKPOINT 1, TURBO CANYON & RUIN BALCONY (x = 84..132)
  // =========================================================================
  steepSlopeDown(91, 16, 4); // x=91..94 -> y=16..20
  fillGround(95, 103, 20);

  // Crystal Spike Canyon (x=104..113) + rescue deck + Helicopter bonus sky perch!
  fillGround(104, 113, 22, true);
  for (let x = 104; x <= 113; x++) {
    if (x !== 108 && x !== 109) setTile(x, 21, TileType.SPIKES);
  }
  bridge(107, 110, 19);
  // High floating crystal island over the canyon for Helicopter Ears explorers!
  bridge(106, 111, 10);

  // Landing Crystal Fortress Plateau (x=114..132, y=17)
  fillGround(114, 132, 17);
  crystalSpire(115, 16);

  // Elevated crystal balcony with Shield Crystal Monitor + Helicopter top roof!
  bridge(114, 116, 15);
  solidPlatform(117, 126, 13, true);
  bridge(120, 128, 9);

  // =========================================================================
  // ZONE 4: ANCIENT TEMPLE SPIRES & HIDDEN SANCTUARY (x = 133..173)
  // =========================================================================
  fillGround(133, 148, 17);
  waterfallColumn(139, 143, 4, 16);

  // Lower crystal floor + Hidden Foliage Sanctuary tucked under Checkpoint 2 cliff!
  steepSlopeDown(149, 17, 2); // x=149..150 -> y=19
  fillGround(151, 164, 19);

  // Upper Spire Tiers + Helicopter Sky Bridge
  solidPlatform(138, 147, 11, true);
  bridge(149, 156, 10);
  bridge(158, 164, 12);
  solidPlatform(148, 153, 6, true); // High Helicopter perch!
  solidPlatform(153, 160, 15, true);

  // Checkpoint 2 Plateau (x=165..173, y=14)
  fillGround(165, 173, 14);
  crystalSpire(166, 13);

  // =========================================================================
  // ZONE 5: CRYSTAL TEMPLE FINALE & GOAL PEDESTAL (x = 174..223)
  // =========================================================================
  steepSlopeDown(174, 14, 6); // x=174..179
  fillGround(180, 190, 20);

  // Ramp up to Final Turtle Arena (x=191..192 -> y=18)
  steepSlopeUp(191, 20, 2);
  fillGround(193, 209, 18);

  // Arena canopy bridge + ULTRA-HIGH HELICOPTER CROWN LEDGE!
  bridge(196, 205, 14);
  bridge(198, 204, 10);

  // Ascent to Victory Crystal Temple Pedestal!
  steepSlopeUp(210, 18, 2); // x=210..211 -> y=16
  fillGround(212, 223, 16, true);
  waterfallColumn(212, 213, 4, 15);
  waterfallColumn(218, 220, 4, 15);
  crystalSpire(213, 15);
  crystalSpire(218, 15);

  for (let y = 0; y < 16; y++) {
    setTile(223, y, TileType.SOLID_CRYSTAL);
  }

  // =========================================================================
  // INTERACTIVE PROPS (SPRINGS, BOOST PADS, CHECKPOINTS, GOAL SIGN)
  // =========================================================================
  const props: PropSpawn[] = [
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
  // DESTRUCTIBLE CRATES & CRYSTAL MONITORS (SHOOT TO REVEAL HIDDEN LOOT!)
  // =========================================================================
  const destructibles: DestructibleSpawn[] = [
    // Zone 1 opening tutorial crate + Helicopter canopy Crystal Monitor!
    { kind: DestructibleKind.CRATE, tx: 10, ty: 15, reward: PickupKind.GEM },
    { kind: DestructibleKind.MONITOR, tx: 25, ty: 14, reward: PickupKind.AMMO_BOUNCER },
    { kind: DestructibleKind.MONITOR, tx: 33, ty: 10, reward: PickupKind.SHIELD },
    // Zone 2 Hidden Foliage Alcove Golden Carrot Crate + High Sky Island Gem Monitor!
    { kind: DestructibleKind.CRATE, tx: 50, ty: 19, reward: PickupKind.GOLDEN_CARROT },
    { kind: DestructibleKind.MONITOR, tx: 63, ty: 4, reward: PickupKind.GEM },
    { kind: DestructibleKind.CRATE, tx: 65, ty: 19, reward: PickupKind.AMMO_RF },
    // Zone 3 Fortress Balcony Shield Monitor + Ammo Crate
    { kind: DestructibleKind.MONITOR, tx: 121, ty: 12, reward: PickupKind.SHIELD },
    { kind: DestructibleKind.CRATE, tx: 129, ty: 16, reward: PickupKind.CARROT },
    // Zone 4 Spire Monitors + Hidden Sanctuary Monitor behind foreground ferns!
    { kind: DestructibleKind.MONITOR, tx: 141, ty: 10, reward: PickupKind.AMMO_TOASTER },
    { kind: DestructibleKind.MONITOR, tx: 150, ty: 5, reward: PickupKind.GOLDEN_CARROT },
    { kind: DestructibleKind.CRATE, tx: 159, ty: 18, reward: PickupKind.GEM },
    // Zone 5 Pre-Arena Supply Crates
    { kind: DestructibleKind.CRATE, tx: 189, ty: 19, reward: PickupKind.CARROT },
    { kind: DestructibleKind.MONITOR, tx: 201, ty: 9, reward: PickupKind.GOLDEN_CARROT },
  ];

  // =========================================================================
  // ENVIRONMENTAL SCENERY & HIDDEN FOREGROUND FOLIAGE ALCOVES
  // =========================================================================
  const decor: DecorSpawn[] = [
    // Zone 1 lush welcome ruins, crystals, flowers & hanging bridge vines
    { kind: DecorKind.MOSSY_PILLAR, tx: 1, ty: 15, heightTiles: 3.4 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 5, ty: 15, variant: 0 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 6, ty: 15, scale: 1.05 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 19, ty: 18, variant: 1 },
    { kind: DecorKind.HANGING_VINE, tx: 22, ty: 15, heightTiles: 2.3 },
    { kind: DecorKind.HANGING_VINE, tx: 27, ty: 15, heightTiles: 2.8 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 29, ty: 18, heightTiles: 3.2 },
    { kind: DecorKind.HANGING_VINE, tx: 31, ty: 11, heightTiles: 2.5 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 35, ty: 10, scale: 0.85 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 34, ty: 18, variant: 0 },

    // Zone 2 Waterfall Temple Canopy + Secret Foliage Alcove Curtain!
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 40, ty: 16, scale: 1.1 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 44, ty: 16, variant: 1 },
    { kind: DecorKind.HANGING_VINE, tx: 45, ty: 10, heightTiles: 3.0 },
    { kind: DecorKind.HANGING_VINE, tx: 53, ty: 10, heightTiles: 2.4 },
    { kind: DecorKind.HANGING_VINE, tx: 59, ty: 9, heightTiles: 3.1 },
    { kind: DecorKind.HANGING_VINE, tx: 67, ty: 9, heightTiles: 2.6 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 49, ty: 5, scale: 0.9 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 60, ty: 19, heightTiles: 2.8 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 62, ty: 19, variant: 0 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 82, ty: 15, heightTiles: 3.6 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 88, ty: 15, variant: 1 },
    // Secret Alcove #1 foreground foliage curtain (hides Golden Carrot crate at x=50, y=19!)
    { kind: DecorKind.FOLIAGE_MASK, tx: 49, ty: 18, widthTiles: 3, heightTiles: 2 },

    // Zone 3 Turbo Canyon & Fortress Ruins
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 96, ty: 19, scale: 1.15 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 100, ty: 19, variant: 0 },
    { kind: DecorKind.HANGING_VINE, tx: 107, ty: 10, heightTiles: 2.7 },
    { kind: DecorKind.HANGING_VINE, tx: 110, ty: 10, heightTiles: 2.2 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 117, ty: 16, heightTiles: 3.0 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 118, ty: 12, scale: 0.95 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 125, ty: 12, scale: 0.95 },
    { kind: DecorKind.HANGING_VINE, tx: 122, ty: 9, heightTiles: 2.1 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 131, ty: 16, variant: 1 },

    // Zone 4 Temple Spires & Secret Foliage Sanctuary!
    { kind: DecorKind.MOSSY_PILLAR, tx: 134, ty: 16, heightTiles: 3.5 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 139, ty: 10, scale: 1.0 },
    { kind: DecorKind.HANGING_VINE, tx: 150, ty: 10, heightTiles: 2.8 },
    { kind: DecorKind.HANGING_VINE, tx: 155, ty: 10, heightTiles: 2.4 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 153, ty: 18, scale: 1.05 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 165, ty: 13, heightTiles: 3.2 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 171, ty: 13, variant: 0 },
    // Secret Alcove #2 foreground foliage curtain (hides Gem crate + bonus gems at x=158..161, y=18!)
    { kind: DecorKind.FOLIAGE_MASK, tx: 158, ty: 17, widthTiles: 3, heightTiles: 2 },

    // Zone 5 Finale Runway & Victory Crystal Temple
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 184, ty: 19, scale: 1.2 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 186, ty: 19, variant: 1 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 194, ty: 17, heightTiles: 3.6 },
    { kind: DecorKind.HANGING_VINE, tx: 197, ty: 14, heightTiles: 2.3 },
    { kind: DecorKind.HANGING_VINE, tx: 204, ty: 14, heightTiles: 2.5 },
    { kind: DecorKind.EXOTIC_FLOWER, tx: 207, ty: 17, variant: 0 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 213, ty: 15, heightTiles: 4.0 },
    { kind: DecorKind.MOSSY_PILLAR, tx: 219, ty: 15, heightTiles: 4.0 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 214, ty: 15, scale: 1.25 },
    { kind: DecorKind.CRYSTAL_CLUSTER, tx: 220, ty: 15, scale: 1.25 },
  ];

  // =========================================================================
  // ENEMIES (ROBOTIC ARMORED TURTLE ARMY)
  // =========================================================================
  const enemies: EnemySpawn[] = [
    { kind: EnemyKind.GRUNT, tx: 26, ty: 18, patrolMinTx: 20, patrolMaxTx: 32, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 58, ty: 6, patrolMinTx: 52, patrolMaxTx: 66, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 53, ty: 19, patrolMinTx: 51, patrolMaxTx: 54, facing: 1 },
    { kind: EnemyKind.GRUNT, tx: 61, ty: 19, patrolMinTx: 58, patrolMaxTx: 66, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 120, ty: 16, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 127, ty: 16, patrolMinTx: 122, patrolMaxTx: 131, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 123, ty: 8, patrolMinTx: 117, patrolMaxTx: 128, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 141, ty: 16, patrolMinTx: 138, patrolMaxTx: 147, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 145, ty: 10, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 153, ty: 7, patrolMinTx: 147, patrolMaxTx: 161, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 156, ty: 18, patrolMinTx: 151, patrolMaxTx: 158, facing: -1 },
    { kind: EnemyKind.GRUNT, tx: 197, ty: 17, patrolMinTx: 194, patrolMaxTx: 202, facing: -1 },
    { kind: EnemyKind.JETPACK, tx: 201, ty: 11, patrolMinTx: 195, patrolMaxTx: 207, facing: -1 },
    { kind: EnemyKind.TURRET, tx: 206, ty: 17, facing: -1 },
  ];

  // =========================================================================
  // PICKUPS & HELICOPTER CANOPY GEM TRAILS
  // =========================================================================
  const pickups: PickupSpawn[] = [
    // Zone 1 opening slope gems (aligned smoothly with running height!)
    { kind: PickupKind.GEM, tx: 12, ty: 15 },
    { kind: PickupKind.GEM, tx: 14, ty: 16 },
    { kind: PickupKind.GEM, tx: 16, ty: 17 },
    { kind: PickupKind.GEM, tx: 18, ty: 18 },
    // Zone 1 bridges + High Helicopter Canopy Gem Trail!
    { kind: PickupKind.COIN, tx: 22, ty: 14 },
    { kind: PickupKind.COIN, tx: 27, ty: 14 },
    { kind: PickupKind.GEM, tx: 31, ty: 10 },
    { kind: PickupKind.GEM, tx: 35, ty: 10 },
    { kind: PickupKind.AMMO_TOASTER, tx: 33, ty: 18 },

    // Zone 2 Waterfall Canopy + High Helicopter Sky-Island Gem Arc!
    { kind: PickupKind.GEM, tx: 46, ty: 9 },
    { kind: PickupKind.GEM, tx: 50, ty: 5 }, // High Helicopter island!
    { kind: PickupKind.GEM, tx: 55, ty: 5 }, // Mid-air Helicopter glide arc!
    { kind: PickupKind.GEM, tx: 58, ty: 5 },
    { kind: PickupKind.BIRD_CAGE, tx: 62, ty: 8 },
    { kind: PickupKind.GEM, tx: 66, ty: 8 },
    { kind: PickupKind.GOLDEN_CARROT, tx: 75, ty: 10 },
    // Zone 2 Low Route
    { kind: PickupKind.CARROT, tx: 53, ty: 16 },
    { kind: PickupKind.COIN, tx: 55, ty: 16 },
    { kind: PickupKind.COIN, tx: 56, ty: 16 },
    { kind: PickupKind.GEM, tx: 72, ty: 17 },
    { kind: PickupKind.GEM, tx: 77, ty: 16 },

    // Zone 3 Checkpoint + Canyon Arc + Helicopter Sky-Bridge Gems!
    { kind: PickupKind.CARROT, tx: 87, ty: 15 },
    { kind: PickupKind.GEM, tx: 92, ty: 15 },
    { kind: PickupKind.GEM, tx: 94, ty: 17 },
    { kind: PickupKind.GEM, tx: 104, ty: 15 },
    { kind: PickupKind.GEM, tx: 107, ty: 9 }, // Canyon sky island!
    { kind: PickupKind.GEM, tx: 109, ty: 9 },
    { kind: PickupKind.GEM, tx: 112, ty: 14 },
    // Zone 3 Fortress Balcony & Helicopter Upper Roof
    { kind: PickupKind.AMMO_BOUNCER, tx: 124, ty: 12 },
    { kind: PickupKind.GEM, tx: 122, ty: 8 },
    { kind: PickupKind.GEM, tx: 125, ty: 8 },
    { kind: PickupKind.GEM, tx: 127, ty: 8 },

    // Zone 4 Temple Spires & Secret Foliage Sanctuary
    { kind: PickupKind.GEM, tx: 143, ty: 10 },
    { kind: PickupKind.GEM, tx: 151, ty: 9 },
    { kind: PickupKind.GEM, tx: 154, ty: 9 },
    { kind: PickupKind.CARROT, tx: 156, ty: 14 },
    { kind: PickupKind.GEM, tx: 160, ty: 18 }, // Hidden behind Foliage Curtain #2!
    { kind: PickupKind.CARROT, tx: 169, ty: 13 },
    { kind: PickupKind.AMMO_RF, tx: 171, ty: 13 },

    // Zone 5 Velocity Finale & Helicopter Crown Arch
    { kind: PickupKind.GEM, tx: 175, ty: 13 },
    { kind: PickupKind.GEM, tx: 177, ty: 15 },
    { kind: PickupKind.GEM, tx: 179, ty: 17 },
    { kind: PickupKind.GEM, tx: 183, ty: 19 },
    { kind: PickupKind.GEM, tx: 185, ty: 19 },
    { kind: PickupKind.GEM, tx: 198, ty: 13 },
    { kind: PickupKind.GEM, tx: 202, ty: 13 },
    { kind: PickupKind.GEM, tx: 199, ty: 9 }, // Helicopter Crown Ledge!
    { kind: PickupKind.GEM, tx: 203, ty: 9 },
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
    parTime: 72,
    spawn: { tx: 3, ty: 14 },
    tiles,
    enemies,
    pickups,
    props,
    decor,
    destructibles,
  };
}
