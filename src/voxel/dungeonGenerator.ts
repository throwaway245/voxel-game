import { WORLD_BLOCKS_X, WORLD_BLOCKS_Z } from './constants';
import { BlockType, hash3 } from './blockTemplates';
import { VoxelWorld } from './world';

export interface EnemySpawn {
  type: 'zombie' | 'skeleton';
  x: number;
  z: number;
  patrolRadius: number;
}

export interface DungeonLayoutResult {
  heroSpawn: { x: number; z: number };
  enemySpawns: EnemySpawn[];
}

function isRiverCell(x: number, z: number): boolean {
  // Continuous smooth winding creek flowing from North (x~8.6) through valley center (x~11.7) to South (x~11.3)
  const centerX = 9.4 + (z / 27) * 2.8 + Math.sin(z * 0.22 - 1.2) * 0.9;
  const halfWidth = z >= 14 && z <= 17 ? 1.4 : 1.32;
  return Math.abs(x - centerX) < halfWidth;
}

function placeOakTree(world: VoxelWorld, tx: number, baseY: number, tz: number, tall = false): void {
  const trunkH = tall ? 3 : 2;
  for (let dy = 0; dy < trunkH; dy++) {
    world.setBlock(tx, baseY + dy, tz, BlockType.OAK_LOG);
  }
  const canopyBase = baseY + trunkH;
  // Lower wide canopy layer (3x3 with chamfered corners sometimes)
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const corner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
      if (corner && hash3(tx + dx, canopyBase, tz + dz) < 0.35) continue;
      world.setBlock(tx + dx, canopyBase, tz + dz, BlockType.OAK_LEAVES);
    }
  }
  // Upper crown
  world.setBlock(tx, canopyBase + 1, tz, BlockType.OAK_LEAVES);
  if (hash3(tx, canopyBase + 1, tz) > 0.3) {
    world.setBlock(tx + 1, canopyBase + 1, tz, BlockType.OAK_LEAVES);
  }
  if (hash3(tx + 3, canopyBase + 1, tz) > 0.4) {
    world.setBlock(tx, canopyBase + 1, tz - 1, BlockType.OAK_LEAVES);
  }
}

function placePineTree(world: VoxelWorld, tx: number, baseY: number, tz: number): void {
  world.setBlock(tx, baseY, tz, BlockType.OAK_LOG);
  world.setBlock(tx, baseY + 1, tz, BlockType.OAK_LOG);
  // Conical pine foliage
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      if (Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
      world.setBlock(tx + dx, baseY + 1, tz + dz, BlockType.PINE_LEAVES);
    }
  }
  world.setBlock(tx, baseY + 2, tz, BlockType.PINE_LEAVES);
  world.setBlock(tx + 1, baseY + 2, tz, BlockType.PINE_LEAVES);
  world.setBlock(tx - 1, baseY + 2, tz, BlockType.PINE_LEAVES);
  world.setBlock(tx, baseY + 2, tz + 1, BlockType.PINE_LEAVES);
  world.setBlock(tx, baseY + 2, tz - 1, BlockType.PINE_LEAVES);
  world.setBlock(tx, baseY + 3, tz, BlockType.PINE_LEAVES);
}

export function generateDungeonWorld(world: VoxelWorld): DungeonLayoutResult {
  world.clear();

  // 1. Base Earth & River Terrain (y=0 foundation, y=1 main surface)
  for (let x = 0; x < WORLD_BLOCKS_X; x++) {
    for (let z = 0; z < WORLD_BLOCKS_Z; z++) {
      const river = isRiverCell(x, z);
      if (river) {
        world.setBlock(x, 0, z, BlockType.RIVER_BED);
        const lily = hash3(x, 7, z) < 0.14 && !(z >= 13 && z <= 16) && !(z >= 22 && z <= 23);
        world.setBlock(x, 1, z, lily ? BlockType.LILY_WATER : BlockType.WATER);
      } else {
        world.setBlock(x, 0, z, BlockType.DIRT);
        world.setBlock(x, 1, z, BlockType.GRASS);
      }
    }
  }

  // 2. Sculpted outer diorama rocky cliff border accents along north/west edges for dramatic depth
  for (let x = 0; x < WORLD_BLOCKS_X; x++) {
    for (let z = 0; z < WORLD_BLOCKS_Z; z++) {
      if ((x === 0 || z === 0) && !isRiverCell(x, z)) {
        world.setBlock(x, 0, z, BlockType.COBBLESTONE);
      }
    }
  }

  // 3. Northwest Elevated Forest Hill (x=1..7, z=1..8)
  for (let x = 1; x <= 7; x++) {
    for (let z = 1; z <= 8; z++) {
      if (isRiverCell(x, z)) continue;
      const distEdge = Math.hypot((x - 3.5) / 4.2, (z - 4.0) / 4.8);
      if (distEdge < 0.92) {
        world.setBlock(x, 1, z, BlockType.DIRT);
        world.setBlock(x, 2, z, BlockType.GRASS);
      }
    }
  }
  // Stairs up to NW forest grove at z=8, x=4..5
  world.setBlock(4, 2, 8, BlockType.STONE_STAIRS_N);
  world.setBlock(5, 2, 8, BlockType.STONE_STAIRS_N);
  // Hidden forest treasure shrine on the NW hill!
  world.setBlock(3, 2, 4, BlockType.STONE_PATH);
  world.setBlock(4, 2, 4, BlockType.STONE_PATH);
  world.setBlock(3, 2, 5, BlockType.STONE_PATH);
  world.setBlock(4, 2, 5, BlockType.STONE_PATH);
  world.setBlock(3, 3, 4, BlockType.CHEST_GOLD);
  world.setBlock(2, 3, 4, BlockType.TORCH_POST);
  world.setBlock(5, 3, 3, BlockType.MUSHROOM_CLUSTER);

  // 4. Winding Flagstone Roads connecting Camp -> Timber Bridge -> Fortress & Crypt Plaza
  const carvePath = (x: number, z: number) => {
    if (x < 0 || x >= WORLD_BLOCKS_X || z < 0 || z >= WORLD_BLOCKS_Z) return;
    if (!isRiverCell(x, z)) {
      world.setBlock(x, 1, z, BlockType.STONE_PATH);
    }
  };
  // West camp plaza & path east toward bridge (z=14..16)
  for (let x = 4; x <= 11; x++) {
    carvePath(x, 15);
    carvePath(x, 16);
  }
  // Path down from bridge road to Adventurer's Camp (x=6..8, z=16..20)
  for (let z = 16; z <= 20; z++) {
    carvePath(6, z);
    carvePath(7, z);
    carvePath(8, z);
  }
  // Path heading north to NW forest hill stairs
  for (let z = 9; z <= 15; z++) {
    carvePath(4, z);
    carvePath(5, z);
  }
  // East side of bridge branching North to Ruined Bastion & East to Crypt Courtyard
  for (let x = 14; x <= 21; x++) {
    carvePath(x, 15);
    carvePath(x, 16);
  }
  for (let z = 11; z <= 15; z++) {
    carvePath(15, z);
    carvePath(16, z);
  }

  // 5. Timber Bridge spanning the Central River cleanly at z=15..16 (x=11..13) with solid banks at x=10 & x=14!
  for (let x = 10; x <= 14; x++) {
    for (let z = 15; z <= 16; z++) {
      if (isRiverCell(x, z) || (x >= 11 && x <= 13)) {
        world.setBlock(x, 1, z, BlockType.BRIDGE_PLANK_X);
      } else {
        world.setBlock(x, 1, z, BlockType.STONE_PATH);
      }
    }
  }
  // Anchor solid grass/stone abutment piers under bridgehead torch & fence posts
  for (const [ax, az] of [
    [10, 14],
    [10, 17],
    [14, 14],
    [14, 17],
  ]) {
    world.setBlock(ax, 1, az, BlockType.COBBLESTONE);
  }
  world.setBlock(10, 2, 14, BlockType.TORCH_POST);
  world.setBlock(10, 2, 17, BlockType.FENCE_POST);
  world.setBlock(14, 2, 14, BlockType.TORCH_POST);
  world.setBlock(14, 2, 17, BlockType.FENCE_POST);

  // Southern Stepping Stones crossing the river into the Crypt/Glade (z=22..23)
  for (let x = 9; x <= 14; x++) {
    if (isRiverCell(x, 22)) {
      world.setBlock(x, 1, 22, BlockType.STEPPING_STONE);
    }
    if (isRiverCell(x, 23)) {
      world.setBlock(x, 1, 23, BlockType.STEPPING_STONE);
    }
  }

  // 6. Hero's Adventurer Camp (Southwest, around x=6..8, z=18..21)
  world.setBlock(7, 2, 19, BlockType.CAMPFIRE);
  world.setBlock(5, 2, 18, BlockType.WOOD_CRATE);
  world.setBlock(5, 2, 19, BlockType.WOOD_CRATE);
  world.setBlock(5, 3, 18, BlockType.WOOD_CRATE);
  world.setBlock(9, 2, 20, BlockType.WOOD_CRATE);
  world.setBlock(9, 2, 18, BlockType.BANNER_POST);
  world.setBlock(4, 2, 21, BlockType.TORCH_POST);

  // 7. Northern Elevated Ruined Bastion & Watchtower (x=13..25, z=2..10)
  // Raised mossy brick platform (y=2, top at 3.0)
  for (let x = 13; x <= 25; x++) {
    for (let z = 2; z <= 9; z++) {
      if (isRiverCell(x, z)) continue;
      world.setBlock(x, 1, z, BlockType.COBBLESTONE);
      const isBorder = x === 13 || x === 25 || z === 2 || z === 9;
      world.setBlock(x, 2, z, isBorder ? BlockType.MOSSY_BRICK : BlockType.STONE_BRICK);
    }
  }
  // Wide ceremonial 4-step micro-voxel Stone Stairs ascending from courtyard (z=10 -> z=9)
  world.setBlock(15, 2, 10, BlockType.STONE_STAIRS_N);
  world.setBlock(16, 2, 10, BlockType.STONE_STAIRS_N);
  world.setBlock(17, 2, 10, BlockType.STONE_STAIRS_N);
  // Flanking stair torches
  world.setBlock(14, 2, 10, BlockType.MOSSY_BRICK);
  world.setBlock(14, 3, 10, BlockType.TORCH_POST);
  world.setBlock(18, 2, 10, BlockType.MOSSY_BRICK);
  world.setBlock(18, 3, 10, BlockType.TORCH_POST);

  // Rear Ruined Bastion Curtain Wall along z=2 (back edge — won't block isometric view!)
  for (let x = 13; x <= 25; x++) {
    if (x === 16 || x === 17) continue; // ruined breach in back wall
    world.setBlock(x, 3, 2, BlockType.MOSSY_BRICK);
    if (x !== 15 && x !== 18) {
      world.setBlock(x, 4, 2, BlockType.STONE_BRICK);
      world.setBlock(x, 5, 2, BlockType.CRENELLATION);
    } else {
      world.setBlock(x, 4, 2, BlockType.CRENELLATION);
    }
  }
  // West Bastion Wall along x=13
  for (let z = 3; z <= 8; z++) {
    if (z === 5 || z === 6) continue; // ruined gap
    world.setBlock(13, 3, z, BlockType.MOSSY_BRICK);
    if (z <= 4) world.setBlock(13, 4, z, BlockType.CRENELLATION);
  }
  // Corner Ruined Watchtower at NE (x=21..25, z=2..6)
  for (let x = 21; x <= 25; x++) {
    for (let z = 2; z <= 6; z++) {
      const perimeter = x === 21 || x === 25 || z === 2 || z === 6;
      if (perimeter) {
        // Leave south-west doorway open into tower floor
        if (x === 21 && (z === 4 || z === 5)) continue;
        if (z === 6 && (x === 22 || x === 23)) continue;
        world.setBlock(x, 3, z, BlockType.MOSSY_BRICK);
        if (x === 25 || z === 2) {
          world.setBlock(x, 4, z, BlockType.STONE_BRICK);
          world.setBlock(x, 5, z, BlockType.CRENELLATION);
        }
      }
    }
  }
  // Watchtower interior: glowing Ancient Runestone & Guarded Golden Chest!
  world.setBlock(23, 3, 4, BlockType.CHEST_GOLD);
  world.setBlock(24, 3, 3, BlockType.CHISELED_RUNE);
  world.setBlock(24, 4, 3, BlockType.CHISELED_RUNE);
  world.setBlock(22, 3, 3, BlockType.WOOD_CRATE);
  world.setBlock(22, 3, 5, BlockType.WOOD_CRATE);

  // Bastion Courtyard Pillars, Glowing Runestone Obelisk & Banners
  world.setBlock(15, 3, 5, BlockType.CHISELED_RUNE);
  world.setBlock(15, 4, 5, BlockType.CHISELED_RUNE);
  world.setBlock(14, 3, 7, BlockType.PILLAR);
  world.setBlock(14, 4, 7, BlockType.PILLAR);
  world.setBlock(18, 3, 7, BlockType.PILLAR);
  world.setBlock(18, 4, 7, BlockType.PILLAR);
  world.setBlock(14, 3, 3, BlockType.BANNER_POST);
  world.setBlock(19, 3, 3, BlockType.BANNER_POST);
  world.setBlock(19, 3, 8, BlockType.WOOD_CRATE);
  world.setBlock(20, 3, 8, BlockType.WOOD_CRATE);

  // 8. Southeast Crypt Courtyard & Soul-Lantern Shrine (x=17..26, z=14..24)
  for (let x = 18; x <= 25; x++) {
    for (let z = 15; z <= 23; z++) {
      const border = x === 18 || x === 25 || z === 15 || z === 23;
      const checker = (x + z) % 2 === 0;
      world.setBlock(
        x,
        1,
        z,
        border ? BlockType.MOSSY_BRICK : checker ? BlockType.DARK_SLATE : BlockType.STONE_BRICK,
      );
    }
  }
  // Fluted Crypt Pillars & Cyan Soul Lanterns framing the courtyard
  const cryptPillars: Array<[number, number]> = [
    [18, 15],
    [25, 15],
    [18, 23],
    [25, 23],
    [21, 15],
    [21, 23],
  ];
  for (const [px, pz] of cryptPillars) {
    world.setBlock(px, 2, pz, BlockType.PILLAR);
    world.setBlock(px, 3, pz, BlockType.PILLAR);
  }
  world.setBlock(19, 2, 16, BlockType.SOUL_LANTERN);
  world.setBlock(19, 2, 22, BlockType.SOUL_LANTERN);
  world.setBlock(24, 2, 16, BlockType.SOUL_LANTERN);
  world.setBlock(24, 2, 22, BlockType.SOUL_LANTERN);

  // Raised Crypt Altar on East edge with Rare Golden Chest & Runestone Backdrop
  for (let z = 18; z <= 20; z++) {
    world.setBlock(23, 2, z, BlockType.DARK_SLATE);
    world.setBlock(24, 2, z, BlockType.DARK_SLATE);
  }
  world.setBlock(22, 2, 19, BlockType.STONE_STAIRS_E);
  world.setBlock(23, 3, 19, BlockType.CHEST_GOLD);
  world.setBlock(24, 3, 18, BlockType.CHISELED_RUNE);
  world.setBlock(24, 3, 20, BlockType.CHISELED_RUNE);
  world.setBlock(25, 2, 18, BlockType.MOSSY_BRICK);
  world.setBlock(25, 3, 18, BlockType.MOSSY_BRICK);
  world.setBlock(25, 2, 19, BlockType.DARK_SLATE);
  world.setBlock(25, 3, 19, BlockType.DARK_SLATE);
  world.setBlock(25, 4, 19, BlockType.CRENELLATION);
  world.setBlock(25, 2, 20, BlockType.MOSSY_BRICK);
  world.setBlock(25, 3, 20, BlockType.MOSSY_BRICK);

  // Smashable supply crates around the Crypt Courtyard
  world.setBlock(20, 2, 17, BlockType.WOOD_CRATE);
  world.setBlock(20, 2, 21, BlockType.WOOD_CRATE);
  world.setBlock(21, 2, 21, BlockType.WOOD_CRATE);

  // 9. Lush Forest Trees (positioned carefully around perimeter & groves to frame views nicely)
  placePineTree(world, 2, 3, 2);
  placeOakTree(world, 6, 3, 2, false);
  placePineTree(world, 2, 3, 6);
  placeOakTree(world, 2, 2, 12, true);
  placeOakTree(world, 1, 2, 18, false);
  placePineTree(world, 2, 2, 24);
  placeOakTree(world, 8, 2, 25, false);
  placePineTree(world, 26, 2, 10);
  placeOakTree(world, 26, 2, 25, false);
  placePineTree(world, 11, 2, 2);

  // 10. Natural Micro-Voxel Flora (Wildflowers, Toadstools, Tall Grass) on open grass
  for (let x = 1; x < WORLD_BLOCKS_X - 1; x++) {
    for (let z = 1; z < WORLD_BLOCKS_Z - 1; z++) {
      // Only scatter on open y=1 or y=2 grass blocks with empty air above
      for (const y of [1, 2]) {
        if (world.getBlockType(x, y, z) !== BlockType.GRASS) continue;
        if (world.getBlockType(x, y + 1, z) !== BlockType.AIR) continue;
        // Keep spawn area tidy
        if (Math.hypot(x - 7, z - 19) < 3.2) continue;

        const r = hash3(x * 13, y * 17, z * 23);
        if (r < 0.045) {
          world.setBlock(x, y + 1, z, BlockType.FLOWER_PATCH);
        } else if (r < 0.075 && (x < 10 || z > 21)) {
          world.setBlock(x, y + 1, z, BlockType.MUSHROOM_CLUSTER);
        } else if (r < 0.17) {
          world.setBlock(x, y + 1, z, BlockType.TALL_GRASS);
        }
      }
    }
  }

  // Southwest riverside crate cache
  world.setBlock(6, 2, 24, BlockType.WOOD_CRATE);
  world.setBlock(7, 2, 24, BlockType.WOOD_CRATE);

  return {
    heroSpawn: { x: 7.5, z: 17.3 },
    enemySpawns: [
      // Bridge & Courtyard scouts
      { type: 'zombie', x: 16.5, z: 14.5, patrolRadius: 2.4 },
      { type: 'skeleton', x: 19.5, z: 13.0, patrolRadius: 2.2 },
      // Elevated Ruined Bastion defenders
      { type: 'zombie', x: 16.8, z: 6.5, patrolRadius: 2.6 },
      { type: 'skeleton', x: 20.5, z: 5.5, patrolRadius: 2.0 },
      { type: 'zombie', x: 22.0, z: 7.2, patrolRadius: 2.2 },
      // Crypt Courtyard guardians
      { type: 'zombie', x: 20.5, z: 19.0, patrolRadius: 2.5 },
      { type: 'skeleton', x: 21.8, z: 17.2, patrolRadius: 2.0 },
      { type: 'zombie', x: 19.5, z: 21.2, patrolRadius: 2.2 },
      // Northwest Forest Hill guardian
      { type: 'zombie', x: 5.5, z: 5.5, patrolRadius: 2.0 },
    ],
  };
}
