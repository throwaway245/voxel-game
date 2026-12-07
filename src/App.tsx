import { useEffect, useRef, useState } from 'react';
import { Hud } from './components/Hud';
import { sfx } from './game/audio';
import { VoxelDungeonEngine } from './game/engine';
import { BlockType } from './voxel/blockTemplates';
import { HudSnapshot, InteractionMode, LightingMood } from './voxel/constants';
import { VOXEL } from './voxel/palette';

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  emeralds: 0,
  kills: 0,
  chestsOpened: 0,
  totalChests: 3,
  cratesBroken: 0,
  potionCooldown: 0,
  rollCooldown: 0,
  comboStep: 0,
  hover: null,
  activeVoxelsCount: 0,
  totalTriangles: 0,
  toast: null,
  heroDead: false,
};

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelDungeonEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mode, setMode] = useState<InteractionMode>('adventure');
  const [mood, setMood] = useState<LightingMood>('woods');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [selectedBlock, setSelectedBlock] = useState<BlockType>(BlockType.MOSSY_BRICK);
  const [selectedVoxel, setSelectedVoxel] = useState<number>(VOXEL.STONE_MID);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new VoxelDungeonEngine(el, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global UI hotkeys (G = grid cage, 1/2/3 = mode switcher)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyG') {
        setShowGrid((prev) => {
          const next = !prev;
          engineRef.current?.setShowGridInspector(next);
          return next;
        });
      } else if (e.code === 'Digit1') {
        setMode('adventure');
        engineRef.current?.setMode('adventure');
      } else if (e.code === 'Digit2') {
        setMode('block');
        engineRef.current?.setMode('block');
      } else if (e.code === 'Digit3') {
        setMode('voxel');
        engineRef.current?.setMode('voxel');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleModeChange = (next: InteractionMode) => {
    setMode(next);
    engineRef.current?.setMode(next);
  };

  const handleMoodChange = (next: LightingMood) => {
    setMood(next);
    engineRef.current?.setLightingMood(next);
  };

  const handleToggleGrid = () => {
    setShowGrid((prev) => {
      const next = !prev;
      engineRef.current?.setShowGridInspector(next);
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

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-stone-950">
      {/* Full-bleed Three.js 8×8×8 Micro-Voxel World */}
      <div
        ref={containerRef}
        className={`h-full w-full ${
          mode === 'adventure' ? 'cursor-crosshair' : 'cursor-pointer'
        }`}
      />

      {/* Minecraft Dungeons HUD Overlay */}
      <Hud
        hud={hud}
        mode={mode}
        mood={mood}
        showGrid={showGrid}
        soundEnabled={soundEnabled}
        selectedBlock={selectedBlock}
        selectedVoxel={selectedVoxel}
        onModeChange={handleModeChange}
        onMoodChange={handleMoodChange}
        onToggleGrid={handleToggleGrid}
        onToggleSound={handleToggleSound}
        onSelectBlock={handleSelectBlock}
        onSelectVoxel={handleSelectVoxel}
        onRotateCamera={(dir) => engineRef.current?.rotateCamera(dir)}
        onZoomCamera={(delta) => engineRef.current?.zoomCamera(delta)}
        onResetWorld={() => engineRef.current?.resetDungeon()}
        onRespawn={() => engineRef.current?.respawnHero()}
        onMelee={() => engineRef.current?.performMeleeAttack()}
        onBow={() => engineRef.current?.performBowShot()}
        onRoll={() => engineRef.current?.triggerDodgeRoll()}
        onPotion={() => engineRef.current?.useHealthPotion()}
        onInteract={() => engineRef.current?.triggerChestInteract()}
      />
    </div>
  );
}
