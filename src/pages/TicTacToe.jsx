// src/pages/TicTacToe.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Bot, Users } from 'lucide-react';
import {
  GameShell,
  GameMenuCard,
  GameBackLink,
  GameActionBar,
  GameLeaderboard,
} from '../components/GameShell';
import styles from '../styles/Game.module.css';
import sound from '../utils/audioFX';

// firebase
import { db } from '../firebase';
import { doc, setDoc, getDoc, runTransaction, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

const calculateWinner = (squares) => {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) return squares[a];
  }
  return null;
};

const minimax = (tempBoard, depth, isMaximizing) => {
  const res = calculateWinner(tempBoard);
  if (res === 'O') return 10 - depth;
  if (res === 'X') return depth - 10;
  if (tempBoard.every(s => s !== null)) return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (tempBoard[i] === null) {
        tempBoard[i] = 'O';
        let score = minimax(tempBoard, depth + 1, false);
        tempBoard[i] = null;
        bestScore = Math.max(score, bestScore);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (tempBoard[i] === null) {
        tempBoard[i] = 'X';
        let score = minimax(tempBoard, depth + 1, true);
        tempBoard[i] = null;
        bestScore = Math.min(score, bestScore);
      }
    }
    return bestScore;
  }
};

const getBestMove = (currentBoard) => {
  let bestScore = -Infinity;
  let move = null;
  for (let i = 0; i < 9; i++) {
    if (currentBoard[i] === null) {
      currentBoard[i] = 'O';
      let score = minimax(currentBoard, 0, false);
      currentBoard[i] = null;
      if (score > bestScore) {
        bestScore = score;
        move = i;
      }
    }
  }
  return move;
};

const TicTacToe = () => {
  // state
  const { user, loginWithGoogle } = useAuth();
  const [view, setView] = useState('menu'); // 'menu', 'game_ai', 'game_friend', 'leaderboard'
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [difficulty, setDifficulty] = useState('Hard'); // 'Easy' (Random) or 'Hard' (Minimax)
  
  // Stats now includes losses
  const [stats, setStats] = useState({ wins: 0, losses: 0, matches: 0, winRate: 0 });
  
  // Leaderboard States
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // auth
  useEffect(() => {
    let cancelled = false;
    const syncUser = async () => {
      if (!user) {
        setStats({ wins: 0, losses: 0, matches: 0, winRate: 0 });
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
            wins: 0, losses: 0, matches: 0, winRate: 0
          };
          await setDoc(userRef, initialData, { merge: true });
          if (!cancelled) setStats({ wins: 0, losses: 0, matches: 0, winRate: 0 });
        } else {
          const data = docSnap.data();
          const losses = data.losses ?? 0;
          if (data.losses === undefined) {
            await setDoc(userRef, {
              displayName: user.displayName,
              photoURL: user.photoURL,
              losses: 0
            }, { merge: true });
          }
          if (!cancelled) {
            setStats({
              wins: data.wins || 0,
              losses,
              matches: data.matches || 0,
              winRate: data.winRate || 0,
            });
          }
        }
      } catch (error) {
        console.error("Failed to sync TicTacToe stats", error);
      }
    };
    syncUser();
    return () => { cancelled = true; };
  }, [user]);

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  // leaderboard
  const fetchLeaderboard = async () => {
    setView('leaderboard');
    setIsLoading(true);
    try {
      const q = query(collection(db, "users"), orderBy("wins", "desc"), limit(10));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => {
        const d = doc.data();
        return { ...d, losses: d.losses || 0 }; 
      });
      setLeaderboardData(data);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const winner = calculateWinner(board);
  const isDraw = !winner && board.every((square) => square !== null);

  const makeMove = (index) => {
    if (board[index] || winner || isDraw) return;
    const newBoard = [...board];
    sound.playMove();
    newBoard[index] = isXNext ? 'X' : 'O';
    setBoard(newBoard);
    setIsXNext(!isXNext);
  };

  const makeMoveRef = useRef(null);
  makeMoveRef.current = makeMove;

  // --- 4. ADVANCED AI LOGIC (MINIMAX) ---
  useEffect(() => {
    if (view === 'game_ai' && !isXNext && !winner && !isDraw) {
      const timer = setTimeout(() => {
        let moveIndex;

        if (difficulty === 'Easy') {
          // RANDOM AI
          const emptyIndices = board.map((val, idx) => val === null ? idx : null).filter(val => val !== null);
          moveIndex = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        } else {
          // UNBEATABLE MINIMAX AI
          moveIndex = getBestMove(board);
        }

        if (moveIndex !== null && makeMoveRef.current) makeMoveRef.current(moveIndex);
      }, 500); 
      return () => clearTimeout(timer);
    }
  }, [isXNext, view, winner, isDraw, board, difficulty]);

  const hasRecordedResultRef = useRef(false);
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const updateStats = useCallback(async (isWin, isDrawGame) => {
    if (isWin) sound.playVictory(); else if (isDrawGame) sound.playClick(); else sound.playGameOver();
    if (!user) return;
    const userRef = doc(db, "users", user.uid);

    try {
      const nextStats = await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        const existing = snap.exists() ? snap.data() : {};
        const newWins = (existing.wins || 0) + (isWin ? 1 : 0);
        const newLosses = (existing.losses || 0) + (!isWin && !isDrawGame ? 1 : 0);
        const newMatches = (existing.matches || 0) + 1;
        const totalDecisiveGames = newWins + newLosses;
        const newRate = totalDecisiveGames === 0 ? 0 : Number(((newWins / totalDecisiveGames) * 100).toFixed(1));
        tx.set(
          userRef,
          {
            displayName: user.displayName,
            photoURL: user.photoURL,
            wins: newWins,
            losses: newLosses,
            matches: newMatches,
            winRate: newRate,
          },
          { merge: true }
        );
        return { wins: newWins, losses: newLosses, matches: newMatches, winRate: newRate };
      });
      statsRef.current = nextStats;
      setStats(nextStats);
    } catch (error) {
      console.error('Failed to update TicTacToe stats', error);
    }
  }, [user]);

  // --- 5. STATS SAVING ---
  useEffect(() => {
    if (!winner && !isDraw) {
      hasRecordedResultRef.current = false;
      return;
    }
    if (hasRecordedResultRef.current) return;
    hasRecordedResultRef.current = true;

    if (view === 'game_ai') {
      updateStats(winner === 'X', isDraw);
    } else if (view === 'game_friend') {
      if (winner) sound.playVictory();
      else if (isDraw) sound.playClick();
    }
  }, [winner, isDraw, view, updateStats]);


  const handleUserClick = (index) => {
    if (view === 'game_ai' && !isXNext) return;
    makeMove(index);
  };

  const resetGame = () => {
    sound.playClick();
    setBoard(Array(9).fill(null));
    setIsXNext(true);
  };

  return (
    <GameShell
      index="01"
      size="sm"
      title="Tic Tac Toe Arena"
      subtitle="Minimax AI & Local 2P"
      rightSlot={
        view === 'game_ai' && user ? (
          <div className="gs-stat-chip">
            <span style={{ color: '#34d399' }}>{stats.wins}W</span> -{' '}
            <span style={{ color: '#f87171' }}>{stats.losses || 0}L</span>
          </div>
        ) : null
      }
    >
      {view === 'menu' && (
        <div className="gs-menu-stack">
          <GameMenuCard
            icon={Bot}
            title="Vs AI (Ranked)"
            subtitle="Climb the global ranks"
            accent="#94b5c4"
            onClick={() => setView('game_ai')}
          />
          <GameMenuCard
            icon={Users}
            title="Vs Friend"
            subtitle="Local multiplayer classic"
            accent="#e5e4de"
            onClick={() => setView('game_friend')}
          />
          <GameMenuCard
            icon={Trophy}
            title="Leaderboard"
            subtitle="See who rules the Arena"
            accent="#ecc846"
            onClick={fetchLeaderboard}
          />
          <GameBackLink />
        </div>
      )}

      {(view === 'game_ai' || view === 'game_friend') && (
        <>
          <div className="gs-stat-row">
            {view === 'game_ai' ? (
              <div className="gs-pill-group">
                {['Easy', 'Hard'].map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setDifficulty(l)}
                    className={`gs-pill-btn ${difficulty === l ? 'active' : ''}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            ) : (
              <span className="gs-stat-chip">2-Player Local</span>
            )}

            <div
              className="gs-stat-chip"
              style={{
                color: winner ? '#34d399' : isDraw ? '#ecc846' : '#e5e4de',
              }}
            >
              {winner ? `WINNER: ${winner}` : isDraw ? 'DRAW' : `TURN: ${isXNext ? 'X' : 'O'}`}
            </div>
          </div>

          <div className={styles.board}>
            {board.map((val, idx) => (
              <div
                key={idx}
                className={`${styles.square} ${val === 'X' ? styles.x : val === 'O' ? styles.o : ''}`}
                onClick={() => handleUserClick(idx)}
              >
                {val}
              </div>
            ))}
          </div>

          <GameActionBar
            onMenu={() => {
              setView('menu');
              resetGame();
            }}
            onRestart={resetGame}
            restartVariant="steel"
          />
        </>
      )}

      {view === 'leaderboard' && (
        <GameLeaderboard
          title="Hall of Fame"
          isLoading={isLoading}
          entries={leaderboardData}
          emptyText="No matches played yet."
          onBack={() => setView('menu')}
          renderScore={(player) => (
            <>
              <div>{player.wins}W - {player.losses}L</div>
              <div style={{ fontSize: '0.7rem', opacity: 0.65 }}>{player.winRate}% Rate</div>
            </>
          )}
        />
      )}
    </GameShell>
  );
};

export default TicTacToe;
