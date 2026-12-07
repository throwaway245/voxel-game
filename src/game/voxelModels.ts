import * as THREE from 'three';
import { VOXELS_PER_BLOCK, VOXEL_SIZE } from '../voxel/constants';

const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);

function voxelPart(
  wVoxels: number,
  hVoxels: number,
  dVoxels: number,
  color: number,
  emissive = false,
): THREE.Mesh {
  const mat = emissive
    ? new THREE.MeshBasicMaterial({ color })
    : new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(sharedBoxGeo, mat);
  mesh.scale.set(wVoxels * VOXEL_SIZE, hVoxels * VOXEL_SIZE, dVoxels * VOXEL_SIZE);
  mesh.castShadow = !emissive;
  mesh.receiveShadow = !emissive;
  return mesh;
}

export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  cape: THREE.Group;
  swordPivot: THREE.Group;
}

export function buildHeroModel(): HeroRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const V = VOXEL_SIZE;

  // Left Leg (pivot at hip y = 5V)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-1.05 * V, 5 * V, 0);
  const lPant = voxelPart(2, 3, 2, 0x374666);
  lPant.position.set(0, -1.5 * V, 0);
  const lBoot = voxelPart(2.1, 2, 2.2, 0x4b3322);
  lBoot.position.set(0, -4 * V, 0.1 * V);
  leftLeg.add(lPant, lBoot);
  bodyPivot.add(leftLeg);

  // Right Leg
  const rightLeg = new THREE.Group();
  rightLeg.position.set(1.05 * V, 5 * V, 0);
  const rPant = voxelPart(2, 3, 2, 0x374666);
  rPant.position.set(0, -1.5 * V, 0);
  const rBoot = voxelPart(2.1, 2, 2.2, 0x4b3322);
  rBoot.position.set(0, -4 * V, 0.1 * V);
  rightLeg.add(rPant, rBoot);
  bodyPivot.add(rightLeg);

  // Torso (y = 5V..10V) — Valiant steel-blue adventurer tunic + leather belt & gold buckle
  const torso = voxelPart(4, 5, 2.2, 0x2d6d8f);
  torso.position.set(0, 7.5 * V, 0);
  bodyPivot.add(torso);

  const chestArmor = voxelPart(4.2, 2.2, 2.4, 0x8b95a3);
  chestArmor.position.set(0, 8.7 * V, 0);
  bodyPivot.add(chestArmor);

  const belt = voxelPart(4.2, 1, 2.4, 0x5c3a21);
  belt.position.set(0, 5.7 * V, 0);
  bodyPivot.add(belt);

  const buckle = voxelPart(1.2, 1, 0.4, 0xf7cf47, true);
  buckle.position.set(0, 5.7 * V, 1.25 * V);
  bodyPivot.add(buckle);

  // Flowing Crimson Adventurer Cape (pivots at back shoulder)
  const cape = new THREE.Group();
  cape.position.set(0, 9.5 * V, -1.15 * V);
  const capeMesh = voxelPart(3.8, 5.5, 0.45, 0xb82d35);
  capeMesh.position.set(0, -2.75 * V, -0.25 * V);
  const capeTrim = voxelPart(3.8, 0.7, 0.5, 0xf7cf47);
  capeTrim.position.set(0, -5.2 * V, -0.25 * V);
  cape.add(capeMesh, capeTrim);
  bodyPivot.add(cape);

  // Head (4×4×4 micro-voxels, y = 10V..14V)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 12 * V, 0);
  const head = voxelPart(4, 4, 4, 0xebc09a);
  headGroup.add(head);

  // Tousled chestnut hair cap
  const hairTop = voxelPart(4.3, 1.4, 4.3, 0x56351e);
  hairTop.position.set(0, 1.5 * V, -0.05 * V);
  const hairBack = voxelPart(4.3, 2.6, 1.2, 0x4b2e19);
  hairBack.position.set(0, 0.2 * V, -1.65 * V);
  // Crimson headband
  const headband = voxelPart(4.35, 0.7, 4.35, 0xc7343c);
  headband.position.set(0, 0.85 * V, 0);
  headGroup.add(hairTop, hairBack, headband);

  // Eyes (+Z face)
  const eyeL = voxelPart(0.8, 0.8, 0.2, 0x1d2536);
  eyeL.position.set(-1.0 * V, 0.05 * V, 2.02 * V);
  const eyeR = voxelPart(0.8, 0.8, 0.2, 0x1d2536);
  eyeR.position.set(1.0 * V, 0.05 * V, 2.02 * V);
  headGroup.add(eyeL, eyeR);
  bodyPivot.add(headGroup);

  // Left Arm + Pauldron
  const leftArm = new THREE.Group();
  leftArm.position.set(-2.9 * V, 9.5 * V, 0);
  const lPauldron = voxelPart(2.2, 1.6, 2.4, 0x768190);
  lPauldron.position.set(0, -0.2 * V, 0);
  const lArm = voxelPart(1.8, 4.2, 1.8, 0x2d6d8f);
  lArm.position.set(0, -2.3 * V, 0);
  const lHand = voxelPart(1.8, 1.2, 1.8, 0xebc09a);
  lHand.position.set(0, -4.4 * V, 0);
  leftArm.add(lPauldron, lArm, lHand);
  bodyPivot.add(leftArm);

  // Right Arm + Sword!
  const rightArm = new THREE.Group();
  rightArm.position.set(2.9 * V, 9.5 * V, 0);
  const rPauldron = voxelPart(2.2, 1.6, 2.4, 0x768190);
  rPauldron.position.set(0, -0.2 * V, 0);
  const rArm = voxelPart(1.8, 4.2, 1.8, 0x2d6d8f);
  rArm.position.set(0, -2.3 * V, 0);
  const rHand = voxelPart(1.8, 1.2, 1.8, 0xebc09a);
  rHand.position.set(0, -4.4 * V, 0);
  rightArm.add(rPauldron, rArm, rHand);

  // Hero's Glowing Runed Broadsword (built from sharp micro-voxels!)
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -4.5 * V, 0.6 * V);
  swordPivot.rotation.x = Math.PI * 0.35;

  const pommel = voxelPart(1.1, 1.1, 1.1, 0xf7cf47);
  pommel.position.set(0, -1.2 * V, 0);
  const hilt = voxelPart(0.8, 1.8, 0.8, 0x5c3a21);
  hilt.position.set(0, -0.2 * V, 0);
  const guard = voxelPart(3.0, 0.8, 1.0, 0xdba424);
  guard.position.set(0, 0.9 * V, 0);
  const blade = voxelPart(1.3, 6.2, 0.55, 0x5de6e0);
  blade.position.set(0, 4.4 * V, 0);
  const bladeCore = voxelPart(0.55, 5.6, 0.65, 0xbefdff, true);
  bladeCore.position.set(0, 4.3 * V, 0);
  const bladeTip = voxelPart(0.85, 1.0, 0.55, 0x9cf8f5, true);
  bladeTip.position.set(0, 7.9 * V, 0);

  swordPivot.add(pommel, hilt, guard, blade, bladeCore, bladeTip);
  rightArm.add(swordPivot);
  bodyPivot.add(rightArm);

  return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, cape, swordPivot };
}

export interface EnemyRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  hitMeshes: THREE.Mesh[];
}

export function buildEnemyModel(type: 'zombie' | 'skeleton'): EnemyRig {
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
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-1.0 * V, 5 * V, 0);
    const lLeg = track(voxelPart(1.9, 5, 1.9, 0x3b486b));
    lLeg.position.set(0, -2.5 * V, 0);
    leftLeg.add(lLeg);
    bodyPivot.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(1.0 * V, 5 * V, 0);
    const rLeg = track(voxelPart(1.9, 5, 1.9, 0x3b486b));
    rLeg.position.set(0, -2.5 * V, 0);
    rightLeg.add(rLeg);
    bodyPivot.add(rightLeg);

    const torso = track(voxelPart(4, 5, 2.1, 0x3a7a63));
    torso.position.set(0, 7.5 * V, 0);
    const mossPatch = track(voxelPart(2.2, 2.2, 2.3, 0x5c8b34));
    mossPatch.position.set(-0.9 * V, 8.2 * V, 0.05 * V);
    bodyPivot.add(torso, mossPatch);

    const head = track(voxelPart(4, 4, 4, 0x5e8a48));
    head.position.set(0, 12 * V, 0);
    const eyeL = voxelPart(0.9, 0.7, 0.2, 0x1a2618);
    eyeL.position.set(-1.0 * V, 12.1 * V, 2.02 * V);
    const eyeR = voxelPart(0.9, 0.7, 0.2, 0x1a2618);
    eyeR.position.set(1.0 * V, 12.1 * V, 2.02 * V);
    bodyPivot.add(head, eyeL, eyeR);

    // Classic outstretched zombie arms
    const leftArm = new THREE.Group();
    leftArm.position.set(-2.8 * V, 9.2 * V, 0);
    leftArm.rotation.x = -Math.PI * 0.44;
    const lArm = track(voxelPart(1.7, 4.8, 1.7, 0x5e8a48));
    lArm.position.set(0, -2.2 * V, 0);
    leftArm.add(lArm);
    bodyPivot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(2.8 * V, 9.2 * V, 0);
    rightArm.rotation.x = -Math.PI * 0.44;
    const rArm = track(voxelPart(1.7, 4.8, 1.7, 0x5e8a48));
    rArm.position.set(0, -2.2 * V, 0);
    rightArm.add(rArm);
    bodyPivot.add(rightArm);

    const { bg, fill } = createHealthBar(16 * V);
    root.add(bg, fill);

    return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, hpBarBg: bg, hpBarFill: fill, hitMeshes };
  } else {
    // Skeleton Bone Archer
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-1.0 * V, 5 * V, 0);
    const lBone = track(voxelPart(1.1, 5, 1.1, 0xd9d5c9));
    lBone.position.set(0, -2.5 * V, 0);
    leftLeg.add(lBone);
    bodyPivot.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(1.0 * V, 5 * V, 0);
    const rBone = track(voxelPart(1.1, 5, 1.1, 0xd9d5c9));
    rBone.position.set(0, -2.5 * V, 0);
    rightLeg.add(rBone);
    bodyPivot.add(rightLeg);

    // Spine + Ribcage
    const spine = track(voxelPart(1.2, 5, 1.2, 0xc7c2b6));
    spine.position.set(0, 7.5 * V, 0);
    const rib1 = track(voxelPart(3.4, 0.8, 1.8, 0xe3dfd3));
    rib1.position.set(0, 8.9 * V, 0);
    const rib2 = track(voxelPart(3.2, 0.8, 1.7, 0xd9d5c9));
    rib2.position.set(0, 7.5 * V, 0);
    const pelvis = track(voxelPart(3.2, 0.9, 1.6, 0xc7c2b6));
    pelvis.position.set(0, 5.6 * V, 0);
    bodyPivot.add(spine, rib1, rib2, pelvis);

    // Skull
    const skull = track(voxelPart(3.8, 3.8, 3.8, 0xe8e4d8));
    skull.position.set(0, 12 * V, 0);
    const sEyeL = voxelPart(0.95, 0.95, 0.25, 0x19181c);
    sEyeL.position.set(-0.95 * V, 12.1 * V, 1.92 * V);
    const sEyeR = voxelPart(0.95, 0.95, 0.25, 0x19181c);
    sEyeR.position.set(0.95 * V, 12.1 * V, 1.92 * V);
    const glowPupilL = voxelPart(0.35, 0.35, 0.3, 0xff4b4b, true);
    glowPupilL.position.set(-0.95 * V, 12.1 * V, 1.98 * V);
    const glowPupilR = voxelPart(0.35, 0.35, 0.3, 0xff4b4b, true);
    glowPupilR.position.set(0.95 * V, 12.1 * V, 1.98 * V);
    bodyPivot.add(skull, sEyeL, sEyeR, glowPupilL, glowPupilR);

    const leftArm = new THREE.Group();
    leftArm.position.set(-2.3 * V, 9.2 * V, 0);
    leftArm.rotation.x = -Math.PI * 0.4;
    const lArm = track(voxelPart(1.0, 4.6, 1.0, 0xd9d5c9));
    lArm.position.set(0, -2.1 * V, 0);
    leftArm.add(lArm);
    bodyPivot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(2.3 * V, 9.2 * V, 0);
    rightArm.rotation.x = -Math.PI * 0.45;
    const rArm = track(voxelPart(1.0, 4.6, 1.0, 0xd9d5c9));
    rArm.position.set(0, -2.1 * V, 0);
    // Wooden Voxel Bow held in hand
    const bowMid = voxelPart(0.6, 3.4, 0.7, 0x7a522a);
    bowMid.position.set(0, -4.4 * V, 1.2 * V);
    const bowTop = voxelPart(0.6, 1.4, 0.7, 0x9b6e3c);
    bowTop.position.set(0, -2.4 * V, 0.5 * V);
    const bowBot = voxelPart(0.6, 1.4, 0.7, 0x9b6e3c);
    bowBot.position.set(0, -6.4 * V, 0.5 * V);
    rightArm.add(rArm, bowMid, bowTop, bowBot);
    bodyPivot.add(rightArm);

    const { bg, fill } = createHealthBar(16 * V);
    root.add(bg, fill);

    return { root, bodyPivot, leftLeg, rightLeg, leftArm, rightArm, hpBarBg: bg, hpBarFill: fill, hitMeshes };
  }
}

function createHealthBar(yPos: number): { bg: THREE.Mesh; fill: THREE.Mesh } {
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x181515, side: THREE.DoubleSide }),
  );
  bg.position.set(0, yPos, 0);
  bg.visible = false;

  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.69, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xe63946, side: THREE.DoubleSide }),
  );
  fill.position.set(0, yPos, 0.005);
  fill.visible = false;
  return { bg, fill };
}

export function buildArrowModel(isEnemy = false): THREE.Group {
  const g = new THREE.Group();
  const V = VOXEL_SIZE;
  const shaft = voxelPart(0.55, 0.55, 4.6, 0x9b6e3c);
  const tip = voxelPart(0.85, 0.85, 1.1, isEnemy ? 0xff5a5a : 0x5de6e0, true);
  tip.position.set(0, 0, 2.5 * V);
  const fletch = voxelPart(1.1, 1.1, 1.0, 0xf2efe9);
  fletch.position.set(0, 0, -2.1 * V);
  g.add(shaft, tip, fletch);
  return g;
}

export function buildEmeraldModel(): THREE.Group {
  const g = new THREE.Group();
  const V = VOXEL_SIZE;
  const core = voxelPart(1.5, 2.4, 1.5, 0x22e372, true);
  const highlight = voxelPart(1.7, 1.4, 1.7, 0x6dffaa, true);
  g.add(core, highlight);
  g.position.y = 2 * V;
  return g;
}

export function buildSlashArc(): THREE.Mesh {
  const geo = new THREE.RingGeometry(0.45, 1.48, 16, 1, -Math.PI * 0.42, Math.PI * 0.84);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x7ef9ff,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

export interface InspectorGizmo {
  group: THREE.Group;
  blockFrame: THREE.LineSegments;
  subGridTicks: THREE.LineSegments;
  voxelCursor: THREE.Mesh;
}

/**
 * Creates the signature 8×8×8 Block & 1×1×1 Micro-Voxel 3D Inspector Gizmo:
 * - Outer 1×1×1 golden wireframe cage representing 1 full Block (8×8×8 voxels)
 * - 8-division scale ruler grid lines on the top/bottom faces showing 8 voxels per block edge!
 * - Inner 0.125×0.125×0.125 cyan micro-voxel highlight box snapping to the exact hovered voxel!
 */
export function buildVoxelInspectorGizmo(): InspectorGizmo {
  const group = new THREE.Group();

  // 1. Outer 1×1×1 Block cage (slightly expanded to avoid z-fighting)
  const blockBox = new THREE.BoxGeometry(1.006, 1.006, 1.006);
  const edges = new THREE.EdgesGeometry(blockBox);
  const blockFrame = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92 }),
  );
  blockFrame.position.set(0.5, 0.5, 0.5);
  group.add(blockFrame);

  // 2. 8×8 subdivision ruler grid on bottom (y=0.004) and top (y=1.004) so users literally count 8 voxels per block!
  const pts: number[] = [];
  const step = 1 / VOXELS_PER_BLOCK;
  for (let i = 1; i < VOXELS_PER_BLOCK; i++) {
    const p = i * step;
    // Top face 8×8 grid
    pts.push(p, 1.004, 0, p, 1.004, 1);
    pts.push(0, 1.004, p, 1, 1.004, p);
    // Front (+Z) face vertical 8-ticks
    pts.push(p, 0, 1.004, p, 1, 1.004);
    pts.push(0, p, 1.004, 1, p, 1.004);
    // Right (+X) face 8-ticks
    pts.push(1.004, 0, p, 1.004, 1, p);
    pts.push(1.004, p, 0, 1.004, p, 1);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const subGridTicks = new THREE.LineSegments(
    tickGeo,
    new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.3 }),
  );
  group.add(subGridTicks);

  // 3. Exact 1×1×1 Micro-Voxel cursor (0.125³)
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
  return { group, blockFrame, subGridTicks, voxelCursor };
}
