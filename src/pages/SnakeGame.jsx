import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Play, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { GameShell, GameMenuCard, GameBackLink, GameActionBar, GameLeaderboard } from '../components/GameShell';

import sound from '../utils/audioFX';

// firebase
import { db } from '../firebase';
import { doc, setDoc, getDoc, runTransaction, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

const GRID_SIZE = 25; 
const INITIAL_SNAKE = [{ x: 12, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 }; 

const SnakeGame = () => {
  // state
  const { user, loginWithGoogle } = useAuth();
  const [view, setView] = useState('menu'); 
  const [stats, setStats] = useState({ snakeHighScore: 0, snakeMatches: 0 });
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // state
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [isBoardCleared, setIsBoardCleared] = useState(false);
  const [score, setScore] = useState(0);

  const snakeRef = useRef(INITIAL_SNAKE);
  const foodRef = useRef({ x: 5, y: 5 });
  const scoreRef = useRef(0);
  const dirRef = useRef(INITIAL_DIRECTION);
  const dirQueueRef = useRef([]);
  const swipeStartRef = useRef(null);
  const gameOverRef = useRef(null);
  
  // --- 1. AUTH & DATA SYNC ---
  useEffect(() => {
    let cancelled = false;
    const syncUser = async () => {
      if (!user) {
        setStats({ snakeHighScore: 0, snakeMatches: 0 });
        return;
      }
      try {
        const userRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(userRef);
        if (cancelled) return;
        if (!docSnap.exists()) {
          const initialData = {
            displayName: user.displayName,
            photoURL: user.photoURL,
            snakeHighScore: 0, snakeMatches: 0
          };
          await setDoc(userRef, initialData, { merge: true });
          if (!cancelled) setStats({ snakeHighScore: 0, snakeMatches: 0 });
        } else {
          const data = docSnap.data();
          setStats({
            snakeHighScore: data.snakeHighScore || 0,
            snakeMatches: data.snakeMatches || 0
          });
        }
      } catch (error) {
        console.error("Failed to sync Snake stats", error);
      }
    };
    syncUser();
    return () => { cancelled = true; };
  }, [user]);

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (error) { console.error("Login failed", error); }
  };

  // leaderboard
  const fetchLeaderboard = async () => {
    setView('leaderboard');
    setIsLoading(true);
    try {
      const q = query(collection(db, "users"), orderBy("snakeHighScore", "desc"), limit(10));
      const querySnapshot = await getDocs(q);
      setLeaderboardData(querySnapshot.docs.map(doc => doc.data()));
    } catch (error) { console.error("Error fetching leaderboard:", error); } 
    finally { setIsLoading(false); }
  };

  // game loop
  const generateFood = useCallback((currentSnake) => {
    const occupied = new Set(currentSnake.map((seg) => `${seg.x},${seg.y}`));
    const emptyCells = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (!occupied.has(`${x},${y}`)) {
          emptyCells.push({ x, y });
        }
      }
    }
    if (emptyCells.length === 0) return null;
    return emptyCells[Math.floor(Math.random() * emptyCells.length)];
  }, []);

  const resetGame = () => {
    sound.playClick();
    const initialFood = generateFood(INITIAL_SNAKE) || { x: 5, y: 5 };
    snakeRef.current = INITIAL_SNAKE;
    foodRef.current = initialFood;
    scoreRef.current = 0;
    dirRef.current = INITIAL_DIRECTION;
    dirQueueRef.current = [];
    setSnake(INITIAL_SNAKE);
    setFood(initialFood);
    setScore(0);
    setIsBoardCleared(false);
    setIsGameOver(false);
  };

  const gameOver = async (boardCleared = false) => {
    setIsBoardCleared(boardCleared);
    if (boardCleared) sound.playVictory();
    else sound.playGameOver();
    setIsGameOver(true);
    if (!user) return;

    const finalScore = scoreRef.current;
    const userRef = doc(db, "users", user.uid);

    try {
      const updated = await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        const existing = snap.exists() ? snap.data() : {};
        const nextHigh = Math.max(existing.snakeHighScore || 0, finalScore);
        const nextMatches = (existing.snakeMatches || 0) + 1;
        tx.set(
          userRef,
          {
            displayName: user.displayName,
            photoURL: user.photoURL,
            snakeHighScore: nextHigh,
            snakeMatches: nextMatches,
          },
          { merge: true }
        );
        return { snakeHighScore: nextHigh, snakeMatches: nextMatches };
      });
      setStats(updated);
    } catch (error) {
      console.error('Failed to update snake stats', error);
    }
  };
  gameOverRef.current = gameOver;

  // game loop
  useEffect(() => {
    if (view !== 'game' || isGameOver) return;

    const moveSnake = () => {
      if (dirQueueRef.current.length > 0) {
        const nextDir = dirQueueRef.current.shift();
        dirRef.current = nextDir;
      }

      const currentSnake = snakeRef.current;
      const head = currentSnake[0];
      const newHead = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y };

      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        gameOverRef.current?.(false);
        return;
      }

      const activeFood = foodRef.current;
      const willEat = activeFood && newHead.x === activeFood.x && newHead.y === activeFood.y;
      const collisionBody = willEat ? currentSnake : currentSnake.slice(0, -1);

      if (collisionBody.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        gameOverRef.current?.(false);
        return;
      }

      const newSnake = willEat ? [newHead, ...currentSnake] : [newHead, ...currentSnake.slice(0, -1)];
      snakeRef.current = newSnake;
      setSnake(newSnake);

      if (willEat) {
        scoreRef.current += 10;
        setScore(scoreRef.current);
        const nextFood = generateFood(newSnake);
        if (!nextFood) {
          gameOverRef.current?.(true);
        } else {
          sound.playScore();
          foodRef.current = nextFood;
          setFood(nextFood);
        }
      }
    };

    const intervalId = setInterval(moveSnake, 100);
    return () => clearInterval(intervalId);
  }, [view, isGameOver, generateFood]);

  const handleDirChange = useCallback((x, y) => {
    if (view !== 'game' || isGameOver) return;
    if (dirQueueRef.current.length >= 2) return;
    const lastPlanned = dirQueueRef.current.length > 0
      ? dirQueueRef.current[dirQueueRef.current.length - 1]
      : dirRef.current;
    if ((lastPlanned.x === x && lastPlanned.y === y) || (x !== 0 && lastPlanned.x === -x) || (y !== 0 && lastPlanned.y === -y)) {
      return;
    }
    sound.playMove();
    dirQueueRef.current.push({ x, y });
  }, [view, isGameOver]);

  // keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (view !== 'game' || isGameOver) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(key)) {
        e.preventDefault();
      }
      switch (key) {
        case 'ArrowUp': case 'w': handleDirChange(0, -1); break;
        case 'ArrowDown': case 's': handleDirChange(0, 1); break;
        case 'ArrowLeft': case 'a': handleDirChange(-1, 0); break;
        case 'ArrowRight': case 'd': handleDirChange(1, 0); break;
        default: break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDirChange, view, isGameOver]);

  return (
    <GameShell
      index="04"
      size="md"
      title="Snake Arena"
      subtitle="High-Speed Grid Survival"
      rightSlot={
        user ? (
          <div className="gs-stat-chip" style={{ color: '#ecc846' }}>
            Best: {stats.snakeHighScore || 0}
          </div>
        ) : null
      }
    >
      {view === 'menu' && (
        <div className="gs-menu-stack">
          <GameMenuCard icon={Play} title="Play Arcade" subtitle="Ranked Solo Mode" accent="#34d399" onClick={() => { setView('game'); resetGame(); }} />
          <GameMenuCard icon={Trophy} title="Hall of Fame" subtitle="Top High Scores" accent="#ecc846" onClick={fetchLeaderboard} />
          <GameBackLink />
        </div>
      )}

      {view === 'game' && (
        <>
          <div className="gs-stat-row">
            <div className="gs-stat-chip" style={{ color: '#34d399' }}>SCORE: {score}</div>
            <div className="gs-stat-chip">WASD / ARROWS / SWIPE</div>
          </div>

          <div
            onPointerDown={(e) => { touchStartRef.current = { x: e.clientX, y: e.clientY }; }}
            onPointerUp={(e) => {
              if (!touchStartRef.current) return;
              const dx = e.clientX - touchStartRef.current.x;
              const dy = e.clientY - touchStartRef.current.y;
              touchStartRef.current = null;
              if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
              if (Math.abs(dx) > Math.abs(dy)) handleDirChange(dx > 0 ? 1 : -1, 0);
              else handleDirChange(0, dy > 0 ? 1 : -1);
            }}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '460px',
              aspectRatio: '1 / 1',
              background: '#1a1917',
              border: `2px solid ${isGameOver ? '#ef4444' : 'rgba(229, 228, 222, 0.22)'}`,
              borderRadius: '10px',
              touchAction: 'none',
              backgroundImage: 'linear-gradient(rgba(229,228,222,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(229,228,222,0.04) 1px, transparent 1px)',
              backgroundSize: `${100 / GRID_SIZE}% ${100 / GRID_SIZE}%`,
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', width: `${100 / GRID_SIZE}%`, height: `${100 / GRID_SIZE}%`, left: `${food.x * (100 / GRID_SIZE)}%`, top: `${food.y * (100 / GRID_SIZE)}%`, background: '#ef4444', borderRadius: '50%', zIndex: 2 }} />
            {snake.map((segment, index) => (
              <div key={index} style={{ position: 'absolute', width: `${100 / GRID_SIZE}%`, height: `${100 / GRID_SIZE}%`, left: `${segment.x * (100 / GRID_SIZE)}%`, top: `${segment.y * (100 / GRID_SIZE)}%`, background: index === 0 ? '#ecc846' : '#94b5c4', borderRadius: index === 0 ? '6px' : '3px', border: '1px solid rgba(0,0,0,0.4)', zIndex: index === 0 ? 3 : 2 }} />
            ))}
            {isGameOver && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(20, 19, 18, 0.88)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                <h2 style={{ color: isBoardCleared ? '#34d399' : '#ef4444', margin: '0 0 8px 0', fontSize: 'clamp(2rem, 7vw, 3rem)' }}>
                  {isBoardCleared ? 'BOARD CLEARED!' : 'GAME OVER'}
                </h2>
                <p style={{ color: '#e5e4de', fontSize: '1rem', margin: 0 }}>Final Score: <strong style={{ color: '#ecc846' }}>{score}</strong></p>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 44px)', gap: '6px', justifyItems: 'center' }}>
            <div />
            <button type="button" aria-label="Move Up" onClick={() => handleDirChange(0, -1)} className="gs-pill-btn" style={{ width: 44, height: 38, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronUp size={18} /></button>
            <div />
            <button type="button" aria-label="Move Left" onClick={() => handleDirChange(-1, 0)} className="gs-pill-btn" style={{ width: 44, height: 38, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Move Down" onClick={() => handleDirChange(0, 1)} className="gs-pill-btn" style={{ width: 44, height: 38, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronDown size={18} /></button>
            <button type="button" aria-label="Move Right" onClick={() => handleDirChange(1, 0)} className="gs-pill-btn" style={{ width: 44, height: 38, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronRight size={18} /></button>
          </div>

          <GameActionBar onMenu={() => { setView('menu'); setIsGameOver(false); }} onRestart={resetGame} restartVariant="steel" />
        </>
      )}

      {view === 'leaderboard' && (
        <GameLeaderboard
          title="Hall of Fame"
          isLoading={isLoading}
          entries={leaderboardData}
          emptyText="No scores yet. Set the record!"
          onBack={() => setView('menu')}
          renderScore={(player) => (
            <>
              <div>{player.snakeHighScore || 0}</div>
              <div style={{ fontSize: '0.7rem', opacity: 0.65 }}>High Score</div>
            </>
          )}
        />
      )}
    </GameShell>
  );
};

export default SnakeGame;
