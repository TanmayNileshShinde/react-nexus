import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Trophy, Bot, Users } from 'lucide-react';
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

  // ui components
  const MenuCard = ({ icon: Icon, title, subtitle, onClick, color }) => (
    <div onClick={onClick} className="glass-panel" style={{ 
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '20px', padding: '25px', 
      border: `1px solid ${color}`, background: `linear-gradient(145deg, rgba(255,255,255,0.03) 0%, ${color}10 100%)`,
      transition: 'all 0.3s ease', boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
      marginBottom: '15px'
    }}
    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = `0 10px 40px ${color}30`; }}
    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 30px rgba(0, 0, 0, 0.1)'; }}
    >
      <div style={{ background: `${color}20`, padding: '15px', borderRadius: '12px' }}>
        <Icon size={32} color={color}/>
      </div>
      <div style={{ textAlign: 'left' }}>
        <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem', fontWeight: '700', color: 'white' }}>{title}</h3>
        <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.6, color: 'white' }}>{subtitle}</p>
      </div>
    </div>
  );

  return (
    <div className="glass-panel" style={{ 
      width: '100%', maxWidth: '450px', minHeight: '600px', 
      padding: '30px', position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column', margin: '40px auto'
    }}>
      
      {/* HEADER */}
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h2 style={{ 
          fontSize: '2rem', fontWeight: '800', margin: 0, 
          background: 'linear-gradient(to right, #ffd700, #ff8c00)', WebkitBackgroundClip: 'text', color: 'transparent',
          textTransform: 'uppercase', letterSpacing: '2px'
        }}>
          Chess Arena
        </h2>
      </div>

      {/* VIEW: MENU */}
      {view === 'menu' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <MenuCard icon={Bot} title="Vs AI (Ranked)" subtitle="Climb the global ranks" color="#ffd700" onClick={() => setView('game_ai')} />
          <MenuCard icon={Users} title="Vs Friend" subtitle="Local multiplayer classic" color="#00f3ff" onClick={() => setView('game_friend')} />
          <MenuCard icon={Trophy} title="Leaderboard" subtitle="See who rules the Arena" color="#bc13fe" onClick={fetchLeaderboard} />
          <Link to="/" style={{ textAlign: 'center', marginTop: '30px', color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <ArrowLeft size={14}/> Back to Nexus
          </Link>
        </div>
      )}

      {/* VIEW: GAME */}
      {(view === 'game_ai' || view === 'game_friend') && (
        <div className={styles.container} style={{ flex: 1 }}>
          <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: '20px', minHeight: '40px' }}>
            {!user ? (
              <button onClick={handleLogin} style={{ background: 'white', color: '#0f172a', border: 'none', padding: '8px 16px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer' }}>Login with Google</button>
            ) : (
              <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '5px 15px', borderRadius: '30px', border: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'white' }}>{user.displayName}</div>
                  <div style={{ fontSize: '0.7rem', color: '#ffd700' }}>{stats.chessWins || 0}W - {stats.chessLosses || 0}L</div>
                </div>
                <img src={user.photoURL} alt="User" referrerPolicy="no-referrer" style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid #ffd700' }} />
              </div>
            )}
          </div>

          <div style={{
            width: '100%',
            padding: '10px 14px',
            marginBottom: '12px',
            borderRadius: '10px',
            background: game.isGameOver()
              ? 'rgba(255, 215, 0, 0.14)'
              : game.inCheck()
              ? 'rgba(248, 113, 113, 0.16)'
              : 'rgba(255, 255, 255, 0.05)',
            border: game.isGameOver()
              ? '1px solid rgba(255, 215, 0, 0.45)'
              : game.inCheck()
              ? '1px solid rgba(248, 113, 113, 0.45)'
              : '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: '0.9rem',
            fontWeight: 700,
            textAlign: 'center',
            color: game.isGameOver() ? '#ffd700' : game.inCheck() ? '#f87171' : '#f5f7fa',
          }}>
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

          <div style={{ width: '100%', marginBottom: '30px', boxShadow: '0 0 50px rgba(255, 215, 0, 0.1)' }}>
             <Chessboard options={{ position: game.fen(), onPieceDrop: onDrop, boardOrientation: 'white' }} />
          </div>

          <div style={{ display: 'flex', gap: '15px', marginTop: 'auto' }}>
            <button className={styles.button} onClick={() => resetChess('menu')} style={{ flex: 1, padding: '15px', background: 'rgba(255, 68, 68, 0.1)', border: '1px solid rgba(255, 68, 68, 0.3)' }}><ArrowLeft size={18}/> MENU</button>
            <button className={styles.button} onClick={() => resetChess()} style={{ flex: 1, padding: '15px', background: 'rgba(255, 215, 0, 0.1)', border: '1px solid rgba(255, 215, 0, 0.3)', color: '#ffd700' }}><RefreshCw size={18}/> RESTART</button>
          </div>
        </div>
      )}

      {/* VIEW: LEADERBOARD (Cloned from Page 1) */}
      {view === 'leaderboard' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
             <button onClick={() => setView('menu')} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}><ArrowLeft size={24}/></button>
            <h3 style={{ margin: 0, fontSize: '1.5rem', color: '#ffcc00' }}>Hall of Fame</h3>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {isLoading ? (
               <div style={{ textAlign: 'center', opacity: 0.5, marginTop: '50px' }}>Fetching Data...</div>
            ) : (
              leaderboardData.map((player, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px', marginBottom: '10px', borderRadius: '12px', background: index === 0 ? 'linear-gradient(90deg, rgba(255,215,0,0.2) 0%, rgba(255,255,255,0.05) 100%)' : 'rgba(255,255,255,0.05)', border: index === 0 ? '1px solid rgba(255,215,0,0.5)' : '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: index === 0 ? '#ffd700' : 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: index === 0 ? 'black' : 'white' }}>{index + 1}</div>
                    <img src={player.photoURL} alt="Player" referrerPolicy="no-referrer" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'white' }}>{player.displayName || "Unknown"}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#ffd700', fontWeight: 'bold' }}>{player.chessWins || 0}W</div>
                    <div style={{ fontSize: '0.7rem', opacity: 0.5, color: 'white' }}>{player.chessMatches || 0} Games</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChessGame;
