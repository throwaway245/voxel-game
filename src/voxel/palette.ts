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

  // Metal, Gold & Props (33..44)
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

  // Enhanced Biome & Prop Materials (56..77)
  SWAMP_GRASS_LIGHT: 56,
  SWAMP_GRASS_DARK: 57,
  MUD_DARK: 58,
  SWAMP_WATER_TOP: 59,
  SWAMP_WATER_DEEP: 60,
  SPORE_GLOW: 61,
  LAVA_CORE: 62,
  LAVA_MID: 63,
  LAVA_CRUST: 64,
  REDSTONE_GLOW: 65,
  OBSIDIAN_LIGHT: 66,
  OBSIDIAN_TRIM: 67,
  TNT_RED: 68,
  TNT_DARK: 69,
  TNT_BAND: 70,
  BONE_LIGHT: 71,
  BONE_DARK: 72,
  CANVAS_CREAM: 73,
  CANVAS_SHADOW: 74,
  BOOK_RED: 75,
  BOOK_BLUE: 76,
  BOOK_GREEN: 77,
  PORTAL_PURPLE: 78,
  EMERALD_GLOW: 79,
} as const;

const RAW_PALETTE: Array<[number, string, number, VoxelKind]> = [
  [VOXEL.AIR, 'Air', 0x000000, VoxelKind.AIR],

  // Grass & Turf — rich warm Minecraft Dungeons emerald-olive greens
  [VOXEL.GRASS_BRIGHT, 'Sunlit Grass', 0x72ad39, VoxelKind.SOLID],
  [VOXEL.GRASS_MID, 'Meadow Grass', 0x59932c, VoxelKind.SOLID],
  [VOXEL.GRASS_DARK, 'Deep Turf', 0x437622, VoxelKind.SOLID],
  [VOXEL.GRASS_TIP, 'Clover Tip', 0x8cc649, VoxelKind.SOLID],
  [VOXEL.MOSS_BRIGHT, 'Bright Moss', 0x5c8f35, VoxelKind.SOLID],
  [VOXEL.MOSS_DARK, 'Shadow Moss', 0x3b6024, VoxelKind.SOLID],

  // Dirt & Earth
  [VOXEL.DIRT_LIGHT, 'Loam Dirt', 0x8c603e, VoxelKind.SOLID],
  [VOXEL.DIRT_MID, 'Rich Soil', 0x724b2f, VoxelKind.SOLID],
  [VOXEL.DIRT_DARK, 'Deep Earth', 0x543520, VoxelKind.SOLID],
  [VOXEL.PEBBLE_LIGHT, 'River Pebble', 0x9e9589, VoxelKind.SOLID],
  [VOXEL.SAND_WARM, 'Riverbank Sand', 0xcbb688, VoxelKind.SOLID],

  // Dungeon Stone & Ruin Bricks
  [VOXEL.STONE_LIGHT, 'Weathered Stone', 0xa2a3a0, VoxelKind.SOLID],
  [VOXEL.STONE_MID, 'Cobble Stone', 0x7e807f, VoxelKind.SOLID],
  [VOXEL.STONE_DARK, 'Shadow Stone', 0x5d6162, VoxelKind.SOLID],
  [VOXEL.MORTAR_DARK, 'Recessed Mortar', 0x3f4346, VoxelKind.SOLID],
  [VOXEL.SLATE_LIGHT, 'Dungeon Slate', 0x616978, VoxelKind.SOLID],
  [VOXEL.SLATE_MID, 'Crypt Slate', 0x474e5c, VoxelKind.SOLID],
  [VOXEL.SLATE_DARK, 'Deep Slate', 0x2f3542, VoxelKind.SOLID],
  [VOXEL.OBSIDIAN, 'Obsidian Block', 0x221c2e, VoxelKind.SOLID],

  // Oak, Timber & Planks
  [VOXEL.OAK_BARK_LIGHT, 'Oak Bark', 0x6e4e34, VoxelKind.SOLID],
  [VOXEL.OAK_BARK_DARK, 'Bark Crevice', 0x4b321e, VoxelKind.SOLID],
  [VOXEL.OAK_PLANK_LIGHT, 'Warm Plank', 0xba8a52, VoxelKind.SOLID],
  [VOXEL.OAK_PLANK_MID, 'Oak Plank', 0x9c6e3c, VoxelKind.SOLID],
  [VOXEL.OAK_PLANK_DARK, 'Aged Plank', 0x795128, VoxelKind.SOLID],
  [VOXEL.TIMBER_BEAM, 'Dark Timber', 0x59391f, VoxelKind.SOLID],
  [VOXEL.CHARRED_WOOD, 'Charred Log', 0x2c2422, VoxelKind.SOLID],

  // Tree Canopies
  [VOXEL.LEAF_SUN, 'Sunlit Canopy', 0x6ca932, VoxelKind.SOLID],
  [VOXEL.LEAF_MID, 'Oak Foliage', 0x4d8625, VoxelKind.SOLID],
  [VOXEL.LEAF_DEEP, 'Deep Canopy', 0x335f1a, VoxelKind.SOLID],
  [VOXEL.PINE_LIGHT, 'Pine Needle', 0x40733d, VoxelKind.SOLID],
  [VOXEL.PINE_DARK, 'Shadow Pine', 0x284b2b, VoxelKind.SOLID],
  [VOXEL.LILY_GREEN, 'Lily Pad', 0x4f9034, VoxelKind.SOLID],

  // Iron, Gold, Banner & Flora
  [VOXEL.IRON_LIGHT, 'Forged Iron', 0x8f99a6, VoxelKind.SOLID],
  [VOXEL.IRON_DARK, 'Wrought Iron', 0x484f59, VoxelKind.SOLID],
  [VOXEL.GOLD_LIGHT, 'Polished Gold', 0xfad24b, VoxelKind.SOLID],
  [VOXEL.GOLD_MID, 'Dungeon Gold', 0xdca524, VoxelKind.SOLID],
  [VOXEL.GOLD_DARK, 'Burnished Gold', 0xa67216, VoxelKind.SOLID],
  [VOXEL.BANNER_CRIMSON, 'Crimson Banner', 0xc22e36, VoxelKind.SOLID],
  [VOXEL.BANNER_DARK, 'Banner Fold', 0x831b23, VoxelKind.SOLID],
  [VOXEL.MUSHROOM_CAP, 'Red Toadstool', 0xd13e36, VoxelKind.SOLID],
  [VOXEL.MUSHROOM_STEM, 'Toadstool Stem', 0xe8e0cf, VoxelKind.SOLID],
  [VOXEL.FLOWER_PETAL_RED, 'Poppy Bloom', 0xe84538, VoxelKind.SOLID],
  [VOXEL.FLOWER_PETAL_GOLD, 'Sun Dandelion', 0xf8cf3b, VoxelKind.SOLID],
  [VOXEL.FLOWER_PETAL_BLUE, 'Azure Cornflower', 0x5ea6f7, VoxelKind.SOLID],

  // Emissives (unlit glowing surfaces)
  [VOXEL.FLAME_CORE, 'Flame Core', 0xfff5b0, VoxelKind.EMISSIVE],
  [VOXEL.FLAME_MID, 'Ember Orange', 0xff9a24, VoxelKind.EMISSIVE],
  [VOXEL.FLAME_TIP, 'Torch Glow', 0xff5a1f, VoxelKind.EMISSIVE],
  [VOXEL.RUNE_CYAN, 'Ancient Rune', 0x38e5ff, VoxelKind.EMISSIVE],
  [VOXEL.RUNE_BRIGHT, 'Rune Core', 0xc4fcff, VoxelKind.EMISSIVE],
  [VOXEL.SOUL_FLAME, 'Soul Fire', 0x4df5e8, VoxelKind.EMISSIVE],
  [VOXEL.AMETHYST_GLOW, 'Arcane Crystal', 0xc973ff, VoxelKind.EMISSIVE],
  [VOXEL.GOLD_GLOW, 'Treasure Gleam', 0xffe875, VoxelKind.EMISSIVE],

  // Water
  [VOXEL.WATER_SURFACE, 'Crystal Stream', 0x35a7d6, VoxelKind.WATER],
  [VOXEL.WATER_DEEP, 'Deep Stream', 0x2279a6, VoxelKind.WATER],
  [VOXEL.WATER_FOAM, 'Stream Foam', 0xb2ebfa, VoxelKind.WATER],

  // Enhanced Biome & Prop Materials
  [VOXEL.SWAMP_GRASS_LIGHT, 'Bog Turf', 0x4f7842, VoxelKind.SOLID],
  [VOXEL.SWAMP_GRASS_DARK, 'Marsh Grass', 0x375731, VoxelKind.SOLID],
  [VOXEL.MUD_DARK, 'Soggy Peat', 0x3e3229, VoxelKind.SOLID],
  [VOXEL.SWAMP_WATER_TOP, 'Murky Bog', 0x2c7265, VoxelKind.WATER],
  [VOXEL.SWAMP_WATER_DEEP, 'Deep Mire', 0x1c4f49, VoxelKind.WATER],
  [VOXEL.SPORE_GLOW, 'Bioluminescent Spore', 0x78ff9b, VoxelKind.EMISSIVE],
  [VOXEL.LAVA_CORE, 'Molten Core', 0xffde59, VoxelKind.EMISSIVE],
  [VOXEL.LAVA_MID, 'Magma Flow', 0xff6b1a, VoxelKind.EMISSIVE],
  [VOXEL.LAVA_CRUST, 'Magma Crust', 0xc43012, VoxelKind.EMISSIVE],
  [VOXEL.REDSTONE_GLOW, 'Redstone Core', 0xff2e4c, VoxelKind.EMISSIVE],
  [VOXEL.OBSIDIAN_LIGHT, 'Carved Obsidian', 0x352c47, VoxelKind.SOLID],
  [VOXEL.OBSIDIAN_TRIM, 'Gilded Basalt', 0x4d3f66, VoxelKind.SOLID],
  [VOXEL.TNT_RED, 'TNT Casing', 0xd6342c, VoxelKind.SOLID],
  [VOXEL.TNT_DARK, 'TNT Shade', 0xa6231d, VoxelKind.SOLID],
  [VOXEL.TNT_BAND, 'TNT Label', 0xebe6db, VoxelKind.SOLID],
  [VOXEL.BONE_LIGHT, 'Bleached Bone', 0xe8e2d3, VoxelKind.SOLID],
  [VOXEL.BONE_DARK, 'Ancient Bone', 0xc2b9a5, VoxelKind.SOLID],
  [VOXEL.CANVAS_CREAM, 'Tent Canvas', 0xe3d6bc, VoxelKind.SOLID],
  [VOXEL.CANVAS_SHADOW, 'Canvas Fold', 0xc4b395, VoxelKind.SOLID],
  [VOXEL.BOOK_RED, 'Crimson Tome', 0x9e2a2b, VoxelKind.SOLID],
  [VOXEL.BOOK_BLUE, 'Sapphire Tome', 0x2d5b88, VoxelKind.SOLID],
  [VOXEL.BOOK_GREEN, 'Emerald Tome', 0x357a4c, VoxelKind.SOLID],
  [VOXEL.PORTAL_PURPLE, 'Portal Vortex', 0x9b5de5, VoxelKind.EMISSIVE],
  [VOXEL.EMERALD_GLOW, 'Emerald Gem', 0x2cf27c, VoxelKind.EMISSIVE],
];

export const PALETTE: VoxelMaterialDef[] = new Array(256);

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

export function isLavaVoxel(id: number): boolean {
  return id === VOXEL.LAVA_CORE || id === VOXEL.LAVA_MID || id === VOXEL.LAVA_CRUST;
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
  { id: VOXEL.STONE_MID, label: 'Stone', color: '#7e807f' },
  { id: VOXEL.MOSS_BRIGHT, label: 'Moss', color: '#5c8f35' },
  { id: VOXEL.OAK_PLANK_MID, label: 'Oak', color: '#9c6e3c' },
  { id: VOXEL.SLATE_MID, label: 'Slate', color: '#474e5c' },
  { id: VOXEL.OBSIDIAN_LIGHT, label: 'Obsidian', color: '#352c47' },
  { id: VOXEL.GOLD_LIGHT, label: 'Gold', color: '#fad24b' },
  { id: VOXEL.EMERALD_GLOW, label: 'Emerald', color: '#2cf27c' },
  { id: VOXEL.RUNE_CYAN, label: 'Rune', color: '#38e5ff' },
  { id: VOXEL.AMETHYST_GLOW, label: 'Amethyst', color: '#c973ff' },
  { id: VOXEL.REDSTONE_GLOW, label: 'Redstone', color: '#ff2e4c' },
  { id: VOXEL.FLAME_MID, label: 'Ember', color: '#ff9a24' },
  { id: VOXEL.BANNER_CRIMSON, label: 'Banner', color: '#c22e36' },
  { id: VOXEL.BONE_LIGHT, label: 'Bone', color: '#e8e2d3' },
  { id: VOXEL.LEAF_MID, label: 'Leaf', color: '#4d8625' },
  { id: VOXEL.WATER_SURFACE, label: 'Water', color: '#35a7d6' },
  { id: VOXEL.LAVA_MID, label: 'Lava', color: '#ff6b1a' },
];
