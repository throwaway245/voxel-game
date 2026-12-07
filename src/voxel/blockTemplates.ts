import { VOXEL } from './palette';

export enum BlockType {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  COBBLESTONE = 3,
  MOSSY_BRICK = 4,
  STONE_BRICK = 5,
  STONE_PATH = 6,
  DARK_SLATE = 7,
  CHISELED_RUNE = 8,
  PILLAR = 9,
  OAK_LOG = 10,
  OAK_PLANKS = 11,
  OAK_LEAVES = 12,
  PINE_LEAVES = 13,
  BRIDGE_PLANK_X = 14,
  BRIDGE_PLANK_Z = 15,
  FENCE_POST = 16,
  STONE_STAIRS_N = 17,
  STONE_STAIRS_S = 18,
  STONE_STAIRS_E = 19,
  STONE_STAIRS_W = 20,
  WOOD_CRATE = 21,
  TORCH_POST = 22,
  SOUL_LANTERN = 23,
  CAMPFIRE = 24,
  CHEST_GOLD = 25,
  CHEST_GOLD_OPEN = 26,
  WATER = 27,
  RIVER_BED = 28,
  CRENELLATION = 29,
  FLOWER_PATCH = 30,
  MUSHROOM_CLUSTER = 31,
  TALL_GRASS = 32,
  BANNER_POST = 33,
  STEPPING_STONE = 34,
  LILY_WATER = 35,
  // Enhanced blocks
  SWAMP_GRASS = 36,
  SWAMP_WATER = 37,
  LAVA = 38,
  OBSIDIAN_BRICK = 39,
  REDSTONE_RUNE = 40,
  TNT_BARREL = 41,
  GLOW_MUSHROOM = 42,
  GOLD_PILE = 43,
  SKULL_ALTAR = 44,
  ANVIL = 45,
  BOOKSHELF = 46,
  IRON_BARS = 47,
  PORTAL_FRAME = 48,
  PORTAL_CORE_LOCKED = 49,
  PORTAL_CORE_OPEN = 50,
  MOSS_BOULDER = 51,
  TENT_CANOPY = 52,
  EMERALD_ORE = 53,
  SWAMP_LILY = 54,
  SWAMP_STEPPING = 55,
}

export interface BlockCatalogItem {
  type: BlockType;
  name: string;
  shortName: string;
  accent: string;
  secondary: string;
  category: 'terrain' | 'dungeon' | 'prop';
  rotatable?: boolean;
}

export const BUILDER_BLOCK_CATALOG: BlockCatalogItem[] = [
  { type: BlockType.GRASS, name: 'Sculpted Grass', shortName: 'Grass', accent: '#72ad39', secondary: '#724b2f', category: 'terrain' },
  { type: BlockType.SWAMP_GRASS, name: 'Soggy Bog Turf', shortName: 'Bog Turf', accent: '#4f7842', secondary: '#3e3229', category: 'terrain' },
  { type: BlockType.STONE_PATH, name: 'Flagstone Path', shortName: 'Flagstone', accent: '#a2a3a0', secondary: '#543520', category: 'terrain' },
  { type: BlockType.MOSS_BOULDER, name: 'Mossy Boulder', shortName: 'Boulder', accent: '#7e807f', secondary: '#5c8f35', category: 'terrain' },
  { type: BlockType.OAK_LOG, name: 'Carved Oak Log', shortName: 'Oak Log', accent: '#6e4e34', secondary: '#4b321e', category: 'terrain' },
  { type: BlockType.OAK_LEAVES, name: 'Volumetric Canopy', shortName: 'Leaves', accent: '#4d8625', secondary: '#6ca932', category: 'terrain' },
  { type: BlockType.WATER, name: 'Crystal Stream', shortName: 'Water', accent: '#35a7d6', secondary: '#2279a6', category: 'terrain' },
  { type: BlockType.LAVA, name: 'Molten Magma', shortName: 'Lava', accent: '#ffde59', secondary: '#ff6b1a', category: 'terrain' },

  { type: BlockType.MOSSY_BRICK, name: 'Mossy Ruin Brick', shortName: 'Moss Brick', accent: '#7e807f', secondary: '#5c8f35', category: 'dungeon' },
  { type: BlockType.OBSIDIAN_BRICK, name: 'Gilded Obsidian', shortName: 'Obsidian', accent: '#352c47', secondary: '#dca524', category: 'dungeon' },
  { type: BlockType.CHISELED_RUNE, name: 'Cyan Runestone', shortName: 'Runestone', accent: '#474e5c', secondary: '#38e5ff', category: 'dungeon' },
  { type: BlockType.REDSTONE_RUNE, name: 'Redstone Core', shortName: 'Redstone', accent: '#352c47', secondary: '#ff2e4c', category: 'dungeon' },
  { type: BlockType.PILLAR, name: 'Fluted Pillar', shortName: 'Pillar', accent: '#a2a3a0', secondary: '#3f4346', category: 'dungeon' },
  { type: BlockType.CRENELLATION, name: 'Parapet Merlon', shortName: 'Parapet', accent: '#a2a3a0', secondary: '#5d6162', category: 'dungeon' },
  { type: BlockType.STONE_STAIRS_N, name: '4-Step Stone Stairs', shortName: 'Stairs', accent: '#8f918e', secondary: '#5d6162', category: 'dungeon', rotatable: true },
  { type: BlockType.BRIDGE_PLANK_X, name: 'Timber Bridge Deck', shortName: 'Bridge', accent: '#ba8a52', secondary: '#59391f', category: 'dungeon', rotatable: true },
  { type: BlockType.IRON_BARS, name: 'Crypt Iron Grate', shortName: 'Iron Bars', accent: '#8f99a6', secondary: '#221c2e', category: 'dungeon' },

  { type: BlockType.WOOD_CRATE, name: 'Supply Crate', shortName: 'Crate', accent: '#ba8a52', secondary: '#484f59', category: 'prop' },
  { type: BlockType.TNT_BARREL, name: 'Explosive TNT', shortName: 'TNT', accent: '#d6342c', secondary: '#ebe6db', category: 'prop' },
  { type: BlockType.TORCH_POST, name: 'Torch Brazier', shortName: 'Torch', accent: '#ff9a24', secondary: '#484f59', category: 'prop' },
  { type: BlockType.SOUL_LANTERN, name: 'Soul Lantern', shortName: 'Lantern', accent: '#4df5e8', secondary: '#484f59', category: 'prop' },
  { type: BlockType.CAMPFIRE, name: 'Campfire Ring', shortName: 'Campfire', accent: '#ff5a1f', secondary: '#7e807f', category: 'prop' },
  { type: BlockType.GLOW_MUSHROOM, name: 'Spore Toadstool', shortName: 'Spore', accent: '#78ff9b', secondary: '#c973ff', category: 'prop' },
  { type: BlockType.BOOKSHELF, name: 'Arcane Bookshelf', shortName: 'Books', accent: '#9c6e3c', secondary: '#9e2a2b', category: 'prop' },
  { type: BlockType.GOLD_PILE, name: 'Treasure Hoard', shortName: 'Gold Pile', accent: '#fad24b', secondary: '#2cf27c', category: 'prop' },
  { type: BlockType.CHEST_GOLD, name: 'Treasure Chest', shortName: 'Chest', accent: '#fad24b', secondary: '#795128', category: 'prop' },
  { type: BlockType.BANNER_POST, name: 'Crimson Banner', shortName: 'Banner', accent: '#c22e36', secondary: '#fad24b', category: 'prop' },
  { type: BlockType.SKULL_ALTAR, name: 'Skull Brazier', shortName: 'Altar', accent: '#e8e2d3', secondary: '#4df5e8', category: 'prop' },
];

const STAIR_CYCLE = [
  BlockType.STONE_STAIRS_N,
  BlockType.STONE_STAIRS_E,
  BlockType.STONE_STAIRS_S,
  BlockType.STONE_STAIRS_W,
];

export function resolveRotatedBlockType(type: BlockType, rotation: number): BlockType {
  const r = ((rotation % 4) + 4) % 4;
  if (type === BlockType.STONE_STAIRS_N || type === BlockType.STONE_STAIRS_E || type === BlockType.STONE_STAIRS_S || type === BlockType.STONE_STAIRS_W) {
    const base = STAIR_CYCLE.indexOf(type);
    return STAIR_CYCLE[(base + r) % 4];
  }
  if (type === BlockType.BRIDGE_PLANK_X || type === BlockType.BRIDGE_PLANK_Z) {
    return r % 2 === 0 ? BlockType.BRIDGE_PLANK_X : BlockType.BRIDGE_PLANK_Z;
  }
  return type;
}

// Fast deterministic integer hash returning 0..1
export function hash3(x: number, y: number, z: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function isPassableFloraBlock(bType: BlockType): boolean {
  return (
    bType === BlockType.TALL_GRASS ||
    bType === BlockType.FLOWER_PATCH ||
    bType === BlockType.MUSHROOM_CLUSTER ||
    bType === BlockType.PORTAL_CORE_OPEN ||
    bType === BlockType.PORTAL_CORE_LOCKED
  );
}

/**
 * Evaluates a single micro-voxel (lx, ly, lz in 0..7) for a given 8×8×8 BlockType
 * placed at world block coordinate (bx, by, bz).
 */
export function sampleBlockVoxel(
  type: BlockType,
  lx: number,
  ly: number,
  lz: number,
  bx: number,
  by: number,
  bz: number,
): number {
  const gx = bx * 8 + lx;
  const gy = by * 8 + ly;
  const gz = bz * 8 + lz;
  const h = hash3(gx, gy, gz);

  switch (type) {
    case BlockType.AIR:
      return VOXEL.AIR;

    case BlockType.GRASS: {
      if (ly === 7) {
        if (h < 0.18) return VOXEL.GRASS_TIP;
        if (h < 0.56) return VOXEL.GRASS_BRIGHT;
        if (h < 0.88) return VOXEL.GRASS_MID;
        return VOXEL.GRASS_DARK;
      }
      const onEdge = lx === 0 || lx === 7 || lz === 0 || lz === 7;
      if (ly === 6) {
        if (onEdge) {
          return h < 0.6 ? VOXEL.GRASS_MID : VOXEL.GRASS_DARK;
        }
        return h < 0.5 ? VOXEL.DIRT_LIGHT : VOXEL.DIRT_MID;
      }
      if (ly === 5 && onEdge) {
        const overhang = hash3(gx, by * 8, gz);
        if (overhang < 0.45) {
          return h < 0.5 ? VOXEL.GRASS_DARK : VOXEL.GRASS_MID;
        }
      }
      if (h < 0.06 && ly <= 4) return VOXEL.PEBBLE_LIGHT;
      if (h < 0.34) return VOXEL.DIRT_LIGHT;
      if (h < 0.78) return VOXEL.DIRT_MID;
      return VOXEL.DIRT_DARK;
    }

    case BlockType.SWAMP_GRASS: {
      if (ly === 7) {
        if (h < 0.14) return VOXEL.MOSS_BRIGHT;
        if (h < 0.55) return VOXEL.SWAMP_GRASS_LIGHT;
        if (h < 0.88) return VOXEL.SWAMP_GRASS_DARK;
        return VOXEL.MUD_DARK;
      }
      const onEdge = lx === 0 || lx === 7 || lz === 0 || lz === 7;
      if (ly === 6 && onEdge) {
        return h < 0.6 ? VOXEL.SWAMP_GRASS_DARK : VOXEL.MOSS_DARK;
      }
      if (ly === 5 && onEdge && hash3(gx, by * 8, gz) < 0.48) {
        return VOXEL.MOSS_DARK;
      }
      return h < 0.35 ? VOXEL.DIRT_DARK : VOXEL.MUD_DARK;
    }

    case BlockType.DIRT: {
      if (h < 0.05) return VOXEL.PEBBLE_LIGHT;
      if (h < 0.35) return VOXEL.DIRT_LIGHT;
      if (h < 0.76) return VOXEL.DIRT_MID;
      return VOXEL.DIRT_DARK;
    }

    case BlockType.RIVER_BED: {
      if (ly === 7) {
        if (h < 0.25) return VOXEL.PEBBLE_LIGHT;
        if (h < 0.65) return VOXEL.SAND_WARM;
        return VOXEL.DIRT_LIGHT;
      }
      return h < 0.5 ? VOXEL.DIRT_MID : VOXEL.DIRT_DARK;
    }

    case BlockType.COBBLESTONE: {
      const cellX = Math.floor((lx + (ly >= 4 ? 2 : 0)) / 4);
      const cellY = Math.floor(ly / 4);
      const cellZ = Math.floor((lz + (ly >= 4 ? 2 : 0)) / 4);
      const seamY = ly === 0 || ly === 4;
      const seamX = (lx + (ly >= 4 ? 2 : 0)) % 4 === 0;
      const seamZ = (lz + (ly >= 4 ? 2 : 0)) % 4 === 0;

      const isOuterEdge = (lx === 0 || lx === 7) && (lz === 0 || lz === 7);
      if (isOuterEdge && (ly === 0 || ly === 4) && h < 0.4) {
        return VOXEL.MORTAR_DARK;
      }

      if (seamY || (seamX && (lz === 0 || lz === 7 || ly === 7)) || (seamZ && (lx === 0 || lx === 7 || ly === 7))) {
        return VOXEL.MORTAR_DARK;
      }
      const stoneH = hash3(bx * 3 + cellX, by * 3 + cellY, bz * 3 + cellZ);
      if (stoneH < 0.35) return VOXEL.STONE_LIGHT;
      if (stoneH < 0.75) return VOXEL.STONE_MID;
      return VOXEL.STONE_DARK;
    }

    case BlockType.STONE_BRICK:
    case BlockType.MOSSY_BRICK: {
      const mossy = type === BlockType.MOSSY_BRICK;
      const course = ly < 4 ? 0 : 1;
      const offset = course * 4;
      const isHJoint = ly === 3 || ly === 7;
      const isVJointX = (lx + offset) % 4 === 0;
      const isVJointZ = (lz + offset) % 4 === 0;
      const onFaceX = lx === 0 || lx === 7;
      const onFaceZ = lz === 0 || lz === 7;

      if (onFaceX && onFaceZ && (ly === 3 || ly === 7) && hash3(bx, by + ly, bz) < 0.65) {
        return VOXEL.AIR;
      }

      if (mossy) {
        const mossNoise = hash3(Math.floor(gx / 2), Math.floor(gy / 2), Math.floor(gz / 2));
        if (ly === 7 && mossNoise < 0.38) {
          return h < 0.6 ? VOXEL.MOSS_BRIGHT : VOXEL.MOSS_DARK;
        }
        if ((isHJoint || (onFaceX && isVJointZ) || (onFaceZ && isVJointX)) && mossNoise < 0.42) {
          return h < 0.5 ? VOXEL.MOSS_BRIGHT : VOXEL.MOSS_DARK;
        }
      }

      if (isHJoint && (onFaceX || onFaceZ)) return VOXEL.MORTAR_DARK;
      if (onFaceX && isVJointZ) return VOXEL.MORTAR_DARK;
      if (onFaceZ && isVJointX) return VOXEL.MORTAR_DARK;
      if (ly === 7 && (lx === 0 || lz === 0 || lx === 4 || lz === 4)) {
        if ((lx === 0 || lx === 4) && lz % 2 === 0) return VOXEL.MORTAR_DARK;
        if (lz === 0 || lz === 4) return VOXEL.MORTAR_DARK;
      }

      const brickId = hash3(bx * 2 + Math.floor((lx + offset) / 4), by * 2 + course, bz * 2 + Math.floor((lz + offset) / 4));
      if (brickId < 0.32) return VOXEL.STONE_LIGHT;
      if (brickId < 0.72) return VOXEL.STONE_MID;
      return VOXEL.STONE_DARK;
    }

    case BlockType.OBSIDIAN_BRICK: {
      const onFaceX = lx === 0 || lx === 7;
      const onFaceZ = lz === 0 || lz === 7;
      if (onFaceX && onFaceZ && (ly === 0 || ly === 7)) return VOXEL.GOLD_DARK;
      if (ly === 7 && (lx === 0 || lx === 7 || lz === 0 || lz === 7)) {
        return (lx + lz) % 3 === 0 ? VOXEL.GOLD_MID : VOXEL.OBSIDIAN_TRIM;
      }
      if ((ly === 3 || ly === 6) && (onFaceX || onFaceZ)) {
        return h < 0.18 ? VOXEL.AMETHYST_GLOW : VOXEL.OBSIDIAN;
      }
      if (h < 0.14) return VOXEL.OBSIDIAN_TRIM;
      if (h < 0.55) return VOXEL.OBSIDIAN_LIGHT;
      return VOXEL.OBSIDIAN;
    }

    case BlockType.EMERALD_ORE: {
      const onFace = lx === 0 || lx === 7 || ly === 0 || ly === 7 || lz === 0 || lz === 7;
      if (onFace && ((lx === 2 && ly === 5) || (lx === 5 && ly === 2) || (lz === 3 && ly === 4) || (lx === 4 && lz === 5 && ly === 7))) {
        return VOXEL.EMERALD_GLOW;
      }
      if (h < 0.3) return VOXEL.STONE_LIGHT;
      if (h < 0.7) return VOXEL.STONE_MID;
      return VOXEL.SLATE_MID;
    }

    case BlockType.STONE_PATH: {
      if (ly < 6) {
        return h < 0.5 ? VOXEL.DIRT_MID : VOXEL.DIRT_DARK;
      }
      const inStoneA = lx >= 1 && lx <= 3 && lz >= 1 && lz <= 4;
      const inStoneB = lx >= 5 && lx <= 7 && lz >= 0 && lz <= 3;
      const inStoneC = lx >= 0 && lx <= 3 && lz >= 6 && lz <= 7;
      const inStoneD = lx >= 4 && lx <= 6 && lz >= 5 && lz <= 7;
      const isPaver = inStoneA || inStoneB || inStoneC || inStoneD;

      if (ly === 7) {
        if (!isPaver) return VOXEL.AIR;
        const tileH = hash3(bx * 2 + (lx >> 2), 11, bz * 2 + (lz >> 2));
        if (tileH < 0.45) return VOXEL.STONE_LIGHT;
        if (tileH < 0.85) return VOXEL.STONE_MID;
        return VOXEL.PEBBLE_LIGHT;
      }
      if (isPaver) return VOXEL.STONE_DARK;
      return h < 0.32 ? VOXEL.MOSS_DARK : VOXEL.DIRT_DARK;
    }

    case BlockType.DARK_SLATE: {
      const seam = ly === 3 || ly === 7 || ((lx === 0 || lx === 4) && (lz === 0 || lz === 7));
      if (seam && (lx === 0 || lx === 7 || lz === 0 || lz === 7)) return VOXEL.SLATE_DARK;
      if (h < 0.25) return VOXEL.SLATE_LIGHT;
      if (h < 0.75) return VOXEL.SLATE_MID;
      return VOXEL.SLATE_DARK;
    }

    case BlockType.CHISELED_RUNE:
    case BlockType.REDSTONE_RUNE: {
      const isRed = type === BlockType.REDSTONE_RUNE;
      if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.AIR;

      if (ly === 7) {
        if (lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return isRed ? VOXEL.REDSTONE_GLOW : VOXEL.RUNE_BRIGHT;
        if ((lx === 2 || lx === 5) && lz >= 2 && lz <= 5) return isRed ? VOXEL.GOLD_MID : VOXEL.SLATE_LIGHT;
        if ((lz === 2 || lz === 5) && lx >= 2 && lx <= 5) return isRed ? VOXEL.GOLD_MID : VOXEL.SLATE_LIGHT;
        return VOXEL.SLATE_DARK;
      }

      const onFaceX = lx === 0 || lx === 7;
      const onFaceZ = lz === 0 || lz === 7;
      const u = onFaceX ? lz : lx;
      const isRunePattern =
        (ly === 5 && u >= 2 && u <= 5) ||
        (ly === 2 && u >= 2 && u <= 5) ||
        ((ly === 3 || ly === 4) && (u === 3 || u === 4));

      if ((onFaceX || onFaceZ) && isRunePattern) return VOXEL.AIR;

      const nearFaceX = lx === 1 || lx === 6;
      const nearFaceZ = lz === 1 || lz === 6;
      const uInner = nearFaceX ? lz : lx;
      const isInnerRune =
        (ly === 5 && uInner >= 2 && uInner <= 5) ||
        (ly === 2 && uInner >= 2 && uInner <= 5) ||
        ((ly === 3 || ly === 4) && (uInner === 3 || uInner === 4));
      if ((nearFaceX || nearFaceZ) && isInnerRune) {
        if (isRed) return ly === 3 || ly === 4 ? VOXEL.FLAME_CORE : VOXEL.REDSTONE_GLOW;
        return ly === 3 || ly === 4 ? VOXEL.RUNE_BRIGHT : VOXEL.RUNE_CYAN;
      }

      if (ly === 0 || ly === 6) return isRed ? VOXEL.OBSIDIAN_TRIM : VOXEL.SLATE_LIGHT;
      return h < 0.35 ? VOXEL.SLATE_MID : VOXEL.OBSIDIAN;
    }

    case BlockType.PILLAR: {
      if (ly === 0 || ly === 7) {
        if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.AIR;
        return ly === 7 ? VOXEL.STONE_LIGHT : VOXEL.STONE_DARK;
      }
      if (ly === 1 || ly === 6) {
        if (lx < 1 || lx > 6 || lz < 1 || lz > 6) return VOXEL.AIR;
        return VOXEL.STONE_MID;
      }
      if (lx < 1 || lx > 6 || lz < 1 || lz > 6) return VOXEL.AIR;
      const isFlute =
        ((lx === 1 || lx === 6) && (lz === 3 || lz === 4)) ||
        ((lz === 1 || lz === 6) && (lx === 3 || lx === 4));
      if (isFlute) return VOXEL.AIR;
      return h < 0.4 ? VOXEL.STONE_LIGHT : VOXEL.STONE_MID;
    }

    case BlockType.OAK_LOG: {
      if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.AIR;
      if (ly === 7 && lx >= 1 && lx <= 6 && lz >= 1 && lz <= 6) {
        const ring = Math.max(Math.abs(lx - 3.5), Math.abs(lz - 3.5));
        if (ring < 1.2) return VOXEL.OAK_PLANK_DARK;
        if (ring < 2.2) return VOXEL.OAK_PLANK_LIGHT;
        return VOXEL.OAK_PLANK_MID;
      }
      const ridge = (lx + lz + (ly >> 1)) % 2 === 0;
      return ridge || h < 0.4 ? VOXEL.OAK_BARK_LIGHT : VOXEL.OAK_BARK_DARK;
    }

    case BlockType.OAK_PLANKS: {
      const seam = ly === 0 || ly === 4 || (ly === 7 && (lz === 0 || lz === 4));
      if (seam) return VOXEL.TIMBER_BEAM;
      if (h < 0.35) return VOXEL.OAK_PLANK_LIGHT;
      if (h < 0.78) return VOXEL.OAK_PLANK_MID;
      return VOXEL.OAK_PLANK_DARK;
    }

    case BlockType.OAK_LEAVES:
    case BlockType.PINE_LEAVES: {
      const isPine = type === BlockType.PINE_LEAVES;
      const dx = Math.abs(lx - 3.5);
      const dy = Math.abs(ly - 3.5);
      const dz = Math.abs(lz - 3.5);
      const dist = dx + dy + dz;
      if (dist > 8.6) return VOXEL.AIR;
      if (dist > 7.2 && h < 0.55) return VOXEL.AIR;
      if (isPine) {
        if (ly >= 6) return VOXEL.PINE_LIGHT;
        return h < 0.5 ? VOXEL.PINE_LIGHT : VOXEL.PINE_DARK;
      }
      if (ly >= 6 && h < 0.7) return VOXEL.LEAF_SUN;
      if (ly <= 1 || h < 0.28) return VOXEL.LEAF_DEEP;
      return h < 0.55 ? VOXEL.LEAF_MID : VOXEL.LEAF_SUN;
    }

    case BlockType.BRIDGE_PLANK_X:
    case BlockType.BRIDGE_PLANK_Z: {
      const u = type === BlockType.BRIDGE_PLANK_X ? lx : lz;
      const v = type === BlockType.BRIDGE_PLANK_X ? lz : lx;
      if (ly === 5 || ly === 6) {
        if (v === 1 || v === 6) return VOXEL.TIMBER_BEAM;
        return VOXEL.AIR;
      }
      if (ly === 7) {
        if (u === 3 || u === 7) return VOXEL.AIR;
        if (v === 0 || v === 7) return VOXEL.TIMBER_BEAM;
        return h < 0.4 ? VOXEL.OAK_PLANK_LIGHT : VOXEL.OAK_PLANK_MID;
      }
      return VOXEL.AIR;
    }

    case BlockType.FENCE_POST: {
      if (lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
        if (ly === 7) return VOXEL.IRON_DARK;
        if (ly === 6) return VOXEL.OAK_PLANK_LIGHT;
        return ly % 2 === 0 ? VOXEL.TIMBER_BEAM : VOXEL.OAK_BARK_LIGHT;
      }
      if (ly === 0 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        return VOXEL.STONE_DARK;
      }
      return VOXEL.AIR;
    }

    case BlockType.STONE_STAIRS_N:
    case BlockType.STONE_STAIRS_S:
    case BlockType.STONE_STAIRS_E:
    case BlockType.STONE_STAIRS_W: {
      let progress = 0;
      if (type === BlockType.STONE_STAIRS_N) progress = 7 - lz;
      else if (type === BlockType.STONE_STAIRS_S) progress = lz;
      else if (type === BlockType.STONE_STAIRS_E) progress = lx;
      else progress = 7 - lx;

      const stepMaxY = Math.floor(progress / 2) * 2 + 1;
      if (ly > stepMaxY) return VOXEL.AIR;

      if (ly === stepMaxY) {
        if (h < 0.14) return VOXEL.MOSS_BRIGHT;
        return h < 0.6 ? VOXEL.STONE_LIGHT : VOXEL.STONE_MID;
      }
      if (progress % 2 === 0) return VOXEL.STONE_DARK;
      return VOXEL.STONE_MID;
    }

    case BlockType.WOOD_CRATE: {
      const edgeX = lx === 0 || lx === 7;
      const edgeY = ly === 0 || ly === 7;
      const edgeZ = lz === 0 || lz === 7;
      const edgeCount = (edgeX ? 1 : 0) + (edgeY ? 1 : 0) + (edgeZ ? 1 : 0);

      if (edgeCount === 3) return VOXEL.IRON_DARK;
      if (edgeCount === 2) {
        if ((lx === 1 || lx === 6 || ly === 1 || ly === 6 || lz === 1 || lz === 6) && h < 0.35) {
          return VOXEL.IRON_LIGHT;
        }
        return VOXEL.OAK_PLANK_LIGHT;
      }
      if (edgeCount === 1) {
        if (edgeZ && lx === ly) return VOXEL.OAK_PLANK_MID;
        if (edgeX && lz === ly) return VOXEL.OAK_PLANK_MID;
        return VOXEL.AIR;
      }
      return ly % 2 === 0 ? VOXEL.OAK_PLANK_DARK : VOXEL.OAK_PLANK_MID;
    }

    case BlockType.TNT_BARREL: {
      // Iconic Minecraft 8×8×8 sculpted TNT explosive block with white center band & glowing fuse tip!
      if (ly === 7) {
        if (lx === 3 && lz === 3) return VOXEL.FLAME_CORE;
        if ((lx === 4 && lz === 3) || (lx === 3 && lz === 4)) return VOXEL.FLAME_TIP;
        return VOXEL.AIR;
      }
      if (lx === 0 || lx === 7 || lz === 0 || lz === 7) {
        // Chamfered vertical sticks for dynamite bundle look!
        if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.AIR;
      }
      if (ly === 6) {
        if (lx >= 1 && lx <= 6 && lz >= 1 && lz <= 6) {
          if (lx === 3 && lz === 3) return VOXEL.CHARRED_WOOD;
          return (lx + lz) % 2 === 0 ? VOXEL.TNT_DARK : VOXEL.IRON_DARK;
        }
        return VOXEL.AIR;
      }
      if (ly === 2 || ly === 3 || ly === 4) {
        const onSide = lx === 0 || lx === 7 || lz === 0 || lz === 7;
        if (onSide && ly === 3) {
          const u = lx === 0 || lx === 7 ? lz : lx;
          if (u === 2 || u === 4 || u === 5) return VOXEL.CHARRED_WOOD; // stylized "TNT" lettering
        }
        return VOXEL.TNT_BAND;
      }
      return (lx + lz) % 2 === 0 ? VOXEL.TNT_RED : VOXEL.TNT_DARK;
    }

    case BlockType.TORCH_POST: {
      if (ly === 0 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) return VOXEL.STONE_DARK;
      if (ly >= 1 && ly <= 4 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
        return ly === 4 ? VOXEL.IRON_DARK : VOXEL.TIMBER_BEAM;
      }
      if (ly === 5 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        const isRim = lx === 2 || lx === 5 || lz === 2 || lz === 5;
        return isRim ? VOXEL.IRON_DARK : VOXEL.FLAME_TIP;
      }
      if (ly === 6 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return VOXEL.FLAME_CORE;
      if (ly === 7 && lx === 3 && lz === 4) return VOXEL.FLAME_MID;
      if (ly === 7 && lx === 4 && lz === 3) return VOXEL.FLAME_TIP;
      return VOXEL.AIR;
    }

    case BlockType.SOUL_LANTERN: {
      if (ly <= 1 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        if ((lx === 2 || lx === 5) && (lz === 2 || lz === 5) && ly === 1) return VOXEL.AIR;
        return VOXEL.SLATE_MID;
      }
      if (ly >= 2 && ly <= 3 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
        return VOXEL.IRON_DARK;
      }
      if (ly >= 4 && ly <= 6 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        const corner = (lx === 2 || lx === 5) && (lz === 2 || lz === 5);
        if (corner) return VOXEL.IRON_DARK;
        if (lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
          return ly === 5 ? VOXEL.RUNE_BRIGHT : VOXEL.SOUL_FLAME;
        }
        return VOXEL.AIR;
      }
      if (ly === 7 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        return VOXEL.IRON_LIGHT;
      }
      return VOXEL.AIR;
    }

    case BlockType.CAMPFIRE: {
      const dx = lx - 3.5;
      const dz = lz - 3.5;
      const dist = Math.hypot(dx, dz);
      if (ly === 0 && dist <= 3.7 && dist >= 2.2) {
        return h < 0.5 ? VOXEL.STONE_MID : VOXEL.STONE_DARK;
      }
      if (ly === 1 && dist <= 3.5 && dist >= 2.4 && h < 0.65) {
        return VOXEL.STONE_LIGHT;
      }
      if (ly === 0 && dist < 2.3) {
        return h < 0.4 ? VOXEL.FLAME_TIP : VOXEL.CHARRED_WOOD;
      }
      if (ly === 1 && ((lx >= 1 && lx <= 6 && (lz === 3 || lz === 4)) || (lz >= 1 && lz <= 6 && (lx === 3 || lx === 4)))) {
        return dist < 1.3 ? VOXEL.FLAME_MID : VOXEL.CHARRED_WOOD;
      }
      if (ly === 2 && dist < 1.8) return dist < 1.0 ? VOXEL.FLAME_CORE : VOXEL.FLAME_MID;
      if (ly === 3 && dist < 1.4) return dist < 0.8 ? VOXEL.FLAME_CORE : VOXEL.FLAME_MID;
      if (ly === 4 && dist < 1.0) return VOXEL.FLAME_MID;
      if (ly === 5 && lx === 3 && lz === 3) return VOXEL.FLAME_TIP;
      return VOXEL.AIR;
    }

    case BlockType.CHEST_GOLD: {
      if (lx < 1 || lx > 6 || lz < 1 || lz > 6 || ly > 5) return VOXEL.AIR;
      if (ly === 5 && (lx === 1 || lx === 6 || lz === 1 || lz === 6)) return VOXEL.AIR;
      if (lz === 6 && lx >= 3 && lx <= 4 && ly >= 2 && ly <= 3) {
        return ly === 3 ? VOXEL.GOLD_GLOW : VOXEL.GOLD_LIGHT;
      }
      const isBand = lx === 1 || lx === 6 || ly === 0 || ly === 3;
      if (isBand) {
        return (lx === 1 || lx === 6) && (lz === 1 || lz === 6) ? VOXEL.GOLD_MID : VOXEL.GOLD_LIGHT;
      }
      return ly >= 4 ? VOXEL.OAK_PLANK_MID : VOXEL.OAK_PLANK_DARK;
    }

    case BlockType.CHEST_GOLD_OPEN: {
      if (lx < 1 || lx > 6 || lz < 1 || lz > 6 || ly > 6) return VOXEL.AIR;
      if (ly <= 2) {
        const isWall = lx === 1 || lx === 6 || lz === 1 || lz === 6 || ly === 0;
        if (isWall) {
          return (lx === 1 || lx === 6) && (lz === 1 || lz === 6) ? VOXEL.GOLD_MID : VOXEL.OAK_PLANK_DARK;
        }
        return h < 0.35 ? VOXEL.GOLD_GLOW : h < 0.7 ? VOXEL.GOLD_LIGHT : VOXEL.EMERALD_GLOW;
      }
      if (lz <= 2 && ly >= 3 && ly <= 6) {
        if (lx === 1 || lx === 6 || ly === 6) return VOXEL.GOLD_LIGHT;
        return VOXEL.OAK_PLANK_MID;
      }
      return VOXEL.AIR;
    }

    case BlockType.WATER:
    case BlockType.LILY_WATER:
    case BlockType.SWAMP_WATER:
    case BlockType.SWAMP_LILY: {
      const isSwamp = type === BlockType.SWAMP_WATER || type === BlockType.SWAMP_LILY;
      const hasLily = type === BlockType.LILY_WATER || type === BlockType.SWAMP_LILY;
      if (hasLily && ly === 6) {
        const dx = lx - 3.5;
        const dz = lz - 3.5;
        const dist = Math.hypot(dx, dz);
        if (dist <= 2.6 && !(lx >= 4 && lz === 3)) {
          if (isSwamp && lx === 3 && lz === 4) return VOXEL.SPORE_GLOW;
          return dist < 1.3 ? VOXEL.GRASS_BRIGHT : VOXEL.LILY_GREEN;
        }
        return VOXEL.AIR;
      }
      if (ly > 5) return VOXEL.AIR;
      if (ly === 5) {
        if (!isSwamp && h < 0.07) return VOXEL.WATER_FOAM;
        if (isSwamp && h < 0.05) return VOXEL.LILY_GREEN;
        return isSwamp ? VOXEL.SWAMP_WATER_TOP : VOXEL.WATER_SURFACE;
      }
      return isSwamp ? VOXEL.SWAMP_WATER_DEEP : VOXEL.WATER_DEEP;
    }

    case BlockType.LAVA: {
      // Recessed glowing molten magma pool (ly=0..5)
      if (ly > 5) return VOXEL.AIR;
      if (ly === 5) {
        const wave = hash3(Math.floor(gx / 2), 9, Math.floor(gz / 2));
        if (wave < 0.24) return VOXEL.LAVA_CORE;
        if (wave < 0.72) return VOXEL.LAVA_MID;
        return VOXEL.LAVA_CRUST;
      }
      return VOXEL.LAVA_CRUST;
    }

    case BlockType.CRENELLATION: {
      if (ly <= 4) {
        if (ly === 4 && (lx === 0 || lx === 7 || lz === 0 || lz === 7)) return VOXEL.STONE_LIGHT;
        if (ly === 2 && (lx === 0 || lx === 7 || lz === 0 || lz === 7)) return VOXEL.MORTAR_DARK;
        return h < 0.45 ? VOXEL.STONE_MID : VOXEL.STONE_DARK;
      }
      if ((lx <= 3 && lz <= 3) || (lx >= 4 && lz >= 4)) {
        if (ly === 7 && h < 0.35) return VOXEL.MOSS_BRIGHT;
        return h < 0.5 ? VOXEL.STONE_LIGHT : VOXEL.STONE_MID;
      }
      return VOXEL.AIR;
    }

    case BlockType.FLOWER_PATCH: {
      const stem1 = lx === 2 && lz === 2;
      const stem2 = lx === 5 && lz === 5;
      const stem3 = lx === 6 && lz === 2;
      if (ly <= 1 && (stem1 || stem2 || stem3)) return VOXEL.GRASS_DARK;
      if (ly === 2) {
        if (stem1) return VOXEL.FLOWER_PETAL_RED;
        if (stem2) return VOXEL.FLOWER_PETAL_GOLD;
        if (stem3) return VOXEL.FLOWER_PETAL_BLUE;
      }
      if (ly === 0 && ((lx === 3 && lz === 2) || (lx === 4 && lz === 5))) return VOXEL.GRASS_BRIGHT;
      return VOXEL.AIR;
    }

    case BlockType.MUSHROOM_CLUSTER: {
      if (ly <= 2 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return VOXEL.MUSHROOM_STEM;
      if (ly === 3 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        const corner = (lx === 2 || lx === 5) && (lz === 2 || lz === 5);
        if (corner) return VOXEL.AIR;
        return (lx === 2 && lz === 3) || (lx === 5 && lz === 4) ? VOXEL.MUSHROOM_STEM : VOXEL.MUSHROOM_CAP;
      }
      if (ly === 4 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return VOXEL.MUSHROOM_CAP;
      if (ly === 0 && lx === 6 && lz === 6) return VOXEL.MUSHROOM_STEM;
      if (ly === 1 && lx >= 5 && lx <= 7 && lz >= 5 && lz <= 7 && (lx === 6 || lz === 6)) return VOXEL.MUSHROOM_CAP;
      return VOXEL.AIR;
    }

    case BlockType.GLOW_MUSHROOM: {
      // Giant luminous swamp spore toadstool!
      if (ly <= 4 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
        return ly === 4 ? VOXEL.SPORE_GLOW : VOXEL.BONE_DARK;
      }
      if (ly === 5 && lx >= 1 && lx <= 6 && lz >= 1 && lz <= 6) {
        const d = Math.hypot(lx - 3.5, lz - 3.5);
        if (d > 3.2) return VOXEL.AIR;
        if (d > 2.2) return VOXEL.SPORE_GLOW;
        return VOXEL.AMETHYST_GLOW;
      }
      if (ly === 6 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        if ((lx === 2 || lx === 5) && (lz === 2 || lz === 5)) return VOXEL.AIR;
        return h < 0.3 ? VOXEL.SPORE_GLOW : VOXEL.AMETHYST_GLOW;
      }
      return VOXEL.AIR;
    }

    case BlockType.TALL_GRASS: {
      const tuft =
        (lx === 1 && lz === 2 && ly <= 2) ||
        (lx === 2 && lz === 2 && ly <= 1) ||
        (lx === 5 && lz === 1 && ly <= 2) ||
        (lx === 6 && lz === 5 && ly <= 3) ||
        (lx === 5 && lz === 6 && ly <= 1) ||
        (lx === 2 && lz === 6 && ly <= 2);
      if (!tuft) return VOXEL.AIR;
      return ly >= 2 ? VOXEL.GRASS_TIP : VOXEL.GRASS_MID;
    }

    case BlockType.BANNER_POST: {
      if (lx === 3 && lz === 3) {
        return ly === 7 ? VOXEL.GOLD_LIGHT : VOXEL.TIMBER_BEAM;
      }
      if (ly === 6 && lz === 3 && lx >= 1 && lx <= 5) return VOXEL.GOLD_MID;
      if (lz === 4 && lx >= 2 && lx <= 4 && ly >= 2 && ly <= 6) {
        if (ly === 2 && lx === 3) return VOXEL.AIR;
        if (lx === 3 && (ly === 4 || ly === 5)) return VOXEL.GOLD_LIGHT;
        return ly % 2 === 0 ? VOXEL.BANNER_CRIMSON : VOXEL.BANNER_DARK;
      }
      return VOXEL.AIR;
    }

    case BlockType.STEPPING_STONE:
    case BlockType.SWAMP_STEPPING: {
      const isSwamp = type === BlockType.SWAMP_STEPPING;
      const dx = lx - 3.5;
      const dz = lz - 3.5;
      const dist = Math.hypot(dx, dz);
      if (ly <= 6 && dist <= 3.5) {
        if (ly === 6) return h < 0.25 ? VOXEL.MOSS_BRIGHT : VOXEL.STONE_LIGHT;
        return VOXEL.STONE_DARK;
      }
      if (ly <= 5) {
        if (isSwamp) return ly === 5 ? VOXEL.SWAMP_WATER_TOP : VOXEL.SWAMP_WATER_DEEP;
        return ly === 5 ? VOXEL.WATER_SURFACE : VOXEL.WATER_DEEP;
      }
      return VOXEL.AIR;
    }

    case BlockType.GOLD_PILE: {
      // Sculpted glittering pile of gold bars & glowing emerald shards!
      const d = Math.hypot(lx - 3.5, lz - 3.5);
      const maxH = Math.max(0, Math.round(4.6 - d * 1.15));
      if (ly >= maxH) return VOXEL.AIR;
      if (ly === maxH - 1 && h < 0.16) return VOXEL.EMERALD_GLOW;
      if (h < 0.22) return VOXEL.GOLD_GLOW;
      if (h < 0.65) return VOXEL.GOLD_LIGHT;
      return VOXEL.GOLD_MID;
    }

    case BlockType.SKULL_ALTAR: {
      // Dark slate altar pedestal with sculpted voxel skull & cyan soul eyes
      if (ly <= 2 && lx >= 1 && lx <= 6 && lz >= 1 && lz <= 6) {
        if (ly === 2 && (lx === 1 || lx === 6) && (lz === 1 || lz === 6)) return VOXEL.GOLD_DARK;
        return ly === 0 ? VOXEL.SLATE_DARK : VOXEL.SLATE_MID;
      }
      if (ly >= 3 && ly <= 6 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        if (ly === 6 && (lx === 2 || lx === 5) && (lz === 2 || lz === 5)) return VOXEL.AIR;
        if (ly === 3 && (lx === 2 || lx === 5)) return VOXEL.AIR; // jaw
        if (lz === 5 && ly === 4 && (lx === 2 || lx === 5)) return VOXEL.BONE_DARK;
        if (lz === 5 && ly === 5 && (lx === 2 || lx === 5)) return VOXEL.SOUL_FLAME; // glowing eye sockets
        return h < 0.3 ? VOXEL.BONE_DARK : VOXEL.BONE_LIGHT;
      }
      return VOXEL.AIR;
    }

    case BlockType.ANVIL: {
      // Classic Blacksmith Camp Anvil + glowing hot ember bar on top!
      if (ly === 0 && lx >= 1 && lx <= 6 && lz >= 2 && lz <= 5) return VOXEL.IRON_DARK;
      if (ly === 1 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) return VOXEL.IRON_DARK;
      if (ly === 2 && lx >= 3 && lx <= 4 && lz >= 2 && lz <= 5) return VOXEL.IRON_DARK;
      if ((ly === 3 || ly === 4) && lz >= 2 && lz <= 5) {
        if (ly === 4) {
          if (lx === 0 && (lz === 2 || lz === 5)) return VOXEL.AIR; // pointed horn
          return lx === 3 && lz === 3 ? VOXEL.GOLD_LIGHT : VOXEL.IRON_LIGHT;
        }
        if (lx >= 1 && lx <= 6) return VOXEL.IRON_DARK;
      }
      if (ly === 5 && lx >= 3 && lx <= 5 && lz === 3) return VOXEL.FLAME_MID; // glowing forged ingot!
      return VOXEL.AIR;
    }

    case BlockType.BOOKSHELF: {
      if (ly === 0 || ly === 3 || ly === 4 || ly === 7) {
        return VOXEL.OAK_PLANK_MID;
      }
      const onOuter = lx === 0 || lx === 7 || lz === 0 || lz === 7;
      if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.TIMBER_BEAM;
      if (onOuter) {
        const u = lx === 0 || lx === 7 ? lz : lx;
        if (u % 3 === 0) return VOXEL.BOOK_RED;
        if (u % 3 === 1) return VOXEL.BOOK_BLUE;
        return VOXEL.BOOK_GREEN;
      }
      return VOXEL.OAK_PLANK_DARK;
    }

    case BlockType.IRON_BARS: {
      if (ly === 0 || ly === 7) {
        if (lz === 3 || lz === 4) return VOXEL.IRON_DARK;
      }
      if (lz === 3 && (lx === 1 || lx === 3 || lx === 5 || lx === 7)) {
        return ly % 2 === 0 ? VOXEL.IRON_LIGHT : VOXEL.IRON_DARK;
      }
      return VOXEL.AIR;
    }

    case BlockType.PORTAL_FRAME: {
      if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.GOLD_DARK;
      if ((lx === 3 || lx === 4) && (ly === 3 || ly === 4) && (lz === 0 || lz === 7)) {
        return VOXEL.AMETHYST_GLOW;
      }
      return h < 0.35 ? VOXEL.OBSIDIAN_TRIM : VOXEL.OBSIDIAN;
    }

    case BlockType.PORTAL_CORE_LOCKED: {
      if (lz === 3 && (lx + ly) % 3 === 0 && h < 0.45) {
        return VOXEL.SLATE_DARK;
      }
      return VOXEL.AIR;
    }

    case BlockType.PORTAL_CORE_OPEN: {
      if (lz === 3 || lz === 4) {
        const swirl = (lx * 3 + ly * 2) % 5;
        if (swirl === 0) return VOXEL.RUNE_BRIGHT;
        if (swirl <= 2) return VOXEL.PORTAL_PURPLE;
        return VOXEL.AMETHYST_GLOW;
      }
      return VOXEL.AIR;
    }

    case BlockType.MOSS_BOULDER: {
      const dx = lx - 3.5;
      const dy = ly - 2.4;
      const dz = lz - 3.5;
      const r = Math.hypot(dx, dy * 1.25, dz);
      if (r > 3.6 + (h - 0.5) * 0.7) return VOXEL.AIR;
      if (ly >= 4 && h < 0.65) return VOXEL.MOSS_BRIGHT;
      if (ly === 3 && h < 0.3) return VOXEL.MOSS_DARK;
      return h < 0.4 ? VOXEL.STONE_LIGHT : VOXEL.STONE_MID;
    }

    case BlockType.TENT_CANOPY: {
      // Sloped warm cream & crimson adventurer camp awning roof!
      if (ly <= 2) return VOXEL.AIR;
      const slopeY = 3 + Math.min(3, Math.floor((7 - Math.abs(lx - 3.5) * 2) * 0.55));
      if (ly === slopeY || ly === slopeY + 1) {
        if (lz === 0 || lz === 7) return VOXEL.BANNER_CRIMSON;
        return lx % 2 === 0 ? VOXEL.CANVAS_CREAM : VOXEL.CANVAS_SHADOW;
      }
      return VOXEL.AIR;
    }
  }
}
