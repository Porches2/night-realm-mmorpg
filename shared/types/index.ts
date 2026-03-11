// Shared types for MMORPG

export type PlayerClass = 'warrior' | 'archer' | 'mage' | 'rogue' | 'paladin' | 'dark_knight';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#9d9d9d',
  uncommon: '#1eff00',
  rare: '#0070dd',
  epic: '#a335ee',
  legendary: '#ff8000',
};

export const RARITY_DROP_RATES: Record<Rarity, number> = {
  common: 0.60,
  uncommon: 0.25,
  rare: 0.10,
  epic: 0.04,
  legendary: 0.01,
};

export const RARITY_MULTIPLIERS: Record<Rarity, number> = {
  common: 1.0,
  uncommon: 1.5,
  rare: 2.5,
  epic: 4.0,
  legendary: 7.0,
};

export interface Item {
  item_id: string;
  name: string;
  type: 'weapon' | 'armor' | 'consumable' | 'material';
  rarity: Rarity;
  attack_power: number;
  defense: number;
  speed_bonus: number;
  description: string;
}

export interface MountData {
  mount_id: string;
  name: string;
  type: 'horse' | 'wolf' | 'dragon' | 'phoenix';
  speed_buff: number;
  attack_buff: number;
  defense_buff: number;
  rarity: Rarity;
}

export interface PlayerData {
  id: string;
  username: string;
  class: PlayerClass;
  level: number;
  xp: number;
  xp_to_next: number;
  hp: number;
  max_hp: number;
  mp: number;
  max_mp: number;
  attack: number;
  defense: number;
  speed: number;
  gold: number;
  gacha_tokens: number;
  x: number;
  y: number;
  inventory: Item[];
  equipped_weapon: Item | null;
  equipped_armor: Item | null;
  mount: MountData | null;
  mounted: boolean;
  mounts: MountData[];
  alive: boolean;
}

export interface MonsterData {
  id: string;
  name: string;
  type: 'slime' | 'goblin' | 'skeleton' | 'dragon_whelp' | 'dark_knight_boss';
  level: number;
  hp: number;
  max_hp: number;
  attack: number;
  defense: number;
  x: number;
  y: number;
  xp_reward: number;
  gold_reward: number;
  token_reward: number;
  alive: boolean;
  target_player: string | null;
  spawn_x: number;
  spawn_y: number;
  respawn_time: number;
}

export interface LootDrop {
  id: string;
  item: Item;
  x: number;
  y: number;
  dropped_at: number;
}

export interface ChatMessage {
  id: string;
  sender: string;
  message: string;
  timestamp: number;
}

export const CLASS_STATS: Record<PlayerClass, { hp: number; mp: number; attack: number; defense: number; speed: number; description: string }> = {
  warrior: { hp: 150, mp: 30, attack: 15, defense: 12, speed: 3, description: 'Heavy melee fighter with high HP and defense' },
  archer: { hp: 100, mp: 50, attack: 18, defense: 6, speed: 5, description: 'Ranged attacker with high speed and precision' },
  mage: { hp: 80, mp: 120, attack: 22, defense: 4, speed: 4, description: 'Powerful spellcaster with devastating AoE' },
  rogue: { hp: 90, mp: 40, attack: 20, defense: 5, speed: 6, description: 'Swift assassin with critical hit mastery' },
  paladin: { hp: 130, mp: 60, attack: 12, defense: 14, speed: 3, description: 'Holy knight with healing and strong defense' },
  dark_knight: { hp: 120, mp: 70, attack: 19, defense: 10, speed: 4, description: 'Corrupted warrior harnessing dark power' },
};

// Night Crows style XP curve - exponential growth
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(100 * Math.pow(1.35, level - 1));
}

export const LEVEL_CAP = 50;

export const TILE_SIZE = 32;
export const MAP_WIDTH = 40;
export const MAP_HEIGHT = 30;

// Zones
export const SAFE_ZONE = { x: 0, y: 0, w: 10, h: 10 };
export const MONSTER_ZONES = [
  { x: 12, y: 0, w: 14, h: 14, monster_level: [1, 5] },
  { x: 26, y: 0, w: 14, h: 14, monster_level: [5, 15] },
  { x: 0, y: 14, w: 20, h: 16, monster_level: [10, 25] },
  { x: 20, y: 14, w: 20, h: 16, monster_level: [20, 40] },
];
export const SPAWN_POINT = { x: 5, y: 5 };

// WebSocket message types
export type WSMessageType =
  | 'player_join'
  | 'player_leave'
  | 'player_move'
  | 'player_attack'
  | 'player_died'
  | 'player_respawn'
  | 'monster_update'
  | 'monster_killed'
  | 'loot_drop'
  | 'loot_pickup'
  | 'gacha_draw'
  | 'equip_item'
  | 'mount_toggle'
  | 'chat_message'
  | 'world_state'
  | 'player_update'
  | 'damage_dealt';

export interface WSMessage {
  type: WSMessageType;
  payload: any;
  timestamp: number;
}
