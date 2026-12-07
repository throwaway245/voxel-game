import { EnemyKind, StageId, WORLD_BLOCKS_X, WORLD_BLOCKS_Z } from './constants';
import { BlockType, hash3 } from './blockTemplates';
import { VoxelWorld } from './world';

export interface EnemySpawn {
  type: EnemyKind;
  x: number;
  z: number;
  patrolRadius: number;
  isBoss?: boolean;
  name?: string;
  title?: string;
  variant?: 'moss' | 'obsidian';
}

export interface DungeonLayoutResult {
  heroSpawn: { x: number; z: number };
  enemySpawns: EnemySpawn[];
  portalBlock: { bx: number; by: number; bz: number };
  anvilBlock: { bx: number; by: number; bz: number };
}

function seededHash(x: number, y: number, z: number, seed: number): number {
  return hash3(x + seed * 31, y + seed * 17, z + seed * 53);
}

function placeOakTree(world: VoxelWorld, tx: number, baseY: number, tz: number, seed: number, tall = false): void {
  const trunkH = tall ? 3 : 2;
  for (let dy = 0; dy < trunkH; dy++) {
    world.setBlock(tx, baseY + dy, tz, BlockType.OAK_LOG);
  }
  const canopyBase = baseY + trunkH;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const corner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
      if (corner && seededHash(tx + dx, canopyBase, tz + dz, seed) < 0.35) continue;
      world.setBlock(tx + dx, canopyBase, tz + dz, BlockType.OAK_LEAVES);
    }
  }
  world.setBlock(tx, canopyBase + 1, tz, BlockType.OAK_LEAVES);
  if (seededHash(tx, canopyBase + 1, tz, seed) > 0.3) {
    world.setBlock(tx + 1, canopyBase + 1, tz, BlockType.OAK_LEAVES);
  }
  if (seededHash(tx + 3, canopyBase + 1, tz, seed) > 0.4) {
    world.setBlock(tx, canopyBase + 1, tz - 1, BlockType.OAK_LEAVES);
  }
}

function placePineTree(world: VoxelWorld, tx: number, baseY: number, tz: number): void {
  world.setBlock(tx, baseY, tz, BlockType.OAK_LOG);
  world.setBlock(tx, baseY + 1, tz, BlockType.OAK_LOG);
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

function placeExitPortal(world: VoxelWorld, cx: number, baseY: number, cz: number): { bx: number; by: number; bz: number } {
  // 3-wide, 4-tall towering sculpted ancient obsidian portal archway (2-block-tall vortex doorway!)
  for (let dx = -1; dx <= 1; dx++) {
    world.setBlock(cx + dx, baseY, cz, BlockType.PORTAL_FRAME);
    world.setBlock(cx + dx, baseY + 3, cz, BlockType.PORTAL_FRAME);
  }
  for (let dy = 1; dy <= 2; dy++) {
    world.setBlock(cx - 1, baseY + dy, cz, BlockType.PORTAL_FRAME);
    world.setBlock(cx + 1, baseY + dy, cz, BlockType.PORTAL_FRAME);
    world.setBlock(cx, baseY + dy, cz, BlockType.PORTAL_CORE_LOCKED);
  }
  world.portal = { bx: cx, by: baseY + 1, bz: cz, unlocked: false };
  return { bx: cx, by: baseY + 1, bz: cz };
}

export function unlockWorldPortal(world: VoxelWorld): boolean {
  if (!world.portal || world.portal.unlocked) return false;
  world.portal.unlocked = true;
  world.setBlock(world.portal.bx, world.portal.by, world.portal.bz, BlockType.PORTAL_CORE_OPEN, true);
  world.setBlock(world.portal.bx, world.portal.by + 1, world.portal.bz, BlockType.PORTAL_CORE_OPEN, true);
  return true;
}

// =========================================================================
// STAGE 1: CREEPER WOODS BASTION (Enhanced Original Classic Diorama!)
// =========================================================================
function generateCreeperWoods(world: VoxelWorld, seed: number): DungeonLayoutResult {
  const isRiverCell = (x: number, z: number): boolean => {
    const centerX = 9.4 + (z / 27) * 2.8 + Math.sin(z * 0.22 - 1.2) * 0.9;
    const halfWidth = z >= 14 && z <= 17 ? 1.4 : 1.32;
    return Math.abs(x - centerX) < halfWidth;
  };

  for (let x = 0; x < WORLD_BLOCKS_X; x++) {
    for (let z = 0; z < WORLD_BLOCKS_Z; z++) {
      if (isRiverCell(x, z)) {
        world.setBlock(x, 0, z, BlockType.RIVER_BED);
        const lily = seededHash(x, 7, z, seed) < 0.17 && !(z >= 13 && z <= 17) && !(z >= 22 && z <= 23);
        world.setBlock(x, 1, z, lily ? BlockType.LILY_WATER : BlockType.WATER);
      } else {
        world.setBlock(x, 0, z, x === 0 || z === 0 ? BlockType.COBBLESTONE : BlockType.DIRT);
        world.setBlock(x, 1, z, BlockType.GRASS);
      }
    }
  }

  // Northwest Elevated Forest Hill (x=1..7, z=1..8)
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
  world.setBlock(4, 2, 8, BlockType.STONE_STAIRS_N);
  world.setBlock(5, 2, 8, BlockType.STONE_STAIRS_N);
  for (let x = 3; x <= 4; x++) {
    for (let z = 4; z <= 5; z++) {
      world.setBlock(x, 2, z, BlockType.STONE_PATH);
    }
  }
  world.setBlock(3, 3, 4, BlockType.CHEST_GOLD);
  world.setBlock(2, 3, 4, BlockType.TORCH_POST);
  world.setBlock(4, 3, 3, BlockType.GOLD_PILE);
  world.setBlock(5, 3, 3, BlockType.MUSHROOM_CLUSTER);

  // Flagstone Roads
  const carvePath = (x: number, z: number) => {
    if (x < 0 || x >= WORLD_BLOCKS_X || z < 0 || z >= WORLD_BLOCKS_Z) return;
    if (!isRiverCell(x, z)) world.setBlock(x, 1, z, BlockType.STONE_PATH);
  };
  for (let x = 4; x <= 11; x++) {
    carvePath(x, 15);
    carvePath(x, 16);
  }
  for (let z = 16; z <= 21; z++) {
    carvePath(6, z);
    carvePath(7, z);
    carvePath(8, z);
  }
  for (let z = 9; z <= 15; z++) {
    carvePath(4, z);
    carvePath(5, z);
  }
  for (let x = 14; x <= 21; x++) {
    carvePath(x, 15);
    carvePath(x, 16);
  }
  for (let z = 11; z <= 15; z++) {
    carvePath(15, z);
    carvePath(16, z);
    carvePath(17, z);
  }

  // Timber Bridge spanning Central River (z=15..16, x=10..14)
  for (let x = 10; x <= 14; x++) {
    for (let z = 15; z <= 16; z++) {
      if (isRiverCell(x, z) || (x >= 11 && x <= 13)) {
        world.setBlock(x, 1, z, BlockType.BRIDGE_PLANK_X);
      } else {
        world.setBlock(x, 1, z, BlockType.STONE_PATH);
      }
    }
  }
  for (const [ax, az] of [[10, 14], [10, 17], [14, 14], [14, 17]]) {
    world.setBlock(ax, 1, az, BlockType.COBBLESTONE);
  }
  world.setBlock(10, 2, 14, BlockType.TORCH_POST);
  world.setBlock(10, 2, 17, BlockType.FENCE_POST);
  world.setBlock(14, 2, 14, BlockType.TORCH_POST);
  world.setBlock(14, 2, 17, BlockType.FENCE_POST);

  // Southern Stepping Stones (z=22..23)
  for (let x = 9; x <= 14; x++) {
    if (isRiverCell(x, 22)) world.setBlock(x, 1, 22, BlockType.STEPPING_STONE);
    if (isRiverCell(x, 23)) world.setBlock(x, 1, 23, BlockType.STEPPING_STONE);
  }

  // Hero's Enhanced Adventurer Camp (Southwest) with Campfire, Blacksmith Anvil & Awning Tent!
  world.setBlock(7, 2, 19, BlockType.CAMPFIRE);
  world.setBlock(5, 2, 20, BlockType.ANVIL);
  // Small open-front camp awning posts + canopy at x=3..4, z=18..19
  world.setBlock(3, 2, 18, BlockType.FENCE_POST);
  world.setBlock(3, 2, 20, BlockType.FENCE_POST);
  world.setBlock(3, 3, 18, BlockType.TENT_CANOPY);
  world.setBlock(3, 3, 19, BlockType.TENT_CANOPY);
  world.setBlock(3, 3, 20, BlockType.TENT_CANOPY);
  world.setBlock(4, 2, 18, BlockType.WOOD_CRATE);
  world.setBlock(5, 2, 18, BlockType.WOOD_CRATE);
  world.setBlock(5, 3, 18, BlockType.WOOD_CRATE);
  world.setBlock(9, 2, 20, BlockType.WOOD_CRATE);
  world.setBlock(9, 2, 18, BlockType.BANNER_POST);
  world.setBlock(4, 2, 21, BlockType.TORCH_POST);

  // Northern Elevated Ruined Bastion & Watchtower (x=13..25, z=2..9)
  for (let x = 13; x <= 25; x++) {
    for (let z = 2; z <= 9; z++) {
      if (isRiverCell(x, z)) continue;
      world.setBlock(x, 1, z, BlockType.COBBLESTONE);
      const isBorder = x === 13 || x === 25 || z === 2 || z === 9;
      world.setBlock(x, 2, z, isBorder ? BlockType.MOSSY_BRICK : BlockType.STONE_BRICK);
    }
  }
  // Wide ceremonial 4-step Stone Stairs ascending to Bastion
  world.setBlock(15, 2, 10, BlockType.STONE_STAIRS_N);
  world.setBlock(16, 2, 10, BlockType.STONE_STAIRS_N);
  world.setBlock(17, 2, 10, BlockType.STONE_STAIRS_N);
  world.setBlock(14, 2, 10, BlockType.MOSSY_BRICK);
  world.setBlock(14, 3, 10, BlockType.TORCH_POST);
  world.setBlock(18, 2, 10, BlockType.MOSSY_BRICK);
  world.setBlock(18, 3, 10, BlockType.TORCH_POST);

  // Rear Bastion Curtain Wall with Exit Portal framed inside the breach!
  for (let x = 13; x <= 25; x++) {
    if (x >= 16 && x <= 18) continue;
    world.setBlock(x, 3, 2, BlockType.MOSSY_BRICK);
    if (x !== 15 && x !== 19) {
      world.setBlock(x, 4, 2, x === 20 ? BlockType.EMERALD_ORE : BlockType.STONE_BRICK);
      world.setBlock(x, 5, 2, BlockType.CRENELLATION);
    } else {
      world.setBlock(x, 4, 2, BlockType.CRENELLATION);
    }
  }
  const portalBlock = placeExitPortal(world, 17, 2, 2);

  // West Bastion Wall
  for (let z = 3; z <= 8; z++) {
    if (z === 5 || z === 6) continue;
    world.setBlock(13, 3, z, BlockType.MOSSY_BRICK);
    if (z <= 4) world.setBlock(13, 4, z, BlockType.CRENELLATION);
  }

  // NE Corner Ruined Watchtower (x=21..25, z=2..6)
  for (let x = 21; x <= 25; x++) {
    for (let z = 2; z <= 6; z++) {
      const perimeter = x === 21 || x === 25 || z === 2 || z === 6;
      if (perimeter) {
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
  world.setBlock(23, 3, 4, BlockType.CHEST_GOLD);
  world.setBlock(24, 3, 3, BlockType.CHISELED_RUNE);
  world.setBlock(24, 4, 3, BlockType.CHISELED_RUNE);
  world.setBlock(24, 3, 5, BlockType.GOLD_PILE);
  world.setBlock(22, 3, 3, BlockType.WOOD_CRATE);
  world.setBlock(22, 3, 5, BlockType.WOOD_CRATE);

  // Bastion Courtyard Pillars, Banners & TNT Barrel!
  world.setBlock(14, 3, 7, BlockType.PILLAR);
  world.setBlock(14, 4, 7, BlockType.PILLAR);
  world.setBlock(19, 3, 7, BlockType.PILLAR);
  world.setBlock(19, 4, 7, BlockType.PILLAR);
  world.setBlock(15, 3, 3, BlockType.BANNER_POST);
  world.setBlock(19, 3, 3, BlockType.BANNER_POST);
  world.setBlock(14, 3, 4, BlockType.TNT_BARREL);
  world.setBlock(20, 3, 8, BlockType.WOOD_CRATE);
  world.setBlock(21, 3, 8, BlockType.TNT_BARREL);

  // Southeast Crypt Courtyard & Soul-Lantern Shrine (x=18..25, z=15..23)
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
  for (const [px, pz] of [[18, 15], [25, 15], [18, 23], [25, 23], [21, 15], [21, 23]]) {
    world.setBlock(px, 2, pz, BlockType.PILLAR);
    world.setBlock(px, 3, pz, BlockType.PILLAR);
  }
  world.setBlock(19, 2, 16, BlockType.SOUL_LANTERN);
  world.setBlock(19, 2, 22, BlockType.SOUL_LANTERN);
  world.setBlock(24, 2, 16, BlockType.SOUL_LANTERN);
  world.setBlock(24, 2, 22, BlockType.SOUL_LANTERN);

  // Raised Crypt Altar + Golden Chest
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

  // Courtyard Crates & Explosive TNT Barrel!
  world.setBlock(20, 2, 17, BlockType.WOOD_CRATE);
  world.setBlock(20, 2, 18, BlockType.TNT_BARREL);
  world.setBlock(20, 2, 21, BlockType.WOOD_CRATE);
  world.setBlock(21, 2, 21, BlockType.WOOD_CRATE);

  // Bonus Secret Crate + Chest Cache in deep SW glade
  world.setBlock(6, 2, 24, BlockType.WOOD_CRATE);
  world.setBlock(7, 2, 24, BlockType.WOOD_CRATE);
  world.setBlock(15, 2, 24, BlockType.CHEST_GOLD);
  world.setBlock(14, 2, 24, BlockType.TORCH_POST);
  world.setBlock(16, 2, 25, BlockType.MOSS_BOULDER);

  // Roadside explosive barrel ambush near bridge exit
  world.setBlock(16, 2, 13, BlockType.TNT_BARREL);
  world.setBlock(19, 2, 12, BlockType.MOSS_BOULDER);
  world.setBlock(7, 2, 11, BlockType.MOSS_BOULDER);

  // Trees
  placePineTree(world, 2, 3, 2);
  placeOakTree(world, 6, 3, 2, seed, false);
  placePineTree(world, 2, 3, 6);
  placeOakTree(world, 2, 2, 12, seed, true);
  placeOakTree(world, 1, 2, 18, seed, false);
  placePineTree(world, 2, 2, 24);
  placeOakTree(world, 8, 2, 25, seed, false);
  placePineTree(world, 26, 2, 10);
  placeOakTree(world, 26, 2, 25, seed, false);
  placePineTree(world, 11, 2, 2);

  // Seeded Flora & Boulders
  for (let x = 1; x < WORLD_BLOCKS_X - 1; x++) {
    for (let z = 1; z < WORLD_BLOCKS_Z - 1; z++) {
      for (const y of [1, 2]) {
        if (world.getBlockType(x, y, z) !== BlockType.GRASS) continue;
        if (world.getBlockType(x, y + 1, z) !== BlockType.AIR) continue;
        if (Math.hypot(x - 7, z - 19) < 3.5) continue;
        if (Math.hypot(x - 15, z - 24) < 2.2) continue;

        const r = seededHash(x * 13, y * 17, z * 23, seed);
        if (r < 0.05) world.setBlock(x, y + 1, z, BlockType.FLOWER_PATCH);
        else if (r < 0.08 && (x < 10 || z > 21)) world.setBlock(x, y + 1, z, BlockType.MUSHROOM_CLUSTER);
        else if (r < 0.18) world.setBlock(x, y + 1, z, BlockType.TALL_GRASS);
      }
    }
  }

  return {
    heroSpawn: { x: 7.5, z: 17.3 },
    portalBlock,
    anvilBlock: { bx: 5, by: 2, bz: 20 },
    enemySpawns: [
      // Bridge & Courtyard scouts
      { type: 'zombie', x: 16.5, z: 14.5, patrolRadius: 2.2 },
      { type: 'creeper', x: 18.0, z: 13.0, patrolRadius: 2.4 },
      { type: 'skeleton', x: 20.5, z: 12.6, patrolRadius: 2.0 },
      // Elevated Ruined Bastion defenders + STAGE BOSS!
      { type: 'golem', x: 17.0, z: 5.8, patrolRadius: 2.2, isBoss: true, name: 'MOSS-STONE GOLEM', title: 'Ancient Bastion Warden', variant: 'moss' },
      { type: 'skeleton', x: 20.5, z: 4.5, patrolRadius: 1.8 },
      { type: 'vindicator', x: 22.5, z: 7.5, patrolRadius: 1.8 },
      // Crypt Courtyard guardians
      { type: 'zombie', x: 20.4, z: 19.2, patrolRadius: 2.2 },
      { type: 'skeleton', x: 21.8, z: 17.0, patrolRadius: 1.8 },
      { type: 'creeper', x: 19.6, z: 20.8, patrolRadius: 2.0 },
      { type: 'vindicator', x: 21.5, z: 20.2, patrolRadius: 1.8 },
      // Northwest Forest Hill & Southern Cache
      { type: 'zombie', x: 5.5, z: 5.5, patrolRadius: 1.8 },
      { type: 'creeper', x: 15.2, z: 22.2, patrolRadius: 1.8 },
    ],
  };
}

// =========================================================================
// STAGE 2: SOGGY SWAMP HOLLOW (Twilight Boardwalks & Bioluminescent Spores)
// =========================================================================
function generateSoggySwamp(world: VoxelWorld, seed: number): DungeonLayoutResult {
  const isIsland = (x: number, z: number): boolean => {
    // SW Camp Island
    if (Math.hypot((x - 6.0) / 5.2, (z - 21.0) / 5.0) < 1.0) return true;
    // NW Spore Grove Island
    if (Math.hypot((x - 6.5) / 5.0, (z - 6.5) / 4.8) < 1.0) return true;
    // Central Ritual Atoll
    if (Math.hypot((x - 14.2) / 4.2, (z - 14.2) / 4.2) < 1.0) return true;
    // SE Witch Shrine Island
    if (Math.hypot((x - 21.5) / 4.8, (z - 20.8) / 4.8) < 1.0) return true;
    // NE Necromancer Dais Island
    if (Math.hypot((x - 20.5) / 6.2, (z - 6.8) / 5.4) < 1.0) return true;
    return false;
  };

  for (let x = 0; x < WORLD_BLOCKS_X; x++) {
    for (let z = 0; z < WORLD_BLOCKS_Z; z++) {
      if (isIsland(x, z)) {
        world.setBlock(x, 0, z, BlockType.DIRT);
        world.setBlock(x, 1, z, BlockType.SWAMP_GRASS);
      } else {
        world.setBlock(x, 0, z, BlockType.RIVER_BED);
        const lily = seededHash(x, 19, z, seed) < 0.22;
        world.setBlock(x, 1, z, lily ? BlockType.SWAMP_LILY : BlockType.SWAMP_WATER);
      }
    }
  }

  // Timber boardwalk bridges connecting all 5 swamp islands cleanly!
  // 1. SW Camp -> Central Atoll (x=9..12, z=17..18) + ramp north (x=11..12, z=15..18)
  for (let x = 8; x <= 13; x++) {
    world.setBlock(x, 1, 18, BlockType.BRIDGE_PLANK_X);
    world.setBlock(x, 1, 19, BlockType.BRIDGE_PLANK_X);
  }
  for (let z = 15; z <= 19; z++) {
    world.setBlock(12, 1, z, BlockType.BRIDGE_PLANK_Z);
    world.setBlock(13, 1, z, BlockType.BRIDGE_PLANK_Z);
  }
  // 2. SW Camp -> NW Spore Grove (x=5..6, z=10..17)
  for (let z = 10; z <= 17; z++) {
    world.setBlock(5, 1, z, BlockType.BRIDGE_PLANK_Z);
    world.setBlock(6, 1, z, BlockType.BRIDGE_PLANK_Z);
  }
  // 3. Central Atoll -> SE Witch Island (x=16..19, z=16..17)
  for (let x = 16; x <= 19; x++) {
    world.setBlock(x, 1, 16, BlockType.BRIDGE_PLANK_X);
    world.setBlock(x, 1, 17, BlockType.BRIDGE_PLANK_X);
  }
  // 4. NW Spore Grove -> NE Necromancer Island (x=10..15, z=6..7)
  for (let x = 10; x <= 15; x++) {
    world.setBlock(x, 1, 6, BlockType.BRIDGE_PLANK_X);
    world.setBlock(x, 1, 7, BlockType.BRIDGE_PLANK_X);
  }
  // 5. Central Atoll -> NE Necromancer Island (stepping stone causeway at x=16..17, z=10..13)
  for (let z = 10; z <= 13; z++) {
    world.setBlock(16, 1, z, BlockType.BRIDGE_PLANK_Z);
    world.setBlock(17, 1, z, BlockType.BRIDGE_PLANK_Z);
  }
  // 6. SE Witch Island -> NE stepping stones (x=22..23, z=11..16)
  for (let z = 11; z <= 16; z++) {
    world.setBlock(22, 1, z, BlockType.SWAMP_STEPPING);
    world.setBlock(23, 1, z, BlockType.SWAMP_STEPPING);
  }

  // SW Camp Island
  for (let x = 4; x <= 8; x++) {
    for (let z = 19; z <= 22; z++) {
      world.setBlock(x, 1, z, BlockType.STONE_PATH);
    }
  }
  world.setBlock(6, 2, 22, BlockType.CAMPFIRE);
  world.setBlock(4, 2, 21, BlockType.ANVIL);
  world.setBlock(3, 2, 20, BlockType.WOOD_CRATE);
  world.setBlock(3, 2, 22, BlockType.TORCH_POST);
  world.setBlock(8, 2, 22, BlockType.BANNER_POST);
  world.setBlock(9, 2, 20, BlockType.SOUL_LANTERN);

  // Central Ritual Atoll
  for (let x = 12; x <= 16; x++) {
    for (let z = 12; z <= 16; z++) {
      if (Math.hypot(x - 14, z - 14) < 2.6) {
        world.setBlock(x, 1, z, (x + z) % 2 === 0 ? BlockType.DARK_SLATE : BlockType.MOSSY_BRICK);
      }
    }
  }
  world.setBlock(14, 2, 14, BlockType.SKULL_ALTAR);
  world.setBlock(12, 2, 13, BlockType.GLOW_MUSHROOM);
  world.setBlock(16, 2, 15, BlockType.TNT_BARREL);
  world.setBlock(13, 2, 16, BlockType.WOOD_CRATE);

  // NW Bioluminescent Spore Grove (Chest #1)
  for (let x = 4; x <= 8; x++) {
    for (let z = 4; z <= 8; z++) {
      if (Math.hypot(x - 6, z - 6) < 2.3) world.setBlock(x, 1, z, BlockType.STONE_PATH);
    }
  }
  world.setBlock(5, 2, 5, BlockType.CHEST_GOLD);
  world.setBlock(4, 2, 4, BlockType.GLOW_MUSHROOM);
  world.setBlock(8, 2, 4, BlockType.GLOW_MUSHROOM);
  world.setBlock(4, 2, 8, BlockType.SOUL_LANTERN);
  world.setBlock(7, 2, 8, BlockType.WOOD_CRATE);
  world.setBlock(8, 2, 7, BlockType.TNT_BARREL);

  // SE Witch Bookshelf Ruin Island (Chest #2)
  for (let x = 19; x <= 24; x++) {
    for (let z = 18; z <= 23; z++) {
      world.setBlock(x, 1, z, (x + z) % 2 === 0 ? BlockType.OAK_PLANKS : BlockType.MOSSY_BRICK);
    }
  }
  world.setBlock(22, 2, 19, BlockType.BOOKSHELF);
  world.setBlock(23, 2, 19, BlockType.BOOKSHELF);
  world.setBlock(24, 2, 20, BlockType.BOOKSHELF);
  world.setBlock(22, 2, 21, BlockType.CHEST_GOLD);
  world.setBlock(20, 2, 22, BlockType.GLOW_MUSHROOM);
  world.setBlock(19, 2, 19, BlockType.SOUL_LANTERN);
  world.setBlock(23, 2, 22, BlockType.WOOD_CRATE);
  world.setBlock(21, 2, 18, BlockType.TNT_BARREL);

  // NE Elevated Necromancer Boss Dais (x=16..25, z=2..10) + Chest #3 + Portal
  for (let x = 16; x <= 25; x++) {
    for (let z = 2; z <= 9; z++) {
      const border = x === 16 || x === 25 || z === 2 || z === 9;
      world.setBlock(x, 1, z, BlockType.DARK_SLATE);
      world.setBlock(x, 2, z, border ? BlockType.MOSSY_BRICK : (x + z) % 2 === 0 ? BlockType.DARK_SLATE : BlockType.OBSIDIAN_BRICK);
    }
  }
  // West stairs (from NW bridge) & South stairs (from Central bridge)
  world.setBlock(15, 2, 6, BlockType.STONE_STAIRS_E);
  world.setBlock(15, 2, 7, BlockType.STONE_STAIRS_E);
  world.setBlock(16, 2, 10, BlockType.STONE_STAIRS_N);
  world.setBlock(17, 2, 10, BlockType.STONE_STAIRS_N);

  for (const [px, pz] of [[17, 3], [24, 3], [17, 8], [24, 8]]) {
    world.setBlock(px, 3, pz, BlockType.PILLAR);
    world.setBlock(px, 4, pz, BlockType.SOUL_LANTERN);
  }
  const portalBlock = placeExitPortal(world, 21, 2, 2);
  world.setBlock(24, 3, 5, BlockType.CHEST_GOLD);
  world.setBlock(24, 3, 6, BlockType.GOLD_PILE);
  world.setBlock(19, 3, 3, BlockType.SKULL_ALTAR);
  world.setBlock(23, 3, 3, BlockType.SKULL_ALTAR);
  world.setBlock(18, 3, 5, BlockType.TNT_BARREL);
  world.setBlock(22, 3, 8, BlockType.WOOD_CRATE);

  // Bonus Chest #4 on mini south-central islet
  world.setBlock(14, 1, 24, BlockType.MOSSY_BRICK);
  world.setBlock(15, 1, 24, BlockType.MOSSY_BRICK);
  world.setBlock(14, 1, 23, BlockType.SWAMP_STEPPING);
  world.setBlock(14, 1, 22, BlockType.SWAMP_STEPPING);
  world.setBlock(14, 1, 21, BlockType.SWAMP_STEPPING);
  world.setBlock(15, 1, 21, BlockType.SWAMP_STEPPING);
  world.setBlock(16, 1, 21, BlockType.SWAMP_STEPPING);
  world.setBlock(17, 1, 21, BlockType.SWAMP_STEPPING);
  world.setBlock(15, 2, 24, BlockType.CHEST_GOLD);
  world.setBlock(14, 2, 24, BlockType.GLOW_MUSHROOM);

  // Framing Bog Pines & Oaks
  placePineTree(world, 2, 2, 23);
  placePineTree(world, 2, 2, 5);
  placeOakTree(world, 9, 2, 3, seed, false);
  placePineTree(world, 25, 2, 22);
  placeOakTree(world, 10, 2, 24, seed, false);

  // Scatter bioluminescent mushrooms & marsh tufts
  for (let x = 1; x < WORLD_BLOCKS_X - 1; x++) {
    for (let z = 1; z < WORLD_BLOCKS_Z - 1; z++) {
      if (world.getBlockType(x, 1, z) !== BlockType.SWAMP_GRASS) continue;
      if (world.getBlockType(x, 2, z) !== BlockType.AIR) continue;
      if (Math.hypot(x - 6, z - 20) < 3.2) continue;
      const r = seededHash(x * 19, 3, z * 29, seed);
      if (r < 0.055) world.setBlock(x, 2, z, BlockType.GLOW_MUSHROOM);
      else if (r < 0.11) world.setBlock(x, 2, z, BlockType.MUSHROOM_CLUSTER);
      else if (r < 0.2) world.setBlock(x, 2, z, BlockType.TALL_GRASS);
    }
  }

  return {
    heroSpawn: { x: 6.5, z: 20.0 },
    portalBlock,
    anvilBlock: { bx: 4, by: 2, bz: 21 },
    enemySpawns: [
      { type: 'zombie', x: 13.5, z: 13.2, patrolRadius: 2.0 },
      { type: 'creeper', x: 15.2, z: 14.8, patrolRadius: 2.0 },
      { type: 'skeleton', x: 14.8, z: 12.6, patrolRadius: 1.8 },
      { type: 'zombie', x: 6.5, z: 7.2, patrolRadius: 2.0 },
      { type: 'vindicator', x: 7.4, z: 5.2, patrolRadius: 1.8 },
      { type: 'skeleton', x: 20.5, z: 20.0, patrolRadius: 2.0 },
      { type: 'creeper', x: 21.8, z: 22.0, patrolRadius: 1.8 },
      { type: 'zombie', x: 20.0, z: 21.6, patrolRadius: 2.0 },
      // NE Boss Arena: Bog Necromancer!
      { type: 'necromancer', x: 21.0, z: 5.8, patrolRadius: 2.6, isBoss: true, name: 'BOG NECROMANCER', title: 'Sovereign of Soulfire' },
      { type: 'skeleton', x: 18.8, z: 7.2, patrolRadius: 1.8 },
      { type: 'vindicator', x: 22.5, z: 7.0, patrolRadius: 1.8 },
      { type: 'creeper', x: 19.5, z: 4.5, patrolRadius: 1.6 },
    ],
  };
}

// =========================================================================
// STAGE 3: OBSIDIAN CRYPT CITADEL (Lava Channels, Gilded Vaults & Arch-Golem)
// =========================================================================
function generateObsidianCrypt(world: VoxelWorld, seed: number): DungeonLayoutResult {
  const isLavaChannel = (x: number, z: number): boolean => {
    // Dramatic twin magma moats flanking central citadel corridor & separating boss dais!
    if (z >= 10 && z <= 12 && (x < 12 || x > 15)) return true;
    if (x >= 8 && x <= 10 && z >= 13 && z <= 25) return true;
    if (x >= 17 && x <= 19 && z >= 13 && z <= 25) return true;
    if (x === 1 || x === 26 || z === 1 || z === 26) return true;
    return false;
  };

  for (let x = 0; x < WORLD_BLOCKS_X; x++) {
    for (let z = 0; z < WORLD_BLOCKS_Z; z++) {
      if (x === 0 || x === 27 || z === 0 || z === 27) {
        world.setBlock(x, 0, z, BlockType.OBSIDIAN_BRICK);
        world.setBlock(x, 1, z, BlockType.OBSIDIAN_BRICK);
        if (z === 0 || x === 0) {
          world.setBlock(x, 2, z, BlockType.OBSIDIAN_BRICK);
          world.setBlock(x, 3, z, BlockType.CRENELLATION);
        }
        continue;
      }
      if (isLavaChannel(x, z)) {
        world.setBlock(x, 0, z, BlockType.OBSIDIAN_BRICK);
        world.setBlock(x, 1, z, BlockType.LAVA);
      } else {
        world.setBlock(x, 0, z, BlockType.DARK_SLATE);
        const checker = (x + z) % 2 === 0;
        world.setBlock(x, 1, z, checker ? BlockType.OBSIDIAN_BRICK : BlockType.DARK_SLATE);
      }
    }
  }

  // Grand Obsidian Stone Bridges spanning lava moats!
  // Center -> West Library Vault (x=8..10, z=18..19)
  for (let x = 8; x <= 10; x++) {
    world.setBlock(x, 1, 18, BlockType.STONE_BRICK);
    world.setBlock(x, 1, 19, BlockType.STONE_BRICK);
  }
  // Center -> East Treasure Vault (x=17..19, z=18..19)
  for (let x = 17; x <= 19; x++) {
    world.setBlock(x, 1, 18, BlockType.STONE_BRICK);
    world.setBlock(x, 1, 19, BlockType.STONE_BRICK);
  }
  // Central Grand Bridge North to Boss Dais (x=12..15, z=10..12)
  for (let x = 12; x <= 15; x++) {
    for (let z = 10; z <= 12; z++) {
      world.setBlock(x, 1, z, x === 12 || x === 15 ? BlockType.OBSIDIAN_BRICK : BlockType.STONE_BRICK);
    }
  }
  // Side stair bridges from vaults up toward boss hall
  for (let z = 10; z <= 12; z++) {
    world.setBlock(4, 1, z, BlockType.STONE_BRICK);
    world.setBlock(5, 1, z, BlockType.STONE_BRICK);
    world.setBlock(22, 1, z, BlockType.STONE_BRICK);
    world.setBlock(23, 1, z, BlockType.STONE_BRICK);
  }

  // Entry Camp Sanctuary (South-Center, x=11..16, z=21..25)
  world.setBlock(14, 2, 24, BlockType.CAMPFIRE);
  world.setBlock(12, 2, 24, BlockType.ANVIL);
  world.setBlock(11, 2, 22, BlockType.BANNER_POST);
  world.setBlock(16, 2, 22, BlockType.BANNER_POST);
  world.setBlock(11, 2, 15, BlockType.TORCH_POST);
  world.setBlock(16, 2, 15, BlockType.TORCH_POST);
  world.setBlock(11, 2, 20, BlockType.WOOD_CRATE);
  world.setBlock(16, 2, 20, BlockType.WOOD_CRATE);
  world.setBlock(13, 2, 14, BlockType.TNT_BARREL);

  // West Arcane Library Vault (x=2..7, z=13..25) — Chest #1
  for (let z = 15; z <= 23; z += 2) {
    world.setBlock(2, 2, z, BlockType.BOOKSHELF);
    world.setBlock(2, 3, z, BlockType.BOOKSHELF);
  }
  world.setBlock(3, 2, 14, BlockType.SOUL_LANTERN);
  world.setBlock(3, 2, 24, BlockType.SOUL_LANTERN);
  world.setBlock(4, 2, 23, BlockType.CHEST_GOLD);
  world.setBlock(5, 2, 23, BlockType.GOLD_PILE);
  world.setBlock(6, 2, 16, BlockType.TNT_BARREL);
  world.setBlock(6, 2, 22, BlockType.WOOD_CRATE);
  world.setBlock(4, 2, 18, BlockType.CHISELED_RUNE);

  // East Gilded Treasure Vault (x=20..25, z=13..25) — Chest #2
  world.setBlock(24, 2, 22, BlockType.CHEST_GOLD);
  world.setBlock(24, 2, 20, BlockType.GOLD_PILE);
  world.setBlock(24, 2, 23, BlockType.GOLD_PILE);
  world.setBlock(23, 2, 23, BlockType.GOLD_PILE);
  world.setBlock(25, 2, 16, BlockType.REDSTONE_RUNE);
  world.setBlock(25, 3, 16, BlockType.REDSTONE_RUNE);
  world.setBlock(25, 2, 21, BlockType.REDSTONE_RUNE);
  world.setBlock(25, 3, 21, BlockType.REDSTONE_RUNE);
  world.setBlock(21, 2, 15, BlockType.TORCH_POST);
  world.setBlock(21, 2, 23, BlockType.TORCH_POST);
  world.setBlock(21, 2, 20, BlockType.TNT_BARREL);
  world.setBlock(22, 2, 16, BlockType.WOOD_CRATE);

  // North Raised Obsidian Throne Dais (x=3..24, z=2..9) — BOSS ARENA!
  for (let x = 3; x <= 24; x++) {
    for (let z = 2; z <= 8; z++) {
      const border = x === 3 || x === 24 || z === 2 || z === 8;
      world.setBlock(
        x,
        2,
        z,
        border
          ? BlockType.OBSIDIAN_BRICK
          : (x + z) % 2 === 0
            ? BlockType.DARK_SLATE
            : BlockType.STONE_BRICK,
      );
    }
  }
  // Wide Grand Center Stairs + Side Stairs
  for (const sx of [12, 13, 14, 15, 4, 5, 22, 23]) {
    world.setBlock(sx, 2, 9, BlockType.STONE_STAIRS_N);
  }
  // Framing Redstone Runestone Pillars & Crimson Banners
  for (const [px, pz] of [[7, 4], [20, 4], [7, 7], [20, 7], [11, 3], [16, 3]]) {
    world.setBlock(px, 3, pz, BlockType.PILLAR);
    world.setBlock(px, 4, pz, px === 11 || px === 16 ? BlockType.REDSTONE_RUNE : BlockType.TORCH_POST);
  }
  world.setBlock(10, 3, 2, BlockType.BANNER_POST);
  world.setBlock(17, 3, 2, BlockType.BANNER_POST);
  const portalBlock = placeExitPortal(world, 13, 2, 2);

  // Twin Vault Chests flanking the Boss Throne!
  world.setBlock(4, 3, 3, BlockType.CHEST_GOLD);
  world.setBlock(5, 3, 3, BlockType.GOLD_PILE);
  world.setBlock(23, 3, 3, BlockType.CHEST_GOLD);
  world.setBlock(22, 3, 3, BlockType.GOLD_PILE);

  // Strategic TNT barrels in boss room for thrilling micro-voxel combat!
  world.setBlock(9, 3, 6, BlockType.TNT_BARREL);
  world.setBlock(18, 3, 6, BlockType.TNT_BARREL);
  world.setBlock(10, 3, 4, BlockType.WOOD_CRATE);
  world.setBlock(17, 3, 4, BlockType.WOOD_CRATE);

  // Subtle seeded decorative iron grates & glowing crates
  if (seededHash(1, 2, 3, seed) > 0.4) {
    world.setBlock(12, 2, 16, BlockType.WOOD_CRATE);
    world.setBlock(15, 2, 16, BlockType.WOOD_CRATE);
  }

  return {
    heroSpawn: { x: 13.8, z: 22.2 },
    portalBlock,
    anvilBlock: { bx: 12, by: 2, bz: 24 },
    enemySpawns: [
      // Central Gauntlet
      { type: 'vindicator', x: 13.5, z: 16.5, patrolRadius: 2.0 },
      { type: 'skeleton', x: 14.8, z: 14.2, patrolRadius: 1.6 },
      { type: 'creeper', x: 12.6, z: 13.5, patrolRadius: 1.5 },
      // West Library
      { type: 'skeleton', x: 5.0, z: 17.5, patrolRadius: 1.8 },
      { type: 'zombie', x: 5.5, z: 20.5, patrolRadius: 2.0 },
      { type: 'vindicator', x: 4.8, z: 15.0, patrolRadius: 1.8 },
      // East Gold Vault
      { type: 'vindicator', x: 22.0, z: 19.5, patrolRadius: 2.0 },
      { type: 'creeper', x: 22.8, z: 17.2, patrolRadius: 1.8 },
      { type: 'skeleton', x: 22.5, z: 21.5, patrolRadius: 1.8 },
      // North Boss Dais: OBSIDIAN ARCH-GOLEM!
      { type: 'golem', x: 13.8, z: 5.6, patrolRadius: 2.8, isBoss: true, name: 'OBSIDIAN ARCH-GOLEM', title: 'Heart of the Forge', variant: 'obsidian' },
      { type: 'vindicator', x: 9.2, z: 5.2, patrolRadius: 2.0 },
      { type: 'skeleton', x: 18.6, z: 5.2, patrolRadius: 1.8 },
      { type: 'creeper', x: 15.8, z: 6.8, patrolRadius: 1.8 },
    ],
  };
}

export function generateDungeonWorld(
  world: VoxelWorld,
  stage: StageId = 'woods',
  seed = 1042,
): DungeonLayoutResult {
  world.clear();
  if (stage === 'swamp') return generateSoggySwamp(world, seed);
  if (stage === 'crypt') return generateObsidianCrypt(world, seed);
  return generateCreeperWoods(world, seed);
}
