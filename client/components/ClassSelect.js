import { useState } from 'react';

const CLASSES = [
  { id: 'warrior', name: 'Warrior', color: '#cc3333', icon: '⚔️', hp: 150, mp: 30, atk: 15, def: 12, spd: 3, desc: 'Heavy melee fighter with high HP and defense. Masters of swords and axes.' },
  { id: 'archer', name: 'Archer', color: '#33cc33', icon: '🏹', hp: 100, mp: 50, atk: 18, def: 6, spd: 5, desc: 'Ranged attacker with high speed and precision. Deadly from a distance.' },
  { id: 'mage', name: 'Mage', color: '#3366ff', icon: '🔮', hp: 80, mp: 120, atk: 22, def: 4, spd: 4, desc: 'Powerful spellcaster with devastating magical attacks and AoE spells.' },
  { id: 'rogue', name: 'Rogue', color: '#9933cc', icon: '🗡️', hp: 90, mp: 40, atk: 20, def: 5, spd: 6, desc: 'Swift assassin specializing in critical hits and evasion.' },
  { id: 'paladin', name: 'Paladin', color: '#ffcc00', icon: '🛡️', hp: 130, mp: 60, atk: 12, def: 14, spd: 3, desc: 'Holy knight with healing abilities and unbreakable defense.' },
  { id: 'dark_knight', name: 'Dark Knight', color: '#cc00cc', icon: '👤', hp: 120, mp: 70, atk: 19, def: 10, spd: 4, desc: 'Corrupted warrior harnessing dark power. Balanced and deadly.' },
];

export default function ClassSelect({ onSelect }) {
  const [username, setUsername] = useState('');
  const [selectedClass, setSelectedClass] = useState(null);
  const [hoveredClass, setHoveredClass] = useState(null);

  const handleStart = () => {
    if (!username.trim() || !selectedClass) return;
    onSelect({ username: username.trim(), class: selectedClass });
  };

  const displayClass = hoveredClass || (selectedClass ? CLASSES.find(c => c.id === selectedClass) : null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-black flex flex-col items-center justify-center p-4">
      {/* Title */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold pixel-text text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-red-500 to-purple-500 mb-2">
          NIGHT REALM
        </h1>
        <p className="text-gray-500 pixel-text text-sm">A Night Crows Inspired MMORPG</p>
      </div>

      {/* Username */}
      <div className="mb-6 w-80">
        <label className="block text-gray-400 text-sm pixel-text mb-1">Character Name</label>
        <input value={username} onChange={e => setUsername(e.target.value)} maxLength={16} placeholder="Enter your name..."
          className="w-full bg-gray-800 border-2 border-gray-600 rounded-lg px-4 py-2 text-white pixel-text focus:outline-none focus:border-yellow-500 transition-colors" />
      </div>

      {/* Class Grid */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {CLASSES.map(cls => (
          <div key={cls.id}
            onClick={() => setSelectedClass(cls.id)}
            onMouseEnter={() => setHoveredClass(cls)}
            onMouseLeave={() => setHoveredClass(null)}
            className={`w-36 p-3 border-2 rounded-lg cursor-pointer transition-all hover:scale-105 ${selectedClass === cls.id ? 'ring-2 ring-yellow-400 scale-105' : ''}`}
            style={{ borderColor: cls.color, backgroundColor: selectedClass === cls.id ? `${cls.color}30` : `${cls.color}10` }}>
            <div className="text-2xl text-center mb-1">{cls.icon}</div>
            <div className="text-center text-sm pixel-text font-bold" style={{ color: cls.color }}>{cls.name}</div>
            <div className="flex justify-between text-[10px] text-gray-500 pixel-text mt-1">
              <span>HP:{cls.hp}</span>
              <span>ATK:{cls.atk}</span>
              <span>DEF:{cls.def}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Class Info Panel */}
      {displayClass && (
        <div className="w-96 p-3 border rounded-lg mb-4" style={{ borderColor: displayClass.color, backgroundColor: `${displayClass.color}10` }}>
          <div className="text-sm pixel-text mb-1" style={{ color: displayClass.color }}>{displayClass.name}</div>
          <div className="text-xs text-gray-400 pixel-text mb-2">{displayClass.desc}</div>
          <div className="grid grid-cols-5 gap-1 text-xs pixel-text text-center">
            <div><div className="text-red-400">{displayClass.hp}</div><div className="text-gray-600">HP</div></div>
            <div><div className="text-blue-400">{displayClass.mp}</div><div className="text-gray-600">MP</div></div>
            <div><div className="text-orange-400">{displayClass.atk}</div><div className="text-gray-600">ATK</div></div>
            <div><div className="text-cyan-400">{displayClass.def}</div><div className="text-gray-600">DEF</div></div>
            <div><div className="text-green-400">{displayClass.spd}</div><div className="text-gray-600">SPD</div></div>
          </div>
        </div>
      )}

      {/* Start Button */}
      <button onClick={handleStart} disabled={!username.trim() || !selectedClass}
        className={`px-8 py-3 rounded-lg text-lg pixel-text font-bold transition-all ${username.trim() && selectedClass ? 'bg-gradient-to-r from-yellow-600 to-red-600 hover:from-yellow-500 hover:to-red-500 text-white cursor-pointer hover:scale-105' : 'bg-gray-700 text-gray-500 cursor-not-allowed'}`}>
        Enter the Realm
      </button>
    </div>
  );
}
