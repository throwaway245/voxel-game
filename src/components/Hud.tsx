import React, { useState } from 'react';
import {
  Backpack,
  Bomb,
  Box,
  Compass,
  Crosshair,
  Crown,
  Dices,
  Flame,
  Grid3x3,
  Heart,
  HelpCircle,
  Map as MapIcon,
  Moon,
  Pickaxe,
  Play,
  RotateCcw,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Sword,
  Undo2,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BlockType, BUILDER_BLOCK_CATALOG } from '../voxel/blockTemplates';
import {
  BrushSize,
  DIFFICULTY_META,
  DifficultyTier,
  GearSlot,
  HudSnapshot,
  InteractionMode,
  LightingMood,
  STAGE_LIST,
  StageId,
} from '../voxel/constants';
import { MICRO_SCULPT_SWATCHES, PALETTE } from '../voxel/palette';
import { InventoryModal } from './InventoryModal';
import { Minimap } from './Minimap';

interface HudProps {
  hud: HudSnapshot;
  mode: InteractionMode;
  mood: LightingMood;
  showGrid: boolean;
  showMinimap: boolean;
  showInventory: boolean;
  soundEnabled: boolean;
  selectedBlock: BlockType;
  selectedVoxel: number;
  getMinimapPixels: () => Uint8ClampedArray | null;
  onStartGame: (initialMode: InteractionMode) => void;
  onModeChange: (mode: InteractionMode) => void;
  onMoodChange: (mood: LightingMood) => void;
  onStageChange: (stage: StageId) => void;
  onCycleDifficulty: () => void;
  onRandomizeSeed: () => void;
  onToggleGrid: () => void;
  onToggleMinimap: () => void;
  onToggleInventory: () => void;
  onToggleSound: () => void;
  onSelectBlock: (block: BlockType) => void;
  onRotateBlock: () => void;
  onSelectVoxel: (voxelId: number) => void;
  onBrushSizeChange: (size: BrushSize) => void;
  onUndo: () => void;
  onRotateCamera: (dir: number) => void;
  onZoomCamera: (delta: number) => void;
  onResetWorld: () => void;
  onRespawn: () => void;
  onAdvanceStage: () => void;
  onMelee: () => void;
  onBow: () => void;
  onRoll: () => void;
  onPotion: () => void;
  onArtifactMushroom: () => void;
  onArtifactLightning: () => void;
  onArtifactHarvester: () => void;
  onThrowTnt: () => void;
  onInteract: () => void;
  onEquipItem: (uid: string) => void;
  onSalvageItem: (uid: string) => void;
  onEnchantSlot: (slot: GearSlot) => void;
  onForgeRoll: () => void;
  onBuyTnt: () => void;
}

const ROT_LABELS = ['N', 'E', 'S', 'W'];

export const Hud: React.FC<HudProps> = ({
  hud,
  mode,
  mood,
  showGrid,
  showMinimap,
  showInventory,
  soundEnabled,
  selectedBlock,
  selectedVoxel,
  getMinimapPixels,
  onStartGame,
  onModeChange,
  onMoodChange,
  onStageChange,
  onCycleDifficulty,
  onRandomizeSeed,
  onToggleGrid,
  onToggleMinimap,
  onToggleInventory,
  onToggleSound,
  onSelectBlock,
  onRotateBlock,
  onSelectVoxel,
  onBrushSizeChange,
  onUndo,
  onRotateCamera,
  onZoomCamera,
  onResetWorld,
  onRespawn,
  onAdvanceStage,
  onMelee,
  onBow,
  onRoll,
  onPotion,
  onArtifactMushroom,
  onArtifactLightning,
  onArtifactHarvester,
  onThrowTnt,
  onInteract,
  onEquipItem,
  onSalvageItem,
  onEnchantSlot,
  onForgeRoll,
  onBuyTnt,
}) => {
  const [showHelp, setShowHelp] = useState(false);
  const [blockCat, setBlockCat] = useState<'all' | 'terrain' | 'dungeon' | 'prop'>('all');

  const hpPercent = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const soulPercent = Math.max(0, Math.min(100, (hud.souls / Math.max(1, hud.maxSouls)) * 100));
  const xpPercent = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const isLowHp = !hud.heroDead && hpPercent <= 28;
  const hoverMat = hud.hover ? PALETTE[hud.hover.voxelId] : null;
  const stageMeta = STAGE_LIST.find((s) => s.id === hud.stage) ?? STAGE_LIST[0];
  const diffMeta = DIFFICULTY_META[hud.difficulty as DifficultyTier];
  const gearBadge = hud.unseenLootCount + hud.enchantPoints;

  const filteredBlocks =
    blockCat === 'all'
      ? BUILDER_BLOCK_CATALOG
      : BUILDER_BLOCK_CATALOG.filter((b) => b.category === blockCat);

  const showBossBanner =
    !hud.titleActive &&
    mode === 'adventure' &&
    hud.boss &&
    (hud.boss.hp < hud.boss.maxHp || hud.hoveredEnemy?.isBoss);

  const nextStageIdx = STAGE_LIST.findIndex((s) => s.id === hud.stage);
  const nextStageLabel =
    nextStageIdx < STAGE_LIST.length - 1
      ? `Enter ${STAGE_LIST[nextStageIdx + 1].shortName}`
      : hud.difficulty === 'default'
        ? 'Adventure Tier →'
        : 'Apocalypse Tier →';

  return (
    <>
      {/* ==================== LOW HP / HIT DAMAGE VIGNETTE ==================== */}
      {(isLowHp || hud.damageFlash > 0.02) && !hud.titleActive && (
        <div
          className={`pointer-events-none fixed inset-0 z-[5] ${isLowHp ? 'animate-danger-vignette' : ''}`}
          style={{
            background:
              'radial-gradient(circle at center, rgba(0,0,0,0) 52%, rgba(185,28,28,0.62) 100%)',
            opacity: Math.max(isLowHp ? 0.48 : 0, hud.damageFlash * 0.78),
          }}
        />
      )}

      {/* ==================== SCREEN-SPACE FLOATING DAMAGE POPUPS ==================== */}
      {!hud.titleActive && (
        <div className="pointer-events-none fixed inset-0 z-[8] overflow-hidden">
          {hud.popups.map((p) => (
            <div
              key={p.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center leading-none"
              style={{
                left: `${p.screenX}px`,
                top: `${p.screenY}px`,
                opacity: p.opacity,
                transform: `translate(-50%, -50%) scale(${p.scale})`,
                color: p.color,
                textShadow: '0 2px 6px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)',
              }}
            >
              <div className={`${p.isCrit ? 'font-dungeon text-lg font-black' : 'font-mono-tech text-sm font-extrabold'}`}>
                {p.text}
              </div>
              {p.sub && (
                <div className="font-mono-tech text-[9px] font-bold tracking-wider text-amber-200">
                  {p.sub}
                </div>
              )}
            </div>
          ))}

          {/* Diegetic Floating [E] Interaction Prompts */}
          {hud.prompts.map((pr) => (
            <button
              key={pr.id}
              onClick={onInteract}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border border-white/25 bg-stone-950/85 px-2.5 py-1 text-[11px] font-semibold text-stone-100 shadow-xl backdrop-blur-sm transition hover:scale-105"
              style={{
                left: `${pr.screenX}px`,
                top: `${pr.screenY}px`,
                borderColor: pr.accent,
              }}
            >
              <span
                className="font-mono-tech mr-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded px-1 text-[9px] font-extrabold text-stone-950"
                style={{ backgroundColor: pr.accent }}
              >
                {pr.keyLabel}
              </span>
              {pr.label}
            </button>
          ))}
        </div>
      )}

      {/* ==================== SLEEK LIVE-ORBIT TITLE OVERLAY ==================== */}
      {hud.titleActive && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between bg-gradient-to-b from-black/45 via-transparent to-black/65 px-4 py-8 sm:py-12">
          <div className="animate-subtle-float flex flex-col items-center text-center">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-stone-950/75 px-3.5 py-1 text-[11px] font-semibold tracking-widest text-amber-300 backdrop-blur-md">
              <Box className="h-3.5 w-3.5" />
              <span>TRUE 8×8×8 MICRO-VOXEL ARPG</span>
            </div>
            <h1
              className="font-dungeon text-4xl font-black tracking-[0.12em] text-amber-100 sm:text-6xl"
              style={{
                textShadow:
                  '0 6px 28px rgba(0,0,0,0.85), 0 2px 0 rgba(146,64,14,0.9), 0 0 40px rgba(251,191,36,0.28)',
              }}
            >
              VOXEL DUNGEONS
            </h1>
            <p className="mt-2 max-w-md text-xs font-medium text-stone-200/90 drop-shadow sm:text-sm">
              3 sculpted dungeon realms • Destructible TNT craters • Boss raids, Soul artifacts, 3D loot & live 1×1×1 micro-voxel sculpting.
            </p>
          </div>

          <div className="pointer-events-auto flex flex-col items-center gap-3.5">
            {/* Live Diorama Preview Switcher */}
            <div className="dungeon-panel flex items-center gap-1 rounded-full p-1">
              {STAGE_LIST.map((st) => (
                <button
                  key={st.id}
                  onClick={() => onStageChange(st.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    hud.stage === st.id
                      ? 'bg-amber-500/30 text-amber-100 ring-1 ring-amber-400/60'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {st.shortName}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => onStartGame('adventure')}
                className="dungeon-btn-gold flex items-center gap-2 rounded-2xl px-8 py-3.5 font-dungeon text-base font-black tracking-wider text-stone-950 transition active:scale-95"
              >
                <Play className="h-5 w-5 fill-stone-950" />
                PLAY DUNGEON
              </button>
              <button
                onClick={() => onStartGame('block')}
                className="dungeon-panel flex items-center gap-1.5 rounded-2xl border-emerald-400/45 px-4 py-3.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-950/60 active:scale-95"
              >
                <Box className="h-4 w-4" />
                8×8×8 Builder
              </button>
              <button
                onClick={() => onStartGame('voxel')}
                className="dungeon-panel flex items-center gap-1.5 rounded-2xl border-cyan-400/45 px-4 py-3.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-950/60 active:scale-95"
              >
                <Pickaxe className="h-4 w-4" />
                1×1×1 Sculpt
              </button>
            </div>

            <div className="font-mono-tech text-[10px] text-stone-300/75 drop-shadow">
              Press ENTER or SPACE to enter {stageMeta.name}
            </div>
          </div>
        </div>
      )}

      {/* ==================== ACTIVE GAMEPLAY HUD ==================== */}
      {!hud.titleActive && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-3.5">
          {/* ==================== TOP BAR ==================== */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            {/* Top-Left: Brand + Stage Switcher + Lighting + Seed */}
            <div className="pointer-events-auto flex flex-col gap-1.5">
              <div className="dungeon-panel flex items-center gap-2.5 rounded-xl px-3 py-1.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-700 shadow-inner">
                  <Box className="h-4 w-4 text-amber-100" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h1 className="font-dungeon text-xs font-extrabold tracking-wider text-amber-100 sm:text-sm">
                      VOXEL DUNGEONS
                    </h1>
                    <button
                      onClick={onCycleDifficulty}
                      className="font-mono-tech rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase transition hover:brightness-125"
                      style={{
                        color: diffMeta.color,
                        borderColor: `${diffMeta.color}66`,
                        backgroundColor: `${diffMeta.color}18`,
                      }}
                      title="Click to cycle difficulty tier (Default / Adventure / Apocalypse)"
                    >
                      {diffMeta.label}
                    </button>
                  </div>
                  <div className="font-mono-tech flex items-center gap-1.5 text-[9px] text-stone-400">
                    <span>{(hud.activeVoxelsCount / 1000).toFixed(0)}k vox</span>
                    <span>•</span>
                    <span>{(hud.totalTriangles / 1000).toFixed(1)}k tris</span>
                    <span>•</span>
                    <span className="text-amber-300/90">8³ / blk</span>
                  </div>
                </div>
              </div>

              {/* Stage Selector + Lighting + Utility Strip */}
              <div className="flex flex-wrap items-center gap-1">
                <div className="dungeon-panel flex items-center gap-0.5 rounded-lg p-0.5">
                  {STAGE_LIST.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => onStageChange(st.id)}
                      className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                        hud.stage === st.id
                          ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50'
                          : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                      }`}
                      title={st.name}
                    >
                      {st.shortName}
                    </button>
                  ))}
                </div>

                <div className="dungeon-panel flex items-center gap-0.5 rounded-lg p-0.5">
                  <button
                    onClick={() => onMoodChange('woods')}
                    className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                      mood === 'woods'
                        ? 'bg-amber-500/30 text-amber-200'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                    title="Golden Hour Lighting"
                  >
                    <Sun className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onMoodChange('swamp')}
                    className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                      mood === 'swamp'
                        ? 'bg-orange-500/30 text-orange-200'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                    title="Twilight Swamp Lighting"
                  >
                    <Flame className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onMoodChange('crypt')}
                    className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                      mood === 'crypt'
                        ? 'bg-cyan-500/30 text-cyan-200'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                    title="Torchlit Crypt Night"
                  >
                    <Moon className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  onClick={onRandomizeSeed}
                  className="dungeon-panel flex h-7 w-7 items-center justify-center rounded-lg text-stone-300 transition hover:text-amber-200"
                  title={`New Random Seed (current #${hud.seed})`}
                >
                  <Dices className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={onToggleSound}
                  className="dungeon-panel flex h-7 w-7 items-center justify-center rounded-lg text-stone-300 transition hover:text-amber-200"
                  title={soundEnabled ? 'Mute Audio' : 'Enable Audio'}
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-stone-500" />
                  )}
                </button>
                <button
                  onClick={onResetWorld}
                  className="dungeon-panel flex h-7 w-7 items-center justify-center rounded-lg text-stone-300 transition hover:text-amber-200"
                  title="Rebuild Current Stage"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Top-Center: Boss Bar / Objective / Hovered Enemy / Voxel Inspector / Toast */}
            <div className="flex flex-1 flex-col items-center gap-1.5 px-2">
              {/* Epic Boss Health Bar when engaged! */}
              {showBossBanner && hud.boss && (
                <div className="dungeon-panel-strong w-full max-w-md rounded-xl border-red-500/55 px-3.5 py-2">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <Skull className="h-4 w-4 text-rose-400" />
                      <span className="font-dungeon font-extrabold tracking-wider text-amber-100">
                        {hud.boss.name}
                      </span>
                      {hud.boss.enraged && (
                        <span className="rounded bg-red-600/80 px-1.5 py-0.5 text-[8px] font-bold uppercase text-white">
                          ENRAGED
                        </span>
                      )}
                    </div>
                    <span className="font-mono-tech text-[10px] font-bold text-rose-200">
                      {hud.boss.hp} / {hud.boss.maxHp}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-amber-400/35 bg-stone-950">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hud.boss.enraged
                          ? 'bg-gradient-to-r from-red-700 via-orange-500 to-amber-400'
                          : 'bg-gradient-to-r from-red-800 via-rose-500 to-red-400'
                      }`}
                      style={{ width: `${Math.max(2, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Compact Objective Pill when Boss bar isn't expanded */}
              {!showBossBanner && mode === 'adventure' && (
                <div className="dungeon-panel flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px]">
                  {hud.portalUnlocked ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                      <span className="font-semibold text-purple-200">
                        Portal Open! Step in or
                      </span>
                      <button
                        onClick={onAdvanceStage}
                        className="pointer-events-auto rounded-full bg-purple-600 px-2 py-0.5 text-[10px] font-bold text-white transition hover:bg-purple-500"
                      >
                        {nextStageLabel}
                      </button>
                    </>
                  ) : (
                    <>
                      <Crown className="h-3.5 w-3.5 text-amber-400" />
                      <span className="text-stone-200">
                        Defeat <strong className="text-amber-200">{stageMeta.bossName}</strong>
                      </span>
                      <span className="text-stone-500">•</span>
                      <span className="font-mono-tech text-[10px] text-stone-400">
                        {hud.aliveEnemies} foes left
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Hovered non-boss enemy nameplate */}
              {mode === 'adventure' && hud.hoveredEnemy && !hud.hoveredEnemy.isBoss && (
                <div className="dungeon-panel font-mono-tech flex items-center gap-2 rounded-full border-rose-500/45 px-3 py-0.5 text-[10px] text-rose-100">
                  <span className="font-bold">{hud.hoveredEnemy.name}</span>
                  <span className="text-rose-300">
                    {hud.hoveredEnemy.hp}/{hud.hoveredEnemy.maxHp}
                  </span>
                </div>
              )}

              {/* Live 8×8×8 Micro-Voxel Coordinate Inspector */}
              {(showGrid || mode !== 'adventure') && hud.hover && hoverMat && (
                <div className="dungeon-panel font-mono-tech flex items-center gap-2 rounded-full px-3 py-1 text-[10px] text-stone-200">
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-white/40"
                    style={{ backgroundColor: `#${hoverMat.hex.toString(16).padStart(6, '0')}` }}
                  />
                  <span className="text-amber-300">
                    Blk ({hud.hover.bx},{hud.hover.by},{hud.hover.bz})
                  </span>
                  <span className="text-stone-500">|</span>
                  <span className="text-cyan-300">
                    Vox [{hud.hover.lx},{hud.hover.ly},{hud.hover.lz}]/8
                  </span>
                  <span className="hidden text-stone-500 sm:inline">|</span>
                  <span className="hidden text-stone-300 sm:inline">{hoverMat.name}</span>
                </div>
              )}

              {/* Toast Feedback */}
              {hud.toast && (
                <div className="dungeon-panel animate-pulse-glow rounded-full border-amber-400/50 px-3.5 py-1 text-[11px] font-medium text-amber-100">
                  {hud.toast}
                </div>
              )}
            </div>

            {/* Top-Right: Mode Switcher + Gear/Forge + Grid + Minimap + Camera */}
            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              <div className="dungeon-panel flex items-center gap-1 rounded-xl p-1">
                <button
                  onClick={() => onModeChange('adventure')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    mode === 'adventure'
                      ? 'bg-gradient-to-b from-amber-500/35 to-amber-700/30 text-amber-100 ring-1 ring-amber-400/60'
                      : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                  }`}
                >
                  <Sword className="h-3.5 w-3.5" />
                  <span>Play</span>
                </button>
                <button
                  onClick={() => onModeChange('block')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    mode === 'block'
                      ? 'bg-gradient-to-b from-emerald-500/35 to-emerald-700/30 text-emerald-100 ring-1 ring-emerald-400/60'
                      : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>Blocks</span>
                </button>
                <button
                  onClick={() => onModeChange('voxel')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    mode === 'voxel'
                      ? 'bg-gradient-to-b from-cyan-500/35 to-cyan-700/30 text-cyan-100 ring-1 ring-cyan-400/60'
                      : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                  }`}
                >
                  <Pickaxe className="h-3.5 w-3.5" />
                  <span>Sculpt</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={onToggleInventory}
                  className="dungeon-panel relative flex h-7 items-center gap-1 rounded-lg border-amber-400/45 px-2 text-[10px] font-bold text-amber-200 transition hover:bg-amber-500/20"
                  title="Gear, Enchanting & Blacksmith Forge (I)"
                >
                  <Backpack className="h-3.5 w-3.5" />
                  <span>Gear</span>
                  <kbd className="font-mono-tech rounded bg-black/45 px-1 text-[8px] text-stone-400">
                    I
                  </kbd>
                  {gearBadge > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-black text-stone-950 shadow">
                      {gearBadge}
                    </span>
                  )}
                </button>

                <button
                  onClick={onToggleGrid}
                  className={`dungeon-panel flex h-7 w-7 items-center justify-center rounded-lg transition ${
                    showGrid ? 'border-amber-400/60 text-amber-200' : 'text-stone-400 hover:text-stone-200'
                  }`}
                  title="Toggle 8×8×8 Micro-Voxel Grid Cage (G)"
                >
                  <Grid3x3 className="h-3.5 w-3.5" />
                </button>

                <button
                  onClick={onToggleMinimap}
                  className={`dungeon-panel flex h-7 w-7 items-center justify-center rounded-lg transition ${
                    showMinimap ? 'border-amber-400/60 text-amber-200' : 'text-stone-400 hover:text-stone-200'
                  }`}
                  title="Toggle Tactical Minimap (M)"
                >
                  <MapIcon className="h-3.5 w-3.5" />
                </button>

                <div className="dungeon-panel flex items-center rounded-lg p-0.5">
                  <button
                    onClick={() => onRotateCamera(-1)}
                    className="flex h-6 w-6 items-center justify-center rounded text-stone-300 hover:bg-white/10 hover:text-amber-200"
                    title="Rotate Left (Q)"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => onRotateCamera(1)}
                    className="flex h-6 w-6 items-center justify-center rounded text-stone-300 hover:bg-white/10 hover:text-amber-200"
                    title="Rotate Right (E / ])"
                  >
                    <RotateCw className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => onZoomCamera(-2.8)}
                    className="flex h-6 w-6 items-center justify-center rounded text-stone-300 hover:bg-white/10 hover:text-amber-200"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => onZoomCamera(2.8)}
                    className="flex h-6 w-6 items-center justify-center rounded text-stone-300 hover:bg-white/10 hover:text-amber-200"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-3 w-3" />
                  </button>
                </div>

                <button
                  onClick={() => setShowHelp((v) => !v)}
                  className={`dungeon-panel flex h-7 w-7 items-center justify-center rounded-lg transition ${
                    showHelp ? 'border-amber-400/70 text-amber-200' : 'text-stone-300 hover:text-amber-200'
                  }`}
                  title="Controls Guide"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* ==================== HELP POPOVER ==================== */}
          {showHelp && (
            <div className="pointer-events-auto fixed right-3.5 top-24 z-30 w-80">
              <div className="dungeon-panel-strong rounded-xl p-4 text-xs text-stone-300">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-dungeon text-sm font-bold text-amber-200">
                    DUNGEON CONTROLS
                  </span>
                  <button
                    onClick={() => setShowHelp(false)}
                    className="text-stone-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-stone-400">Move Hero</span>
                    <span className="font-mono-tech text-stone-100">WASD / Click Ground</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Melee 3-Hit Combo</span>
                    <span className="font-mono-tech text-stone-100">Click Mob • Shift+LMB • J</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Bow / Power Shot</span>
                    <span className="font-mono-tech text-stone-100">Tap / Hold Right-Click</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">3 Artifacts</span>
                    <span className="font-mono-tech text-cyan-200">1 Mushroom • 2 Bolt • 3 Nova</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Throw Crater TNT</span>
                    <span className="font-mono-tech text-orange-300">B</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Dodge Roll / Potion</span>
                    <span className="font-mono-tech text-stone-100">Space • H</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Loot / Chest / Portal</span>
                    <span className="font-mono-tech text-amber-200">E / F or Click</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Gear & Forge / Map</span>
                    <span className="font-mono-tech text-stone-100">I • M • G (Grid)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Orbit / Zoom Camera</span>
                    <span className="font-mono-tech text-stone-100">Q / ] • Alt+Drag • Scroll</span>
                  </div>
                  <div className="mt-2 border-t border-white/10 pt-2 text-[10px] leading-relaxed text-amber-200/90">
                    <strong>Builder / Sculpt:</strong> Press <strong>R</strong> to rotate stairs/bridges,{' '}
                    <strong>Alt+Click</strong> to pick voxel color, and <strong>Ctrl+Z</strong> to undo!
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== BOTTOM CORNER MINIMAP ==================== */}
          {showMinimap && (
            <div className="fixed bottom-3.5 right-3.5 z-10 hidden md:block">
              <Minimap
                heroX={hud.heroX}
                heroZ={hud.heroZ}
                heroYaw={hud.heroYaw}
                camAzimuth={hud.camAzimuth}
                blips={hud.minimapBlips}
                minimapVersion={hud.minimapVersion}
                getPixels={getMinimapPixels}
                stageLabel={stageMeta.shortName}
              />
            </div>
          )}

          {/* ==================== HERO DEFEATED OVERLAY ==================== */}
          {hud.heroDead && (
            <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-black/52 backdrop-blur-[2px]">
              <div className="dungeon-panel-strong flex flex-col items-center gap-4 rounded-2xl border-red-500/60 px-8 py-6 text-center">
                <Shield className="h-11 w-11 text-red-400" />
                <div>
                  <h2 className="font-dungeon text-2xl font-black text-red-200">
                    YOU FELL IN BATTLE
                  </h2>
                  <p className="mt-1 text-xs text-stone-400">
                    Level <span className="font-semibold text-amber-200">{hud.level}</span> •
                    Emeralds:{' '}
                    <span className="font-semibold text-emerald-400">{hud.emeralds}</span> • Slain:{' '}
                    <span className="font-semibold text-rose-300">{hud.kills}</span>
                  </p>
                </div>
                <button
                  onClick={onRespawn}
                  className="dungeon-btn-gold rounded-xl px-6 py-2.5 text-sm font-extrabold text-stone-950 transition active:scale-95"
                >
                  Respawn at Campfire (R)
                </button>
              </div>
            </div>
          )}

          {/* ==================== GEAR & BLACKSMITH MODAL ==================== */}
          {showInventory && (
            <InventoryModal
              hud={hud}
              onClose={onToggleInventory}
              onEquip={onEquipItem}
              onSalvage={onSalvageItem}
              onEnchantSlot={onEnchantSlot}
              onForgeRoll={onForgeRoll}
              onBuyTnt={onBuyTnt}
            />
          )}

          {/* ==================== BOTTOM ACTION BAR ==================== */}
          <div className="flex flex-col items-center gap-1.5">
            {mode === 'adventure' && (
              <div className="pointer-events-auto flex flex-col items-center gap-1">
                {/* Compact Stat Counters */}
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <div className="dungeon-panel flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                    <span className="inline-block h-2 w-2 rotate-45 bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    <span className="text-emerald-300">{hud.emeralds}</span>
                  </div>
                  <div className="dungeon-panel flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                    <Sparkles className="h-3 w-3 text-amber-400" />
                    <span className="text-amber-200">
                      {hud.chestsOpened}/{hud.totalChests}
                    </span>
                  </div>
                  <div className="dungeon-panel flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                    <Sword className="h-3 w-3 text-rose-400" />
                    <span className="text-stone-100">{hud.kills}</span>
                  </div>
                  <div className="dungeon-panel font-mono-tech flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-orange-300">
                    PWR {hud.powerRating}
                  </div>
                </div>

                {/* Slim XP Progress Bar */}
                <div className="flex w-full max-w-[460px] items-center gap-2 px-2">
                  <span className="font-mono-tech text-[9px] font-bold text-lime-300">
                    LV {hud.level}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-amber-400/30 bg-stone-950/90">
                    <div
                      className="h-full bg-gradient-to-r from-lime-500 via-emerald-400 to-yellow-300 transition-all duration-300"
                      style={{ width: `${xpPercent}%` }}
                    />
                  </div>
                  <span className="font-mono-tech text-[9px] text-stone-400">
                    {hud.xp}/{hud.xpToNext}
                  </span>
                </div>

                {/* Iconic Minecraft Dungeons Bottom Deck */}
                <div className="dungeon-panel flex items-center gap-1.5 rounded-2xl px-3 py-2 sm:gap-2 sm:px-4">
                  {/* 3 Artifact Slots: Mushroom (1), Lightning Rod (2), Soul Harvester (3) */}
                  <button
                    onClick={onArtifactMushroom}
                    className={`dungeon-slot group relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-xl transition hover:border-fuchsia-400/80 active:scale-95 ${
                      hud.mushroomActive > 0 ? 'ring-2 ring-fuchsia-400 shadow-[0_0_16px_rgba(232,121,249,0.5)]' : ''
                    }`}
                    title="Death Cap Mushroom (1) — +55% Attack & +35% Move Speed"
                  >
                    <Flame className="h-4.5 w-4.5 text-fuchsia-300 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] font-bold text-stone-400">1</span>
                    {hud.mushroomCooldown > 0 && (
                      <div
                        className="absolute inset-x-0 bottom-0 bg-black/72"
                        style={{ height: `${hud.mushroomCooldown * 100}%` }}
                      />
                    )}
                    {hud.mushroomActive > 0 && (
                      <div
                        className="absolute inset-x-0 top-0 h-1 bg-fuchsia-400"
                        style={{ width: `${hud.mushroomActive * 100}%` }}
                      />
                    )}
                  </button>

                  <button
                    onClick={onArtifactLightning}
                    className={`dungeon-slot group relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-xl transition active:scale-95 ${
                      hud.souls >= 18 && hud.lightningCooldown <= 0
                        ? 'dungeon-slot-soul-ready hover:border-cyan-300'
                        : 'opacity-70'
                    }`}
                    title="Lightning Rod (2) — 18 Souls • Strikes target with voxel lightning"
                  >
                    <Zap className="h-4.5 w-4.5 text-cyan-300 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] font-bold text-cyan-200">2</span>
                    <span className="font-mono-tech absolute right-1 top-0.5 text-[7px] font-bold text-cyan-300">
                      18
                    </span>
                    {hud.lightningCooldown > 0 && (
                      <div
                        className="absolute inset-x-0 bottom-0 bg-black/72"
                        style={{ height: `${hud.lightningCooldown * 100}%` }}
                      />
                    )}
                  </button>

                  <button
                    onClick={onArtifactHarvester}
                    className={`dungeon-slot group relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-xl transition active:scale-95 ${
                      hud.souls >= 30 && hud.harvesterCooldown <= 0
                        ? 'dungeon-slot-soul-ready hover:border-amber-300'
                        : 'opacity-70'
                    }`}
                    title="Soul Harvester (3) — 30 Souls • 360° arcane blast wave"
                  >
                    <Sparkles className="h-4.5 w-4.5 text-amber-300 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] font-bold text-amber-200">3</span>
                    <span className="font-mono-tech absolute right-1 top-0.5 text-[7px] font-bold text-cyan-300">
                      30
                    </span>
                    {hud.harvesterCooldown > 0 && (
                      <div
                        className="absolute inset-x-0 bottom-0 bg-black/72"
                        style={{ height: `${hud.harvesterCooldown * 100}%` }}
                      />
                    )}
                  </button>

                  <div className="mx-0.5 hidden h-8 w-px bg-amber-400/20 sm:block" />

                  {/* Sword & Dodge Roll */}
                  <button
                    onClick={onMelee}
                    className="dungeon-slot group relative hidden h-11 w-11 flex-col items-center justify-center rounded-xl transition hover:border-cyan-400/70 active:scale-95 sm:flex"
                    title={`${hud.equipped.weapon.name} (Click Mob or J)`}
                  >
                    <Sword className="h-4.5 w-4.5 text-cyan-200 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] text-stone-400">J</span>
                    {hud.comboStep > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-stone-950">
                        {hud.comboStep}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={onRoll}
                    className="dungeon-slot group relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-xl transition hover:border-amber-400/70 active:scale-95"
                    title="Dodge Roll (Spacebar)"
                  >
                    <Wind className="h-4.5 w-4.5 text-amber-200 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] text-stone-400">SPC</span>
                    {hud.rollCooldown > 0 && (
                      <div
                        className="absolute inset-x-0 bottom-0 bg-black/70"
                        style={{ height: `${hud.rollCooldown * 100}%` }}
                      />
                    )}
                  </button>

                  {/* Centerpiece: Iconic Ruby Heart Health Orb + Vertical Soul Vial! */}
                  <div className="mx-0.5 flex items-center gap-1.5">
                    <div className="relative flex h-15 w-15 items-center justify-center">
                      <div
                        className={`relative h-14 w-14 overflow-hidden rounded-2xl border-2 bg-stone-950 transition ${
                          isLowHp
                            ? 'border-red-400 shadow-[0_0_24px_rgba(239,68,68,0.65)]'
                            : 'border-amber-400/80 shadow-[0_0_20px_rgba(239,68,68,0.32)]'
                        }`}
                      >
                        <div
                          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-red-800 via-rose-500 to-red-400 transition-all duration-150"
                          style={{ height: `${hpPercent}%` }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/35" />
                        <div className="relative z-10 flex h-full flex-col items-center justify-center leading-none">
                          <Heart className="h-4.5 w-4.5 fill-white/95 text-white drop-shadow" />
                          <span className="font-mono-tech mt-0.5 text-[10px] font-extrabold text-white drop-shadow">
                            {hud.hp}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Soul Gauge Vertical Vial */}
                    <div
                      className="relative flex h-14 w-4.5 flex-col justify-end overflow-hidden rounded-lg border border-cyan-400/55 bg-stone-950 shadow-[0_0_12px_rgba(56,229,255,0.22)]"
                      title={`Souls: ${hud.souls} / ${hud.maxSouls} (Powers Artifacts 2 & 3)`}
                    >
                      <div
                        className="w-full bg-gradient-to-t from-cyan-700 via-cyan-400 to-sky-200 transition-all duration-200"
                        style={{ height: `${soulPercent}%` }}
                      />
                      <span className="font-mono-tech pointer-events-none absolute inset-0 flex items-center justify-center text-[7px] font-black text-white drop-shadow">
                        {hud.souls}
                      </span>
                    </div>
                  </div>

                  {/* Right Action Slots: Potion (H), Bow (RMB), Crater TNT (B), Interact (E) */}
                  <button
                    onClick={onPotion}
                    className="dungeon-slot group relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-xl transition hover:border-rose-400/75 active:scale-95"
                    title="Health Potion +58% HP (H)"
                  >
                    <Heart className="h-4.5 w-4.5 fill-rose-500/85 text-rose-300 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] text-stone-400">H</span>
                    {hud.potionCooldown > 0 && (
                      <div
                        className="absolute inset-x-0 bottom-0 bg-black/72"
                        style={{ height: `${hud.potionCooldown * 100}%` }}
                      />
                    )}
                  </button>

                  <button
                    onClick={onBow}
                    className={`dungeon-slot group relative flex h-11 w-11 flex-col items-center justify-center overflow-hidden rounded-xl transition hover:border-emerald-400/75 active:scale-95 ${
                      hud.bowCharge > 0.65 ? 'ring-2 ring-yellow-300' : ''
                    }`}
                    title={`${hud.equipped.bow.name} — Tap RMB quick shot • Hold RMB piercing power shot`}
                  >
                    {hud.bowCharge > 0 && (
                      <div
                        className={`absolute inset-x-0 bottom-0 ${
                          hud.bowCharge >= 0.65 ? 'bg-yellow-400/45' : 'bg-cyan-400/35'
                        }`}
                        style={{ height: `${hud.bowCharge * 100}%` }}
                      />
                    )}
                    <Crosshair className="relative z-10 h-4.5 w-4.5 text-emerald-300 transition group-hover:scale-110" />
                    <span className="font-mono-tech relative z-10 text-[8px] text-stone-300">
                      RMB
                    </span>
                  </button>

                  <button
                    onClick={onThrowTnt}
                    className={`dungeon-slot group relative flex h-11 w-11 flex-col items-center justify-center rounded-xl transition hover:border-orange-400/80 active:scale-95 ${
                      hud.tntCount <= 0 ? 'opacity-50' : ''
                    }`}
                    title="Throw Micro-Voxel TNT (B) — Carves real blast craters!"
                  >
                    <Bomb className="h-4.5 w-4.5 text-red-400 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] text-stone-400">B</span>
                    <span className="font-mono-tech absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-black text-stone-950">
                      {hud.tntCount}
                    </span>
                  </button>

                  <button
                    onClick={onInteract}
                    className="dungeon-slot group hidden h-11 w-11 flex-col items-center justify-center rounded-xl transition hover:border-amber-400/75 active:scale-95 sm:flex"
                    title="Interact — Chest / Loot / Forge / Portal (E or F)"
                  >
                    <Compass className="h-4.5 w-4.5 text-amber-300 transition group-hover:scale-110" />
                    <span className="font-mono-tech text-[8px] text-stone-400">E</span>
                  </button>
                </div>
              </div>
            )}

            {/* ==================== 8×8×8 BLOCK BUILDER HOTBAR ==================== */}
            {mode === 'block' && (
              <div className="pointer-events-auto flex flex-col items-center gap-1.5">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <div className="dungeon-panel flex items-center gap-0.5 rounded-full p-0.5 text-[10px]">
                    {(['all', 'terrain', 'dungeon', 'prop'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setBlockCat(cat)}
                        className={`rounded-full px-2.5 py-0.5 font-semibold capitalize transition ${
                          blockCat === cat
                            ? 'bg-emerald-500/30 text-emerald-100'
                            : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={onRotateBlock}
                    className="dungeon-panel font-mono-tech flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-white/10"
                    title="Rotate directional blocks like Stairs & Bridges (R)"
                  >
                    <RotateCw className="h-3 w-3" />
                    Dir: {ROT_LABELS[hud.blockRotation]} (R)
                  </button>
                  <button
                    onClick={onUndo}
                    disabled={!hud.canUndo}
                    className={`dungeon-panel font-mono-tech flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                      hud.canUndo
                        ? 'text-stone-200 hover:text-amber-200'
                        : 'cursor-not-allowed opacity-45 text-stone-500'
                    }`}
                    title="Undo Last Edit (Ctrl+Z)"
                  >
                    <Undo2 className="h-3 w-3" />
                    Undo{hud.undoCount > 0 ? ` (${hud.undoCount})` : ''}
                  </button>
                </div>

                <div className="dungeon-panel flex max-w-[94vw] items-center gap-1.5 overflow-x-auto rounded-2xl p-2 md:max-w-[72vw]">
                  {filteredBlocks.map((item) => {
                    const active = selectedBlock === item.type;
                    return (
                      <button
                        key={item.type}
                        onClick={() => onSelectBlock(item.type)}
                        className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-2 py-1.5 transition ${
                          active ? 'dungeon-slot-active' : 'dungeon-slot hover:border-amber-300/40'
                        }`}
                        title={`${item.name} (8×8×8 voxels)${item.rotatable ? ' — Press R to rotate' : ''}`}
                      >
                        <div
                          className="relative h-7 w-7 rounded-md border border-white/25 shadow-inner"
                          style={{
                            background: `linear-gradient(135deg, ${item.accent} 52%, ${item.secondary} 52%)`,
                          }}
                        />
                        <span className="text-[9px] font-medium text-stone-200">
                          {item.shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== 1×1×1 MICRO-VOXEL SCULPT HOTBAR ==================== */}
            {mode === 'voxel' && (
              <div className="pointer-events-auto flex flex-col items-center gap-1.5">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <div className="dungeon-panel flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]">
                    <span className="text-stone-400">Brush:</span>
                    {([1, 2, 3] as BrushSize[]).map((sz) => (
                      <button
                        key={sz}
                        onClick={() => onBrushSizeChange(sz)}
                        className={`font-mono-tech rounded-full px-2 py-0.5 font-bold transition ${
                          hud.brushSize === sz
                            ? 'bg-cyan-500/35 text-cyan-100 ring-1 ring-cyan-400/60'
                            : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {sz}³
                      </button>
                    ))}
                  </div>
                  <span className="dungeon-panel font-mono-tech rounded-full px-2.5 py-0.5 text-[10px] text-cyan-200/90">
                    Click/Drag Paint • Alt+Click Eyedropper
                  </span>
                  <button
                    onClick={onUndo}
                    disabled={!hud.canUndo}
                    className={`dungeon-panel font-mono-tech flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                      hud.canUndo
                        ? 'text-stone-200 hover:text-cyan-200'
                        : 'cursor-not-allowed opacity-45 text-stone-500'
                    }`}
                  >
                    <Undo2 className="h-3 w-3" />
                    Undo{hud.undoCount > 0 ? ` (${hud.undoCount})` : ''}
                  </button>
                </div>

                <div className="dungeon-panel flex max-w-[94vw] items-center gap-1.5 overflow-x-auto rounded-2xl p-2 md:max-w-[74vw]">
                  {MICRO_SCULPT_SWATCHES.map((swatch) => {
                    const active = selectedVoxel === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        onClick={() => onSelectVoxel(swatch.id)}
                        className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-2 py-1.5 transition ${
                          active ? 'dungeon-slot-active' : 'dungeon-slot hover:border-cyan-300/50'
                        }`}
                        title={`Micro-voxel: ${swatch.label}`}
                      >
                        <div
                          className="h-6 w-6 rounded border border-white/35 shadow-inner"
                          style={{ backgroundColor: swatch.color }}
                        />
                        <span className="text-[9px] font-medium text-stone-200">
                          {swatch.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
