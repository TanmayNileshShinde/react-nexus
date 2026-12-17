import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Bot, Users } from 'lucide-react';
import { GameShell, GameMenuCard, GameBackLink, GameActionBar, GameLeaderboard } from '../components/GameShell';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { getBestChessMove } from '../utils/chessAI';
import styles from '../styles/Game.module.css';

// firebase
import { db } from '../firebase';
import { doc, setDoc, getDoc, runTransaction, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

const ChessGame = () => {
  // state
  const { user, loginWithGoogle } = useAuth();
  const [view, setView] = useState('menu'); 
  const [game, setGame] = useState(new Chess());
  const [difficulty] = useState(2); 
  const [stats, setStats] = useState({ chessWins: 0, chessLosses: 0, chessMatches: 0 });
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const aiTimeoutRef = useRef(null);
  const makeMoveRef = useRef(null);

  const clearAiTimeout = () => {
    if (aiTimeoutRef.current) {
      clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }
  };

  useEffect(() => () => clearAiTimeout(), []);

  const resetChess = (nextView) => {
    clearAiTimeout();
    setGame(new Chess());
    if (nextView) setView(nextView);
  };

  // --- 2. AUTH & DATA SYNC ---
  useEffect(() => {
    let cancelled = false;
    const syncUser = async () => {
      if (!user) {
        setStats({ chessWins: 0, chessLosses: 0, chessMatches: 0 });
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
            chessWins: 0, chessLosses: 0, chessMatches: 0
          };
          await setDoc(userRef, initialData, { merge: true });
          if (!cancelled) setStats({ chessWins: 0, chessLosses: 0, chessMatches: 0 });
        } else {
          const data = docSnap.data();
          setStats({
            chessWins: data.chessWins || 0,
            chessLosses: data.chessLosses || 0,
            chessMatches: data.chessMatches || 0,
          });
        }
      } catch (error) {
        console.error("Failed to sync chess stats", error);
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
      const q = query(collection(db, "users"), orderBy("chessWins", "desc"), limit(10));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => doc.data());
      setLeaderboardData(data);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 4. GAME LOGIC ---
  const makeMove = (move) => {
    try {
      const gameCopy = new Chess();
      const pgn = game.pgn();
      if (pgn) gameCopy.loadPgn(pgn);
      else gameCopy.load(game.fen());
      const result = gameCopy.move(move);
      if (result) {
        setGame(gameCopy);
        
        // Ranked Stat Check
        if (gameCopy.isGameOver() && view === 'game_ai' && user) {
          const won = gameCopy.isCheckmate() && gameCopy.turn() === 'b'; 
          const isDraw = gameCopy.isDraw();
          if (!isDraw) updateStats(won);
        }
        return gameCopy;
      }
    } catch { return null; }
    return null;
  };
  makeMoveRef.current = makeMove;

  const updateStats = async (isWin) => {
    if (!user) return;
    const userRef = doc(db, "users", user.uid);

    try {
      const updated = await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        const existing = snap.exists() ? snap.data() : {};
        const nextMatches = (existing.chessMatches || 0) + 1;
        const nextWins = (existing.chessWins || 0) + (isWin ? 1 : 0);
        const nextLosses = (existing.chessLosses || 0) + (!isWin ? 1 : 0);
        tx.set(
          userRef,
          {
            displayName: user.displayName,
            photoURL: user.photoURL,
            chessMatches: nextMatches,
            chessWins: nextWins,
            chessLosses: nextLosses,
          },
          { merge: true }
        );
        return { chessMatches: nextMatches, chessWins: nextWins, chessLosses: nextLosses };
      });
      setStats(updated);
    } catch (error) {
      console.error('Failed to update chess stats', error);
    }
  };

  const onDrop = (arg1, arg2) => {
    const sourceSquare = typeof arg1 === 'object' ? arg1.sourceSquare : arg1;
    const targetSquare = typeof arg1 === 'object' ? arg1.targetSquare : arg2;
    if (!targetSquare || (view === 'game_ai' && game.turn() !== 'w')) return false;

    const move = { from: sourceSquare, to: targetSquare, promotion: 'q' };
    const updatedGame = makeMove(move);
    if (!updatedGame) return false;

    if (view === 'game_ai' && !updatedGame.isGameOver()) {
      clearAiTimeout();
      const fenSnapshot = updatedGame.fen();
      aiTimeoutRef.current = setTimeout(() => {
        aiTimeoutRef.current = null;
        const bestMove = getBestChessMove(fenSnapshot, difficulty);
        if (bestMove && makeMoveRef.current) {
          makeMoveRef.current(bestMove);
        }
      }, 350);
    }
    return true;
  };

  return (
    <GameShell
      index="02"
      size="sm"
      title="Chess Arena"
      subtitle="Alpha-Beta AI & Local 2P"
      rightSlot={
        user ? (
          <div className="gs-stat-chip" style={{ color: '#ecc846' }}>
            {stats.chessWins || 0}W - {stats.chessLosses || 0}L
          </div>
        ) : null
      }
    >
      {view === 'menu' && (
        <div className="gs-menu-stack">
          <GameMenuCard icon={Bot} title="Vs AI (Ranked)" subtitle="Climb the global ranks" accent="#ecc846" onClick={() => setView('game_ai')} />
          <GameMenuCard icon={Users} title="Vs Friend" subtitle="Local multiplayer classic" accent="#94b5c4" onClick={() => setView('game_friend')} />
          <GameMenuCard icon={Trophy} title="Leaderboard" subtitle="See who rules the Arena" accent="#e5e4de" onClick={fetchLeaderboard} />
          <GameBackLink />
        </div>
      )}

      {(view === 'game_ai' || view === 'game_friend') && (
        <>
          <div
            className="gs-stat-chip"
            style={{
              width: '100%',
              textAlign: 'center',
              color: game.isGameOver() ? '#ecc846' : game.inCheck() ? '#f87171' : '#e5e4de',
              borderColor: game.isGameOver() ? 'rgba(236, 200, 70, 0.45)' : game.inCheck() ? 'rgba(248, 113, 113, 0.45)' : 'rgba(229, 228, 222, 0.14)',
            }}
          >
            {game.isCheckmate()
              ? `Checkmate — ${game.turn() === 'w' ? 'Black' : 'White'} wins`
              : game.isStalemate()
              ? 'Draw — Stalemate'
              : game.isDraw()
              ? 'Draw — Insufficient Material or Repetition'
              : game.inCheck()
              ? `${game.turn() === 'w' ? 'White' : 'Black'} is in Check`
              : `${game.turn() === 'w' ? 'White' : 'Black'} to move`}
          </div>

          <div style={{ width: '100%' }}>
            <Chessboard
              options={{
                position: game.fen(),
                onPieceDrop: onDrop,
                boardOrientation: 'white',
                lightSquareStyle: { backgroundColor: '#e5e4de' },
                darkSquareStyle: { backgroundColor: '#6c8c9c' },
                boardStyle: { borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(229, 228, 222, 0.22)' },
              }}
            />
          </div>

          <GameActionBar onMenu={() => resetChess('menu')} onRestart={() => resetChess()} restartVariant="amber" />
        </>
      )}

      {view === 'leaderboard' && (
        <GameLeaderboard
          title="Hall of Fame"
          isLoading={isLoading}
          entries={leaderboardData}
          emptyText="No chess matches played yet."
          onBack={() => setView('menu')}
          renderScore={(player) => (
            <>
              <div>{player.chessWins || 0}W - {player.chessLosses || 0}L</div>
              <div style={{ fontSize: '0.7rem', opacity: 0.65 }}>Wins</div>
            </>
          )}
        />
      )}
    </GameShell>
  );
};

export default ChessGame;
