import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Trophy, ChevronUp, ChevronDown, Flag } from 'lucide-react';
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

  const MenuCard = ({ icon: Icon, title, subtitle, onClick, color }) => (
    <div onClick={onClick} className="glass-panel" style={{ 
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '20px', padding: '30px', 
      border: `1px solid ${color}`, background: `linear-gradient(145deg, rgba(255,255,255,0.03) 0%, ${color}10 100%)`,
      transition: 'all 0.3s ease', boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)', marginBottom: '20px'
    }}
    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = `0 10px 40px ${color}30`; }}
    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 30px rgba(0, 0, 0, 0.1)'; }}
    >
      <div style={{ background: `${color}20`, padding: '20px', borderRadius: '12px' }}>
        <Icon size={40} color={color}/>
      </div>
      <div style={{ textAlign: 'left' }}>
        <h3 style={{ margin: '0 0 5px 0', fontSize: '1.5rem', fontWeight: '700', color: 'white' }}>{title}</h3>
        <p style={{ margin: 0, fontSize: '1rem', opacity: 0.6, color: 'white' }}>{subtitle}</p>
      </div>
    </div>
  );

  return (
    <div className="glass-panel" style={{ 
      width: '100%', maxWidth: '800px', minHeight: 'min(800px, 85vh)', 
      padding: 'clamp(16px, 4vw, 40px)', margin: '24px auto', display: 'flex', flexDirection: 'column', boxSizing: 'border-box'
    }}>
      
      {/* HEADER */}
      <div style={{ textAlign: 'center', marginBottom: 'clamp(20px, 4vw, 40px)' }}>
        <h2 style={{ 
          fontSize: 'clamp(2rem, 5vw, 3.2rem)', fontWeight: '900', margin: 0, 
          fontFamily: 'var(--font-display)', color: '#ecc846',
          textTransform: 'uppercase', letterSpacing: '2px'
        }}>
          F1 Higher / Lower
        </h2>
      </div>

      {view === 'menu' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', maxWidth: '500px', margin: '0 auto', width: '100%' }}>
          <MenuCard icon={Flag} title="Play Career Mode" subtitle="Ranked F1 Trivia" color="#94b5c4" onClick={() => { setView('game'); resetGame(); }} />
          <MenuCard icon={Trophy} title="Hall of Fame" subtitle="Top Paddock Scores" color="#ecc846" onClick={fetchLeaderboard} />
          
          <Link to="/" style={{ textAlign: 'center', marginTop: '40px', color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <ArrowLeft size={16}/> Back to Nexus
          </Link>
        </div>
      )}

      {view === 'game' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          
          {/* Top Bar (Score & User) */}
          <div style={{ width: '100%', maxWidth: '750px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', fontWeight: 900, color: '#ecc846', letterSpacing: '0.04em' }}>
              STREAK: {score}
            </div>
            
            {!user ? (
              <button onClick={handleLogin} style={{ background: '#ecc846', color: '#252422', border: 'none', padding: '10px 20px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Login to Save</button>
            ) : (
              <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div>
                  <div style={{ fontSize: '1rem', color: 'white', fontWeight: 'bold' }}>{user.displayName}</div>
                  <div style={{ fontSize: '0.85rem', color: '#ffd700' }}>Best: {stats.f1HighScore}</div>
                </div>
                <img src={user.photoURL} alt="User" referrerPolicy="no-referrer" style={{ width: 45, height: 45, borderRadius: '50%', border: '3px solid #ff1801' }} />
              </div>
            )}
          </div>

          {/* BULLETPROOF DRIVER CARDS ARENA */}
          <div className="f1-duel-row" style={{ 
            display: 'flex', width: '100%', maxWidth: '750px', gap: '20px', 
            minHeight: '450px', alignItems: 'stretch', boxSizing: 'border-box'
          }}>
            
            {/* LEFT CARD: Current Driver */}
            <div className="glass-panel f1-duel-card" style={{ 
              flex: 1, minHeight: '360px', display: 'flex', flexDirection: 'column', alignItems: 'center',
              background: `linear-gradient(to bottom, ${currentDriver.color}11, rgba(0,0,0,0.6))`, 
              border: `2px solid ${currentDriver.color}`, boxShadow: `0 0 30px ${currentDriver.color}33`,
              padding: '20px', boxSizing: 'border-box'
            }}>
              
              {/* 1. Image Container - STRICT 150px Height */}
              <div style={{ height: '150px', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '15px', flexShrink: 0 }}>
                <img src={currentDriver.img} alt={currentDriver.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', filter: `drop-shadow(0 0 10px ${currentDriver.color}88)` }} />
              </div>
              
              {/* 2. Name Container - STRICT 40px Height */}
              <div style={{ height: '40px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px', flexShrink: 0 }}>
                <h2 style={{ color: currentDriver.color, fontSize: '2rem', textAlign: 'center', margin: 0, textShadow: `0 0 10px ${currentDriver.color}55`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{currentDriver.name}</h2>
              </div>
              
              {/* 3. 'Has' Text - STRICT 25px Height */}
              <div style={{ height: '25px', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.2rem', margin: 0 }}>Has</p>
              </div>

              {/* 4. Number Container - STRICT 100px Height */}
              <div style={{ height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '10px 0', flexShrink: 0 }}>
                <h1 style={{ color: 'white', fontSize: '4.5rem', margin: 0, textShadow: '0 0 20px rgba(255,255,255,0.5)', lineHeight: 1 }}>{currentDriver.podiums}</h1>
              </div>

              {/* 5. 'Podiums' Text - STRICT 25px Height */}
              <div style={{ height: '25px', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.2rem', margin: 0, textTransform: 'uppercase', letterSpacing: '2px' }}>Podiums</p>
              </div>
            </div>

            {/* VS Badge */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <div style={{ background: '#333', padding: '20px', borderRadius: '50%', color: 'white', fontWeight: '900', fontSize: '1.5rem', boxShadow: '0 0 20px rgba(0,0,0,0.8)', zIndex: 10 }}>
                VS
              </div>
            </div>

            {/* RIGHT CARD: Next Driver Guessing */}
            <div className="glass-panel f1-duel-card" style={{ 
              flex: 1, minHeight: '360px', display: 'flex', flexDirection: 'column', alignItems: 'center',
              background: `linear-gradient(to bottom, ${nextDriver.color}11, rgba(0,0,0,0.6))`, 
              border: `2px solid ${isGameOver ? '#ff1801' : nextDriver.color}`, boxShadow: `0 0 30px ${nextDriver.color}33`,
              padding: '20px', boxSizing: 'border-box'
            }}>
              
              {/* 1. Image Container - STRICT 150px Height */}
              <div style={{ height: '150px', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '15px', flexShrink: 0 }}>
                <img src={nextDriver.img} alt={nextDriver.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', filter: `drop-shadow(0 0 10px ${nextDriver.color}88)` }} />
              </div>
              
              {/* 2. Name Container - STRICT 40px Height */}
              <div style={{ height: '40px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px', flexShrink: 0 }}>
                <h2 style={{ color: nextDriver.color, fontSize: '2rem', textAlign: 'center', margin: 0, textShadow: `0 0 10px ${nextDriver.color}55`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nextDriver.name}</h2>
              </div>
              
              {/* 3. 'Has' Text - STRICT 25px Height */}
              <div style={{ height: '25px', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.2rem', margin: 0 }}>Has</p>
              </div>

              {/* 4. Buttons / Number Container - STRICT 100px Height */}
              <div style={{ height: '100px', width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', margin: '10px 0', flexShrink: 0 }}>
                {!revealMode && !isGameOver ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '85%' }}>
                    <button onClick={() => handleGuess('higher')} style={{ height: '45px', background: 'rgba(0, 175, 58, 0.2)', border: '2px solid #00af3a', color: '#00af3a', borderRadius: '12px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px', padding: 0 }}>
                      <ChevronUp size={20}/> HIGHER
                    </button>
                    <button onClick={() => handleGuess('lower')} style={{ height: '45px', background: 'rgba(255, 24, 1, 0.2)', border: '2px solid #ff1801', color: '#ff1801', borderRadius: '12px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px', padding: 0 }}>
                      <ChevronDown size={20}/> LOWER
                    </button>
                  </div>
                ) : (
                  <h1 style={{ color: isGameOver ? '#ff1801' : 'white', fontSize: '4.5rem', margin: 0, textShadow: `0 0 20px ${isGameOver ? 'rgba(255,24,1,0.5)' : 'rgba(255,255,255,0.5)'}`, lineHeight: 1 }}>
                    {nextDriver.podiums}
                  </h1>
                )}
              </div>

              {/* 5. 'Podiums' Text - STRICT 25px Height */}
              <div style={{ height: '25px', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.2rem', margin: 0, textTransform: 'uppercase', letterSpacing: '2px' }}>Podiums</p>
              </div>
            </div>

          </div>

          {/* Game Over Message */}
          <div style={{ height: '50px', marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
            {isGameOver && (
              <h2 style={{ color: '#ff1801', margin: 0, fontSize: '2.5rem', textShadow: '0 0 20px rgba(255,24,1,0.6)', animation: 'fadeIn 0.5s ease' }}>CRASHED OUT!</h2>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '20px', marginTop: '10px', width: '100%', maxWidth: '750px' }}>
            <button onClick={() => { if (revealTimeoutRef.current) { clearTimeout(revealTimeoutRef.current); revealTimeoutRef.current = null; } setRevealMode(false); setView('menu'); setIsGameOver(false); }} style={{ flex: 1, padding: '20px', background: 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '12px', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
              <ArrowLeft size={24}/> MENU
            </button>
            <button onClick={resetGame} style={{ flex: 1, padding: '20px', background: 'rgba(255, 24, 1, 0.1)', border: '2px solid #ff1801', color: '#ff1801', borderRadius: '12px', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
              <RefreshCw size={24}/> PLAY AGAIN
            </button>
          </div>
        </div>
      )}

      {/* LEADERBOARD VIEW */}
      {view === 'leaderboard' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '30px' }}>
             <button onClick={() => setView('menu')} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}><ArrowLeft size={32}/></button>
            <h3 style={{ margin: 0, fontSize: '2rem', color: '#ffcc00' }}>Hall of Fame</h3>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px' }}>
            {isLoading ? (
               <div style={{ textAlign: 'center', opacity: 0.5, marginTop: '50px', color: 'white', fontSize: '1.2rem' }}>Fetching Paddock Data...</div>
            ) : leaderboardData.length === 0 ? (
               <div style={{ textAlign: 'center', opacity: 0.5, marginTop: '50px', color: 'white', fontSize: '1.2rem' }}>No streaks yet. Set the pace!</div>
            ) : (
              leaderboardData.map((player, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px', marginBottom: '15px', borderRadius: '16px', background: index === 0 ? 'linear-gradient(90deg, rgba(255,215,0,0.2) 0%, rgba(255,255,255,0.05) 100%)' : 'rgba(255,255,255,0.05)', border: index === 0 ? '2px solid rgba(255,215,0,0.5)' : '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: index === 0 ? '#ffd700' : 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: index === 0 ? 'black' : 'white', fontSize: '1.2rem' }}>{index + 1}</div>
                    <img src={player.photoURL} alt="Player" referrerPolicy="no-referrer" style={{ width: 50, height: 50, borderRadius: '50%' }} />
                    <div style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'white' }}>{player.displayName || "Unknown"}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#ff1801', fontWeight: 'bold', fontSize: '1.8rem' }}>{player.f1HighScore || 0}</div>
                    <div style={{ fontSize: '0.9rem', opacity: 0.5, color: 'white' }}>Best Streak</div>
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

export default F1HigherLower;
