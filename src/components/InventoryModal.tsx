import React from 'react';
import {
  ArrowUpCircle,
  Bomb,
  Crosshair,
  Hammer,
  Shield,
  Sparkles,
  Sword,
  Trash2,
  X,
} from 'lucide-react';
import { GearItem, GearSlot, HudSnapshot } from '../voxel/constants';
import { rarityLabelColor } from '../game/gear';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onEquip: (uid: string) => void;
  onSalvage: (uid: string) => void;
  onEnchantSlot: (slot: GearSlot) => void;
  onForgeRoll: () => void;
  onBuyTnt: () => void;
}

function hexStr(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

function slotIcon(slot: GearSlot) {
  if (slot === 'weapon') return <Sword className="h-4 w-4 text-cyan-300" />;
  if (slot === 'armor') return <Shield className="h-4 w-4 text-amber-300" />;
  return <Crosshair className="h-4 w-4 text-emerald-300" />;
}

function rarityClass(rarity: GearItem['rarity']): string {
  if (rarity === 'unique') return 'rarity-unique';
  if (rarity === 'rare') return 'rarity-rare';
  return 'rarity-common';
}

function renderStatsLine(item: GearItem): string {
  if (item.slot === 'weapon') {
    const crit = Math.round((item.critChance ?? 0) * 100);
    return `${item.damage} DMG • ${(item.attackSpeed ?? 1).toFixed(2)}× SPD • ${crit}% CRIT`;
  }
  if (item.slot === 'armor') {
    const dr = Math.round((item.damageReduction ?? 0) * 100);
    return `+${item.bonusHp ?? 0} HP • ${dr}% ARMOR`;
  }
  return `${item.arrowDamage} DMG${(item.arrowCount ?? 1) > 1 ? ` × ${item.arrowCount}` : ''}${item.piercing ? ' • PIERCE' : ''}`;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  onClose,
  onEquip,
  onSalvage,
  onEnchantSlot,
  onForgeRoll,
  onBuyTnt,
}) => {
  const { weapon, armor, bow } = hud.equipped;
  const equippedSlots: Array<{ slot: GearSlot; label: string; item: GearItem }> = [
    { slot: 'weapon', label: 'MELEE WEAPON', item: weapon },
    { slot: 'armor', label: 'ARMOR & CAPE', item: armor },
    { slot: 'bow', label: 'RANGED BOW', item: bow },
  ];

  const totalAtk = (weapon.damage ?? 19) + (hud.level - 1) * 3;
  const totalDr = Math.round((armor.damageReduction ?? 0) * 100);
  const totalCrit = Math.round((weapon.critChance ?? 0.12) * 100);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="dungeon-panel-strong flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 bg-black/30 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-700 shadow-inner">
              <Hammer className="h-5 w-5 text-amber-100" />
            </div>
            <div>
              <h2 className="font-dungeon text-lg font-extrabold tracking-wider text-amber-100">
                HERO GEAR & BLACKSMITH FORGE
              </h2>
              <div className="font-mono-tech flex flex-wrap items-center gap-2.5 text-[11px] text-stone-400">
                <span className="text-amber-300">LVL {hud.level}</span>
                <span>•</span>
                <span className="text-orange-300">PWR {hud.powerRating}</span>
                <span>•</span>
                <span>{hud.maxHp} MAX HP</span>
                <span>•</span>
                <span>{totalAtk} ATK</span>
                <span>•</span>
                <span>{totalDr}% ARMOR</span>
                <span>•</span>
                <span>{totalCrit}% CRIT</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-950/60 px-3 py-1 text-xs font-bold text-emerald-300">
              <span className="inline-block h-2.5 w-2.5 rotate-45 bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              {hud.emeralds}
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-950/60 px-3 py-1 text-xs font-bold text-purple-200">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              {hud.enchantPoints} Enchant Pt{hud.enchantPoints === 1 ? '' : 's'}
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-stone-300 transition hover:bg-white/15 hover:text-white"
              title="Close (I or Esc)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Left: Equipped Loadout + Enchanting + Blacksmith */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
              Equipped Loadout (3D Visuals Live!)
            </div>

            {equippedSlots.map(({ slot, label, item }) => (
              <div
                key={slot}
                className={`rounded-xl border-2 p-3 transition ${rarityClass(item.rarity)}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/25 shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${hexStr(item.primaryHex)} 52%, ${hexStr(item.secondaryHex)} 52%)`,
                      }}
                    >
                      <div className="rounded bg-black/55 p-1">{slotIcon(slot)}</div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-bold tracking-wider text-stone-400">
                          {label}
                        </span>
                        <span
                          className="font-mono-tech text-[9px] font-bold uppercase"
                          style={{ color: rarityLabelColor(item.rarity) }}
                        >
                          {item.rarity}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-stone-100">{item.name}</div>
                      <div className="font-mono-tech text-[10px] text-amber-200">
                        PWR {item.power} • {renderStatsLine(item)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                  <span className="text-[10px] text-stone-300">{item.perkLabel}</span>
                  <button
                    onClick={() => onEnchantSlot(slot)}
                    disabled={hud.enchantPoints <= 0 || item.enchantLevel >= 3}
                    className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                      item.enchantLevel >= 3
                        ? 'border border-purple-400/30 bg-purple-950/50 text-purple-300/60'
                        : hud.enchantPoints > 0
                          ? 'bg-gradient-to-b from-purple-500 to-purple-700 text-white shadow hover:brightness-110'
                          : 'cursor-not-allowed bg-white/5 text-stone-500'
                    }`}
                    title="Spend 1 Enchantment Point to boost stats & power"
                  >
                    <ArrowUpCircle className="h-3 w-3" />
                    {item.enchantLevel >= 3 ? 'MAX III' : `Enchant (${item.enchantLevel}/3)`}
                  </button>
                </div>
              </div>
            ))}

            {/* Camp Blacksmith Actions */}
            <div className="mt-1 rounded-xl border border-orange-400/35 bg-gradient-to-b from-orange-950/40 to-stone-950/75 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-dungeon text-xs font-bold tracking-wider text-orange-200">
                  CAMP BLACKSMITH
                </span>
                <span className="text-[10px] text-stone-400">Spend Emeralds</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onForgeRoll}
                  disabled={hud.emeralds < hud.blacksmithCost}
                  className={`flex flex-col items-center justify-center rounded-xl px-3 py-2 text-center transition ${
                    hud.emeralds >= hud.blacksmithCost
                      ? 'dungeon-btn-gold text-stone-950'
                      : 'cursor-not-allowed border border-white/10 bg-white/5 text-stone-500'
                  }`}
                >
                  <span className="flex items-center gap-1 text-xs font-extrabold">
                    <Hammer className="h-3.5 w-3.5" />
                    Forge Gear
                  </span>
                  <span className="font-mono-tech text-[10px] font-bold opacity-85">
                    {hud.blacksmithCost} Emeralds
                  </span>
                </button>
                <button
                  onClick={onBuyTnt}
                  disabled={hud.emeralds < 12}
                  className={`flex flex-col items-center justify-center rounded-xl px-3 py-2 text-center transition ${
                    hud.emeralds >= 12
                      ? 'border border-red-400/60 bg-gradient-to-b from-red-600/85 to-red-800/90 text-white hover:brightness-110'
                      : 'cursor-not-allowed border border-white/10 bg-white/5 text-stone-500'
                  }`}
                >
                  <span className="flex items-center gap-1 text-xs font-extrabold">
                    <Bomb className="h-3.5 w-3.5" />
                    +3 Voxel TNT
                  </span>
                  <span className="font-mono-tech text-[10px] font-bold opacity-85">
                    12 Emeralds
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Backpack Inventory */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
                Backpack ({hud.inventory.length} items)
              </span>
              <span className="text-[10px] text-stone-400">
                Salvaging refunds spent Enchant Points!
              </span>
            </div>

            {hud.inventory.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-stone-700/80 bg-black/25 px-6 py-12 text-center">
                <Sparkles className="mb-2 h-7 w-7 text-amber-400/50" />
                <div className="text-sm font-semibold text-stone-300">No unequipped loot yet</div>
                <p className="mt-1 max-w-xs text-xs text-stone-500">
                  Open Golden Chests, defeat Stage Bosses, or use the{' '}
                  <strong className="text-amber-300">Camp Blacksmith</strong> to forge Rare & Unique
                  3D micro-voxel weapons, armor, and bows!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {hud.inventory.map((item) => {
                  const curPwr = hud.equipped[item.slot].power;
                  const delta = item.power - curPwr;
                  return (
                    <div
                      key={item.uid}
                      className={`flex flex-col justify-between rounded-xl border p-3 ${rarityClass(item.rarity)}`}
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/25"
                            style={{
                              background: `linear-gradient(135deg, ${hexStr(item.primaryHex)} 52%, ${hexStr(item.secondaryHex)} 52%)`,
                            }}
                          >
                            <div className="rounded bg-black/55 p-1">{slotIcon(item.slot)}</div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className="font-mono-tech text-[9px] font-bold uppercase"
                                style={{ color: rarityLabelColor(item.rarity) }}
                              >
                                {item.rarity}
                                {item.enchantLevel > 0 ? ` • T${item.enchantLevel}` : ''}
                              </span>
                              <span
                                className={`font-mono-tech text-[10px] font-bold ${
                                  delta > 0
                                    ? 'text-emerald-400'
                                    : delta < 0
                                      ? 'text-rose-400'
                                      : 'text-stone-400'
                                }`}
                              >
                                PWR {item.power} {delta !== 0 ? `(${delta > 0 ? `+${delta}` : delta})` : ''}
                              </span>
                            </div>
                            <div className="truncate text-xs font-bold text-stone-100">
                              {item.name}
                            </div>
                          </div>
                        </div>

                        <div className="font-mono-tech mt-2 text-[10px] text-amber-200/90">
                          {renderStatsLine(item)}
                        </div>
                        <div className="mt-0.5 text-[10px] text-stone-300">{item.perkLabel}</div>
                        <div className="mt-1 text-[10px] italic text-stone-400">{item.flavor}</div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2 border-t border-white/10 pt-2">
                        <button
                          onClick={() => onEquip(item.uid)}
                          className="flex-1 rounded-lg bg-amber-500/25 py-1 text-[11px] font-bold text-amber-100 ring-1 ring-amber-400/50 transition hover:bg-amber-500/40"
                        >
                          Equip
                        </button>
                        <button
                          onClick={() => onSalvage(item.uid)}
                          className="flex items-center gap-1 rounded-lg bg-emerald-950/70 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/35 transition hover:bg-emerald-900/80"
                          title="Salvage for Emeralds"
                        >
                          <Trash2 className="h-3 w-3" />+{item.salvageValue}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
