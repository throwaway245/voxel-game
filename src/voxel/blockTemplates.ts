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
}

export interface BlockCatalogItem {
  type: BlockType;
  name: string;
  shortName: string;
  accent: string;
  secondary: string;
  category: 'terrain' | 'dungeon' | 'prop';
}

export const BUILDER_BLOCK_CATALOG: BlockCatalogItem[] = [
  { type: BlockType.GRASS, name: 'Sculpted Grass', shortName: 'Grass', accent: '#6ea838', secondary: '#724b2f', category: 'terrain' },
  { type: BlockType.MOSSY_BRICK, name: 'Mossy Ruin Brick', shortName: 'Moss Brick', accent: '#7d7f7d', secondary: '#5c8b34', category: 'dungeon' },
  { type: BlockType.STONE_PATH, name: 'Flagstone Path', shortName: 'Flagstone', accent: '#9c9d9a', secondary: '#573722', category: 'terrain' },
  { type: BlockType.CHISELED_RUNE, name: 'Chiseled Runestone', shortName: 'Runestone', accent: '#464c59', secondary: '#38e5ff', category: 'dungeon' },
  { type: BlockType.PILLAR, name: 'Fluted Pillar', shortName: 'Pillar', accent: '#9c9d9a', secondary: '#434648', category: 'dungeon' },
  { type: BlockType.STONE_STAIRS_N, name: '4-Step Stone Stairs', shortName: 'Stairs', accent: '#8f918e', secondary: '#5f6262', category: 'dungeon' },
  { type: BlockType.OAK_LOG, name: 'Carved Oak Log', shortName: 'Oak Log', accent: '#6b4c32', secondary: '#4d3420', category: 'terrain' },
  { type: BlockType.OAK_LEAVES, name: 'Volumetric Canopy', shortName: 'Leaves', accent: '#4d8425', secondary: '#69a531', category: 'terrain' },
  { type: BlockType.WOOD_CRATE, name: 'Supply Crate', shortName: 'Crate', accent: '#b68650', secondary: '#4a5059', category: 'prop' },
  { type: BlockType.TORCH_POST, name: 'Torch Brazier', shortName: 'Torch', accent: '#ff9a24', secondary: '#4a5059', category: 'prop' },
  { type: BlockType.CAMPFIRE, name: 'Campfire Ring', shortName: 'Campfire', accent: '#ff5a1f', secondary: '#7d7f7d', category: 'prop' },
  { type: BlockType.CHEST_GOLD, name: 'Treasure Chest', shortName: 'Chest', accent: '#f7cf47', secondary: '#7a522a', category: 'prop' },
];

// Fast deterministic integer hash returning 0..1
export function hash3(x: number, y: number, z: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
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
      // Top lush turf layer with subtle micro variation
      if (ly === 7) {
        if (h < 0.18) return VOXEL.GRASS_TIP;
        if (h < 0.56) return VOXEL.GRASS_BRIGHT;
        if (h < 0.88) return VOXEL.GRASS_MID;
        return VOXEL.GRASS_DARK;
      }
      // Organic grass lip overhanging sides on ly=6 and scalloped drops to ly=5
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
      // Subsoil with scattered embedded pebbles
      if (h < 0.06 && ly <= 4) return VOXEL.PEBBLE_LIGHT;
      if (h < 0.34) return VOXEL.DIRT_LIGHT;
      if (h < 0.78) return VOXEL.DIRT_MID;
      return VOXEL.DIRT_DARK;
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
      // Sculpted rough cobblestones with dark mortar crevices
      const cellX = Math.floor((lx + (ly >= 4 ? 2 : 0)) / 4);
      const cellY = Math.floor(ly / 4);
      const cellZ = Math.floor((lz + (ly >= 4 ? 2 : 0)) / 4);
      const seamY = ly === 0 || ly === 4;
      const seamX = (lx + (ly >= 4 ? 2 : 0)) % 4 === 0;
      const seamZ = (lz + (ly >= 4 ? 2 : 0)) % 4 === 0;

      // Subtle bevel/chip on outer corners of cobble blocks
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

      // Subtle architectural micro-voxel chisel on exposed corner edges for crisp 8x8x8 depth
      if (onFaceX && onFaceZ && (ly === 3 || ly === 7) && hash3(bx, by + ly, bz) < 0.65) {
        return VOXEL.AIR;
      }

      // Moss creep along mortar seams and top surface
      if (mossy) {
        const mossNoise = hash3(Math.floor(gx / 2), Math.floor(gy / 2), Math.floor(gz / 2));
        if (ly === 7 && mossNoise < 0.38) {
          return h < 0.6 ? VOXEL.MOSS_BRIGHT : VOXEL.MOSS_DARK;
        }
        if ((isHJoint || (onFaceX && isVJointZ) || (onFaceZ && isVJointX)) && mossNoise < 0.42) {
          return h < 0.5 ? VOXEL.MOSS_BRIGHT : VOXEL.MOSS_DARK;
        }
      }

      // Mortar lines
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

    case BlockType.STONE_PATH: {
      // Recessed micro-voxel flagstone path: soil base 0..6, raised rounded stone slabs at ly=7
      if (ly < 6) {
        return h < 0.5 ? VOXEL.DIRT_MID : VOXEL.DIRT_DARK;
      }
      // Define 2x2 irregular stepping flagstones inside the 8x8 block
      const inStoneA = lx >= 1 && lx <= 3 && lz >= 1 && lz <= 4;
      const inStoneB = lx >= 5 && lx <= 7 && lz >= 0 && lz <= 3;
      const inStoneC = lx >= 0 && lx <= 3 && lz >= 6 && lz <= 7;
      const inStoneD = lx >= 4 && lx <= 6 && lz >= 5 && lz <= 7;
      const isPaver = inStoneA || inStoneB || inStoneC || inStoneD;

      if (ly === 7) {
        if (!isPaver) return VOXEL.AIR; // True 1-voxel recessed mortar crevices!
        const tileH = hash3(bx * 2 + (lx >> 2), 11, bz * 2 + (lz >> 2));
        if (tileH < 0.45) return VOXEL.STONE_LIGHT;
        if (tileH < 0.85) return VOXEL.STONE_MID;
        return VOXEL.PEBBLE_LIGHT;
      }
      // ly === 6 bed beneath crevices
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

    case BlockType.CHISELED_RUNE: {
      // Chamfered vertical obsidian/slate corners
      if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.AIR;

      // Top glowing crystal inlay recessed 1 voxel in center
      if (ly === 7) {
        if (lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return VOXEL.RUNE_BRIGHT;
        if ((lx === 2 || lx === 5) && lz >= 2 && lz <= 5) return VOXEL.SLATE_LIGHT;
        if ((lz === 2 || lz === 5) && lx >= 2 && lx <= 5) return VOXEL.SLATE_LIGHT;
        return VOXEL.SLATE_DARK;
      }

      // Glowing rune sigil recessed on all 4 sides
      const onFaceX = lx === 0 || lx === 7;
      const onFaceZ = lz === 0 || lz === 7;
      const u = onFaceX ? lz : lx;
      const isRunePattern =
        (ly === 5 && u >= 2 && u <= 5) ||
        (ly === 2 && u >= 2 && u <= 5) ||
        ((ly === 3 || ly === 4) && (u === 3 || u === 4));

      if ((onFaceX || onFaceZ) && isRunePattern) {
        // Carve 1 voxel deep so the glowing rune shines from inside the recess!
        return VOXEL.AIR;
      }
      const nearFaceX = lx === 1 || lx === 6;
      const nearFaceZ = lz === 1 || lz === 6;
      const uInner = nearFaceX ? lz : lx;
      const isInnerRune =
        (ly === 5 && uInner >= 2 && uInner <= 5) ||
        (ly === 2 && uInner >= 2 && uInner <= 5) ||
        ((ly === 3 || ly === 4) && (uInner === 3 || uInner === 4));
      if ((nearFaceX || nearFaceZ) && isInnerRune) {
        return ly === 3 || ly === 4 ? VOXEL.RUNE_BRIGHT : VOXEL.RUNE_CYAN;
      }

      if (ly === 0 || ly === 6) return VOXEL.SLATE_LIGHT;
      return h < 0.35 ? VOXEL.SLATE_MID : VOXEL.OBSIDIAN;
    }

    case BlockType.PILLAR: {
      // Base and capital (ly 0 and 7): 8x8 chamfered square
      if (ly === 0 || ly === 7) {
        if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.AIR;
        return ly === 7 ? VOXEL.STONE_LIGHT : VOXEL.STONE_DARK;
      }
      // Molding collar (ly 1 and 6): 6x6
      if (ly === 1 || ly === 6) {
        if (lx < 1 || lx > 6 || lz < 1 || lz > 6) return VOXEL.AIR;
        return VOXEL.STONE_MID;
      }
      // Fluted shaft (ly 2..5): 6x6 with recessed vertical center flutes!
      if (lx < 1 || lx > 6 || lz < 1 || lz > 6) return VOXEL.AIR;
      const isFlute =
        ((lx === 1 || lx === 6) && (lz === 3 || lz === 4)) ||
        ((lz === 1 || lz === 6) && (lx === 3 || lx === 4));
      if (isFlute) return VOXEL.AIR;
      return h < 0.4 ? VOXEL.STONE_LIGHT : VOXEL.STONE_MID;
    }

    case BlockType.OAK_LOG: {
      // Rounded chamfered 8x8 tree trunk
      if ((lx === 0 || lx === 7) && (lz === 0 || lz === 7)) return VOXEL.AIR;
      // Top rings if exposed
      if (ly === 7 && lx >= 1 && lx <= 6 && lz >= 1 && lz <= 6) {
        const ring = Math.max(Math.abs(lx - 3.5), Math.abs(lz - 3.5));
        if (ring < 1.2) return VOXEL.OAK_PLANK_DARK;
        if (ring < 2.2) return VOXEL.OAK_PLANK_LIGHT;
        return VOXEL.OAK_PLANK_MID;
      }
      // Bark vertical ridges
      const ridge = (lx + lz + (ly >> 1)) % 2 === 0;
      return ridge || h < 0.4 ? VOXEL.OAK_BARK_LIGHT : VOXEL.OAK_BARK_DARK;
    }

    case BlockType.OAK_PLANKS: {
      // Horizontal plank boards with recessed dark seams
      const seam = ly === 0 || ly === 4 || (ly === 7 && (lz === 0 || lz === 4));
      if (seam) return VOXEL.TIMBER_BEAM;
      if (h < 0.35) return VOXEL.OAK_PLANK_LIGHT;
      if (h < 0.78) return VOXEL.OAK_PLANK_MID;
      return VOXEL.OAK_PLANK_DARK;
    }

    case BlockType.OAK_LEAVES:
    case BlockType.PINE_LEAVES: {
      const isPine = type === BlockType.PINE_LEAVES;
      // Volumetric scalloped leaf cluster: keep dense interior, carve corners & organic pockets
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
      // X-aligned bridge runs along X (planks span Z), Z-aligned bridge runs along Z (planks span X)
      const u = type === BlockType.BRIDGE_PLANK_X ? lx : lz; // direction of travel
      const v = type === BlockType.BRIDGE_PLANK_X ? lz : lx; // across width
      // Support stringer beams at ly=5..6
      if (ly === 5 || ly === 6) {
        if (v === 1 || v === 6) return VOXEL.TIMBER_BEAM;
        return VOXEL.AIR;
      }
      // Deck planks at ly=7 with 1-voxel gaps between every 3-voxel plank!
      if (ly === 7) {
        if (u === 3 || u === 7) return VOXEL.AIR; // gap revealing water underneath!
        if (v === 0 || v === 7) return VOXEL.TIMBER_BEAM; // side curb
        return h < 0.4 ? VOXEL.OAK_PLANK_LIGHT : VOXEL.OAK_PLANK_MID;
      }
      return VOXEL.AIR;
    }

    case BlockType.FENCE_POST: {
      // Sturdy 2x2 center post (lx=3..4, lz=3..4) with carved cap
      if (lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
        if (ly === 7) return VOXEL.IRON_DARK;
        if (ly === 6) return VOXEL.OAK_PLANK_LIGHT;
        return ly % 2 === 0 ? VOXEL.TIMBER_BEAM : VOXEL.OAK_BARK_LIGHT;
      }
      // Lower stone plinth at ly=0
      if (ly === 0 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        return VOXEL.STONE_DARK;
      }
      return VOXEL.AIR;
    }

    case BlockType.STONE_STAIRS_N:
    case BlockType.STONE_STAIRS_S:
    case BlockType.STONE_STAIRS_E:
    case BlockType.STONE_STAIRS_W: {
      // Genuine 4-step micro-voxel staircase inside 1 block (each step is 2×2 voxels!)
      let progress = 0;
      if (type === BlockType.STONE_STAIRS_N) progress = 7 - lz; // rises toward -Z
      else if (type === BlockType.STONE_STAIRS_S) progress = lz; // rises toward +Z
      else if (type === BlockType.STONE_STAIRS_E) progress = lx; // rises toward +X
      else progress = 7 - lx; // rises toward -X

      const stepMaxY = Math.floor(progress / 2) * 2 + 1; // 1, 3, 5, 7
      if (ly > stepMaxY) return VOXEL.AIR;

      // Highlight top tread of each step
      if (ly === stepMaxY) {
        if (h < 0.14) return VOXEL.MOSS_BRIGHT;
        return h < 0.6 ? VOXEL.STONE_LIGHT : VOXEL.STONE_MID;
      }
      // Riser shadow
      if (progress % 2 === 0) return VOXEL.STONE_DARK;
      return VOXEL.STONE_MID;
    }

    case BlockType.WOOD_CRATE: {
      // Sculpted 8x8x8 dungeon supply crate with recessed interior panels & iron corners!
      const edgeX = lx === 0 || lx === 7;
      const edgeY = ly === 0 || ly === 7;
      const edgeZ = lz === 0 || lz === 7;
      const edgeCount = (edgeX ? 1 : 0) + (edgeY ? 1 : 0) + (edgeZ ? 1 : 0);

      // Corner iron brackets
      if (edgeCount === 3) return VOXEL.IRON_DARK;
      // Timber outer frame rails
      if (edgeCount === 2) {
        if ((lx === 1 || lx === 6 || ly === 1 || ly === 6 || lz === 1 || lz === 6) && h < 0.35) {
          return VOXEL.IRON_LIGHT;
        }
        return VOXEL.OAK_PLANK_LIGHT;
      }
      // Recess the outer skin of the 6x6 face panel by 1 voxel to give real depth!
      if (edgeCount === 1) {
        // Keep diagonal brace across the recessed face!
        if (edgeZ && lx === ly) return VOXEL.OAK_PLANK_MID;
        if (edgeX && lz === ly) return VOXEL.OAK_PLANK_MID;
        return VOXEL.AIR;
      }
      // Recessed inner wooden planks (1..6)
      return (ly % 2 === 0) ? VOXEL.OAK_PLANK_DARK : VOXEL.OAK_PLANK_MID;
    }

    case BlockType.TORCH_POST: {
      // Stone base
      if (ly === 0 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) return VOXEL.STONE_DARK;
      // Central timber/iron pole (2x2)
      if (ly >= 1 && ly <= 4 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
        return ly === 4 ? VOXEL.IRON_DARK : VOXEL.TIMBER_BEAM;
      }
      // Iron brazier cup at ly=5
      if (ly === 5 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        const isRim = lx === 2 || lx === 5 || lz === 2 || lz === 5;
        return isRim ? VOXEL.IRON_DARK : VOXEL.FLAME_TIP;
      }
      // Glowing voxel flame at ly=6..7
      if (ly === 6 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return VOXEL.FLAME_CORE;
      if (ly === 7 && lx === 3 && lz === 4) return VOXEL.FLAME_MID;
      if (ly === 7 && lx === 4 && lz === 3) return VOXEL.FLAME_TIP;
      return VOXEL.AIR;
    }

    case BlockType.SOUL_LANTERN: {
      // Crypt slate pedestal + iron lantern + cyan soul fire
      if (ly <= 1 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        if ((lx === 2 || lx === 5) && (lz === 2 || lz === 5) && ly === 1) return VOXEL.AIR;
        return VOXEL.SLATE_MID;
      }
      if (ly >= 2 && ly <= 3 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
        return VOXEL.IRON_DARK;
      }
      // Lantern iron corners at ly=4..6
      if (ly >= 4 && ly <= 6 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        const corner = (lx === 2 || lx === 5) && (lz === 2 || lz === 5);
        if (corner) return VOXEL.IRON_DARK;
        if (lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) {
          return ly === 5 ? VOXEL.RUNE_BRIGHT : VOXEL.SOUL_FLAME;
        }
        return VOXEL.AIR;
      }
      // Lantern roof cap
      if (ly === 7 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        return VOXEL.IRON_LIGHT;
      }
      return VOXEL.AIR;
    }

    case BlockType.CAMPFIRE: {
      // Cobble stone ring at perimeter ly=0..1
      const dx = lx - 3.5;
      const dz = lz - 3.5;
      const dist = Math.hypot(dx, dz);
      if (ly === 0 && dist <= 3.7 && dist >= 2.2) {
        return h < 0.5 ? VOXEL.STONE_MID : VOXEL.STONE_DARK;
      }
      if (ly === 1 && dist <= 3.5 && dist >= 2.4 && h < 0.65) {
        return VOXEL.STONE_LIGHT;
      }
      // Ash/ember bed at center ly=0
      if (ly === 0 && dist < 2.3) {
        return h < 0.4 ? VOXEL.FLAME_TIP : VOXEL.CHARRED_WOOD;
      }
      // Crossed charred logs ly=1..2
      if (ly === 1 && ((lx >= 1 && lx <= 6 && (lz === 3 || lz === 4)) || (lz >= 1 && lz <= 6 && (lx === 3 || lx === 4)))) {
        return dist < 1.3 ? VOXEL.FLAME_MID : VOXEL.CHARRED_WOOD;
      }
      // Warm sculpted fire spire ly=2..5
      if (ly === 2 && dist < 1.8) return dist < 1.0 ? VOXEL.FLAME_CORE : VOXEL.FLAME_MID;
      if (ly === 3 && dist < 1.4) return dist < 0.8 ? VOXEL.FLAME_CORE : VOXEL.FLAME_MID;
      if (ly === 4 && dist < 1.0) return VOXEL.FLAME_MID;
      if (ly === 5 && lx === 3 && lz === 3) return VOXEL.FLAME_TIP;
      return VOXEL.AIR;
    }

    case BlockType.CHEST_GOLD: {
      // Classic beveled Minecraft Dungeons treasure chest (1..6 X/Z, 0..5 Y)
      if (lx < 1 || lx > 6 || lz < 1 || lz > 6 || ly > 5) return VOXEL.AIR;
      // Chamfer top lid edges at ly=5
      if (ly === 5 && (lx === 1 || lx === 6 || lz === 1 || lz === 6)) return VOXEL.AIR;

      // Glowing golden latch on front (+Z face, lz=6)
      if (lz === 6 && lx >= 3 && lx <= 4 && ly >= 2 && ly <= 3) {
        return ly === 3 ? VOXEL.GOLD_GLOW : VOXEL.GOLD_LIGHT;
      }
      // Gold trim bands around chest corners/ribs
      const isBand = lx === 1 || lx === 6 || ly === 0 || ly === 3;
      if (isBand) {
        return (lx === 1 || lx === 6) && (lz === 1 || lz === 6) ? VOXEL.GOLD_MID : VOXEL.GOLD_LIGHT;
      }
      return ly >= 4 ? VOXEL.OAK_PLANK_MID : VOXEL.OAK_PLANK_DARK;
    }

    case BlockType.CHEST_GOLD_OPEN: {
      if (lx < 1 || lx > 6 || lz < 1 || lz > 6 || ly > 6) return VOXEL.AIR;
      // Open base box (ly 0..2) filled with glittering treasure!
      if (ly <= 2) {
        const isWall = lx === 1 || lx === 6 || lz === 1 || lz === 6 || ly === 0;
        if (isWall) {
          return (lx === 1 || lx === 6) && (lz === 1 || lz === 6) ? VOXEL.GOLD_MID : VOXEL.OAK_PLANK_DARK;
        }
        return h < 0.35 ? VOXEL.GOLD_GLOW : h < 0.7 ? VOXEL.GOLD_LIGHT : VOXEL.RUNE_CYAN;
      }
      // Lid flipped upright at back (-Z, lz=1..2)
      if (lz <= 2 && ly >= 3 && ly <= 6) {
        if (lx === 1 || lx === 6 || ly === 6) return VOXEL.GOLD_LIGHT;
        return VOXEL.OAK_PLANK_MID;
      }
      return VOXEL.AIR;
    }

    case BlockType.WATER:
    case BlockType.LILY_WATER: {
      if (type === BlockType.LILY_WATER && ly === 6) {
        // Sculpted floating lily pad with classic notch!
        const dx = lx - 3.5;
        const dz = lz - 3.5;
        const dist = Math.hypot(dx, dz);
        if (dist <= 2.6 && !(lx >= 4 && lz === 3)) {
          return dist < 1.3 ? VOXEL.GRASS_BRIGHT : VOXEL.LILY_GREEN;
        }
        return VOXEL.AIR;
      }
      // Water sits 2 micro-voxels below top of block (ly=0..5) for authentic recessed riverbank!
      if (ly > 5) return VOXEL.AIR;
      if (ly === 5) {
        if (h < 0.06) return VOXEL.WATER_FOAM;
        return VOXEL.WATER_SURFACE;
      }
      return VOXEL.WATER_DEEP;
    }

    case BlockType.CRENELLATION: {
      // Castle watchtower parapet wall (ly=0..4) with raised corner merlons (ly=5..7)
      if (ly <= 4) {
        if (ly === 4 && (lx === 0 || lx === 7 || lz === 0 || lz === 7)) return VOXEL.STONE_LIGHT;
        if (ly === 2 && (lx === 0 || lx === 7 || lz === 0 || lz === 7)) return VOXEL.MORTAR_DARK;
        return h < 0.45 ? VOXEL.STONE_MID : VOXEL.STONE_DARK;
      }
      // Merlon teeth on half the block
      if ((lx <= 3 && lz <= 3) || (lx >= 4 && lz >= 4)) {
        if (ly === 7 && h < 0.35) return VOXEL.MOSS_BRIGHT;
        return h < 0.5 ? VOXEL.STONE_LIGHT : VOXEL.STONE_MID;
      }
      return VOXEL.AIR;
    }

    case BlockType.FLOWER_PATCH: {
      // 3 delicate miniature voxel blooms inside the 8x8x8 footprint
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
      // Giant miniature red toadstool + small companion
      // Main mushroom centered around (3.5, 3.5)
      if (ly <= 2 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return VOXEL.MUSHROOM_STEM;
      if (ly === 3 && lx >= 2 && lx <= 5 && lz >= 2 && lz <= 5) {
        const corner = (lx === 2 || lx === 5) && (lz === 2 || lz === 5);
        if (corner) return VOXEL.AIR;
        return (lx === 2 && lz === 3) || (lx === 5 && lz === 4) ? VOXEL.MUSHROOM_STEM : VOXEL.MUSHROOM_CAP;
      }
      if (ly === 4 && lx >= 3 && lx <= 4 && lz >= 3 && lz <= 4) return VOXEL.MUSHROOM_CAP;
      // Baby mushroom at (6, 6)
      if (ly === 0 && lx === 6 && lz === 6) return VOXEL.MUSHROOM_STEM;
      if (ly === 1 && lx >= 5 && lx <= 7 && lz >= 5 && lz <= 7 && (lx === 6 || lz === 6)) return VOXEL.MUSHROOM_CAP;
      return VOXEL.AIR;
    }

    case BlockType.TALL_GRASS: {
      // Scattered 1-voxel grass tufts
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
      // Tall crimson dungeon standard on a timber pole
      if (lx === 3 && lz === 3) {
        return ly === 7 ? VOXEL.GOLD_LIGHT : VOXEL.TIMBER_BEAM;
      }
      // Crossbar at ly=6
      if (ly === 6 && lz === 3 && lx >= 1 && lx <= 5) return VOXEL.GOLD_MID;
      // Flowing crimson cloth hanging at lz=4, lx=2..4, ly=2..6
      if (lz === 4 && lx >= 2 && lx <= 4 && ly >= 2 && ly <= 6) {
        if (ly === 2 && lx === 3) return VOXEL.AIR; // swallowtail notch!
        if (lx === 3 && (ly === 4 || ly === 5)) return VOXEL.GOLD_LIGHT; // gold emblem!
        return ly % 2 === 0 ? VOXEL.BANNER_CRIMSON : VOXEL.BANNER_DARK;
      }
      return VOXEL.AIR;
    }

    case BlockType.STEPPING_STONE: {
      // Broad rounded flat river stepping stone sitting slightly above water surface
      const dx = lx - 3.5;
      const dz = lz - 3.5;
      const dist = Math.hypot(dx, dz);
      if (ly <= 6 && dist <= 3.5) {
        if (ly === 6) return h < 0.2 ? VOXEL.MOSS_BRIGHT : VOXEL.STONE_LIGHT;
        return VOXEL.STONE_DARK;
      }
      if (ly <= 5) return ly === 5 ? VOXEL.WATER_SURFACE : VOXEL.WATER_DEEP;
      return VOXEL.AIR;
    }
  }
}
