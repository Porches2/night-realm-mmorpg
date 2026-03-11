const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const { GameState, MOUNT_TEMPLATES } = require('./models/GameState');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const gameState = new GameState();
const clients = new Map(); // ws -> playerId

function broadcast(message, exclude) {
  const data = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client !== exclude && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

function broadcastAll(message) {
  const data = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

wss.on('connection', (ws) => {
  console.log('New client connected');

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {
      case 'player_join': {
        const player = gameState.createPlayer(msg.payload.id, msg.payload.username, msg.payload.class);
        clients.set(ws, player.id);

        // Send world state to new player
        ws.send(JSON.stringify({ type: 'world_state', payload: gameState.getWorldState(), timestamp: Date.now() }));

        // Broadcast join to others
        broadcast({ type: 'player_join', payload: player, timestamp: Date.now() }, ws);
        console.log(`${player.username} (${player.class}) joined the game`);
        break;
      }

      case 'player_move': {
        const playerId = clients.get(ws);
        const player = gameState.movePlayer(playerId, msg.payload.x, msg.payload.y, msg.payload.direction);
        if (player) {
          broadcast({ type: 'player_move', payload: { id: playerId, x: player.x, y: player.y, direction: player.direction, mounted: player.mounted }, timestamp: Date.now() }, ws);
        }
        break;
      }

      case 'player_attack': {
        const attackerId = clients.get(ws);
        const results = gameState.playerAttack(attackerId);
        const player = gameState.players.get(attackerId);

        for (const result of results) {
          if (result.type === 'monster_killed') {
            broadcastAll({ type: 'monster_killed', payload: result, timestamp: Date.now() });
          } else if (result.type === 'loot_drop') {
            broadcastAll({ type: 'loot_drop', payload: result.loot, timestamp: Date.now() });
          } else if (result.monster_id) {
            broadcastAll({ type: 'damage_dealt', payload: result, timestamp: Date.now() });
          }
        }

        if (player) {
          ws.send(JSON.stringify({ type: 'player_update', payload: player, timestamp: Date.now() }));
        }
        break;
      }

      case 'loot_pickup': {
        const pid = clients.get(ws);
        const item = gameState.pickupLoot(pid, msg.payload.loot_id);
        if (item) {
          ws.send(JSON.stringify({ type: 'loot_pickup', payload: { item, loot_id: msg.payload.loot_id }, timestamp: Date.now() }));
          broadcast({ type: 'loot_pickup', payload: { loot_id: msg.payload.loot_id }, timestamp: Date.now() }, ws);
          const p = gameState.players.get(pid);
          if (p) ws.send(JSON.stringify({ type: 'player_update', payload: p, timestamp: Date.now() }));
        }
        break;
      }

      case 'gacha_draw': {
        const gid = clients.get(ws);
        const weapon = gameState.gachaDraw(gid, msg.payload.use_tokens);
        if (weapon) {
          const p = gameState.players.get(gid);
          ws.send(JSON.stringify({ type: 'gacha_draw', payload: { weapon, player: p }, timestamp: Date.now() }));
        }
        break;
      }

      case 'equip_item': {
        const eid = clients.get(ws);
        const updated = gameState.equipItem(eid, msg.payload.item_id);
        if (updated) {
          ws.send(JSON.stringify({ type: 'player_update', payload: updated, timestamp: Date.now() }));
          broadcast({ type: 'player_update', payload: { id: updated.id, equipped_weapon: updated.equipped_weapon, equipped_armor: updated.equipped_armor }, timestamp: Date.now() }, ws);
        }
        break;
      }

      case 'mount_toggle': {
        const mid = clients.get(ws);
        const mountedPlayer = gameState.toggleMount(mid, msg.payload.mount_index);
        if (mountedPlayer) {
          ws.send(JSON.stringify({ type: 'player_update', payload: mountedPlayer, timestamp: Date.now() }));
          broadcast({ type: 'player_update', payload: { id: mountedPlayer.id, mounted: mountedPlayer.mounted, mount: mountedPlayer.mount, x: mountedPlayer.x, y: mountedPlayer.y }, timestamp: Date.now() }, ws);
        }
        break;
      }

      case 'player_respawn': {
        const rid = clients.get(ws);
        const respawned = gameState.respawnPlayer(rid);
        if (respawned) {
          ws.send(JSON.stringify({ type: 'player_update', payload: respawned, timestamp: Date.now() }));
          broadcast({ type: 'player_respawn', payload: { id: respawned.id, x: respawned.x, y: respawned.y }, timestamp: Date.now() }, ws);
        }
        break;
      }

      case 'chat_message': {
        const chatId = clients.get(ws);
        const player = gameState.players.get(chatId);
        if (player) {
          const chatMsg = { id: Date.now().toString(), sender: player.username, message: msg.payload.message, timestamp: Date.now() };
          gameState.chatMessages.push(chatMsg);
          if (gameState.chatMessages.length > 100) gameState.chatMessages.shift();
          broadcastAll({ type: 'chat_message', payload: chatMsg, timestamp: Date.now() });
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    const playerId = clients.get(ws);
    if (playerId) {
      console.log(`Player ${playerId} disconnected`);
      gameState.removePlayer(playerId);
      clients.delete(ws);
      broadcast({ type: 'player_leave', payload: { id: playerId }, timestamp: Date.now() });
    }
  });
});

// Monster AI tick - every 500ms
setInterval(() => {
  const results = gameState.monsterTick();
  for (const result of results) {
    if (result.type === 'damage_to_player') {
      broadcastAll({ type: 'damage_dealt', payload: { player_id: result.player_id, monster_id: result.monster_id, damage: result.damage, player_hp: result.player_hp, target: 'player' }, timestamp: Date.now() });
    }
    if (result.type === 'player_died') {
      broadcastAll({ type: 'player_died', payload: { id: result.player_id }, timestamp: Date.now() });
    }
  }

  // Broadcast monster positions
  const monstersData = {};
  for (const [id, m] of gameState.monsters) {
    monstersData[id] = { id: m.id, x: m.x, y: m.y, hp: m.hp, max_hp: m.max_hp, alive: m.alive, name: m.name, type: m.type, level: m.level };
  }
  broadcastAll({ type: 'monster_update', payload: monstersData, timestamp: Date.now() });
}, 500);

// Cleanup old loot drops (60 seconds)
setInterval(() => {
  const now = Date.now();
  for (const [id, loot] of gameState.lootDrops) {
    if (now - loot.dropped_at > 60000) {
      gameState.lootDrops.delete(id);
      broadcastAll({ type: 'loot_pickup', payload: { loot_id: id }, timestamp: Date.now() });
    }
  }
}, 10000);

// REST endpoints
app.get('/api/health', (req, res) => res.json({ status: 'ok', players: gameState.players.size }));
app.get('/api/leaderboard', (req, res) => {
  const players = Array.from(gameState.players.values())
    .sort((a, b) => b.level - a.level || b.xp - a.xp)
    .slice(0, 10)
    .map(p => ({ username: p.username, class: p.class, level: p.level }));
  res.json(players);
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`MMORPG Server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
  console.log(`Monsters spawned: ${gameState.monsters.size}`);
});
