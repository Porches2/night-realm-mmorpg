import { useState } from 'react';

const RARITY_COLORS = {
  common: '#9d9d9d',
  uncommon: '#1eff00',
  rare: '#0070dd',
  epic: '#a335ee',
  legendary: '#ff8000',
};

export default function HUD({ player, onGachaDraw, onEquipItem, onMountToggle, chatMessages, onSendChat, gachaResult }) {
  const [activeTab, setActiveTab] = useState('stats');
  const [chatInput, setChatInput] = useState('');
  const [showGachaAnimation, setShowGachaAnimation] = useState(false);

  if (!player) return null;

  const xpPercent = player.xp_to_next > 0 ? (player.xp / player.xp_to_next) * 100 : 0;
  const hpPercent = player.max_hp > 0 ? (player.hp / player.max_hp) * 100 : 0;
  const mpPercent = player.max_mp > 0 ? (player.mp / player.max_mp) * 100 : 0;

  const handleGacha = (useTokens) => {
    setShowGachaAnimation(true);
    onGachaDraw(useTokens);
    setTimeout(() => setShowGachaAnimation(false), 1500);
  };

  const handleChat = (e) => {
    e.preventDefault();
    if (chatInput.trim()) {
      onSendChat(chatInput.trim());
      setChatInput('');
    }
  };

  return (
    <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 50 }}>
      {/* Top Bar - Player Info */}
      <div className="absolute top-2 left-2 pointer-events-auto bg-black/80 border border-gray-700 rounded p-2 w-64">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-yellow-400 font-bold text-sm pixel-text">Lv.{player.level}</span>
          <span className="text-white text-sm pixel-text">{player.username}</span>
          <span className="text-xs px-1 rounded" style={{ color: getClassColor(player.class), borderColor: getClassColor(player.class), border: '1px solid' }}>
            {player.class.replace('_', ' ').toUpperCase()}
          </span>
        </div>

        {/* HP Bar */}
        <div className="mb-1">
          <div className="flex justify-between text-xs pixel-text">
            <span className="text-red-400">HP</span>
            <span className="text-red-300">{player.hp}/{player.max_hp}</span>
          </div>
          <div className="w-full h-3 bg-gray-800 rounded overflow-hidden">
            <div className="h-full transition-all duration-300" style={{ width: `${hpPercent}%`, backgroundColor: hpPercent > 50 ? '#22c55e' : hpPercent > 25 ? '#eab308' : '#ef4444' }} />
          </div>
        </div>

        {/* MP Bar */}
        <div className="mb-1">
          <div className="flex justify-between text-xs pixel-text">
            <span className="text-blue-400">MP</span>
            <span className="text-blue-300">{player.mp}/{player.max_mp}</span>
          </div>
          <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
            <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${mpPercent}%` }} />
          </div>
        </div>

        {/* XP Bar */}
        <div className="mb-1">
          <div className="flex justify-between text-xs pixel-text">
            <span className="text-purple-400">XP</span>
            <span className="text-purple-300">{player.xp}/{player.xp_to_next}</span>
          </div>
          <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
            <div className="h-full bg-purple-500 transition-all duration-300" style={{ width: `${xpPercent}%` }} />
          </div>
        </div>

        {/* Gold & Tokens */}
        <div className="flex gap-3 text-xs pixel-text mt-1">
          <span className="text-yellow-500">Gold: {player.gold}</span>
          <span className="text-cyan-400">Tokens: {player.gacha_tokens}</span>
        </div>

        {/* Stats */}
        <div className="flex gap-2 text-xs pixel-text mt-1 text-gray-400">
          <span>ATK:{player.attack + (player.equipped_weapon?.attack_power || 0)}</span>
          <span>DEF:{player.defense + (player.equipped_armor?.defense || 0)}</span>
          <span>SPD:{player.speed + (player.mounted && player.mount ? player.mount.speed_buff : 0)}</span>
        </div>

        {/* Mounted Status */}
        {player.mounted && player.mount && (
          <div className="text-xs mt-1 pixel-text" style={{ color: RARITY_COLORS[player.mount.rarity] }}>
            Mounted: {player.mount.name}
          </div>
        )}
      </div>

      {/* Controls Help */}
      <div className="absolute top-2 right-2 pointer-events-auto bg-black/70 border border-gray-700 rounded p-2 text-xs pixel-text text-gray-400">
        <div>WASD - Move</div>
        <div>SPACE - Attack</div>
        <div>E - Pick up loot</div>
        <div>R - Respawn (if dead)</div>
      </div>

      {/* Bottom Panel */}
      <div className="absolute bottom-0 left-0 right-0 pointer-events-auto">
        {/* Tabs */}
        <div className="flex gap-1 px-2">
          {['stats', 'inventory', 'gacha', 'mounts', 'chat'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(activeTab === tab ? null : tab)}
              className={`px-3 py-1 text-xs pixel-text rounded-t border border-b-0 transition-colors ${activeTab === tab ? 'bg-gray-800 border-gray-600 text-white' : 'bg-black/60 border-gray-800 text-gray-500 hover:text-gray-300'}`}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab && (
          <div className="bg-black/90 border-t border-gray-700 p-3 max-h-48 overflow-y-auto">
            {activeTab === 'stats' && (
              <div className="grid grid-cols-2 gap-2 text-xs pixel-text">
                <div>
                  <div className="text-gray-500 mb-1">Equipment</div>
                  {player.equipped_weapon ? (
                    <div style={{ color: RARITY_COLORS[player.equipped_weapon.rarity] }}>
                      Weapon: {player.equipped_weapon.name} (ATK +{player.equipped_weapon.attack_power})
                    </div>
                  ) : <div className="text-gray-600">No weapon equipped</div>}
                  {player.equipped_armor ? (
                    <div style={{ color: RARITY_COLORS[player.equipped_armor.rarity] }}>
                      Armor: {player.equipped_armor.name} (DEF +{player.equipped_armor.defense})
                    </div>
                  ) : <div className="text-gray-600">No armor equipped</div>}
                </div>
                <div>
                  <div className="text-gray-500 mb-1">Combat Stats</div>
                  <div className="text-red-400">Attack: {player.attack + (player.equipped_weapon?.attack_power || 0)}{player.mounted && player.mount ? ` (+${player.mount.attack_buff})` : ''}</div>
                  <div className="text-blue-400">Defense: {player.defense + (player.equipped_armor?.defense || 0)}{player.mounted && player.mount ? ` (+${player.mount.defense_buff})` : ''}</div>
                  <div className="text-green-400">Speed: {player.speed}{player.mounted && player.mount ? ` (+${player.mount.speed_buff})` : ''}</div>
                </div>
              </div>
            )}

            {activeTab === 'inventory' && (
              <div>
                <div className="text-xs text-gray-500 mb-2 pixel-text">Items: {player.inventory?.length || 0}</div>
                <div className="grid grid-cols-4 gap-1">
                  {(player.inventory || []).map((item, i) => (
                    <div key={i} onClick={() => (item.type === 'weapon' || item.type === 'armor') && onEquipItem(item.item_id)}
                      className="p-1 border rounded cursor-pointer hover:bg-white/10 transition-colors text-center"
                      style={{ borderColor: RARITY_COLORS[item.rarity], backgroundColor: `${RARITY_COLORS[item.rarity]}15` }}
                      title={`${item.name}\n${item.description}\n${item.type === 'weapon' ? 'ATK +' + item.attack_power : item.type === 'armor' ? 'DEF +' + item.defense : ''}\nClick to equip`}>
                      <div className="text-xs pixel-text truncate" style={{ color: RARITY_COLORS[item.rarity] }}>{item.name}</div>
                      <div className="text-[10px] text-gray-500">{item.type}</div>
                      {item.item_id === player.equipped_weapon?.item_id && <div className="text-[10px] text-yellow-400">EQUIPPED</div>}
                      {item.item_id === player.equipped_armor?.item_id && <div className="text-[10px] text-yellow-400">EQUIPPED</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'gacha' && (
              <div className="text-center">
                <div className="text-sm pixel-text text-yellow-400 mb-2">Gacha Weapon Draw</div>
                <div className="text-xs text-gray-400 mb-2 pixel-text">
                  Common 60% | Uncommon 25% | Rare 10% | Epic 4% | Legendary 1%
                </div>
                <div className="flex gap-3 justify-center mb-2">
                  <button onClick={() => handleGacha(false)}
                    className="px-4 py-2 bg-yellow-700 hover:bg-yellow-600 rounded text-sm pixel-text text-white transition-colors">
                    Draw (50 Gold)
                  </button>
                  <button onClick={() => handleGacha(true)}
                    className="px-4 py-2 bg-cyan-700 hover:bg-cyan-600 rounded text-sm pixel-text text-white transition-colors">
                    Draw (3 Tokens)
                  </button>
                </div>
                {showGachaAnimation && (
                  <div className="gacha-animation inline-block p-3 rounded border-2 border-yellow-500 bg-black/80">
                    <div className="text-lg pixel-text animate-pulse">Drawing...</div>
                  </div>
                )}
                {gachaResult && !showGachaAnimation && (
                  <div className="p-2 rounded border inline-block" style={{ borderColor: RARITY_COLORS[gachaResult.weapon?.rarity], backgroundColor: `${RARITY_COLORS[gachaResult.weapon?.rarity]}20` }}>
                    <div className="text-sm pixel-text" style={{ color: RARITY_COLORS[gachaResult.weapon?.rarity] }}>
                      {gachaResult.weapon?.name}
                    </div>
                    <div className="text-xs text-gray-400 pixel-text">
                      {gachaResult.weapon?.rarity?.toUpperCase()} | ATK +{gachaResult.weapon?.attack_power}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'mounts' && (
              <div>
                <div className="text-xs text-gray-500 mb-2 pixel-text">
                  {player.mounted ? 'Currently mounted - click to dismount' : 'Click a mount to ride'}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(player.mounts || []).map((mount, i) => (
                    <div key={i} onClick={() => onMountToggle(player.mounted ? undefined : i)}
                      className={`p-2 border rounded cursor-pointer hover:bg-white/10 text-center transition-colors ${player.mounted && player.mount?.name === mount.name ? 'ring-2 ring-yellow-400' : ''}`}
                      style={{ borderColor: RARITY_COLORS[mount.rarity] }}>
                      <div className="text-xl mb-1">{mount.type === 'horse' ? '🐴' : mount.type === 'wolf' ? '🐺' : mount.type === 'dragon' ? '🐉' : '🔥'}</div>
                      <div className="text-xs pixel-text" style={{ color: RARITY_COLORS[mount.rarity] }}>{mount.name}</div>
                      <div className="text-[10px] text-gray-500">SPD+{mount.speed_buff} ATK+{mount.attack_buff} DEF+{mount.defense_buff}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'chat' && (
              <div>
                <div className="h-28 overflow-y-auto mb-2 space-y-1">
                  {(chatMessages || []).map((msg, i) => (
                    <div key={i} className="text-xs pixel-text">
                      <span className="text-cyan-400">[{msg.sender}]</span>
                      <span className="text-gray-300 ml-1">{msg.message}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleChat} className="flex gap-1">
                  <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type message..."
                    className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white pixel-text focus:outline-none focus:border-cyan-500" />
                  <button type="submit" className="px-3 py-1 bg-cyan-700 hover:bg-cyan-600 rounded text-xs pixel-text text-white">Send</button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function getClassColor(cls) {
  const colors = {
    warrior: '#cc3333',
    archer: '#33cc33',
    mage: '#3366ff',
    rogue: '#9933cc',
    paladin: '#ffcc00',
    dark_knight: '#cc00cc',
  };
  return colors[cls] || '#ffffff';
}
