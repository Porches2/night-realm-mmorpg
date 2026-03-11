// Server-side game state management

const { v4: uuidv4 } = require('uuid');

// XP curve
function xpForLevel(level) {
  if (level <= 1) return 0;
  return Math.floor(100 * Math.pow(1.35, level - 1));
}

const LEVEL_CAP = 50;

const RARITY_DROP_RATES = { common: 0.60, uncommon: 0.25, rare: 0.10, epic: 0.04, legendary: 0.01 };
const RARITY_MULTIPLIERS = { common: 1.0, uncommon: 1.5, rare: 2.5, epic: 4.0, legendary: 7.0 };

const CLASS_STATS = {
  warrior:     { hp: 150, mp: 30, attack: 15, defense: 12, speed: 3 },
  archer:      { hp: 100, mp: 50, attack: 18, defense: 6,  speed: 5 },
  mage:        { hp: 80,  mp: 120, attack: 22, defense: 4, speed: 4 },
  rogue:       { hp: 90,  mp: 40, attack: 20, defense: 5,  speed: 6 },
  paladin:     { hp: 130, mp: 60, attack: 12, defense: 14, speed: 3 },
  dark_knight: { hp: 120, mp: 70, attack: 19, defense: 10, speed: 4 },
};

const MAP_WIDTH = 40;
const MAP_HEIGHT = 30;
const TILE_SIZE = 32;
const SPAWN_POINT = { x: 5, y: 5 };

const MONSTER_TEMPLATES = [
  { name: 'Slime', type: 'slime', hp: 30, attack: 5, defense: 2, xp_reward: 15, gold_reward: 5, token_reward: 1 },
  { name: 'Goblin', type: 'goblin', hp: 60, attack: 10, defense: 5, xp_reward: 35, gold_reward: 12, token_reward: 2 },
  { name: 'Skeleton', type: 'skeleton', hp: 100, attack: 18, defense: 8, xp_reward: 75, gold_reward: 25, token_reward: 3 },
  { name: 'Dragon Whelp', type: 'dragon_whelp', hp: 200, attack: 30, defense: 15, xp_reward: 200, gold_reward: 80, token_reward: 8 },
  { name: 'Dark Knight Boss', type: 'dark_knight_boss', hp: 500, attack: 50, defense: 25, xp_reward: 600, gold_reward: 300, token_reward: 25 },
];

const MOUNT_TEMPLATES = [
  { name: 'Brown Horse', type: 'horse', speed_buff: 2, attack_buff: 0, defense_buff: 1, rarity: 'common' },
  { name: 'Shadow Wolf', type: 'wolf', speed_buff: 3, attack_buff: 3, defense_buff: 0, rarity: 'uncommon' },
  { name: 'Fire Dragon', type: 'dragon', speed_buff: 4, attack_buff: 5, defense_buff: 3, rarity: 'epic' },
  { name: 'Ice Phoenix', type: 'phoenix', speed_buff: 5, attack_buff: 4, defense_buff: 5, rarity: 'legendary' },
];

const WEAPON_NAMES = {
  warrior: ['Broadsword', 'Battle Axe', 'War Hammer', 'Claymore', 'Executioner'],
  archer: ['Longbow', 'Crossbow', 'Recurve Bow', 'Siege Bow', 'Phantom Bow'],
  mage: ['Oak Staff', 'Crystal Wand', 'Arcane Rod', 'Void Scepter', 'Celestial Staff'],
  rogue: ['Iron Dagger', 'Shadow Blade', 'Venom Fang', 'Eclipse Edge', 'Deaths Whisper'],
  paladin: ['Holy Mace', 'Blessed Hammer', 'Divine Flail', 'Sacred Blade', 'Judgment'],
  dark_knight: ['Dark Blade', 'Cursed Axe', 'Soul Reaver', 'Abyssal Edge', 'Doom Bringer'],
};

function rollRarity() {
  const roll = Math.random();
  let c = 0;
  for (const [rarity, rate] of [['legendary', 0.01], ['epic', 0.04], ['rare', 0.10], ['uncommon', 0.25], ['common', 0.60]]) {
    c += rate;
    if (roll < c) return rarity;
  }
  return 'common';
}

function generateWeapon(playerClass, rarity) {
  const names = WEAPON_NAMES[playerClass] || WEAPON_NAMES.warrior;
  const idx = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }[rarity];
  const baseAtk = 5 + idx * 8;
  return {
    item_id: uuidv4(),
    name: names[idx],
    type: 'weapon',
    rarity,
    attack_power: Math.floor(baseAtk * RARITY_MULTIPLIERS[rarity]),
    defense: 0,
    speed_bonus: rarity === 'legendary' ? 1 : 0,
    description: `A ${rarity} ${names[idx]}`,
  };
}

function generateLoot(monsterLevel) {
  const rarity = rollRarity();
  const types = ['weapon', 'armor', 'consumable', 'material'];
  const type = types[Math.floor(Math.random() * types.length)];
  const ridx = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }[rarity];

  if (type === 'consumable') {
    return { item_id: uuidv4(), name: ['Health Potion', 'Greater Health Potion', 'Elixir of Life', 'Divine Elixir', 'Phoenix Tear'][ridx], type: 'consumable', rarity, attack_power: 0, defense: 0, speed_bonus: 0, description: `Restores ${Math.floor(20 * RARITY_MULTIPLIERS[rarity])} HP` };
  }
  if (type === 'material') {
    return { item_id: uuidv4(), name: ['Iron Ore', 'Magic Crystal', 'Dragon Scale', 'Shadow Essence', 'Celestial Shard'][ridx], type: 'material', rarity, attack_power: 0, defense: 0, speed_bonus: 0, description: `A ${rarity} crafting material` };
  }
  if (type === 'armor') {
    return { item_id: uuidv4(), name: ['Leather Vest', 'Chain Mail', 'Plate Armor', 'Shadow Cloak', 'Dragon Armor'][ridx], type: 'armor', rarity, attack_power: 0, defense: Math.floor((3 + ridx * 5) * RARITY_MULTIPLIERS[rarity]), speed_bonus: 0, description: `A ${rarity} piece of armor` };
  }
  return generateWeapon('warrior', rarity);
}

class GameState {
  constructor() {
    this.players = new Map();
    this.monsters = new Map();
    this.lootDrops = new Map();
    this.chatMessages = [];
    this.tileMap = this.generateMap();
    this.spawnMonsters();
  }

  generateMap() {
    const map = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      const row = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        // 0 = grass, 1 = dirt, 2 = stone, 3 = water, 4 = safe_zone
        if (x < 10 && y < 10) row.push(4); // safe zone
        else if (Math.random() < 0.05) row.push(3); // water
        else if (Math.random() < 0.15) row.push(2); // stone
        else if (Math.random() < 0.3) row.push(1); // dirt
        else row.push(0); // grass
      }
      map.push(row);
    }
    return map;
  }

  spawnMonsters() {
    const zones = [
      { x: 12, y: 0, w: 14, h: 14, levels: [0, 1] },
      { x: 26, y: 0, w: 14, h: 14, levels: [1, 2] },
      { x: 0, y: 14, w: 20, h: 16, levels: [2, 3] },
      { x: 20, y: 14, w: 20, h: 16, levels: [3, 4] },
    ];

    for (const zone of zones) {
      const monsterCount = 6;
      for (let i = 0; i < monsterCount; i++) {
        const templateIdx = zone.levels[Math.floor(Math.random() * zone.levels.length)];
        const template = MONSTER_TEMPLATES[templateIdx];
        const mx = zone.x + Math.floor(Math.random() * zone.w);
        const my = zone.y + Math.floor(Math.random() * zone.h);
        const levelMultiplier = 1 + Math.random() * 0.5;
        const monster = {
          id: uuidv4(),
          name: template.name,
          type: template.type,
          level: templateIdx * 10 + Math.floor(Math.random() * 10) + 1,
          hp: Math.floor(template.hp * levelMultiplier),
          max_hp: Math.floor(template.hp * levelMultiplier),
          attack: Math.floor(template.attack * levelMultiplier),
          defense: Math.floor(template.defense * levelMultiplier),
          x: mx,
          y: my,
          spawn_x: mx,
          spawn_y: my,
          xp_reward: Math.floor(template.xp_reward * levelMultiplier),
          gold_reward: Math.floor(template.gold_reward * levelMultiplier),
          token_reward: template.token_reward,
          alive: true,
          target_player: null,
          respawn_time: 15000,
          last_attack: 0,
        };
        this.monsters.set(monster.id, monster);
      }
    }
  }

  createPlayer(id, username, playerClass) {
    const stats = CLASS_STATS[playerClass] || CLASS_STATS.warrior;
    const starterWeapon = generateWeapon(playerClass, 'common');
    const player = {
      id,
      username,
      class: playerClass,
      level: 1,
      xp: 0,
      xp_to_next: xpForLevel(2),
      hp: stats.hp,
      max_hp: stats.hp,
      mp: stats.mp,
      max_mp: stats.mp,
      attack: stats.attack,
      defense: stats.defense,
      speed: stats.speed,
      gold: 100,
      gacha_tokens: 5,
      x: SPAWN_POINT.x,
      y: SPAWN_POINT.y,
      inventory: [starterWeapon],
      equipped_weapon: starterWeapon,
      equipped_armor: null,
      mount: null,
      mounted: false,
      mounts: [MOUNT_TEMPLATES[0]], // Start with a horse
      alive: true,
      last_attack: 0,
      direction: 'down',
    };
    this.players.set(id, player);
    return player;
  }

  removePlayer(id) {
    this.players.delete(id);
  }

  movePlayer(id, x, y, direction) {
    const player = this.players.get(id);
    if (!player || !player.alive) return null;
    // Clamp to map bounds
    player.x = Math.max(0, Math.min(MAP_WIDTH - 1, x));
    player.y = Math.max(0, Math.min(MAP_HEIGHT - 1, y));
    player.direction = direction || player.direction;
    // Check water tiles
    if (this.tileMap[player.y] && this.tileMap[player.y][player.x] === 3) {
      player.x = Math.max(0, Math.min(MAP_WIDTH - 1, x - (direction === 'right' ? 1 : direction === 'left' ? -1 : 0)));
      player.y = Math.max(0, Math.min(MAP_HEIGHT - 1, y - (direction === 'down' ? 1 : direction === 'up' ? -1 : 0)));
    }
    return player;
  }

  playerAttack(playerId) {
    const player = this.players.get(playerId);
    if (!player || !player.alive) return [];

    const now = Date.now();
    if (now - player.last_attack < 500) return []; // attack cooldown
    player.last_attack = now;

    const results = [];
    const attackRange = 1.5;
    const weaponMult = player.equipped_weapon ? RARITY_MULTIPLIERS[player.equipped_weapon.rarity] : 1;
    const mountAtkBuff = player.mounted && player.mount ? player.mount.attack_buff : 0;
    const totalAttack = player.attack + (player.equipped_weapon ? player.equipped_weapon.attack_power : 0) + mountAtkBuff;

    for (const [mid, monster] of this.monsters) {
      if (!monster.alive) continue;
      const dist = Math.sqrt((monster.x - player.x) ** 2 + (monster.y - player.y) ** 2);
      if (dist <= attackRange) {
        const baseDmg = Math.max(1, totalAttack * weaponMult - monster.defense * 0.5);
        const damage = Math.floor(baseDmg * (0.8 + Math.random() * 0.4));
        monster.hp -= damage;

        results.push({ monster_id: mid, damage, monster_hp: monster.hp });

        if (monster.hp <= 0) {
          monster.alive = false;
          monster.hp = 0;

          // Rewards
          player.xp += monster.xp_reward;
          player.gold += monster.gold_reward;
          player.gacha_tokens += monster.token_reward;

          // Level up check
          while (player.xp >= player.xp_to_next && player.level < LEVEL_CAP) {
            player.level++;
            player.xp -= player.xp_to_next;
            player.xp_to_next = xpForLevel(player.level + 1);
            const classStats = CLASS_STATS[player.class];
            player.max_hp += Math.floor(classStats.hp * 0.1);
            player.hp = player.max_hp;
            player.max_mp += Math.floor(classStats.mp * 0.1);
            player.mp = player.max_mp;
            player.attack += Math.floor(classStats.attack * 0.08);
            player.defense += Math.floor(classStats.defense * 0.08);
          }

          // Generate loot drop
          if (Math.random() < 0.6) {
            const loot = generateLoot(monster.level);
            if (loot) {
              const drop = { id: uuidv4(), item: loot, x: monster.x, y: monster.y, dropped_at: Date.now() };
              this.lootDrops.set(drop.id, drop);
              results.push({ type: 'loot_drop', loot: drop });
            }
          }

          results.push({ type: 'monster_killed', monster_id: mid, rewards: { xp: monster.xp_reward, gold: monster.gold_reward, tokens: monster.token_reward } });

          // Schedule respawn
          setTimeout(() => {
            monster.hp = monster.max_hp;
            monster.alive = true;
            monster.x = monster.spawn_x + Math.floor(Math.random() * 3) - 1;
            monster.y = monster.spawn_y + Math.floor(Math.random() * 3) - 1;
            monster.target_player = null;
          }, monster.respawn_time);
        }
      }
    }
    return results;
  }

  monsterTick() {
    const results = [];
    for (const [mid, monster] of this.monsters) {
      if (!monster.alive) continue;

      // Find nearest player
      let nearest = null;
      let nearestDist = 6; // aggro range
      for (const [pid, player] of this.players) {
        if (!player.alive) continue;
        const dist = Math.sqrt((monster.x - player.x) ** 2 + (monster.y - player.y) ** 2);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = player;
        }
      }

      if (nearest) {
        monster.target_player = nearest.id;
        // Move toward player
        if (nearestDist > 1) {
          const dx = nearest.x - monster.x;
          const dy = nearest.y - monster.y;
          const step = 0.3;
          monster.x += Math.sign(dx) * Math.min(step, Math.abs(dx));
          monster.y += Math.sign(dy) * Math.min(step, Math.abs(dy));
        }

        // Attack player if in range
        const now = Date.now();
        if (nearestDist <= 1.2 && now - monster.last_attack > 1000) {
          monster.last_attack = now;
          const mountDefBuff = nearest.mounted && nearest.mount ? nearest.mount.defense_buff : 0;
          const totalDef = nearest.defense + (nearest.equipped_armor ? nearest.equipped_armor.defense : 0) + mountDefBuff;
          const damage = Math.max(1, Math.floor((monster.attack - totalDef * 0.5) * (0.8 + Math.random() * 0.4)));
          nearest.hp -= damage;
          results.push({ type: 'damage_to_player', player_id: nearest.id, monster_id: mid, damage, player_hp: nearest.hp });

          if (nearest.hp <= 0) {
            nearest.hp = 0;
            nearest.alive = false;
            results.push({ type: 'player_died', player_id: nearest.id });
          }
        }
      } else {
        monster.target_player = null;
        // Wander randomly
        if (Math.random() < 0.02) {
          monster.x += (Math.random() - 0.5) * 2;
          monster.y += (Math.random() - 0.5) * 2;
          monster.x = Math.max(0, Math.min(MAP_WIDTH - 1, monster.x));
          monster.y = Math.max(0, Math.min(MAP_HEIGHT - 1, monster.y));
        }
      }
    }
    return results;
  }

  pickupLoot(playerId, lootId) {
    const player = this.players.get(playerId);
    const loot = this.lootDrops.get(lootId);
    if (!player || !loot) return null;

    const dist = Math.sqrt((loot.x - player.x) ** 2 + (loot.y - player.y) ** 2);
    if (dist > 2) return null;

    player.inventory.push(loot.item);
    this.lootDrops.delete(lootId);
    return loot.item;
  }

  gachaDraw(playerId, useTokens) {
    const player = this.players.get(playerId);
    if (!player) return null;

    const cost = useTokens ? 3 : 50;
    if (useTokens && player.gacha_tokens < cost) return null;
    if (!useTokens && player.gold < cost) return null;

    if (useTokens) player.gacha_tokens -= cost;
    else player.gold -= cost;

    const rarity = rollRarity();
    const weapon = generateWeapon(player.class, rarity);
    player.inventory.push(weapon);
    return weapon;
  }

  equipItem(playerId, itemId) {
    const player = this.players.get(playerId);
    if (!player) return null;

    const item = player.inventory.find(i => i.item_id === itemId);
    if (!item) return null;

    if (item.type === 'weapon') {
      player.equipped_weapon = item;
    } else if (item.type === 'armor') {
      player.equipped_armor = item;
    }
    return player;
  }

  toggleMount(playerId, mountIndex) {
    const player = this.players.get(playerId);
    if (!player) return null;

    if (player.mounted) {
      player.mounted = false;
      player.mount = null;
    } else if (mountIndex !== undefined && player.mounts[mountIndex]) {
      player.mounted = true;
      player.mount = player.mounts[mountIndex];
    }
    return player;
  }

  respawnPlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return null;
    player.alive = true;
    player.hp = player.max_hp;
    player.mp = player.max_mp;
    player.x = SPAWN_POINT.x;
    player.y = SPAWN_POINT.y;
    return player;
  }

  getWorldState() {
    return {
      players: Object.fromEntries(this.players),
      monsters: Object.fromEntries(this.monsters),
      lootDrops: Object.fromEntries(this.lootDrops),
      tileMap: this.tileMap,
    };
  }
}

module.exports = { GameState, MOUNT_TEMPLATES };
