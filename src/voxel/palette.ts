export const enum VoxelKind {
  AIR = 0,
  SOLID = 1,
  EMISSIVE = 2,
  WATER = 3,
}

export interface VoxelMaterialDef {
  id: number;
  name: string;
  hex: number;
  r: number;
  g: number;
  b: number;
  kind: VoxelKind;
}

export const VOXEL = {
  AIR: 0,

  // Grass & Turf (1..6)
  GRASS_BRIGHT: 1,
  GRASS_MID: 2,
  GRASS_DARK: 3,
  GRASS_TIP: 4,
  MOSS_BRIGHT: 5,
  MOSS_DARK: 6,

  // Dirt, Mud & Pebbles (7..11)
  DIRT_LIGHT: 7,
  DIRT_MID: 8,
  DIRT_DARK: 9,
  PEBBLE_LIGHT: 10,
  SAND_WARM: 11,

  // Stone, Cobble & Ruin Brick (12..19)
  STONE_LIGHT: 12,
  STONE_MID: 13,
  STONE_DARK: 14,
  MORTAR_DARK: 15,
  SLATE_LIGHT: 16,
  SLATE_MID: 17,
  SLATE_DARK: 18,
  OBSIDIAN: 19,

  // Wood, Bark & Planks (20..26)
  OAK_BARK_LIGHT: 20,
  OAK_BARK_DARK: 21,
  OAK_PLANK_LIGHT: 22,
  OAK_PLANK_MID: 23,
  OAK_PLANK_DARK: 24,
  TIMBER_BEAM: 25,
  CHARRED_WOOD: 26,

  // Foliage (27..32)
  LEAF_SUN: 27,
  LEAF_MID: 28,
  LEAF_DEEP: 29,
  PINE_LIGHT: 30,
  PINE_DARK: 31,
  LILY_GREEN: 32,

  // Metal, Gold & Props (33..40)
  IRON_LIGHT: 33,
  IRON_DARK: 34,
  GOLD_LIGHT: 35,
  GOLD_MID: 36,
  GOLD_DARK: 37,
  BANNER_CRIMSON: 38,
  BANNER_DARK: 39,
  MUSHROOM_CAP: 40,
  MUSHROOM_STEM: 41,
  FLOWER_PETAL_RED: 42,
  FLOWER_PETAL_GOLD: 43,
  FLOWER_PETAL_BLUE: 44,

  // Emissive Voxels (45..52)
  FLAME_CORE: 45,
  FLAME_MID: 46,
  FLAME_TIP: 47,
  RUNE_CYAN: 48,
  RUNE_BRIGHT: 49,
  SOUL_FLAME: 50,
  AMETHYST_GLOW: 51,
  GOLD_GLOW: 52,

  // Water & Foam (53..55)
  WATER_SURFACE: 53,
  WATER_DEEP: 54,
  WATER_FOAM: 55,
} as const;

const RAW_PALETTE: Array<[number, string, number, VoxelKind]> = [
  [VOXEL.AIR, 'Air', 0x000000, VoxelKind.AIR],

  // Grass & Turf — rich warm Minecraft Dungeons emerald-olive greens
  [VOXEL.GRASS_BRIGHT, 'Sunlit Grass', 0x6ea838, VoxelKind.SOLID],
  [VOXEL.GRASS_MID, 'Meadow Grass', 0x59922c, VoxelKind.SOLID],
  [VOXEL.GRASS_DARK, 'Deep Turf', 0x457924, VoxelKind.SOLID],
  [VOXEL.GRASS_TIP, 'Clover Tip', 0x86be45, VoxelKind.SOLID],
  [VOXEL.MOSS_BRIGHT, 'Bright Moss', 0x5c8b34, VoxelKind.SOLID],
  [VOXEL.MOSS_DARK, 'Shadow Moss', 0x3e6226, VoxelKind.SOLID],

  // Dirt & Earth
  [VOXEL.DIRT_LIGHT, 'Loam Dirt', 0x8a5e3c, VoxelKind.SOLID],
  [VOXEL.DIRT_MID, 'Rich Soil', 0x724b2f, VoxelKind.SOLID],
  [VOXEL.DIRT_DARK, 'Deep Earth', 0x573722, VoxelKind.SOLID],
  [VOXEL.PEBBLE_LIGHT, 'River Pebble', 0x9b9286, VoxelKind.SOLID],
  [VOXEL.SAND_WARM, 'Riverbank Sand', 0xc9b385, VoxelKind.SOLID],

  // Dungeon Stone & Ruin Bricks
  [VOXEL.STONE_LIGHT, 'Weathered Stone', 0x9c9d9a, VoxelKind.SOLID],
  [VOXEL.STONE_MID, 'Cobble Stone', 0x7d7f7d, VoxelKind.SOLID],
  [VOXEL.STONE_DARK, 'Shadow Stone', 0x5f6262, VoxelKind.SOLID],
  [VOXEL.MORTAR_DARK, 'Recessed Mortar', 0x434648, VoxelKind.SOLID],
  [VOXEL.SLATE_LIGHT, 'Dungeon Slate', 0x5d6472, VoxelKind.SOLID],
  [VOXEL.SLATE_MID, 'Crypt Slate', 0x464c59, VoxelKind.SOLID],
  [VOXEL.SLATE_DARK, 'Deep Slate', 0x313641, VoxelKind.SOLID],
  [VOXEL.OBSIDIAN, 'Obsidian Block', 0x221d2d, VoxelKind.SOLID],

  // Oak, Timber & Planks
  [VOXEL.OAK_BARK_LIGHT, 'Oak Bark', 0x6b4c32, VoxelKind.SOLID],
  [VOXEL.OAK_BARK_DARK, 'Bark Crevice', 0x4d3420, VoxelKind.SOLID],
  [VOXEL.OAK_PLANK_LIGHT, 'Warm Plank', 0xb68650, VoxelKind.SOLID],
  [VOXEL.OAK_PLANK_MID, 'Oak Plank', 0x9b6e3c, VoxelKind.SOLID],
  [VOXEL.OAK_PLANK_DARK, 'Aged Plank', 0x7a522a, VoxelKind.SOLID],
  [VOXEL.TIMBER_BEAM, 'Dark Timber', 0x5c3c21, VoxelKind.SOLID],
  [VOXEL.CHARRED_WOOD, 'Charred Log', 0x2e2624, VoxelKind.SOLID],

  // Tree Canopies
  [VOXEL.LEAF_SUN, 'Sunlit Canopy', 0x69a531, VoxelKind.SOLID],
  [VOXEL.LEAF_MID, 'Oak Foliage', 0x4d8425, VoxelKind.SOLID],
  [VOXEL.LEAF_DEEP, 'Deep Canopy', 0x35611b, VoxelKind.SOLID],
  [VOXEL.PINE_LIGHT, 'Pine Needle', 0x3f703c, VoxelKind.SOLID],
  [VOXEL.PINE_DARK, 'Shadow Pine', 0x294d2c, VoxelKind.SOLID],
  [VOXEL.LILY_GREEN, 'Lily Pad', 0x4e8c33, VoxelKind.SOLID],

  // Iron, Gold, Banner & Flora
  [VOXEL.IRON_LIGHT, 'Forged Iron', 0x87909b, VoxelKind.SOLID],
  [VOXEL.IRON_DARK, 'Wrought Iron', 0x4a5059, VoxelKind.SOLID],
  [VOXEL.GOLD_LIGHT, 'Polished Gold', 0xf7cf47, VoxelKind.SOLID],
  [VOXEL.GOLD_MID, 'Dungeon Gold', 0xdba424, VoxelKind.SOLID],
  [VOXEL.GOLD_DARK, 'Burnished Gold', 0xa67318, VoxelKind.SOLID],
  [VOXEL.BANNER_CRIMSON, 'Crimson Banner', 0xb82d35, VoxelKind.SOLID],
  [VOXEL.BANNER_DARK, 'Banner Fold', 0x821c24, VoxelKind.SOLID],
  [VOXEL.MUSHROOM_CAP, 'Red Toadstool', 0xc93b33, VoxelKind.SOLID],
  [VOXEL.MUSHROOM_STEM, 'Toadstool Stem', 0xe5dccb, VoxelKind.SOLID],
  [VOXEL.FLOWER_PETAL_RED, 'Poppy Bloom', 0xe34234, VoxelKind.SOLID],
  [VOXEL.FLOWER_PETAL_GOLD, 'Sun Dandelion', 0xf5cb38, VoxelKind.SOLID],
  [VOXEL.FLOWER_PETAL_BLUE, 'Azure Cornflower', 0x5ea3f2, VoxelKind.SOLID],

  // Emissives (unlit glowing surfaces)
  [VOXEL.FLAME_CORE, 'Flame Core', 0xfff3a8, VoxelKind.EMISSIVE],
  [VOXEL.FLAME_MID, 'Ember Orange', 0xff9a24, VoxelKind.EMISSIVE],
  [VOXEL.FLAME_TIP, 'Torch Glow', 0xff5a1f, VoxelKind.EMISSIVE],
  [VOXEL.RUNE_CYAN, 'Ancient Rune', 0x38e5ff, VoxelKind.EMISSIVE],
  [VOXEL.RUNE_BRIGHT, 'Rune Core', 0xb8fbff, VoxelKind.EMISSIVE],
  [VOXEL.SOUL_FLAME, 'Soul Fire', 0x4df5e8, VoxelKind.EMISSIVE],
  [VOXEL.AMETHYST_GLOW, 'Arcane Crystal', 0xc46eff, VoxelKind.EMISSIVE],
  [VOXEL.GOLD_GLOW, 'Treasure Gleam', 0xffe46b, VoxelKind.EMISSIVE],

  // Water
  [VOXEL.WATER_SURFACE, 'Crystal Stream', 0x36a2cf, VoxelKind.WATER],
  [VOXEL.WATER_DEEP, 'Deep Stream', 0x247ca8, VoxelKind.WATER],
  [VOXEL.WATER_FOAM, 'Stream Foam', 0xa8e4f5, VoxelKind.WATER],
];

export const PALETTE: VoxelMaterialDef[] = new Array(256);

// Fill defaults
for (let i = 0; i < 256; i++) {
  PALETTE[i] = {
    id: i,
    name: 'Air',
    hex: 0x000000,
    r: 0,
    g: 0,
    b: 0,
    kind: VoxelKind.AIR,
  };
}

for (const [id, name, hex, kind] of RAW_PALETTE) {
  PALETTE[id] = {
    id,
    name,
    hex,
    r: ((hex >> 16) & 255) / 255,
    g: ((hex >> 8) & 255) / 255,
    b: (hex & 255) / 255,
    kind,
  };
}

export function isSolidVoxel(id: number): boolean {
  return PALETTE[id].kind === VoxelKind.SOLID || PALETTE[id].kind === VoxelKind.EMISSIVE;
}

export function isWaterVoxel(id: number): boolean {
  return PALETTE[id].kind === VoxelKind.WATER;
}

export function isOpaqueForAO(id: number): boolean {
  return PALETTE[id].kind === VoxelKind.SOLID;
}

export interface MicroVoxelSwatch {
  id: number;
  label: string;
  color: string;
}

export const MICRO_SCULPT_SWATCHES: MicroVoxelSwatch[] = [
  { id: VOXEL.STONE_MID, label: 'Stone', color: '#7d7f7d' },
  { id: VOXEL.MOSS_BRIGHT, label: 'Moss', color: '#5c8b34' },
  { id: VOXEL.OAK_PLANK_MID, label: 'Oak', color: '#9b6e3c' },
  { id: VOXEL.SLATE_MID, label: 'Slate', color: '#464c59' },
  { id: VOXEL.GOLD_LIGHT, label: 'Gold', color: '#f7cf47' },
  { id: VOXEL.RUNE_CYAN, label: 'Rune', color: '#38e5ff' },
  { id: VOXEL.FLAME_MID, label: 'Ember', color: '#ff9a24' },
  { id: VOXEL.BANNER_CRIMSON, label: 'Banner', color: '#b82d35' },
  { id: VOXEL.LEAF_MID, label: 'Leaf', color: '#4d8425' },
  { id: VOXEL.WATER_SURFACE, label: 'Water', color: '#36a2cf' },
];
