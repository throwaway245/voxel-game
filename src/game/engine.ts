import * as THREE from 'three';
import {
  BrushSize,
  DIFFICULTY_META,
  DifficultyTier,
  EnemyKind,
  FloatingPopup,
  GearItem,
  HudSnapshot,
  InteractionMode,
  LightingMood,
  MinimapBlip,
  STAGE_LIST,
  StageId,
  VOXELS_PER_BLOCK,
  VOXEL_SIZE,
  VoxelHit,
  WORLD_BLOCKS_X,
  WORLD_BLOCKS_Z,
  WORLD_CHUNKS_X,
  WORLD_CHUNKS_Z,
  WorldPrompt,
} from '../voxel/constants';
import { BlockType, resolveRotatedBlockType } from '../voxel/blockTemplates';
import { generateDungeonWorld, unlockWorldPortal } from '../voxel/dungeonGenerator';
import { buildChunkMesh } from '../voxel/mesher';
import { isLavaVoxel, isSolidVoxel, PALETTE, VOXEL } from '../voxel/palette';
import { VoxelWorld } from '../voxel/world';
import { sfx } from './audio';
import {
  ARTIFACTS,
  createStarterEquipment,
  enchantGearItem,
  rarityColorHex,
  rarityLabelColor,
  rollGearDrop,
} from './gear';
import {
  applyHeroEquipmentVisuals,
  buildArrowModel,
  buildDangerRing,
  buildEmeraldModel,
  buildEnemyModel,
  buildHealthAppleModel,
  buildHeroModel,
  buildLightningBoltMesh,
  buildLootBeamModel,
  buildMagicOrbModel,
  buildShockwaveRing,
  buildSlashArc,
  buildSoulWispModel,
  buildThrownTntModel,
  buildVoxelInspectorGizmo,
  buildXpOrbModel,
  createGlowSprite,
  EnemyRig,
  getCachedBasic,
  getCachedLambert,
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
  type: EnemyKind;
  name: string;
  title?: string;
  isBoss: boolean;
  variant: 'moss' | 'obsidian';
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
  radius: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  specialCooldown: number;
  windupTimer: number;
  windupDuration: number;
  windupKind: 'none' | 'creeper' | 'slam' | 'bow' | 'cleave' | 'summon';
  dangerRing: THREE.Group | null;
  hitFlash: number;
  burnTimer: number;
  burnTick: number;
  burnDps: number;
  walkPhase: number;
  patrolTargetX: number;
  patrolTargetZ: number;
  patrolWait: number;
  hissPlayed: boolean;
}

interface ProjectileEntity {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  fromEnemy: boolean;
  damage: number;
  piercing: boolean;
  hitEnemyIds: Set<number>;
  isMagic: boolean;
  colorHex: number;
  life: number;
  bonusSouls: number;
}

interface ThrownTntEntity {
  mesh: THREE.Group;
  ring: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  maxFuse: number;
  landed: boolean;
}

interface PendingExplosion {
  x: number;
  y: number;
  z: number;
  delay: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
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
  baseScale: number;
}

interface PickupEntity {
  kind: 'emerald' | 'xp' | 'soul' | 'apple' | 'tnt';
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

interface LootDropEntity {
  id: string;
  item: GearItem;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  age: number;
}

interface SlashVisual {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  startYaw: number;
  sweep: number;
  startScale: number;
}

interface RingVisual {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  maxRadius: number;
}

interface BoltVisual {
  group: THREE.Group;
  light: THREE.PointLight;
  age: number;
  duration: number;
}

interface PointLightEntry {
  light: THREE.PointLight;
  halo: THREE.Sprite | null;
  baseIntensity: number;
  baseHaloOpacity: number;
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

interface WorldPopup {
  id: number;
  text: string;
  sub?: string;
  wx: number;
  wy: number;
  wz: number;
  vy: number;
  age: number;
  maxAge: number;
  color: string;
  isCrit?: boolean;
}

type PendingAction =
  | { kind: 'enemy'; enemyId: number }
  | { kind: 'chest'; bx: number; by: number; bz: number }
  | { kind: 'crate'; bx: number; by: number; bz: number }
  | { kind: 'loot'; id: string }
  | { kind: 'anvil' }
  | { kind: 'portal' }
  | null;

const DEBRIS_BOX = new THREE.BoxGeometry(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE);
const MOTE_BOX = new THREE.BoxGeometry(VOXEL_SIZE * 0.72, VOXEL_SIZE * 0.72, VOXEL_SIZE * 0.72);
const TEMP_VEC3 = new THREE.Vector3();

const ENEMY_DISPLAY_NAME: Record<EnemyKind, string> = {
  zombie: 'Mossy Zombie',
  skeleton: 'Bone Archer',
  creeper: 'Creeper',
  vindicator: 'Armored Vindicator',
  golem: 'Stone Golem',
  necromancer: 'Bog Necromancer',
};

export class VoxelDungeonEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onOpenInventory?: () => void;
  private onSelectVoxelCallback?: (voxelId: number) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private heroLight: THREE.PointLight;
  private pointLights: PointLightEntry[] = [];
  private haloSprites: THREE.Sprite[] = [];

  public readonly world: VoxelWorld;
  private chunks: ChunkVisual[] = [];
  private worldGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private solidMat: THREE.MeshLambertMaterial;
  private emissiveMat: THREE.MeshBasicMaterial;
  private waterMat: THREE.MeshStandardMaterial;

  // Camera state
  private titleActive = true;
  private camTarget = new THREE.Vector3(14, 2.2, 13.5);
  private camAzimuth = Math.PI * 0.25;
  private targetAzimuth = Math.PI * 0.25;
  private camDistance = 20.5;
  private targetDistance = 15.2;
  private camPitch = 0.79;
  private screenShake = 0;
  private hitstopTimer = 0;
  private damageFlash = 0;

  // Mode, stage & builder tools
  private mode: InteractionMode = 'adventure';
  private stage: StageId = 'woods';
  private difficulty: DifficultyTier = 'default';
  private seed = 1042;
  private mood: LightingMood = 'woods';
  private showGridInspector = false;
  private selectedBlockType: BlockType = BlockType.MOSSY_BRICK;
  private blockRotation = 0;
  private selectedVoxelId: number = VOXEL.STONE_MID;
  private brushSize: BrushSize = 1;
  private sculptDragMode: 'none' | 'add' | 'remove' = 'none';
  private sculptDragTimer = 0;
  private stageCleared = false;

  // Hero state & progression (persists across stage advances!)
  private heroRig: HeroRig;
  private heroSpawn = { x: 7.5, z: 17.3 };
  private heroX = 7.5;
  private heroY = 2.0;
  private heroZ = 17.3;
  private heroYaw = 0;
  private heroBaseMaxHp = 100;
  private heroHp = 100;
  private heroMaxHp = 100;
  private heroSouls = 35;
  private heroMaxSouls = 100;
  private heroLevel = 1;
  private heroXp = 0;
  private heroXpToNext = 60;
  private enchantPoints = 1;
  private tntCount = 3;
  private heroDead = false;
  private heroWalkPhase = 0;
  private heroInvuln = 0;
  private heroHitFlash = 0;
  private heroAttackTimer = 0;
  private heroAttackDuration = 0.25;
  private heroComboStep = 0;
  private heroComboReset = 0;
  private heroRollTimer = 0;
  private heroRollCooldown = 0;
  private heroRollDirX = 0;
  private heroRollDirZ = 1;
  private heroPotionCooldown = 0;
  private mushroomCooldown = 0;
  private mushroomActiveTimer = 0;
  private lightningCooldown = 0;
  private harvesterCooldown = 0;
  private lavaBurnTick = 0;

  // Bow charge mechanic
  private isChargingBow = false;
  private bowCharge = 0;
  private bowShowTimer = 0;
  private bowAimLine: THREE.Mesh;

  // Click-to-move & auto-interact
  private moveGoal: { x: number; z: number } | null = null;
  private pendingAction: PendingAction = null;
  private moveRing: THREE.Mesh;

  // Equipment & Loot
  private equipped = createStarterEquipment();
  private inventory: GearItem[] = [];
  private unseenLootCount = 0;
  private blacksmithRolls = 0;

  // Stats & feedback
  private emeralds = 20;
  private kills = 0;
  private totalStageEnemies = 0;
  private cratesBroken = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;

  // Entities
  private enemies: EnemyEntity[] = [];
  private nextEnemyId = 1;
  private hoveredEnemy: EnemyEntity | null = null;
  private projectiles: ProjectileEntity[] = [];
  private thrownTnts: ThrownTntEntity[] = [];
  private pendingExplosions: PendingExplosion[] = [];
  private debris: DebrisVoxel[] = [];
  private pickups: PickupEntity[] = [];
  private lootDrops: LootDropEntity[] = [];
  private slashArcs: SlashVisual[] = [];
  private ringVisuals: RingVisual[] = [];
  private boltVisuals: BoltVisual[] = [];
  private ambientMotes: AmbientMote[] = [];
  private worldPopups: WorldPopup[] = [];
  private nextPopupId = 1;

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
  private paused = false;
  private disposed = false;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    options?: {
      onOpenInventory?: () => void;
      onSelectVoxel?: (voxelId: number) => void;
    },
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onOpenInventory = options?.onOpenInventory;
    this.onSelectVoxelCallback = options?.onSelectVoxel;

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.2,
      170,
    );
    this.scene.add(this.worldGroup, this.entityGroup, this.fxGroup);

    // 3. Shared Chunk Materials
    this.solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.emissiveMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.waterMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.76,
      roughness: 0.14,
      metalness: 0.1,
    });

    // 4. Three-point cinematic Minecraft Dungeons lighting!
    this.hemiLight = new THREE.HemisphereLight(0xaad4ff, 0x3b4d2a, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe5b4, 1.62);
    this.sunLight.position.set(22, 34, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 85;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.022;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool/warm rim backlight for razor-sharp 8×8×8 micro-voxel silhouettes!
    this.rimLight = new THREE.DirectionalLight(0x7cc8ff, 0.35);
    this.rimLight.position.set(-20, 14, -18);
    this.scene.add(this.rimLight);

    // Soft hero lantern fill light (stronger in dark crypt/swamp)
    this.heroLight = new THREE.PointLight(0xffcf87, 1.1, 6.2, 1.8);
    this.scene.add(this.heroLight);

    // 5. Hero & Gizmos
    this.heroRig = buildHeroModel();
    applyHeroEquipmentVisuals(this.heroRig, this.equipped.weapon, this.equipped.armor);
    this.entityGroup.add(this.heroRig.root);

    this.inspectorGizmo = buildVoxelInspectorGizmo();
    this.scene.add(this.inspectorGizmo.group);

    // Click-to-move ground waypoint ring
    const ringGeo = new THREE.RingGeometry(0.18, 0.32, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.moveRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.moveRing.visible = false;
    this.fxGroup.add(this.moveRing);

    // Bow aim guide beam when holding Right-Click
    const aimGeo = new THREE.PlaneGeometry(0.16, 1);
    aimGeo.rotateX(-Math.PI / 2);
    aimGeo.translate(0, 0, 0.5);
    this.bowAimLine = new THREE.Mesh(
      aimGeo,
      new THREE.MeshBasicMaterial({
        color: 0x5de6e0,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.bowAimLine.visible = false;
    this.fxGroup.add(this.bowAimLine);

    // 6. Initialize Chunks & Generate Stage 1
    this.world = new VoxelWorld();
    const totalChunks = WORLD_CHUNKS_X * WORLD_CHUNKS_Z;
    for (let i = 0; i < totalChunks; i++) {
      this.chunks.push({ solid: null, emissive: null, water: null, triangles: 0 });
    }

    this.recomputeHeroStats(true);
    this.loadStage('woods', false, this.seed);
    this.camTarget.set(14.0, 2.5, 13.5);
    this.camDistance = 21.5;

    // 7. Bind Events & Start Loop
    this.bindEvents();
    this.lastTime = performance.now();
    this.pushHud();
    this.loop(this.lastTime);
  }

  // ==================== PUBLIC CONTROLS ====================

  public startGame(initialMode: InteractionMode = 'adventure'): void {
    this.titleActive = false;
    this.mode = initialMode;
    this.showGridInspector = initialMode !== 'adventure';
    this.targetDistance = initialMode === 'voxel' ? 10.5 : 15.2;
    this.targetAzimuth = Math.PI * 0.25;
    sfx.playPortalOpen();
    if (initialMode === 'adventure') {
      this.showToast('Slay the Moss-Stone Golem to awaken the Ancient Portal!');
    } else if (initialMode === 'block') {
      this.showToast('8×8×8 Block Builder — Left-Click Place • Right-Click Break • R Rotate');
    } else {
      this.showToast('1×1×1 Micro-Sculpt — Click/Drag Add • Right-Click Chisel • Alt Pick');
    }
    this.pushHud();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.pointerDownLeft = false;
      this.isChargingBow = false;
      this.bowCharge = 0;
      this.bowAimLine.visible = false;
    }
  }

  public getMinimapPixels(): Uint8ClampedArray {
    return this.world.buildMinimapPixels(56);
  }

  public setStage(stage: StageId, randomizeSeed = false): void {
    const nextSeed = randomizeSeed ? Math.floor(Math.random() * 9000) + 1000 : this.seed;
    this.loadStage(stage, true, nextSeed);
  }

  public setDifficulty(diff: DifficultyTier): void {
    this.difficulty = diff;
    this.loadStage(this.stage, true, this.seed);
    this.showToast(`Difficulty set to ${DIFFICULTY_META[diff].label}!`);
  }

  public randomizeWorld(): void {
    this.seed = Math.floor(Math.random() * 9000) + 1000;
    this.loadStage(this.stage, true, this.seed);
    this.showToast(`Generated Seed #${this.seed}`);
  }

  public resetDungeon(resetHeroProgress = false): void {
    if (resetHeroProgress) {
      this.heroLevel = 1;
      this.heroXp = 0;
      this.heroXpToNext = 60;
      this.heroBaseMaxHp = 100;
      this.enchantPoints = 1;
      this.emeralds = 20;
      this.tntCount = 3;
      this.kills = 0;
      this.cratesBroken = 0;
      this.equipped = createStarterEquipment();
      this.inventory = [];
      this.unseenLootCount = 0;
      this.blacksmithRolls = 0;
      applyHeroEquipmentVisuals(this.heroRig, this.equipped.weapon, this.equipped.armor);
      this.recomputeHeroStats(true);
    }
    this.loadStage(this.stage, !this.titleActive, this.seed);
  }

  public advanceNextStage(): void {
    const idx = STAGE_LIST.findIndex((s) => s.id === this.stage);
    if (idx < STAGE_LIST.length - 1) {
      const next = STAGE_LIST[idx + 1];
      this.loadStage(next.id, true, this.seed + 13);
      sfx.playPortalOpen();
      this.showToast(`Entered ${next.name}! Defeat ${next.bossName}!`);
    } else {
      // Escalate difficulty tier and loop back to Creeper Woods!
      const nextDiff: DifficultyTier =
        this.difficulty === 'default'
          ? 'adventure'
          : this.difficulty === 'adventure'
            ? 'apocalypse'
            : 'apocalypse';
      this.difficulty = nextDiff;
      this.seed = Math.floor(Math.random() * 9000) + 1000;
      this.loadStage('woods', true, this.seed);
      sfx.playLevelUp();
      this.showToast(`${DIFFICULTY_META[nextDiff].label} Tier Unlocked! Loot & foes upgraded!`);
    }
  }

  private loadStage(stage: StageId, announce: boolean, seed: number): void {
    this.stage = stage;
    this.seed = seed;
    this.stageCleared = false;
    this.hoveredEnemy = null;
    this.pendingAction = null;
    this.moveGoal = null;
    this.moveRing.visible = false;
    this.isChargingBow = false;
    this.bowCharge = 0;
    this.bowAimLine.visible = false;

    // Clear all dynamic groups cleanly
    for (const e of this.enemies) {
      this.entityGroup.remove(e.rig.root);
      if (e.dangerRing) this.fxGroup.remove(e.dangerRing);
    }
    this.enemies = [];
    for (const p of this.projectiles) this.fxGroup.remove(p.mesh);
    this.projectiles = [];
    for (const t of this.thrownTnts) {
      this.fxGroup.remove(t.mesh);
      this.fxGroup.remove(t.ring);
    }
    this.thrownTnts = [];
    this.pendingExplosions = [];
    for (const d of this.debris) this.fxGroup.remove(d.mesh);
    this.debris = [];
    for (const pk of this.pickups) this.fxGroup.remove(pk.mesh);
    this.pickups = [];
    for (const ld of this.lootDrops) this.fxGroup.remove(ld.mesh);
    this.lootDrops = [];
    for (const s of this.slashArcs) this.fxGroup.remove(s.mesh);
    this.slashArcs = [];
    for (const r of this.ringVisuals) this.fxGroup.remove(r.mesh);
    this.ringVisuals = [];
    for (const b of this.boltVisuals) {
      this.fxGroup.remove(b.group);
      this.scene.remove(b.light);
    }
    this.boltVisuals = [];
    for (const m of this.ambientMotes) this.fxGroup.remove(m.mesh);
    this.ambientMotes = [];
    this.worldPopups = [];

    const layout = generateDungeonWorld(this.world, stage, seed);
    this.rebuildDirtyChunks();
    this.rebuildWorldPointLights();
    this.spawnAmbientMotes();

    const meta = STAGE_LIST.find((s) => s.id === stage) ?? STAGE_LIST[0];
    this.setLightingMood(meta.defaultMood);

    // Place hero & heal slightly on new stage
    this.heroSpawn = layout.heroSpawn;
    this.heroX = layout.heroSpawn.x;
    this.heroZ = layout.heroSpawn.z;
    this.heroY = this.world.findTopWalkableY(this.heroX, this.heroZ);
    this.recomputeHeroStats(false);
    this.heroHp = Math.min(this.heroMaxHp, Math.max(this.heroHp, Math.round(this.heroMaxHp * 0.85)));
    if (this.heroDead) this.heroHp = this.heroMaxHp;
    this.heroDead = false;
    this.heroInvuln = 0.8;
    this.heroRollCooldown = 0;
    this.tntCount = Math.max(this.tntCount, 2);

    this.heroRig.root.position.set(this.heroX, this.heroY, this.heroZ);
    this.heroRig.root.visible = true;
    if (!this.titleActive) {
      this.camTarget.set(this.heroX, this.heroY + 0.55, this.heroZ);
    }

    // Spawn enemies scaled by stage + difficulty
    const diff = DIFFICULTY_META[this.difficulty];
    const stageScale = stage === 'crypt' ? 1.55 : stage === 'swamp' ? 1.25 : 1.0;

    for (const sp of layout.enemySpawns) {
      this.spawnEnemy(
        sp.type,
        sp.x,
        sp.z,
        sp.patrolRadius,
        diff.hpMul * stageScale,
        Boolean(sp.isBoss),
        sp.name,
        sp.title,
        sp.variant ?? 'moss',
      );
    }
    this.totalStageEnemies = this.enemies.length;

    if (announce) {
      this.showToast(`${meta.name} — Slay ${meta.bossName} to open the Portal!`);
    }
    this.pushHud();
  }

  private spawnEnemy(
    type: EnemyKind,
    x: number,
    z: number,
    patrolRadius: number,
    hpScale: number,
    isBoss = false,
    customName?: string,
    title?: string,
    variant: 'moss' | 'obsidian' = 'moss',
  ): EnemyEntity {
    const rig = buildEnemyModel(type, variant);
    const y = this.world.findTopWalkableY(x, z);
    rig.root.position.set(x, y, z);
    this.entityGroup.add(rig.root);

    const baseHp =
      type === 'golem'
        ? variant === 'obsidian'
          ? 360
          : 260
        : type === 'necromancer'
          ? 270
          : type === 'vindicator'
            ? 78
            : type === 'zombie'
              ? 52
              : type === 'creeper'
                ? 42
                : 38;
    const maxHp = Math.round(baseHp * hpScale);
    const radius = type === 'golem' ? 0.92 : type === 'necromancer' ? 0.65 : 0.45;

    const entity: EnemyEntity = {
      id: this.nextEnemyId++,
      type,
      name: customName ?? ENEMY_DISPLAY_NAME[type],
      title,
      isBoss,
      variant,
      rig,
      x,
      y,
      z,
      vx: 0,
      vz: 0,
      yaw: Math.random() * Math.PI * 2,
      homeX: x,
      homeZ: z,
      patrolRadius,
      radius,
      hp: maxHp,
      maxHp,
      attackCooldown: 0.6 + Math.random() * 0.9,
      specialCooldown: 3.5 + Math.random() * 1.5,
      windupTimer: 0,
      windupDuration: 0,
      windupKind: 'none',
      dangerRing: null,
      hitFlash: 0,
      burnTimer: 0,
      burnTick: 0,
      burnDps: 0,
      walkPhase: Math.random() * Math.PI * 2,
      patrolTargetX: x,
      patrolTargetZ: z,
      patrolWait: Math.random() * 2,
      hissPlayed: false,
    };
    this.enemies.push(entity);
    return entity;
  }

  public respawnHero(): void {
    this.heroX = this.heroSpawn.x;
    this.heroZ = this.heroSpawn.z;
    this.heroY = this.world.findTopWalkableY(this.heroX, this.heroZ);
    this.heroHp = this.heroMaxHp;
    this.heroDead = false;
    this.heroInvuln = 1.8;
    this.moveGoal = null;
    this.pendingAction = null;
    this.moveRing.visible = false;
    this.heroRig.root.visible = true;
    this.heroRig.root.position.set(this.heroX, this.heroY, this.heroZ);
    sfx.playPotion();
    this.spawnRing(this.heroX, this.heroY + 0.1, this.heroZ, 0x34d399, 2.0, 0.45);
    this.showToast('Respawned at Adventurer Campfire!');
    this.pushHud();
  }

  public setMode(mode: InteractionMode): void {
    if (this.titleActive) {
      this.startGame(mode);
      return;
    }
    this.mode = mode;
    this.moveGoal = null;
    this.pendingAction = null;
    this.moveRing.visible = false;
    this.isChargingBow = false;
    this.bowCharge = 0;
    this.bowAimLine.visible = false;
    if (mode === 'block') {
      this.showToast('8×8×8 Block Builder — LMB Place • RMB Break • R Rotate • Ctrl+Z Undo');
    } else if (mode === 'voxel') {
      this.showToast('1×1×1 Micro-Sculpt — LMB Add • RMB Chisel • Alt+Click Eyedropper');
    } else {
      this.showToast('Adventure Mode — WASD/Click Move • Hold RMB Power Shot • 1/2/3 Artifacts');
    }
    this.pushHud();
  }

  public setSelectedBlockType(blockType: BlockType): void {
    this.selectedBlockType = blockType;
  }

  public rotateSelectedBlock(): void {
    this.blockRotation = (this.blockRotation + 1) % 4;
    const dirs = ['North', 'East', 'South', 'West'];
    this.showToast(`Block Orientation: ${dirs[this.blockRotation]}`);
    this.pushHud();
  }

  public setSelectedVoxelId(voxelId: number): void {
    this.selectedVoxelId = voxelId;
  }

  public setBrushSize(size: BrushSize): void {
    this.brushSize = size;
    this.pushHud();
  }

  public undoEdit(): void {
    const label = this.world.undoLastBatch();
    if (!label) {
      this.showToast('Nothing to undo');
      return;
    }
    this.rebuildDirtyChunks();
    this.rebuildWorldPointLights();
    this.setLightingMood(this.mood);
    sfx.playVoxelBreak(true);
    this.showToast(`Undid: ${label}`);
    this.pushHud();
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
    this.targetDistance = 15.2;
  }

  public zoomCamera(delta: number): void {
    this.targetDistance = Math.max(4.4, Math.min(28, this.targetDistance + delta));
  }

  public setLightingMood(mood: LightingMood): void {
    this.mood = mood;
    if (mood === 'woods') {
      this.scene.background = new THREE.Color(0x162420);
      this.scene.fog = new THREE.FogExp2(0x162420, 0.0145);
      this.sunLight.color.setHex(0xffe6ba);
      this.sunLight.intensity = 1.66;
      this.sunLight.position.set(24, 34, 18);
      this.rimLight.color.setHex(0x88d4ff);
      this.rimLight.intensity = 0.34;
      this.hemiLight.color.setHex(0xa8d8ff);
      this.hemiLight.groundColor.setHex(0x415931);
      this.hemiLight.intensity = 0.8;
      this.heroLight.intensity = 0.7;
      this.heroLight.color.setHex(0xffe3b0);
      this.setLightScale(0.95);
    } else if (mood === 'swamp') {
      this.scene.background = new THREE.Color(0x101c22);
      this.scene.fog = new THREE.FogExp2(0x101c22, 0.02);
      this.sunLight.color.setHex(0xff9c6b);
      this.sunLight.intensity = 1.05;
      this.sunLight.position.set(-18, 22, 22);
      this.rimLight.color.setHex(0x4df5e8);
      this.rimLight.intensity = 0.42;
      this.hemiLight.color.setHex(0x6391ab);
      this.hemiLight.groundColor.setHex(0x21362c);
      this.hemiLight.intensity = 0.56;
      this.heroLight.intensity = 1.5;
      this.heroLight.color.setHex(0xffc985);
      this.setLightScale(1.42);
    } else {
      this.scene.background = new THREE.Color(0x0a0a14);
      this.scene.fog = new THREE.FogExp2(0x0a0a14, 0.021);
      this.sunLight.color.setHex(0x7ca2f0);
      this.sunLight.intensity = 0.52;
      this.sunLight.position.set(16, 30, -14);
      this.rimLight.color.setHex(0xff7847);
      this.rimLight.intensity = 0.42;
      this.hemiLight.color.setHex(0x303d69);
      this.hemiLight.groundColor.setHex(0x1f141e);
      this.hemiLight.intensity = 0.44;
      this.heroLight.intensity = 2.0;
      this.heroLight.color.setHex(0xffb866);
      this.setLightScale(1.85);
    }
    if (this.world) this.pushHud();
  }

  private setLightScale(multiplier: number): void {
    for (const pl of this.pointLights) {
      pl.light.intensity = pl.baseIntensity * multiplier;
      if (pl.halo) {
        pl.halo.material.opacity = Math.min(0.88, pl.baseHaloOpacity * (0.65 + multiplier * 0.35));
      }
    }
  }

  // ==================== GEAR, ENCHANTING & BLACKSMITH ====================

  public clearUnseenLoot(): void {
    this.unseenLootCount = 0;
    this.pushHud();
  }

  private getBlacksmithCost(): number {
    return 25 + this.blacksmithRolls * 10;
  }

  private recomputeHeroStats(fullHeal = false): void {
    const levelBonusHp = (this.heroLevel - 1) * 14;
    const armorHp = this.equipped.armor.bonusHp ?? 0;
    const prevMax = this.heroMaxHp;
    this.heroMaxHp = this.heroBaseMaxHp + levelBonusHp + armorHp;
    if (fullHeal) {
      this.heroHp = this.heroMaxHp;
    } else if (this.heroMaxHp > prevMax) {
      this.heroHp += this.heroMaxHp - prevMax;
    }
    this.heroHp = Math.min(this.heroHp, this.heroMaxHp);
  }

  public equipItem(uid: string): void {
    const idx = this.inventory.findIndex((it) => it.uid === uid);
    if (idx < 0) return;
    const item = this.inventory[idx];
    const prev = this.equipped[item.slot];
    this.equipped[item.slot] = item;
    this.inventory.splice(idx, 1, prev);
    applyHeroEquipmentVisuals(this.heroRig, this.equipped.weapon, this.equipped.armor);
    this.recomputeHeroStats(false);
    sfx.playForge();
    this.spawnRing(this.heroX, this.heroY + 0.12, this.heroZ, rarityColorHex(item.rarity), 1.6, 0.38);
    this.showToast(`Equipped ${item.name}!`);
    this.pushHud();
  }

  public salvageItem(uid: string): void {
    const idx = this.inventory.findIndex((it) => it.uid === uid);
    if (idx < 0) return;
    const [removed] = this.inventory.splice(idx, 1);
    this.emeralds += removed.salvageValue;
    // Refund spent enchant points!
    if (removed.enchantLevel > 0) {
      this.enchantPoints += removed.enchantLevel;
    }
    sfx.playEmeraldPickup();
    this.addPopup(
      `+${removed.salvageValue}`,
      this.heroX,
      this.heroY + 1.8,
      this.heroZ,
      '#34d399',
      false,
      removed.enchantLevel > 0 ? `+${removed.enchantLevel} Enchant Pt` : 'Emeralds',
    );
    this.pushHud();
  }

  public enchantEquippedSlot(slot: 'weapon' | 'armor' | 'bow'): void {
    const item = this.equipped[slot];
    if (this.enchantPoints <= 0) {
      this.showToast('Level up to earn Enchantment Points!');
      return;
    }
    if (item.enchantLevel >= 3) {
      this.showToast(`${item.name} is already maxed (Tier III)!`);
      return;
    }
    this.enchantPoints--;
    this.equipped[slot] = enchantGearItem(item);
    this.recomputeHeroStats(false);
    sfx.playLevelUp();
    this.spawnRing(this.heroX, this.heroY + 0.12, this.heroZ, 0xc084fc, 2.1, 0.45);
    this.spawnVoxelBurst(this.heroX, this.heroY + 1.1, this.heroZ, 0xc084fc, 12);
    this.showToast(`Enchanted ${item.name} to Tier ${this.equipped[slot].enchantLevel}!`);
    this.pushHud();
  }

  public rollBlacksmithForge(): GearItem | null {
    const cost = this.getBlacksmithCost();
    if (this.emeralds < cost) {
      this.showToast(`Need ${cost} Emeralds to forge mystery gear!`);
      return null;
    }
    this.emeralds -= cost;
    this.blacksmithRolls++;
    const rolled = rollGearDrop(this.stage, this.difficulty, this.heroLevel, true);
    this.inventory.unshift(rolled);
    sfx.playForge();
    sfx.playLootDrop(rolled.rarity);
    this.spawnVoxelBurst(this.heroX, this.heroY + 1.1, this.heroZ, rarityColorHex(rolled.rarity), 16);
    this.showToast(`Forged ${rolled.rarity.toUpperCase()} ${rolled.name} (PWR ${rolled.power})!`);
    this.pushHud();
    return rolled;
  }

  public buyTntPack(): void {
    const cost = 12;
    if (this.emeralds < cost) {
      this.showToast(`Need ${cost} Emeralds for TNT pack!`);
      return;
    }
    this.emeralds -= cost;
    this.tntCount += 3;
    sfx.playEmeraldPickup();
    this.showToast('Bought +3 Micro-Voxel TNT!');
    this.pushHud();
  }

  // ==================== ARTIFACTS, POTION, ROLL, TNT, INTERACT ====================

  private getCooldownMul(): number {
    return 1 - (this.equipped.armor.cooldownReduction ?? 0);
  }

  public useHealthPotion(): void {
    if (this.heroDead || this.heroPotionCooldown > 0 || this.heroHp >= this.heroMaxHp) return;
    const heal = Math.round(this.heroMaxHp * 0.58);
    this.heroHp = Math.min(this.heroMaxHp, this.heroHp + heal);
    this.heroPotionCooldown = 11 * this.getCooldownMul();
    sfx.playPotion();
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.8, this.heroZ, 0xef4444, 12);
    this.spawnVoxelBurst(this.heroX, this.heroY + 1.0, this.heroZ, 0x34d399, 10);
    this.spawnRing(this.heroX, this.heroY + 0.08, this.heroZ, 0x34d399, 1.8, 0.4);
    this.addPopup(`+${heal} HP`, this.heroX, this.heroY + 1.85, this.heroZ, '#4ade80');
    this.pushHud();
  }

  public useArtifactMushroom(): void {
    if (this.heroDead || this.mushroomCooldown > 0) return;
    this.mushroomActiveTimer = 5.5;
    this.mushroomCooldown = ARTIFACTS[0].cooldown * this.getCooldownMul();
    sfx.playMushroomBuff();
    this.spawnRing(this.heroX, this.heroY + 0.1, this.heroZ, 0xe879f9, 2.2, 0.42);
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.9, this.heroZ, 0xe879f9, 14);
    this.addPopup('FRENZY!', this.heroX, this.heroY + 1.9, this.heroZ, '#f0abfc', true);
    this.pushHud();
  }

  public useArtifactLightning(): void {
    const cost = ARTIFACTS[1].soulCost;
    if (this.heroDead || this.lightningCooldown > 0) return;
    if (this.heroSouls < cost) {
      this.showToast(`Lightning Rod needs ${cost} Souls! Slay foes to gather Souls.`);
      return;
    }

    // Choose hovered enemy, else closest enemy within 11 blocks, else hovered ground
    let tx = this.heroX + Math.sin(this.heroYaw) * 3.5;
    let tz = this.heroZ + Math.cos(this.heroYaw) * 3.5;
    let ty = this.heroY;

    let target: EnemyEntity | null = this.hoveredEnemy;
    if (!target) {
      let bestDist = 11.5;
      for (const en of this.enemies) {
        const d = Math.hypot(en.x - this.heroX, en.z - this.heroZ);
        if (d < bestDist) {
          bestDist = d;
          target = en;
        }
      }
    }

    if (target) {
      tx = target.x;
      ty = target.y;
      tz = target.z;
    } else if (this.currentHover) {
      tx = this.currentHover.point.x;
      ty = this.currentHover.point.y;
      tz = this.currentHover.point.z;
    }

    this.heroSouls -= cost;
    this.lightningCooldown = ARTIFACTS[1].cooldown * this.getCooldownMul();
    this.facePoint(tx, tz);
    sfx.playLightning();
    this.screenShake = Math.max(this.screenShake, 0.24);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);

    const bolt = buildLightningBoltMesh(tx, ty, tz);
    const light = new THREE.PointLight(0x7ef9ff, 12, 12, 1.5);
    light.position.set(tx, ty + 2.2, tz);
    this.fxGroup.add(bolt);
    this.scene.add(light);
    this.boltVisuals.push({ group: bolt, light, age: 0, duration: 0.28 });

    this.spawnRing(tx, ty + 0.1, tz, 0x38e5ff, 3.1, 0.42);
    this.spawnVoxelBurst(tx, ty + 0.6, tz, 0x7ef9ff, 18);

    const boltDmg = Math.round(58 + this.heroLevel * 10 + (this.equipped.weapon.power ?? 12) * 0.9);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dist = Math.hypot(en.x - tx, en.z - tz);
      if (dist <= 2.6 + en.radius) {
        const falloff = dist < 1.3 ? 1.0 : 0.72;
        const dx = en.x - tx;
        const dz = en.z - tz;
        const len = Math.hypot(dx, dz) || 1;
        this.damageEnemy(en, Math.round(boltDmg * falloff), dx / len, dz / len, 5.2, true, '#38e5ff');
      }
    }

    // Also blast nearby crates & TNT barrels!
    for (const c of Array.from(this.world.crates.values())) {
      if (Math.hypot(c.bx + 0.5 - tx, c.bz + 0.5 - tz) <= 2.5) {
        this.hitCrate(c.bx, c.by, c.bz, 4);
      }
    }
    for (const t of Array.from(this.world.tntBarrels.values())) {
      if (Math.hypot(t.bx + 0.5 - tx, t.bz + 0.5 - tz) <= 2.5) {
        this.triggerTntBarrel(t.bx, t.by, t.bz, 0.08);
      }
    }
    this.pushHud();
  }

  public useArtifactHarvester(): void {
    const cost = ARTIFACTS[2].soulCost;
    if (this.heroDead || this.harvesterCooldown > 0) return;
    if (this.heroSouls < cost) {
      this.showToast(`Soul Harvester needs ${cost} Souls!`);
      return;
    }

    this.heroSouls -= cost;
    this.harvesterCooldown = ARTIFACTS[2].cooldown * this.getCooldownMul();
    sfx.playSoulNova();
    this.screenShake = Math.max(this.screenShake, 0.28);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.036);

    this.spawnRing(this.heroX, this.heroY + 0.14, this.heroZ, 0x38e5ff, 4.6, 0.48);
    this.spawnRing(this.heroX, this.heroY + 0.35, this.heroZ, 0xfbbf24, 3.8, 0.38);
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.9, this.heroZ, 0x38e5ff, 22);
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.9, this.heroZ, 0xfbbf24, 14);

    const dmg = Math.round(68 + this.heroLevel * 12 + (this.equipped.weapon.power ?? 12));
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.x - this.heroX;
      const dz = en.z - this.heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist <= 4.3 + en.radius) {
        const len = dist || 1;
        this.damageEnemy(en, dmg, dx / len, dz / len, en.isBoss ? 4.0 : 9.0, true, '#fbbf24');
      }
    }

    for (const c of Array.from(this.world.crates.values())) {
      if (Math.hypot(c.bx + 0.5 - this.heroX, c.bz + 0.5 - this.heroZ) <= 4.2) {
        this.hitCrate(c.bx, c.by, c.bz, 4);
      }
    }
    for (const t of Array.from(this.world.tntBarrels.values())) {
      if (Math.hypot(t.bx + 0.5 - this.heroX, t.bz + 0.5 - this.heroZ) <= 4.2) {
        this.triggerTntBarrel(t.bx, t.by, t.bz, 0.12);
      }
    }
    this.pushHud();
  }

  public throwTnt(): void {
    if (this.heroDead || this.tntCount <= 0) {
      if (!this.heroDead) this.showToast('Out of TNT! Smash crates or buy more at the Forge (I).');
      return;
    }
    this.tntCount--;
    let tx = this.heroX + Math.sin(this.heroYaw) * 4.2;
    let tz = this.heroZ + Math.cos(this.heroYaw) * 4.2;
    if (this.hoveredEnemy) {
      tx = this.hoveredEnemy.x;
      tz = this.hoveredEnemy.z;
    } else if (this.currentHover) {
      const dx = this.currentHover.point.x - this.heroX;
      const dz = this.currentHover.point.z - this.heroZ;
      const d = Math.hypot(dx, dz);
      const maxRange = 7.2;
      if (d > maxRange) {
        tx = this.heroX + (dx / d) * maxRange;
        tz = this.heroZ + (dz / d) * maxRange;
      } else {
        tx = this.currentHover.point.x;
        tz = this.currentHover.point.z;
      }
    }

    this.facePoint(tx, tz);
    const flightTime = 0.48;
    const sx = this.heroX + Math.sin(this.heroYaw) * 0.4;
    const sy = this.heroY + 1.1;
    const sz = this.heroZ + Math.cos(this.heroYaw) * 0.4;
    const targetY = this.world.findTopWalkableY(tx, tz);

    const vx = (tx - sx) / flightTime;
    const vz = (tz - sz) / flightTime;
    const g = 16;
    const vy = (targetY + 0.35 - sy + 0.5 * g * flightTime * flightTime) / flightTime;

    const mesh = buildThrownTntModel();
    mesh.position.set(sx, sy, sz);
    const ring = buildDangerRing(2.85, 0xf97316);
    ring.position.set(tx, targetY + 0.05, tz);
    this.fxGroup.add(mesh, ring);
    sfx.playCreeperHiss();

    this.thrownTnts.push({
      mesh,
      ring,
      x: sx,
      y: sy,
      z: sz,
      vx,
      vy,
      vz,
      fuse: 1.15,
      maxFuse: 1.15,
      landed: false,
    });
    this.pushHud();
  }

  private triggerTntBarrel(bx: number, by: number, bz: number, delay = 0.15): void {
    const key = this.world.blockKey(bx, by, bz);
    if (!this.world.tntBarrels.has(key)) return;
    const lightChanged = this.world.setBlock(bx, by, bz, BlockType.AIR, true);
    this.rebuildDirtyChunks();
    if (lightChanged) {
      this.rebuildWorldPointLights();
      this.setLightingMood(this.mood);
    }
    this.pendingExplosions.push({
      x: bx + 0.5,
      y: by + 0.45,
      z: bz + 0.5,
      delay,
      radius: 2.9,
      damage: Math.round(75 + this.heroLevel * 10),
      fromPlayer: true,
    });
  }

  private executeExplosion(
    x: number,
    y: number,
    z: number,
    radiusBlocks: number,
    damage: number,
    fromPlayer: boolean,
  ): void {
    sfx.playExplosion();
    this.screenShake = Math.max(this.screenShake, 0.34);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);

    // REAL 8×8×8 MICRO-VOXEL CRATER CARVING!
    const crater = this.world.carveCrater(x, y - 0.15, z, radiusBlocks * 4.4, true);
    if (crater.carvedCount > 0 || crater.brokenCrates.length > 0 || crater.triggeredTnt.length > 0) {
      this.rebuildDirtyChunks();
      this.rebuildWorldPointLights();
      this.setLightingMood(this.mood);
    }

    // Chain-react neighboring TNT barrels!
    for (const t of crater.triggeredTnt) {
      this.pendingExplosions.push({
        x: t.bx + 0.5,
        y: t.by + 0.45,
        z: t.bz + 0.5,
        delay: 0.22,
        radius: 2.9,
        damage: Math.round(78 + this.heroLevel * 10),
        fromPlayer: true,
      });
    }

    // Loot from crates destroyed by blast!
    for (const c of crater.brokenCrates) {
      this.cratesBroken++;
      this.spawnPickup('emerald', c.bx + 0.5, c.by + 0.5, c.bz + 0.5, 3);
      this.spawnPickup('emerald', c.bx + 0.5, c.by + 0.5, c.bz + 0.5, 2);
    }

    // Fiery micro-voxel blast cloud + carved terrain chunks!
    this.spawnRing(x, y + 0.12, z, 0xff6b1a, radiusBlocks * 1.15, 0.44);
    this.spawnRing(x, y + 0.25, z, 0xffde59, radiusBlocks * 0.85, 0.3);
    this.spawnVoxelBurst(x, y + 0.4, z, 0xff6b1a, 16);
    this.spawnVoxelBurst(x, y + 0.5, z, 0xffde59, 10);
    this.spawnVoxelBurst(x, y + 0.3, z, 0x2c2422, 10);
    for (let i = 0; i < Math.min(12, crater.sampleColors.length); i++) {
      this.spawnVoxelBurst(x, y + 0.2, z, crater.sampleColors[i], 1);
    }

    // Damage enemies in blast radius (even Creeper blasts can damage nearby mobs!)
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.x - x;
      const dz = en.z - z;
      const dist = Math.hypot(dx, dz);
      if (dist <= radiusBlocks + en.radius) {
        const ratio = Math.max(0.4, 1 - dist / (radiusBlocks + en.radius + 0.8));
        const dealt = Math.round(damage * ratio * (fromPlayer ? 1.0 : 0.65));
        const len = dist || 1;
        this.damageEnemy(en, dealt, dx / len, dz / len, en.isBoss ? 4.5 : 9.5, fromPlayer, '#fb923c');
      }
    }

    // Damage hero if from enemy creeper (or tiny self-knockback if right on top of TNT)
    if (!this.heroDead) {
      const hDist = Math.hypot(this.heroX - x, this.heroZ - z);
      if (!fromPlayer && hDist <= radiusBlocks + 0.35) {
        const ratio = Math.max(0.35, 1 - hDist / (radiusBlocks + 0.8));
        this.damageHero(Math.round(damage * ratio), x, z);
      }
    }
  }

  public triggerDodgeRoll(): void {
    if (this.heroDead || this.heroRollTimer > 0 || this.heroRollCooldown > 0) return;
    let dx = 0;
    let dz = 0;
    const moveVec = this.getKeyboardMoveVector();
    if (moveVec.lengthSq() > 0.01) {
      dx = moveVec.x;
      dz = moveVec.z;
    } else if (this.currentHover) {
      dx = this.currentHover.point.x - this.heroX;
      dz = this.currentHover.point.z - this.heroZ;
    } else {
      dx = Math.sin(this.heroYaw);
      dz = Math.cos(this.heroYaw);
    }
    const len = Math.hypot(dx, dz) || 1;
    this.heroRollDirX = dx / len;
    this.heroRollDirZ = dz / len;
    this.heroYaw = Math.atan2(this.heroRollDirX, this.heroRollDirZ);
    this.heroRollTimer = 0.27;
    this.heroRollCooldown = 1.25 * this.getCooldownMul();
    this.heroInvuln = Math.max(this.heroInvuln, 0.38);
    this.moveGoal = null;
    this.pendingAction = null;
    this.moveRing.visible = false;
    sfx.playDodgeRoll();
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.15, this.heroZ, 0xcbb688, 9);
  }

  public triggerInteract(): boolean {
    if (this.heroDead) return false;

    // 1. Nearby Gear Loot Drop
    for (let i = 0; i < this.lootDrops.length; i++) {
      const ld = this.lootDrops[i];
      if (Math.hypot(ld.x - this.heroX, ld.z - this.heroZ) <= 2.3) {
        this.collectLootDrop(ld.id);
        return true;
      }
    }

    // 2. Nearby Unopened Chest
    for (const chest of this.world.chests) {
      if (chest.opened) continue;
      if (Math.hypot(chest.bx + 0.5 - this.heroX, chest.bz + 0.5 - this.heroZ) <= 2.5) {
        this.openChest(chest.bx, chest.by, chest.bz);
        return true;
      }
    }

    // 3. Unlocked Exit Portal
    if (this.world.portal?.unlocked) {
      const dist = Math.hypot(
        this.world.portal.bx + 0.5 - this.heroX,
        this.world.portal.bz + 0.5 - this.heroZ,
      );
      if (dist <= 2.8) {
        this.advanceNextStage();
        return true;
      }
    }

    // 4. Camp Blacksmith Anvil
    if (this.world.anvil) {
      const dist = Math.hypot(
        this.world.anvil.bx + 0.5 - this.heroX,
        this.world.anvil.bz + 0.5 - this.heroZ,
      );
      if (dist <= 2.5) {
        sfx.playForge();
        this.onOpenInventory?.();
        return true;
      }
    }

    return false;
  }

  private collectLootDrop(id: string): void {
    const idx = this.lootDrops.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const [drop] = this.lootDrops.splice(idx, 1);
    this.fxGroup.remove(drop.mesh);

    // Auto-equip if strictly stronger and starter item or place in backpack
    const current = this.equipped[drop.item.slot];
    if (drop.item.power > current.power && current.enchantLevel === 0 && this.inventory.length === 0) {
      this.equipped[drop.item.slot] = drop.item;
      this.inventory.unshift(current);
      applyHeroEquipmentVisuals(this.heroRig, this.equipped.weapon, this.equipped.armor);
      this.recomputeHeroStats(false);
      this.showToast(`Auto-Equipped ${drop.item.name} (PWR ${drop.item.power})! Press I for Gear.`);
    } else {
      this.inventory.unshift(drop.item);
      this.unseenLootCount++;
      this.showToast(`Picked up ${drop.item.rarity.toUpperCase()} ${drop.item.name}! Press I to equip.`);
    }

    sfx.playLootDrop(drop.item.rarity);
    this.spawnVoxelBurst(drop.x, drop.y + 0.5, drop.z, rarityColorHex(drop.item.rarity), 12);
    this.addPopup(
      drop.item.name,
      drop.x,
      drop.y + 1.2,
      drop.z,
      rarityLabelColor(drop.item.rarity),
      drop.item.rarity === 'unique',
      `PWR ${drop.item.power}`,
    );
    this.pushHud();
  }

  private openChest(bx: number, by: number, bz: number): void {
    const chest = this.world.chests.find((c) => c.bx === bx && c.by === by && c.bz === bz);
    if (!chest || chest.opened) return;
    chest.opened = true;
    const lightChanged = this.world.setBlock(bx, by, bz, BlockType.CHEST_GOLD_OPEN, true);
    this.rebuildDirtyChunks();
    if (lightChanged) {
      this.rebuildWorldPointLights();
      this.setLightingMood(this.mood);
    }

    sfx.playChestOpen();
    this.screenShake = Math.max(this.screenShake, 0.14);
    this.spawnRing(bx + 0.5, by + 0.18, bz + 0.5, 0xfad24b, 2.4, 0.45);
    this.spawnVoxelBurst(bx + 0.5, by + 0.65, bz + 0.5, 0xfad24b, 18);
    this.spawnVoxelBurst(bx + 0.5, by + 0.75, bz + 0.5, 0x2cf27c, 10);

    // Fountain of glowing collectible emeralds + TNT/apple + guaranteed Gear Loot Beam!
    for (let i = 0; i < 6; i++) {
      this.spawnPickup('emerald', bx + 0.5, by + 0.85, bz + 0.5, 5);
    }
    this.spawnPickup(Math.random() < 0.65 ? 'tnt' : 'apple', bx + 0.5, by + 0.9, bz + 0.5, 1);

    const dropItem = rollGearDrop(this.stage, this.difficulty, this.heroLevel, true);
    this.spawnLootDrop(dropItem, bx + 0.5, by + 0.1, bz + 1.1);

    const openedCount = this.world.chests.filter((c) => c.opened).length;
    this.showToast(`Treasure Chest Opened! (${openedCount}/${this.world.chests.length}) — ${dropItem.name} dropped!`);
    this.pushHud();
  }

  private spawnLootDrop(item: GearItem, x: number, y: number, z: number): void {
    // Nudge slightly onto nearest walkable tile so beam isn't inside chest
    let lx = x;
    let lz = z;
    if (this.world.queryWalkableHeight(lx, lz, y + 0.5) === null) {
      const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]];
      for (const [dx, dz] of dirs) {
        if (this.world.queryWalkableHeight(x + dx * 0.85, z + dz * 0.85, y + 0.5) !== null) {
          lx = x + dx * 0.85;
          lz = z + dz * 0.85;
          break;
        }
      }
    }
    const ly = this.world.findTopWalkableY(lx, lz);
    const mesh = buildLootBeamModel(item);
    mesh.position.set(lx, ly, lz);
    this.fxGroup.add(mesh);
    this.lootDrops.push({ id: item.uid, item, mesh, x: lx, y: ly, z: lz, age: 0 });
    sfx.playLootDrop(item.rarity);
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.6;
  }

  private addPopup(
    text: string,
    wx: number,
    wy: number,
    wz: number,
    color: string,
    isCrit = false,
    sub?: string,
  ): void {
    this.worldPopups.push({
      id: this.nextPopupId++,
      text,
      sub,
      wx: wx + (Math.random() - 0.5) * 0.25,
      wy,
      wz: wz + (Math.random() - 0.5) * 0.25,
      vy: isCrit ? 1.85 : 1.35,
      age: 0,
      maxAge: isCrit ? 1.05 : 0.82,
      color,
      isCrit,
    });
    if (this.worldPopups.length > 26) this.worldPopups.shift();
  }

  // ==================== WORLD LIGHTS, HALOS & CHUNKS ====================

  private spawnAmbientMotes(): void {
    const emberMat = getCachedBasic(0xffb347);
    const soulMat = getCachedBasic(0x5df2ff);
    const sporeMat = getCachedBasic(0x78ff9b);
    const fireflyMat = getCachedBasic(
      this.stage === 'crypt' ? 0xff7b29 : this.stage === 'swamp' ? 0x78ff9b : 0xd8f878,
    );

    for (const anchor of this.world.lightAnchors) {
      const count = anchor.intensity > 3 ? 3 : 1;
      const mat =
        anchor.color === 0x38e5ff
          ? soulMat
          : anchor.color === 0x78ff9b
            ? sporeMat
            : emberMat;
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(MOTE_BOX, mat);
        this.fxGroup.add(mesh);
        this.ambientMotes.push({
          mesh,
          originX: anchor.x,
          originY: anchor.y,
          originZ: anchor.z,
          phase: Math.random() * Math.PI * 2,
          speed: 0.62 + Math.random() * 0.65,
          isEmber: true,
        });
      }
    }

    for (let i = 0; i < 22; i++) {
      const mesh = new THREE.Mesh(MOTE_BOX, fireflyMat);
      this.fxGroup.add(mesh);
      const x = 2 + Math.random() * (WORLD_BLOCKS_X - 4);
      const z = 2 + Math.random() * (WORLD_BLOCKS_Z - 4);
      const y = this.world.findTopWalkableY(x, z) + 0.7 + Math.random() * 1.5;
      this.ambientMotes.push({
        mesh,
        originX: x,
        originY: y,
        originZ: z,
        phase: Math.random() * Math.PI * 2,
        speed: 0.48 + Math.random() * 0.65,
        isEmber: false,
      });
    }
  }

  private rebuildWorldPointLights(): void {
    for (const entry of this.pointLights) {
      this.scene.remove(entry.light);
    }
    for (const sp of this.haloSprites) {
      this.fxGroup.remove(sp);
      sp.material.dispose();
    }
    this.pointLights = [];
    this.haloSprites = [];

    // Soft additive volumetric glow halos on ALL light anchors (super cheap & looks gorgeous!)
    const sorted = [...this.world.lightAnchors].sort((a, b) => b.intensity - a.intensity);
    sorted.forEach((anchor, idx) => {
      const baseOp = anchor.intensity > 3.8 ? 0.56 : 0.4;
      const halo = createGlowSprite(anchor.color, anchor.haloScale * 1.55, baseOp);
      halo.position.set(anchor.x, anchor.y + 0.05, anchor.z);
      this.fxGroup.add(halo);
      this.haloSprites.push(halo);

      // Cap active real-time WebGL PointLights at 14 for silky 60fps everywhere
      if (idx < 14) {
        const light = new THREE.PointLight(anchor.color, anchor.intensity, anchor.distance, 1.75);
        light.position.set(anchor.x, anchor.y, anchor.z);
        this.scene.add(light);
        this.pointLights.push({
          light,
          halo,
          baseIntensity: anchor.intensity,
          baseHaloOpacity: baseOp,
          flicker: anchor.flicker,
          phase: Math.random() * Math.PI * 2,
        });
      }
    });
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

    // Undo shortcut (Ctrl+Z / Cmd+Z) in build/sculpt modes
    if ((e.ctrlKey || e.metaKey) && code === 'KeyZ' && this.mode !== 'adventure') {
      e.preventDefault();
      this.undoEdit();
      return;
    }

    this.keys.add(code);

    if (this.paused) return;

    if (this.titleActive) {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startGame('adventure');
      }
      return;
    }

    if (code === 'Space' && this.mode === 'adventure') {
      e.preventDefault();
      this.triggerDodgeRoll();
    } else if (code === 'KeyQ' || code === 'BracketLeft') {
      this.rotateCamera(-1);
    } else if (code === 'BracketRight') {
      this.rotateCamera(1);
    } else if (code === 'KeyF') {
      if (this.mode === 'adventure') this.triggerInteract();
    } else if (code === 'KeyE') {
      if (this.mode === 'adventure' && this.triggerInteract()) {
        return;
      }
      this.rotateCamera(1);
    } else if (code === 'KeyH') {
      this.useHealthPotion();
    } else if (code === 'KeyB') {
      if (this.mode === 'adventure') this.throwTnt();
    } else if (code === 'Digit1' && this.mode === 'adventure') {
      this.useArtifactMushroom();
    } else if (code === 'Digit2' && this.mode === 'adventure') {
      this.useArtifactLightning();
    } else if (code === 'Digit3' && this.mode === 'adventure') {
      this.useArtifactHarvester();
    } else if (code === 'KeyJ') {
      if (this.mode === 'adventure') this.performMeleeAttack();
    } else if (code === 'KeyK') {
      if (this.mode === 'adventure') this.performBowShot(0);
    } else if (code === 'KeyC') {
      this.resetCamera();
    } else if (code === 'KeyR') {
      if (this.heroDead) this.respawnHero();
      else if (this.mode === 'block') this.rotateSelectedBlock();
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

    if (this.titleActive) return;

    if (this.pointerDownLeft && this.mode === 'adventure' && !e.shiftKey && !this.pendingAction) {
      this.updateHoverRaycast();
      if (this.currentHover) {
        this.moveGoal = { x: this.currentHover.point.x, z: this.currentHover.point.z };
      }
    }
  };

  private applySculptBrush(cvx: number, cvy: number, cvz: number, voxelId: number): number {
    const r = this.brushSize - 1;
    let changed = 0;
    const isErase = voxelId === VOXEL.AIR;
    for (let dy = -r; dy <= r; dy++) {
      const vy = cvy + dy;
      if (isErase && vy <= 1) continue;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (this.brushSize === 3 && dx * dx + dy * dy + dz * dz > 4.5) continue;
          if (this.world.setVoxel(cvx + dx, vy, cvz + dz, voxelId)) {
            changed++;
          }
        }
      }
    }
    return changed;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (e.target !== this.renderer.domElement) return;
    if (this.titleActive) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.updateHoverRaycast();

    // Middle mouse button OR Alt+Left in Adventure orbits camera
    if (e.button === 1 || (e.button === 0 && e.altKey && this.mode === 'adventure')) {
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

        // 1. Direct Enemy click! (auto-chase if out of melee reach)
        if (this.hoveredEnemy) {
          const en = this.hoveredEnemy;
          const dist = Math.hypot(en.x - this.heroX, en.z - this.heroZ);
          const reach = (this.equipped.weapon.reach ?? 2.15) + en.radius * 0.65;
          if (dist <= reach) {
            this.facePoint(en.x, en.z);
            this.performMeleeAttack();
            this.pendingAction = null;
          } else {
            this.pendingAction = { kind: 'enemy', enemyId: en.id };
            this.moveGoal = { x: en.x, z: en.z };
          }
          return;
        }

        if (this.currentHover) {
          const pt = this.currentHover.point;

          // 2. Click Loot Beam
          const nearLoot = this.lootDrops.find(
            (ld) => Math.hypot(ld.x - pt.x, ld.z - pt.z) < 0.85,
          );
          if (nearLoot) {
            if (Math.hypot(nearLoot.x - this.heroX, nearLoot.z - this.heroZ) <= 2.3) {
              this.collectLootDrop(nearLoot.id);
            } else {
              this.pendingAction = { kind: 'loot', id: nearLoot.id };
              this.moveGoal = { x: nearLoot.x, z: nearLoot.z };
            }
            return;
          }

          const hitBlock = this.world.getBlockType(
            this.currentHover.bx,
            this.currentHover.by,
            this.currentHover.bz,
          );

          // 3. Click Unopened Chest
          if (hitBlock === BlockType.CHEST_GOLD) {
            const cx = this.currentHover.bx + 0.5;
            const cz = this.currentHover.bz + 0.5;
            if (Math.hypot(cx - this.heroX, cz - this.heroZ) <= 2.6) {
              this.openChest(this.currentHover.bx, this.currentHover.by, this.currentHover.bz);
            } else {
              this.pendingAction = {
                kind: 'chest',
                bx: this.currentHover.bx,
                by: this.currentHover.by,
                bz: this.currentHover.bz,
              };
              this.moveGoal = { x: cx, z: cz };
            }
            return;
          }

          // 4. Click Camp Blacksmith Anvil
          if (hitBlock === BlockType.ANVIL && this.world.anvil) {
            const ax = this.world.anvil.bx + 0.5;
            const az = this.world.anvil.bz + 0.5;
            if (Math.hypot(ax - this.heroX, az - this.heroZ) <= 2.5) {
              sfx.playForge();
              this.onOpenInventory?.();
            } else {
              this.pendingAction = { kind: 'anvil' };
              this.moveGoal = { x: ax, z: az };
            }
            return;
          }

          // 5. Click Unlocked Portal
          if (
            (hitBlock === BlockType.PORTAL_CORE_OPEN || hitBlock === BlockType.PORTAL_FRAME) &&
            this.world.portal?.unlocked
          ) {
            const px = this.world.portal.bx + 0.5;
            const pz = this.world.portal.bz + 0.5;
            if (Math.hypot(px - this.heroX, pz - this.heroZ) <= 2.8) {
              this.advanceNextStage();
            } else {
              this.pendingAction = { kind: 'portal' };
              this.moveGoal = { x: px, z: pz + 0.9 };
            }
            return;
          }

          // 6. Click Breakable Crate or TNT Barrel
          if (hitBlock === BlockType.WOOD_CRATE || hitBlock === BlockType.TNT_BARREL) {
            const cx = this.currentHover.bx + 0.5;
            const cz = this.currentHover.bz + 0.5;
            if (Math.hypot(cx - this.heroX, cz - this.heroZ) <= 2.6) {
              this.facePoint(cx, cz);
              this.performMeleeAttack();
            } else {
              this.pendingAction = {
                kind: 'crate',
                bx: this.currentHover.bx,
                by: this.currentHover.by,
                bz: this.currentHover.bz,
              };
              this.moveGoal = { x: cx, z: cz };
            }
            return;
          }

          // 7. Standard click-to-move waypoint!
          this.pendingAction = null;
          this.moveGoal = { x: pt.x, z: pt.z };
          this.moveRing.position.set(pt.x, pt.y + 0.04, pt.z);
          this.moveRing.visible = true;
        }
      } else if (e.button === 2) {
        if (!this.heroDead) {
          this.isChargingBow = true;
          this.bowCharge = 0;
          this.moveGoal = null;
          this.pendingAction = null;
          this.moveRing.visible = false;
        }
      }
    } else if (this.mode === 'block') {
      if (!this.currentHover) return;
      if (e.button === 0) {
        const tbx = this.currentHover.bx + this.currentHover.nx;
        const tby = this.currentHover.by + this.currentHover.ny;
        const tbz = this.currentHover.bz + this.currentHover.nz;
        if (this.world.inBlockBounds(tbx, tby, tbz)) {
          const distHero = Math.hypot(tbx + 0.5 - this.heroX, tbz + 0.5 - this.heroZ);
          if (distHero < 0.72 && tby >= Math.floor(this.heroY) && tby <= Math.floor(this.heroY + 1.5)) {
            this.showToast('Move hero clear before placing block here');
            return;
          }
          const resolved = resolveRotatedBlockType(this.selectedBlockType, this.blockRotation);
          this.world.beginUndoBatch('Place Block');
          const lightChanged = this.world.setBlock(tbx, tby, tbz, resolved, true);
          this.world.commitUndoBatch();
          this.rebuildDirtyChunks();
          if (lightChanged) {
            this.rebuildWorldPointLights();
            this.setLightingMood(this.mood);
          }
          sfx.playVoxelPlace(false);
          this.pushHud();
        }
      } else if (e.button === 2) {
        if (this.currentHover.by === 0) {
          this.showToast('Base foundation layer (Y=0) is protected');
          return;
        }
        const { bx, by, bz, voxelId } = this.currentHover;
        this.world.beginUndoBatch('Break Block');
        const lightChanged = this.world.setBlock(bx, by, bz, BlockType.AIR, true);
        this.world.commitUndoBatch();
        this.rebuildDirtyChunks();
        if (lightChanged) {
          this.rebuildWorldPointLights();
          this.setLightingMood(this.mood);
        }
        this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, PALETTE[voxelId].hex, 14);
        sfx.playVoxelBreak(false);
        this.pushHud();
      }
    } else if (this.mode === 'voxel') {
      if (!this.currentHover) return;
      // Alt+Click Eyedropper picks exact micro-voxel color!
      if (e.altKey) {
        const picked = this.currentHover.voxelId;
        this.selectedVoxelId = picked;
        this.onSelectVoxelCallback?.(picked);
        this.showToast(`Picked Voxel: ${PALETTE[picked].name}`);
        sfx.playVoxelPlace(true);
        return;
      }

      if (e.button === 0) {
        this.world.beginUndoBatch(`Sculpt Add (${this.brushSize}×${this.brushSize})`);
        this.sculptDragMode = 'add';
        this.sculptDragTimer = 0.14;
        const tvx = this.currentHover.vx + this.currentHover.nx;
        const tvy = this.currentHover.vy + this.currentHover.ny;
        const tvz = this.currentHover.vz + this.currentHover.nz;
        if (this.applySculptBrush(tvx, tvy, tvz, this.selectedVoxelId) > 0) {
          this.rebuildDirtyChunks();
          sfx.playVoxelPlace(true);
          this.pushHud();
        }
      } else if (e.button === 2) {
        if (this.currentHover.vy <= 1) {
          this.showToast('Cannot chisel below world base');
          return;
        }
        this.world.beginUndoBatch(`Chisel (${this.brushSize}×${this.brushSize})`);
        this.sculptDragMode = 'remove';
        this.sculptDragTimer = 0.14;
        const { vx, vy, vz, voxelId } = this.currentHover;
        if (this.applySculptBrush(vx, vy, vz, VOXEL.AIR) > 0) {
          this.rebuildDirtyChunks();
          this.spawnVoxelBurst(
            (vx + 0.5) * VOXEL_SIZE,
            (vy + 0.5) * VOXEL_SIZE,
            (vz + 0.5) * VOXEL_SIZE,
            PALETTE[voxelId].hex,
            4 * this.brushSize,
          );
          sfx.playVoxelBreak(true);
          this.pushHud();
        }
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button === 0) this.pointerDownLeft = false;
    if (e.button === 2 && this.isChargingBow) {
      this.isChargingBow = false;
      this.bowAimLine.visible = false;
      if (!this.heroDead && this.mode === 'adventure') {
        this.performBowShot(this.bowCharge);
      }
      this.bowCharge = 0;
    }
    if (this.sculptDragMode !== 'none') {
      this.sculptDragMode = 'none';
      this.world.commitUndoBatch();
      this.pushHud();
    }
    this.isOrbitDragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    if (this.titleActive) return;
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
    if (this.heroDead || this.heroAttackTimer > 0.06) return;

    if (this.hoveredEnemy) {
      this.facePoint(this.hoveredEnemy.x, this.hoveredEnemy.z);
    } else if (this.currentHover) {
      this.facePoint(this.currentHover.point.x, this.currentHover.point.z);
    }

    const w = this.equipped.weapon;
    const style = w.weaponStyle ?? 'broadsword';
    const frenzyMul = this.mushroomActiveTimer > 0 ? 1.55 : 1.0;
    const atkSpd = (w.attackSpeed ?? 1.0) * frenzyMul;

    const step = this.heroComboStep;
    this.heroComboStep = (this.heroComboStep + 1) % 3;
    this.heroComboReset = 0.95;
    this.heroAttackDuration = (step === 2 ? 0.34 : 0.25) / atkSpd;
    this.heroAttackTimer = this.heroAttackDuration;
    this.moveGoal = null;
    this.moveRing.visible = false;

    sfx.playSwordSwing(step, style);

    const isFinisher = step === 2;
    const reach = (w.reach ?? 2.15) + (isFinisher ? 0.35 : 0);
    const arcColor = isFinisher ? 0xfef08a : (w.glowHex ?? w.primaryHex);
    const arcSpan = style === 'twinblades' || isFinisher ? Math.PI * 1.15 : Math.PI * 0.86;
    const arc = buildSlashArc(arcColor, 0.42, reach * 0.78, arcSpan);
    arc.position.set(this.heroX, this.heroY + 0.78, this.heroZ);
    const sweepDir = step === 1 ? -1 : 1;
    arc.rotation.y = this.heroYaw - sweepDir * 0.55;
    this.fxGroup.add(arc);
    this.slashArcs.push({
      mesh: arc,
      age: 0,
      duration: 0.18 / Math.sqrt(atkSpd),
      startYaw: arc.rotation.y,
      sweep: sweepDir * (isFinisher ? 2.15 : 1.35),
      startScale: isFinisher ? 1.12 : 1.0,
    });

    if (style === 'hammer' || isFinisher) {
      const ringCol = style === 'axe' ? 0xff6b1a : style === 'hammer' ? 0x38e5ff : 0xfef08a;
      this.spawnRing(
        this.heroX + Math.sin(this.heroYaw) * (style === 'hammer' ? 0.9 : 0.25),
        this.heroY + 0.12,
        this.heroZ + Math.cos(this.heroYaw) * (style === 'hammer' ? 0.9 : 0.25),
        ringCol,
        style === 'hammer' ? 2.4 : 2.1,
        0.28,
      );
    }

    const fwdX = Math.sin(this.heroYaw);
    const fwdZ = Math.cos(this.heroYaw);
    const levelDmgBonus = (this.heroLevel - 1) * 3;
    const baseDmg = (w.damage ?? 19) + levelDmgBonus;
    const dmgBase = Math.round(baseDmg * (isFinisher ? 1.52 : 1.0));
    const cleaveDot = isFinisher ? -1.0 : (w.cleaveAngle ?? 0.1);
    const kb = style === 'hammer' ? 7.8 : isFinisher ? 6.4 : 4.2;

    let hitSomething = false;
    let landedCrit = false;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.x - this.heroX;
      const dz = en.z - this.heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach + en.radius * 0.65) continue;

      const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
      if (dot >= cleaveDot || dist < 1.05 + en.radius * 0.5) {
        hitSomething = true;
        const isCrit = Math.random() < (w.critChance ?? 0.12) + (isFinisher ? 0.12 : 0);
        if (isCrit) landedCrit = true;
        const finalDmg = isCrit ? Math.round(dmgBase * 1.75) : dmgBase;
        this.damageEnemy(
          en,
          finalDmg,
          dx / (dist || 1),
          dz / (dist || 1),
          en.isBoss ? kb * 0.35 : kb,
          isCrit,
        );
        if (en.hp > 0 && (w.burnDps ?? 0) > 0) {
          en.burnTimer = 3.2;
          en.burnDps = w.burnDps ?? 8;
        }
      }
    }

    // Breakable crates!
    for (const crate of Array.from(this.world.crates.values())) {
      const cx = crate.bx + 0.5;
      const cz = crate.bz + 0.5;
      const dx = cx - this.heroX;
      const dz = cz - this.heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach + 0.35) continue;
      const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
      if (dot >= cleaveDot || dist < 1.3) {
        hitSomething = true;
        this.hitCrate(crate.bx, crate.by, crate.bz, isFinisher || style === 'hammer' ? 2 : 1);
      }
    }

    // Explosive TNT barrels!
    for (const barrel of Array.from(this.world.tntBarrels.values())) {
      const cx = barrel.bx + 0.5;
      const cz = barrel.bz + 0.5;
      const dx = cx - this.heroX;
      const dz = cz - this.heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach + 0.35) continue;
      const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
      if (dot >= cleaveDot || dist < 1.3) {
        hitSomething = true;
        this.triggerTntBarrel(barrel.bx, barrel.by, barrel.bz, 0.18);
        this.showToast('TNT Barrel Ignited!');
      }
    }

    if (hitSomething) {
      sfx.playHit(isFinisher || style === 'hammer', landedCrit);
      this.screenShake = Math.max(this.screenShake, isFinisher || landedCrit ? 0.14 : 0.07);
      if (isFinisher || landedCrit) {
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.025);
      }
    }
  }

  public performBowShot(charge = 0): void {
    if (this.heroDead) return;
    this.updateHoverRaycast();
    if (this.hoveredEnemy) {
      this.facePoint(this.hoveredEnemy.x, this.hoveredEnemy.z);
    } else if (this.currentHover) {
      this.facePoint(this.currentHover.point.x, this.currentHover.point.z);
    }

    const bow = this.equipped.bow;
    const isCharged = charge >= 0.65;
    const count = bow.arrowCount ?? 1;
    const levelBonus = (this.heroLevel - 1) * 3;
    const baseDmg = (bow.arrowDamage ?? 22) + levelBonus;
    const dmg = Math.round(baseDmg * (1 + charge * 1.15));
    const speed = isCharged ? 22.0 : 16.5;
    const tipHex = isCharged ? 0xfef08a : (bow.glowHex ?? 0x5de6e0);
    const spreadStep = count === 3 ? 0.17 : 0;

    for (let i = 0; i < count; i++) {
      const offsetAngle = (i - (count - 1) / 2) * spreadStep;
      const yaw = this.heroYaw + offsetAngle;
      const dirX = Math.sin(yaw);
      const dirZ = Math.cos(yaw);
      const mesh = buildArrowModel(tipHex, isCharged);
      const sx = this.heroX + dirX * 0.5;
      const sy = this.heroY + 0.94;
      const sz = this.heroZ + dirZ * 0.5;
      mesh.position.set(sx, sy, sz);
      mesh.rotation.y = yaw;
      this.fxGroup.add(mesh);

      this.projectiles.push({
        mesh,
        x: sx,
        y: sy,
        z: sz,
        vx: dirX * speed,
        vy: isCharged ? 0.2 : 0.42,
        vz: dirZ * speed,
        gravity: isCharged ? 0.9 : 2.1,
        fromEnemy: false,
        damage: dmg,
        piercing: Boolean(bow.piercing) || isCharged,
        hitEnemyIds: new Set(),
        isMagic: false,
        colorHex: tipHex,
        life: 1.7,
        bonusSouls: bow.bowStyle === 'soulcrossbow' ? 4 : 0,
      });
    }

    this.bowShowTimer = 0.28;
    sfx.playBowShoot(isCharged);
    if (isCharged) {
      this.screenShake = Math.max(this.screenShake, 0.08);
      this.spawnVoxelBurst(
        this.heroX + Math.sin(this.heroYaw) * 0.6,
        this.heroY + 0.95,
        this.heroZ + Math.cos(this.heroYaw) * 0.6,
        0xfef08a,
        6,
      );
    }
  }

  private hitCrate(bx: number, by: number, bz: number, dmg: number): void {
    const key = this.world.blockKey(bx, by, bz);
    const crate = this.world.crates.get(key);
    if (!crate) return;
    crate.hp -= dmg;
    this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, 0xba8a52, 8);
    if (crate.hp > 0) {
      // Chip REAL 1×1×1 micro-voxels off the crate edges!
      this.world.chipCrate(bx, by, bz);
      this.rebuildDirtyChunks();
    } else {
      this.world.setBlock(bx, by, bz, BlockType.AIR, true);
      this.rebuildDirtyChunks();
      this.cratesBroken++;
      sfx.playCrateBreak();
      this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, 0x9c6e3c, 16);
      this.spawnVoxelBurst(bx + 0.5, by + 0.5, bz + 0.5, 0x484f59, 6);

      const count = 2 + (Math.random() < 0.55 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        this.spawnPickup('emerald', bx + 0.5, by + 0.55, bz + 0.5, 2);
      }
      const bonus = Math.random();
      if (bonus < 0.25) {
        this.spawnPickup('apple', bx + 0.5, by + 0.6, bz + 0.5, 1);
      } else if (bonus < 0.42) {
        this.spawnPickup('tnt', bx + 0.5, by + 0.6, bz + 0.5, 1);
      }
      this.pushHud();
    }
  }

  private damageEnemy(
    en: EnemyEntity,
    dmg: number,
    kbX: number,
    kbZ: number,
    kbStrength: number,
    isCrit = false,
    colorOverride?: string,
  ): void {
    en.hp -= dmg;
    en.hitFlash = 0.14;
    en.vx += kbX * kbStrength;
    en.vz += kbZ * kbStrength;

    const hitColor =
      en.type === 'zombie'
        ? 0x5e8a48
        : en.type === 'creeper'
          ? 0x48a83a
          : en.type === 'vindicator'
            ? 0x8a9496
            : en.type === 'necromancer'
              ? 0x38e5ff
              : en.type === 'golem'
                ? en.variant === 'obsidian'
                  ? 0xff6b1a
                  : 0x8f9490
                : 0xe3dfd3;
    this.spawnVoxelBurst(en.x, en.y + (en.isBoss ? 1.4 : 0.85), en.z, hitColor, isCrit ? 12 : 7);
    this.addPopup(
      isCrit ? `${dmg}!` : `${dmg}`,
      en.x,
      en.y + (en.isBoss ? 2.4 : 1.7),
      en.z,
      colorOverride ?? (isCrit ? '#fde047' : '#ffffff'),
      isCrit,
    );

    if (en.hp <= 0) {
      this.killEnemy(en, hitColor);
    }
  }

  private killEnemy(en: EnemyEntity, debrisColor: number): void {
    this.entityGroup.remove(en.rig.root);
    if (en.dangerRing) {
      this.fxGroup.remove(en.dangerRing);
      en.dangerRing = null;
    }
    if (this.hoveredEnemy === en) this.hoveredEnemy = null;
    const idx = this.enemies.indexOf(en);
    if (idx >= 0) this.enemies.splice(idx, 1);

    this.kills++;
    this.spawnVoxelBurst(en.x, en.y + (en.isBoss ? 1.4 : 0.9), en.z, debrisColor, en.isBoss ? 34 : 16);

    const soulMul = 1 + (this.equipped.armor.soulBonus ?? 0);
    const emCount = en.isBoss ? 10 : en.type === 'vindicator' ? 4 : 2;
    for (let i = 0; i < emCount; i++) {
      this.spawnPickup('emerald', en.x, en.y + 0.7, en.z, en.isBoss ? 5 : 3);
    }

    const xpAmt = en.isBoss ? 85 : en.type === 'vindicator' ? 28 : en.type === 'creeper' ? 22 : 16;
    const xpOrbs = en.isBoss ? 6 : 2;
    for (let i = 0; i < xpOrbs; i++) {
      this.spawnPickup('xp', en.x, en.y + 0.7, en.z, Math.ceil(xpAmt / xpOrbs));
    }

    const soulCount = en.isBoss ? 5 : en.type === 'vindicator' ? 2 : 1;
    for (let i = 0; i < soulCount; i++) {
      this.spawnPickup('soul', en.x, en.y + 0.8, en.z, Math.round(9 * soulMul));
    }

    if (en.isBoss) {
      // Epic Boss Defeat!
      this.screenShake = Math.max(this.screenShake, 0.42);
      this.spawnRing(en.x, en.y + 0.2, en.z, 0xfad24b, 5.5, 0.7);
      this.spawnRing(en.x, en.y + 0.4, en.z, 0xc084fc, 4.4, 0.55);
      // Drop 2 rare/unique gear beams!
      const drop1 = rollGearDrop(this.stage, this.difficulty, this.heroLevel, true);
      const drop2 = rollGearDrop(this.stage, this.difficulty, this.heroLevel, true);
      this.spawnLootDrop(drop1, en.x - 0.85, en.y, en.z + 0.4);
      this.spawnLootDrop(drop2, en.x + 0.85, en.y, en.z + 0.4);
      this.spawnPickup('tnt', en.x, en.y + 0.8, en.z, 2);

      // Unlock the Ancient Exit Portal!
      if (unlockWorldPortal(this.world)) {
        this.rebuildDirtyChunks();
        this.rebuildWorldPointLights();
        this.setLightingMood(this.mood);
        if (this.world.portal) {
          this.spawnRing(
            this.world.portal.bx + 0.5,
            this.world.portal.by + 0.2,
            this.world.portal.bz + 0.5,
            0xc084fc,
            4.2,
            0.85,
          );
        }
      }
      this.stageCleared = true;
      sfx.playPortalOpen();
      this.showToast(`${en.name} VANQUISHED! The Ancient Portal is now OPEN!`);
    } else {
      // Chance for gear loot or apple drop
      const dropChance = en.type === 'vindicator' ? 0.34 : 0.14;
      if (Math.random() < dropChance) {
        const gear = rollGearDrop(this.stage, this.difficulty, this.heroLevel, en.type === 'vindicator');
        this.spawnLootDrop(gear, en.x, en.y, en.z);
      } else if (this.heroHp < this.heroMaxHp * 0.7 && Math.random() < 0.25) {
        this.spawnPickup('apple', en.x, en.y + 0.6, en.z, 1);
      }
    }

    this.pushHud();
  }

  private gainXp(amount: number): void {
    this.heroXp += amount;
    while (this.heroXp >= this.heroXpToNext) {
      this.heroXp -= this.heroXpToNext;
      this.heroLevel++;
      this.enchantPoints++;
      this.heroXpToNext = Math.round(this.heroXpToNext * 1.38 + 20);
      this.recomputeHeroStats(true);
      this.heroSouls = Math.min(this.heroMaxSouls, this.heroSouls + 35);
      sfx.playLevelUp();
      this.spawnRing(this.heroX, this.heroY + 0.15, this.heroZ, 0xfad24b, 3.8, 0.7);
      this.spawnVoxelBurst(this.heroX, this.heroY + 1.2, this.heroZ, 0xfad24b, 20);
      this.addPopup(
        `LEVEL ${this.heroLevel}!`,
        this.heroX,
        this.heroY + 2.2,
        this.heroZ,
        '#fde047',
        true,
        '+1 Enchant Point',
      );
      this.showToast(`LEVEL UP! Reached Level ${this.heroLevel} — Press I to Enchant Gear!`);
    }
  }

  private damageHero(rawDmg: number, fromX: number, fromZ: number): void {
    if (this.heroDead || this.heroInvuln > 0) return;
    const diffMul = DIFFICULTY_META[this.difficulty].dmgMul;
    const dr = this.equipped.armor.damageReduction ?? 0;
    const dmg = Math.max(2, Math.round(rawDmg * diffMul * (1 - dr)));

    this.heroHp = Math.max(0, this.heroHp - dmg);
    this.heroInvuln = 0.62;
    this.heroHitFlash = 0.2;
    this.damageFlash = 0.85;
    this.screenShake = Math.max(this.screenShake, 0.18);
    sfx.playHit(true);
    this.spawnVoxelBurst(this.heroX, this.heroY + 0.9, this.heroZ, 0xef4444, 10);
    this.addPopup(`-${dmg}`, this.heroX, this.heroY + 1.85, this.heroZ, '#f87171', dmg >= 22);

    const dx = this.heroX - fromX;
    const dz = this.heroZ - fromZ;
    const len = Math.hypot(dx, dz) || 1;
    const tryX = this.heroX + (dx / len) * 0.34;
    const tryZ = this.heroZ + (dz / len) * 0.34;
    const h = this.world.queryWalkableHeight(tryX, tryZ, this.heroY);
    if (h !== null) {
      this.heroX = tryX;
      this.heroZ = tryZ;
      this.heroY = h;
    }

    if (this.heroHp <= 0) {
      this.heroDead = true;
      this.isChargingBow = false;
      this.bowCharge = 0;
      this.bowAimLine.visible = false;
      this.heroRig.root.visible = false;
      this.spawnVoxelBurst(this.heroX, this.heroY + 0.9, this.heroZ, 0xc22e36, 24);
      this.showToast('You fell in battle! Press R to respawn at Campfire.');
    }
    this.pushHud();
  }

  private spawnPickup(
    kind: PickupEntity['kind'],
    x: number,
    y: number,
    z: number,
    value: number,
  ): void {
    const mesh =
      kind === 'emerald'
        ? buildEmeraldModel()
        : kind === 'xp'
          ? buildXpOrbModel()
          : kind === 'soul'
            ? buildSoulWispModel()
            : kind === 'apple'
              ? buildHealthAppleModel()
              : buildThrownTntModel();
    if (kind === 'tnt') mesh.scale.setScalar(0.58);
    mesh.position.set(x, y, z);
    this.fxGroup.add(mesh);
    const angle = Math.random() * Math.PI * 2;
    const spd = kind === 'soul' ? 1.8 + Math.random() * 1.4 : 1.1 + Math.random() * 1.9;
    this.pickups.push({
      kind,
      mesh,
      x,
      y,
      z,
      vx: Math.cos(angle) * spd,
      vy: 3.1 + Math.random() * 2.0,
      vz: Math.sin(angle) * spd,
      age: 0,
      value,
    });
  }

  private spawnRing(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxRadius: number,
    duration = 0.38,
  ): void {
    const mesh = buildShockwaveRing(colorHex);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.25);
    this.fxGroup.add(mesh);
    this.ringVisuals.push({ mesh, age: 0, duration, maxRadius });
  }

  private spawnVoxelBurst(x: number, y: number, z: number, hexColor: number, count: number): void {
    const mat = getCachedLambert(hexColor);
    for (let i = 0; i < count; i++) {
      if (this.debris.length > 220) {
        const old = this.debris.shift();
        if (old) this.fxGroup.remove(old.mesh);
      }
      const m = new THREE.Mesh(DEBRIS_BOX, mat);
      const baseScale = 0.72 + Math.random() * 0.72;
      m.scale.setScalar(baseScale);
      m.position.set(
        x + (Math.random() - 0.5) * 0.35,
        y + (Math.random() - 0.5) * 0.35,
        z + (Math.random() - 0.5) * 0.35,
      );
      m.castShadow = false;
      this.fxGroup.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 3.8;
      this.debris.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 2.3 + Math.random() * 4.2,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.42,
        baseScale,
      });
    }
  }

  // ==================== RAYCASTING & HOVER ====================

  private pickHoveredEnemy(): EnemyEntity | null {
    if (this.mode !== 'adventure' || this.titleActive) return null;
    const ray = this.raycaster.ray;
    let best: EnemyEntity | null = null;
    let bestT = Infinity;

    for (const en of this.enemies) {
      const centerY = en.y + (en.isBoss ? 1.2 : 0.85);
      const sphereR = en.isBoss ? 1.15 : 0.68;
      TEMP_VEC3.set(en.x, centerY, en.z);
      const toCenterX = TEMP_VEC3.x - ray.origin.x;
      const toCenterY = TEMP_VEC3.y - ray.origin.y;
      const toCenterZ = TEMP_VEC3.z - ray.origin.z;
      const proj =
        toCenterX * ray.direction.x + toCenterY * ray.direction.y + toCenterZ * ray.direction.z;
      if (proj < 0) continue;
      const dSq =
        toCenterX * toCenterX + toCenterY * toCenterY + toCenterZ * toCenterZ - proj * proj;
      if (dSq <= sphereR * sphereR && proj < bestT) {
        bestT = proj;
        best = en;
      }
    }
    return best;
  }

  private updateHoverRaycast(): void {
    if (this.titleActive || Math.abs(this.pointerNdc.x) > 1.05 || Math.abs(this.pointerNdc.y) > 1.05) {
      this.currentHover = null;
      this.hoveredEnemy = null;
      this.inspectorGizmo.group.visible = false;
      return;
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    this.hoveredEnemy = this.pickHoveredEnemy();

    for (const en of this.enemies) {
      en.rig.targetRing.visible = en === this.hoveredEnemy;
      if (en === this.hoveredEnemy) {
        const pulse = 0.96 + Math.sin(this.elapsed * 10) * 0.08;
        en.rig.targetRing.scale.setScalar(pulse);
      }
    }

    const hit = this.world.raycast(
      this.raycaster.ray.origin,
      this.raycaster.ray.direction,
      85,
      this.mode !== 'adventure',
    );
    this.currentHover = hit;

    const shouldShowGizmo =
      hit !== null &&
      ((this.mode === 'adventure' && this.showGridInspector && !this.hoveredEnemy) ||
        this.mode === 'block' ||
        this.mode === 'voxel');

    if (!shouldShowGizmo || !hit) {
      this.inspectorGizmo.group.visible = false;
      return;
    }

    this.inspectorGizmo.group.visible = true;

    if (this.mode === 'block') {
      const targetBx = hit.bx + hit.nx;
      const targetBy = hit.by + hit.ny;
      const targetBz = hit.bz + hit.nz;
      this.inspectorGizmo.group.position.set(targetBx, targetBy, targetBz);
      this.inspectorGizmo.voxelCursor.visible = false;
      this.inspectorGizmo.blockGhost.visible = true;
      (this.inspectorGizmo.blockFrame.material as THREE.LineBasicMaterial).color.setHex(0x34d399);
      this.inspectorGizmo.subGridTicks.visible = true;
    } else if (this.mode === 'voxel') {
      this.inspectorGizmo.group.position.set(hit.bx, hit.by, hit.bz);
      this.inspectorGizmo.voxelCursor.visible = true;
      this.inspectorGizmo.blockGhost.visible = false;
      this.inspectorGizmo.voxelCursor.scale.setScalar(this.brushSize === 1 ? 1 : this.brushSize === 2 ? 2.4 : 3.6);
      this.inspectorGizmo.voxelCursor.position.set(
        (hit.lx + 0.5) * VOXEL_SIZE,
        (hit.ly + 0.5) * VOXEL_SIZE,
        (hit.lz + 0.5) * VOXEL_SIZE,
      );
      (this.inspectorGizmo.blockFrame.material as THREE.LineBasicMaterial).color.setHex(0xfacc15);
      (this.inspectorGizmo.voxelCursor.material as THREE.MeshBasicMaterial).color.setHex(0x38e5ff);
      this.inspectorGizmo.subGridTicks.visible = true;
    } else {
      this.inspectorGizmo.group.position.set(hit.bx, hit.by, hit.bz);
      this.inspectorGizmo.voxelCursor.visible = true;
      this.inspectorGizmo.blockGhost.visible = false;
      this.inspectorGizmo.voxelCursor.scale.setScalar(1);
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

  // ==================== UPDATE LOOPS ====================

  private getKeyboardMoveVector(): THREE.Vector3 {
    let forward = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    if (forward === 0 && right === 0) return new THREE.Vector3();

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

  private updateHero(dt: number): void {
    if (this.heroInvuln > 0) this.heroInvuln = Math.max(0, this.heroInvuln - dt);
    if (this.heroAttackTimer > 0) this.heroAttackTimer = Math.max(0, this.heroAttackTimer - dt);
    if (this.bowShowTimer > 0) this.bowShowTimer = Math.max(0, this.bowShowTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);

    if (this.heroHitFlash > 0) {
      this.heroHitFlash -= dt;
      const col = this.heroHitFlash > 0 ? 0xff4444 : 0x000000;
      for (const m of this.heroRig.hitMeshes) {
        (m.material as THREE.MeshLambertMaterial).emissive.setHex(col);
      }
    }

    if (this.heroComboReset > 0) {
      this.heroComboReset -= dt;
      if (this.heroComboReset <= 0) this.heroComboStep = 0;
    }
    if (this.heroRollCooldown > 0) this.heroRollCooldown = Math.max(0, this.heroRollCooldown - dt);
    if (this.heroPotionCooldown > 0) this.heroPotionCooldown = Math.max(0, this.heroPotionCooldown - dt);
    if (this.mushroomCooldown > 0) this.mushroomCooldown = Math.max(0, this.mushroomCooldown - dt);
    if (this.lightningCooldown > 0) this.lightningCooldown = Math.max(0, this.lightningCooldown - dt);
    if (this.harvesterCooldown > 0) this.harvesterCooldown = Math.max(0, this.harvesterCooldown - dt);

    if (this.mushroomActiveTimer > 0) {
      this.mushroomActiveTimer = Math.max(0, this.mushroomActiveTimer - dt);
      this.heroRig.frenzyAura.visible = true;
      this.heroRig.frenzyAura.rotation.z = this.elapsed * 4.5;
      const s = 0.95 + Math.sin(this.elapsed * 14) * 0.14;
      this.heroRig.frenzyAura.scale.setScalar(s);
    } else {
      this.heroRig.frenzyAura.visible = false;
    }

    if (this.heroDead || this.titleActive) {
      // Gentle idle cape flutter during title showcase
      this.heroRig.cape.rotation.x = 0.08 + Math.sin(this.elapsed * 2.4) * 0.06;
      return;
    }

    // Handle bow charge
    if (this.isChargingBow && this.mode === 'adventure') {
      this.bowCharge = Math.min(1, this.bowCharge + dt / 0.72);
      if (this.hoveredEnemy) {
        this.facePoint(this.hoveredEnemy.x, this.hoveredEnemy.z);
      } else if (this.currentHover) {
        this.facePoint(this.currentHover.point.x, this.currentHover.point.z);
      }
      this.bowAimLine.visible = true;
      this.bowAimLine.position.set(this.heroX, this.heroY + 0.14, this.heroZ);
      this.bowAimLine.rotation.y = this.heroYaw;
      this.bowAimLine.scale.set(1 + this.bowCharge * 0.9, 1, 2.5 + this.bowCharge * 6.5);
      (this.bowAimLine.material as THREE.MeshBasicMaterial).color.setHex(
        this.bowCharge >= 0.65 ? 0xfef08a : 0x5de6e0,
      );
      (this.bowAimLine.material as THREE.MeshBasicMaterial).opacity = 0.25 + this.bowCharge * 0.45;
    } else {
      this.bowAimLine.visible = false;
    }

    // Check continuous sculpt drag
    if (this.sculptDragMode !== 'none' && this.mode === 'voxel') {
      this.sculptDragTimer -= dt;
      if (this.sculptDragTimer <= 0 && this.currentHover) {
        this.sculptDragTimer = 0.075;
        if (this.sculptDragMode === 'add') {
          const tvx = this.currentHover.vx + this.currentHover.nx;
          const tvy = this.currentHover.vy + this.currentHover.ny;
          const tvz = this.currentHover.vz + this.currentHover.nz;
          if (this.applySculptBrush(tvx, tvy, tvz, this.selectedVoxelId) > 0) {
            this.rebuildDirtyChunks();
            sfx.playVoxelPlace(true);
          }
        } else if (this.currentHover.vy > 1) {
          const { vx, vy, vz } = this.currentHover;
          if (this.applySculptBrush(vx, vy, vz, VOXEL.AIR) > 0) {
            this.rebuildDirtyChunks();
            sfx.playVoxelBreak(true);
          }
        }
      }
    }

    // Update pending click-to-interact / click-to-attack target
    if (this.pendingAction) {
      const act = this.pendingAction;
      if (act.kind === 'enemy') {
        const en = this.enemies.find((e) => e.id === act.enemyId);
        if (!en) {
          this.pendingAction = null;
          this.moveGoal = null;
        } else {
          const reach = (this.equipped.weapon.reach ?? 2.15) + en.radius * 0.65;
          if (Math.hypot(en.x - this.heroX, en.z - this.heroZ) <= reach) {
            this.facePoint(en.x, en.z);
            this.performMeleeAttack();
            this.pendingAction = null;
          } else {
            this.moveGoal = { x: en.x, z: en.z };
          }
        }
      } else if (act.kind === 'chest') {
        if (Math.hypot(act.bx + 0.5 - this.heroX, act.bz + 0.5 - this.heroZ) <= 2.45) {
          this.openChest(act.bx, act.by, act.bz);
          this.pendingAction = null;
          this.moveGoal = null;
        }
      } else if (act.kind === 'crate') {
        if (Math.hypot(act.bx + 0.5 - this.heroX, act.bz + 0.5 - this.heroZ) <= 2.35) {
          this.facePoint(act.bx + 0.5, act.bz + 0.5);
          this.performMeleeAttack();
          this.pendingAction = null;
          this.moveGoal = null;
        }
      } else if (act.kind === 'loot') {
        const ld = this.lootDrops.find((l) => l.id === act.id);
        if (!ld) {
          this.pendingAction = null;
        } else if (Math.hypot(ld.x - this.heroX, ld.z - this.heroZ) <= 2.2) {
          this.collectLootDrop(ld.id);
          this.pendingAction = null;
          this.moveGoal = null;
        }
      } else if (act.kind === 'anvil' && this.world.anvil) {
        if (
          Math.hypot(this.world.anvil.bx + 0.5 - this.heroX, this.world.anvil.bz + 0.5 - this.heroZ) <= 2.4
        ) {
          sfx.playForge();
          this.onOpenInventory?.();
          this.pendingAction = null;
          this.moveGoal = null;
        }
      } else if (act.kind === 'portal' && this.world.portal?.unlocked) {
        if (
          Math.hypot(this.world.portal.bx + 0.5 - this.heroX, this.world.portal.bz + 0.5 - this.heroZ) <= 2.7
        ) {
          this.pendingAction = null;
          this.moveGoal = null;
          this.advanceNextStage();
          return;
        }
      }
    }

    let moveX = 0;
    let moveZ = 0;
    const armorSpd = 1 + (this.equipped.armor.moveSpeedBonus ?? 0);
    const frenzySpd = this.mushroomActiveTimer > 0 ? 1.35 : 1.0;
    const chargeSlow = this.isChargingBow ? 0.35 : 1.0;
    let speed = 5.55 * armorSpd * frenzySpd * chargeSlow;

    if (this.heroRollTimer > 0) {
      this.heroRollTimer = Math.max(0, this.heroRollTimer - dt);
      moveX = this.heroRollDirX;
      moveZ = this.heroRollDirZ;
      speed = 11.8;
    } else {
      const kb = this.getKeyboardMoveVector();
      if (kb.lengthSq() > 0.01) {
        moveX = kb.x;
        moveZ = kb.z;
        this.moveGoal = null;
        this.pendingAction = null;
        this.moveRing.visible = false;
      } else if (this.moveGoal) {
        const dx = this.moveGoal.x - this.heroX;
        const dz = this.moveGoal.z - this.heroZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.24) {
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

      if (this.heroAttackTimer <= 0.04 && !this.isChargingBow) {
        const targetYaw = Math.atan2(moveX, moveZ);
        let diff = targetYaw - this.heroYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.heroYaw += diff * Math.min(1, dt * 16);
      }

      this.heroWalkPhase += dt * (this.heroRollTimer > 0 ? 18 : 12.8 * frenzySpd);
    } else {
      this.heroWalkPhase = 0;
    }

    // Check gentle settling if a crater opened directly under hero's feet!
    const standH = this.world.queryWalkableHeight(this.heroX, this.heroZ, this.heroY);
    if (standH !== null && Math.abs(standH - this.heroY) > 0.03) {
      this.heroY += (standH - this.heroY) * Math.min(1, dt * 14);
    }

    // Subtle lava rim hazard check
    this.lavaBurnTick -= dt;
    if (this.lavaBurnTick <= 0) {
      const belowVox = this.world.getVoxel(
        Math.floor(this.heroX * VOXELS_PER_BLOCK),
        Math.floor((this.heroY - 0.15) * VOXELS_PER_BLOCK),
        Math.floor(this.heroZ * VOXELS_PER_BLOCK),
      );
      if (isLavaVoxel(belowVox)) {
        this.lavaBurnTick = 0.7;
        this.damageHero(10, this.heroX, this.heroZ);
      }
    }

    // Apply hero transform & crisp Minecraft Dungeons limb animations
    this.heroRig.root.position.set(this.heroX, this.heroY, this.heroZ);
    this.heroRig.root.rotation.y = this.heroYaw;

    if (this.heroRollTimer > 0) {
      const t = 1 - this.heroRollTimer / 0.27;
      this.heroRig.bodyPivot.rotation.x = t * Math.PI * 2;
      this.heroRig.bodyPivot.position.y = Math.sin(t * Math.PI) * 0.3;
    } else {
      this.heroRig.bodyPivot.rotation.x = 0;
      this.heroRig.bodyPivot.position.y = moving ? Math.abs(Math.sin(this.heroWalkPhase)) * 0.075 : 0;
    }

    const swing = moving ? Math.sin(this.heroWalkPhase) * 0.72 : 0;
    this.heroRig.leftLeg.rotation.x = swing;
    this.heroRig.rightLeg.rotation.x = -swing;

    const showBow = this.isChargingBow || this.bowShowTimer > 0;
    this.heroRig.bowGroup.visible = showBow;
    this.heroRig.offhandWeaponMount.visible = !showBow;

    if (showBow) {
      this.heroRig.leftArm.rotation.x = -Math.PI * 0.48;
    } else {
      this.heroRig.leftArm.rotation.x = -swing * 0.75;
    }

    // Cape flutter
    this.heroRig.cape.rotation.x = moving
      ? 0.36 + Math.abs(Math.sin(this.heroWalkPhase * 0.7)) * 0.3
      : 0.08 + Math.sin(this.elapsed * 2.5) * 0.05;

    // Weapon swing animation
    if (this.heroAttackTimer > 0) {
      const p = 1 - this.heroAttackTimer / Math.max(0.05, this.heroAttackDuration);
      const isTwin = this.equipped.weapon.weaponStyle === 'twinblades';
      this.heroRig.rightArm.rotation.x = -1.65 + p * 2.55;
      this.heroRig.rightArm.rotation.z = -0.35 + Math.sin(p * Math.PI) * 0.95;
      if (isTwin && !showBow) {
        this.heroRig.leftArm.rotation.x = 0.8 - p * 2.3;
        this.heroRig.leftArm.rotation.z = 0.35 - Math.sin(p * Math.PI) * 0.85;
      } else {
        this.heroRig.leftArm.rotation.z = 0;
      }
    } else {
      this.heroRig.rightArm.rotation.x = showBow ? -0.95 : swing * 0.55 - 0.15;
      this.heroRig.rightArm.rotation.z = 0;
      this.heroRig.leftArm.rotation.z = 0;
    }

    if (this.moveRing.visible) {
      const pulse = 0.84 + Math.sin(this.elapsed * 8.5) * 0.18;
      this.moveRing.scale.setScalar(pulse);
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (en.attackCooldown > 0) en.attackCooldown -= dt;
      if (en.specialCooldown > 0) en.specialCooldown -= dt;

      // Burn DoT (Firebrand Battleaxe!)
      if (en.burnTimer > 0) {
        en.burnTimer -= dt;
        en.burnTick -= dt;
        if (en.burnTick <= 0) {
          en.burnTick = 0.65;
          this.spawnVoxelBurst(en.x, en.y + 1.0, en.z, 0xff6b1a, 3);
          this.damageEnemy(en, Math.max(4, Math.round(en.burnDps * 0.65)), 0, 0, 0, false, '#fb923c');
          if (en.hp <= 0) continue;
        }
      }

      // Hit flash
      if (en.hitFlash > 0) {
        en.hitFlash -= dt;
        const flashColor = en.hitFlash > 0 ? 0xffffff : 0x000000;
        for (const m of en.rig.hitMeshes) {
          (m.material as THREE.MeshLambertMaterial).emissive.setHex(flashColor);
        }
      }

      // Knockback decay with wall sliding
      if (Math.hypot(en.vx, en.vz) > 0.12) {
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
      const aggroRange = en.isBoss ? 10.5 : 8.2;
      const aggro = !this.heroDead && !this.titleActive && distHero < aggroRange;
      const enraged = en.isBoss && en.hp <= en.maxHp * 0.45;

      // Handle active wind-up / telegraph states!
      if (en.windupKind !== 'none') {
        en.windupTimer -= dt;
        const prog = 1 - Math.max(0, en.windupTimer) / Math.max(0.05, en.windupDuration);

        if (en.dangerRing) {
          en.dangerRing.position.set(en.x, en.y + 0.05, en.z);
          const fill = en.dangerRing.getObjectByName('dangerFill');
          if (fill) fill.scale.setScalar(Math.max(0.06, prog));
        }

        if (en.windupKind === 'creeper') {
          // Cancel fuse if player swiftly rolled very far away early
          if (distHero > 4.4 && prog < 0.72) {
            en.windupKind = 'none';
            en.hissPlayed = false;
            en.rig.bodyPivot.scale.setScalar(1);
            if (en.dangerRing) {
              this.fxGroup.remove(en.dangerRing);
              en.dangerRing = null;
            }
            for (const m of en.rig.hitMeshes) {
              (m.material as THREE.MeshLambertMaterial).emissive.setHex(0x000000);
            }
          } else {
            // Iconic Creeper swell & white flash!
            const pulse = 1 + prog * 0.34 + Math.sin(prog * 28) * 0.05;
            en.rig.bodyPivot.scale.set(pulse, 1 - prog * 0.08 + Math.sin(prog * 28) * 0.04, pulse);
            const flashOn = Math.sin(prog * 36) > 0;
            for (const m of en.rig.hitMeshes) {
              (m.material as THREE.MeshLambertMaterial).emissive.setHex(flashOn ? 0xffffff : 0x000000);
            }
            if (en.windupTimer <= 0) {
              const ex = en.x;
              const ey = en.y;
              const ez = en.z;
              // Remove creeper without granting full kill drops
              this.entityGroup.remove(en.rig.root);
              if (en.dangerRing) this.fxGroup.remove(en.dangerRing);
              if (this.hoveredEnemy === en) this.hoveredEnemy = null;
              this.enemies.splice(i, 1);
              this.executeExplosion(ex, ey + 0.35, ez, 2.75, 42, false);
              continue;
            }
          }
        } else if (en.windupKind === 'slam') {
          // Boss raises both massive fists skyward before slamming down!
          en.rig.leftArm.rotation.x = -Math.PI * (0.2 + prog * 0.85);
          en.rig.rightArm.rotation.x = -Math.PI * (0.2 + prog * 0.85);
          if (en.windupTimer <= 0) {
            en.windupKind = 'none';
            en.rig.leftArm.rotation.x = 0.25;
            en.rig.rightArm.rotation.x = 0.25;
            if (en.dangerRing) {
              this.fxGroup.remove(en.dangerRing);
              en.dangerRing = null;
            }
            sfx.playBossSlam();
            this.screenShake = Math.max(this.screenShake, 0.32);
            this.hitstopTimer = Math.max(this.hitstopTimer, 0.025);
            const slamR = 3.7;
            const ringCol = en.variant === 'obsidian' ? 0xff6b1a : 0xff2e4c;
            this.spawnRing(en.x, en.y + 0.12, en.z, ringCol, slamR, 0.45);
            this.spawnVoxelBurst(en.x, en.y + 0.3, en.z, ringCol, 18);
            if (!this.heroDead && distHero <= slamR) {
              this.damageHero(en.variant === 'obsidian' ? 30 : 24, en.x, en.z);
            }
            en.attackCooldown = enraged ? 1.1 : 1.5;
            en.specialCooldown = enraged ? 3.2 : 4.8;
          }
        } else if (en.windupKind === 'cleave') {
          en.rig.rightArm.rotation.x = -Math.PI * (0.3 + prog * 0.7);
          if (en.windupTimer <= 0) {
            en.windupKind = 'none';
            en.rig.rightArm.rotation.x = 0.8;
            if (en.dangerRing) {
              this.fxGroup.remove(en.dangerRing);
              en.dangerRing = null;
            }
            if (!this.heroDead && distHero <= 1.95) {
              this.damageHero(22, en.x, en.z);
            }
            en.attackCooldown = 1.25;
          }
        } else if (en.windupKind === 'summon') {
          en.rig.leftArm.rotation.x = -Math.PI * 0.75;
          en.rig.rightArm.rotation.x = -Math.PI * 0.75;
          if (en.windupTimer <= 0) {
            en.windupKind = 'none';
            if (en.dangerRing) {
              this.fxGroup.remove(en.dangerRing);
              en.dangerRing = null;
            }
            // Summon 1-2 skeleton/zombie helpers if room isn't crowded
            if (this.enemies.length < 15) {
              const count = enraged ? 2 : 1;
              for (let s = 0; s < count; s++) {
                const ang = Math.random() * Math.PI * 2;
                const sx = en.x + Math.cos(ang) * 2.1;
                const sz = en.z + Math.sin(ang) * 2.1;
                if (this.world.queryWalkableHeight(sx, sz, en.y) !== null) {
                  const spawned = this.spawnEnemy(
                    s % 2 === 0 ? 'skeleton' : 'zombie',
                    sx,
                    sz,
                    2.5,
                    0.85 * DIFFICULTY_META[this.difficulty].hpMul,
                  );
                  this.spawnRing(spawned.x, spawned.y + 0.1, spawned.z, 0x38e5ff, 1.4, 0.45);
                  this.spawnVoxelBurst(spawned.x, spawned.y + 0.8, spawned.z, 0x38e5ff, 10);
                }
              }
              this.addPopup('RISE!', en.x, en.y + 2.4, en.z, '#38e5ff', true);
            }
            en.specialCooldown = enraged ? 6.2 : 8.5;
          }
        }

        en.rig.root.position.set(en.x, en.y, en.z);
        en.rig.bodyPivot.rotation.y = en.yaw;
        this.updateEnemyHealthBar(en);
        continue;
      }

      // Standard movement / attack decision
      let moveX = 0;
      let moveZ = 0;
      let moveSpd =
        en.type === 'vindicator'
          ? 3.15
          : en.type === 'creeper'
            ? 2.85
            : en.type === 'golem'
              ? enraged
                ? 2.55
                : 2.0
              : en.type === 'necromancer'
                ? 2.2
                : en.type === 'zombie'
                  ? 2.45
                  : 2.1;

      if (aggro) {
        const targetYaw = Math.atan2(dxHero, dzHero);
        en.yaw = targetYaw;

        if (en.type === 'zombie') {
          if (distHero > 1.1) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else if (en.attackCooldown <= 0) {
            en.attackCooldown = 1.15;
            this.damageHero(13, en.x, en.z);
          }
        } else if (en.type === 'creeper') {
          if (distHero > 2.05) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else {
            // Begin Creeper Fuse!
            en.windupKind = 'creeper';
            en.windupDuration = 1.25;
            en.windupTimer = 1.25;
            en.dangerRing = buildDangerRing(2.75, 0xef4444);
            en.dangerRing.position.set(en.x, en.y + 0.05, en.z);
            this.fxGroup.add(en.dangerRing);
            if (!en.hissPlayed) {
              en.hissPlayed = true;
              sfx.playCreeperHiss();
            }
          }
        } else if (en.type === 'vindicator') {
          if (distHero > 1.45) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else if (en.attackCooldown <= 0) {
            en.windupKind = 'cleave';
            en.windupDuration = 0.48;
            en.windupTimer = 0.48;
            en.dangerRing = buildDangerRing(1.9, 0xf97316);
            en.dangerRing.position.set(en.x, en.y + 0.05, en.z);
            this.fxGroup.add(en.dangerRing);
          }
        } else if (en.type === 'skeleton') {
          if (distHero > 6.2) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else if (distHero < 3.2) {
            moveX = -dxHero / distHero;
            moveZ = -dzHero / distHero;
          }
          if (
            en.attackCooldown <= 0 &&
            distHero < 8.2 &&
            this.world.hasLineOfSight(en.x, en.y + 0.95, en.z, this.heroX, this.heroY + 0.85, this.heroZ)
          ) {
            en.attackCooldown = 1.85 + Math.random() * 0.55;
            const arrow = buildArrowModel(0xff5252, false);
            const sx = en.x + (dxHero / distHero) * 0.42;
            const sy = en.y + 0.96;
            const sz = en.z + (dzHero / distHero) * 0.42;
            arrow.position.set(sx, sy, sz);
            arrow.rotation.y = targetYaw;
            this.fxGroup.add(arrow);
            this.projectiles.push({
              mesh: arrow,
              x: sx,
              y: sy,
              z: sz,
              vx: (dxHero / distHero) * 9.8,
              vy: 0.28,
              vz: (dzHero / distHero) * 9.8,
              gravity: 1.9,
              fromEnemy: true,
              damage: 12,
              piercing: false,
              hitEnemyIds: new Set(),
              isMagic: false,
              colorHex: 0xff5252,
              life: 1.8,
              bonusSouls: 0,
            });
            sfx.playBowShoot(false);
          }
        } else if (en.type === 'golem') {
          // BOSS AI: Ground slam telegraph + radial magma/redstone volley!
          if (en.specialCooldown <= 0 && distHero < 4.2) {
            en.windupKind = 'slam';
            en.windupDuration = enraged ? 0.78 : 0.98;
            en.windupTimer = en.windupDuration;
            en.dangerRing = buildDangerRing(3.7, en.variant === 'obsidian' ? 0xff6b1a : 0xff2e4c);
            en.dangerRing.position.set(en.x, en.y + 0.06, en.z);
            this.fxGroup.add(en.dangerRing);
            this.addPopup('SLAM!', en.x, en.y + 2.6, en.z, '#fb923c', true);
          } else if (en.specialCooldown <= 0 && distHero >= 4.2 && distHero < 10.0) {
            // Radial redstone/magma orb volley!
            en.specialCooldown = enraged ? 3.5 : 5.0;
            const orbCount = enraged ? 8 : 6;
            const col = en.variant === 'obsidian' ? 0xff6b1a : 0xff2e4c;
            sfx.playBossSlam();
            for (let k = 0; k < orbCount; k++) {
              const a = targetYaw + (k / orbCount) * Math.PI * 2;
              const orb = buildMagicOrbModel(col);
              const ox = en.x + Math.sin(a) * 0.9;
              const oz = en.z + Math.cos(a) * 0.9;
              orb.position.set(ox, en.y + 1.15, oz);
              this.fxGroup.add(orb);
              this.projectiles.push({
                mesh: orb,
                x: ox,
                y: en.y + 1.15,
                z: oz,
                vx: Math.sin(a) * 6.8,
                vy: 0,
                vz: Math.cos(a) * 6.8,
                gravity: 0,
                fromEnemy: true,
                damage: en.variant === 'obsidian' ? 18 : 15,
                piercing: false,
                hitEnemyIds: new Set(),
                isMagic: true,
                colorHex: col,
                life: 2.2,
                bonusSouls: 0,
              });
            }
          } else if (distHero > 1.85) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else if (en.attackCooldown <= 0) {
            en.attackCooldown = enraged ? 1.05 : 1.35;
            this.damageHero(en.variant === 'obsidian' ? 22 : 18, en.x, en.z);
          }
        } else if (en.type === 'necromancer') {
          // STAGE 2 BOSS: Triple Soul Orb fan + Minion Summon + Retreat!
          if (distHero > 6.8) {
            moveX = dxHero / distHero;
            moveZ = dzHero / distHero;
          } else if (distHero < 3.6) {
            moveX = -dxHero / distHero;
            moveZ = -dzHero / distHero;
          }
          if (en.specialCooldown <= 0 && this.enemies.length < 13) {
            en.windupKind = 'summon';
            en.windupDuration = 0.95;
            en.windupTimer = 0.95;
            en.dangerRing = buildDangerRing(2.2, 0x38e5ff);
            en.dangerRing.position.set(en.x, en.y + 0.06, en.z);
            this.fxGroup.add(en.dangerRing);
            sfx.playSoulNova();
          } else if (en.attackCooldown <= 0 && distHero < 9.5) {
            en.attackCooldown = enraged ? 1.55 : 2.15;
            const spread = enraged ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.26, 0, 0.26];
            for (const off of spread) {
              const a = targetYaw + off;
              const orb = buildMagicOrbModel(0x38e5ff);
              const ox = en.x + Math.sin(a) * 0.7;
              const oz = en.z + Math.cos(a) * 0.7;
              orb.position.set(ox, en.y + 1.15, oz);
              this.fxGroup.add(orb);
              this.projectiles.push({
                mesh: orb,
                x: ox,
                y: en.y + 1.15,
                z: oz,
                vx: Math.sin(a) * 7.8,
                vy: 0,
                vz: Math.cos(a) * 7.8,
                gravity: 0,
                fromEnemy: true,
                damage: 14,
                piercing: false,
                hitEnemyIds: new Set(),
                isMagic: true,
                colorHex: 0x38e5ff,
                life: 2.2,
                bonusSouls: 0,
              });
            }
            sfx.playBowShoot(true);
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

      // Soft enemy-enemy separation so mobs never stack on top of each other!
      let sepX = 0;
      let sepZ = 0;
      for (const other of this.enemies) {
        if (other === en) continue;
        const sdx = en.x - other.x;
        const sdz = en.z - other.z;
        const minD = en.radius + other.radius + 0.15;
        const d = Math.hypot(sdx, sdz);
        if (d > 0.001 && d < minD) {
          const push = (minD - d) / minD;
          sepX += (sdx / d) * push * 1.4;
          sepZ += (sdz / d) * push * 1.4;
        }
      }

      const finalX = moveX * moveSpd + sepX;
      const finalZ = moveZ * moveSpd + sepZ;
      const moving = Math.hypot(finalX, finalZ) > 0.12;
      if (moving) {
        const stepX = finalX * dt;
        const stepZ = finalZ * dt;
        const nh = this.world.queryWalkableHeight(en.x + stepX, en.z + stepZ, en.y);
        if (nh !== null) {
          en.x += stepX;
          en.z += stepZ;
          en.y += (nh - en.y) * Math.min(1, dt * 16);
        } else {
          // Wall-slide X and Z independently!
          const tx = this.world.queryWalkableHeight(en.x + stepX, en.z, en.y);
          if (tx !== null) {
            en.x += stepX;
            en.y += (tx - en.y) * Math.min(1, dt * 16);
          }
          const tz = this.world.queryWalkableHeight(en.x, en.z + stepZ, en.y);
          if (tz !== null) {
            en.z += stepZ;
            en.y += (tz - en.y) * Math.min(1, dt * 16);
          }
        }
        en.walkPhase += dt * (en.type === 'golem' ? 5.2 : 8.8);
      }

      en.rig.root.position.set(en.x, en.y, en.z);
      en.rig.bodyPivot.rotation.y = en.yaw;

      if (en.type === 'necromancer') {
        en.rig.bodyPivot.position.y = 0.22 + Math.sin(this.elapsed * 3.4 + en.id) * 0.14;
        en.rig.leftArm.rotation.x = -0.3 + Math.sin(this.elapsed * 2.5) * 0.15;
        en.rig.rightArm.rotation.x = -0.45 + Math.cos(this.elapsed * 2.5) * 0.12;
      } else {
        const legSwing = moving ? Math.sin(en.walkPhase) * (en.type === 'golem' ? 0.42 : 0.62) : 0;
        en.rig.leftLeg.rotation.x = legSwing;
        en.rig.rightLeg.rotation.x = -legSwing;
        if (en.type === 'golem' || en.type === 'vindicator') {
          en.rig.leftArm.rotation.x = -legSwing * 0.6;
          en.rig.rightArm.rotation.x = legSwing * 0.6 - (en.type === 'vindicator' ? 0.25 : 0);
        }
      }

      if (en.rig.glowCore) {
        const pulse = enraged
          ? 1.05 + Math.sin(this.elapsed * 14) * 0.22
          : 1.0 + Math.sin(this.elapsed * 4.5) * 0.08;
        en.rig.glowCore.scale.setScalar(
          (en.type === 'necromancer' ? 2.2 : 3.1) * VOXEL_SIZE * pulse,
        );
      }

      this.updateEnemyHealthBar(en);
    }
  }

  private updateEnemyHealthBar(en: EnemyEntity): void {
    const show = !en.isBoss && (en.hp < en.maxHp || en === this.hoveredEnemy);
    en.rig.hpBarGroup.visible = show;
    if (show) {
      const ratio = Math.max(0.01, en.hp / en.maxHp);
      en.rig.hpBarFill.scale.x = ratio;
      en.rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
    }
  }

  private updateProjectilesAndFx(dt: number): void {
    // 0. Pending staggered chain-reaction explosions
    for (let i = this.pendingExplosions.length - 1; i >= 0; i--) {
      const pe = this.pendingExplosions[i];
      pe.delay -= dt;
      if (pe.delay <= 0) {
        this.pendingExplosions.splice(i, 1);
        this.executeExplosion(pe.x, pe.y, pe.z, pe.radius, pe.damage, pe.fromPlayer);
      }
    }

    // 1. Thrown TNT cubes
    for (let i = this.thrownTnts.length - 1; i >= 0; i--) {
      const t = this.thrownTnts[i];
      t.fuse -= dt;
      if (!t.landed) {
        t.vy -= 16 * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        t.z += t.vz * dt;
        const gy = this.world.findTopWalkableY(t.x, t.z);
        if (t.y <= gy + 0.28) {
          t.y = gy + 0.28;
          t.landed = true;
          t.vx = 0;
          t.vy = 0;
          t.vz = 0;
          t.ring.position.set(t.x, gy + 0.05, t.z);
        } else {
          t.mesh.rotation.x += dt * 7;
          t.mesh.rotation.z += dt * 5;
        }
      }
      t.mesh.position.set(t.x, t.y, t.z);
      const prog = 1 - Math.max(0, t.fuse) / t.maxFuse;
      const fill = t.ring.getObjectByName('dangerFill');
      if (fill) fill.scale.setScalar(Math.max(0.08, prog));
      const pulse = 1 + Math.max(0, Math.sin(prog * 34)) * 0.22;
      t.mesh.scale.setScalar(pulse);

      if (t.fuse <= 0) {
        this.fxGroup.remove(t.mesh);
        this.fxGroup.remove(t.ring);
        this.thrownTnts.splice(i, 1);
        this.executeExplosion(t.x, t.y, t.z, 2.85, Math.round(82 + this.heroLevel * 12), true);
      }
    }

    // 2. Arrows & Magic Orbs (with proper flight pitch!)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const a = this.projectiles[i];
      a.life -= dt;
      a.vy -= a.gravity * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      a.mesh.position.set(a.x, a.y, a.z);

      if (a.isMagic) {
        a.mesh.rotation.y += dt * 6;
        a.mesh.rotation.x += dt * 4;
      } else {
        const horiz = Math.hypot(a.vx, a.vz) || 1;
        a.mesh.rotation.y = Math.atan2(a.vx, a.vz);
        a.mesh.rotation.x = -Math.atan2(a.vy, horiz);
      }

      let remove = a.life <= 0;

      // Voxel world collision
      const vx = Math.floor(a.x * VOXELS_PER_BLOCK);
      const vy = Math.floor(a.y * VOXELS_PER_BLOCK);
      const vz = Math.floor(a.z * VOXELS_PER_BLOCK);
      const hitVox = this.world.getVoxel(vx, vy, vz);
      if (isSolidVoxel(hitVox)) {
        const bType = this.world.getBlockType(vx >> 3, vy >> 3, vz >> 3);
        if (!a.fromEnemy && bType === BlockType.WOOD_CRATE) {
          this.hitCrate(vx >> 3, vy >> 3, vz >> 3, 2);
        } else if (!a.fromEnemy && bType === BlockType.TNT_BARREL) {
          this.triggerTntBarrel(vx >> 3, vy >> 3, vz >> 3, 0.08);
          this.showToast('Shot TNT Barrel!');
        } else if (bType !== BlockType.IRON_BARS) {
          this.spawnVoxelBurst(a.x, a.y, a.z, a.isMagic ? a.colorHex : PALETTE[hitVox].hex, 4);
        }
        if (bType !== BlockType.IRON_BARS) remove = true;
      }

      // Actor collision
      if (!remove) {
        if (a.fromEnemy) {
          if (
            !this.heroDead &&
            Math.hypot(a.x - this.heroX, a.z - this.heroZ) < 0.56 &&
            Math.abs(a.y - (this.heroY + 0.85)) < 0.9
          ) {
            this.damageHero(a.damage, a.x - a.vx * 0.1, a.z - a.vz * 0.1);
            remove = true;
          }
        } else {
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const en = this.enemies[j];
            if (a.hitEnemyIds.has(en.id)) continue;
            const hitR = en.radius + 0.3;
            if (
              Math.hypot(a.x - en.x, a.z - en.z) < hitR &&
              Math.abs(a.y - (en.y + (en.isBoss ? 1.1 : 0.85))) < (en.isBoss ? 1.4 : 0.95)
            ) {
              a.hitEnemyIds.add(en.id);
              const spd = Math.hypot(a.vx, a.vz) || 1;
              const isCrit = a.piercing && a.damage > 32;
              this.damageEnemy(
                en,
                a.damage,
                a.vx / spd,
                a.vz / spd,
                en.isBoss ? 1.4 : 4.2,
                isCrit,
              );
              if (a.bonusSouls > 0) {
                this.heroSouls = Math.min(this.heroMaxSouls, this.heroSouls + a.bonusSouls);
              }
              sfx.playHit(isCrit, isCrit);
              if (!a.piercing) {
                remove = true;
                break;
              }
            }
          }
        }
      }

      if (remove) {
        this.fxGroup.remove(a.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 3. Micro-Voxel Debris Particles
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.fxGroup.remove(d.mesh);
        this.debris.splice(i, 1);
        continue;
      }
      d.vy -= 14.5 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      const fade = 1 - d.life / d.maxLife;
      d.mesh.scale.setScalar(Math.max(0.01, fade * d.baseScale));
    }

    // 4. Collectible Pickups (Emeralds, XP, Souls, Apples, TNT)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;

      if (pk.kind === 'soul' && !this.heroDead && pk.age > 0.25) {
        // Souls gracefully curve directly into the hero from anywhere within 12 blocks!
        const dx = this.heroX - pk.x;
        const dy = this.heroY + 0.9 - pk.y;
        const dz = this.heroZ - pk.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        const pull = 10.5 + pk.age * 4;
        pk.x += (dx / dist) * pull * dt;
        pk.y += (dy / dist) * pull * dt;
        pk.z += (dz / dist) * pull * dt;
        if (dist < 0.6) {
          this.heroSouls = Math.min(this.heroMaxSouls, this.heroSouls + pk.value);
          sfx.playSoulPickup();
          this.fxGroup.remove(pk.mesh);
          this.pickups.splice(i, 1);
          continue;
        }
      } else {
        const groundY = this.world.findTopWalkableY(pk.x, pk.z);
        pk.vy -= 12 * dt;
        pk.x += pk.vx * dt;
        pk.y += pk.vy * dt;
        pk.z += pk.vz * dt;
        if (pk.y < groundY + 0.18) {
          pk.y = groundY + 0.18;
          pk.vy = Math.abs(pk.vy) > 0.8 ? -pk.vy * 0.42 : 0;
          pk.vx *= 0.72;
          pk.vz *= 0.72;
        }

        if (!this.heroDead && pk.age > 0.24) {
          const dx = this.heroX - pk.x;
          const dz = this.heroZ - pk.z;
          const dist = Math.hypot(dx, dz);
          const magRange = pk.kind === 'xp' ? 4.8 : 2.9;
          if (dist < magRange) {
            const pull = Math.min(15, (magRange + 0.4 - dist) * 6.5);
            pk.x += (dx / (dist || 1)) * pull * dt;
            pk.z += (dz / (dist || 1)) * pull * dt;
            pk.y += (this.heroY + 0.65 - pk.y) * Math.min(1, dt * 8);
          }
          if (dist < 0.6) {
            if (pk.kind === 'emerald') {
              this.emeralds += pk.value;
              sfx.playEmeraldPickup();
            } else if (pk.kind === 'xp') {
              this.gainXp(pk.value);
            } else if (pk.kind === 'apple') {
              const heal = Math.round(this.heroMaxHp * 0.26);
              this.heroHp = Math.min(this.heroMaxHp, this.heroHp + heal);
              sfx.playPotion();
              this.addPopup(`+${heal} HP`, this.heroX, this.heroY + 1.8, this.heroZ, '#4ade80');
            } else if (pk.kind === 'tnt') {
              this.tntCount += pk.value;
              sfx.playEmeraldPickup();
              this.addPopup(`+${pk.value} TNT`, this.heroX, this.heroY + 1.8, this.heroZ, '#fb923c');
            }
            this.fxGroup.remove(pk.mesh);
            this.pickups.splice(i, 1);
            continue;
          }
        }
      }

      pk.mesh.position.set(pk.x, pk.y + Math.sin(pk.age * 5.2) * 0.08, pk.z);
      pk.mesh.rotation.y = pk.age * 3.1;
    }

    // 5. Spinning Loot Beams
    for (const ld of this.lootDrops) {
      ld.age += dt;
      const icon = ld.mesh.getObjectByName('lootIcon');
      if (icon) {
        icon.rotation.y = ld.age * 2.2;
        icon.position.y = 0.48 + Math.sin(ld.age * 3.5) * 0.11;
      }
    }

    // 6. Sword Slash Arcs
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
      s.mesh.scale.setScalar(s.startScale * (0.9 + p * 0.2));
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.9;
    }

    // 7. Expanding Shockwave Rings
    for (let i = this.ringVisuals.length - 1; i >= 0; i--) {
      const r = this.ringVisuals[i];
      r.age += dt;
      if (r.age >= r.duration) {
        this.fxGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.ringVisuals.splice(i, 1);
        continue;
      }
      const p = r.age / r.duration;
      const ease = 1 - Math.pow(1 - p, 2.4);
      r.mesh.scale.setScalar(0.2 + ease * r.maxRadius);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
    }

    // 8. Lightning Bolts
    for (let i = this.boltVisuals.length - 1; i >= 0; i--) {
      const b = this.boltVisuals[i];
      b.age += dt;
      if (b.age >= b.duration) {
        this.fxGroup.remove(b.group);
        this.scene.remove(b.light);
        this.boltVisuals.splice(i, 1);
        continue;
      }
      const fade = 1 - b.age / b.duration;
      b.light.intensity = 12 * fade;
      b.group.scale.set(fade * 1.1 + 0.1, 1, fade * 1.1 + 0.1);
    }

    // 9. Floating World Popups
    for (let i = this.worldPopups.length - 1; i >= 0; i--) {
      const p = this.worldPopups[i];
      p.age += dt;
      p.wy += p.vy * dt;
      p.vy *= Math.pow(0.2, dt);
      if (p.age >= p.maxAge) {
        this.worldPopups.splice(i, 1);
      }
    }
  }

  private updateCameraAndLights(dt: number): void {
    if (this.titleActive) {
      // Gentle scenic showcase orbit around the living 8×8×8 micro-voxel diorama!
      this.camAzimuth += dt * 0.14;
      this.camDistance += (20.8 - this.camDistance) * Math.min(1, dt * 2.5);
      this.camTarget.lerp(new THREE.Vector3(14.0, 2.3, 13.5), Math.min(1, dt * 2.5));
    } else {
      this.camAzimuth += (this.targetAzimuth - this.camAzimuth) * Math.min(1, dt * 9);
      this.camDistance += (this.targetDistance - this.camDistance) * Math.min(1, dt * 10);
      TEMP_VEC3.set(this.heroX, this.heroY + 0.55, this.heroZ);
      this.camTarget.lerp(TEMP_VEC3, Math.min(1, dt * 7.8));
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.screenShake > 0.001) {
      shakeX = (Math.random() - 0.5) * this.screenShake;
      shakeY = (Math.random() - 0.5) * this.screenShake;
      this.screenShake = Math.max(0, this.screenShake - dt * 0.95);
    }

    const horiz = Math.cos(this.camPitch) * this.camDistance;
    const vert = Math.sin(this.camPitch) * this.camDistance;
    this.camera.position.set(
      this.camTarget.x + Math.sin(this.camAzimuth) * horiz + shakeX,
      this.camTarget.y + vert + shakeY,
      this.camTarget.z + Math.cos(this.camAzimuth) * horiz,
    );
    this.camera.lookAt(this.camTarget);

    // Follow hero with subtle lantern light
    this.heroLight.position.set(this.heroX, this.heroY + 1.6, this.heroZ);

    // Keep shadow frustum tightly framed for ultra-crisp micro-voxel shadows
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

    // Flicker torch, campfire & redstone lights + halos organically
    const moodMul = this.mood === 'woods' ? 0.95 : this.mood === 'swamp' ? 1.42 : 1.85;
    for (const pl of this.pointLights) {
      if (pl.flicker) {
        const wave =
          Math.sin(this.elapsed * 9.5 + pl.phase) * 0.14 +
          Math.sin(this.elapsed * 17.3 + pl.phase * 2.1) * 0.08;
        pl.light.intensity = pl.baseIntensity * moodMul * (1 + wave);
        if (pl.halo) {
          const hs = 1 + wave * 0.45;
          pl.halo.material.opacity = Math.min(0.9, pl.baseHaloOpacity * (0.65 + moodMul * 0.35) * hs);
        }
      }
    }

    // Living water shimmer bob
    const waterBob = Math.sin(this.elapsed * 2.1) * 0.015;
    for (const c of this.chunks) {
      if (c.water) c.water.position.y = waterBob;
    }

    // Ambient floating embers, spores & fireflies
    for (const m of this.ambientMotes) {
      if (m.isEmber) {
        const cycle = (this.elapsed * m.speed + m.phase) % 1;
        m.mesh.position.set(
          m.originX + Math.sin(this.elapsed * 2.8 + m.phase) * 0.24,
          m.originY + cycle * 1.45,
          m.originZ + Math.cos(this.elapsed * 2.3 + m.phase) * 0.24,
        );
        m.mesh.scale.setScalar(Math.max(0.05, Math.sin(cycle * Math.PI)));
      } else {
        const t = this.elapsed * m.speed + m.phase;
        m.mesh.position.set(
          m.originX + Math.sin(t) * 0.9,
          m.originY + Math.sin(t * 1.7) * 0.35,
          m.originZ + Math.cos(t * 0.9) * 0.9,
        );
        m.mesh.scale.setScalar(0.55 + Math.sin(t * 3.2) * 0.45);
      }
    }
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number } | null {
    TEMP_VEC3.set(wx, wy, wz).project(this.camera);
    if (TEMP_VEC3.z > 1) return null;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    return {
      x: (TEMP_VEC3.x * 0.5 + 0.5) * w,
      y: (-TEMP_VEC3.y * 0.5 + 0.5) * h,
    };
  }

  private pushHud(): void {
    const opened = this.world.chests.filter((c) => c.opened).length;
    const bossEntity = this.enemies.find((e) => e.isBoss) ?? null;

    // Project floating combat popups
    const popups: FloatingPopup[] = [];
    for (const p of this.worldPopups) {
      const sc = this.projectToScreen(p.wx, p.wy, p.wz);
      if (!sc) continue;
      const t = p.age / p.maxAge;
      popups.push({
        id: p.id,
        text: p.text,
        sub: p.sub,
        screenX: sc.x,
        screenY: sc.y,
        color: p.color,
        scale: p.isCrit ? 1.15 - t * 0.15 : 1.0 - t * 0.1,
        opacity: t < 0.65 ? 1 : 1 - (t - 0.65) / 0.35,
        isCrit: p.isCrit,
      });
    }

    // Build diegetic floating [E] prompts over nearby interactables!
    const prompts: WorldPrompt[] = [];
    if (!this.titleActive && !this.heroDead && this.mode === 'adventure') {
      for (const ld of this.lootDrops) {
        if (Math.hypot(ld.x - this.heroX, ld.z - this.heroZ) <= 2.6) {
          const sc = this.projectToScreen(ld.x, ld.y + 1.15, ld.z);
          if (sc) {
            prompts.push({
              id: `loot_${ld.id}`,
              keyLabel: 'E',
              label: `${ld.item.name} (${ld.item.power})`,
              screenX: sc.x,
              screenY: sc.y,
              accent: rarityLabelColor(ld.item.rarity),
            });
          }
          break;
        }
      }
      for (const ch of this.world.chests) {
        if (ch.opened) continue;
        if (Math.hypot(ch.bx + 0.5 - this.heroX, ch.bz + 0.5 - this.heroZ) <= 2.7) {
          const sc = this.projectToScreen(ch.bx + 0.5, ch.by + 1.1, ch.bz + 0.5);
          if (sc) {
            prompts.push({
              id: `chest_${ch.bx}_${ch.bz}`,
              keyLabel: 'E',
              label: 'Open Chest',
              screenX: sc.x,
              screenY: sc.y,
              accent: '#fad24b',
            });
          }
        }
      }
      if (this.world.anvil) {
        const ax = this.world.anvil.bx + 0.5;
        const az = this.world.anvil.bz + 0.5;
        if (Math.hypot(ax - this.heroX, az - this.heroZ) <= 2.5) {
          const sc = this.projectToScreen(ax, this.world.anvil.by + 1.05, az);
          if (sc) {
            prompts.push({
              id: 'anvil',
              keyLabel: 'E',
              label: 'Blacksmith Forge',
              screenX: sc.x,
              screenY: sc.y,
              accent: '#fb923c',
            });
          }
        }
      }
      if (this.world.portal) {
        const px = this.world.portal.bx + 0.5;
        const pz = this.world.portal.bz + 0.5;
        if (Math.hypot(px - this.heroX, pz - this.heroZ) <= 3.1) {
          const sc = this.projectToScreen(px, this.world.portal.by + 1.25, pz);
          if (sc) {
            prompts.push({
              id: 'portal',
              keyLabel: this.world.portal.unlocked ? 'E' : '🔒',
              label: this.world.portal.unlocked ? 'Enter Next Stage' : 'Defeat Boss to Open',
              screenX: sc.x,
              screenY: sc.y,
              accent: this.world.portal.unlocked ? '#c084fc' : '#a8a29e',
            });
          }
        }
      }
    }

    // Minimap blips
    const blips: MinimapBlip[] = [];
    for (const ch of this.world.chests) {
      blips.push({ x: ch.bx + 0.5, z: ch.bz + 0.5, kind: ch.opened ? 'chestOpen' : 'chest' });
    }
    if (this.world.anvil) {
      blips.push({ x: this.world.anvil.bx + 0.5, z: this.world.anvil.bz + 0.5, kind: 'anvil' });
    }
    if (this.world.portal) {
      blips.push({
        x: this.world.portal.bx + 0.5,
        z: this.world.portal.bz + 0.5,
        kind: this.world.portal.unlocked ? 'portal' : 'portalLocked',
      });
    }
    for (const ld of this.lootDrops) {
      blips.push({ x: ld.x, z: ld.z, kind: 'loot', color: rarityLabelColor(ld.item.rarity) });
    }
    for (const en of this.enemies) {
      blips.push({ x: en.x, z: en.z, kind: en.isBoss ? 'boss' : 'enemy' });
    }

    const powerRating = Math.round(
      (this.equipped.weapon.power + this.equipped.armor.power + this.equipped.bow.power) / 3 +
        (this.heroLevel - 1) * 2,
    );

    const cdMul = this.getCooldownMul();

    this.onHudUpdate({
      hp: Math.ceil(this.heroHp),
      maxHp: this.heroMaxHp,
      souls: Math.floor(this.heroSouls),
      maxSouls: this.heroMaxSouls,
      level: this.heroLevel,
      xp: this.heroXp,
      xpToNext: this.heroXpToNext,
      enchantPoints: this.enchantPoints,
      emeralds: this.emeralds,
      tntCount: this.tntCount,
      kills: this.kills,
      totalEnemies: this.totalStageEnemies,
      aliveEnemies: this.enemies.length,
      chestsOpened: opened,
      totalChests: this.world.chests.length,
      cratesBroken: this.cratesBroken,
      potionCooldown: Math.min(1, this.heroPotionCooldown / (11 * cdMul)),
      rollCooldown: Math.min(1, this.heroRollCooldown / (1.25 * cdMul)),
      mushroomCooldown: Math.min(1, this.mushroomCooldown / (ARTIFACTS[0].cooldown * cdMul)),
      mushroomActive: Math.min(1, this.mushroomActiveTimer / 5.5),
      lightningCooldown: Math.min(1, this.lightningCooldown / (ARTIFACTS[1].cooldown * cdMul)),
      harvesterCooldown: Math.min(1, this.harvesterCooldown / (ARTIFACTS[2].cooldown * cdMul)),
      bowCharge: this.bowCharge,
      comboStep: this.heroComboStep,
      hover: this.currentHover,
      hoveredEnemy: this.hoveredEnemy
        ? {
            name: this.hoveredEnemy.name,
            hp: Math.ceil(this.hoveredEnemy.hp),
            maxHp: this.hoveredEnemy.maxHp,
            isBoss: this.hoveredEnemy.isBoss,
          }
        : null,
      boss: bossEntity
        ? {
            name: bossEntity.name,
            title: bossEntity.title ?? 'Dungeon Boss',
            hp: Math.ceil(bossEntity.hp),
            maxHp: bossEntity.maxHp,
            enraged: bossEntity.hp <= bossEntity.maxHp * 0.45,
          }
        : null,
      portalUnlocked: Boolean(this.world.portal?.unlocked),
      stage: this.stage,
      mood: this.mood,
      difficulty: this.difficulty,
      seed: this.seed,
      stageCleared: this.stageCleared,
      equipped: { ...this.equipped },
      inventory: [...this.inventory],
      unseenLootCount: this.unseenLootCount,
      blacksmithCost: this.getBlacksmithCost(),
      canUndo: this.world.undoCount > 0,
      undoCount: this.world.undoCount,
      blockRotation: this.blockRotation,
      brushSize: this.brushSize,
      activeVoxelsCount: this.world.activeVoxelCount,
      totalTriangles: this.totalTriangles,
      toast: this.toastTimer > 0 ? this.toastMessage : null,
      heroDead: this.heroDead,
      heroX: this.heroX,
      heroZ: this.heroZ,
      heroYaw: this.heroYaw,
      camAzimuth: this.camAzimuth,
      minimapVersion: this.world.minimapVersion,
      minimapBlips: blips,
      popups,
      prompts,
      titleActive: this.titleActive,
      powerRating,
      damageFlash: this.damageFlash,
    });
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dt = rawDt;
    this.elapsed += dt;

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }

    if (!this.paused) {
      this.updateHero(dt);
      this.updateEnemies(dt);
      this.updateProjectilesAndFx(dt);
      this.updateHoverRaycast();
    }
    this.updateCameraAndLights(dt);

    this.renderer.render(this.scene, this.camera);

    // Sync HUD smoothly (~24Hz while popups/charge active, ~16Hz idle)
    const targetInterval = this.worldPopups.length > 0 || this.isChargingBow ? 0.04 : 0.062;
    this.hudThrottle += dt;
    if (this.hudThrottle >= targetInterval) {
      this.hudThrottle = 0;
      this.pushHud();
    }
  };
}
