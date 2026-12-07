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

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  emeralds: number;
  kills: number;
  chestsOpened: number;
  totalChests: number;
  cratesBroken: number;
  potionCooldown: number; // 0..1
  rollCooldown: number; // 0..1
  comboStep: number;
  hover: VoxelHit | null;
  activeVoxelsCount: number;
  totalTriangles: number;
  toast: string | null;
  heroDead: boolean;
}
