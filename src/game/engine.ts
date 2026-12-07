import * as THREE from 'three';
import {
  HudSnapshot,
  InteractionMode,
  LightingMood,
  VOXELS_PER_BLOCK,
  VOXEL_SIZE,
  VoxelHit,
  WORLD_BLOCKS_X,
  WORLD_BLOCKS_Z,
  WORLD_CHUNKS_X,
  WORLD_CHUNKS_Z,
} from '../voxel/constants';
import { BlockType } from '../voxel/blockTemplates';
import { generateDungeonWorld } from '../voxel/dungeonGenerator';
import { buildChunkMesh } from '../voxel/mesher';
import { isSolidVoxel, PALETTE, VOXEL } from '../voxel/palette';
import { VoxelWorld } from '../voxel/world';
import { sfx } from './audio';
import {
  buildArrowModel,
  buildEmeraldModel,
  buildEnemyModel,
  buildHeroModel,
  buildSlashArc,
  buildVoxelInspectorGizmo,
  EnemyRig,
  HeroRig,
  InspectorGizmo,
} from './voxelModels';

interface ChunkVisual {
  solid: THREE.Mesh | null;
  emissive: THREE.Mesh | null;
  water: THREE.Mesh | null;
  triangles: number;
}

interface EnemyEntity {
  id: number;
  type: 'zombie' | 'skeleton';
  rig: EnemyRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  patrolRadius: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  hitFlash: number;
  walkPhase: number;
  patrolTargetX: number;
  patrolTargetZ: number;
  patrolWait: number;
}

interface ArrowEntity {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fromEnemy: boolean;
  life: number;
}

interface DebrisVoxel {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
}

interface EmeraldDrop {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  value: number;
}

interface SlashVisual {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  startYaw: number;
  sweep: number;
}

interface PointLightEntry {
  light: THREE.PointLight;
  baseIntensity: number;
  flicker: boolean;
  phase: number;
}

interface AmbientMote {
  mesh: THREE.Mesh;
  originX: number;
  originY: number;
  originZ: number;
  phase: number;
  speed: number;
  isEmber: boolean;
}

const DEBRIS_BOX = new THREE.BoxGeometry(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE);
const MOTE_BOX = new THREE.BoxGeometry(VOXEL_SIZE * 0.72, VOXEL_SIZE * 0.72, VOXEL_SIZE * 0.72);

export class VoxelDungeonEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private pointLights: PointLightEntry[] = [];

  private world: VoxelWorld;
  private chunks: ChunkVisual[] = [];
  private worldGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  // Shared materials for world chunks
  private solidMat: THREE.MeshLambertMaterial;
  private emissiveMat: THREE.MeshBasicMaterial;
  private waterMat: THREE.MeshStandardMaterial;

  // Camera state
  private camTarget = new THREE.Vector3(7.5, 2.0, 17.3);
  private camAzimuth = Math.PI * 0.25; // classic 45° isometric angle
  private targetAzimuth = Math.PI * 0.25;
  private camDistance = 15.5;
  private targetDistance = 15.5;
  private camPitch = 0.80; // ~46° top-down pitch
  private screenShake = 0;

  // Mode & tools
  private mode: InteractionMode = 'adventure';
  private mood: LightingMood = 'woods';
  private showGridInspector = true;
  private selectedBlockType: BlockType = BlockType.MOSSY_BRICK;
  private selectedVoxelId: number = VOXEL.STONE_MID;

  // Hero state
  private heroRig: HeroRig;
  private heroSpawn = { x: 7.5, z: 17.3 };
  private heroX = 7.5;
  private heroY = 2.0;
  private heroZ = 17.3;
  private heroYaw = 0;
  private heroHp = 100;
  private heroMaxHp = 100;
  private heroDead = false;
  private heroWalkPhase = 0;
  private heroInvuln = 0;
  private heroAttackTimer = 0;
  private heroComboStep = 0;
  private heroComboReset = 0;
  private heroRollTimer = 0;
  private heroRollCooldown = 0;
  private heroRollDirX = 0;
  private heroRollDirZ = 1;
  private heroPotionCooldown = 0;
  private moveGoal: { x: number; z: number } | null = null;
  private moveRing: THREE.Mesh;

  // Stats & feedback
  private emeralds = 0;
  private kills = 0;
  private cratesBroken = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;

  // Entities
  private enemies: EnemyEntity[] = [];
  private nextEnemyId = 1;
  private arrows: ArrowEntity[] = [];
  private debris: DebrisVoxel[] = [];
  private emeraldDrops: EmeraldDrop[] = [];
  private slashArcs: SlashVisual[] = [];
  private ambientMotes: AmbientMote[] = [];

  // Input & Raycasting
  private keys = new Set<string>();
  private pointerNdc = new THREE.Vector2(99, 99);
  private pointerDownLeft = false;
  private isOrbitDragging = false;
  private lastDragX = 0;
  private currentHover: VoxelHit | null = null;
  private raycaster = new THREE.Raycaster();
  private inspectorGizmo: InspectorGizmo;

  // Loop state
  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudThrottle = 0;
  private totalTriangles = 0;
  private disposed = false;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Camera (Minecraft Dungeons narrow-FOV top-down isometric perspective)
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.2,
      160,
    );

    this.scene.add(this.worldGroup, this.entityGroup, this.fxGroup);

    // 3. Materials
    this.solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.emissiveMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.waterMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.74,
      roughness: 0.16,
      metalness: 0.08,
    });

    // 4. Lighting
    this.hemiLight = new THREE.HemisphereLight(0xaad4ff, 0x3b4d2a, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe5b4, 1.55);
    this.sunLight.position.set(22, 34, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 80;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // 5. Hero & Gizmos
    this.heroRig = buildHeroModel();
    this.entityGroup.add(this.heroRig.root);

    this.inspectorGizmo = buildVoxelInspectorGizmo();
    this.scene.add(this.inspectorGizmo.group);

    // Click-to-move ground waypoint ring
    const ringGeo = new THREE.RingGeometry(0.18, 0.3, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.moveRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.moveRing.visible = false;
    this.fxGroup.add(this.moveRing);

    // 6. Initialize Chunks & Generate World
    this.world = new VoxelWorld();
    const totalChunks = WORLD_CHUNKS_X * WORLD_CHUNKS_Z;
    for (let i = 0; i < totalChunks; i++) {
      this.chunks.push({ solid: null, emissive: null, water: null, triangles: 0 });
    }

    this.resetDungeon();
    this.setLightingMood('woods');

    // 7. Bind Events & Start Loop
    this.bindEvents();
    this.lastTime = performance.now();
    this.pushHud();
    this.loop(this.lastTime);
  }

  public resetDungeon(): void {
    // Clean up old entities & FX
    for (const e of this.enemies) this.entityGroup.remove(e.rig.root);
    this.enemies = [];
    for (const a of this.arrows) this.fxGroup.remove(a.mesh);
    this.arrows = [];
    for (const d of this.debris) this.fxGroup.remove(d.mesh);
    this.debris = [];
    for (const em of this.emeraldDrops) this.fxGroup.remove(em.mesh);
    this.emeraldDrops = [];
    for (const s of this.slashArcs) this.fxGroup.remove(s.mesh);
    this.slashArcs = [];
    for (const m of this.ambientMotes) this.fxGroup.remove(m.mesh);
    this.ambientMotes = [];

    const layout = generateDungeonWorld(this.world);
    this.rebuildDirtyChunks();
    this.rebuildWorldPointLights();
    this.spawnAmbientMotes();

    // Place hero
    this.heroSpawn = layout.heroSpawn;
    this.heroX = layout.heroSpawn.x;
    this.heroZ = layout.heroSpawn.z;
    this.heroY = this.world.findTopWalkableY(this.heroX, this.heroZ);
    this.heroHp = this.heroMaxHp;
    this.heroDead = false;
    this.heroInvuln = 0;
    this.heroRollCooldown = 0;
    this.heroPotionCooldown = 0;
    this.moveGoal = null;
    this.moveRing.visible = false;
    this.emeralds = 0;
    this.kills = 0;
    this.cratesBroken = 0;

    this.heroRig.root.position.set(this.heroX, this.heroY, this.heroZ);
    this.heroRig.root.visible = true;
    this.camTarget.set(this.heroX, this.heroY + 0.6, this.heroZ);

    // Spawn enemies
    for (const sp of layout.enemySpawns) {
      const rig = buildEnemyModel(sp.type);
      const y = this.world.findTopWalkableY(sp.x, sp.z);
      rig.root.position.set(sp.x, y, sp.z);
      this.entityGroup.add(rig.root);
      const maxHp = sp.type === 'zombie' ? 50 : 35;
      this.enemies.push({
        id: this.nextEnemyId++,
        type: sp.type,
        rig,
        x: sp.x,
        y,
        z: sp.z,
        vx: 0,
        vz: 0,
        yaw: Math.random() * Math.PI * 2,
        homeX: sp.x,
        homeZ: sp.z,
        patrolRadius: sp.patrolRadius,
        hp: maxHp,
        maxHp,
        attackCooldown: 0.5 + Math.random() * 0.8,
        hitFlash: 0,
        walkPhase: Math.random() * Math.PI * 2,
        patrolTargetX: sp.x,
        patrolTargetZ: sp.z,
        patrolWait: Math.random() * 2,
      });
    }

    this.showToast('Welcome to Creeper Woods Bastion — Every block is 8×8×8 micro-voxels!');
    this.pushHud();
  }

  public respawnHero(): void {
    this.heroX = this.heroSpawn.x;
    this.heroZ = this.heroSpawn.z;
    this.heroY = this.world.findTopWalkableY(this.heroX, this.heroZ);
    this.heroHp = this.heroMaxHp;
    this.heroDead = false;
    this.heroInvuln = 1.5;
    this.moveGoal = null;
    this.moveRing.visible = false;
    this.heroRig.root.visible = true;
    this.heroRig.root.position.set(this.heroX, this.heroY, this.heroZ);
    sfx.playPotion();
    this.showToast('Respawned at Adventurer Camp!');
    this.pushHud();
  }

  public setMode(mode: InteractionMode): void {
    this.mode = mode;
    this.moveGoal = null;
    this.moveRing.visible = false;
    if (mode === 'block') {
      this.showToast('8×8×8 Block Builder — Left-Click Place • Right-Click Break');
    } else if (mode === 'voxel') {
      this.showToast('1×1×1 Micro-Sculpt — Left-Click Add Voxel • Right-Click Chisel');
    } else {
      this.showToast('Adventure Mode — WASD/Click Move • Space Roll • Right-Click Bow');
    }
    this.pushHud();
  }

  public setSelectedBlockType(blockType: BlockType): void {
    this.selectedBlockType = blockType;
  }

  public setSelectedVoxelId(voxelId: number): void {
    this.selectedVoxelId = voxelId;
  }

  public setShowGridInspector(show: boolean): void {
    this.showGridInspector = show;
    if (!show && this.mode === 'adventure') {
      this.inspectorGizmo.group.visible = false;
    }
  }

  public rotateCamera(deltaQuarterTurns: number): void {
    this.targetAzimuth += deltaQuarterTurns * (Math.PI * 0.25);
  }

  public resetCamera(): void {
    this.targetAzimuth = Math.PI * 0.25;
    this.targetDistance = 15.5;
  }

  public zoomCamera(delta: number): void {
    this.targetDistance = Math.max(4.6, Math.min(27, this.targetDistance + delta));
  }

  public setLightingMood(mood: LightingMood): void {
    this.mood = mood;
    if (mood === 'woods') {
      this.scene.background = new THREE.Color(0x16221f);
      this.scene.fog = new THREE.FogExp2(0x16221f, 0.0155);
      this.sunLight.color.setHex(0xffe4b5);
      this.sunLight.intensity = 1.62;
      this.sunLight.position.set(24, 34, 18);
      this.hemiLight.color.setHex(0x9ed0ff);
      this.hemiLight.groundColor.setHex(0x415931);
      this.hemiLight.intensity = 0.78;
      this.setLightScale(0.9);
    } else if (mood === 'swamp') {
      this.scene.background = new THREE.Color(0x131d24);
      this.scene.fog = new THREE.FogExp2(0x131d24, 0.02);
      this.sunLight.color.setHex(0xff9e6d);
      this.sunLight.intensity = 1.15;
      this.sunLight.position.set(-18, 22, 22);
      this.hemiLight.color.setHex(0x6d93b5);
      this.hemiLight.groundColor.setHex(0x283a2d);
      this.hemiLight.intensity = 0.56;
      this.setLightScale(1.35);
    } else {
      // Obsidian Crypt Night — torches, campfires & cyan runes dramatically illuminate carved 8x8x8 voxels!
      this.scene.background = new THREE.Color(0x0a0d16);
      this.scene.fog = new THREE.FogExp2(0x0a0d16, 0.022);
      this.sunLight.color.setHex(0x7ca2e8);
      this.sunLight.intensity = 0.52;
      this.sunLight.position.set(16, 30, -14);
      this.hemiLight.color.setHex(0x2c3c66);
      this.hemiLight.groundColor.setHex(0x131622);
      this.hemiLight.intensity = 0.42;
      this.setLightScale(1.85);
    }
  }

  private setLightScale(multiplier: number): void {
    for (const pl of this.pointLights) {
      pl.light.intensity = pl.baseIntensity * multiplier;
    }
  }

  public useHealthPotion(): void {
    if (this.heroDead || this.heroPotionCooldown > 0 || this.heroHp >= this.heroMaxHp) return;
    this.heroHp = Math.min(this.heroMaxHp, this.heroHp + 50);
    this.heroPotionCooldown = 12;
    sfx.playPotion();
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.8, this.heroZ, 0xef4444, 14);
    this.spawnVoxelBurst(this.heroX, this.heroY + 1.0, this.heroZ, 0x34d399, 10);
    this.showToast('Health Potion Restored +50 HP!');
    this.pushHud();
  }

  public triggerDodgeRoll(): void {
    if (this.heroDead || this.heroRollTimer > 0 || this.heroRollCooldown > 0) return;
    let dx = 0;
    let dz = 0;
    const moveVec = this.getKeyboardMoveVector();
    if (moveVec.lengthSq() > 0.01) {
      dx = moveVec.x;
      dz = moveVec.z;
    } else {
      dx = Math.sin(this.heroYaw);
      dz = Math.cos(this.heroYaw);
    }
    const len = Math.hypot(dx, dz) || 1;
    this.heroRollDirX = dx / len;
    this.heroRollDirZ = dz / len;
    this.heroYaw = Math.atan2(this.heroRollDirX, this.heroRollDirZ);
    this.heroRollTimer = 0.28;
    this.heroRollCooldown = 1.35;
    this.heroInvuln = Math.max(this.heroInvuln, 0.34);
    this.moveGoal = null;
    this.moveRing.visible = false;
    sfx.playDodgeRoll();
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.15, this.heroZ, 0xc9b385, 8);
  }

  public triggerChestInteract(): boolean {
    if (this.heroDead) return false;
    for (const chest of this.world.chests) {
      if (chest.opened) continue;
      const dist = Math.hypot(chest.bx + 0.5 - this.heroX, chest.bz + 0.5 - this.heroZ);
      if (dist <= 2.4) {
        this.openChest(chest.bx, chest.by, chest.bz);
        return true;
      }
    }
    return false;
  }

  private openChest(bx: number, by: number, bz: number): void {
    const chest = this.world.chests.find((c) => c.bx === bx && c.by === by && c.bz === bz);
    if (!chest || chest.opened) return;
    chest.opened = true;
    this.world.setBlock(bx, by, bz, BlockType.CHEST_GOLD_OPEN, false);
    this.rebuildDirtyChunks();

    sfx.playChestOpen();
    this.screenShake = Math.max(this.screenShake, 0.12);
    this.spawnVoxelBurst(bx + 0.5, by + 0.65, bz + 0.5, 0xf7cf47, 16);
    this.spawnVoxelBurst(bx + 0.5, by + 0.75, bz + 0.5, 0x38e5ff, 8);

    // Fountain of glowing collectible emeralds!
    for (let i = 0; i < 6; i++) {
      this.spawnEmeraldDrop(bx + 0.5, by + 0.85, bz + 0.5, 5);
    }
    const openedCount = this.world.chests.filter((c) => c.opened).length;
    this.showToast(`Treasure Chest Opened! (${openedCount}/${this.world.chests.length}) +30 Emeralds`);
    this.pushHud();
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.4;
  }

  private spawnAmbientMotes(): void {
    // Rising embers from campfires & torches, plus gentle magical fireflies drifting over the woods & crypt
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    const soulMat = new THREE.MeshBasicMaterial({ color: 0x5df2ff });
    const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xcff774 });

    for (const anchor of this.world.lightAnchors) {
      const count = anchor.flicker ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(MOTE_BOX, anchor.flicker ? emberMat : soulMat);
        this.fxGroup.add(mesh);
        this.ambientMotes.push({
          mesh,
          originX: anchor.x,
          originY: anchor.y,
          originZ: anchor.z,
          phase: Math.random() * Math.PI * 2,
          speed: 0.65 + Math.random() * 0.65,
          isEmber: true,
        });
      }
    }

    // Forest & stream fireflies
    for (let i = 0; i < 18; i++) {
      const mesh = new THREE.Mesh(MOTE_BOX, fireflyMat);
      this.fxGroup.add(mesh);
      const x = 2 + Math.random() * (WORLD_BLOCKS_X - 4);
      const z = 2 + Math.random() * (WORLD_BLOCKS_Z - 4);
      const y = this.world.findTopWalkableY(x, z) + 0.8 + Math.random() * 1.4;
      this.ambientMotes.push({
        mesh,
        originX: x,
        originY: y,
        originZ: z,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 0.6,
        isEmber: false,
      });
    }
  }

  private rebuildWorldPointLights(): void {
    for (const entry of this.pointLights) {
      this.scene.remove(entry.light);
    }
    this.pointLights = [];

    // Cap active dynamic point lights at 12 for silky 60fps across all GPUs, prioritizing campfires & torches
    const sorted = [...this.world.lightAnchors].sort((a, b) => b.intensity - a.intensity).slice(0, 12);
    for (const anchor of sorted) {
      const light = new THREE.PointLight(anchor.color, anchor.intensity, anchor.distance, 1.8);
      light.position.set(anchor.x, anchor.y, anchor.z);
      this.scene.add(light);
      this.pointLights.push({
        light,
        baseIntensity: anchor.intensity,
        flicker: anchor.flicker,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private rebuildDirtyChunks(): void {
    let changed = false;
    for (let cz = 0; cz < WORLD_CHUNKS_Z; cz++) {
      for (let cx = 0; cx < WORLD_CHUNKS_X; cx++) {
        const idx = cz * WORLD_CHUNKS_X + cx;
        if (!this.world.dirtyChunks[idx]) continue;
        this.world.dirtyChunks[idx] = 0;
        changed = true;

        const visual = this.chunks[idx];
        if (visual.solid) {
          this.worldGroup.remove(visual.solid);
          visual.solid.geometry.dispose();
          visual.solid = null;
        }
        if (visual.emissive) {
          this.worldGroup.remove(visual.emissive);
          visual.emissive.geometry.dispose();
          visual.emissive = null;
        }
        if (visual.water) {
          this.worldGroup.remove(visual.water);
          visual.water.geometry.dispose();
          visual.water = null;
        }

        const res = buildChunkMesh(this.world, cx, cz);
        visual.triangles = res.triangleCount;

        if (res.solid) {
          const m = new THREE.Mesh(res.solid, this.solidMat);
          m.castShadow = true;
          m.receiveShadow = true;
          this.worldGroup.add(m);
          visual.solid = m;
        }
        if (res.emissive) {
          const m = new THREE.Mesh(res.emissive, this.emissiveMat);
          this.worldGroup.add(m);
          visual.emissive = m;
        }
        if (res.water) {
          const m = new THREE.Mesh(res.water, this.waterMat);
          m.receiveShadow = true;
          this.worldGroup.add(m);
          visual.water = m;
        }
      }
    }

    if (changed) {
      let tris = 0;
      for (const c of this.chunks) tris += c.triangles;
      this.totalTriangles = tris;
    }
  }

  // ==================== INPUT HANDLERS ====================

  private onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    this.keys.add(code);

    if (code === 'Space' && this.mode === 'adventure') {
      e.preventDefault();
      this.triggerDodgeRoll();
    } else if (code === 'KeyQ') {
      this.rotateCamera(-1);
    } else if (code === 'KeyE') {
      if (this.mode === 'adventure' && this.triggerChestInteract()) {
        return;
      }
      this.rotateCamera(1);
    } else if (code === 'KeyH') {
      this.useHealthPotion();
    } else if (code === 'KeyJ') {
      if (this.mode === 'adventure') this.performMeleeAttack();
    } else if (code === 'KeyK') {
      if (this.mode === 'adventure') this.performBowShot();
    } else if (code === 'KeyC') {
      this.resetCamera();
    } else if (code === 'KeyR' && this.heroDead) {
      this.respawnHero();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.isOrbitDragging) {
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.targetAzimuth -= dx * 0.008;
      return;
    }

    if (this.pointerDownLeft && this.mode === 'adventure' && !e.shiftKey) {
      this.updateHoverRaycast();
      if (this.currentHover) {
        this.moveGoal = { x: this.currentHover.point.x, z: this.currentHover.point.z };
      }
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.target !== this.renderer.domElement) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.updateHoverRaycast();

    // Middle mouse button orbits camera smoothly in any mode
    if (e.button === 1) {
      e.preventDefault();
      this.isOrbitDragging = true;
      this.lastDragX = e.clientX;
      return;
    }

    if (this.mode === 'adventure') {
      if (e.button === 0) {
        this.pointerDownLeft = true;
        if (this.heroDead) return;

        // Shift + Left-Click: stand & slash toward cursor
        if (e.shiftKey) {
          this.performMeleeAttack();
          return;
        }

        // Check if clicking near an unopened chest
        if (this.currentHover) {
          const hitBlock = this.world.getBlockType(
            this.currentHover.bx,
            this.currentHover.by,
            this.currentHover.bz,
          );
          if (hitBlock === BlockType.CHEST_GOLD) {
            const dist = Math.hypot(
              this.currentHover.bx + 0.5 - this.heroX,
              this.currentHover.bz + 0.5 - this.heroZ,
            );
            if (dist <= 2.6) {
              this.openChest(this.currentHover.bx, this.currentHover.by, this.currentHover.bz);
              return;
            }
          }

          // Check if clicking near an enemy or a breakable crate
          const clickedPoint = this.currentHover.point;
          const clickedEnemy = this.enemies.find(
            (en) => Math.hypot(en.x - clickedPoint.x, en.z - clickedPoint.z) < 1.15,
          );
          if (clickedEnemy) {
            const distHero = Math.hypot(clickedEnemy.x - this.heroX, clickedEnemy.z - this.heroZ);
            if (distHero <= 2.4) {
              this.facePoint(clickedEnemy.x, clickedEnemy.z);
              this.performMeleeAttack();
              return;
            }
          }

          if (hitBlock === BlockType.WOOD_CRATE) {
            const distHero = Math.hypot(
              this.currentHover.bx + 0.5 - this.heroX,
              this.currentHover.bz + 0.5 - this.heroZ,
            );
            if (distHero <= 2.5) {
              this.facePoint(this.currentHover.bx + 0.5, this.currentHover.bz + 0.5);
              this.performMeleeAttack();
              return;
            }
          }

          // Otherwise click-to-move waypoint!
          this.moveGoal = { x: clickedPoint.x, z: clickedPoint.z };
          this.moveRing.position.set(clickedPoint.x, clickedPoint.y + 0.04, clickedPoint.z);
          this.moveRing.visible = true;
        }
      } else if (e.button === 2) {
        if (!this.heroDead) this.performBowShot();
      }
    } else if (this.mode === 'block') {
      if (!this.currentHover) return;
      if (e.button === 0) {
        // Place full 8×8×8 sculpted block adjacent to hovered face
        const tbx = this.currentHover.bx + this.currentHover.nx;
        const tby = this.currentHover.by + this.currentHover.ny;
        const tbz = this.currentHover.bz + this.currentHover.nz;
        if (this.world.inBlockBounds(tbx, tby, tbz)) {
          // Don't entomb hero
          const distHero = Math.hypot(tbx + 0.5 - this.heroX, tbz + 0.5 - this.heroZ);
          if (distHero < 0.72 && tby >= Math.floor(this.heroY) && tby <= Math.floor(this.heroY + 1.5)) {
            this.showToast('Move hero clear before placing block here');
            return;
          }
          this.world.setBlock(tbx, tby, tbz, this.selectedBlockType, true);
          this.rebuildDirtyChunks();
          if (
            this.selectedBlockType === BlockType.TORCH_POST ||
            this.selectedBlockType === BlockType.CAMPFIRE ||
            this.selectedBlockType === BlockType.CHISELED_RUNE
          ) {
            this.rebuildWorldPointLights();
            this.setLightingMood(this.mood);
          }
          sfx.playVoxelPlace(false);
          this.pushHud();
        }
      } else if (e.button === 2) {
        // Break entire 8×8×8 block (keep y=0 bedrock floor intact)
        if (this.currentHover.by === 0) {
          this.showToast('Base foundation layer (Y=0) is protected');
          return;
        }
        const { bx, by, bz, voxelId } = this.currentHover;
        this.world.setBlock(bx, by, bz, BlockType.AIR, true);
        this.rebuildDirtyChunks();
        this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, PALETTE[voxelId].hex, 14);
        sfx.playVoxelBreak(false);
        this.pushHud();
      }
    } else if (this.mode === 'voxel') {
      if (!this.currentHover) return;
      if (e.button === 0) {
        // Place a single 1×1×1 micro-voxel!
        const tvx = this.currentHover.vx + this.currentHover.nx;
        const tvy = this.currentHover.vy + this.currentHover.ny;
        const tvz = this.currentHover.vz + this.currentHover.nz;
        if (this.world.setVoxel(tvx, tvy, tvz, this.selectedVoxelId)) {
          this.rebuildDirtyChunks();
          sfx.playVoxelPlace(true);
          this.pushHud();
        }
      } else if (e.button === 2) {
        // Chisel away a single 1×1×1 micro-voxel!
        if (this.currentHover.vy <= 1) {
          this.showToast('Cannot chisel below world base');
          return;
        }
        const { vx, vy, vz, voxelId } = this.currentHover;
        if (this.world.setVoxel(vx, vy, vz, VOXEL.AIR)) {
          this.rebuildDirtyChunks();
          this.spawnVoxelBurst(
            (vx + 0.5) * VOXEL_SIZE,
            (vy + 0.5) * VOXEL_SIZE,
            (vz + 0.5) * VOXEL_SIZE,
            PALETTE[voxelId].hex,
            4,
          );
          sfx.playVoxelBreak(true);
          this.pushHud();
        }
      }
    }
  };

  private onPointerUp = (): void => {
    this.pointerDownLeft = false;
    this.isOrbitDragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.zoomCamera(e.deltaY * 0.012);
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.dispose();
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }

  // ==================== COMBAT & VFX ====================

  private facePoint(tx: number, tz: number): void {
    const dx = tx - this.heroX;
    const dz = tz - this.heroZ;
    if (dx * dx + dz * dz > 1e-4) {
      this.heroYaw = Math.atan2(dx, dz);
    }
  }

  public performMeleeAttack(): void {
    if (this.heroDead || this.heroAttackTimer > 0.08) return;

    if (this.currentHover) {
      this.facePoint(this.currentHover.point.x, this.currentHover.point.z);
    }

    const step = this.heroComboStep;
    this.heroComboStep = (this.heroComboStep + 1) % 3;
    this.heroComboReset = 0.85;
    this.heroAttackTimer = step === 2 ? 0.34 : 0.25;
    this.moveGoal = null;
    this.moveRing.visible = false;

    sfx.playSwordSwing(step);

    // Spawn luminous sweeping voxel slash arc
    const arc = buildSlashArc();
    arc.position.set(this.heroX, this.heroY + 0.78, this.heroZ);
    const sweepDir = step === 1 ? -1 : 1;
    const baseYaw = -this.heroYaw + Math.PI * 0.5;
    arc.rotation.y = baseYaw - sweepDir * 0.65;
    if (step === 2) {
      arc.scale.setScalar(1.25);
      (arc.material as THREE.MeshBasicMaterial).color.setHex(0xfef08a);
    }
    this.fxGroup.add(arc);
    this.slashArcs.push({
      mesh: arc,
      age: 0,
      duration: 0.19,
      startYaw: arc.rotation.y,
      sweep: sweepDir * (step === 2 ? 2.4 : 1.5),
    });

    // Hit enemies in front cleave cone
    const fwdX = Math.sin(this.heroYaw);
    const fwdZ = Math.cos(this.heroYaw);
    const reach = step === 2 ? 2.35 : 2.05;
    const dmg = step === 2 ? 28 : 18;
    let hitSomething = false;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.x - this.heroX;
      const dz = en.z - this.heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach) continue;

      const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
      if (step === 2 || dot > 0.12 || dist < 0.9) {
        hitSomething = true;
        this.damageEnemy(en, dmg, dx / (dist || 1), dz / (dist || 1), step === 2 ? 6.5 : 4.2);
      }
    }

    // Also damage breakable wooden supply crates in cleave range!
    const cratesToCheck = Array.from(this.world.crates.values());
    for (const crate of cratesToCheck) {
      const cx = crate.bx + 0.5;
      const cz = crate.bz + 0.5;
      const dx = cx - this.heroX;
      const dz = cz - this.heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach + 0.25) continue;
      const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
      if (step === 2 || dot > 0.08) {
        hitSomething = true;
        this.hitCrate(crate.bx, crate.by, crate.bz, step === 2 ? 2 : 1);
      }
    }

    if (hitSomething) {
      sfx.playHit(step === 2);
      this.screenShake = Math.max(this.screenShake, step === 2 ? 0.13 : 0.07);
    }
  }

  public performBowShot(): void {
    if (this.heroDead) return;
    this.updateHoverRaycast();
    if (this.currentHover) {
      this.facePoint(this.currentHover.point.x, this.currentHover.point.z);
    }
    const dirX = Math.sin(this.heroYaw);
    const dirZ = Math.cos(this.heroYaw);
    const speed = 15.5;
    const mesh = buildArrowModel(false);
    const sx = this.heroX + dirX * 0.45;
    const sy = this.heroY + 0.92;
    const sz = this.heroZ + dirZ * 0.45;
    mesh.position.set(sx, sy, sz);
    mesh.rotation.y = this.heroYaw;
    this.fxGroup.add(mesh);

    this.arrows.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: dirX * speed,
      vy: 0.4,
      vz: dirZ * speed,
      fromEnemy: false,
      life: 1.8,
    });
    sfx.playBowShoot();
  }

  private hitCrate(bx: number, by: number, bz: number, dmg: number): void {
    const key = this.world.blockKey(bx, by, bz);
    const crate = this.world.crates.get(key);
    if (!crate) return;
    crate.hp -= dmg;
    this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, 0xb68650, 8);
    if (crate.hp <= 0) {
      this.world.setBlock(bx, by, bz, BlockType.AIR, true);
      this.rebuildDirtyChunks();
      this.cratesBroken++;
      sfx.playCrateBreak();
      this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, 0x9b6e3c, 16);
      this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, 0x4a5059, 6);
      // Drop 2–3 glowing emeralds!
      const count = 2 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        this.spawnEmeraldDrop(bx + 0.5, by + 0.55, bz + 0.5, 2);
      }
      this.pushHud();
    }
  }

  private damageEnemy(en: EnemyEntity, dmg: number, kbX: number, kbZ: number, kbStrength: number): void {
    en.hp -= dmg;
    en.hitFlash = 0.16;
    en.vx += kbX * kbStrength;
    en.vz += kbZ * kbStrength;

    const hitColor = en.type === 'zombie' ? 0x5e8a48 : 0xe3dfd3;
    this.spawnVoxelBurst(en.x, en.y + 0.85, en.z, hitColor, 9);

    if (en.hp <= 0) {
      // Enemy defeated!
      this.entityGroup.remove(en.rig.root);
      const idx = this.enemies.indexOf(en);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.kills++;
      this.spawnVoxelBurst(en.x, en.y + 0.9, en.z, hitColor, 18);
      this.spawnEmeraldDrop(en.x, en.y + 0.65, en.z, 3);
      this.spawnEmeraldDrop(en.x, en.y + 0.75, en.z, 3);
      this.pushHud();
    }
  }

  private damageHero(dmg: number, fromX: number, fromZ: number): void {
    if (this.heroDead || this.heroInvuln > 0) return;
    this.heroHp = Math.max(0, this.heroHp - dmg);
    this.heroInvuln = 0.65;
    this.screenShake = Math.max(this.screenShake, 0.16);
    sfx.playHit(true);
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.9, this.heroZ, 0xef4444, 10);

    // Subtle knockback
    const dx = this.heroX - fromX;
    const dz = this.heroZ - fromZ;
    const len = Math.hypot(dx, dz) || 1;
    const tryX = this.heroX + (dx / len) * 0.32;
    const tryZ = this.heroZ + (dz / len) * 0.32;
    const h = this.world.queryWalkableHeight(tryX, tryZ, this.heroY);
    if (h !== null) {
      this.heroX = tryX;
      this.heroZ = tryZ;
      this.heroY = h;
    }

    if (this.heroHp <= 0) {
      this.heroDead = true;
      this.heroRig.root.visible = false;
      this.spawnVoxelBurst(this.heroX, this.heroY + 0.9, this.heroZ, 0xb82d35, 22);
      this.showToast('You fell in battle! Press R to respawn at Campfire.');
    }
    this.pushHud();
  }

  private spawnEmeraldDrop(x: number, y: number, z: number, value: number): void {
    const mesh = buildEmeraldModel();
    mesh.position.set(x, y, z);
    this.fxGroup.add(mesh);
    const angle = Math.random() * Math.PI * 2;
    const spd = 1.2 + Math.random() * 1.8;
    this.emeraldDrops.push({
      mesh,
      x,
      y,
      z,
      vx: Math.cos(angle) * spd,
      vy: 3.4 + Math.random() * 1.8,
      vz: Math.sin(angle) * spd,
      age: 0,
      value,
    });
  }

  private spawnVoxelBurst(x: number, y: number, z: number, hexColor: number, count: number): void {
    const mat = new THREE.MeshLambertMaterial({ color: hexColor });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(DEBRIS_BOX, mat);
      const scale = 0.75 + Math.random() * 0.65;
      m.scale.setScalar(scale);
      m.position.set(
        x + (Math.random() - 0.5) * 0.35,
        y + (Math.random() - 0.5) * 0.35,
        z + (Math.random() - 0.5) * 0.35,
      );
      m.castShadow = true;
      this.fxGroup.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.2;
      this.debris.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 3.8,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
      });
    }
  }

  // ==================== UPDATE LOOP ====================

  private getKeyboardMoveVector(): THREE.Vector3 {
    let forward = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    if (forward === 0 && right === 0) return new THREE.Vector3();

    // Align WASD to current isometric camera facing!
    const camFwdX = -Math.sin(this.camAzimuth);
    const camFwdZ = -Math.cos(this.camAzimuth);
    const camRightX = Math.cos(this.camAzimuth);
    const camRightZ = -Math.sin(this.camAzimuth);

    const vx = camFwdX * forward + camRightX * right;
    const vz = camFwdZ * forward + camRightZ * right;
    const v = new THREE.Vector3(vx, 0, vz);
    if (v.lengthSq() > 0) v.normalize();
    return v;
  }

  private updateHoverRaycast(): void {
    if (Math.abs(this.pointerNdc.x) > 1.05 || Math.abs(this.pointerNdc.y) > 1.05) {
      this.currentHover = null;
      this.inspectorGizmo.group.visible = false;
      return;
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = this.world.raycast(
      this.raycaster.ray.origin,
      this.raycaster.ray.direction,
      85,
      this.mode !== 'adventure',
    );
    this.currentHover = hit;

    const shouldShowGizmo =
      hit !== null && (this.showGridInspector || this.mode === 'block' || this.mode === 'voxel');

    if (!shouldShowGizmo || !hit) {
      this.inspectorGizmo.group.visible = false;
      return;
    }

    this.inspectorGizmo.group.visible = true;

    if (this.mode === 'block') {
      // Highlight the parent block being targeted, and snap the inner box or frame to the placement slot
      const targetBx = hit.bx + hit.nx;
      const targetBy = hit.by + hit.ny;
      const targetBz = hit.bz + hit.nz;
      this.inspectorGizmo.group.position.set(targetBx, targetBy, targetBz);
      this.inspectorGizmo.voxelCursor.visible = false;
      (this.inspectorGizmo.blockFrame.material as THREE.LineBasicMaterial).color.setHex(0x34d399);
      this.inspectorGizmo.subGridTicks.visible = true;
    } else if (this.mode === 'voxel') {
      // Show the parent 8×8×8 block cage AND the exact 1×1×1 micro-voxel target!
      this.inspectorGizmo.group.position.set(hit.bx, hit.by, hit.bz);
      this.inspectorGizmo.voxelCursor.visible = true;
      this.inspectorGizmo.voxelCursor.position.set(
        (hit.lx + 0.5) * VOXEL_SIZE,
        (hit.ly + 0.5) * VOXEL_SIZE,
        (hit.lz + 0.5) * VOXEL_SIZE,
      );
      (this.inspectorGizmo.blockFrame.material as THREE.LineBasicMaterial).color.setHex(0xfacc15);
      (this.inspectorGizmo.voxelCursor.material as THREE.MeshBasicMaterial).color.setHex(0x38e5ff);
      this.inspectorGizmo.subGridTicks.visible = true;
    } else {
      // Adventure Mode with Grid Inspector active: shows golden 8×8×8 block cage + exact hovered 1×1×1 voxel!
      this.inspectorGizmo.group.position.set(hit.bx, hit.by, hit.bz);
      this.inspectorGizmo.voxelCursor.visible = true;
      this.inspectorGizmo.voxelCursor.position.set(
        (hit.lx + 0.5) * VOXEL_SIZE,
        (hit.ly + 0.5) * VOXEL_SIZE,
        (hit.lz + 0.5) * VOXEL_SIZE,
      );
      (this.inspectorGizmo.blockFrame.material as THREE.LineBasicMaterial).color.setHex(0xfacc15);
      (this.inspectorGizmo.voxelCursor.material as THREE.MeshBasicMaterial).color.setHex(0x38e5ff);
      this.inspectorGizmo.subGridTicks.visible = true;
    }
  }

  private updateHero(dt: number): void {
    if (this.heroInvuln > 0) this.heroInvuln = Math.max(0, this.heroInvuln - dt);
    if (this.heroAttackTimer > 0) this.heroAttackTimer = Math.max(0, this.heroAttackTimer - dt);
    if (this.heroComboReset > 0) {
      this.heroComboReset -= dt;
      if (this.heroComboReset <= 0) this.heroComboStep = 0;
    }
    if (this.heroRollCooldown > 0) this.heroRollCooldown = Math.max(0, this.heroRollCooldown - dt);
    if (this.heroPotionCooldown > 0) this.heroPotionCooldown = Math.max(0, this.heroPotionCooldown - dt);

    if (this.heroDead) return;

    let moveX = 0;
    let moveZ = 0;
    let speed = 5.4;

    if (this.heroRollTimer > 0) {
      this.heroRollTimer = Math.max(0, this.heroRollTimer - dt);
      moveX = this.heroRollDirX;
      moveZ = this.heroRollDirZ;
      speed = 11.2;
    } else {
      const kb = this.getKeyboardMoveVector();
      if (kb.lengthSq() > 0.01) {
        moveX = kb.x;
        moveZ = kb.z;
        this.moveGoal = null;
        this.moveRing.visible = false;
      } else if (this.moveGoal) {
        const dx = this.moveGoal.x - this.heroX;
        const dz = this.moveGoal.z - this.heroZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.22) {
          this.moveGoal = null;
          this.moveRing.visible = false;
        } else {
          moveX = dx / dist;
          moveZ = dz / dist;
        }
      }
    }

    const moving = Math.hypot(moveX, moveZ) > 0.05;
    if (moving) {
      const stepX = moveX * speed * dt;
      const stepZ = moveZ * speed * dt;

      // Try diagonal first, then wall-slide along X and Z independently
      const nextH = this.world.queryWalkableHeight(this.heroX + stepX, this.heroZ + stepZ, this.heroY);
      if (nextH !== null) {
        this.heroX += stepX;
        this.heroZ += stepZ;
        this.heroY += (nextH - this.heroY) * Math.min(1, dt * 22);
      } else {
        const tryX = this.world.queryWalkableHeight(this.heroX + stepX, this.heroZ, this.heroY);
        if (tryX !== null) {
          this.heroX += stepX;
          this.heroY += (tryX - this.heroY) * Math.min(1, dt * 22);
        }
        const tryZ = this.world.queryWalkableHeight(this.heroX, this.heroZ + stepZ, this.heroY);
        if (tryZ !== null) {
          this.heroZ += stepZ;
          this.heroY += (tryZ - this.heroY) * Math.min(1, dt * 22);
        }
      }

      if (this.heroAttackTimer <= 0.05) {
        const targetYaw = Math.atan2(moveX, moveZ);
        let diff = targetYaw - this.heroYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.heroYaw += diff * Math.min(1, dt * 16);
      }

      this.heroWalkPhase += dt * (this.heroRollTimer > 0 ? 18 : 12.5);
    } else {
      // Settle limbs gracefully
      this.heroWalkPhase = 0;
    }

    // Apply hero transform & crisp Minecraft Dungeons limb animations
    this.heroRig.root.position.set(this.heroX, this.heroY, this.heroZ);
    this.heroRig.root.rotation.y = this.heroYaw;

    // Dodge roll forward somersault spin!
    if (this.heroRollTimer > 0) {
      const t = 1 - this.heroRollTimer / 0.28;
      this.heroRig.bodyPivot.rotation.x = t * Math.PI * 2;
      this.heroRig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.28;
    } else {
      this.heroRig.bodyPivot.rotation.x = 0;
      this.heroRig.bodyPivot.position.y = moving ? Math.abs(Math.sin(this.heroWalkPhase)) * 0.07 : 0;
    }

    const swing = moving ? Math.sin(this.heroWalkPhase) * 0.72 : 0;
    this.heroRig.leftLeg.rotation.x = swing;
    this.heroRig.rightLeg.rotation.x = -swing;
    this.heroRig.leftArm.rotation.x = -swing * 0.75;

    // Cape flutter
    this.heroRig.cape.rotation.x = moving
      ? 0.35 + Math.abs(Math.sin(this.heroWalkPhase * 0.7)) * 0.28
      : 0.08 + Math.sin(this.elapsed * 2.5) * 0.05;

    // Sword attack swing animation
    if (this.heroAttackTimer > 0) {
      const p = 1 - this.heroAttackTimer / 0.28;
      this.heroRig.rightArm.rotation.x = -1.6 + p * 2.4;
      this.heroRig.rightArm.rotation.z = -0.35 + Math.sin(p * Math.PI) * 0.9;
    } else {
      this.heroRig.rightArm.rotation.x = swing * 0.55 - 0.15;
      this.heroRig.rightArm.rotation.z = 0;
    }

    // Pulse waypoint ring
    if (this.moveRing.visible) {
      const pulse = 0.85 + Math.sin(this.elapsed * 8) * 0.18;
      this.moveRing.scale.setScalar(pulse);
    }
  }

  private updateEnemies(dt: number): void {
    for (const en of this.enemies) {
      if (en.attackCooldown > 0) en.attackCooldown -= dt;
      if (en.hitFlash > 0) {
        en.hitFlash -= dt;
        const flashColor = en.hitFlash > 0 ? 0xffffff : 0x000000;
        for (const m of en.rig.hitMeshes) {
          const mat = m.material as THREE.MeshLambertMaterial;
          mat.emissive.setHex(flashColor);
        }
      }

      // Apply knockback decay
      if (Math.hypot(en.vx, en.vz) > 0.1) {
        const nx = en.x + en.vx * dt;
        const nz = en.z + en.vz * dt;
        const nh = this.world.queryWalkableHeight(nx, nz, en.y);
        if (nh !== null) {
          en.x = nx;
          en.z = nz;
          en.y = nh;
        }
        en.vx *= Math.pow(0.004, dt);
        en.vz *= Math.pow(0.004, dt);
      }

      const dxHero = this.heroX - en.x;
      const dzHero = this.heroZ - en.z;
      const distHero = Math.hypot(dxHero, dzHero);
      const aggro = !this.heroDead && distHero < 7.8;

      let moveX = 0;
      let moveZ = 0;
      let moveSpd = en.type === 'zombie' ? 2.45 : 2.15;

      if (aggro) {
        const targetYaw = Math.atan2(dxHero, dzHero);
        en.yaw = targetYaw;

        if (en.type === 'zombie') {
          if (distHero > 1.05) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else if (en.attackCooldown <= 0) {
            en.attackCooldown = 1.15;
            this.damageHero(14, en.x, en.z);
          }
        } else {
          // Skeleton keeps bow range (3.8..6.2 blocks) and shoots arrows!
          if (distHero > 6.0) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else if (distHero < 3.2) {
            moveX = -dxHero / distHero;
            moveZ = -dzHero / distHero;
          }
          if (en.attackCooldown <= 0 && distHero < 7.6) {
            en.attackCooldown = 1.9 + Math.random() * 0.5;
            const arrow = buildArrowModel(true);
            const sx = en.x + (dxHero / distHero) * 0.4;
            const sy = en.y + 0.95;
            const sz = en.z + (dzHero / distHero) * 0.4;
            arrow.position.set(sx, sy, sz);
            arrow.rotation.y = targetYaw;
            this.fxGroup.add(arrow);
            this.arrows.push({
              mesh: arrow,
              x: sx,
              y: sy,
              z: sz,
              vx: (dxHero / distHero) * 9.5,
              vy: 0.25,
              vz: (dzHero / distHero) * 9.5,
              fromEnemy: true,
              life: 1.8,
            });
            sfx.playBowShoot();
          }
        }
      } else {
        // Gentle idle patrol around home post
        moveSpd = 1.25;
        en.patrolWait -= dt;
        const pdx = en.patrolTargetX - en.x;
        const pdz = en.patrolTargetZ - en.z;
        const pdist = Math.hypot(pdx, pdz);
        if (pdist < 0.35 || en.patrolWait < -4) {
          if (en.patrolWait <= 0) {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.random() * en.patrolRadius;
            en.patrolTargetX = en.homeX + Math.cos(ang) * r;
            en.patrolTargetZ = en.homeZ + Math.sin(ang) * r;
            en.patrolWait = 1.8 + Math.random() * 2.5;
          }
        } else if (en.patrolWait <= 1.2) {
          moveX = pdx / pdist;
          moveZ = pdz / pdist;
          en.yaw = Math.atan2(moveX, moveZ);
        }
      }

      const moving = Math.hypot(moveX, moveZ) > 0.05;
      if (moving) {
        const nx = en.x + moveX * moveSpd * dt;
        const nz = en.z + moveZ * moveSpd * dt;
        const nh = this.world.queryWalkableHeight(nx, nz, en.y);
        if (nh !== null) {
          en.x = nx;
          en.z = nz;
          en.y += (nh - en.y) * Math.min(1, dt * 16);
        }
        en.walkPhase += dt * 8.5;
      }

      en.rig.root.position.set(en.x, en.y, en.z);
      en.rig.bodyPivot.rotation.y = en.yaw;
      const legSwing = moving ? Math.sin(en.walkPhase) * 0.6 : 0;
      en.rig.leftLeg.rotation.x = legSwing;
      en.rig.rightLeg.rotation.x = -legSwing;

      // Health bar billboard above wounded enemies
      const damaged = en.hp < en.maxHp;
      en.rig.hpBarBg.visible = damaged;
      en.rig.hpBarFill.visible = damaged;
      if (damaged) {
        const ratio = Math.max(0.01, en.hp / en.maxHp);
        en.rig.hpBarFill.scale.x = ratio;
        en.rig.hpBarBg.quaternion.copy(this.camera.quaternion);
        en.rig.hpBarFill.quaternion.copy(this.camera.quaternion);
      }
    }
  }

  private updateProjectilesAndFx(dt: number): void {
    // 1. Arrows
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      a.vy -= 2.2 * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      a.mesh.position.set(a.x, a.y, a.z);

      let remove = a.life <= 0;

      // Voxel world collision check
      const vx = Math.floor(a.x * VOXELS_PER_BLOCK);
      const vy = Math.floor(a.y * VOXELS_PER_BLOCK);
      const vz = Math.floor(a.z * VOXELS_PER_BLOCK);
      const hitVox = this.world.getVoxel(vx, vy, vz);
      if (isSolidVoxel(hitVox)) {
        const bType = this.world.getBlockType(vx >> 3, vy >> 3, vz >> 3);
        if (!a.fromEnemy && bType === BlockType.WOOD_CRATE) {
          this.hitCrate(vx >> 3, vy >> 3, vz >> 3, 2);
        } else {
          this.spawnVoxelBurst(a.x, a.y, a.z, PALETTE[hitVox].hex, 4);
        }
        remove = true;
      }

      // Actor collision
      if (!remove) {
        if (a.fromEnemy) {
          if (!this.heroDead && Math.hypot(a.x - this.heroX, a.z - this.heroZ) < 0.55 && Math.abs(a.y - (this.heroY + 0.85)) < 0.85) {
            this.damageHero(12, a.x - a.vx * 0.1, a.z - a.vz * 0.1);
            remove = true;
          }
        } else {
          for (const en of this.enemies) {
            if (Math.hypot(a.x - en.x, a.z - en.z) < 0.62 && Math.abs(a.y - (en.y + 0.85)) < 0.9) {
              const spd = Math.hypot(a.vx, a.vz) || 1;
              this.damageEnemy(en, 20, a.vx / spd, a.vz / spd, 3.8);
              sfx.playHit(false);
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) {
        this.fxGroup.remove(a.mesh);
        this.arrows.splice(i, 1);
      }
    }

    // 2. Micro-Voxel Debris Particles (1×1×1 voxel scale!)
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.fxGroup.remove(d.mesh);
        this.debris.splice(i, 1);
        continue;
      }
      d.vy -= 14 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      const fade = 1 - d.life / d.maxLife;
      d.mesh.scale.setScalar(Math.max(0.01, fade));
    }

    // 3. Collectible Emeralds with magnetic hero pickup
    for (let i = this.emeraldDrops.length - 1; i >= 0; i--) {
      const em = this.emeraldDrops[i];
      em.age += dt;

      const groundY = this.world.findTopWalkableY(em.x, em.z);
      em.vy -= 12 * dt;
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      em.z += em.vz * dt;
      if (em.y < groundY + 0.16) {
        em.y = groundY + 0.16;
        em.vy = Math.abs(em.vy) > 0.8 ? -em.vy * 0.42 : 0;
        em.vx *= 0.72;
        em.vz *= 0.72;
      }

      // Magnetize toward hero after short pop delay
      if (!this.heroDead && em.age > 0.25) {
        const dx = this.heroX - em.x;
        const dz = this.heroZ - em.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.6) {
          const pull = Math.min(14, (2.8 - dist) * 6.5);
          em.x += (dx / (dist || 1)) * pull * dt;
          em.z += (dz / (dist || 1)) * pull * dt;
          em.y += (this.heroY + 0.65 - em.y) * Math.min(1, dt * 8);
        }
        if (dist < 0.55) {
          this.emeralds += em.value;
          sfx.playEmeraldPickup();
          this.fxGroup.remove(em.mesh);
          this.emeraldDrops.splice(i, 1);
          this.pushHud();
          continue;
        }
      }

      em.mesh.position.set(em.x, em.y + Math.sin(em.age * 5.2) * 0.08, em.z);
      em.mesh.rotation.y = em.age * 3.0;
    }

    // 4. Sword Slash Arcs
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      const s = this.slashArcs[i];
      s.age += dt;
      if (s.age >= s.duration) {
        this.fxGroup.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
        this.slashArcs.splice(i, 1);
        continue;
      }
      const p = s.age / s.duration;
      s.mesh.rotation.y = s.startYaw + p * s.sweep;
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
    }
  }

  private updateCameraAndLights(dt: number): void {
    // Smooth azimuth & zoom interpolation
    this.camAzimuth += (this.targetAzimuth - this.camAzimuth) * Math.min(1, dt * 9);
    this.camDistance += (this.targetDistance - this.camDistance) * Math.min(1, dt * 10);

    // Smoothly track hero
    const desiredTarget = new THREE.Vector3(this.heroX, this.heroY + 0.55, this.heroZ);
    this.camTarget.lerp(desiredTarget, Math.min(1, dt * 7.5));

    // Subtle combat screen shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.screenShake > 0.001) {
      shakeX = (Math.random() - 0.5) * this.screenShake;
      shakeY = (Math.random() - 0.5) * this.screenShake;
      this.screenShake = Math.max(0, this.screenShake - dt * 0.75);
    }

    const horiz = Math.cos(this.camPitch) * this.camDistance;
    const vert = Math.sin(this.camPitch) * this.camDistance;
    this.camera.position.set(
      this.camTarget.x + Math.sin(this.camAzimuth) * horiz + shakeX,
      this.camTarget.y + vert + shakeY,
      this.camTarget.z + Math.cos(this.camAzimuth) * horiz,
    );
    this.camera.lookAt(this.camTarget);

    // Keep shadow frustum centered near world center/hero for ultra-crisp micro-voxel shadows
    const sx = THREE.MathUtils.clamp(this.camTarget.x, 8, WORLD_BLOCKS_X - 8);
    const sz = THREE.MathUtils.clamp(this.camTarget.z, 8, WORLD_BLOCKS_Z - 8);
    this.sunLight.target.position.set(sx, 2, sz);
    const sunOffset =
      this.mood === 'woods'
        ? [16, 28, 12]
        : this.mood === 'swamp'
          ? [-16, 20, 14]
          : [10, 26, -12];
    this.sunLight.position.set(sx + sunOffset[0], sunOffset[1], sz + sunOffset[2]);

    // Flicker campfire & torch point lights organically
    const moodMul = this.mood === 'woods' ? 0.9 : this.mood === 'swamp' ? 1.35 : 1.85;
    for (const pl of this.pointLights) {
      if (pl.flicker) {
        const wave =
          Math.sin(this.elapsed * 9.5 + pl.phase) * 0.14 +
          Math.sin(this.elapsed * 17.3 + pl.phase * 2.1) * 0.08;
        pl.light.intensity = pl.baseIntensity * moodMul * (1 + wave);
      }
    }

    // Subtle living water surface shimmer
    const waterBob = Math.sin(this.elapsed * 2.1) * 0.014;
    for (const c of this.chunks) {
      if (c.water) c.water.position.y = waterBob;
    }

    // Animate ambient floating embers & fireflies (1×1×1 micro-voxel sparks!)
    for (const m of this.ambientMotes) {
      if (m.isEmber) {
        const cycle = (this.elapsed * m.speed + m.phase) % 1;
        m.mesh.position.set(
          m.originX + Math.sin(this.elapsed * 2.8 + m.phase) * 0.24,
          m.originY + cycle * 1.45,
          m.originZ + Math.cos(this.elapsed * 2.3 + m.phase) * 0.24,
        );
        const s = Math.sin(cycle * Math.PI);
        m.mesh.scale.setScalar(Math.max(0.05, s));
      } else {
        const t = this.elapsed * m.speed + m.phase;
        m.mesh.position.set(
          m.originX + Math.sin(t) * 0.85,
          m.originY + Math.sin(t * 1.7) * 0.35,
          m.originZ + Math.cos(t * 0.9) * 0.85,
        );
        const glow = 0.55 + Math.sin(t * 3.2) * 0.45;
        m.mesh.scale.setScalar(glow);
      }
    }
  }

  private pushHud(): void {
    const opened = this.world.chests.filter((c) => c.opened).length;
    this.onHudUpdate({
      hp: Math.ceil(this.heroHp),
      maxHp: this.heroMaxHp,
      emeralds: this.emeralds,
      kills: this.kills,
      chestsOpened: opened,
      totalChests: this.world.chests.length,
      cratesBroken: this.cratesBroken,
      potionCooldown: Math.min(1, this.heroPotionCooldown / 12),
      rollCooldown: Math.min(1, this.heroRollCooldown / 1.35),
      comboStep: this.heroComboStep,
      hover: this.currentHover,
      activeVoxelsCount: this.world.activeVoxelCount,
      totalTriangles: this.totalTriangles,
      toast: this.toastTimer > 0 ? this.toastMessage : null,
      heroDead: this.heroDead,
    });
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }

    this.updateHero(dt);
    this.updateEnemies(dt);
    this.updateProjectilesAndFx(dt);
    this.updateCameraAndLights(dt);
    this.updateHoverRaycast();

    this.renderer.render(this.scene, this.camera);

    // Sync HUD at ~15Hz for crisp coordinate inspector & smooth cooldown rings
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.065) {
      this.hudThrottle = 0;
      this.pushHud();
    }
  };
}
