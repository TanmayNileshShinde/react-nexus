import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Terminal } from 'lucide-react';
import { GameShell, GameMenuCard, GameBackLink, GameActionBar, GameLeaderboard } from '../components/GameShell';


// firebase
import { db } from '../firebase';
import { doc, setDoc, getDoc, runTransaction, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

const codeSnippets = [
  // --- REACT & JSX ---
  "const [user, setUser] = useState(null);",
  "useEffect(() => {\n  console.log('Component mounted');\n}, []);",
  "<div className=\"glass-panel\">\n  <h1>React Nexus</h1>\n</div>",
  "const newBoard = [...board];\nnewBoard[index] = isXNext ? 'X' : 'O';",

  // --- PYTHON ---
  "def calculate_score(points, bonus):\n    return points + (bonus * 2)",
  "import pandas as pd\ndf = pd.read_csv('data.csv')\nprint(df.head())",
  "for i in range(10):\n    print(f'Processing item {i}')",
  "with open('config.json', 'r') as file:\n    data = json.load(file)",

  // --- ANGULAR (TypeScript) ---
  "@Component({\n  selector: 'app-root',\n  templateUrl: './app.component.html'\n})\nexport class AppComponent {}",
  "ngOnInit(): void {\n  this.dataService.fetchData().subscribe();\n}",
  "import { Injectable } from '@angular/core';\n@Injectable({ providedIn: 'root' })",

  // --- ANGULARJS (Legacy 1.x) ---
  "app.controller('MainCtrl', function($scope) {\n  $scope.greeting = 'Hello World';\n});",
  "angular.module('myApp', []).directive('myDirective', function() {});",
  "$http.get('/api/data').then(function(response) {\n  $scope.data = response.data;\n});",

  // --- NODE.JS / EXPRESS ---
  "app.get('/api/users', (req, res) => {\n  res.json({ status: 'success' });\n});",
  "mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true });"
];

const TypingMaster = () => {
  // state
  const { user, loginWithGoogle } = useAuth();
  const [view, setView] = useState('menu'); 
  const [stats, setStats] = useState({ typingWPM: 0, typingMatches: 0 });
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // state
  const [snippet, setSnippet] = useState("");
  const [userInput, setUserInput] = useState("");
  const [startTime, setStartTime] = useState(null);
  const [isFinished, setIsFinished] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);

  const inputRef = useRef(null);
  const startTimeRef = useRef(null);
  const focusTimeoutRef = useRef(null);

  useEffect(() => () => {
    if (focusTimeoutRef.current) {
      clearTimeout(focusTimeoutRef.current);
      focusTimeoutRef.current = null;
    }
  }, []);

  // --- 1. AUTH & DATA SYNC ---
  useEffect(() => {
    let cancelled = false;
    const syncUser = async () => {
      if (!user) {
        setStats({ typingWPM: 0, typingMatches: 0 });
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
            typingWPM: 0, typingMatches: 0
          };
          await setDoc(userRef, initialData, { merge: true });
          if (!cancelled) setStats({ typingWPM: 0, typingMatches: 0 });
        } else {
          const data = docSnap.data();
          setStats({
            typingWPM: data.typingWPM || 0,
            typingMatches: data.typingMatches || 0
          });
        }
      } catch (error) {
        console.error("Failed to sync Typing stats", error);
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
      const q = query(collection(db, "users"), orderBy("typingWPM", "desc"), limit(10));
      const querySnapshot = await getDocs(q);
      setLeaderboardData(querySnapshot.docs.map(doc => doc.data()));
    } catch (error) { console.error("Error fetching leaderboard:", error); } 
    finally { setIsLoading(false); }
  };

  // game loop
  const resetGame = () => {
    if (focusTimeoutRef.current) {
      clearTimeout(focusTimeoutRef.current);
      focusTimeoutRef.current = null;
    }
    const randomSnippet = codeSnippets[Math.floor(Math.random() * codeSnippets.length)];
    setSnippet(randomSnippet);
    setUserInput("");
    startTimeRef.current = null;
    setStartTime(null);
    setIsFinished(false);
    setWpm(0);
    setAccuracy(100);
    focusTimeoutRef.current = setTimeout(() => {
      focusTimeoutRef.current = null;
      inputRef.current?.focus();
    }, 100);
  };

  const handleTyping = (e) => {
    if (isFinished) return;

    const val = e.target.value.slice(0, snippet.length);
    if (!startTimeRef.current && val.length > 0) {
      const now = Date.now();
      startTimeRef.current = now;
      setStartTime(now);
    }

    setUserInput(val);

    // Calculate live accuracy and live WPM
    let correctChars = 0;
    for (let i = 0; i < val.length; i++) {
      if (val[i] === snippet[i]) correctChars++;
    }
    setAccuracy(val.length === 0 ? 100 : Math.round((correctChars / val.length) * 100));

    if (val.length === 0) {
      setWpm(0);
    } else if (startTimeRef.current) {
      const liveMinutes = Math.max(1 / 120, (Date.now() - startTimeRef.current) / 60000);
      setWpm(Math.round((val.length / 5) / liveMinutes));
    }

    // Finish only when exact snippet matches completely
    if (val === snippet) {
      finishGame(val, correctChars);
    }
  };

  const finishGame = async (finalInput, _correctChars) => {
    setIsFinished(true);
    const startedAt = startTimeRef.current ?? startTime ?? Date.now();
    const elapsedMinutes = Math.max(1 / 120, (Date.now() - startedAt) / 60000);

    // WPM formula: (characters / 5) / minutes
    const calculatedWpm = Math.round((finalInput.length / 5) / elapsedMinutes);
    const finalWpm = Number.isFinite(calculatedWpm) && calculatedWpm >= 0 ? calculatedWpm : 0;
    setWpm(finalWpm);

    if (!user) return;

    const userRef = doc(db, "users", user.uid);

    try {
      const updated = await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        const existing = snap.exists() ? snap.data() : {};
        const nextWpm = Math.max(existing.typingWPM || 0, finalWpm);
        const nextMatches = (existing.typingMatches || 0) + 1;
        tx.set(
          userRef,
          {
            displayName: user.displayName,
            photoURL: user.photoURL,
            typingWPM: nextWpm,
            typingMatches: nextMatches,
          },
          { merge: true }
        );
        return { typingWPM: nextWpm, typingMatches: nextMatches };
      });
      setStats(updated);
    } catch (error) {
      console.error('Failed to update typing stats', error);
    }
  };

  return (
    <GameShell
      index="05"
      size="lg"
      title="Terminal Typer"
      subtitle="Real-Time Code Benchmark"
      rightSlot={
        user ? (
          <div className="gs-stat-chip" style={{ color: '#94b5c4' }}>
            Best: {stats.typingWPM || 0} WPM
          </div>
        ) : null
      }
    >
      {view === 'menu' && (
        <div className="gs-menu-stack">
          <GameMenuCard icon={Terminal} title="Start Hacking" subtitle="Code Speed Test" accent="#94b5c4" onClick={() => { setView('game'); resetGame(); }} />
          <GameMenuCard icon={Trophy} title="Mainframe Rankings" subtitle="Highest WPM" accent="#ecc846" onClick={fetchLeaderboard} />
          <GameBackLink />
        </div>
      )}

      {view === 'game' && (
        <>
          <div className="gs-stat-row">
            <div className="gs-stat-chip" style={{ color: '#94b5c4' }}>WPM: {wpm}</div>
            <div className="gs-stat-chip" style={{ color: accuracy === 100 ? '#ecc846' : '#e5e4de' }}>ACC: {accuracy}%</div>
          </div>

          <div
            onClick={() => inputRef.current?.focus()}
            style={{
              width: '100%',
              background: '#1d1c1a',
              border: `1.5px solid ${isFinished ? '#ecc846' : 'rgba(229, 228, 222, 0.18)'}`,
              borderRadius: '10px',
              padding: '24px',
              position: 'relative',
              minHeight: '220px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              cursor: 'text',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ecc846' }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#34d399' }} />
            </div>

            <div style={{ fontSize: 'clamp(0.95rem, 2.5vw, 1.25rem)', fontFamily: 'var(--font-mono)', lineHeight: '1.6', color: '#8a877f', whiteSpace: 'pre-wrap', wordBreak: 'break-word', textAlign: 'left', width: '100%' }}>
              {snippet.split('').map((char, idx) => {
                let color = '#8a877f';
                let background = 'transparent';
                if (idx < userInput.length) {
                  const isCorrect = char === userInput[idx];
                  color = isCorrect ? '#34d399' : '#ef4444';
                  background = isCorrect ? 'transparent' : 'rgba(239, 68, 68, 0.2)';
                }
                const isCurrent = idx === userInput.length && !isFinished;
                return (
                  <span key={idx} style={{ color, background, borderBottom: isCurrent ? '2px solid #ecc846' : 'none' }}>
                    {char}
                  </span>
                );
              })}
            </div>

            <textarea
              ref={inputRef}
              value={userInput}
              onChange={handleInput}
              disabled={isFinished}
              autoFocus
              style={{ position: 'absolute', opacity: 0, top: 0, left: 0, width: '100%', height: '100%', cursor: 'text', resize: 'none' }}
            />

            {isFinished && (
              <div style={{ marginTop: '20px', width: '100%', textAlign: 'center', borderTop: '1px solid rgba(229, 228, 222, 0.12)', paddingTop: '14px' }}>
                <div style={{ color: '#ecc846', fontWeight: 700, fontSize: '1.1rem' }}>COMPILE SUCCESSFUL! {wpm} WPM</div>
              </div>
            )}
          </div>

          <GameActionBar onMenu={() => setView('menu')} onRestart={resetGame} restartLabel="Next Snippet" restartVariant="amber" />
        </>
      )}

      {view === 'leaderboard' && (
        <GameLeaderboard
          title="Mainframe Rankings"
          isLoading={isLoading}
          entries={leaderboardData}
          emptyText="No hackers ranked yet."
          onBack={() => setView('menu')}
          renderScore={(player) => (
            <>
              <div>{player.typingWPM || 0} WPM</div>
              <div style={{ fontSize: '0.7rem', opacity: 0.65 }}>Best</div>
            </>
          )}
        />
      )}
    </GameShell>
  );
};

export default TypingMaster;
