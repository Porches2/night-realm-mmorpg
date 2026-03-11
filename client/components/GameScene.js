import Phaser from 'phaser';

const TILE_SIZE = 32;
const MAP_WIDTH = 40;
const MAP_HEIGHT = 30;

const TILE_COLORS = {
  0: 0x4a7c3f, // grass
  1: 0x8b7355, // dirt
  2: 0x696969, // stone
  3: 0x2266aa, // water
  4: 0x5a9a4f, // safe zone (brighter grass)
};

const CLASS_COLORS = {
  warrior: 0xcc3333,
  archer: 0x33cc33,
  mage: 0x3366ff,
  rogue: 0x9933cc,
  paladin: 0xffcc00,
  dark_knight: 0x660066,
};

const MONSTER_COLORS = {
  slime: 0x44ff44,
  goblin: 0x886622,
  skeleton: 0xcccccc,
  dragon_whelp: 0xff4444,
  dark_knight_boss: 0x440044,
};

const MOUNT_COLORS = {
  horse: 0x8B4513,
  wolf: 0x555555,
  dragon: 0xFF4500,
  phoenix: 0xFFD700,
};

const RARITY_COLORS_HEX = {
  common: 0x9d9d9d,
  uncommon: 0x1eff00,
  rare: 0x0070dd,
  epic: 0xa335ee,
  legendary: 0xff8000,
};

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.otherPlayers = {};
    this.monsterSprites = {};
    this.lootSprites = {};
    this.damageTexts = [];
    this.ws = null;
    this.playerData = null;
    this.keys = null;
    this.moveTimer = 0;
    this.attackCooldown = 0;
  }

  init(data) {
    this.playerInfo = data.playerInfo;
    this.onPlayerUpdate = data.onPlayerUpdate;
    this.onChatMessage = data.onChatMessage;
    this.onGachaResult = data.onGachaResult;
    this.onWorldState = data.onWorldState;
    this.wsRef = data.wsRef;
  }

  create() {
    // Create tilemap
    this.tileGroup = this.add.group();
    this.createPlaceholderMap();

    // Player sprite
    this.playerSprite = this.createPlayerSprite(0, 0, this.playerInfo.class, false);
    this.playerSprite.setDepth(10);

    // Player name
    this.playerNameText = this.add.text(0, 0, this.playerInfo.username, {
      fontSize: '10px', fontFamily: 'Courier New', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5, 1).setDepth(11);

    // HP bar for player
    this.playerHpBg = this.add.rectangle(0, 0, 30, 4, 0x333333).setDepth(11);
    this.playerHpBar = this.add.rectangle(0, 0, 30, 4, 0x00ff00).setDepth(11).setOrigin(0, 0.5);

    // Camera follow
    this.cameras.main.startFollow(this.playerSprite, true, 0.1, 0.1);
    this.cameras.main.setZoom(1.5);
    this.cameras.main.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);

    // Input
    this.keys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      attack: Phaser.Input.Keyboard.KeyCodes.SPACE,
      pickup: Phaser.Input.Keyboard.KeyCodes.E,
    });

    // Connect WebSocket
    this.connectWebSocket();

    // Zone labels
    this.add.text(5 * TILE_SIZE, 0.5 * TILE_SIZE, 'Safe Zone', {
      fontSize: '12px', color: '#88ff88', stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(5);
    this.add.text(19 * TILE_SIZE, 7 * TILE_SIZE, 'Lv 1-10', {
      fontSize: '10px', color: '#ffaaaa', stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(5);
    this.add.text(33 * TILE_SIZE, 7 * TILE_SIZE, 'Lv 10-25', {
      fontSize: '10px', color: '#ffaaaa', stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(5);
    this.add.text(10 * TILE_SIZE, 22 * TILE_SIZE, 'Lv 15-35', {
      fontSize: '10px', color: '#ff6666', stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(5);
    this.add.text(30 * TILE_SIZE, 22 * TILE_SIZE, 'Lv 30-50', {
      fontSize: '10px', color: '#ff3333', stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(5);
  }

  createPlaceholderMap() {
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        let tileType = 0;
        if (x < 10 && y < 10) tileType = 4;
        else if ((x === 15 && y === 5) || (x === 30 && y === 10) || (x === 8 && y === 20)) tileType = 3;
        else if (Math.random() < 0.08) tileType = 2;
        else if (Math.random() < 0.2) tileType = 1;

        const color = TILE_COLORS[tileType];
        const variation = Phaser.Math.Between(-10, 10);
        const r = Math.min(255, Math.max(0, ((color >> 16) & 0xff) + variation));
        const g = Math.min(255, Math.max(0, ((color >> 8) & 0xff) + variation));
        const b = Math.min(255, Math.max(0, (color & 0xff) + variation));
        const finalColor = (r << 16) | (g << 8) | b;

        const tile = this.add.rectangle(
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          TILE_SIZE - 1, TILE_SIZE - 1,
          finalColor
        ).setDepth(0);

        // Grid lines
        if (tileType === 4) {
          this.add.rectangle(
            x * TILE_SIZE + TILE_SIZE / 2,
            y * TILE_SIZE + TILE_SIZE / 2,
            TILE_SIZE, TILE_SIZE
          ).setStrokeStyle(0.5, 0x3a6c2f).setDepth(0);
        }
      }
    }

    // Safe zone border
    this.add.rectangle(5 * TILE_SIZE, 5 * TILE_SIZE, 10 * TILE_SIZE, 10 * TILE_SIZE)
      .setStrokeStyle(2, 0x88ff88, 0.5).setDepth(1);
  }

  createPlayerSprite(x, y, playerClass, isOther) {
    const color = CLASS_COLORS[playerClass] || 0xffffff;
    const container = this.add.container(x, y);

    // Body
    const body = this.add.rectangle(0, 0, 20, 24, color);
    container.add(body);

    // Head
    const head = this.add.rectangle(0, -16, 14, 14, 0xffcc99);
    container.add(head);

    // Eyes
    const eye1 = this.add.rectangle(-3, -17, 3, 3, 0x000000);
    const eye2 = this.add.rectangle(3, -17, 3, 3, 0x000000);
    container.add([eye1, eye2]);

    // Class indicator
    if (playerClass === 'warrior') {
      const sword = this.add.rectangle(14, -4, 4, 18, 0xaaaaaa).setAngle(-20);
      container.add(sword);
    } else if (playerClass === 'archer') {
      const bow = this.add.ellipse(14, -2, 6, 18, 0x8B4513).setAngle(0);
      container.add(bow);
    } else if (playerClass === 'mage') {
      const staff = this.add.rectangle(14, -8, 3, 22, 0x6633cc);
      const orb = this.add.circle(14, -20, 4, 0x00ccff);
      container.add([staff, orb]);
    } else if (playerClass === 'rogue') {
      const dagger = this.add.triangle(14, -2, 0, 8, 4, -8, 8, 8, 0xcccccc);
      container.add(dagger);
    } else if (playerClass === 'paladin') {
      const shield = this.add.rectangle(-14, 0, 10, 14, 0xffdd44);
      container.add(shield);
    } else if (playerClass === 'dark_knight') {
      const darkSword = this.add.rectangle(14, -4, 5, 20, 0x440044).setAngle(-15);
      container.add(darkSword);
    }

    if (isOther) {
      container.setAlpha(0.85);
    }

    container.setSize(24, 32);
    return container;
  }

  createMonsterSprite(monster) {
    const x = monster.x * TILE_SIZE + TILE_SIZE / 2;
    const y = monster.y * TILE_SIZE + TILE_SIZE / 2;
    const color = MONSTER_COLORS[monster.type] || 0xff0000;

    const container = this.add.container(x, y);

    if (monster.type === 'slime') {
      const slimeBody = this.add.ellipse(0, 4, 22, 16, color);
      const slimeTop = this.add.ellipse(0, -4, 16, 14, color);
      const eye1 = this.add.circle(-4, -4, 2, 0x000000);
      const eye2 = this.add.circle(4, -4, 2, 0x000000);
      container.add([slimeBody, slimeTop, eye1, eye2]);
    } else if (monster.type === 'goblin') {
      const body = this.add.rectangle(0, 2, 16, 18, color);
      const head = this.add.rectangle(0, -12, 12, 12, 0x558833);
      const ear1 = this.add.triangle(-10, -14, 0, 0, 4, -8, 8, 0, 0x558833);
      const ear2 = this.add.triangle(10, -14, 0, 0, 4, -8, 8, 0, 0x558833);
      container.add([body, head, ear1, ear2]);
    } else if (monster.type === 'skeleton') {
      const body = this.add.rectangle(0, 2, 14, 20, color);
      const head = this.add.circle(0, -12, 8, 0xeeeeee);
      const eyeL = this.add.circle(-3, -13, 2, 0x000000);
      const eyeR = this.add.circle(3, -13, 2, 0x000000);
      container.add([body, head, eyeL, eyeR]);
    } else if (monster.type === 'dragon_whelp') {
      const body = this.add.ellipse(0, 2, 24, 18, color);
      const head = this.add.triangle(0, -12, -8, 6, 0, -8, 8, 6, 0xcc2222);
      const wing1 = this.add.triangle(-14, -4, 0, 4, -8, -8, 0, -4, 0xaa0000);
      const wing2 = this.add.triangle(14, -4, 0, 4, 8, -8, 0, -4, 0xaa0000);
      container.add([body, head, wing1, wing2]);
    } else {
      const body = this.add.rectangle(0, 0, 26, 28, color);
      const helm = this.add.rectangle(0, -16, 20, 10, 0x220022);
      const eye = this.add.rectangle(0, -16, 12, 3, 0xff0000);
      container.add([body, helm, eye]);
    }

    // HP bar bg
    const hpBg = this.add.rectangle(0, -24, 28, 3, 0x333333);
    container.add(hpBg);

    // HP bar
    const hpBar = this.add.rectangle(-14, -24, 28, 3, 0xff0000).setOrigin(0, 0.5);
    container.add(hpBar);
    container.hpBar = hpBar;

    // Name + level
    const nameText = this.add.text(0, -30, `${monster.name} Lv${monster.level}`, {
      fontSize: '8px', color: '#ff9999', stroke: '#000', strokeThickness: 1,
    }).setOrigin(0.5);
    container.add(nameText);

    container.setDepth(5);
    container.setSize(28, 32);
    return container;
  }

  connectWebSocket() {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL
      || (typeof window !== 'undefined' ? `ws://${window.location.hostname}:3001` : 'ws://localhost:3001');

    this.ws = new WebSocket(wsUrl);
    if (this.wsRef) this.wsRef.current = this.ws;

    this.ws.onopen = () => {
      console.log('Connected to server');
      this.ws.send(JSON.stringify({
        type: 'player_join',
        payload: this.playerInfo,
        timestamp: Date.now(),
      }));
    };

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      this.handleServerMessage(msg);
    };

    this.ws.onclose = () => {
      console.log('Disconnected from server');
      // Attempt reconnect after 3s
      setTimeout(() => this.connectWebSocket(), 3000);
    };
  }

  handleServerMessage(msg) {
    switch (msg.type) {
      case 'world_state':
        this.handleWorldState(msg.payload);
        break;
      case 'player_join':
        this.addOtherPlayer(msg.payload);
        break;
      case 'player_leave':
        this.removeOtherPlayer(msg.payload.id);
        break;
      case 'player_move':
        this.updateOtherPlayerPosition(msg.payload);
        break;
      case 'player_update':
        if (msg.payload.id && msg.payload.id !== this.playerInfo.id) {
          this.updateOtherPlayerData(msg.payload);
        } else if (msg.payload.id === this.playerInfo.id || msg.payload.inventory) {
          this.playerData = msg.payload;
          if (this.onPlayerUpdate) this.onPlayerUpdate(msg.payload);
        }
        break;
      case 'monster_update':
        this.updateMonsters(msg.payload);
        break;
      case 'monster_killed':
        // Handled in monster_update
        break;
      case 'loot_drop':
        this.addLootDrop(msg.payload);
        break;
      case 'loot_pickup':
        this.removeLootDrop(msg.payload.loot_id);
        break;
      case 'damage_dealt':
        this.showDamageNumber(msg.payload);
        break;
      case 'player_died':
        if (msg.payload.id === this.playerInfo.id) {
          this.handlePlayerDeath();
        }
        break;
      case 'player_respawn':
        if (msg.payload.id !== this.playerInfo.id) {
          this.updateOtherPlayerPosition(msg.payload);
        }
        break;
      case 'gacha_draw':
        if (this.onGachaResult) this.onGachaResult(msg.payload);
        if (msg.payload.player) {
          this.playerData = msg.payload.player;
          if (this.onPlayerUpdate) this.onPlayerUpdate(msg.payload.player);
        }
        break;
      case 'chat_message':
        if (this.onChatMessage) this.onChatMessage(msg.payload);
        break;
    }
  }

  handleWorldState(state) {
    if (this.onWorldState) this.onWorldState(state);

    // Setup players
    for (const [id, player] of Object.entries(state.players)) {
      if (id === this.playerInfo.id) {
        this.playerData = player;
        this.playerSprite.setPosition(player.x * TILE_SIZE + TILE_SIZE / 2, player.y * TILE_SIZE + TILE_SIZE / 2);
        if (this.onPlayerUpdate) this.onPlayerUpdate(player);
      } else {
        this.addOtherPlayer(player);
      }
    }

    // Setup loot
    for (const [id, loot] of Object.entries(state.lootDrops)) {
      this.addLootDrop(loot);
    }
  }

  addOtherPlayer(player) {
    if (player.id === this.playerInfo.id) return;
    if (this.otherPlayers[player.id]) return;

    const x = player.x * TILE_SIZE + TILE_SIZE / 2;
    const y = player.y * TILE_SIZE + TILE_SIZE / 2;
    const sprite = this.createPlayerSprite(x, y, player.class, true);
    sprite.setDepth(9);

    const nameText = this.add.text(x, y - 28, player.username, {
      fontSize: '9px', color: '#aaddff', stroke: '#000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10);

    this.otherPlayers[player.id] = { sprite, nameText, data: player };
  }

  removeOtherPlayer(id) {
    const other = this.otherPlayers[id];
    if (other) {
      other.sprite.destroy();
      other.nameText.destroy();
      delete this.otherPlayers[id];
    }
  }

  updateOtherPlayerPosition(data) {
    const other = this.otherPlayers[data.id];
    if (other) {
      const x = data.x * TILE_SIZE + TILE_SIZE / 2;
      const y = data.y * TILE_SIZE + TILE_SIZE / 2;
      other.sprite.setPosition(x, y);
      other.nameText.setPosition(x, y - 28);
    }
  }

  updateOtherPlayerData(data) {
    const other = this.otherPlayers[data.id];
    if (other) {
      if (data.x !== undefined) {
        const x = data.x * TILE_SIZE + TILE_SIZE / 2;
        const y = data.y * TILE_SIZE + TILE_SIZE / 2;
        other.sprite.setPosition(x, y);
        other.nameText.setPosition(x, y - 28);
      }
    }
  }

  updateMonsters(monstersData) {
    const currentIds = new Set();

    for (const [id, monster] of Object.entries(monstersData)) {
      currentIds.add(id);

      if (!monster.alive) {
        if (this.monsterSprites[id]) {
          this.monsterSprites[id].setVisible(false);
        }
        continue;
      }

      const x = monster.x * TILE_SIZE + TILE_SIZE / 2;
      const y = monster.y * TILE_SIZE + TILE_SIZE / 2;

      if (this.monsterSprites[id]) {
        this.monsterSprites[id].setPosition(x, y);
        this.monsterSprites[id].setVisible(true);
        // Update HP bar
        if (this.monsterSprites[id].hpBar) {
          const hpRatio = Math.max(0, monster.hp / monster.max_hp);
          this.monsterSprites[id].hpBar.setScale(hpRatio, 1);
        }
      } else {
        this.monsterSprites[id] = this.createMonsterSprite(monster);
      }
    }

    // Remove sprites for monsters no longer in state
    for (const id of Object.keys(this.monsterSprites)) {
      if (!currentIds.has(id)) {
        this.monsterSprites[id].destroy();
        delete this.monsterSprites[id];
      }
    }
  }

  addLootDrop(loot) {
    if (this.lootSprites[loot.id]) return;
    const x = loot.x * TILE_SIZE + TILE_SIZE / 2;
    const y = loot.y * TILE_SIZE + TILE_SIZE / 2;
    const color = RARITY_COLORS_HEX[loot.item.rarity] || 0xffffff;

    const container = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, 12, 12, color, 0.8);
    const inner = this.add.rectangle(0, 0, 6, 6, 0xffffff, 0.9);
    container.add([bg, inner]);
    container.setDepth(4);

    // Bounce tween
    this.tweens.add({
      targets: container,
      y: y - 4,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.lootSprites[loot.id] = { container, data: loot };
  }

  removeLootDrop(lootId) {
    if (this.lootSprites[lootId]) {
      this.lootSprites[lootId].container.destroy();
      delete this.lootSprites[lootId];
    }
  }

  showDamageNumber(data) {
    let x, y;
    if (data.target === 'player') {
      if (data.player_id === this.playerInfo.id && this.playerData) {
        x = this.playerSprite.x;
        y = this.playerSprite.y - 30;
        // Update local HP display
        if (this.playerData) {
          this.playerData.hp = data.player_hp;
          if (this.onPlayerUpdate) this.onPlayerUpdate(this.playerData);
        }
      } else {
        const other = this.otherPlayers[data.player_id];
        if (!other) return;
        x = other.sprite.x;
        y = other.sprite.y - 30;
      }
    } else {
      const monsterSprite = this.monsterSprites[data.monster_id];
      if (!monsterSprite) return;
      x = monsterSprite.x;
      y = monsterSprite.y - 20;
    }

    const color = data.target === 'player' ? '#ff4444' : '#ffff00';
    const dmgText = this.add.text(x + Phaser.Math.Between(-10, 10), y, `-${data.damage}`, {
      fontSize: '12px', fontFamily: 'Courier New', color,
      stroke: '#000', strokeThickness: 2, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(20);

    this.tweens.add({
      targets: dmgText,
      y: y - 30,
      alpha: 0,
      duration: 800,
      onComplete: () => dmgText.destroy(),
    });
  }

  handlePlayerDeath() {
    // Flash screen red
    this.cameras.main.flash(500, 255, 0, 0);

    // Show death message
    const deathText = this.add.text(
      this.cameras.main.scrollX + this.cameras.main.width / 2,
      this.cameras.main.scrollY + this.cameras.main.height / 2,
      'YOU DIED\nPress R to respawn',
      { fontSize: '24px', color: '#ff0000', stroke: '#000', strokeThickness: 3, align: 'center' }
    ).setOrigin(0.5).setDepth(100).setScrollFactor(0);

    // Listen for R key to respawn
    const respawnKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    respawnKey.once('down', () => {
      deathText.destroy();
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'player_respawn', payload: {}, timestamp: Date.now() }));
      }
    });
  }

  update(time, delta) {
    if (!this.playerData || !this.playerData.alive) return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    // Movement
    const speed = (this.playerData.speed + (this.playerData.mounted && this.playerData.mount ? this.playerData.mount.speed_buff : 0)) * 0.06;
    let dx = 0, dy = 0;
    let direction = this.playerData.direction || 'down';

    if (this.keys.left.isDown) { dx = -speed; direction = 'left'; }
    if (this.keys.right.isDown) { dx = speed; direction = 'right'; }
    if (this.keys.up.isDown) { dy = -speed; direction = 'up'; }
    if (this.keys.down.isDown) { dy = speed; direction = 'down'; }

    if (dx !== 0 || dy !== 0) {
      const newX = this.playerData.x + dx;
      const newY = this.playerData.y + dy;
      this.playerData.x = Math.max(0, Math.min(MAP_WIDTH - 1, newX));
      this.playerData.y = Math.max(0, Math.min(MAP_HEIGHT - 1, newY));
      this.playerData.direction = direction;

      this.playerSprite.setPosition(
        this.playerData.x * TILE_SIZE + TILE_SIZE / 2,
        this.playerData.y * TILE_SIZE + TILE_SIZE / 2
      );

      // Update UI elements
      this.playerNameText.setPosition(this.playerSprite.x, this.playerSprite.y - 28);
      this.playerHpBg.setPosition(this.playerSprite.x, this.playerSprite.y + 18);

      const hpRatio = Math.max(0, this.playerData.hp / this.playerData.max_hp);
      this.playerHpBar.setPosition(this.playerSprite.x - 15, this.playerSprite.y + 18);
      this.playerHpBar.setScale(hpRatio, 1);

      // Send to server (throttled)
      this.moveTimer += delta;
      if (this.moveTimer > 50) {
        this.moveTimer = 0;
        this.ws.send(JSON.stringify({
          type: 'player_move',
          payload: { x: this.playerData.x, y: this.playerData.y, direction },
          timestamp: Date.now(),
        }));
      }
    }

    // Attack
    if (Phaser.Input.Keyboard.JustDown(this.keys.attack)) {
      this.ws.send(JSON.stringify({ type: 'player_attack', payload: {}, timestamp: Date.now() }));
      // Visual attack indicator
      const atkCircle = this.add.circle(this.playerSprite.x, this.playerSprite.y, TILE_SIZE * 1.5, 0xffffff, 0.15).setDepth(8);
      this.tweens.add({ targets: atkCircle, alpha: 0, scale: 1.5, duration: 300, onComplete: () => atkCircle.destroy() });
    }

    // Pickup loot
    if (Phaser.Input.Keyboard.JustDown(this.keys.pickup)) {
      for (const [lootId, lootObj] of Object.entries(this.lootSprites)) {
        const dist = Phaser.Math.Distance.Between(
          this.playerData.x, this.playerData.y,
          lootObj.data.x, lootObj.data.y
        );
        if (dist < 2) {
          this.ws.send(JSON.stringify({ type: 'loot_pickup', payload: { loot_id: lootId }, timestamp: Date.now() }));
          break;
        }
      }
    }

    // Update player HP bar position
    if (this.playerData) {
      const hpRatio = Math.max(0, this.playerData.hp / this.playerData.max_hp);
      this.playerHpBar.setScale(hpRatio, 1);
      const hpColor = hpRatio > 0.5 ? 0x00ff00 : hpRatio > 0.25 ? 0xffff00 : 0xff0000;
      this.playerHpBar.setFillStyle(hpColor);
    }
  }

  // Methods callable from React UI
  sendGachaDraw(useTokens) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'gacha_draw', payload: { use_tokens: useTokens }, timestamp: Date.now() }));
    }
  }

  sendEquipItem(itemId) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'equip_item', payload: { item_id: itemId }, timestamp: Date.now() }));
    }
  }

  sendMountToggle(mountIndex) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'mount_toggle', payload: { mount_index: mountIndex }, timestamp: Date.now() }));
    }
  }

  sendChatMessage(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'chat_message', payload: { message }, timestamp: Date.now() }));
    }
  }
}
