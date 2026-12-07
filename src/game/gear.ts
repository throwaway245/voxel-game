import {
  DIFFICULTY_META,
  DifficultyTier,
  GearItem,
  GearSlot,
  Rarity,
  StageId,
} from '../voxel/constants';

let uidSeq = 1;
function nextUid(prefix: string): string {
  return `${prefix}_${uidSeq++}_${Math.floor(Math.random() * 9999)}`;
}

const STAGE_LEVEL_BASE: Record<StageId, number> = {
  woods: 1,
  swamp: 4,
  crypt: 8,
};

export interface ArtifactMeta {
  id: 'mushroom' | 'lightning' | 'harvester';
  name: string;
  key: string;
  cooldown: number;
  soulCost: number;
  description: string;
  accent: string;
}

export const ARTIFACTS: ArtifactMeta[] = [
  {
    id: 'mushroom',
    name: 'Death Cap Mushroom',
    key: '1',
    cooldown: 14,
    soulCost: 0,
    description: '+55% attack speed & +35% move speed for 5.5s',
    accent: '#e879f9',
  },
  {
    id: 'lightning',
    name: 'Lightning Rod',
    key: '2',
    cooldown: 3.2,
    soulCost: 18,
    description: 'Calls a devastating forked lightning bolt onto your target',
    accent: '#38e5ff',
  },
  {
    id: 'harvester',
    name: 'Soul Harvester',
    key: '3',
    cooldown: 6.0,
    soulCost: 30,
    description: 'Unleashes a 360° arcane soul blast shattering foes & crates',
    accent: '#fbbf24',
  },
];

interface WeaponTemplate {
  templateId: string;
  name: string;
  rarityMin: Rarity;
  weaponStyle: GearItem['weaponStyle'];
  baseDmg: number;
  attackSpeed: number;
  reach: number;
  critChance: number;
  burnDps: number;
  cleaveAngle: number;
  perkLabel: string;
  flavor: string;
  primaryHex: number;
  secondaryHex: number;
  glowHex?: number;
}

interface ArmorTemplate {
  templateId: string;
  name: string;
  rarityMin: Rarity;
  armorStyle: GearItem['armorStyle'];
  baseHp: number;
  damageReduction: number;
  moveSpeedBonus: number;
  cooldownReduction: number;
  soulBonus: number;
  perkLabel: string;
  flavor: string;
  primaryHex: number;
  secondaryHex: number;
}

interface BowTemplate {
  templateId: string;
  name: string;
  rarityMin: Rarity;
  bowStyle: GearItem['bowStyle'];
  baseDmg: number;
  arrowCount: number;
  piercing: boolean;
  perkLabel: string;
  flavor: string;
  primaryHex: number;
  secondaryHex: number;
  glowHex?: number;
}

const WEAPON_TEMPLATES: WeaponTemplate[] = [
  {
    templateId: 'runed_broadsword',
    name: 'Runed Broadsword',
    rarityMin: 'common',
    weaponStyle: 'broadsword',
    baseDmg: 19,
    attackSpeed: 1.0,
    reach: 2.15,
    critChance: 0.12,
    burnDps: 0,
    cleaveAngle: 0.1,
    perkLabel: 'Balanced 3-hit cleave',
    flavor: 'Forged with luminous cyan valley runes.',
    primaryHex: 0x5de6e0,
    secondaryHex: 0xdca524,
    glowHex: 0xbefdff,
  },
  {
    templateId: 'emerald_katana',
    name: 'Emerald Katana',
    rarityMin: 'rare',
    weaponStyle: 'katana',
    baseDmg: 22,
    attackSpeed: 1.24,
    reach: 2.45,
    critChance: 0.28,
    burnDps: 0,
    cleaveAngle: 0.05,
    perkLabel: '28% Critical Strike • Long Reach',
    flavor: 'Whisper-thin blade honed by swamp wardens.',
    primaryHex: 0x22e372,
    secondaryHex: 0x2f3542,
    glowHex: 0x86efac,
  },
  {
    templateId: 'storm_hammer',
    name: 'Stormlander Hammer',
    rarityMin: 'rare',
    weaponStyle: 'hammer',
    baseDmg: 31,
    attackSpeed: 0.78,
    reach: 2.5,
    critChance: 0.18,
    burnDps: 0,
    cleaveAngle: -0.35,
    perkLabel: 'Wide thunder slam • Heavy knockback',
    flavor: 'Its carved stone head cracks dungeon bricks.',
    primaryHex: 0x8f99a6,
    secondaryHex: 0xfad24b,
    glowHex: 0x38e5ff,
  },
  {
    templateId: 'firebrand_axe',
    name: 'Firebrand Battleaxe',
    rarityMin: 'unique',
    weaponStyle: 'axe',
    baseDmg: 30,
    attackSpeed: 0.96,
    reach: 2.4,
    critChance: 0.22,
    burnDps: 9,
    cleaveAngle: -0.25,
    perkLabel: 'Ignites foes (Burn) • Heavy Arc',
    flavor: 'Tempered in the Obsidian Crypt magma flows.',
    primaryHex: 0xff6b1a,
    secondaryHex: 0x352c47,
    glowHex: 0xffde59,
  },
  {
    templateId: 'whirlwind_blades',
    name: 'Nightmare Twin-Blades',
    rarityMin: 'unique',
    weaponStyle: 'twinblades',
    baseDmg: 24,
    attackSpeed: 1.42,
    reach: 2.35,
    critChance: 0.34,
    burnDps: 0,
    cleaveAngle: -1.0,
    perkLabel: '360° Spin Strikes • 34% Crit',
    flavor: 'A relentless amethyst tempest of steel.',
    primaryHex: 0xc973ff,
    secondaryHex: 0xfad24b,
    glowHex: 0xe9d5ff,
  },
];

const ARMOR_TEMPLATES: ArmorTemplate[] = [
  {
    templateId: 'explorer_tunic',
    name: "Adventurer's Tunic",
    rarityMin: 'common',
    armorStyle: 'explorer',
    baseHp: 0,
    damageReduction: 0.05,
    moveSpeedBonus: 0,
    cooldownReduction: 0,
    soulBonus: 0,
    perkLabel: '5% Damage Reduction',
    flavor: 'Sturdy blue wool with a crimson ranger cape.',
    primaryHex: 0x2d6d8f,
    secondaryHex: 0xc22e36,
  },
  {
    templateId: 'wolf_armor',
    name: 'Sylvan Wolf Armor',
    rarityMin: 'rare',
    armorStyle: 'wolf',
    baseHp: 35,
    damageReduction: 0.14,
    moveSpeedBonus: 0.12,
    cooldownReduction: 0.08,
    soulBonus: 0.15,
    perkLabel: '+12% Move Speed • +15% Souls',
    flavor: 'Swift woodland leathers worn by pack hunters.',
    primaryHex: 0x386641,
    secondaryHex: 0xd9d5c9,
  },
  {
    templateId: 'dark_plate',
    name: 'Titan Obsidian Plate',
    rarityMin: 'unique',
    armorStyle: 'darkplate',
    baseHp: 80,
    damageReduction: 0.32,
    moveSpeedBonus: 0.04,
    cooldownReduction: 0.05,
    soulBonus: 0.1,
    perkLabel: '32% Armor Mitigation • +HP',
    flavor: 'Carved basalt plates inlaid with gilded rivets.',
    primaryHex: 0x2c253b,
    secondaryHex: 0xfad24b,
  },
  {
    templateId: 'ember_robe',
    name: 'Soulfire Ember Robe',
    rarityMin: 'unique',
    armorStyle: 'emberrobe',
    baseHp: 50,
    damageReduction: 0.18,
    moveSpeedBonus: 0.16,
    cooldownReduction: 0.25,
    soulBonus: 0.45,
    perkLabel: '-25% Cooldowns • +45% Souls',
    flavor: 'Woven with glowing embers and arcane threads.',
    primaryHex: 0x8f2229,
    secondaryHex: 0x38e5ff,
  },
];

const BOW_TEMPLATES: BowTemplate[] = [
  {
    templateId: 'hunter_bow',
    name: "Hunter's Recurve",
    rarityMin: 'common',
    bowStyle: 'hunter',
    baseDmg: 22,
    arrowCount: 1,
    piercing: false,
    perkLabel: 'Hold RMB for Power Shot',
    flavor: 'Reliable oak bow strung with sinew.',
    primaryHex: 0x9c6e3c,
    secondaryHex: 0x5de6e0,
    glowHex: 0x5de6e0,
  },
  {
    templateId: 'trickbow',
    name: 'Emerald Trickbow',
    rarityMin: 'rare',
    bowStyle: 'trickbow',
    baseDmg: 18,
    arrowCount: 3,
    piercing: false,
    perkLabel: 'Fires 3-Arrow Spread Fan',
    flavor: 'Clears entire corridors of skeletons at once.',
    primaryHex: 0x3a7d44,
    secondaryHex: 0x22e372,
    glowHex: 0x6dffaa,
  },
  {
    templateId: 'soul_crossbow',
    name: 'Feral Soul Crossbow',
    rarityMin: 'unique',
    bowStyle: 'soulcrossbow',
    baseDmg: 34,
    arrowCount: 1,
    piercing: true,
    perkLabel: 'Piercing Bolts • Bonus Souls',
    flavor: 'Channels concentrated crypt energy per bolt.',
    primaryHex: 0x352c47,
    secondaryHex: 0x38e5ff,
    glowHex: 0xc4fcff,
  },
];

export function createStarterEquipment(): { weapon: GearItem; armor: GearItem; bow: GearItem } {
  const w = WEAPON_TEMPLATES[0];
  const a = ARMOR_TEMPLATES[0];
  const b = BOW_TEMPLATES[0];
  return {
    weapon: {
      uid: nextUid('w'),
      templateId: w.templateId,
      slot: 'weapon',
      name: w.name,
      rarity: 'common',
      power: 12,
      enchantLevel: 0,
      flavor: w.flavor,
      perkLabel: w.perkLabel,
      salvageValue: 8,
      weaponStyle: w.weaponStyle,
      damage: w.baseDmg,
      attackSpeed: w.attackSpeed,
      reach: w.reach,
      critChance: w.critChance,
      burnDps: w.burnDps,
      cleaveAngle: w.cleaveAngle,
      primaryHex: w.primaryHex,
      secondaryHex: w.secondaryHex,
      glowHex: w.glowHex,
    },
    armor: {
      uid: nextUid('a'),
      templateId: a.templateId,
      slot: 'armor',
      name: a.name,
      rarity: 'common',
      power: 10,
      enchantLevel: 0,
      flavor: a.flavor,
      perkLabel: a.perkLabel,
      salvageValue: 8,
      armorStyle: a.armorStyle,
      bonusHp: a.baseHp,
      damageReduction: a.damageReduction,
      moveSpeedBonus: a.moveSpeedBonus,
      cooldownReduction: a.cooldownReduction,
      soulBonus: a.soulBonus,
      primaryHex: a.primaryHex,
      secondaryHex: a.secondaryHex,
    },
    bow: {
      uid: nextUid('b'),
      templateId: b.templateId,
      slot: 'bow',
      name: b.name,
      rarity: 'common',
      power: 11,
      enchantLevel: 0,
      flavor: b.flavor,
      perkLabel: b.perkLabel,
      salvageValue: 8,
      bowStyle: b.bowStyle,
      arrowDamage: b.baseDmg,
      arrowCount: b.arrowCount,
      piercing: b.piercing,
      primaryHex: b.primaryHex,
      secondaryHex: b.secondaryHex,
      glowHex: b.glowHex,
    },
  };
}

export function rollGearDrop(
  stage: StageId,
  difficulty: DifficultyTier,
  heroLevel: number,
  guaranteedRareOrBetter = false,
  preferredSlot?: GearSlot,
): GearItem {
  const slots: GearSlot[] = ['weapon', 'armor', 'bow'];
  const slot = preferredSlot ?? slots[Math.floor(Math.random() * slots.length)];
  const diff = DIFFICULTY_META[difficulty];

  const r = Math.random() + diff.lootBonus * 0.5 + (guaranteedRareOrBetter ? 0.34 : 0);
  const rarity: Rarity = r > 0.88 ? 'unique' : r > 0.48 ? 'rare' : 'common';

  const rarityMul = rarity === 'unique' ? 1.38 : rarity === 'rare' ? 1.18 : 1.0;
  const stagePower = STAGE_LEVEL_BASE[stage] + heroLevel * 1.4;
  const scale = (1 + (stagePower - 1) * 0.085) * rarityMul * (0.94 + Math.random() * 0.14);
  const power = Math.round(12 * scale + (rarity === 'unique' ? 8 : rarity === 'rare' ? 4 : 0));
  const salvageValue = Math.round((rarity === 'unique' ? 32 : rarity === 'rare' ? 18 : 9) + power * 0.45);

  if (slot === 'weapon') {
    const pool = WEAPON_TEMPLATES.filter(
      (t) =>
        rarity === 'unique' ||
        (rarity === 'rare' && t.rarityMin !== 'unique') ||
        t.rarityMin === 'common',
    );
    const tpl =
      rarity === 'unique' && Math.random() < 0.72
        ? pool.filter((p) => p.rarityMin === 'unique')[Math.floor(Math.random() * 2)] ?? pool[pool.length - 1]
        : pool[Math.floor(Math.random() * pool.length)];
    return {
      uid: nextUid('w'),
      templateId: tpl.templateId,
      slot: 'weapon',
      name: rarity === 'rare' && tpl.rarityMin === 'common' ? `Tempered ${tpl.name}` : tpl.name,
      rarity,
      power,
      enchantLevel: 0,
      flavor: tpl.flavor,
      perkLabel: tpl.perkLabel,
      salvageValue,
      weaponStyle: tpl.weaponStyle,
      damage: Math.round(tpl.baseDmg * scale),
      attackSpeed: tpl.attackSpeed,
      reach: tpl.reach,
      critChance: Math.min(0.55, tpl.critChance + (rarity === 'unique' ? 0.06 : 0)),
      burnDps: tpl.burnDps > 0 ? Math.round(tpl.burnDps * scale) : 0,
      cleaveAngle: tpl.cleaveAngle,
      primaryHex: tpl.primaryHex,
      secondaryHex: tpl.secondaryHex,
      glowHex: tpl.glowHex,
    };
  }

  if (slot === 'armor') {
    const pool = ARMOR_TEMPLATES.filter(
      (t) =>
        rarity === 'unique' ||
        (rarity === 'rare' && t.rarityMin !== 'unique') ||
        t.rarityMin === 'common',
    );
    const tpl =
      rarity === 'unique' && Math.random() < 0.72
        ? pool.filter((p) => p.rarityMin === 'unique')[Math.floor(Math.random() * 2)] ?? pool[pool.length - 1]
        : pool[Math.floor(Math.random() * pool.length)];
    return {
      uid: nextUid('a'),
      templateId: tpl.templateId,
      slot: 'armor',
      name: rarity === 'rare' && tpl.rarityMin === 'common' ? `Reinforced ${tpl.name}` : tpl.name,
      rarity,
      power,
      enchantLevel: 0,
      flavor: tpl.flavor,
      perkLabel: tpl.perkLabel,
      salvageValue,
      armorStyle: tpl.armorStyle,
      bonusHp: Math.round((tpl.baseHp + 15) * scale),
      damageReduction: Math.min(0.45, Number((tpl.damageReduction + (rarity === 'unique' ? 0.05 : 0)).toFixed(2))),
      moveSpeedBonus: tpl.moveSpeedBonus,
      cooldownReduction: tpl.cooldownReduction,
      soulBonus: tpl.soulBonus,
      primaryHex: tpl.primaryHex,
      secondaryHex: tpl.secondaryHex,
    };
  }

  const pool = BOW_TEMPLATES.filter(
    (t) =>
      rarity === 'unique' ||
      (rarity === 'rare' && t.rarityMin !== 'unique') ||
      t.rarityMin === 'common',
  );
  const tpl =
    rarity === 'unique' && Math.random() < 0.75
      ? BOW_TEMPLATES[2]
      : pool[Math.floor(Math.random() * pool.length)];
  return {
    uid: nextUid('b'),
    templateId: tpl.templateId,
    slot: 'bow',
    name: rarity === 'rare' && tpl.rarityMin === 'common' ? `Gilded ${tpl.name}` : tpl.name,
    rarity,
    power,
    enchantLevel: 0,
    flavor: tpl.flavor,
    perkLabel: tpl.perkLabel,
    salvageValue,
    bowStyle: tpl.bowStyle,
    arrowDamage: Math.round(tpl.baseDmg * scale),
    arrowCount: tpl.arrowCount,
    piercing: tpl.piercing,
    primaryHex: tpl.primaryHex,
    secondaryHex: tpl.secondaryHex,
    glowHex: tpl.glowHex,
  };
}

export function enchantGearItem(item: GearItem): GearItem {
  if (item.enchantLevel >= 3) return item;
  const nextLvl = item.enchantLevel + 1;
  const next: GearItem = {
    ...item,
    enchantLevel: nextLvl,
    power: item.power + 6,
    salvageValue: item.salvageValue + 12,
  };
  if (next.slot === 'weapon' && next.damage !== undefined) {
    next.damage = Math.round(next.damage * 1.18);
    next.critChance = Math.min(0.65, Number(((next.critChance ?? 0.1) + 0.04).toFixed(2)));
  } else if (next.slot === 'armor' && next.bonusHp !== undefined) {
    next.bonusHp = next.bonusHp + 22;
    next.damageReduction = Math.min(0.5, Number(((next.damageReduction ?? 0.05) + 0.03).toFixed(2)));
  } else if (next.slot === 'bow' && next.arrowDamage !== undefined) {
    next.arrowDamage = Math.round(next.arrowDamage * 1.2);
  }
  return next;
}

export function rarityColorHex(rarity: Rarity): number {
  if (rarity === 'unique') return 0xf97316;
  if (rarity === 'rare') return 0x34d399;
  return 0xe7e5e4;
}

export function rarityLabelColor(rarity: Rarity): string {
  if (rarity === 'unique') return '#fb923c';
  if (rarity === 'rare') return '#34d399';
  return '#d6d3d1';
}
