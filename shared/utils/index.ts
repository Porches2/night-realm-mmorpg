import { Rarity, RARITY_DROP_RATES, Item, RARITY_MULTIPLIERS } from '../types';

export function rollRarity(): Rarity {
  const roll = Math.random();
  let cumulative = 0;
  const entries: [Rarity, number][] = [
    ['legendary', RARITY_DROP_RATES.legendary],
    ['epic', RARITY_DROP_RATES.epic],
    ['rare', RARITY_DROP_RATES.rare],
    ['uncommon', RARITY_DROP_RATES.uncommon],
    ['common', RARITY_DROP_RATES.common],
  ];
  for (const [rarity, rate] of entries) {
    cumulative += rate;
    if (roll < cumulative) return rarity;
  }
  return 'common';
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

export function calculateDamage(attackerAtk: number, defenderDef: number, weaponMultiplier: number): number {
  const baseDmg = Math.max(1, attackerAtk * weaponMultiplier - defenderDef * 0.5);
  const variance = 0.8 + Math.random() * 0.4; // 80-120% variance
  return Math.floor(baseDmg * variance);
}

const WEAPON_NAMES: Record<string, string[]> = {
  warrior: ['Broadsword', 'Battle Axe', 'War Hammer', 'Claymore', 'Executioner'],
  archer: ['Longbow', 'Crossbow', 'Recurve Bow', 'Siege Bow', 'Phantom Bow'],
  mage: ['Oak Staff', 'Crystal Wand', 'Arcane Rod', 'Void Scepter', 'Celestial Staff'],
  rogue: ['Iron Dagger', 'Shadow Blade', 'Venom Fang', 'Eclipse Edge', 'Deaths Whisper'],
  paladin: ['Holy Mace', 'Blessed Hammer', 'Divine Flail', 'Sacred Blade', 'Judgment'],
  dark_knight: ['Dark Blade', 'Cursed Axe', 'Soul Reaver', 'Abyssal Edge', 'Doom Bringer'],
};

const RARITY_WEAPON_INDEX: Record<Rarity, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4,
};

export function generateWeapon(playerClass: string, rarity: Rarity): Item {
  const names = WEAPON_NAMES[playerClass] || WEAPON_NAMES.warrior;
  const idx = RARITY_WEAPON_INDEX[rarity];
  const baseAtk = 5 + idx * 8;
  return {
    item_id: generateId(),
    name: names[idx],
    type: 'weapon',
    rarity,
    attack_power: Math.floor(baseAtk * RARITY_MULTIPLIERS[rarity]),
    defense: 0,
    speed_bonus: rarity === 'legendary' ? 1 : 0,
    description: `A ${rarity} ${names[idx]} for ${playerClass}s`,
  };
}

export function generateLoot(monsterLevel: number): Item | null {
  const rarity = rollRarity();
  const types: Item['type'][] = ['weapon', 'armor', 'consumable', 'material'];
  const type = types[Math.floor(Math.random() * types.length)];

  if (type === 'consumable') {
    return {
      item_id: generateId(),
      name: rarity === 'common' ? 'Health Potion' : rarity === 'uncommon' ? 'Greater Health Potion' : 'Elixir of Life',
      type: 'consumable',
      rarity,
      attack_power: 0,
      defense: 0,
      speed_bonus: 0,
      description: `Restores ${20 * RARITY_MULTIPLIERS[rarity]} HP`,
    };
  }

  if (type === 'material') {
    return {
      item_id: generateId(),
      name: ['Iron Ore', 'Magic Crystal', 'Dragon Scale', 'Shadow Essence', 'Celestial Shard'][RARITY_WEAPON_INDEX[rarity]],
      type: 'material',
      rarity,
      attack_power: 0,
      defense: 0,
      speed_bonus: 0,
      description: `A ${rarity} crafting material`,
    };
  }

  if (type === 'armor') {
    return {
      item_id: generateId(),
      name: ['Leather Vest', 'Chain Mail', 'Plate Armor', 'Shadow Cloak', 'Dragon Armor'][RARITY_WEAPON_INDEX[rarity]],
      type: 'armor',
      rarity,
      attack_power: 0,
      defense: Math.floor((3 + RARITY_WEAPON_INDEX[rarity] * 5) * RARITY_MULTIPLIERS[rarity]),
      speed_bonus: 0,
      description: `A ${rarity} piece of armor`,
    };
  }

  return generateWeapon('warrior', rarity);
}
