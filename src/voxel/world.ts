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
import { BlockType, sampleBlockVoxel } from './blockTemplates';
import { isSolidVoxel, isWaterVoxel, VOXEL } from './palette';

export interface LightAnchor {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
  flicker: boolean;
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

    // Mark neighbor chunks dirty when modifying boundary voxels (for face culling + AO!)
    const lx = vx - cx * CHUNK_VOXELS_XZ;
    const lz = vz - cz * CHUNK_VOXELS_XZ;
    if (lx === 0) this.markChunkDirty(cx - 1, cz);
    else if (lx === CHUNK_VOXELS_XZ - 1) this.markChunkDirty(cx + 1, cz);
    if (lz === 0) this.markChunkDirty(cx, cz - 1);
    else if (lz === CHUNK_VOXELS_XZ - 1) this.markChunkDirty(cx, cz + 1);

    // Diagonal neighbor for AO corner accuracy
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

    if (prev === 0 && voxelId !== 0) this.activeVoxelCount++;
    else if (prev !== 0 && voxelId === 0) this.activeVoxelCount--;

    this.voxels[idx] = voxelId;
    this.markVoxelDirty(vx, vy, vz);
    return true;
  }

  /**
   * Stamps a complete 8×8×8 micro-voxel block at block coordinate (bx, by, bz).
   */
  public setBlock(bx: number, by: number, bz: number, type: BlockType, registerGameplay = true): void {
    if (!this.inBlockBounds(bx, by, bz)) return;

    const bIdx = (by * WORLD_BLOCKS_Z + bz) * WORLD_BLOCKS_X + bx;
    const prevType = this.blockTypes[bIdx] as BlockType;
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
          const prev = this.voxels[rowOff + lx];
          if (prev !== val) {
            if (prev === 0 && val !== 0) this.activeVoxelCount++;
            else if (prev !== 0 && val === 0) this.activeVoxelCount--;
            this.voxels[rowOff + lx] = val;
          }
        }
      }
    }

    // Mark owning chunk and possible bordering chunks dirty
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

    if (registerGameplay) {
      const key = this.blockKey(bx, by, bz);
      if (prevType === BlockType.WOOD_CRATE && type !== BlockType.WOOD_CRATE) {
        this.crates.delete(key);
      }
      if (type === BlockType.WOOD_CRATE) {
        this.crates.set(key, { bx, by, bz, hp: 2 });
      }
      if (type === BlockType.CHEST_GOLD) {
        const exists = this.chests.some((c) => c.bx === bx && c.by === by && c.bz === bz);
        if (!exists) {
          this.chests.push({ bx, by, bz, opened: false });
        }
      }
      if (type === BlockType.TORCH_POST) {
        this.lightAnchors.push({
          x: bx + 0.5,
          y: by + 0.92,
          z: bz + 0.5,
          color: 0xff9d3b,
          intensity: 3.4,
          distance: 7.5,
          flicker: true,
        });
      } else if (type === BlockType.CAMPFIRE) {
        this.lightAnchors.push({
          x: bx + 0.5,
          y: by + 0.72,
          z: bz + 0.5,
          color: 0xff7b29,
          intensity: 4.8,
          distance: 9.5,
          flicker: true,
        });
      } else if (type === BlockType.SOUL_LANTERN || type === BlockType.CHISELED_RUNE) {
        this.lightAnchors.push({
          x: bx + 0.5,
          y: by + 0.85,
          z: bz + 0.5,
          color: 0x38e5ff,
          intensity: 3.0,
          distance: 6.5,
          flicker: false,
        });
      }
    }
  }

  /**
   * 3D DDA raycast directly through the 224×56×224 micro-voxel grid (Amanatides & Woo).
   * Returns the exact micro-voxel hit, parent 8×8×8 block, local offset [0..7], and face normal.
   */
  public raycast(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance = 90,
    includeWater = false,
  ): VoxelHit | null {
    // Convert world space (1.0 = 1 block = 8 voxels) into voxel grid space (1.0 = 1 voxel)
    const ox = origin.x * VOXELS_PER_BLOCK;
    const oy = origin.y * VOXELS_PER_BLOCK;
    const oz = origin.z * VOXELS_PER_BLOCK;

    const dx = direction.x;
    const dy = direction.y;
    const dz = direction.z;

    const maxT = maxDistance * VOXELS_PER_BLOCK;

    // Clip ray to world AABB [0, WORLD_VOXELS]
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

  /**
   * Computes walkable ground height (in block units) at (wx, wz) relative to an actor's current foot Y.
   * Respects 8×8×8 micro-voxel stairs, bridges, flagstones, and blocks movement into walls/water.
   */
  public queryWalkableHeight(wx: number, wz: number, currentFootY: number): number | null {
    if (wx < 0.45 || wx > WORLD_BLOCKS_X - 0.45 || wz < 0.45 || wz > WORLD_BLOCKS_Z - 0.45) {
      return null;
    }

    const vxCenter = Math.floor(wx * VOXELS_PER_BLOCK);
    const vzCenter = Math.floor(wz * VOXELS_PER_BLOCK);
    const currentVy = Math.round(currentFootY * VOXELS_PER_BLOCK);

    // Maximum step-up: 4 micro-voxels (0.5 blocks — easily handles 2-voxel stairs & ledges)
    // Maximum drop-down: 10 micro-voxels (1.25 blocks)
    const maxStepUp = 4;
    const minCheckVy = Math.max(1, currentVy - 10);
    const maxCheckVy = Math.min(WORLD_VOXELS_Y - 12, currentVy + maxStepUp);

    // First find solid ground under center (and small 1-voxel cross so bridge plank gaps don't trip hero!)
    const offsets = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let bestSurfaceVy = -1;
    let hitWaterAtTop = false;

    for (const [ox, oz] of offsets) {
      const vx = vxCenter + ox;
      const vz = vzCenter + oz;
      if (vx < 0 || vx >= WORLD_VOXELS_X || vz < 0 || vz >= WORLD_VOXELS_Z) continue;

      for (let vy = maxCheckVy; vy >= minCheckVy; vy--) {
        const vId = this.getVoxelUnsafe(vx, vy, vz);
        if (vId === VOXEL.AIR) continue;

        // Ignore passable flora (flowers, tall grass, mushrooms)
        const bType = this.getBlockType(vx >> 3, vy >> 3, vz >> 3);
        if (
          bType === BlockType.TALL_GRASS ||
          bType === BlockType.FLOWER_PATCH ||
          bType === BlockType.MUSHROOM_CLUSTER
        ) {
          continue;
        }

        if (isWaterVoxel(vId)) {
          if (ox === 0 && oz === 0) hitWaterAtTop = true;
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
    if (hitWaterAtTop && bestSurfaceVy <= currentVy - 2) return null;

    // Check head/body clearance (from bestSurfaceVy + 2 up to bestSurfaceVy + 11) in a 3×3 micro-voxel radius
    for (let dy = 2; dy <= 10; dy += 2) {
      const checkVy = bestSurfaceVy + dy;
      if (checkVy >= WORLD_VOXELS_Y) continue;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const vx = vxCenter + ox;
          const vz = vzCenter + oz;
          if (!this.inVoxelBounds(vx, checkVy, vz)) return null;
          const vId = this.getVoxelUnsafe(vx, checkVy, vz);
          if (isSolidVoxel(vId)) {
            const bType = this.getBlockType(vx >> 3, checkVy >> 3, vz >> 3);
            if (
              bType === BlockType.TALL_GRASS ||
              bType === BlockType.FLOWER_PATCH ||
              bType === BlockType.MUSHROOM_CLUSTER
            ) {
              continue;
            }
            return null;
          }
        }
      }
    }

    return bestSurfaceVy * VOXEL_SIZE;
  }

  /**
   * Finds the topmost walkable ground Y at (wx, wz) from sky downward (for initial spawns).
   */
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
        bType === BlockType.TALL_GRASS ||
        bType === BlockType.FLOWER_PATCH
      ) {
        continue;
      }
      if (isSolidVoxel(id)) {
        return (vy + 1) * VOXEL_SIZE;
      }
    }
    return 1.0;
  }
}
