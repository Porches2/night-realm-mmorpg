# Night Realm - 2D Pixel MMORPG Browser Prototype

A Night Crows-inspired 2D pixel MMORPG playable in the browser with real-time multiplayer.

## Features

- **6 Classes**: Warrior, Archer, Mage, Rogue, Paladin, Dark Knight
- **Level Progression**: Night Crows-style exponential XP curve (cap: Lv50)
- **Real-time Combat**: Attack monsters, dodge damage, farm XP and gold
- **Gacha Weapon System**: Draw weapons with rarity probabilities (Common→Legendary)
- **Loot Drops**: Monsters drop weapons, armor, consumables, materials
- **Inventory System**: Equip weapons/armor, view stats, rarity-colored items
- **Mount System**: Horse, Wolf, Dragon, Phoenix — each gives speed/attack/defense buffs
- **Multiplayer**: Real-time WebSocket sync — movement, combat, chat, loot
- **Chat System**: In-game chat with username tags

## Quick Start

### 1. Start the Server

```bash
cd server
npm install
node server.js
```

Server runs on `http://localhost:3001`

### 2. Start the Client

```bash
cd client
npm install
npm run dev
```

Client runs on `http://localhost:3000`

### 3. Play

1. Open `http://localhost:3000` in your browser
2. Enter a character name and select a class
3. Click "Enter the Realm"
4. Use **WASD** to move, **SPACE** to attack, **E** to pick up loot
5. Open multiple tabs to simulate multiplayer

## Controls

| Key | Action |
|-----|--------|
| W/A/S/D | Move |
| SPACE | Attack |
| E | Pick up loot |
| R | Respawn (when dead) |

## Game Systems

### Classes
| Class | HP | MP | ATK | DEF | SPD |
|-------|----|----|-----|-----|-----|
| Warrior | 150 | 30 | 15 | 12 | 3 |
| Archer | 100 | 50 | 18 | 6 | 5 |
| Mage | 80 | 120 | 22 | 4 | 4 |
| Rogue | 90 | 40 | 20 | 5 | 6 |
| Paladin | 130 | 60 | 12 | 14 | 3 |
| Dark Knight | 120 | 70 | 19 | 10 | 4 |

### Gacha Draw Rates
- Common: 60%
- Uncommon: 25%
- Rare: 10%
- Epic: 4%
- Legendary: 1%

### Map Zones
- **Safe Zone** (top-left): No monsters, spawn area
- **Zone 1** (Lv 1-10): Slimes & Goblins
- **Zone 2** (Lv 10-25): Goblins & Skeletons
- **Zone 3** (Lv 15-35): Skeletons & Dragon Whelps
- **Zone 4** (Lv 30-50): Dragon Whelps & Dark Knight Boss

### Mounts
| Mount | Speed | ATK | DEF | Rarity |
|-------|-------|-----|-----|--------|
| Brown Horse | +2 | +0 | +1 | Common |
| Shadow Wolf | +3 | +3 | +0 | Uncommon |
| Fire Dragon | +4 | +5 | +3 | Epic |
| Ice Phoenix | +5 | +4 | +5 | Legendary |

## Tech Stack

- **Frontend**: Next.js, React, Phaser 3, Tailwind CSS
- **Backend**: Node.js, Express, WebSocket (ws)
- **Multiplayer**: WebSocket real-time sync

## Deploy to Vercel (Frontend)

1. Push the `client` folder to a GitHub repo
2. Import the repo in [Vercel](https://vercel.com)
3. Set root directory to `client`
4. Set the `NEXT_PUBLIC_WS_URL` env var to your server WebSocket URL
5. Deploy

The backend must be hosted separately (e.g., Railway, Render, or a VPS).

## Future Roadmap

- Persistent database (Supabase/PostgreSQL)
- PvP arena system
- Guild/party system
- Skill trees per class
- Crafting system
- World boss events
- Trading system between players
- Equipment enhancement/upgrade system
- Dungeon instances
- Leaderboard UI
