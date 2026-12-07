import * as THREE from 'three';
import {
  CHUNK_VOXELS_XZ,
  VOXEL_SIZE,
  WORLD_CHUNKS_X,
  WORLD_VOXELS_X,
  WORLD_VOXELS_Y,
  WORLD_VOXELS_Z,
} from './constants';
import { isOpaqueForAO, PALETTE, VoxelKind } from './palette';
import { VoxelWorld } from './world';

export interface ChunkMeshResult {
  solid: THREE.BufferGeometry | null;
  emissive: THREE.BufferGeometry | null;
  water: THREE.BufferGeometry | null;
  triangleCount: number;
}

interface FaceDef {
  axis: 0 | 1 | 2;
  dir: 1 | -1;
  uAxis: 0 | 1 | 2;
  vAxis: 0 | 1 | 2;
  nx: number;
  ny: number;
  nz: number;
  shade: number;
}

// All 6 faces satisfy (eU x eV) === outward normal (nx, ny, nz)
const FACES: FaceDef[] = [
  { axis: 1, dir: 1, uAxis: 2, vAxis: 0, nx: 0, ny: 1, nz: 0, shade: 1.0 }, // +Y (top)
  { axis: 1, dir: -1, uAxis: 0, vAxis: 2, nx: 0, ny: -1, nz: 0, shade: 0.74 }, // -Y (bottom)
  { axis: 0, dir: 1, uAxis: 1, vAxis: 2, nx: 1, ny: 0, nz: 0, shade: 0.93 }, // +X
  { axis: 0, dir: -1, uAxis: 2, vAxis: 1, nx: -1, ny: 0, nz: 0, shade: 0.88 }, // -X
  { axis: 2, dir: 1, uAxis: 0, vAxis: 1, nx: 0, ny: 0, nz: 1, shade: 0.95 }, // +Z
  { axis: 2, dir: -1, uAxis: 1, vAxis: 0, nx: 0, ny: 0, nz: -1, shade: 0.86 }, // -Z
];

// 4-level vertex AO shading curve for ultra-crisp Minecraft Dungeons micro-voxel crevices
const AO_CURVE = [0.48, 0.69, 0.87, 1.0];

class GeometryBuilder {
  public positions: number[] = [];
  public normals: number[] = [];
  public colors: number[] = [];
  public indices: number[] = [];

  public addQuad(
    p0x: number, p0y: number, p0z: number,
    p1x: number, p1y: number, p1z: number,
    p2x: number, p2y: number, p2z: number,
    p3x: number, p3y: number, p3z: number,
    nx: number, ny: number, nz: number,
    r: number, g: number, b: number,
    ao0: number, ao1: number, ao2: number, ao3: number,
    shade: number,
  ): void {
    const base = this.positions.length / 3;

    this.positions.push(
      p0x, p0y, p0z,
      p1x, p1y, p1z,
      p2x, p2y, p2z,
      p3x, p3y, p3z,
    );

    this.normals.push(
      nx, ny, nz,
      nx, ny, nz,
      nx, ny, nz,
      nx, ny, nz,
    );

    const s0 = AO_CURVE[ao0] * shade;
    const s1 = AO_CURVE[ao1] * shade;
    const s2 = AO_CURVE[ao2] * shade;
    const s3 = AO_CURVE[ao3] * shade;

    this.colors.push(
      r * s0, g * s0, b * s0,
      r * s1, g * s1, b * s1,
      r * s2, g * s2, b * s2,
      r * s3, g * s3, b * s3,
    );

    // Classic Minecraft AO quad diagonal flip to eliminate diagonal shadow artifacts
    if (ao0 + ao2 < ao1 + ao3) {
      this.indices.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    } else {
      this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  public toGeometry(): THREE.BufferGeometry | null {
    if (this.indices.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    return geo;
  }

  public get triangleCount(): number {
    return this.indices.length / 3;
  }
}

// Reusable scratch mask buffer for 2D slice greedy merging (max slice 56 x 32 = 1792)
const MAX_SLICE_CELLS = WORLD_VOXELS_Y * CHUNK_VOXELS_XZ;
const sliceMask = new Int32Array(MAX_SLICE_CELLS);

function vertexAO(side1: boolean, side2: boolean, corner: boolean): number {
  if (side1 && side2) return 0;
  return 3 - ((side1 ? 1 : 0) + (side2 ? 1 : 0) + (corner ? 1 : 0));
}

export function buildChunkMesh(world: VoxelWorld, cx: number, cz: number): ChunkMeshResult {
  const startX = cx * CHUNK_VOXELS_XZ;
  const startZ = cz * CHUNK_VOXELS_XZ;
  const chunkIdx = cz * WORLD_CHUNKS_X + cx;

  // Scan chunk maxY tightly so empty air above terrain/canopies costs zero meshing time
  let maxY = Math.min(WORLD_VOXELS_Y, Math.max(8, world.chunkMaxY[chunkIdx]));
  if (maxY < WORLD_VOXELS_Y) {
    // Safety verify in case edits raised voxels
    maxY = Math.min(WORLD_VOXELS_Y, maxY + 2);
  }

  const solidBuilder = new GeometryBuilder();
  const emissiveBuilder = new GeometryBuilder();
  const waterBuilder = new GeometryBuilder();

  const boundsStart = [startX, 0, startZ];
  const boundsSize = [CHUNK_VOXELS_XZ, maxY, CHUNK_VOXELS_XZ];
  const worldLimits = [WORLD_VOXELS_X, WORLD_VOXELS_Y, WORLD_VOXELS_Z];

  const coord = [0, 0, 0];
  const nCoord = [0, 0, 0];

  const sampleOpaque = (x: number, y: number, z: number): boolean => {
    if (x < 0 || x >= WORLD_VOXELS_X || y < 0 || y >= WORLD_VOXELS_Y || z < 0 || z >= WORLD_VOXELS_Z) {
      return false;
    }
    return isOpaqueForAO(world.getVoxelUnsafe(x, y, z));
  };

  for (let f = 0; f < 6; f++) {
    const face = FACES[f];
    const axis = face.axis;
    const uAxis = face.uAxis;
    const vAxis = face.vAxis;
    const dir = face.dir;

    const sStart = boundsStart[axis];
    const sCount = boundsSize[axis];
    const uStart = boundsStart[uAxis];
    const uCount = boundsSize[uAxis];
    const vStart = boundsStart[vAxis];
    const vCount = boundsSize[vAxis];

    for (let s = 0; s < sCount; s++) {
      const ws = sStart + s;
      const nws = ws + dir;
      const planePos = (dir > 0 ? ws + 1 : ws) * VOXEL_SIZE;

      // Skip bottom-most world face (-Y at y=0) so underground underside isn't needlessly meshed
      if (axis === 1 && dir === -1 && ws === 0) continue;

      // Step 1: Populate 2D face mask for this slice
      let anyVisible = false;
      for (let v = 0; v < vCount; v++) {
        const wv = vStart + v;
        const rowOff = v * uCount;
        for (let u = 0; u < uCount; u++) {
          const wu = uStart + u;

          coord[axis] = ws;
          coord[uAxis] = wu;
          coord[vAxis] = wv;

          const id = world.getVoxelUnsafe(coord[0], coord[1], coord[2]);
          if (id === 0) {
            sliceMask[rowOff + u] = 0;
            continue;
          }

          const mat = PALETTE[id];

          // Check neighbor in face normal direction
          let neighborId = 0;
          if (nws >= 0 && nws < worldLimits[axis]) {
            nCoord[axis] = nws;
            nCoord[uAxis] = wu;
            nCoord[vAxis] = wv;
            neighborId = world.getVoxelUnsafe(nCoord[0], nCoord[1], nCoord[2]);
          }
          const neighborKind = PALETTE[neighborId].kind;

          // Visibility culling rules per material kind
          if (mat.kind === VoxelKind.SOLID) {
            if (neighborKind === VoxelKind.SOLID || neighborKind === VoxelKind.EMISSIVE) {
              sliceMask[rowOff + u] = 0;
              continue;
            }
          } else if (mat.kind === VoxelKind.EMISSIVE) {
            if (neighborKind === VoxelKind.SOLID || neighborKind === VoxelKind.EMISSIVE) {
              sliceMask[rowOff + u] = 0;
              continue;
            }
          } else if (mat.kind === VoxelKind.WATER) {
            // Water only emits faces against air
            if (neighborKind !== VoxelKind.AIR) {
              sliceMask[rowOff + u] = 0;
              continue;
            }
          }

          // Compute 4-corner ambient occlusion for solid voxels
          let aoPack = 0xff; // all 3s (11 11 11 11)
          if (mat.kind === VoxelKind.SOLID) {
            // Sample 8 neighbors on the slice just outside the face (at nws)
            const getAdj = (du: number, dv: number): boolean => {
              nCoord[axis] = nws;
              nCoord[uAxis] = wu + du;
              nCoord[vAxis] = wv + dv;
              return sampleOpaque(nCoord[0], nCoord[1], nCoord[2]);
            };

            const uNeg = getAdj(-1, 0);
            const uPos = getAdj(1, 0);
            const vNeg = getAdj(0, -1);
            const vPos = getAdj(0, 1);

            const c0 = getAdj(-1, -1);
            const c1 = getAdj(1, -1);
            const c2 = getAdj(1, 1);
            const c3 = getAdj(-1, 1);

            const ao0 = vertexAO(uNeg, vNeg, c0);
            const ao1 = vertexAO(uPos, vNeg, c1);
            const ao2 = vertexAO(uPos, vPos, c2);
            const ao3 = vertexAO(uNeg, vPos, c3);

            aoPack = ao0 | (ao1 << 2) | (ao2 << 4) | (ao3 << 6);
          }

          sliceMask[rowOff + u] = (id << 8) | aoPack;
          anyVisible = true;
        }
      }

      if (!anyVisible) continue;

      // Step 2: 2D Greedy rectangle merging across matching (voxelId + aoPack)
      for (let v = 0; v < vCount; v++) {
        const rowOff = v * uCount;
        let u = 0;
        while (u < uCount) {
          const cell = sliceMask[rowOff + u];
          if (cell === 0) {
            u++;
            continue;
          }

          // Expand width along u
          let w = 1;
          while (u + w < uCount && sliceMask[rowOff + u + w] === cell) {
            w++;
          }

          // Expand height along v
          let h = 1;
          outerH: while (v + h < vCount) {
            const checkRow = (v + h) * uCount;
            for (let k = 0; k < w; k++) {
              if (sliceMask[checkRow + u + k] !== cell) {
                break outerH;
              }
            }
            h++;
          }

          // Clear merged rectangle from mask
          for (let dv = 0; dv < h; dv++) {
            const clearRow = (v + dv) * uCount + u;
            for (let du = 0; du < w; du++) {
              sliceMask[clearRow + du] = 0;
            }
          }

          // Emit single merged quad
          const id = cell >>> 8;
          const ao0 = cell & 3;
          const ao1 = (cell >>> 2) & 3;
          const ao2 = (cell >>> 4) & 3;
          const ao3 = (cell >>> 6) & 3;
          const mat = PALETTE[id];

          const u0 = (uStart + u) * VOXEL_SIZE;
          const u1 = (uStart + u + w) * VOXEL_SIZE;
          const v0 = (vStart + v) * VOXEL_SIZE;
          const v1 = (vStart + v + h) * VOXEL_SIZE;

          // Map (planePos, u, v) back to (x, y, z)
          const p0 = [0, 0, 0];
          const p1 = [0, 0, 0];
          const p2 = [0, 0, 0];
          const p3 = [0, 0, 0];

          p0[axis] = planePos; p0[uAxis] = u0; p0[vAxis] = v0;
          p1[axis] = planePos; p1[uAxis] = u1; p1[vAxis] = v0;
          p2[axis] = planePos; p2[uAxis] = u1; p2[vAxis] = v1;
          p3[axis] = planePos; p3[uAxis] = u0; p3[vAxis] = v1;

          const target =
            mat.kind === VoxelKind.SOLID
              ? solidBuilder
              : mat.kind === VoxelKind.EMISSIVE
                ? emissiveBuilder
                : waterBuilder;

          const shade = mat.kind === VoxelKind.EMISSIVE ? 1.0 : face.shade;

          target.addQuad(
            p0[0], p0[1], p0[2],
            p1[0], p1[1], p1[2],
            p2[0], p2[1], p2[2],
            p3[0], p3[1], p3[2],
            face.nx, face.ny, face.nz,
            mat.r, mat.g, mat.b,
            ao0, ao1, ao2, ao3,
            shade,
          );

          u += w;
        }
      }
    }
  }

  return {
    solid: solidBuilder.toGeometry(),
    emissive: emissiveBuilder.toGeometry(),
    water: waterBuilder.toGeometry(),
    triangleCount:
      solidBuilder.triangleCount + emissiveBuilder.triangleCount + waterBuilder.triangleCount,
  };
}
