import { useState } from 'react';
import dynamic from 'next/dynamic';
import ClassSelect from '../components/ClassSelect';

const GameWrapper = dynamic(() => import('../components/GameWrapper'), { ssr: false });

function generateId() {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

export default function Home() {
  const [playerInfo, setPlayerInfo] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);

  const handleClassSelect = (selection) => {
    const info = {
      id: generateId(),
      username: selection.username,
      class: selection.class,
    };
    setPlayerInfo(info);
    setGameStarted(true);
  };

  if (!gameStarted || !playerInfo) {
    return <ClassSelect onSelect={handleClassSelect} />;
  }

  return <GameWrapper playerInfo={playerInfo} />;
}
