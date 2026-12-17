import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ChevronUp, ChevronDown, Flag } from 'lucide-react';
import { GameShell, GameMenuCard, GameBackLink, GameActionBar, GameLeaderboard } from '../components/GameShell';
import sound from '../utils/audioFX';

// firebase
import { db } from '../firebase';
import { doc, setDoc, getDoc, runTransaction, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

// driver data
const f1Data = [
  { id: 1, name: 'Albon', color: '#005AFF', img: '/drivers/albon.webp', podiums: 2 },
  { id: 2, name: 'Alonso', color: '#006F62', img: '/drivers/alonso.webp', podiums: 106 },
  { id: 3, name: 'Antonelli', color: '#00D2BE', img: '/drivers/antonelli.webp', podiums: 3 },
  { id: 4, name: 'Bearman', color: '#B6BABD', img: '/drivers/bearman.webp', podiums: 0 },
  { id: 5, name: 'Bortoleto', color: '#00e701', img: '/drivers/bortoleto.webp', podiums: 0 },
  { id: 6, name: 'Bottas', color: '#B6BABD', img: '/drivers/bottas.webp', podiums: 67 },
  { id: 7, name: 'Colapinto', color: '#005AFF', img: '/drivers/colapinto.webp', podiums: 0 },
  { id: 8, name: 'Gasly', color: '#FF87BC', img: '/drivers/gasly.webp', podiums: 5 },
  { id: 9, name: 'Hadjar', color: '#6692FF', img: '/drivers/hadjar.webp', podiums: 1 },
  { id: 10, name: 'Hamilton', color: '#EF1A2D', img: '/drivers/hamilton.webp', podiums: 202 },
  { id: 11, name: 'Hulkenberg', color: '#00e701', img: '/drivers/hulkenberg.webp', podiums: 1 },
  { id: 12, name: 'Lawson', color: '#6692FF', img: '/drivers/lawson.webp', podiums: 0 },
  { id: 13, name: 'Leclerc', color: '#EF1A2D', img: '/drivers/leclerc.webp', podiums: 50 },
  { id: 14, name: 'Lindblad', color: '#101C50', img: '/drivers/lindblad.webp', podiums: 0 },
  { id: 15, name: 'Norris', color: '#FF8000', img: '/drivers/norris.webp', podiums: 44 },
  { id: 16, name: 'Ocon', color: '#B6BABD', img: '/drivers/ocon.webp', podiums: 4 },
  { id: 17, name: 'Perez', color: '#101C50', img: '/drivers/perez.webp', podiums: 39 },
  { id: 18, name: 'Piastri', color: '#FF8000', img: '/drivers/piastri.webp', podiums: 26 },
  { id: 19, name: 'Russell', color: '#00D2BE', img: '/drivers/russell.webp', podiums: 24 },
  { id: 20, name: 'Sainz', color: '#005AFF', img: '/drivers/sainz.webp', podiums: 29 },
  { id: 21, name: 'Stroll', color: '#006F62', img: '/drivers/stroll.webp', podiums: 3 },
  { id: 22, name: 'Verstappen', color: '#101C50', img: '/drivers/verstappen.webp', podiums: 127 }
];

const getRandomDriver = (excludeDriver) => {
  let driver;
  do {
    driver = f1Data[Math.floor(Math.random() * f1Data.length)];
  } while (excludeDriver && driver.id === excludeDriver.id);
  return driver;
};

const F1HigherLower = () => {
  const { user, loginWithGoogle } = useAuth();
  const [view, setView] = useState('menu'); 
  const [stats, setStats] = useState({ f1HighScore: 0, f1Matches: 0 });
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const [currentDriver, setCurrentDriver] = useState(() => getRandomDriver(null));
  const [nextDriver, setNextDriver] = useState(() => getRandomDriver(currentDriver));
  const [score, setScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [revealMode, setRevealMode] = useState(false);
  const revealTimeoutRef = useRef(null);
  const gameOverRef = useRef(null);

  useEffect(() => () => {
    if (revealTimeoutRef.current) {
      clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const syncUser = async () => {
      if (!user) {
        setStats({ f1HighScore: 0, f1Matches: 0 });
        return;
      }
      try {
        const userRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(userRef);
        if (cancelled) return;
        if (!docSnap.exists()) {
          const initialData = { displayName: user.displayName, photoURL: user.photoURL, f1HighScore: 0, f1Matches: 0 };
          await setDoc(userRef, initialData, { merge: true });
          if (!cancelled) setStats({ f1HighScore: 0, f1Matches: 0 });
        } else {
          const data = docSnap.data();
          setStats({ f1HighScore: data.f1HighScore || 0, f1Matches: data.f1Matches || 0 });
        }
      } catch (error) {
        console.error("Failed to sync F1 stats", error);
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

  const fetchLeaderboard = async () => {
    setView('leaderboard');
    setIsLoading(true);
    try {
      const q = query(collection(db, "users"), orderBy("f1HighScore", "desc"), limit(10));
      const querySnapshot = await getDocs(q);
      setLeaderboardData(querySnapshot.docs.map(doc => doc.data()));
    } catch (error) { console.error("Error fetching leaderboard:", error); } 
    finally { setIsLoading(false); }
  };

  const resetGame = () => {
    if (revealTimeoutRef.current) {
      clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
    sound.playClick();
    const first = getRandomDriver(null);
    setCurrentDriver(first);
    setNextDriver(getRandomDriver(first));
    setScore(0);
    setIsGameOver(false);
    setRevealMode(false);
  };

  const gameOver = async (finalScore) => {
    sound.playGameOver();
    setIsGameOver(true);
    if (!user) return;

    const userRef = doc(db, "users", user.uid);
    try {
      const updated = await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        const existing = snap.exists() ? snap.data() : {};
        const nextHighScore = Math.max(existing.f1HighScore || 0, finalScore);
        const nextMatches = (existing.f1Matches || 0) + 1;
        tx.set(
          userRef,
          {
            displayName: user.displayName,
            photoURL: user.photoURL,
            f1HighScore: nextHighScore,
            f1Matches: nextMatches,
          },
          { merge: true }
        );
        return { f1HighScore: nextHighScore, f1Matches: nextMatches };
      });
      setStats(updated);
    } catch (error) {
      console.error('Failed to update F1 stats', error);
    }
  };
  gameOverRef.current = gameOver;

  const handleGuess = (guessType) => {
    if (revealMode || isGameOver) return;
    sound.playClick();
    setRevealMode(true);

    const isHigher = nextDriver.podiums >= currentDriver.podiums;
    const isLower = nextDriver.podiums <= currentDriver.podiums;
    
    let isCorrect = false;
    if (guessType === 'higher' && isHigher) isCorrect = true;
    if (guessType === 'lower' && isLower) isCorrect = true;

    const currentScoreSnapshot = score;
    revealTimeoutRef.current = setTimeout(() => {
      revealTimeoutRef.current = null;
      if (isCorrect) {
        sound.playScore();
        setScore(s => s + 1);
        setCurrentDriver(nextDriver);
        setNextDriver(getRandomDriver(nextDriver));
        setRevealMode(false);
      } else {
        gameOverRef.current?.(currentScoreSnapshot);
      }
    }, 1500); 
  };

  return (
    <GameShell
      index="08"
      size="lg"
      title="F1 Higher / Lower"
      subtitle="Podiums & Career Records"
      rightSlot={
        user ? (
          <div className="gs-stat-chip" style={{ color: '#ecc846' }}>
            Best Streak: {stats.f1HighScore || 0}
          </div>
        ) : null
      }
    >
      {view === 'menu' && (
        <div className="gs-menu-stack">
          <GameMenuCard icon={Flag} title="Play Career Mode" subtitle="Ranked F1 Trivia" accent="#94b5c4" onClick={() => { setView('game'); resetGame(); }} />
          <GameMenuCard icon={Trophy} title="Hall of Fame" subtitle="Top Paddock Scores" accent="#ecc846" onClick={fetchLeaderboard} />
          <GameBackLink />
        </div>
      )}

      {view === 'game' && (
        <>
          <div className="gs-stat-row">
            <div className="gs-stat-chip" style={{ color: '#ecc846' }}>STREAK: {score}</div>
            <div className="gs-stat-chip">CAREER PODIUMS</div>
          </div>

          <div className="f1-duel-row" style={{ display: 'flex', width: '100%', gap: '16px', alignItems: 'stretch', boxSizing: 'border-box' }}>
            <div className="f1-duel-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#22211f', border: `1.5px solid ${currentDriver.color}`, borderRadius: '10px', padding: '20px', boxSizing: 'border-box' }}>
              <div style={{ height: '140px', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '12px', flexShrink: 0 }}>
                <img src={currentDriver.img} alt={currentDriver.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 6px 0', fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 900, textTransform: 'uppercase', color: '#e5e4de' }}>{currentDriver.name}</h3>
                <p style={{ margin: '0 0 4px 0', fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>has</p>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '3.2rem', fontWeight: 900, color: '#ecc846', lineHeight: 1 }}>{currentDriver.podiums}</div>
                <div style={{ fontSize: '0.72rem', letterSpacing: '0.1em', color: 'var(--text-dim)', marginTop: '4px' }}>PODIUMS</div>
              </div>
            </div>

            <div className="f1-duel-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#22211f', border: `1.5px solid ${revealMode ? (isGameOver ? '#ef4444' : '#34d399') : nextDriver.color}`, borderRadius: '10px', padding: '20px', boxSizing: 'border-box' }}>
              <div style={{ height: '140px', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '12px', flexShrink: 0 }}>
                <img src={nextDriver.img} alt={nextDriver.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 6px 0', fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 900, textTransform: 'uppercase', color: '#e5e4de' }}>{nextDriver.name}</h3>
                <p style={{ margin: '0 0 12px 0', fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>has</p>
                {revealMode ? (
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '3.2rem', fontWeight: 900, color: isGameOver ? '#ef4444' : '#34d399', lineHeight: 1 }}>{nextDriver.podiums}</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                    <button type="button" onClick={() => handleGuess('higher')} className="gs-btn gs-btn-steel" style={{ flex: 'none', width: '100%' }}><ChevronUp size={18} /> HIGHER</button>
                    <button type="button" onClick={() => handleGuess('lower')} className="gs-btn gs-btn-secondary" style={{ flex: 'none', width: '100%' }}><ChevronDown size={18} /> LOWER</button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {isGameOver && (
            <div className="gs-stat-chip" style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.45)' }}>
              CRASHED OUT — FINAL STREAK: {score}
            </div>
          )}

          <GameActionBar
            onMenu={() => {
              if (revealTimeoutRef.current) { clearTimeout(revealTimeoutRef.current); revealTimeoutRef.current = null; }
              setRevealMode(false); setView('menu'); setIsGameOver(false);
            }}
            onRestart={resetGame}
            restartLabel="Play Again"
            restartVariant="amber"
          />
        </>
      )}

      {view === 'leaderboard' && (
        <GameLeaderboard
          title="Hall of Fame"
          isLoading={isLoading}
          entries={leaderboardData}
          emptyText="No streaks yet. Set the pace!"
          onBack={() => setView('menu')}
          renderScore={(player) => (
            <>
              <div>{player.f1HighScore || 0}</div>
              <div style={{ fontSize: '0.7rem', opacity: 0.65 }}>Best Streak</div>
            </>
          )}
        />
      )}
    </GameShell>
  );
};

export default F1HigherLower;
