export const VOXELS_PER_BLOCK = 8;
export const VOXELS_PER_BLOCK_CUBED = VOXELS_PER_BLOCK * VOXELS_PER_BLOCK * VOXELS_PER_BLOCK; // 512
export const VOXEL_SIZE = 1 / VOXELS_PER_BLOCK; // 0.125 world units per voxel => 8 voxels = 1.0 block

export const CHUNK_BLOCKS_XZ = 4;
export const CHUNK_VOXELS_XZ = CHUNK_BLOCKS_XZ * VOXELS_PER_BLOCK; // 32

export const WORLD_CHUNKS_X = 7;
export const WORLD_CHUNKS_Z = 7;

export const WORLD_BLOCKS_X = WORLD_CHUNKS_X * CHUNK_BLOCKS_XZ; // 28 blocks
export const WORLD_BLOCKS_Y = 7; // 7 blocks tall (56 micro-voxels)
export const WORLD_BLOCKS_Z = WORLD_CHUNKS_Z * CHUNK_BLOCKS_XZ; // 28 blocks

export const WORLD_VOXELS_X = WORLD_BLOCKS_X * VOXELS_PER_BLOCK; // 224
export const WORLD_VOXELS_Y = WORLD_BLOCKS_Y * VOXELS_PER_BLOCK; // 56
export const WORLD_VOXELS_Z = WORLD_BLOCKS_Z * VOXELS_PER_BLOCK; // 224

export type InteractionMode = 'adventure' | 'block' | 'voxel';
export type LightingMood = 'woods' | 'swamp' | 'crypt';
export type StageId = 'woods' | 'swamp' | 'crypt';
export type DifficultyTier = 'default' | 'adventure' | 'apocalypse';
export type Rarity = 'common' | 'rare' | 'unique';
export type GearSlot = 'weapon' | 'armor' | 'bow';
export type WeaponStyle = 'broadsword' | 'katana' | 'hammer' | 'axe' | 'twinblades';
export type BowStyle = 'hunter' | 'trickbow' | 'soulcrossbow';
export type ArmorStyle = 'explorer' | 'wolf' | 'darkplate' | 'emberrobe';
export type EnemyKind = 'zombie' | 'skeleton' | 'creeper' | 'vindicator' | 'golem' | 'necromancer';
export type BrushSize = 1 | 2 | 3;

export interface StageMeta {
  id: StageId;
  name: string;
  shortName: string;
  subtitle: string;
  defaultMood: LightingMood;
  bossName: string;
  bossTitle: string;
  accent: string;
}

export const STAGE_LIST: StageMeta[] = [
  {
    id: 'woods',
    name: 'Creeper Woods Bastion',
    shortName: 'Woods',
    subtitle: 'Sunlit river valley & ruined hilltop watchtower',
    defaultMood: 'woods',
    bossName: 'MOSS-STONE GOLEM',
    bossTitle: 'Ancient Bastion Warden',
    accent: '#84cc16',
  },
  {
    id: 'swamp',
    name: 'Soggy Swamp Hollow',
    shortName: 'Swamp',
    subtitle: 'Twilight sunken boardwalks & spore-lit shrines',
    defaultMood: 'swamp',
    bossName: 'BOG NECROMANCER',
    bossTitle: 'Sovereign of Soulfire',
    accent: '#38e5ff',
  },
  {
    id: 'crypt',
    name: 'Obsidian Crypt Citadel',
    shortName: 'Crypt',
    subtitle: 'Torchlit magma channels & gilded vault dais',
    defaultMood: 'crypt',
    bossName: 'OBSIDIAN ARCH-GOLEM',
    bossTitle: 'Heart of the Forge',
    accent: '#fb923c',
  },
];

export const DIFFICULTY_META: Record<
  DifficultyTier,
  { label: string; hpMul: number; dmgMul: number; lootBonus: number; color: string }
> = {
  default: { label: 'Default', hpMul: 1.0, dmgMul: 1.0, lootBonus: 0, color: '#a8a29e' },
  adventure: { label: 'Adventure', hpMul: 1.45, dmgMul: 1.32, lootBonus: 0.2, color: '#34d399' },
  apocalypse: { label: 'Apocalypse', hpMul: 2.1, dmgMul: 1.7, lootBonus: 0.42, color: '#fb923c' },
};

export interface GearItem {
  uid: string;
  templateId: string;
  slot: GearSlot;
  name: string;
  rarity: Rarity;
  power: number;
  enchantLevel: number; // 0..3
  flavor: string;
  perkLabel: string;
  salvageValue: number;
  // Weapon fields
  weaponStyle?: WeaponStyle;
  damage?: number;
  attackSpeed?: number; // multiplier (higher = faster)
  reach?: number;
  critChance?: number;
  burnDps?: number;
  cleaveAngle?: number; // dot threshold (-1 = full 360)
  // Armor fields
  armorStyle?: ArmorStyle;
  bonusHp?: number;
  damageReduction?: number; // 0..0.45
  moveSpeedBonus?: number; // 0..0.22
  cooldownReduction?: number; // 0..0.3
  soulBonus?: number; // multiplier e.g. 0.35
  // Bow fields
  bowStyle?: BowStyle;
  arrowDamage?: number;
  arrowCount?: number; // 1 or 3 spread
  piercing?: boolean;
  // Colors for swatch/3D rig
  primaryHex: number;
  secondaryHex: number;
  glowHex?: number;
}

export interface VoxelHit {
  vx: number;
  vy: number;
  vz: number;
  nx: number;
  ny: number;
  nz: number;
  bx: number;
  by: number;
  bz: number;
  lx: number; // 0..7 inside block
  ly: number; // 0..7 inside block
  lz: number; // 0..7 inside block
  voxelId: number;
  point: { x: number; y: number; z: number };
}

export interface FloatingPopup {
  id: number;
  text: string;
  sub?: string;
  screenX: number; // px
  screenY: number; // px
  color: string;
  scale: number;
  opacity: number;
  isCrit?: boolean;
}

export interface WorldPrompt {
  id: string;
  keyLabel: string;
  label: string;
  screenX: number;
  screenY: number;
  accent: string;
}

export interface MinimapBlip {
  x: number; // 0..WORLD_BLOCKS_X
  z: number; // 0..WORLD_BLOCKS_Z
  kind: 'enemy' | 'boss' | 'chest' | 'chestOpen' | 'portal' | 'portalLocked' | 'anvil' | 'loot';
  color?: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  souls: number;
  maxSouls: number;
  level: number;
  xp: number;
  xpToNext: number;
  enchantPoints: number;
  emeralds: number;
  tntCount: number;
  kills: number;
  totalEnemies: number;
  aliveEnemies: number;
  chestsOpened: number;
  totalChests: number;
  cratesBroken: number;
  potionCooldown: number; // 0..1
  rollCooldown: number; // 0..1
  mushroomCooldown: number; // 0..1
  mushroomActive: number; // 0..1
  lightningCooldown: number; // 0..1
  harvesterCooldown: number; // 0..1
  bowCharge: number; // 0..1
  comboStep: number;
  hover: VoxelHit | null;
  hoveredEnemy: { name: string; hp: number; maxHp: number; isBoss: boolean } | null;
  boss: { name: string; title: string; hp: number; maxHp: number; enraged: boolean } | null;
  portalUnlocked: boolean;
  stage: StageId;
  mood: LightingMood;
  difficulty: DifficultyTier;
  seed: number;
  stageCleared: boolean;
  equipped: {
    weapon: GearItem;
    armor: GearItem;
    bow: GearItem;
  };
  inventory: GearItem[];
  unseenLootCount: number;
  blacksmithCost: number;
  canUndo: boolean;
  undoCount: number;
  blockRotation: number; // 0..3
  brushSize: BrushSize;
  activeVoxelsCount: number;
  totalTriangles: number;
  toast: string | null;
  heroDead: boolean;
  heroX: number;
  heroZ: number;
  heroYaw: number;
  camAzimuth: number;
  minimapVersion: number;
  minimapBlips: MinimapBlip[];
  popups: FloatingPopup[];
  prompts: WorldPrompt[];
  titleActive: boolean;
  powerRating: number;
  damageFlash: number; // 0..1
}
