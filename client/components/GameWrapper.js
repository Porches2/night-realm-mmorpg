import { useEffect, useRef, useState, useCallback } from 'react';
import HUD from './HUD';

export default function GameWrapper({ playerInfo }) {
  const gameContainerRef = useRef(null);
  const gameRef = useRef(null);
  const sceneRef = useRef(null);
  const wsRef = useRef(null);
  const [player, setPlayer] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [gachaResult, setGachaResult] = useState(null);

  const onPlayerUpdate = useCallback((data) => {
    setPlayer(prev => ({ ...prev, ...data }));
  }, []);

  const onChatMessage = useCallback((msg) => {
    setChatMessages(prev => [...prev.slice(-49), msg]);
  }, []);

  const onGachaResult = useCallback((result) => {
    setGachaResult(result);
  }, []);

  useEffect(() => {
    if (!gameContainerRef.current || gameRef.current) return;

    const initPhaser = async () => {
      const Phaser = (await import('phaser')).default;
      const { default: GameScene } = await import('./GameScene');

      const config = {
        type: Phaser.AUTO,
        parent: gameContainerRef.current,
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: '#0a0a1a',
        pixelArt: true,
        physics: {
          default: 'arcade',
          arcade: { debug: false },
        },
        scene: [],
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
      };

      const game = new Phaser.Game(config);
      gameRef.current = game;

      const scene = new GameScene();
      game.scene.add('GameScene', scene, true, {
        playerInfo,
        onPlayerUpdate,
        onChatMessage,
        onGachaResult,
        wsRef,
      });
      sceneRef.current = scene;
    };

    initPhaser();

    const handleResize = () => {
      if (gameRef.current) {
        gameRef.current.scale.resize(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [playerInfo, onPlayerUpdate, onChatMessage, onGachaResult]);

  const handleGachaDraw = (useTokens) => {
    if (sceneRef.current) sceneRef.current.sendGachaDraw(useTokens);
  };

  const handleEquipItem = (itemId) => {
    if (sceneRef.current) sceneRef.current.sendEquipItem(itemId);
  };

  const handleMountToggle = (mountIndex) => {
    if (sceneRef.current) sceneRef.current.sendMountToggle(mountIndex);
  };

  const handleSendChat = (message) => {
    if (sceneRef.current) sceneRef.current.sendChatMessage(message);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <div ref={gameContainerRef} className="w-full h-full" />
      <HUD
        player={player}
        onGachaDraw={handleGachaDraw}
        onEquipItem={handleEquipItem}
        onMountToggle={handleMountToggle}
        chatMessages={chatMessages}
        onSendChat={handleSendChat}
        gachaResult={gachaResult}
      />
    </div>
  );
}
