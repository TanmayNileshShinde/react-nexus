import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Trophy,
  RotateCcw,
  Share2,
  HelpCircle,
  BarChart2,
  Calendar,
  Sparkles,
  Lock,
  Eye,
  Heart,
  X,
} from 'lucide-react';
import PaddockNav from '../components/PaddockNav';
import { FlagIcon } from '../components/PaddockEmblems';
import {
  F1_DRIVERS,
  getDailyCareerDriver,
  getRandomCareerDriver,
  getLocalDateKey,
  normalizeSearchText,
  generateCareerClues,
  generateCareerShareText,
} from '../utils/f1PaddockData';
import { useSound } from '../context/SoundContext';
import '../styles/paddockdle.css';

const MAX_STEPS = 5;

const F1PaddockCareer = () => {
  const { sound } = useSound();

  const [mode, setMode] = useState('daily');
  const [dailyDateKey, setDailyDateKey] = useState(() => getLocalDateKey());
  const [secretDriver, setSecretDriver] = useState(() => getDailyCareerDriver());
  const [currentStep, setCurrentStep] = useState(1);
  const [guesses, setGuesses] = useState([]);
  const [isWon, setIsWon] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [copied, setCopied] = useState(false);

  const searchInputRef = useRef(null);

  const clues = useMemo(() => {
    return generateCareerClues(secretDriver);
  }, [secretDriver]);

  const [stats, setStats] = useState(() => {
    try {
      const saved = localStorage.getItem('nexus_f1_career_stats');
      return saved
        ? JSON.parse(saved)
        : { played: 0, wins: 0, totalScore: 0, currentStreak: 0, maxStreak: 0 };
    } catch {
      return { played: 0, wins: 0, totalScore: 0, currentStreak: 0, maxStreak: 0 };
    }
  });

  useEffect(() => {
    const syncDay = () => {
      const today = getLocalDateKey();
      setDailyDateKey((prev) => (prev === today ? prev : today));
    };
    window.addEventListener('focus', syncDay);
    document.addEventListener('visibilitychange', syncDay);
    return () => {
      window.removeEventListener('focus', syncDay);
      document.removeEventListener('visibilitychange', syncDay);
    };
  }, []);

  useEffect(() => {
    if (mode === 'daily') {
      setSecretDriver(getDailyCareerDriver());
      const todayKey = `nexus_f1_career_daily_${dailyDateKey}`;
      const savedDaily = localStorage.getItem(todayKey);
      if (savedDaily) {
        try {
          const parsed = JSON.parse(savedDaily);
          setCurrentStep(parsed.currentStep || 1);
          setGuesses(parsed.guesses || []);
          setIsWon(parsed.isWon || false);
          setIsGameOver(parsed.isGameOver || false);
          return;
        } catch {
          // ignore
        }
      }
      setCurrentStep(1);
      setGuesses([]);
      setIsWon(false);
      setIsGameOver(false);
    }
  }, [mode, dailyDateKey]);

  const dropdownRef = useRef(null);
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (isDropdownOpen) setIsDropdownOpen(false);
      else if (showHelp) setShowHelp(false);
      else if (showStats) setShowStats(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDropdownOpen, showHelp, showStats]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredDrivers = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    if (!q) return [];
    return F1_DRIVERS.filter((d) => {
      if (guesses.some((g) => g.driver.id === d.id)) return false;
      return (
        normalizeSearchText(d.name).includes(q) ||
        normalizeSearchText(d.code).includes(q) ||
        normalizeSearchText(d.currentTeam).includes(q)
      );
    }).slice(0, 6);
  }, [searchQuery, guesses]);

  const handleGuess = (driver) => {
    if (isGameOver) return;
    if (mode === 'daily') {
      const currentDay = getLocalDateKey();
      if (currentDay !== dailyDateKey) {
        setDailyDateKey(currentDay);
        return;
      }
    }

    const isMatch = driver.id === secretDriver.id;
    const newGuesses = [
      ...guesses,
      { driver, step: currentStep, isCorrect: isMatch },
    ];
    setGuesses(newGuesses);
    setSearchQuery('');
    setIsDropdownOpen(false);

    if (isMatch) {
      sound?.playSuccess?.();
      setIsWon(true);
      setIsGameOver(true);
      updateEndStats(true, currentStep);

      if (mode === 'daily') {
        const todayKey = `nexus_f1_career_daily_${dailyDateKey}`;
        try {
          localStorage.setItem(
            todayKey,
            JSON.stringify({
              currentStep,
              guesses: newGuesses,
              isWon: true,
              isGameOver: true,
            })
          );
        } catch {
          // ignore storage errors
        }
      }
    } else {
      sound?.playGameOver?.();
      if (newGuesses.length >= MAX_STEPS) {
        setIsGameOver(true);
        updateEndStats(false, currentStep);

        if (mode === 'daily') {
          const todayKey = `nexus_f1_career_daily_${dailyDateKey}`;
          try {
            localStorage.setItem(
              todayKey,
              JSON.stringify({
                currentStep,
                guesses: newGuesses,
                isWon: false,
                isGameOver: true,
              })
            );
          } catch {
            // ignore storage errors
          }
        }
      } else {
        const nextStep = Math.min(MAX_STEPS, currentStep + 1);
        setCurrentStep(nextStep);

        if (mode === 'daily') {
          const todayKey = `nexus_f1_career_daily_${dailyDateKey}`;
          try {
            localStorage.setItem(
              todayKey,
              JSON.stringify({
                currentStep: nextStep,
                guesses: newGuesses,
                isWon: false,
                isGameOver: false,
              })
            );
          } catch {
            // ignore storage errors
          }
        }
      }
    }
  };

  const handleRevealClue = () => {
    if (currentStep >= MAX_STEPS || isGameOver) return;
    if (mode === 'daily') {
      const currentDay = getLocalDateKey();
      if (currentDay !== dailyDateKey) {
        setDailyDateKey(currentDay);
        return;
      }
    }
    sound?.playMove?.();
    const nextStep = currentStep + 1;
    setCurrentStep(nextStep);

    if (mode === 'daily') {
      const todayKey = `nexus_f1_career_daily_${dailyDateKey}`;
      try {
        localStorage.setItem(
          todayKey,
          JSON.stringify({
            currentStep: nextStep,
            guesses,
            isWon: false,
            isGameOver: false,
          })
        );
      } catch {
        // ignore storage errors
      }
    }
  };

  const updateEndStats = (won, step) => {
    const score = won ? (6 - step) * 200 : 0;
    setStats((prev) => {
      const newStreak = won ? prev.currentStreak + 1 : 0;
      const updated = {
        played: prev.played + 1,
        wins: prev.wins + (won ? 1 : 0),
        totalScore: prev.totalScore + score,
        currentStreak: newStreak,
        maxStreak: Math.max(prev.maxStreak, newStreak),
      };
      try {
        localStorage.setItem('nexus_f1_career_stats', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const handleResetGame = () => {
    sound?.playMove?.();
    const newDriver = getRandomCareerDriver();
    setSecretDriver(newDriver);
    setCurrentStep(1);
    setGuesses([]);
    setIsWon(false);
    setIsGameOver(false);
    setSearchQuery('');
    setIsDropdownOpen(false);
  };

  const handleShare = () => {
    sound?.playBeep?.();
    const text = generateCareerShareText(
      secretDriver,
      currentStep,
      isWon,
      mode === 'daily' ? 'Daily' : 'Practice'
    );
    navigator.clipboard?.writeText(text)?.catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const currentScore = isWon ? (6 - currentStep) * 200 : 0;

  return (
    <div className="paddock-container">
      <PaddockNav activeTab="career" onOpenStats={() => setShowStats(true)} />

      {/* Mode Switcher & Clues Strip */}
      <div className="paddock-mode-pill-wrap">
        <div className="paddock-mode-pill">
          <button
            type="button"
            onClick={() => {
              if (mode !== 'daily') {
                sound?.playMove?.();
                setMode('daily');
                setSecretDriver(getDailyCareerDriver());
                setCurrentStep(1);
                setGuesses([]);
                setIsWon(false);
                setIsGameOver(false);
              }
            }}
            className={`paddock-pill-btn ${mode === 'daily' ? 'active' : ''}`}
          >
            <Calendar size={13} />
            <span>Daily</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (mode !== 'freeplay') {
                sound?.playMove?.();
                setMode('freeplay');
                handleResetGame();
              }
            }}
            className={`paddock-pill-btn ${mode === 'freeplay' ? 'active' : ''}`}
          >
            <Sparkles size={13} />
            <span>Practice</span>
          </button>
        </div>

        <div className="paddock-substatus-strip">
          <span>
            Clue <strong style={{ color: '#fbbf24' }}>{currentStep}/{MAX_STEPS}</strong>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Heart
                key={s}
                size={13}
                style={{
                  color: s <= (MAX_STEPS - (guesses.length || 0)) ? '#ff2400' : 'rgba(255,255,255,0.18)',
                  fill: s <= (MAX_STEPS - (guesses.length || 0)) ? '#ff2400' : 'transparent',
                }}
              />
            ))}
          </div>
          <div className="paddock-toolbar-icons">
            {mode === 'freeplay' && (
              <button type="button" onClick={handleResetGame} className="paddock-icon-btn" title="New Driver" style={{ width: '32px', height: '32px' }}>
                <RotateCcw size={14} />
              </button>
            )}
            <button type="button" onClick={() => setShowHelp(true)} className="paddock-icon-btn" title="How to play" style={{ width: '32px', height: '32px' }}>
              <HelpCircle size={15} />
            </button>
            <button type="button" onClick={() => setShowStats(true)} className="paddock-icon-btn" title="View Stats" style={{ width: '32px', height: '32px' }}>
              <BarChart2 size={15} />
            </button>
            {isGameOver && (
              <button type="button" onClick={handleShare} className="paddock-share-btn" style={{ padding: '6px 12px' }}>
                <Share2 size={13} />
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Clues Timeline Stack */}
      <div className="paddock-career-stack">
        {clues.map((clue, idx) => {
          const stepNum = idx + 1;
          const isRevealed = stepNum <= currentStep || isGameOver;
          const isCurrent = stepNum === currentStep && !isGameOver;

          return (
            <div
              key={clue.step}
              className={`paddock-clue-card ${isCurrent ? 'active' : ''} ${!isRevealed ? 'locked' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="paddock-step-badge">
                  {stepNum}
                </div>
                <div>
                  <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.45)', fontFamily: 'monospace', textTransform: 'uppercase' }}>
                    {clue.title}
                  </div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 600, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {isRevealed ? (
                      <>
                        {clue.step === 3 && <FlagIcon country={secretDriver.nationality} size={20} />}
                        <span>{clue.value}</span>
                      </>
                    ) : (
                      '••••••••••••••••••••••••'
                    )}
                  </div>
                </div>
              </div>

              {!isRevealed ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>
                  <Lock size={14} />
                  <span>Locked</span>
                </div>
              ) : (
                <div style={{ fontSize: '0.72rem', color: '#34d399', background: 'rgba(16,185,129,0.15)', padding: '3px 8px', borderRadius: '6px', fontFamily: 'monospace' }}>
                  {clue.hint}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Guess Input & Controls */}
      {!isGameOver ? (
        <div style={{ width: '100%', maxWidth: '580px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div ref={dropdownRef} className="paddock-search-box" style={{ maxWidth: '100%', margin: 0 }}>
            <Search size={16} className="paddock-search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onFocus={() => setIsDropdownOpen(true)}
              placeholder="Type driver name (e.g. Hamilton, Vettel, Alonso)..."
              className="paddock-search-input"
            />

            {isDropdownOpen && filteredDrivers.length > 0 && (
              <div className="paddock-dropdown">
                {filteredDrivers.map((driver) => (
                  <button
                    key={driver.id}
                    onClick={() => handleGuess(driver)}
                    className="paddock-dropdown-item"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <FlagIcon country={driver.nationality} size={22} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{driver.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#8f8f99', fontFamily: 'monospace' }}>
                          {driver.currentTeam} · #{driver.number}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {currentStep < MAX_STEPS && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                onClick={handleRevealClue}
                className="paddock-pill-btn"
                style={{ background: 'rgba(255,255,255,0.06)' }}
              >
                <Eye size={14} />
                <span>Reveal Next Clue (-200 pts)</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Game Over Banner */
        <div className="paddock-banner">
          <Trophy size={36} color="#ffd700" style={{ margin: '0 auto 8px', display: 'block' }} />
          <h2 style={{ fontSize: '1.4rem', fontWeight: 900, margin: '0 0 6px', color: isWon ? '#34d399' : '#ff4757' }}>
            {isWon ? 'Career Decoded!' : 'Out of Clues (DNF)'}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.8)', margin: '0 0 16px' }}>
            {isWon
              ? `Telemetry decoded! You identified the driver on Clue ${currentStep}/${MAX_STEPS}!`
              : 'End of telemetry stream. Secret driver identity revealed below.'}
          </p>

          {/* Driver identity */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              padding: '12px',
              borderRadius: '14px',
              background: 'rgba(255,255,255,0.05)',
              marginBottom: '16px',
            }}
          >
            <FlagIcon country={secretDriver.nationality} size={34} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{secretDriver.name}</div>
              <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>
                {secretDriver.currentTeam} • Code: {secretDriver.code} (#{secretDriver.number})
              </div>
              <div style={{ fontSize: '0.8rem', color: '#34d399', fontWeight: 700, marginTop: '2px' }}>
                Score: {currentScore} points
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <button onClick={handleShare} className="paddock-share-btn">
              <Share2 size={14} />
              <span>{copied ? 'Copied to Clipboard!' : 'Share Telemetry'}</span>
            </button>
            {mode === 'freeplay' && (
              <button
                onClick={handleResetGame}
                className="paddock-pill-btn"
                style={{ background: 'rgba(255,255,255,0.1)' }}
              >
                <RotateCcw size={14} />
                <span>Next Driver</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Previous Guesses Log */}
      {guesses.length > 0 && (
        <div style={{ width: '100%', maxWidth: '580px', marginTop: '20px' }}>
          <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '8px' }}>
            Previous Attempts ({guesses.length}/{MAX_STEPS})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {guesses.map((g, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  background: g.isCorrect ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.15)',
                  border: `1px solid ${g.isCorrect ? '#10b981' : 'rgba(239,68,68,0.3)'}`,
                  color: g.isCorrect ? '#6ee7b7' : '#fca5a5',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FlagIcon country={g.driver.nationality} size={18} />
                  <span>{g.driver.name}</span>
                  <span style={{ fontSize: '0.7rem', opacity: 0.6, fontFamily: 'monospace' }}>(Clue {g.step})</span>
                </div>
                <span>{g.isCorrect ? 'Solved' : 'Miss'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* How to Play Modal */}
      {showHelp && (
        <div className="paddock-modal-overlay">
          <div className="paddock-modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HelpCircle size={18} color="#e10600" />
                <span>How to Play Career Timeline</span>
              </h3>
              <button
                onClick={() => setShowHelp(false)}
                className="paddock-icon-btn"
                style={{ width: '28px', height: '28px' }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.6 }}>
              <p>🎯 <strong>Objective:</strong> Guess the secret driver using minimal clues.</p>
              <p>⏱️ <strong>Clues:</strong> Reveal debut team, career path, nationality, stats & code.</p>
              <p>⚡ <strong>Scoring:</strong> Guessing on Clue 1 awards <strong>1,000 pts</strong>! Each extra clue deducts 200 pts.</p>
              <p>💔 <strong>Hearts:</strong> 5 maximum attempts before a DNF.</p>
            </div>

            <button
              onClick={() => setShowHelp(false)}
              className="paddock-pill-btn active"
              style={{ width: '100%', marginTop: '16px', justifyContent: 'center', padding: '10px' }}
            >
              Start Guessing
            </button>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {showStats && (
        <div className="paddock-modal-overlay">
          <div className="paddock-modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BarChart2 size={18} color="#ffd700" />
                <span>Career Guesser Stats</span>
              </h3>
              <button
                onClick={() => setShowStats(false)}
                className="paddock-icon-btn"
                style={{ width: '28px', height: '28px' }}
              >
                <X size={14} />
              </button>
            </div>

            <div className="paddock-stats-grid">
              <div className="paddock-stat-box">
                <span className="paddock-stat-num">{stats.played}</span>
                <span className="paddock-stat-lbl">Played</span>
              </div>
              <div className="paddock-stat-box">
                <span className="paddock-stat-num" style={{ color: '#34d399' }}>{stats.wins}</span>
                <span className="paddock-stat-lbl">Wins</span>
              </div>
              <div className="paddock-stat-box">
                <span className="paddock-stat-num" style={{ color: '#f59e0b' }}>{stats.currentStreak}</span>
                <span className="paddock-stat-lbl">Streak</span>
              </div>
              <div className="paddock-stat-box">
                <span className="paddock-stat-num" style={{ color: '#60a5fa' }}>{stats.totalScore}</span>
                <span className="paddock-stat-lbl">Score</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowStats(false)}
              className="paddock-pill-btn"
              style={{ width: '100%', justifyContent: 'center', padding: '10px', background: '#27272a', color: '#f4f4f5' }}
            >
              Close Stats
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default F1PaddockCareer;
