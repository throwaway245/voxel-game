import React, { useState } from 'react';
import {
  Box,
  Compass,
  Crosshair,
  Flame,
  Grid3x3,
  Heart,
  HelpCircle,
  Moon,
  Pickaxe,
  RotateCcw,
  RotateCw,
  Shield,
  Sparkles,
  Sun,
  Sword,
  Volume2,
  VolumeX,
  Wind,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BlockType, BUILDER_BLOCK_CATALOG } from '../voxel/blockTemplates';
import { HudSnapshot, InteractionMode, LightingMood } from '../voxel/constants';
import { MICRO_SCULPT_SWATCHES, PALETTE } from '../voxel/palette';

interface HudProps {
  hud: HudSnapshot;
  mode: InteractionMode;
  mood: LightingMood;
  showGrid: boolean;
  soundEnabled: boolean;
  selectedBlock: BlockType;
  selectedVoxel: number;
  onModeChange: (mode: InteractionMode) => void;
  onMoodChange: (mood: LightingMood) => void;
  onToggleGrid: () => void;
  onToggleSound: () => void;
  onSelectBlock: (block: BlockType) => void;
  onSelectVoxel: (voxelId: number) => void;
  onRotateCamera: (dir: number) => void;
  onZoomCamera: (delta: number) => void;
  onResetWorld: () => void;
  onRespawn: () => void;
  onMelee: () => void;
  onBow: () => void;
  onRoll: () => void;
  onPotion: () => void;
  onInteract: () => void;
}

export const Hud: React.FC<HudProps> = ({
  hud,
  mode,
  mood,
  showGrid,
  soundEnabled,
  selectedBlock,
  selectedVoxel,
  onModeChange,
  onMoodChange,
  onToggleGrid,
  onToggleSound,
  onSelectBlock,
  onSelectVoxel,
  onRotateCamera,
  onZoomCamera,
  onResetWorld,
  onRespawn,
  onMelee,
  onBow,
  onRoll,
  onPotion,
  onInteract,
}) => {
  const [showHelp, setShowHelp] = useState(false);

  const hpPercent = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hoverMat = hud.hover ? PALETTE[hud.hover.voxelId] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* ==================== TOP BAR ==================== */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: Brand + 8×8×8 Scale Badge + Lighting Mood */}
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="dungeon-panel flex items-center gap-3 rounded-xl px-3.5 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-700 shadow-inner">
              <Box className="h-4.5 w-4.5 text-amber-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-dungeon text-sm font-extrabold tracking-wider text-amber-100 sm:text-base">
                  VOXEL DUNGEONS
                </h1>
                <span className="font-mono-tech rounded border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  8×8×8 / BLOCK
                </span>
              </div>
              <div className="font-mono-tech flex items-center gap-2 text-[10px] text-stone-400">
                <span>{(hud.activeVoxelsCount / 1000).toFixed(0)}k voxels</span>
                <span>•</span>
                <span>{(hud.totalTriangles / 1000).toFixed(1)}k tris</span>
                <span>•</span>
                <span className="text-emerald-400">1 blk = 8 vox</span>
              </div>
            </div>
          </div>

          {/* Lighting Mood & Utility Strip */}
          <div className="flex items-center gap-1.5">
            <div className="dungeon-panel flex items-center gap-1 rounded-lg p-1">
              <button
                onClick={() => onMoodChange('woods')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  mood === 'woods'
                    ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                    : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                }`}
                title="Golden Hour Creeper Woods"
              >
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Woods</span>
              </button>
              <button
                onClick={() => onMoodChange('swamp')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  mood === 'swamp'
                    ? 'bg-orange-500/25 text-orange-200 ring-1 ring-orange-400/50'
                    : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                }`}
                title="Twilight Soggy Swamp"
              >
                <Flame className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dusk</span>
              </button>
              <button
                onClick={() => onMoodChange('crypt')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  mood === 'crypt'
                    ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                    : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                }`}
                title="Torchlit Obsidian Crypt Night"
              >
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Crypt</span>
              </button>
            </div>

            <button
              onClick={onToggleSound}
              className="dungeon-panel flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 transition hover:text-amber-300"
              title={soundEnabled ? 'Mute Audio' : 'Enable Audio'}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-stone-500" />}
            </button>

            <button
              onClick={onResetWorld}
              className="dungeon-panel flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium text-stone-300 transition hover:text-amber-200"
              title="Rebuild Dungeon Map"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Top-Center: Live 8×8×8 Block / Micro-Voxel Inspector Readout + Toast */}
        <div className="flex flex-col items-center gap-1.5">
          {(showGrid || mode !== 'adventure') && hud.hover && hoverMat && (
            <div className="dungeon-panel font-mono-tech flex items-center gap-2.5 rounded-full px-3.5 py-1.5 text-[11px] text-stone-200">
              <span
                className="h-3 w-3 rounded-sm border border-white/40 shadow-sm"
                style={{ backgroundColor: `#${hoverMat.hex.toString(16).padStart(6, '0')}` }}
              />
              <span className="text-amber-300">
                Blk ({hud.hover.bx},{hud.hover.by},{hud.hover.bz})
              </span>
              <span className="text-stone-500">|</span>
              <span className="text-cyan-300">
                Vox [{hud.hover.lx},{hud.hover.ly},{hud.hover.lz}]<span className="text-stone-400">/8</span>
              </span>
              <span className="hidden text-stone-500 sm:inline">|</span>
              <span className="hidden text-stone-300 sm:inline">{hoverMat.name}</span>
            </div>
          )}

          {hud.toast && (
            <div className="dungeon-panel animate-pulse-glow rounded-full border-amber-400/45 px-4 py-1 text-xs font-medium text-amber-100">
              {hud.toast}
            </div>
          )}
        </div>

        {/* Top-Right: Mode Switcher + Camera & Grid Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {/* Mode Tabs */}
          <div className="dungeon-panel flex items-center gap-1 rounded-xl p-1">
            <button
              onClick={() => onModeChange('adventure')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                mode === 'adventure'
                  ? 'bg-gradient-to-b from-amber-500/35 to-amber-700/30 text-amber-100 ring-1 ring-amber-400/60'
                  : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
              }`}
            >
              <Sword className="h-3.5 w-3.5" />
              <span>Adventure</span>
            </button>
            <button
              onClick={() => onModeChange('block')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                mode === 'block'
                  ? 'bg-gradient-to-b from-emerald-500/35 to-emerald-700/30 text-emerald-100 ring-1 ring-emerald-400/60'
                  : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>8×8×8 Blocks</span>
            </button>
            <button
              onClick={() => onModeChange('voxel')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                mode === 'voxel'
                  ? 'bg-gradient-to-b from-cyan-500/35 to-cyan-700/30 text-cyan-100 ring-1 ring-cyan-400/60'
                  : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
              }`}
            >
              <Pickaxe className="h-3.5 w-3.5" />
              <span>1×1×1 Sculpt</span>
            </button>
          </div>

          {/* Grid Cage & Camera Orbit Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleGrid}
              className={`dungeon-panel flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition ${
                showGrid
                  ? 'border-amber-400/60 text-amber-200'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
              title="Toggle 8×8×8 Block & Micro-Voxel Cage (G)"
            >
              <Grid3x3 className="h-3.5 w-3.5" />
              <span>Grid</span>
              <kbd className="font-mono-tech rounded bg-black/40 px-1 text-[9px] text-stone-400">G</kbd>
            </button>

            <div className="dungeon-panel flex items-center rounded-lg p-0.5">
              <button
                onClick={() => onRotateCamera(-1)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-stone-300 transition hover:bg-white/10 hover:text-amber-200"
                title="Rotate Camera Left (Q)"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onRotateCamera(1)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-stone-300 transition hover:bg-white/10 hover:text-amber-200"
                title="Rotate Camera Right (E)"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onZoomCamera(-2.8)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-stone-300 transition hover:bg-white/10 hover:text-amber-200"
                title="Zoom In (Inspect 8×8×8 Micro-Voxels)"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onZoomCamera(2.8)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-stone-300 transition hover:bg-white/10 hover:text-amber-200"
                title="Zoom Out (Tactical Dungeon View)"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              onClick={() => setShowHelp((v) => !v)}
              className={`dungeon-panel flex h-8 w-8 items-center justify-center rounded-lg transition ${
                showHelp ? 'border-amber-400/70 text-amber-200' : 'text-stone-300 hover:text-amber-200'
              }`}
              title="Controls & 8×8×8 Guide"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ==================== HELP POPOVER ==================== */}
      {showHelp && (
        <div className="pointer-events-auto fixed right-4 top-28 z-30 w-80">
          <div className="dungeon-panel rounded-xl p-4 text-xs text-stone-300">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="font-dungeon text-sm font-bold text-amber-200">DUNGEON CONTROLS</span>
              <button onClick={() => setShowHelp(false)} className="text-stone-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-stone-400">Move Hero</span>
                <span className="font-mono-tech text-stone-100">WASD / Left-Click Ground</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Melee 3-Hit Combo</span>
                <span className="font-mono-tech text-stone-100">Click Enemy/Crate • J</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Shoot Voxel Arrow</span>
                <span className="font-mono-tech text-stone-100">Right-Click • K</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Dodge Roll</span>
                <span className="font-mono-tech text-stone-100">Spacebar</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Open Chest / Heal</span>
                <span className="font-mono-tech text-stone-100">E (Chest) • H (Potion)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Orbit / Zoom Camera</span>
                <span className="font-mono-tech text-stone-100">Q / E • Middle-Drag • Scroll</span>
              </div>
              <div className="my-2 border-t border-white/10 pt-2 text-[11px] leading-relaxed text-amber-200/90">
                <strong>True 8×8×8 Architecture:</strong> Every terrain block is genuinely built from 512 micro-voxels (0.125 units each). Zoom in closely or switch to <strong>1×1×1 Sculpt</strong> to chisel any block!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HERO DEFEATED OVERLAY ==================== */}
      {hud.heroDead && (
        <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-black/45 backdrop-blur-[2px]">
          <div className="dungeon-panel flex flex-col items-center gap-4 rounded-2xl border-red-500/50 px-8 py-6 text-center">
            <Shield className="h-10 w-10 text-red-400" />
            <div>
              <h2 className="font-dungeon text-2xl font-extrabold text-red-200">YOU FELL IN BATTLE</h2>
              <p className="mt-1 text-xs text-stone-400">
                Emeralds collected: <span className="font-semibold text-emerald-400">{hud.emeralds}</span> • Mobs defeated:{' '}
                <span className="font-semibold text-amber-300">{hud.kills}</span>
              </p>
            </div>
            <button
              onClick={onRespawn}
              className="rounded-xl bg-gradient-to-b from-amber-500 to-amber-700 px-6 py-2.5 text-sm font-bold text-stone-950 shadow-lg transition hover:brightness-110"
            >
              Respawn at Campfire (R)
            </button>
          </div>
        </div>
      )}

      {/* ==================== BOTTOM HUD BAR ==================== */}
      <div className="flex flex-col items-center gap-2">
        {mode === 'adventure' && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5">
            {/* Compact Stat Counters */}
            <div className="flex items-center gap-2">
              <div className="dungeon-panel flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                <span className="inline-block h-2.5 w-2.5 rotate-45 bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="text-emerald-300">{hud.emeralds}</span>
                <span className="text-[10px] font-normal text-stone-400">Emeralds</span>
              </div>
              <div className="dungeon-panel flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-amber-200">
                  {hud.chestsOpened}/{hud.totalChests}
                </span>
                <span className="text-[10px] font-normal text-stone-400">Chests</span>
              </div>
              <div className="dungeon-panel flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                <Sword className="h-3.5 w-3.5 text-rose-400" />
                <span className="text-stone-100">{hud.kills}</span>
                <span className="text-[10px] font-normal text-stone-400">Slain</span>
              </div>
            </div>

            {/* Iconic Minecraft Dungeons Bottom Bar */}
            <div className="dungeon-panel flex items-center gap-2.5 rounded-2xl px-4 py-2.5 sm:gap-3.5">
              {/* Left Action Slots: Sword Slash & Dodge Roll */}
              <button
                onClick={onMelee}
                className="dungeon-slot group relative flex h-12 w-12 flex-col items-center justify-center rounded-xl transition hover:border-cyan-400/70 active:scale-95"
                title="Sword 3-Hit Combo (Click Enemy or Press J)"
              >
                <Sword className="h-5 w-5 text-cyan-300 transition group-hover:scale-110" />
                <span className="font-mono-tech mt-0.5 text-[9px] text-stone-400">J</span>
                {hud.comboStep > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-stone-950">
                    {hud.comboStep}
                  </span>
                )}
              </button>

              <button
                onClick={onRoll}
                className="dungeon-slot group relative flex h-12 w-12 flex-col items-center justify-center overflow-hidden rounded-xl transition hover:border-amber-400/70 active:scale-95"
                title="Dodge Roll (Spacebar)"
              >
                <Wind className="h-5 w-5 text-amber-200 transition group-hover:scale-110" />
                <span className="font-mono-tech mt-0.5 text-[9px] text-stone-400">SPC</span>
                {hud.rollCooldown > 0 && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/65"
                    style={{ height: `${hud.rollCooldown * 100}%` }}
                  />
                )}
              </button>

              {/* Centerpiece: Iconic Ruby Heart Health Orb */}
              <div className="relative mx-1 flex h-16 w-16 items-center justify-center">
                <div className="relative h-15 w-15 overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-stone-950 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
                  {/* Liquid HP Fill */}
                  <div
                    className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-red-700 via-rose-500 to-red-400 transition-all duration-200"
                    style={{ height: `${hpPercent}%` }}
                  />
                  {/* Gloss highlight */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/35" />
                  <div className="relative z-10 flex h-full flex-col items-center justify-center">
                    <Heart className="h-5 w-5 fill-white/90 text-white drop-shadow" />
                    <span className="font-mono-tech text-[11px] font-bold text-white drop-shadow">
                      {hud.hp}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Action Slots: Potion, Bow & Chest Interact */}
              <button
                onClick={onPotion}
                className="dungeon-slot group relative flex h-12 w-12 flex-col items-center justify-center overflow-hidden rounded-xl transition hover:border-rose-400/70 active:scale-95"
                title="Healing Potion +50 HP (H)"
              >
                <Heart className="h-5 w-5 fill-rose-500/80 text-rose-300 transition group-hover:scale-110" />
                <span className="font-mono-tech mt-0.5 text-[9px] text-stone-400">H</span>
                {hud.potionCooldown > 0 && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/70"
                    style={{ height: `${hud.potionCooldown * 100}%` }}
                  />
                )}
              </button>

              <button
                onClick={onBow}
                className="dungeon-slot group relative flex h-12 w-12 flex-col items-center justify-center rounded-xl transition hover:border-emerald-400/70 active:scale-95"
                title="Fire Voxel Arrow (Right-Click or K)"
              >
                <Crosshair className="h-5 w-5 text-emerald-300 transition group-hover:scale-110" />
                <span className="font-mono-tech mt-0.5 text-[9px] text-stone-400">RMB</span>
              </button>

              <button
                onClick={onInteract}
                className="dungeon-slot group hidden h-12 w-12 flex-col items-center justify-center rounded-xl transition hover:border-amber-400/70 active:scale-95 sm:flex"
                title="Open Nearby Treasure Chest (E)"
              >
                <Compass className="h-5 w-5 text-amber-300 transition group-hover:scale-110" />
                <span className="font-mono-tech mt-0.5 text-[9px] text-stone-400">E</span>
              </button>
            </div>
          </div>
        )}

        {/* 8×8×8 BLOCK BUILDER HOTBAR */}
        {mode === 'block' && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5">
            <div className="font-mono-tech rounded-full bg-black/65 px-3 py-0.5 text-[10px] text-emerald-300">
              Left-Click: Place Sculpted 8×8×8 Block • Right-Click: Break Entire Block
            </div>
            <div className="dungeon-panel flex max-w-[96vw] items-center gap-1.5 overflow-x-auto rounded-2xl p-2">
              {BUILDER_BLOCK_CATALOG.map((item) => {
                const active = selectedBlock === item.type;
                return (
                  <button
                    key={item.type}
                    onClick={() => onSelectBlock(item.type)}
                    className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-2 transition ${
                      active ? 'dungeon-slot-active' : 'dungeon-slot hover:border-amber-300/40'
                    }`}
                    title={`${item.name} (8×8×8 voxels)`}
                  >
                    <div
                      className="relative h-7 w-7 rounded-md border border-white/25 shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${item.accent} 52%, ${item.secondary} 52%)`,
                      }}
                    >
                      <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 opacity-20">
                        <div className="border-r border-b border-black/50" />
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-stone-200">{item.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1×1×1 MICRO-VOXEL SCULPT PALETTE */}
        {mode === 'voxel' && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5">
            <div className="font-mono-tech rounded-full bg-black/65 px-3 py-0.5 text-[10px] text-cyan-300">
              Left-Click: Add Single 1×1×1 Micro-Voxel (1/8 Block) • Right-Click: Chisel Voxel
            </div>
            <div className="dungeon-panel flex max-w-[96vw] items-center gap-1.5 overflow-x-auto rounded-2xl p-2">
              {MICRO_SCULPT_SWATCHES.map((swatch) => {
                const active = selectedVoxel === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    onClick={() => onSelectVoxel(swatch.id)}
                    className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-2 transition ${
                      active ? 'dungeon-slot-active' : 'dungeon-slot hover:border-cyan-300/50'
                    }`}
                    title={`Micro-voxel: ${swatch.label}`}
                  >
                    <div
                      className="h-6 w-6 rounded border border-white/35 shadow-inner"
                      style={{ backgroundColor: swatch.color }}
                    />
                    <span className="text-[10px] font-medium text-stone-200">{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
