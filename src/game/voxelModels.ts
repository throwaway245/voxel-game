import * as THREE from 'three';
import { EnemyKind, GearItem, Rarity, VOXELS_PER_BLOCK, VOXEL_SIZE, WeaponStyle } from '../voxel/constants';
import { rarityColorHex } from './gear';

const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
const sharedShadowGeo = new THREE.CircleGeometry(0.42, 18);
sharedShadowGeo.rotateX(-Math.PI / 2);

const lambertCache = new Map<number, THREE.MeshLambertMaterial>();
const basicCache = new Map<number, THREE.MeshBasicMaterial>();
let glowSpriteTexture: THREE.CanvasTexture | null = null;
let shadowMat: THREE.MeshBasicMaterial | null = null;

export function getCachedLambert(color: number): THREE.MeshLambertMaterial {
  let mat = lambertCache.get(color);
  if (!mat) {
    mat = new THREE.MeshLambertMaterial({ color });
    lambertCache.set(color, mat);
  }
  return mat;
}

export function getCachedBasic(color: number): THREE.MeshBasicMaterial {
  let mat = basicCache.get(color);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({ color });
    basicCache.set(color, mat);
  }
  return mat;
}

function getContactShadowMat(): THREE.MeshBasicMaterial {
  if (!shadowMat) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.48)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    shadowMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
  }
  return shadowMat;
}

export function createContactShadow(radius = 0.48): THREE.Mesh {
  const m = new THREE.Mesh(sharedShadowGeo, getContactShadowMat());
  const s = radius / 0.42;
  m.scale.set(s, 1, s);
  m.position.y = 0.025;
  m.renderOrder = 1;
  return m;
}

export function createGlowSprite(color: number, scale = 1.0, opacity = 0.52): THREE.Sprite {
  if (!glowSpriteTexture) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.48)');
    grad.addColorStop(0.62, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    glowSpriteTexture = new THREE.CanvasTexture(canvas);
  }
  const mat = new THREE.SpriteMaterial({
    map: glowSpriteTexture,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale, 1);
  return sp;
}

function voxelPart(
  wVoxels: number,
  hVoxels: number,
  dVoxels: number,
  color: number,
  emissive = false,
  uniqueMat = false,
): THREE.Mesh {
  const mat = emissive
    ? uniqueMat
      ? new THREE.MeshBasicMaterial({ color })
      : getCachedBasic(color)
    : uniqueMat
      ? new THREE.MeshLambertMaterial({ color })
      : getCachedLambert(color);
  const mesh = new THREE.Mesh(sharedBoxGeo, mat);
  mesh.scale.set(wVoxels * VOXEL_SIZE, hVoxels * VOXEL_SIZE, dVoxels * VOXEL_SIZE);
  mesh.castShadow = !emissive;
  mesh.receiveShadow = !emissive;
  return mesh;
}

// =========================================================================
// HERO RIG (with Dynamic 3D Micro-Voxel Weapon & Armor Swapping!)
// =========================================================================
export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  cape: THREE.Group;
  weaponMount: THREE.Group;
  offhandWeaponMount: THREE.Group;
  bowGroup: THREE.Group;
  frenzyAura: THREE.Mesh;
  // Colorable armor meshes
  tunicMeshes: THREE.Mesh[];
  armorMeshes: THREE.Mesh[];
  capeMesh: THREE.Mesh;
  capeTrimMesh: THREE.Mesh;
  headbandMesh: THREE.Mesh;
  hitMeshes: THREE.Mesh[];
}

export function buildWeaponMesh(
  style: WeaponStyle,
  primaryHex: number,
  secondaryHex: number,
  glowHex = 0xbefdff,
): THREE.Group {
  const g = new THREE.Group();
  const V = VOXEL_SIZE;

  if (style === 'katana') {
    const hilt = voxelPart(0.7, 2.2, 0.7, secondaryHex);
    hilt.position.set(0, -0.3 * V, 0);
    const tsuba = voxelPart(1.9, 0.45, 1.3, 0xfad24b);
    tsuba.position.set(0, 0.9 * V, 0);
    const blade = voxelPart(0.85, 7.6, 0.4, primaryHex);
    blade.position.set(0, 4.9 * V, 0);
    const edge = voxelPart(0.35, 7.2, 0.48, glowHex, true);
    edge.position.set(0, 4.8 * V, 0.12 * V);
    const tip = voxelPart(0.65, 1.2, 0.4, glowHex, true);
    tip.position.set(0, 9.1 * V, -0.1 * V);
    g.add(hilt, tsuba, blade, edge, tip);
  } else if (style === 'hammer') {
    const shaft = voxelPart(0.85, 7.4, 0.85, 0x5c3a21);
    shaft.position.set(0, 2.8 * V, 0);
    const pommel = voxelPart(1.3, 1.0, 1.3, secondaryHex);
    pommel.position.set(0, -1.1 * V, 0);
    const head = voxelPart(3.8, 3.2, 5.2, primaryHex);
    head.position.set(0, 6.8 * V, 0);
    const band = voxelPart(4.1, 1.0, 5.4, secondaryHex);
    band.position.set(0, 6.8 * V, 0);
    const runeF = voxelPart(2.2, 1.8, 0.35, glowHex, true);
    runeF.position.set(0, 6.8 * V, 2.65 * V);
    const runeB = voxelPart(2.2, 1.8, 0.35, glowHex, true);
    runeB.position.set(0, 6.8 * V, -2.65 * V);
    g.add(shaft, pommel, head, band, runeF, runeB);
  } else if (style === 'axe') {
    const shaft = voxelPart(0.85, 7.2, 0.85, secondaryHex);
    shaft.position.set(0, 2.6 * V, 0);
    const cap = voxelPart(1.3, 1.2, 1.3, 0xfad24b);
    cap.position.set(0, 6.6 * V, 0);
    const cheekL = voxelPart(0.65, 3.8, 2.8, secondaryHex);
    cheekL.position.set(0, 5.4 * V, 1.5 * V);
    const edgeL = voxelPart(0.45, 4.4, 1.0, primaryHex, true);
    edgeL.position.set(0, 5.4 * V, 2.9 * V);
    const cheekR = voxelPart(0.65, 3.4, 2.2, secondaryHex);
    cheekR.position.set(0, 5.4 * V, -1.2 * V);
    const edgeR = voxelPart(0.45, 3.9, 0.85, glowHex, true);
    edgeR.position.set(0, 5.4 * V, -2.3 * V);
    g.add(shaft, cap, cheekL, edgeL, cheekR, edgeR);
  } else if (style === 'twinblades') {
    const hilt = voxelPart(0.75, 1.8, 0.75, secondaryHex);
    hilt.position.set(0, -0.2 * V, 0);
    const guard = voxelPart(2.6, 0.7, 0.9, secondaryHex);
    guard.position.set(0, 0.8 * V, 0);
    const blade = voxelPart(1.1, 5.4, 0.48, primaryHex);
    blade.position.set(0, 3.8 * V, 0);
    const core = voxelPart(0.5, 5.0, 0.58, glowHex, true);
    core.position.set(0, 3.9 * V, 0);
    const tip = voxelPart(0.75, 1.0, 0.45, glowHex, true);
    tip.position.set(0, 6.8 * V, 0);
    g.add(hilt, guard, blade, core, tip);
  } else {
    // Classic Runed Broadsword
    const pommel = voxelPart(1.1, 1.1, 1.1, secondaryHex);
    pommel.position.set(0, -1.2 * V, 0);
    const hilt = voxelPart(0.8, 1.8, 0.8, 0x5c3a21);
    hilt.position.set(0, -0.2 * V, 0);
    const guard = voxelPart(3.0, 0.8, 1.0, secondaryHex);
    guard.position.set(0, 0.9 * V, 0);
    const blade = voxelPart(1.3, 6.2, 0.55, primaryHex);
    blade.position.set(0, 4.4 * V, 0);
    const bladeCore = voxelPart(0.55, 5.6, 0.65, glowHex, true);
    bladeCore.position.set(0, 4.3 * V, 0);
    const bladeTip = voxelPart(0.85, 1.0, 0.55, glowHex, true);
    bladeTip.position.set(0, 7.9 * V, 0);
    g.add(pommel, hilt, guard, blade, bladeCore, bladeTip);
  }

  return g;
}

export function buildHeroModel(): HeroRig {
  const root = new THREE.Group();
  root.add(createContactShadow(0.46));

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const V = VOXEL_SIZE;
  const hitMeshes: THREE.Mesh[] = [];
  const tunicMeshes: THREE.Mesh[] = [];
  const armorMeshes: THREE.Mesh[] = [];

  const track = (m: THREE.Mesh) => {
    hitMeshes.push(m);
    return m;
  };

  // Left Leg
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-1.05 * V, 5 * V, 0);
  const lPant = track(voxelPart(2, 3, 2, 0x374666, false, true));
  lPant.position.set(0, -1.5 * V, 0);
  const lBoot = track(voxelPart(2.1, 2, 2.2, 0x4b3322, false, true));
  lBoot.position.set(0, -4 * V, 0.1 * V);
  leftLeg.add(lPant, lBoot);
  bodyPivot.add(leftLeg);

  // Right Leg
  const rightLeg = new THREE.Group();
  rightLeg.position.set(1.05 * V, 5 * V, 0);
  const rPant = track(voxelPart(2, 3, 2, 0x374666, false, true));
  rPant.position.set(0, -1.5 * V, 0);
  const rBoot = track(voxelPart(2.1, 2, 2.2, 0x4b3322, false, true));
  rBoot.position.set(0, -4 * V, 0.1 * V);
  rightLeg.add(rPant, rBoot);
  bodyPivot.add(rightLeg);

  // Torso
  const torso = track(voxelPart(4, 5, 2.2, 0x2d6d8f, false, true));
  torso.position.set(0, 7.5 * V, 0);
  tunicMeshes.push(torso);
  bodyPivot.add(torso);

  const chestArmor = track(voxelPart(4.25, 2.3, 2.45, 0x8b95a3, false, true));
  chestArmor.position.set(0, 8.7 * V, 0);
  armorMeshes.push(chestArmor);
  bodyPivot.add(chestArmor);

  const belt = voxelPart(4.2, 1, 2.4, 0x5c3a21);
  belt.position.set(0, 5.7 * V, 0);
  bodyPivot.add(belt);

  const buckle = voxelPart(1.2, 1, 0.4, 0xfad24b, true);
  buckle.position.set(0, 5.7 * V, 1.25 * V);
  bodyPivot.add(buckle);

  // Flowing Adventurer Cape
  const cape = new THREE.Group();
  cape.position.set(0, 9.5 * V, -1.15 * V);
  const capeMesh = track(voxelPart(3.8, 5.5, 0.45, 0xc22e36, false, true));
  capeMesh.position.set(0, -2.75 * V, -0.25 * V);
  const capeTrimMesh = voxelPart(3.8, 0.7, 0.5, 0xfad24b, false, true);
  capeTrimMesh.position.set(0, -5.2 * V, -0.25 * V);
  cape.add(capeMesh, capeTrimMesh);
  bodyPivot.add(cape);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 12 * V, 0);
  const head = track(voxelPart(4, 4, 4, 0xebc09a, false, true));
  headGroup.add(head);

  const hairTop = voxelPart(4.3, 1.4, 4.3, 0x56351e);
  hairTop.position.set(0, 1.5 * V, -0.05 * V);
  const hairBack = voxelPart(4.3, 2.6, 1.2, 0x4b2e19);
  hairBack.position.set(0, 0.2 * V, -1.65 * V);
  const headbandMesh = voxelPart(4.35, 0.7, 4.35, 0xc7343c, false, true);
  headbandMesh.position.set(0, 0.85 * V, 0);
  headGroup.add(hairTop, hairBack, headbandMesh);

  const eyeL = voxelPart(0.8, 0.8, 0.2, 0x1d2536);
  eyeL.position.set(-1.0 * V, 0.05 * V, 2.02 * V);
  const eyeR = voxelPart(0.8, 0.8, 0.2, 0x1d2536);
  eyeR.position.set(1.0 * V, 0.05 * V, 2.02 * V);
  headGroup.add(eyeL, eyeR);
  bodyPivot.add(headGroup);

  // Left Arm + Pauldron + Offhand Weapon / Bow mount
  const leftArm = new THREE.Group();
  leftArm.position.set(-2.9 * V, 9.5 * V, 0);
  const lPauldron = track(voxelPart(2.25, 1.6, 2.45, 0x768190, false, true));
  lPauldron.position.set(0, -0.2 * V, 0);
  armorMeshes.push(lPauldron);
  const lArm = track(voxelPart(1.8, 4.2, 1.8, 0x2d6d8f, false, true));
  lArm.position.set(0, -2.3 * V, 0);
  tunicMeshes.push(lArm);
  const lHand = voxelPart(1.8, 1.2, 1.8, 0xebc09a);
  lHand.position.set(0, -4.4 * V, 0);
  leftArm.add(lPauldron, lArm, lHand);

  const offhandWeaponMount = new THREE.Group();
  offhandWeaponMount.position.set(0, -4.5 * V, 0.6 * V);
  offhandWeaponMount.rotation.x = Math.PI * 0.35;
  leftArm.add(offhandWeaponMount);

  // Voxel Bow shown when charging/shooting
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -4.2 * V, 1.3 * V);
  const bowMid = voxelPart(0.6, 3.6, 0.7, 0x9c6e3c);
  const bowTop = voxelPart(0.6, 1.6, 0.7, 0xba8a52);
  bowTop.position.set(0, 2.2 * V, -0.65 * V);
  const bowBot = voxelPart(0.6, 1.6, 0.7, 0xba8a52);
  bowBot.position.set(0, -2.2 * V, -0.65 * V);
  const bowString = voxelPart(0.2, 5.6, 0.2, 0xe8e2d3, true);
  bowString.position.set(0, 0, -1.0 * V);
  bowGroup.add(bowMid, bowTop, bowBot, bowString);
  bowGroup.visible = false;
  leftArm.add(bowGroup);
  bodyPivot.add(leftArm);

  // Right Arm + Pauldron + Weapon Mount
  const rightArm = new THREE.Group();
  rightArm.position.set(2.9 * V, 9.5 * V, 0);
  const rPauldron = track(voxelPart(2.25, 1.6, 2.45, 0x768190, false, true));
  rPauldron.position.set(0, -0.2 * V, 0);
  armorMeshes.push(rPauldron);
  const rArm = track(voxelPart(1.8, 4.2, 1.8, 0x2d6d8f, false, true));
  rArm.position.set(0, -2.3 * V, 0);
  tunicMeshes.push(rArm);
  const rHand = voxelPart(1.8, 1.2, 1.8, 0xebc09a);
  rHand.position.set(0, -4.4 * V, 0);
  rightArm.add(rPauldron, rArm, rHand);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -4.5 * V, 0.6 * V);
  weaponMount.rotation.x = Math.PI * 0.35;
  rightArm.add(weaponMount);
  bodyPivot.add(rightArm);

  // Death Cap Mushroom frenzy aura ring at feet
  const auraGeo = new THREE.RingGeometry(0.45, 0.68, 24);
  auraGeo.rotateX(-Math.PI / 2);
  const frenzyAura = new THREE.Mesh(
    auraGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  frenzyAura.position.y = 0.05;
  frenzyAura.visible = false;
  root.add(frenzyAura);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cape,
    weaponMount,
    offhandWeaponMount,
    bowGroup,
    frenzyAura,
    tunicMeshes,
    armorMeshes,
    capeMesh,
    capeTrimMesh,
    headbandMesh,
    hitMeshes,
  };
}

export function applyHeroEquipmentVisuals(
  rig: HeroRig,
  weapon: GearItem,
  armor: GearItem,
): void {
  // Rebuild weapon mounts
  rig.weaponMount.clear();
  rig.offhandWeaponMount.clear();
  const style = weapon.weaponStyle ?? 'broadsword';
  const mainMesh = buildWeaponMesh(style, weapon.primaryHex, weapon.secondaryHex, weapon.glowHex);
  rig.weaponMount.add(mainMesh);
  if (style === 'twinblades') {
    const offMesh = buildWeaponMesh(style, weapon.primaryHex, weapon.secondaryHex, weapon.glowHex);
    rig.offhandWeaponMount.add(offMesh);
  }

  // Tint hero tunic, armor plates, cape & headband!
  for (const m of rig.tunicMeshes) {
    (m.material as THREE.MeshLambertMaterial).color.setHex(armor.primaryHex);
  }
  const plateColor =
    armor.armorStyle === 'darkplate'
      ? 0x3b324e
      : armor.armorStyle === 'wolf'
        ? 0xd6d1c4
        : armor.armorStyle === 'emberrobe'
          ? 0x5c1820
          : 0x8b95a3;
  for (const m of rig.armorMeshes) {
    (m.material as THREE.MeshLambertMaterial).color.setHex(plateColor);
  }
  (rig.capeMesh.material as THREE.MeshLambertMaterial).color.setHex(armor.secondaryHex);
  (rig.headbandMesh.material as THREE.MeshLambertMaterial).color.setHex(armor.secondaryHex);
  const trimHex = armor.armorStyle === 'emberrobe' ? 0x38e5ff : 0xfad24b;
  (rig.capeTrimMesh.material as THREE.MeshLambertMaterial).color.setHex(trimHex);
}

// =========================================================================
// ENEMY & BOSS RIGS (Zombie, Skeleton, Creeper, Vindicator, Golem, Necromancer)
// =========================================================================
export interface EnemyRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  hpBarWidth: number;
  targetRing: THREE.Mesh;
  hitMeshes: THREE.Mesh[];
  glowCore?: THREE.Mesh;
}

function createHealthBar(yPos: number, width = 0.78, color = 0xe63946): {
  group: THREE.Group;
  fill: THREE.Mesh;
  innerWidth: number;
} {
  const group = new THREE.Group();
  group.position.set(0, yPos, 0);
  group.visible = false;

  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.05, 0.125),
    new THREE.MeshBasicMaterial({ color: 0x0c0a09, depthTest: false }),
  );
  border.renderOrder = 20;
  group.add(border);

  const innerW = width - 0.02;
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(innerW, 0.075),
    new THREE.MeshBasicMaterial({ color: 0x2b191b, depthTest: false }),
  );
  bg.position.z = 0.002;
  bg.renderOrder = 21;
  group.add(bg);

  // Anchor fill geometry on its LEFT edge so scale.x shrinks cleanly left-to-right!
  const fillGeo = new THREE.PlaneGeometry(innerW, 0.075);
  fillGeo.translate(innerW * 0.5, 0, 0);
  const fill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({ color, depthTest: false }),
  );
  fill.position.set(-innerW * 0.5, 0, 0.004);
  fill.renderOrder = 22;
  group.add(fill);

  return { group, fill, innerWidth: innerW };
}

function createTargetRing(radius: number, isBoss = false): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius * 0.85, radius * 1.06, 24);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: isBoss ? 0xfb923c : 0xf43f5e,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  m.position.y = 0.04;
  m.visible = false;
  return m;
}

export function buildEnemyModel(
  type: EnemyKind,
  variant: 'moss' | 'obsidian' = 'moss',
): EnemyRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  const V = VOXEL_SIZE;
  const hitMeshes: THREE.Mesh[] = [];

  const track = (m: THREE.Mesh) => {
    hitMeshes.push(m);
    return m;
  };

  if (type === 'zombie') {
    root.add(createContactShadow(0.44));
    const targetRing = createTargetRing(0.55);
    root.add(targetRing);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-1.0 * V, 5 * V, 0);
    const lLeg = track(voxelPart(1.9, 5, 1.9, 0x3b486b, false, true));
    lLeg.position.set(0, -2.5 * V, 0);
    leftLeg.add(lLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(1.0 * V, 5 * V, 0);
    const rLeg = track(voxelPart(1.9, 5, 1.9, 0x3b486b, false, true));
    rLeg.position.set(0, -2.5 * V, 0);
    rightLeg.add(rLeg);

    const torso = track(voxelPart(4, 5, 2.1, 0x3a7a63, false, true));
    torso.position.set(0, 7.5 * V, 0);
    const mossPatch = track(voxelPart(2.2, 2.2, 2.3, 0x5c8b34, false, true));
    mossPatch.position.set(-0.9 * V, 8.2 * V, 0.05 * V);

    const head = track(voxelPart(4, 4, 4, 0x5e8a48, false, true));
    head.position.set(0, 12 * V, 0);
    const eyeL = voxelPart(0.9, 0.7, 0.2, 0x1a2618);
    eyeL.position.set(-1.0 * V, 12.1 * V, 2.02 * V);
    const eyeR = voxelPart(0.9, 0.7, 0.2, 0x1a2618);
    eyeR.position.set(1.0 * V, 12.1 * V, 2.02 * V);

    const leftArm = new THREE.Group();
    leftArm.position.set(-2.8 * V, 9.2 * V, 0);
    leftArm.rotation.x = -Math.PI * 0.44;
    const lArm = track(voxelPart(1.7, 4.8, 1.7, 0x5e8a48, false, true));
    lArm.position.set(0, -2.2 * V, 0);
    leftArm.add(lArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(2.8 * V, 9.2 * V, 0);
    rightArm.rotation.x = -Math.PI * 0.44;
    const rArm = track(voxelPart(1.7, 4.8, 1.7, 0x5e8a48, false, true));
    rArm.position.set(0, -2.2 * V, 0);
    rightArm.add(rArm);

    bodyPivot.add(leftLeg, rightLeg, torso, mossPatch, head, eyeL, eyeR, leftArm, rightArm);
    const hb = createHealthBar(16.2 * V);
    root.add(hb.group);
    return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, hpBarGroup: hb.group, hpBarFill: hb.fill, hpBarWidth: hb.innerWidth, targetRing, hitMeshes };
  }

  if (type === 'skeleton') {
    root.add(createContactShadow(0.4));
    const targetRing = createTargetRing(0.54);
    root.add(targetRing);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-1.0 * V, 5 * V, 0);
    const lBone = track(voxelPart(1.1, 5, 1.1, 0xd9d5c9, false, true));
    lBone.position.set(0, -2.5 * V, 0);
    leftLeg.add(lBone);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(1.0 * V, 5 * V, 0);
    const rBone = track(voxelPart(1.1, 5, 1.1, 0xd9d5c9, false, true));
    rBone.position.set(0, -2.5 * V, 0);
    rightLeg.add(rBone);

    const spine = track(voxelPart(1.2, 5, 1.2, 0xc7c2b6, false, true));
    spine.position.set(0, 7.5 * V, 0);
    const rib1 = track(voxelPart(3.4, 0.8, 1.8, 0xe3dfd3, false, true));
    rib1.position.set(0, 8.9 * V, 0);
    const rib2 = track(voxelPart(3.2, 0.8, 1.7, 0xd9d5c9, false, true));
    rib2.position.set(0, 7.5 * V, 0);
    const pelvis = track(voxelPart(3.2, 0.9, 1.6, 0xc7c2b6, false, true));
    pelvis.position.set(0, 5.6 * V, 0);
    const quiver = voxelPart(1.4, 3.6, 1.0, 0x5c3a21);
    quiver.position.set(-0.9 * V, 8.2 * V, -1.2 * V);
    quiver.rotation.z = 0.25;

    const skull = track(voxelPart(3.8, 3.8, 3.8, 0xe8e4d8, false, true));
    skull.position.set(0, 12 * V, 0);
    const sEyeL = voxelPart(0.95, 0.95, 0.25, 0x19181c);
    sEyeL.position.set(-0.95 * V, 12.1 * V, 1.92 * V);
    const sEyeR = voxelPart(0.95, 0.95, 0.25, 0x19181c);
    sEyeR.position.set(0.95 * V, 12.1 * V, 1.92 * V);
    const glowPupilL = voxelPart(0.4, 0.4, 0.3, 0xff4b4b, true);
    glowPupilL.position.set(-0.95 * V, 12.1 * V, 1.98 * V);
    const glowPupilR = voxelPart(0.4, 0.4, 0.3, 0xff4b4b, true);
    glowPupilR.position.set(0.95 * V, 12.1 * V, 1.98 * V);

    const leftArm = new THREE.Group();
    leftArm.position.set(-2.3 * V, 9.2 * V, 0);
    leftArm.rotation.x = -Math.PI * 0.4;
    const lArm = track(voxelPart(1.0, 4.6, 1.0, 0xd9d5c9, false, true));
    lArm.position.set(0, -2.1 * V, 0);
    leftArm.add(lArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(2.3 * V, 9.2 * V, 0);
    rightArm.rotation.x = -Math.PI * 0.45;
    const rArm = track(voxelPart(1.0, 4.6, 1.0, 0xd9d5c9, false, true));
    rArm.position.set(0, -2.1 * V, 0);
    const bowMid = voxelPart(0.6, 3.4, 0.7, 0x7a522a);
    bowMid.position.set(0, -4.4 * V, 1.2 * V);
    const bowTop = voxelPart(0.6, 1.4, 0.7, 0x9b6e3c);
    bowTop.position.set(0, -2.4 * V, 0.5 * V);
    const bowBot = voxelPart(0.6, 1.4, 0.7, 0x9b6e3c);
    bowBot.position.set(0, -6.4 * V, 0.5 * V);
    rightArm.add(rArm, bowMid, bowTop, bowBot);

    bodyPivot.add(leftLeg, rightLeg, spine, rib1, rib2, pelvis, quiver, skull, sEyeL, sEyeR, glowPupilL, glowPupilR, leftArm, rightArm);
    const hb = createHealthBar(16.2 * V);
    root.add(hb.group);
    return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, hpBarGroup: hb.group, hpBarFill: hb.fill, hpBarWidth: hb.innerWidth, targetRing, hitMeshes };
  }

  if (type === 'creeper') {
    // Iconic 4-legged mottled green micro-voxel Creeper!
    root.add(createContactShadow(0.42));
    const targetRing = createTargetRing(0.55);
    root.add(targetRing);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(0, 3.2 * V, 1.5 * V);
    const fl = track(voxelPart(1.8, 3.2, 1.7, 0x3f9134, false, true));
    fl.position.set(-1.1 * V, -1.6 * V, 0);
    const fr = track(voxelPart(1.8, 3.2, 1.7, 0x52ad42, false, true));
    fr.position.set(1.1 * V, -1.6 * V, 0);
    leftLeg.add(fl, fr);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0, 3.2 * V, -1.5 * V);
    const bl = track(voxelPart(1.8, 3.2, 1.7, 0x52ad42, false, true));
    bl.position.set(-1.1 * V, -1.6 * V, 0);
    const br = track(voxelPart(1.8, 3.2, 1.7, 0x357a2c, false, true));
    br.position.set(1.1 * V, -1.6 * V, 0);
    rightLeg.add(bl, br);

    const torso = track(voxelPart(3.8, 6.2, 2.3, 0x48a83a, false, true));
    torso.position.set(0, 6.2 * V, 0);
    const mottle1 = track(voxelPart(1.6, 1.8, 2.42, 0x73c95b, false, true));
    mottle1.position.set(0.8 * V, 7.2 * V, 0);
    const mottle2 = track(voxelPart(1.5, 2.0, 2.42, 0x2f6b27, false, true));
    mottle2.position.set(-0.9 * V, 5.2 * V, 0);

    const head = track(voxelPart(4.1, 4.1, 4.1, 0x4fb340, false, true));
    head.position.set(0, 11.2 * V, 0);
    // Classic Creeper frowning face!
    const eyeL = voxelPart(0.95, 0.95, 0.25, 0x101810);
    eyeL.position.set(-1.0 * V, 11.7 * V, 2.08 * V);
    const eyeR = voxelPart(0.95, 0.95, 0.25, 0x101810);
    eyeR.position.set(1.0 * V, 11.7 * V, 2.08 * V);
    const nose = voxelPart(1.1, 1.2, 0.25, 0x101810);
    nose.position.set(0, 10.75 * V, 2.08 * V);
    const frownL = voxelPart(0.55, 1.15, 0.25, 0x101810);
    frownL.position.set(-0.8 * V, 10.15 * V, 2.08 * V);
    const frownR = voxelPart(0.55, 1.15, 0.25, 0x101810);
    frownR.position.set(0.8 * V, 10.15 * V, 2.08 * V);

    const dummyL = new THREE.Group();
    const dummyR = new THREE.Group();
    bodyPivot.add(leftLeg, rightLeg, torso, mottle1, mottle2, head, eyeL, eyeR, nose, frownL, frownR, dummyL, dummyR);
    const hb = createHealthBar(15.6 * V, 0.78, 0x84cc16);
    root.add(hb.group);
    return { root, bodyPivot, leftLeg, rightLeg, leftArm: dummyL, rightArm: dummyR, hpBarGroup: hb.group, hpBarFill: hb.fill, hpBarWidth: hb.innerWidth, targetRing, hitMeshes };
  }

  if (type === 'vindicator') {
    // Elite armored illager axe warrior!
    root.add(createContactShadow(0.48));
    const targetRing = createTargetRing(0.6);
    root.add(targetRing);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-1.1 * V, 5 * V, 0);
    const ll = track(voxelPart(2.0, 5, 2.0, 0x262936, false, true));
    ll.position.set(0, -2.5 * V, 0);
    leftLeg.add(ll);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(1.1 * V, 5 * V, 0);
    const rl = track(voxelPart(2.0, 5, 2.0, 0x262936, false, true));
    rl.position.set(0, -2.5 * V, 0);
    rightLeg.add(rl);

    const torso = track(voxelPart(4.5, 5.5, 2.6, 0x3b334f, false, true));
    torso.position.set(0, 7.7 * V, 0);
    const trim = voxelPart(4.65, 1.1, 2.75, 0x407a7c);
    trim.position.set(0, 6.2 * V, 0);

    const head = track(voxelPart(4.1, 4.4, 4.1, 0x8a9496, false, true));
    head.position.set(0, 12.6 * V, 0);
    const helm = track(voxelPart(4.5, 1.9, 4.5, 0x484f59, false, true));
    helm.position.set(0, 14.1 * V, 0);
    const nose = voxelPart(0.95, 1.5, 0.9, 0x737d80);
    nose.position.set(0, 11.7 * V, 2.2 * V);
    const brow = voxelPart(3.2, 0.55, 0.3, 0x1d1c22);
    brow.position.set(0, 12.95 * V, 2.1 * V);
    const eyeL = voxelPart(0.75, 0.55, 0.25, 0x38e5ff, true);
    eyeL.position.set(-0.95 * V, 12.45 * V, 2.08 * V);
    const eyeR = voxelPart(0.75, 0.55, 0.25, 0x38e5ff, true);
    eyeR.position.set(0.95 * V, 12.45 * V, 2.08 * V);

    const leftArm = new THREE.Group();
    leftArm.position.set(-3.2 * V, 9.8 * V, 0);
    const lPa = track(voxelPart(2.3, 1.7, 2.6, 0x5c6470, false, true));
    const la = track(voxelPart(1.9, 4.8, 1.9, 0x3b334f, false, true));
    la.position.set(0, -2.5 * V, 0);
    leftArm.add(lPa, la);

    const rightArm = new THREE.Group();
    rightArm.position.set(3.2 * V, 9.8 * V, 0);
    const rPa = track(voxelPart(2.3, 1.7, 2.6, 0x5c6470, false, true));
    const ra = track(voxelPart(1.9, 4.8, 1.9, 0x3b334f, false, true));
    ra.position.set(0, -2.5 * V, 0);
    // Heavy Iron Battleaxe
    const axePivot = new THREE.Group();
    axePivot.position.set(0, -4.6 * V, 0.8 * V);
    axePivot.rotation.x = Math.PI * 0.38;
    axePivot.add(buildWeaponMesh('axe', 0xadb8c4, 0x484f59, 0xe2e8f0));
    axePivot.scale.setScalar(0.92);
    rightArm.add(rPa, ra, axePivot);

    bodyPivot.add(leftLeg, rightLeg, torso, trim, head, helm, nose, brow, eyeL, eyeR, leftArm, rightArm);
    const hb = createHealthBar(17.5 * V, 0.88, 0xf97316);
    root.add(hb.group);
    return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, hpBarGroup: hb.group, hpBarFill: hb.fill, hpBarWidth: hb.innerWidth, targetRing, hitMeshes };
  }

  if (type === 'necromancer') {
    // STAGE 2 BOSS: Floating Bog Necromancer!
    root.add(createContactShadow(0.72));
    const targetRing = createTargetRing(0.88, true);
    root.add(targetRing);

    const cloak = track(voxelPart(5.6, 9.2, 4.0, 0x1e2c33, false, true));
    cloak.position.set(0, 7.6 * V, 0);
    const robeTrim = voxelPart(5.8, 1.2, 4.2, 0x38e5ff, true);
    robeTrim.position.set(0, 3.6 * V, 0);
    const sash = voxelPart(2.2, 7.5, 4.25, 0x2f545e);
    sash.position.set(0, 7.8 * V, 0);
    const shoulder = track(voxelPart(8.2, 2.4, 4.6, 0x2d404a, false, true));
    shoulder.position.set(0, 11.4 * V, 0);
    const core = voxelPart(1.8, 1.8, 0.6, 0x4df5e8, true);
    core.position.set(0, 9.6 * V, 2.1 * V);

    const hood = track(voxelPart(5.2, 5.2, 5.2, 0x182329, false, true));
    hood.position.set(0, 14.8 * V, 0);
    const skull = track(voxelPart(3.8, 3.8, 3.6, 0xe3dfd3, false, true));
    skull.position.set(0, 14.5 * V, 0.9 * V);
    const eyeL = voxelPart(0.95, 0.75, 0.35, 0x4df5e8, true);
    eyeL.position.set(-0.9 * V, 14.8 * V, 2.75 * V);
    const eyeR = voxelPart(0.95, 0.75, 0.35, 0x4df5e8, true);
    eyeR.position.set(0.9 * V, 14.8 * V, 2.75 * V);
    // Crown horns
    const hornL = voxelPart(1.1, 3.0, 1.1, 0xfad24b);
    hornL.position.set(-2.4 * V, 17.6 * V, 0);
    const hornR = voxelPart(1.1, 3.0, 1.1, 0xfad24b);
    hornR.position.set(2.4 * V, 17.6 * V, 0);

    const leftArm = new THREE.Group();
    leftArm.position.set(-4.5 * V, 11.4 * V, 0);
    const la = track(voxelPart(2.0, 6.2, 2.2, 0x22333b, false, true));
    la.position.set(0, -2.8 * V, 0);
    leftArm.add(la);

    const rightArm = new THREE.Group();
    rightArm.position.set(4.5 * V, 11.4 * V, 0);
    const ra = track(voxelPart(2.0, 6.2, 2.2, 0x22333b, false, true));
    ra.position.set(0, -2.8 * V, 0);
    // Glowing Soulfire Staff!
    const staff = voxelPart(0.9, 13.5, 0.9, 0x4b321e);
    staff.position.set(0, -1.2 * V, 2.0 * V);
    const orb = voxelPart(2.2, 2.2, 2.2, 0x38e5ff, true);
    orb.position.set(0, 6.0 * V, 2.0 * V);
    const halo = createGlowSprite(0x38e5ff, 1.15, 0.72);
    halo.position.copy(orb.position);
    rightArm.add(ra, staff, orb, halo);

    const dummyL = new THREE.Group();
    const dummyR = new THREE.Group();
    bodyPivot.add(cloak, robeTrim, sash, shoulder, core, hood, skull, eyeL, eyeR, hornL, hornR, leftArm, rightArm, dummyL, dummyR);
    const hb = createHealthBar(21.5 * V, 1.25, 0x38e5ff);
    root.add(hb.group);
    return { root, bodyPivot, leftLeg: dummyL, rightLeg: dummyR, leftArm, rightArm, hpBarGroup: hb.group, hpBarFill: hb.fill, hpBarWidth: hb.innerWidth, targetRing, hitMeshes, glowCore: orb };
  }

  // GOLEM BOSS (Stage 1: Moss-Stone Golem, Stage 3: Obsidian Arch-Golem!)
  const isObsidian = variant === 'obsidian';
  const bodyHex = isObsidian ? 0x2c243b : 0x6f7570;
  const trimHex = isObsidian ? 0x483b61 : 0x5c8f35;
  const accentHex = isObsidian ? 0xfad24b : 0x9fa39e;
  const glowHex = isObsidian ? 0xff451a : 0xff2e4c;

  root.add(createContactShadow(0.92));
  const targetRing = createTargetRing(1.12, true);
  root.add(targetRing);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-2.8 * V, 6.8 * V, 0);
  const ll = track(voxelPart(3.8, 6.8, 4.0, bodyHex, false, true));
  ll.position.set(0, -3.4 * V, 0);
  const lKnee = voxelPart(4.1, 1.6, 4.2, trimHex);
  lKnee.position.set(0, -1.6 * V, 0);
  leftLeg.add(ll, lKnee);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(2.8 * V, 6.8 * V, 0);
  const rl = track(voxelPart(3.8, 6.8, 4.0, bodyHex, false, true));
  rl.position.set(0, -3.4 * V, 0);
  const rKnee = voxelPart(4.1, 1.6, 4.2, trimHex);
  rKnee.position.set(0, -1.6 * V, 0);
  rightLeg.add(rl, rKnee);

  const torso = track(voxelPart(10.5, 8.6, 6.4, bodyHex, false, true));
  torso.position.set(0, 11.4 * V, 0);
  const chestPlate = track(voxelPart(8.2, 5.2, 6.9, trimHex, false, true));
  chestPlate.position.set(0, 12.6 * V, 0);
  const glowCore = voxelPart(3.2, 3.0, 0.9, glowHex, true);
  glowCore.position.set(0, 12.2 * V, 3.35 * V);
  const coreHalo = createGlowSprite(glowHex, 1.45, 0.65);
  coreHalo.position.set(0, 12.2 * V, 3.8 * V);

  // Back crystals / redstone spikes!
  const spike1 = voxelPart(1.8, 4.2, 1.8, glowHex, true);
  spike1.position.set(-2.4 * V, 16.5 * V, -1.6 * V);
  spike1.rotation.z = 0.28;
  const spike2 = voxelPart(1.8, 4.6, 1.8, glowHex, true);
  spike2.position.set(2.4 * V, 16.7 * V, -1.6 * V);
  spike2.rotation.z = -0.28;
  const spike3 = voxelPart(2.2, 5.4, 2.0, isObsidian ? 0xffde59 : glowHex, true);
  spike3.position.set(0, 17.5 * V, -2.0 * V);

  const head = track(voxelPart(5.6, 4.8, 5.2, bodyHex, false, true));
  head.position.set(0, 16.4 * V, 1.4 * V);
  const brow = voxelPart(6.0, 1.3, 5.6, accentHex);
  brow.position.set(0, 18.2 * V, 1.5 * V);
  const eyeL = voxelPart(1.3, 0.9, 0.4, 0xfff3a8, true);
  eyeL.position.set(-1.4 * V, 16.5 * V, 4.0 * V);
  const eyeR = voxelPart(1.3, 0.9, 0.4, 0xfff3a8, true);
  eyeR.position.set(1.4 * V, 16.5 * V, 4.0 * V);

  const leftArm = new THREE.Group();
  leftArm.position.set(-7.1 * V, 14.2 * V, 0);
  const lSh = track(voxelPart(4.2, 3.6, 4.8, accentHex, false, true));
  const lAr = track(voxelPart(3.4, 9.6, 3.6, bodyHex, false, true));
  lAr.position.set(0, -5.2 * V, 0);
  const lFist = voxelPart(4.0, 3.0, 4.2, glowHex, true);
  lFist.position.set(0, -9.8 * V, 0.2 * V);
  leftArm.add(lSh, lAr, lFist);

  const rightArm = new THREE.Group();
  rightArm.position.set(7.1 * V, 14.2 * V, 0);
  const rSh = track(voxelPart(4.2, 3.6, 4.8, accentHex, false, true));
  const rAr = track(voxelPart(3.4, 9.6, 3.6, bodyHex, false, true));
  rAr.position.set(0, -5.2 * V, 0);
  const rFist = voxelPart(4.0, 3.0, 4.2, glowHex, true);
  rFist.position.set(0, -9.8 * V, 0.2 * V);
  rightArm.add(rSh, rAr, rFist);

  bodyPivot.add(
    leftLeg,
    rightLeg,
    torso,
    chestPlate,
    glowCore,
    coreHalo,
    spike1,
    spike2,
    spike3,
    head,
    brow,
    eyeL,
    eyeR,
    leftArm,
    rightArm,
  );
  const hb = createHealthBar(23 * V, 1.55, isObsidian ? 0xfb923c : 0xff2e4c);
  root.add(hb.group);
  return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, hpBarGroup: hb.group, hpBarFill: hb.fill, hpBarWidth: hb.innerWidth, targetRing, hitMeshes, glowCore };
}

// =========================================================================
// PROJECTILES, PICKUPS, LOOT BEAMS & VFX
// =========================================================================
export function buildArrowModel(tipHex = 0x5de6e0, charged = false): THREE.Group {
  const g = new THREE.Group();
  const V = VOXEL_SIZE;
  const shaft = voxelPart(charged ? 0.72 : 0.55, charged ? 0.72 : 0.55, charged ? 5.6 : 4.6, 0x9b6e3c);
  const tip = voxelPart(charged ? 1.2 : 0.85, charged ? 1.2 : 0.85, charged ? 1.6 : 1.1, tipHex, true);
  tip.position.set(0, 0, (charged ? 3.0 : 2.5) * V);
  const fletch = voxelPart(1.15, 1.15, 1.0, charged ? tipHex : 0xf2efe9, charged);
  fletch.position.set(0, 0, -2.1 * V);
  g.add(shaft, tip, fletch);
  if (charged) {
    const halo = createGlowSprite(tipHex, 0.65, 0.75);
    halo.position.z = 2.8 * V;
    g.add(halo);
  }
  return g;
}

export function buildMagicOrbModel(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const core = voxelPart(2.0, 2.0, 2.0, colorHex, true);
  const inner = voxelPart(1.2, 1.2, 2.4, 0xffffff, true);
  const halo = createGlowSprite(colorHex, 0.88, 0.8);
  g.add(core, inner, halo);
  return g;
}

export function buildEmeraldModel(): THREE.Group {
  const g = new THREE.Group();
  const core = voxelPart(1.5, 2.4, 1.5, 0x22e372, true);
  const highlight = voxelPart(1.75, 1.35, 1.75, 0x86efac, true);
  const halo = createGlowSprite(0x22e372, 0.55, 0.45);
  g.add(core, highlight, halo);
  return g;
}

export function buildXpOrbModel(): THREE.Group {
  const g = new THREE.Group();
  const core = voxelPart(1.0, 1.0, 1.0, 0xd9f99d, true);
  const halo = createGlowSprite(0xa3e635, 0.4, 0.55);
  g.add(core, halo);
  return g;
}

export function buildSoulWispModel(): THREE.Group {
  const g = new THREE.Group();
  const core = voxelPart(1.15, 1.35, 1.15, 0x38e5ff, true);
  const halo = createGlowSprite(0x38e5ff, 0.56, 0.7);
  g.add(core, halo);
  return g;
}

export function buildHealthAppleModel(): THREE.Group {
  const g = new THREE.Group();
  const V = VOXEL_SIZE;
  const body = voxelPart(2.2, 2.1, 2.2, 0xef4444, true);
  const stem = voxelPart(0.5, 0.9, 0.5, 0x5c3a21);
  stem.position.y = 1.3 * V;
  const leaf = voxelPart(1.0, 0.5, 0.6, 0x4ade80, true);
  leaf.position.set(0.6 * V, 1.3 * V, 0);
  const halo = createGlowSprite(0xf87171, 0.62, 0.48);
  g.add(body, stem, leaf, halo);
  return g;
}

export function buildThrownTntModel(): THREE.Group {
  const g = new THREE.Group();
  const V = VOXEL_SIZE;
  const top = voxelPart(4.2, 1.4, 4.2, 0xd6342c, false, true);
  top.position.y = 1.4 * V;
  const mid = voxelPart(4.3, 1.4, 4.3, 0xebe6db, false, true);
  const bot = voxelPart(4.2, 1.4, 4.2, 0xd6342c, false, true);
  bot.position.y = -1.4 * V;
  const fuse = voxelPart(1.0, 1.2, 1.0, 0xfff3a8, true);
  fuse.position.y = 2.6 * V;
  const halo = createGlowSprite(0xff6b1a, 0.85, 0.72);
  halo.position.y = 2.6 * V;
  g.add(top, mid, bot, fuse, halo);
  return g;
}

export function buildLootBeamModel(item: GearItem): THREE.Group {
  const g = new THREE.Group();
  const col = rarityColorHex(item.rarity as Rarity);

  // Glowing ground ring
  const ringGeo = new THREE.RingGeometry(0.28, 0.46, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.position.y = 0.04;
  g.add(ring);

  // Iconic vertical translucent rarity light beam!
  const beamH = item.rarity === 'unique' ? 4.2 : item.rarity === 'rare' ? 3.1 : 2.1;
  const beamGeo = new THREE.CylinderGeometry(0.08, 0.24, beamH, 10, 1, true);
  const beam = new THREE.Mesh(
    beamGeo,
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: item.rarity === 'unique' ? 0.42 : 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  beam.position.y = beamH * 0.5;
  g.add(beam);

  // Spinning voxel crate/crest representing the item
  const icon = new THREE.Group();
  icon.name = 'lootIcon';
  icon.position.y = 0.45;
  if (item.slot === 'weapon') {
    const w = buildWeaponMesh(item.weaponStyle ?? 'broadsword', item.primaryHex, item.secondaryHex, item.glowHex);
    w.scale.setScalar(0.55);
    w.rotation.z = 0.45;
    icon.add(w);
  } else if (item.slot === 'armor') {
    const chest = voxelPart(2.8, 3.0, 1.6, item.primaryHex);
    const trim = voxelPart(3.0, 1.0, 1.75, item.secondaryHex, true);
    trim.position.y = 0.06;
    icon.add(chest, trim);
  } else {
    const b1 = voxelPart(0.5, 3.0, 0.6, item.primaryHex);
    const b2 = voxelPart(0.3, 3.0, 0.3, item.secondaryHex, true);
    b2.position.x = -0.1;
    icon.add(b1, b2);
  }
  const halo = createGlowSprite(col, 0.95, 0.65);
  icon.add(halo);
  g.add(icon);
  return g;
}

export function buildSlashArc(colorHex = 0x7ef9ff, inner = 0.5, outer = 1.65, arcSpan = Math.PI * 0.85): THREE.Mesh {
  // Orient centered around local +Z so rotation.y = heroYaw points directly forward!
  const geo = new THREE.RingGeometry(inner, outer, 20, 1, -arcSpan * 0.5, arcSpan);
  geo.rotateX(-Math.PI / 2);
  // After rotateX(-PI/2), angle 0 is +X; rotateY(-PI/2) puts angle 0 at +Z!
  geo.rotateY(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(geo, mat);
}

export function buildShockwaveRing(colorHex: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(0.68, 1.0, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(geo, mat);
}

export function buildDangerRing(radius: number, colorHex = 0xef4444): THREE.Group {
  const g = new THREE.Group();
  const outerGeo = new THREE.RingGeometry(radius - 0.1, radius, 32);
  outerGeo.rotateX(-Math.PI / 2);
  const outer = new THREE.Mesh(
    outerGeo,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const fillGeo = new THREE.CircleGeometry(radius, 32);
  fillGeo.rotateX(-Math.PI / 2);
  const fill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  fill.name = 'dangerFill';
  fill.scale.setScalar(0.05);
  g.add(outer, fill);
  return g;
}

export function buildLightningBoltMesh(x: number, groundY: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, groundY, z);
  let curX = 0;
  let curZ = 0;
  const segs = 10;
  const height = 10.5;
  for (let i = 0; i < segs; i++) {
    const y0 = (i / segs) * height;
    const nextX = i === segs - 1 ? 0 : (Math.random() - 0.5) * 0.95;
    const nextZ = i === segs - 1 ? 0 : (Math.random() - 0.5) * 0.95;
    const segH = height / segs;
    const seg = new THREE.Mesh(
      sharedBoxGeo,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe0fcff : 0x38e5ff }),
    );
    seg.scale.set(0.18, segH + 0.14, 0.18);
    seg.position.set((curX + nextX) * 0.5, y0 + segH * 0.5, (curZ + nextZ) * 0.5);
    g.add(seg);
    curX = nextX;
    curZ = nextZ;
  }
  const flash = createGlowSprite(0x7ef9ff, 3.2, 0.95);
  flash.position.y = 0.7;
  g.add(flash);
  return g;
}

// =========================================================================
// 8×8×8 BLOCK & 1×1×1 MICRO-VOXEL INSPECTOR GIZMO
// =========================================================================
export interface InspectorGizmo {
  group: THREE.Group;
  blockFrame: THREE.LineSegments;
  blockGhost: THREE.Mesh;
  subGridTicks: THREE.LineSegments;
  voxelCursor: THREE.Mesh;
}

export function buildVoxelInspectorGizmo(): InspectorGizmo {
  const group = new THREE.Group();

  const blockBox = new THREE.BoxGeometry(1.008, 1.008, 1.008);
  const edges = new THREE.EdgesGeometry(blockBox);
  const blockFrame = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92 }),
  );
  blockFrame.position.set(0.5, 0.5, 0.5);
  group.add(blockFrame);

  // Subtle translucent fill shown in Block Builder mode
  const blockGhost = new THREE.Mesh(
    new THREE.BoxGeometry(0.996, 0.996, 0.996),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  blockGhost.position.set(0.5, 0.5, 0.5);
  blockGhost.visible = false;
  group.add(blockGhost);

  const pts: number[] = [];
  const step = 1 / VOXELS_PER_BLOCK;
  for (let i = 1; i < VOXELS_PER_BLOCK; i++) {
    const p = i * step;
    pts.push(p, 1.004, 0, p, 1.004, 1);
    pts.push(0, 1.004, p, 1, 1.004, p);
    pts.push(p, 0, 1.004, p, 1, 1.004);
    pts.push(0, p, 1.004, 1, p, 1.004);
    pts.push(1.004, 0, p, 1.004, 1, p);
    pts.push(1.004, p, 0, 1.004, p, 1);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const subGridTicks = new THREE.LineSegments(
    tickGeo,
    new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.28 }),
  );
  group.add(subGridTicks);

  const vSize = VOXEL_SIZE * 1.06;
  const voxelCursor = new THREE.Mesh(
    new THREE.BoxGeometry(vSize, vSize, vSize),
    new THREE.MeshBasicMaterial({
      color: 0x38e5ff,
      transparent: true,
      opacity: 0.52,
      depthTest: true,
    }),
  );
  const voxelOutline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(vSize, vSize, vSize)),
    new THREE.LineBasicMaterial({ color: 0xb8fbff }),
  );
  voxelCursor.add(voxelOutline);
  group.add(voxelCursor);

  group.visible = false;
  return { group, blockFrame, blockGhost, subGridTicks, voxelCursor };
}
