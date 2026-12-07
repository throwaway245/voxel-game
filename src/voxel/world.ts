import * as THREE from 'three';
import {
  CHUNK_VOXELS_XZ,
  VOXELS_PER_BLOCK,
  VOXEL_SIZE,
  WORLD_BLOCKS_X,
  WORLD_BLOCKS_Y,
  WORLD_BLOCKS_Z,
  WORLD_CHUNKS_X,
  WORLD_CHUNKS_Z,
  WORLD_VOXELS_X,
  WORLD_VOXELS_Y,
  WORLD_VOXELS_Z,
  VoxelHit,
} from './constants';
import { BlockType, hash3, isPassableFloraBlock, sampleBlockVoxel } from './blockTemplates';
import { isLavaVoxel, isSolidVoxel, isWaterVoxel, PALETTE, VOXEL } from './palette';

export interface LightAnchor {
  bx: number;
  by: number;
  bz: number;
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
  flicker: boolean;
  haloScale: number;
}

export interface ChestRecord {
  bx: number;
  by: number;
  bz: number;
  opened: boolean;
}

export interface CrateRecord {
  bx: number;
  by: number;
  bz: number;
  hp: number;
  maxHp: number;
}

export interface TntRecord {
  bx: number;
  by: number;
  bz: number;
}

export interface PortalAnchor {
  bx: number;
  by: number;
  bz: number;
  unlocked: boolean;
}

export interface AnvilAnchor {
  bx: number;
  by: number;
  bz: number;
}

interface VoxelUndoEntry {
  idx: number;
  prev: number;
}

interface BlockUndoEntry {
  bIdx: number;
  prevType: BlockType;
  bx: number;
  by: number;
  bz: number;
}

export interface UndoBatch {
  voxels: VoxelUndoEntry[];
  blocks: BlockUndoEntry[];
  label: string;
}

export interface CraterResult {
  carvedCount: number;
  sampleColors: number[];
  triggeredTnt: TntRecord[];
  brokenCrates: CrateRecord[];
}

export class VoxelWorld {
  public readonly voxels: Uint8Array;
  public readonly blockTypes: Uint8Array;
  public readonly dirtyChunks: Uint8Array;
  public readonly chunkMaxY: Uint8Array;
  public activeVoxelCount = 0;

  public lightAnchors: LightAnchor[] = [];
  public chests: ChestRecord[] = [];
  public crates: Map<string, CrateRecord> = new Map();
  public tntBarrels: Map<string, TntRecord> = new Map();
  public portal: PortalAnchor | null = null;
  public anvil: AnvilAnchor | null = null;

  public minimapVersion = 1;
  private undoStack: UndoBatch[] = [];
  private activeBatch: UndoBatch | null = null;
  private activeBatchSeenVoxels = new Set<number>();

  constructor() {
    this.voxels = new Uint8Array(WORLD_VOXELS_X * WORLD_VOXELS_Y * WORLD_VOXELS_Z);
    this.blockTypes = new Uint8Array(WORLD_BLOCKS_X * WORLD_BLOCKS_Y * WORLD_BLOCKS_Z);
    this.dirtyChunks = new Uint8Array(WORLD_CHUNKS_X * WORLD_CHUNKS_Z);
    this.chunkMaxY = new Uint8Array(WORLD_CHUNKS_X * WORLD_CHUNKS_Z);
    this.dirtyChunks.fill(1);
  }

  public clear(): void {
    this.voxels.fill(0);
    this.blockTypes.fill(0);
    this.dirtyChunks.fill(1);
    this.chunkMaxY.fill(0);
    this.activeVoxelCount = 0;
    this.lightAnchors = [];
    this.chests = [];
    this.crates.clear();
    this.tntBarrels.clear();
    this.portal = null;
    this.anvil = null;
    this.undoStack = [];
    this.activeBatch = null;
    this.activeBatchSeenVoxels.clear();
    this.minimapVersion++;
  }

  public get undoCount(): number {
    return this.undoStack.length;
  }

  public beginUndoBatch(label: string): void {
    this.activeBatch = { voxels: [], blocks: [], label };
    this.activeBatchSeenVoxels.clear();
  }

  public commitUndoBatch(): void {
    if (this.activeBatch && (this.activeBatch.voxels.length > 0 || this.activeBatch.blocks.length > 0)) {
      this.undoStack.push(this.activeBatch);
      if (this.undoStack.length > 40) {
        this.undoStack.shift();
      }
    }
    this.activeBatch = null;
    this.activeBatchSeenVoxels.clear();
  }

  public undoLastBatch(): string | null {
    const batch = this.undoStack.pop();
    if (!batch) return null;

    for (let i = batch.voxels.length - 1; i >= 0; i--) {
      const { idx, prev } = batch.voxels[i];
      const cur = this.voxels[idx];
      if (cur !== prev) {
        if (cur === 0 && prev !== 0) this.activeVoxelCount++;
        else if (cur !== 0 && prev === 0) this.activeVoxelCount--;
        this.voxels[idx] = prev;

        const vx = idx % WORLD_VOXELS_X;
        const rem = Math.floor(idx / WORLD_VOXELS_X);
        const vz = rem % WORLD_VOXELS_Z;
        const vy = Math.floor(rem / WORLD_VOXELS_Z);
        this.markVoxelDirty(vx, vy, vz);
      }
    }

    for (let i = batch.blocks.length - 1; i >= 0; i--) {
      const { bIdx, prevType, bx, by, bz } = batch.blocks[i];
      this.blockTypes[bIdx] = prevType;
      this.syncBlockMetadata(bx, by, bz, prevType);
    }

    this.minimapVersion++;
    return batch.label;
  }

  public blockKey(bx: number, by: number, bz: number): string {
    return `${bx},${by},${bz}`;
  }

  public inBlockBounds(bx: number, by: number, bz: number): boolean {
    return (
      bx >= 0 &&
      bx < WORLD_BLOCKS_X &&
      by >= 0 &&
      by < WORLD_BLOCKS_Y &&
      bz >= 0 &&
      bz < WORLD_BLOCKS_Z
    );
  }

  public inVoxelBounds(vx: number, vy: number, vz: number): boolean {
    return (
      vx >= 0 &&
      vx < WORLD_VOXELS_X &&
      vy >= 0 &&
      vy < WORLD_VOXELS_Y &&
      vz >= 0 &&
      vz < WORLD_VOXELS_Z
    );
  }

  public getVoxel(vx: number, vy: number, vz: number): number {
    if (
      vx < 0 ||
      vx >= WORLD_VOXELS_X ||
      vy < 0 ||
      vy >= WORLD_VOXELS_Y ||
      vz < 0 ||
      vz >= WORLD_VOXELS_Z
    ) {
      return VOXEL.AIR;
    }
    return this.voxels[(vy * WORLD_VOXELS_Z + vz) * WORLD_VOXELS_X + vx];
  }

  public getVoxelUnsafe(vx: number, vy: number, vz: number): number {
    return this.voxels[(vy * WORLD_VOXELS_Z + vz) * WORLD_VOXELS_X + vx];
  }

  public getBlockType(bx: number, by: number, bz: number): BlockType {
    if (!this.inBlockBounds(bx, by, bz)) return BlockType.AIR;
    return this.blockTypes[(by * WORLD_BLOCKS_Z + bz) * WORLD_BLOCKS_X + bx] as BlockType;
  }

  public markChunkDirty(cx: number, cz: number): void {
    if (cx < 0 || cx >= WORLD_CHUNKS_X || cz < 0 || cz >= WORLD_CHUNKS_Z) return;
    this.dirtyChunks[cz * WORLD_CHUNKS_X + cx] = 1;
  }

  public markVoxelDirty(vx: number, vy: number, vz: number): void {
    const cx = Math.floor(vx / CHUNK_VOXELS_XZ);
    const cz = Math.floor(vz / CHUNK_VOXELS_XZ);
    this.markChunkDirty(cx, cz);

    const chunkIdx = cz * WORLD_CHUNKS_X + cx;
    if (vy + 1 > this.chunkMaxY[chunkIdx]) {
      this.chunkMaxY[chunkIdx] = Math.min(WORLD_VOXELS_Y, vy + 1);
    }

    const lx = vx - cx * CHUNK_VOXELS_XZ;
    const lz = vz - cz * CHUNK_VOXELS_XZ;
    if (lx === 0) this.markChunkDirty(cx - 1, cz);
    else if (lx === CHUNK_VOXELS_XZ - 1) this.markChunkDirty(cx + 1, cz);
    if (lz === 0) this.markChunkDirty(cx, cz - 1);
    else if (lz === CHUNK_VOXELS_XZ - 1) this.markChunkDirty(cx, cz + 1);

    if (lx === 0 && lz === 0) this.markChunkDirty(cx - 1, cz - 1);
    else if (lx === 0 && lz === CHUNK_VOXELS_XZ - 1) this.markChunkDirty(cx - 1, cz + 1);
    else if (lx === CHUNK_VOXELS_XZ - 1 && lz === 0) this.markChunkDirty(cx + 1, cz - 1);
    else if (lx === CHUNK_VOXELS_XZ - 1 && lz === CHUNK_VOXELS_XZ - 1) this.markChunkDirty(cx + 1, cz + 1);
  }

  public setVoxel(vx: number, vy: number, vz: number, voxelId: number): boolean {
    if (!this.inVoxelBounds(vx, vy, vz)) return false;
    const idx = (vy * WORLD_VOXELS_Z + vz) * WORLD_VOXELS_X + vx;
    const prev = this.voxels[idx];
    if (prev === voxelId) return false;

    if (this.activeBatch && !this.activeBatchSeenVoxels.has(idx)) {
      this.activeBatchSeenVoxels.add(idx);
      this.activeBatch.voxels.push({ idx, prev });
    }

    if (prev === 0 && voxelId !== 0) this.activeVoxelCount++;
    else if (prev !== 0 && voxelId === 0) this.activeVoxelCount--;

    this.voxels[idx] = voxelId;
    this.markVoxelDirty(vx, vy, vz);
    return true;
  }

  public removeLightAnchorAt(bx: number, by: number, bz: number): boolean {
    const before = this.lightAnchors.length;
    this.lightAnchors = this.lightAnchors.filter(
      (a) => !(a.bx === bx && a.by === by && a.bz === bz),
    );
    return this.lightAnchors.length !== before;
  }

  private syncBlockMetadata(bx: number, by: number, bz: number, type: BlockType): void {
    const key = this.blockKey(bx, by, bz);
    this.crates.delete(key);
    this.tntBarrels.delete(key);
    this.removeLightAnchorAt(bx, by, bz);

    if (type !== BlockType.CHEST_GOLD && type !== BlockType.CHEST_GOLD_OPEN) {
      this.chests = this.chests.filter((c) => !(c.bx === bx && c.by === by && c.bz === bz));
    }

    if (type === BlockType.WOOD_CRATE) {
      this.crates.set(key, { bx, by, bz, hp: 2, maxHp: 2 });
    } else if (type === BlockType.TNT_BARREL) {
      this.tntBarrels.set(key, { bx, by, bz });
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.92,
        z: bz + 0.5,
        color: 0xff5a1f,
        intensity: 1.1,
        distance: 3.5,
        flicker: true,
        haloScale: 0.45,
      });
    } else if (type === BlockType.CHEST_GOLD) {
      const exists = this.chests.some((c) => c.bx === bx && c.by === by && c.bz === bz);
      if (!exists) {
        this.chests.push({ bx, by, bz, opened: false });
      }
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.65,
        z: bz + 0.5,
        color: 0xffe066,
        intensity: 1.5,
        distance: 4.2,
        flicker: false,
        haloScale: 0.85,
      });
    } else if (type === BlockType.TORCH_POST) {
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.92,
        z: bz + 0.5,
        color: 0xff9d3b,
        intensity: 3.6,
        distance: 7.8,
        flicker: true,
        haloScale: 0.9,
      });
    } else if (type === BlockType.CAMPFIRE) {
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.72,
        z: bz + 0.5,
        color: 0xff7b29,
        intensity: 5.2,
        distance: 10.5,
        flicker: true,
        haloScale: 1.35,
      });
    } else if (type === BlockType.SOUL_LANTERN || type === BlockType.CHISELED_RUNE) {
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.82,
        z: bz + 0.5,
        color: 0x38e5ff,
        intensity: 3.1,
        distance: 6.8,
        flicker: false,
        haloScale: 0.95,
      });
    } else if (type === BlockType.REDSTONE_RUNE) {
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.75,
        z: bz + 0.5,
        color: 0xff2e4c,
        intensity: 3.5,
        distance: 7.2,
        flicker: true,
        haloScale: 1.0,
      });
    } else if (type === BlockType.GLOW_MUSHROOM) {
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.75,
        z: bz + 0.5,
        color: 0x78ff9b,
        intensity: 2.2,
        distance: 5.8,
        flicker: false,
        haloScale: 0.95,
      });
    } else if (type === BlockType.PORTAL_CORE_OPEN) {
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.5,
        z: bz + 0.5,
        color: 0xc084fc,
        intensity: 4.5,
        distance: 9.0,
        flicker: true,
        haloScale: 1.5,
      });
    } else if (type === BlockType.ANVIL) {
      this.anvil = { bx, by, bz };
      this.lightAnchors.push({
        bx,
        by,
        bz,
        x: bx + 0.5,
        y: by + 0.72,
        z: bz + 0.5,
        color: 0xff9a24,
        intensity: 2.0,
        distance: 4.5,
        flicker: true,
        haloScale: 0.65,
      });
    }
  }

  /**
   * Stamps a complete 8×8×8 micro-voxel block at block coordinate (bx, by, bz).
   */
  public setBlock(bx: number, by: number, bz: number, type: BlockType, registerGameplay = true): boolean {
    if (!this.inBlockBounds(bx, by, bz)) return false;

    const bIdx = (by * WORLD_BLOCKS_Z + bz) * WORLD_BLOCKS_X + bx;
    const prevType = this.blockTypes[bIdx] as BlockType;
    if (this.activeBatch) {
      this.activeBatch.blocks.push({ bIdx, prevType, bx, by, bz });
    }
    this.blockTypes[bIdx] = type;

    const baseX = bx * VOXELS_PER_BLOCK;
    const baseY = by * VOXELS_PER_BLOCK;
    const baseZ = bz * VOXELS_PER_BLOCK;

    for (let ly = 0; ly < VOXELS_PER_BLOCK; ly++) {
      const vy = baseY + ly;
      const yOff = vy * WORLD_VOXELS_Z;
      for (let lz = 0; lz < VOXELS_PER_BLOCK; lz++) {
        const vz = baseZ + lz;
        const rowOff = (yOff + vz) * WORLD_VOXELS_X + baseX;
        for (let lx = 0; lx < VOXELS_PER_BLOCK; lx++) {
          const val = sampleBlockVoxel(type, lx, ly, lz, bx, by, bz);
          const idx = rowOff + lx;
          const prev = this.voxels[idx];
          if (prev !== val) {
            if (this.activeBatch && !this.activeBatchSeenVoxels.has(idx)) {
              this.activeBatchSeenVoxels.add(idx);
              this.activeBatch.voxels.push({ idx, prev });
            }
            if (prev === 0 && val !== 0) this.activeVoxelCount++;
            else if (prev !== 0 && val === 0) this.activeVoxelCount--;
            this.voxels[idx] = val;
          }
        }
      }
    }

    const cx = Math.floor(baseX / CHUNK_VOXELS_XZ);
    const cz = Math.floor(baseZ / CHUNK_VOXELS_XZ);
    this.markChunkDirty(cx, cz);

    const chunkIdx = cz * WORLD_CHUNKS_X + cx;
    if (type !== BlockType.AIR && baseY + VOXELS_PER_BLOCK > this.chunkMaxY[chunkIdx]) {
      this.chunkMaxY[chunkIdx] = Math.min(WORLD_VOXELS_Y, baseY + VOXELS_PER_BLOCK);
    }

    const bxInChunk = bx % (CHUNK_VOXELS_XZ / VOXELS_PER_BLOCK);
    const bzInChunk = bz % (CHUNK_VOXELS_XZ / VOXELS_PER_BLOCK);
    if (bxInChunk === 0) this.markChunkDirty(cx - 1, cz);
    if (bxInChunk === 3) this.markChunkDirty(cx + 1, cz);
    if (bzInChunk === 0) this.markChunkDirty(cx, cz - 1);
    if (bzInChunk === 3) this.markChunkDirty(cx, cz + 1);
    if (bxInChunk === 0 && bzInChunk === 0) this.markChunkDirty(cx - 1, cz - 1);
    if (bxInChunk === 0 && bzInChunk === 3) this.markChunkDirty(cx - 1, cz + 1);
    if (bxInChunk === 3 && bzInChunk === 0) this.markChunkDirty(cx + 1, cz - 1);
    if (bxInChunk === 3 && bzInChunk === 3) this.markChunkDirty(cx + 1, cz + 1);

    let lightChanged = false;
    if (registerGameplay) {
      const beforeLights = this.lightAnchors.length;
      this.syncBlockMetadata(bx, by, bz, type);
      lightChanged =
        this.lightAnchors.length !== beforeLights ||
        type === BlockType.TORCH_POST ||
        type === BlockType.CAMPFIRE ||
        type === BlockType.SOUL_LANTERN ||
        type === BlockType.CHISELED_RUNE ||
        type === BlockType.REDSTONE_RUNE ||
        type === BlockType.GLOW_MUSHROOM ||
        type === BlockType.PORTAL_CORE_OPEN ||
        type === BlockType.TNT_BARREL ||
        type === BlockType.CHEST_GOLD ||
        prevType === BlockType.TORCH_POST ||
        prevType === BlockType.CAMPFIRE ||
        prevType === BlockType.SOUL_LANTERN ||
        prevType === BlockType.CHISELED_RUNE ||
        prevType === BlockType.REDSTONE_RUNE ||
        prevType === BlockType.GLOW_MUSHROOM;
    }

    this.minimapVersion++;
    return lightChanged;
  }

  /**
   * Chips real 1×1×1 micro-voxels off the top & corners of a damaged wooden supply crate!
   */
  public chipCrate(bx: number, by: number, bz: number): void {
    const baseX = bx * VOXELS_PER_BLOCK;
    const baseY = by * VOXELS_PER_BLOCK;
    const baseZ = bz * VOXELS_PER_BLOCK;
    for (let ly = 4; ly < 8; ly++) {
      for (let lz = 0; lz < 8; lz++) {
        for (let lx = 0; lx < 8; lx++) {
          const edge = lx === 0 || lx === 7 || lz === 0 || lz === 7 || ly === 7;
          if (!edge) continue;
          if (hash3(baseX + lx, baseY + ly, baseZ + lz) < 0.34) {
            this.setVoxel(baseX + lx, baseY + ly, baseZ + lz, VOXEL.AIR);
          }
        }
      }
    }
  }

  /**
   * Carves a genuine spherical micro-voxel explosion crater (Creeper / TNT blast!),
   * preserving protected foundation (vy < 6), chests, portal frames, and the blacksmith anvil.
   */
  public carveCrater(
    wx: number,
    wy: number,
    wz: number,
    radiusVoxels: number,
    scorch = true,
  ): CraterResult {
    const cx = Math.floor(wx * VOXELS_PER_BLOCK);
    const cy = Math.floor(wy * VOXELS_PER_BLOCK);
    const cz = Math.floor(wz * VOXELS_PER_BLOCK);
    const rCeil = Math.ceil(radiusVoxels + 1);
    const rSq = radiusVoxels * radiusVoxels;
    const scorchSq = (radiusVoxels + 1.4) * (radiusVoxels + 1.4);

    let carvedCount = 0;
    const sampleColors: number[] = [];
    const triggeredTnt: TntRecord[] = [];
    const brokenCrates: CrateRecord[] = [];
    const checkedBlocks = new Set<string>();

    const isProtected = (bType: BlockType): boolean =>
      bType === BlockType.CHEST_GOLD ||
      bType === BlockType.CHEST_GOLD_OPEN ||
      bType === BlockType.PORTAL_FRAME ||
      bType === BlockType.PORTAL_CORE_LOCKED ||
      bType === BlockType.PORTAL_CORE_OPEN ||
      bType === BlockType.ANVIL ||
      bType === BlockType.BRIDGE_PLANK_X ||
      bType === BlockType.BRIDGE_PLANK_Z ||
      bType === BlockType.WATER ||
      bType === BlockType.SWAMP_WATER ||
      bType === BlockType.LILY_WATER ||
      bType === BlockType.SWAMP_LILY ||
      bType === BlockType.LAVA;

    for (let dy = -rCeil; dy <= rCeil; dy++) {
      const vy = cy + dy;
      if (vy < 9 || vy >= WORLD_VOXELS_Y) continue; // Keep deep earth intact so hero never falls through void
      for (let dz = -rCeil; dz <= rCeil; dz++) {
        const vz = cz + dz;
        if (vz < 8 || vz >= WORLD_VOXELS_Z - 8) continue;
        for (let dx = -rCeil; dx <= rCeil; dx++) {
          const vx = cx + dx;
          if (vx < 8 || vx >= WORLD_VOXELS_X - 8) continue;

          const dSq = dx * dx + dy * dy * 1.3 + dz * dz;
          if (dSq > scorchSq) continue;

          const bx = vx >> 3;
          const by = vy >> 3;
          const bz = vz >> 3;
          const bKey = `${bx},${by},${bz}`;
          const bType = this.getBlockType(bx, by, bz);

          if (!checkedBlocks.has(bKey) && dSq <= rSq * 1.45) {
            checkedBlocks.add(bKey);
            const tnt = this.tntBarrels.get(bKey);
            if (tnt) {
              triggeredTnt.push({ ...tnt });
              this.setBlock(bx, by, bz, BlockType.AIR, true);
              continue;
            }
            const crate = this.crates.get(bKey);
            if (crate) {
              brokenCrates.push({ ...crate });
              this.setBlock(bx, by, bz, BlockType.AIR, true);
              continue;
            }
          }

          if (isProtected(bType)) continue;
          const id = this.getVoxelUnsafe(vx, vy, vz);
          if (id === VOXEL.AIR || isWaterVoxel(id) || isLavaVoxel(id)) continue;

          const jitter = (hash3(vx, vy, vz) - 0.5) * 2.2;
          if (dSq + jitter <= rSq) {
            if (sampleColors.length < 24 && Math.random() < 0.25) {
              sampleColors.push(PALETTE[id].hex);
            }
            this.setVoxel(vx, vy, vz, VOXEL.AIR);
            carvedCount++;
          } else if (scorch && Math.random() < 0.45 && PALETTE[id].kind === 1) {
            this.setVoxel(vx, vy, vz, hash3(vx, vy + 7, vz) < 0.55 ? VOXEL.CHARRED_WOOD : VOXEL.SLATE_DARK);
          }
        }
      }
    }

    if (carvedCount > 0) this.minimapVersion++;
    return { carvedCount, sampleColors, triggeredTnt, brokenCrates };
  }

  /**
   * 3D DDA raycast directly through the 224×56×224 micro-voxel grid (Amanatides & Woo).
   */
  public raycast(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance = 90,
    includeWater = false,
  ): VoxelHit | null {
    const ox = origin.x * VOXELS_PER_BLOCK;
    const oy = origin.y * VOXELS_PER_BLOCK;
    const oz = origin.z * VOXELS_PER_BLOCK;

    const dx = direction.x;
    const dy = direction.y;
    const dz = direction.z;

    const maxT = maxDistance * VOXELS_PER_BLOCK;

    let tMin = 0;
    let tMax = maxT;

    const bounds: Array<[number, number, number]> = [
      [ox, dx, WORLD_VOXELS_X],
      [oy, dy, WORLD_VOXELS_Y],
      [oz, dz, WORLD_VOXELS_Z],
    ];
    let entryNormalX = 0;
    let entryNormalY = 0;
    let entryNormalZ = 0;

    for (let axis = 0; axis < 3; axis++) {
      const [o, d, limit] = bounds[axis];
      if (Math.abs(d) < 1e-8) {
        if (o < 0 || o >= limit) return null;
      } else {
        const inv = 1 / d;
        let t1 = (0 - o) * inv;
        let t2 = (limit - o) * inv;
        let nSign = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          nSign = 1;
        }
        if (t1 > tMin) {
          tMin = t1;
          entryNormalX = axis === 0 ? nSign : 0;
          entryNormalY = axis === 1 ? nSign : 0;
          entryNormalZ = axis === 2 ? nSign : 0;
        }
        if (t2 < tMax) tMax = t2;
        if (tMin > tMax) return null;
      }
    }

    const startT = Math.max(0, tMin) + 1e-4;
    const sx = ox + dx * startT;
    const sy = oy + dy * startT;
    const sz = oz + dz * startT;

    let vx = Math.floor(sx);
    let vy = Math.floor(sy);
    let vz = Math.floor(sz);

    const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

    const tDeltaX = stepX !== 0 ? Math.abs(1 / dx) : 1e30;
    const tDeltaY = stepY !== 0 ? Math.abs(1 / dy) : 1e30;
    const tDeltaZ = stepZ !== 0 ? Math.abs(1 / dz) : 1e30;

    let tMaxX =
      stepX > 0 ? (vx + 1 - sx) * tDeltaX : stepX < 0 ? (sx - vx) * tDeltaX : 1e30;
    let tMaxY =
      stepY > 0 ? (vy + 1 - sy) * tDeltaY : stepY < 0 ? (sy - vy) * tDeltaY : 1e30;
    let tMaxZ =
      stepZ > 0 ? (vz + 1 - sz) * tDeltaZ : stepZ < 0 ? (sz - vz) * tDeltaZ : 1e30;

    let nx = entryNormalX;
    let ny = entryNormalY;
    let nz = entryNormalZ;
    let t = startT;

    for (let steps = 0; steps < 600 && t <= tMax; steps++) {
      if (this.inVoxelBounds(vx, vy, vz)) {
        const id = this.getVoxelUnsafe(vx, vy, vz);
        if (id !== VOXEL.AIR && (includeWater || !isWaterVoxel(id))) {
          const hitT = t;
          const px = (ox + dx * hitT) * VOXEL_SIZE;
          const py = (oy + dy * hitT) * VOXEL_SIZE;
          const pz = (oz + dz * hitT) * VOXEL_SIZE;
          return {
            vx,
            vy,
            vz,
            nx,
            ny,
            nz,
            bx: vx >> 3,
            by: vy >> 3,
            bz: vz >> 3,
            lx: vx & 7,
            ly: vy & 7,
            lz: vz & 7,
            voxelId: id,
            point: { x: px, y: py, z: pz },
          };
        }
      } else if (steps > 4) {
        break;
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          vx += stepX;
          t = startT + tMaxX;
          tMaxX += tDeltaX;
          nx = -stepX;
          ny = 0;
          nz = 0;
        } else {
          vz += stepZ;
          t = startT + tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          vy += stepY;
          t = startT + tMaxY;
          tMaxY += tDeltaY;
          nx = 0;
          ny = -stepY;
          nz = 0;
        } else {
          vz += stepZ;
          t = startT + tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      }
    }

    return null;
  }

  public hasLineOfSight(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.4) return true;
    const steps = Math.ceil(dist * 4);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const vx = Math.floor((x0 + dx * t) * VOXELS_PER_BLOCK);
      const vy = Math.floor((y0 + dy * t) * VOXELS_PER_BLOCK);
      const vz = Math.floor((z0 + dz * t) * VOXELS_PER_BLOCK);
      const id = this.getVoxel(vx, vy, vz);
      if (isSolidVoxel(id)) {
        const bType = this.getBlockType(vx >> 3, vy >> 3, vz >> 3);
        if (!isPassableFloraBlock(bType) && bType !== BlockType.IRON_BARS) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Computes walkable ground height (in block units) at (wx, wz) relative to an actor's current foot Y.
   */
  public queryWalkableHeight(wx: number, wz: number, currentFootY: number, radiusVox = 1): number | null {
    if (wx < 0.55 || wx > WORLD_BLOCKS_X - 0.55 || wz < 0.55 || wz > WORLD_BLOCKS_Z - 0.55) {
      return null;
    }

    const vxCenter = Math.floor(wx * VOXELS_PER_BLOCK);
    const vzCenter = Math.floor(wz * VOXELS_PER_BLOCK);
    const currentVy = Math.round(currentFootY * VOXELS_PER_BLOCK);

    const maxStepUp = 4;
    const minCheckVy = Math.max(1, currentVy - 10);
    const maxCheckVy = Math.min(WORLD_VOXELS_Y - 12, currentVy + maxStepUp);

    const offsets = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let bestSurfaceVy = -1;
    let hitHazardAtTop = false;

    for (const [ox, oz] of offsets) {
      const vx = vxCenter + ox;
      const vz = vzCenter + oz;
      if (vx < 0 || vx >= WORLD_VOXELS_X || vz < 0 || vz >= WORLD_VOXELS_Z) continue;

      for (let vy = maxCheckVy; vy >= minCheckVy; vy--) {
        const vId = this.getVoxelUnsafe(vx, vy, vz);
        if (vId === VOXEL.AIR) continue;

        const bType = this.getBlockType(vx >> 3, vy >> 3, vz >> 3);
        if (isPassableFloraBlock(bType)) continue;

        if (isWaterVoxel(vId) || isLavaVoxel(vId)) {
          if (ox === 0 && oz === 0) hitHazardAtTop = true;
          break;
        }

        if (isSolidVoxel(vId)) {
          const surface = vy + 1;
          if (surface > bestSurfaceVy) {
            bestSurfaceVy = surface;
          }
          break;
        }
      }
    }

    if (bestSurfaceVy < 0) return null;
    if (hitHazardAtTop && bestSurfaceVy <= currentVy - 2) return null;

    // Check head/body clearance
    for (let dy = 3; dy <= 10; dy += 2) {
      const checkVy = bestSurfaceVy + dy;
      if (checkVy >= WORLD_VOXELS_Y) continue;
      for (let ox = -radiusVox; ox <= radiusVox; ox++) {
        for (let oz = -radiusVox; oz <= radiusVox; oz++) {
          const vx = vxCenter + ox;
          const vz = vzCenter + oz;
          if (!this.inVoxelBounds(vx, checkVy, vz)) return null;
          const vId = this.getVoxelUnsafe(vx, checkVy, vz);
          if (isSolidVoxel(vId)) {
            const bType = this.getBlockType(vx >> 3, checkVy >> 3, vz >> 3);
            if (isPassableFloraBlock(bType)) continue;
            return null;
          }
        }
      }
    }

    return bestSurfaceVy * VOXEL_SIZE;
  }

  public findTopWalkableY(wx: number, wz: number): number {
    const vx = Math.max(0, Math.min(WORLD_VOXELS_X - 1, Math.floor(wx * VOXELS_PER_BLOCK)));
    const vz = Math.max(0, Math.min(WORLD_VOXELS_Z - 1, Math.floor(wz * VOXELS_PER_BLOCK)));

    for (let vy = WORLD_VOXELS_Y - 1; vy >= 0; vy--) {
      const id = this.getVoxelUnsafe(vx, vy, vz);
      if (id === VOXEL.AIR) continue;
      const bType = this.getBlockType(vx >> 3, vy >> 3, vz >> 3);
      if (
        bType === BlockType.OAK_LEAVES ||
        bType === BlockType.PINE_LEAVES ||
        bType === BlockType.TENT_CANOPY ||
        isPassableFloraBlock(bType)
      ) {
        continue;
      }
      if (isSolidVoxel(id) && !isLavaVoxel(id)) {
        return (vy + 1) * VOXEL_SIZE;
      }
    }
    return 1.0;
  }

  /**
   * Generates a crisp 56×56 RGBA top-down terrain texture representing the micro-voxel world.
   */
  public buildMinimapPixels(resolution = 56): Uint8ClampedArray {
    const data = new Uint8ClampedArray(resolution * resolution * 4);
    const step = WORLD_VOXELS_X / resolution;

    for (let py = 0; py < resolution; py++) {
      const vz = Math.min(WORLD_VOXELS_Z - 1, Math.floor((py + 0.5) * step));
      for (let px = 0; px < resolution; px++) {
        const vx = Math.min(WORLD_VOXELS_X - 1, Math.floor((px + 0.5) * step));
        let r = 20;
        let g = 22;
        let b = 26;

        for (let vy = WORLD_VOXELS_Y - 1; vy >= 0; vy--) {
          const id = this.getVoxelUnsafe(vx, vy, vz);
          if (id === VOXEL.AIR) continue;
          const mat = PALETTE[id];
          // Elevation relief shading for crisp readability of terraces, walls & rivers
          const elevShade = 0.72 + Math.min(0.45, (vy / WORLD_VOXELS_Y) * 0.72);
          r = Math.min(255, Math.round(mat.r * 255 * elevShade));
          g = Math.min(255, Math.round(mat.g * 255 * elevShade));
          b = Math.min(255, Math.round(mat.b * 255 * elevShade));
          break;
        }

        const out = (py * resolution + px) * 4;
        data[out] = r;
        data[out + 1] = g;
        data[out + 2] = b;
        data[out + 3] = 255;
      }
    }

    return data;
  }
}
