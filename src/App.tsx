import { useCallback, useEffect, useRef, useState } from 'react';
import { Hud } from './components/Hud';
import { sfx } from './game/audio';
import { VoxelDungeonEngine } from './game/engine';
import { createStarterEquipment } from './game/gear';
import { BlockType } from './voxel/blockTemplates';
import {
  BrushSize,
  DifficultyTier,
  HudSnapshot,
  InteractionMode,
  LightingMood,
  StageId,
} from './voxel/constants';
import { VOXEL } from './voxel/palette';

const STARTER_EQ = createStarterEquipment();

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  souls: 35,
  maxSouls: 100,
  level: 1,
  xp: 0,
  xpToNext: 60,
  enchantPoints: 1,
  emeralds: 20,
  tntCount: 3,
  kills: 0,
  totalEnemies: 12,
  aliveEnemies: 12,
  chestsOpened: 0,
  totalChests: 4,
  cratesBroken: 0,
  potionCooldown: 0,
  rollCooldown: 0,
  mushroomCooldown: 0,
  mushroomActive: 0,
  lightningCooldown: 0,
  harvesterCooldown: 0,
  bowCharge: 0,
  comboStep: 0,
  hover: null,
  hoveredEnemy: null,
  boss: null,
  portalUnlocked: false,
  stage: 'woods',
  mood: 'woods',
  difficulty: 'default',
  seed: 1042,
  stageCleared: false,
  equipped: STARTER_EQ,
  inventory: [],
  unseenLootCount: 0,
  blacksmithCost: 25,
  canUndo: false,
  undoCount: 0,
  blockRotation: 0,
  brushSize: 1,
  activeVoxelsCount: 0,
  totalTriangles: 0,
  toast: null,
  heroDead: false,
  heroX: 7.5,
  heroZ: 17.3,
  heroYaw: 0,
  camAzimuth: Math.PI * 0.25,
  minimapVersion: 1,
  minimapBlips: [],
  popups: [],
  prompts: [],
  titleActive: true,
  powerRating: 11,
  damageFlash: 0,
};

const DIFF_ORDER: DifficultyTier[] = ['default', 'adventure', 'apocalypse'];

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelDungeonEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mode, setMode] = useState<InteractionMode>('adventure');
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [showMinimap, setShowMinimap] = useState<boolean>(true);
  const [showInventory, setShowInventory] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [selectedBlock, setSelectedBlock] = useState<BlockType>(BlockType.MOSSY_BRICK);
  const [selectedVoxel, setSelectedVoxel] = useState<number>(VOXEL.STONE_MID);
  const titleActiveRef = useRef<boolean>(true);

  useEffect(() => {
    titleActiveRef.current = hud.titleActive;
  }, [hud.titleActive]);

  useEffect(() => {
    engineRef.current?.setPaused(showInventory);
  }, [showInventory]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new VoxelDungeonEngine(
      el,
      (snapshot) => {
        setHud(snapshot);
      },
      {
        onOpenInventory: () => {
          setShowInventory(true);
          engine.clearUnseenLoot();
        },
        onSelectVoxel: (voxelId) => {
          setSelectedVoxel(voxelId);
        },
      },
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global UI hotkeys: G = Grid, M = Minimap, I = Inventory/Forge, Esc = close modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (titleActiveRef.current) return;
      if (e.code === 'KeyG') {
        setShowGrid((prev) => {
          const next = !prev;
          engineRef.current?.setShowGridInspector(next);
          return next;
        });
      } else if (e.code === 'KeyM') {
        setShowMinimap((prev) => !prev);
      } else if (e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        setShowInventory((prev) => {
          const next = !prev;
          if (next) engineRef.current?.clearUnseenLoot();
          return next;
        });
      } else if (e.code === 'Escape') {
        setShowInventory(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const getMinimapPixels = useCallback(() => {
    return engineRef.current ? engineRef.current.getMinimapPixels() : null;
  }, []);

  const handleStartGame = (initialMode: InteractionMode) => {
    setMode(initialMode);
    setShowGrid(initialMode !== 'adventure');
    engineRef.current?.startGame(initialMode);
  };

  const handleModeChange = (next: InteractionMode) => {
    setMode(next);
    engineRef.current?.setMode(next);
  };

  const handleMoodChange = (next: LightingMood) => {
    engineRef.current?.setLightingMood(next);
  };

  const handleStageChange = (stage: StageId) => {
    engineRef.current?.setStage(stage, false);
  };

  const handleCycleDifficulty = () => {
    const idx = DIFF_ORDER.indexOf(hud.difficulty);
    const next = DIFF_ORDER[(idx + 1) % DIFF_ORDER.length];
    engineRef.current?.setDifficulty(next);
  };

  const handleToggleGrid = () => {
    setShowGrid((prev) => {
      const next = !prev;
      engineRef.current?.setShowGridInspector(next);
      return next;
    });
  };

  const handleToggleInventory = () => {
    setShowInventory((prev) => {
      const next = !prev;
      if (next) engineRef.current?.clearUnseenLoot();
      return next;
    });
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      sfx.enabled = next;
      return next;
    });
  };

  const handleSelectBlock = (block: BlockType) => {
    setSelectedBlock(block);
    engineRef.current?.setSelectedBlockType(block);
  };

  const handleSelectVoxel = (voxelId: number) => {
    setSelectedVoxel(voxelId);
    engineRef.current?.setSelectedVoxelId(voxelId);
  };

  const handleBrushSizeChange = (size: BrushSize) => {
    engineRef.current?.setBrushSize(size);
  };

  const handleAdvanceStage = () => {
    engineRef.current?.advanceNextStage();
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-stone-950">
      {/* Full-bleed Three.js 8×8×8 Micro-Voxel World */}
      <div
        ref={containerRef}
        className={`h-full w-full ${
          hud.titleActive
            ? 'cursor-default'
            : mode === 'adventure'
              ? hud.hoveredEnemy
                ? 'cursor-crosshair'
                : 'cursor-pointer'
              : 'cursor-crosshair'
        }`}
      />

      {/* Minecraft Dungeons Enhanced HUD Overlay */}
      <Hud
        hud={hud}
        mode={mode}
        mood={hud.mood}
        showGrid={showGrid}
        showMinimap={showMinimap}
        showInventory={showInventory}
        soundEnabled={soundEnabled}
        selectedBlock={selectedBlock}
        selectedVoxel={selectedVoxel}
        getMinimapPixels={getMinimapPixels}
        onStartGame={handleStartGame}
        onModeChange={handleModeChange}
        onMoodChange={handleMoodChange}
        onStageChange={handleStageChange}
        onCycleDifficulty={handleCycleDifficulty}
        onRandomizeSeed={() => engineRef.current?.randomizeWorld()}
        onToggleGrid={handleToggleGrid}
        onToggleMinimap={() => setShowMinimap((v) => !v)}
        onToggleInventory={handleToggleInventory}
        onToggleSound={handleToggleSound}
        onSelectBlock={handleSelectBlock}
        onRotateBlock={() => engineRef.current?.rotateSelectedBlock()}
        onSelectVoxel={handleSelectVoxel}
        onBrushSizeChange={handleBrushSizeChange}
        onUndo={() => engineRef.current?.undoEdit()}
        onRotateCamera={(dir) => engineRef.current?.rotateCamera(dir)}
        onZoomCamera={(delta) => engineRef.current?.zoomCamera(delta)}
        onResetWorld={() => engineRef.current?.resetDungeon(false)}
        onRespawn={() => engineRef.current?.respawnHero()}
        onAdvanceStage={handleAdvanceStage}
        onMelee={() => engineRef.current?.performMeleeAttack()}
        onBow={() => engineRef.current?.performBowShot(0)}
        onRoll={() => engineRef.current?.triggerDodgeRoll()}
        onPotion={() => engineRef.current?.useHealthPotion()}
        onArtifactMushroom={() => engineRef.current?.useArtifactMushroom()}
        onArtifactLightning={() => engineRef.current?.useArtifactLightning()}
        onArtifactHarvester={() => engineRef.current?.useArtifactHarvester()}
        onThrowTnt={() => engineRef.current?.throwTnt()}
        onInteract={() => engineRef.current?.triggerInteract()}
        onEquipItem={(uid) => engineRef.current?.equipItem(uid)}
        onSalvageItem={(uid) => engineRef.current?.salvageItem(uid)}
        onEnchantSlot={(slot) => engineRef.current?.enchantEquippedSlot(slot)}
        onForgeRoll={() => engineRef.current?.rollBlacksmithForge()}
        onBuyTnt={() => engineRef.current?.buyTntPack()}
      />
    </div>
  );
}
