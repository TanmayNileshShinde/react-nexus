import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Gamepad2,
  Crown,
  Grid,
  Activity,
  Keyboard,
  Zap,
  LayoutGrid,
  Flag,
  FileText,
  Trophy,
  Flame,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import AudioController from '../components/AudioController';
import {
  HeroCrewArt,
  CharacterPortrait,
  MechaCabinetCard,
  ShowcaseLoungeArt,
} from '../components/AdhocIllustrations';
import { SPRING_DEFAULT, emitFeedback } from '../utils/fluidMotion';

const GAMES = [
  {
    id: 'tictactoe',
    title: 'Tic-Tac-Toe',
    group: 'strategy',
    badge: 'Strategy · AI & PvP',
    players: '1-2 Players',
    input: 'Pointer / Touch',
    engine: 'Minimax AI',
    desc: 'Unbeatable Minimax engine paired with instant local 2-player matches.',
    path: '/game',
    icon: Gamepad2,
    color: '#94b5c4',
  },
  {
    id: 'chess',
    title: 'Chess Arena',
    group: 'strategy',
    badge: 'Strategy · AI & PvP',
    players: '1-2 Players',
    input: 'Drag & Click',
    engine: 'Alpha-Beta',
    desc: 'Alpha-beta Minimax AI opponent, local 2-player matches, and cloud leaderboards.',
    path: '/chess',
    icon: Crown,
    color: '#ecc846',
  },
  {
    id: 'neon2048',
    title: 'Neon 2048',
    group: 'arcade',
    badge: 'Arcade · Gesture',
    players: 'Solo',
    input: 'Swipe / Arrows',
    engine: 'Spring Physics',
    desc: 'Swipe-and-merge sliding number puzzle with physical spring momentum.',
    path: '/2048',
    icon: Grid,
    color: '#a3e635',
  },
  {
    id: 'snake',
    title: 'Snake Arena',
    group: 'arcade',
    badge: 'Arcade · Survival',
    players: 'Solo',
    input: 'WASD / Swipe',
    engine: '60fps Grid',
    desc: 'High-speed grid survival with continuous score multipliers.',
    path: '/snake',
    icon: Activity,
    color: '#34d399',
  },
  {
    id: 'typing',
    title: 'Terminal Typer',
    group: 'arcade',
    badge: 'Arcade · Speed',
    players: 'Solo',
    input: 'Keyboard',
    engine: 'Live WPM',
    desc: 'Real-time code typing benchmark with live WPM and accuracy readouts.',
    path: '/type',
    icon: Keyboard,
    color: '#94b5c4',
  },
  {
    id: 'reaction',
    title: 'Reaction Test',
    group: 'arcade',
    badge: 'Reflex · Zero-Latency',
    players: 'Solo',
    input: 'Pointer-Down',
    engine: 'High-Res Timer',
    desc: 'F1 lights-out reflex timer measured on pointer-down without click delay.',
    path: '/reaction',
    icon: Zap,
    color: '#ecc846',
  },
  {
    id: 'memory',
    title: 'F1 Memory',
    group: 'f1',
    badge: 'Formula 1 · Pairs',
    players: 'Solo',
    input: 'Pointer / Touch',
    engine: '3D Flip Deck',
    desc: 'Physical 3D flip deck matching Formula 1 drivers against a move budget.',
    path: '/memory',
    icon: LayoutGrid,
    color: '#f87171',
  },
  {
    id: 'f1trivia',
    title: 'F1 Trivia',
    group: 'f1',
    badge: 'Formula 1 · Stats',
    players: 'Solo',
    input: 'Pointer / Touch',
    engine: 'Career Stats',
    desc: 'Higher-or-lower career points, pole positions, and championship records.',
    path: '/f1',
    icon: Flag,
    color: '#c084fc',
  },
  {
    id: 'paddockdle',
    title: 'PaddockDle F1',
    group: 'f1',
    badge: 'Formula 1 · Wordle',
    players: 'Daily',
    input: 'Search / Type',
    engine: 'Daily Seed',
    desc: 'Daily mystery driver deduction with telemetry attribute clues.',
    path: '/paddockdle',
    icon: Flame,
    color: '#ef4444',
  },
  {
    id: 'paddockdle-grid',
    title: 'Paddock Grid',
    group: 'f1',
    badge: 'Formula 1 · Matrix',
    players: 'Daily',
    input: '3x3 Matrix',
    engine: 'Constructor DB',
    desc: '3x3 Formula 1 Immaculate Grid matching constructors and records.',
    path: '/paddockdle-grid',
    icon: Grid,
    color: '#94b5c4',
  },
  {
    id: 'paddockdle-career',
    title: 'Paddock Career',
    group: 'f1',
    badge: 'Formula 1 · Timeline',
    players: 'Daily',
    input: 'Search / Type',
    engine: 'Seat Timeline',
    desc: 'Chronological seat-by-seat progression clues to identify the driver.',
    path: '/paddockdle-career',
    icon: Trophy,
    color: '#ecc846',
  },
  {
    id: 'math',
    title: 'Math Blitz',
    group: 'strategy',
    badge: 'Speed Math · Timed',
    players: 'Solo',
    input: 'Numpad / Keys',
    engine: 'Timed Blitz',
    desc: 'Rapid mental arithmetic rounds tuned for quick keyboard entry.',
    path: '/math-game.html',
    external: true,
    icon: FileText,
    color: '#fb7185',
  },
];

function GameSchematic({ group, color }) {
  if (group === 'f1') {
    return (
      <svg width="110" height="64" viewBox="0 0 110 64" fill="none" aria-hidden="true">
        <path d="M12 46 C22 14, 52 10, 68 24 C84 38, 96 18, 98 14" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="12" cy="46" r="4" fill="#ecc846" />
        <circle cx="68" cy="24" r="3.5" fill="#94b5c4" />
        <circle cx="98" cy="14" r="4" fill={color} />
        <path d="M8 54 H102" stroke="rgba(229,228,222,0.22)" strokeDasharray="3 3" />
      </svg>
    );
  }
  if (group === 'strategy') {
    return (
      <svg width="110" height="64" viewBox="0 0 110 64" fill="none" aria-hidden="true">
        <rect x="23" y="6" width="64" height="52" rx="4" stroke="rgba(229,228,222,0.35)" strokeWidth="1.5" />
        <line x1="44" y1="6" x2="44" y2="58" stroke="rgba(229,228,222,0.25)" />
        <line x1="66" y1="6" x2="66" y2="58" stroke="rgba(229,228,222,0.25)" />
        <line x1="23" y1="23" x2="87" y2="23" stroke="rgba(229,228,222,0.25)" />
        <line x1="23" y1="41" x2="87" y2="41" stroke="rgba(229,228,222,0.25)" />
        <path d="M29 11 L38 19 M38 11 L29 19" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="55" cy="32" r="5" stroke="#ecc846" strokeWidth="2.2" />
        <path d="M72 45 L81 53 M81 45 L72 53" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="110" height="64" viewBox="0 0 110 64" fill="none" aria-hidden="true">
      <rect x="14" y="10" width="22" height="20" rx="3" stroke={color} strokeWidth="1.8" />
      <rect x="44" y="10" width="22" height="20" rx="3" stroke="rgba(229,228,222,0.3)" strokeWidth="1.5" />
      <rect x="74" y="10" width="22" height="20" rx="3" fill="rgba(236,200,70,0.2)" stroke="#ecc846" strokeWidth="1.8" />
      <rect x="14" y="36" width="22" height="20" rx="3" stroke="rgba(229,228,222,0.3)" strokeWidth="1.5" />
      <rect x="44" y="36" width="52" height="20" rx="3" fill="rgba(148,181,196,0.18)" stroke="#94b5c4" strokeWidth="1.8" />
    </svg>
  );
}

const SEGMENTS = [
  { id: 'all', label: 'All Titles' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'f1', label: 'Formula 1' },
  { id: 'strategy', label: 'Strategy' },
];

const STUDIO_STATS = [
  { value: '12', label: 'Playable Titles', tilt: -1.8 },
  { value: '0ms', label: 'Click Delay', tilt: 1.4 },
  { value: '03', label: 'Core Genres', tilt: -1.1 },
  { value: '100%', label: 'Client-Side', tilt: 1.6 },
];

function FlipCta({ label, hoverLabel = 'LAUNCH', to, external, variant = 'steel', onClick }) {
  const inner = (
    <span className="btn-adhoc-group">
      <span className={`btn-adhoc ${variant}`}>
        <span className="btn-adhoc-face is--default">{label}</span>
        <span className="btn-adhoc-face is--hover">{hoverLabel}</span>
      </span>
      <span className={`btn-adhoc-arrow ${variant === 'amber' ? 'dark' : ''}`}>
        <ArrowUpRight size={17} strokeWidth={2.2} />
      </span>
    </span>
  );

  if (external) {
    return (
      <a
        href={to}
        onPointerDown={() => emitFeedback('tap')}
        className="btn-adhoc-group"
      >
        {inner}
      </a>
    );
  }

  if (to) {
    return (
      <Link
        to={to}
        onPointerDown={() => emitFeedback('tap')}
        className="btn-adhoc-group"
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={() => emitFeedback('tap')}
      style={{ background: 'transparent', border: 0, padding: 0 }}
    >
      {inner}
    </button>
  );
}

export default function Home() {
  const [segment, setSegment] = useState('all');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [showLoader, setShowLoader] = useState(() => {
    try {
      return sessionStorage.getItem('rn_preloader_done') !== '1';
    } catch {
      return false;
    }
  });
  const [loadPct, setLoadPct] = useState(0);

  useEffect(() => {
    if (!showLoader) return;
    let pct = 0;
    const timer = setInterval(() => {
      pct = Math.min(100, pct + 18);
      setLoadPct(pct);
      if (pct >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          setShowLoader(false);
          try {
            sessionStorage.setItem('rn_preloader_done', '1');
          } catch {
            // ignore storage errors
          }
        }, 160);
      }
    }, 55);
    return () => clearInterval(timer);
  }, [showLoader]);

  const visibleGames = useMemo(() => {
    if (segment === 'all') return GAMES;
    return GAMES.filter((g) => g.group === segment);
  }, [segment]);

  const safeIndex = spotlightIndex % visibleGames.length;
  const activeGame = visibleGames[safeIndex] || GAMES[0];
  const ActiveIcon = activeGame.icon;

  const scrollToSection = (id) => {
    emitFeedback('tap');
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSegmentChange = (id) => {
    setSegment(id);
    setSpotlightIndex(0);
    emitFeedback('tap');
  };

  const stepSpotlight = (dir) => {
    emitFeedback('tap');
    setSpotlightIndex((prev) => (prev + dir + visibleGames.length) % visibleGames.length);
  };

  return (
    <div className="adhoc-page">
      <AnimatePresence>
        {showLoader && (
          <motion.div
            key="adhoc-preloader"
            initial={{ y: 0 }}
            exit={{ y: '-100%', transition: { duration: 0.55, ease: [0.32, 0.72, 0, 1] } }}
            className="adhoc-preloader adhoc-reg-frame"
          >
            <span className="adhoc-reg-tick tl">-</span>
            <span className="adhoc-reg-tick tr">-</span>
            <span className="adhoc-reg-tick bl">-</span>
            <span className="adhoc-reg-tick br">-</span>

            <div className="adhoc-monogram">RN</div>
            <div className="adhoc-progress-track">
              <div className="adhoc-progress-fill" style={{ width: `${loadPct}%` }} />
            </div>
            <div className="adhoc-preloader-pct tabular-nums">
              Booting Arcade · {String(loadPct).padStart(3, '0')}%
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3-Zone Adaptive Top Navbar */}
      <nav className="adhoc-nav" aria-label="Primary navigation">
        <div className="adhoc-nav-inner">
          <div className="adhoc-nav-cluster left">
            <button type="button" className="adhoc-nav-link" onClick={() => scrollToSection('roster')}>
              Roster
            </button>
            <button type="button" className="adhoc-nav-link" onClick={() => scrollToSection('directory')}>
              Directory
            </button>
            <button type="button" className="adhoc-nav-link" onClick={() => scrollToSection('specs')}>
              Specs
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="adhoc-sprue-logo"
            style={{ background: 'transparent' }}
          >
            <Gamepad2 size={16} strokeWidth={2.2} />
            <span>REACT NEXUS</span>
          </button>

          <div className="adhoc-nav-cluster right">
            <button type="button" className="adhoc-nav-link" onClick={() => scrollToSection('directory')}>
              12 Titles
            </button>
            <AudioController />
          </div>
        </div>
      </nav>

      {/* Section 01: Featured Charcoal Hero with Overlapping Crew Art */}
      <section className="adhoc-dark-band adhoc-hero adhoc-reg-frame">
        <div className="adhoc-hero-art" aria-hidden="true" />
        <HeroCrewArt />
        <span className="adhoc-reg-tick tl">-</span>
        <span className="adhoc-reg-tick tr">-</span>
        <span className="adhoc-reg-tick bl">-</span>
        <span className="adhoc-reg-tick br">-</span>

        <div className="adhoc-inner">
          <div className="adhoc-hero-grid">
            <div>
              <div className="adhoc-hero-meta">
                <span className="adhoc-index-badge">01</span>
                <span className="adhoc-hero-kicker">Interactive Arcade Suite · Edition 2026</span>
              </div>

              <h1 className="adhoc-display-h1">
                PLAY HARD.
                <br />
                <span>ZERO LATENCY.</span>
              </h1>

              <div className="adhoc-hero-subrow">
                <p className="adhoc-hero-pitch">
                  Twelve tactile browser games built with deterministic logic, pointer-down reflexes,
                  Web Audio SFX, and cloud leaderboard sync.
                </p>
                <span className="adhoc-hand-note">no quarters needed!</span>
              </div>

              <div className="adhoc-mode-strip">
                <span>12 GAMES</span>
                <span className="adhoc-mode-sep">/</span>
                <span>AI &amp; 2P MODES</span>
                <span className="adhoc-mode-sep">/</span>
                <span>F1 TELEMETRY</span>
                <span className="adhoc-mode-sep">/</span>
                <span>CLOUD SCORES</span>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_DEFAULT}
              className="adhoc-hero-card"
            >
              <div className="adhoc-hero-card-label">Featured Cabinet · {String(safeIndex + 1).padStart(2, '0')}</div>
              <div className="adhoc-blueprint-box" style={{ marginBottom: 16 }}>
                <div>
                  <h2 className="adhoc-hero-card-title" style={{ marginBottom: 4 }}>{activeGame.title}</h2>
                  <span className="adhoc-stat-chip">{activeGame.engine}</span>
                </div>
                <GameSchematic group={activeGame.group} color={activeGame.color} />
              </div>
              <p className="adhoc-hero-pitch" style={{ marginBottom: 18 }}>
                {activeGame.desc}
              </p>
              <FlipCta
                label="Play Featured"
                hoverLabel="INSERT COIN"
                to={activeGame.path}
                external={activeGame.external}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 02: Interactive Game Roster Spotlight */}
      <section id="roster" className="adhoc-roster">
        <div className="adhoc-inner">
          <div className="adhoc-section-head">
            <div className="adhoc-section-title-wrap">
              <span className="adhoc-index-badge">02</span>
              <h2 className="adhoc-section-h2">Cabinet Roster</h2>
            </div>

            <div className="adhoc-filter-bar" role="tablist" aria-label="Game categories">
              {SEGMENTS.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  role="tab"
                  aria-selected={segment === seg.id}
                  onClick={() => handleSegmentChange(seg.id)}
                  className={`adhoc-filter-pill ${segment === seg.id ? 'active' : ''}`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
          </div>

          <div className="adhoc-spotlight-grid">
            <div className="adhoc-spec-panel">
              <div>
                <div className="adhoc-hero-card-label">Telemetry Specs</div>
                <div className="adhoc-spec-list">
                  <div className="adhoc-spec-row">
                    <span className="adhoc-spec-key">Genre</span>
                    <span className="adhoc-spec-val" style={{ textTransform: 'uppercase' }}>{activeGame.group}</span>
                  </div>
                  <div className="adhoc-spec-row">
                    <span className="adhoc-spec-key">Players</span>
                    <span className="adhoc-spec-val">{activeGame.players}</span>
                  </div>
                  <div className="adhoc-spec-row">
                    <span className="adhoc-spec-key">Input</span>
                    <span className="adhoc-spec-val">{activeGame.input}</span>
                  </div>
                  <div className="adhoc-spec-row" style={{ borderBottom: 0 }}>
                    <span className="adhoc-spec-key">Engine</span>
                    <span className="adhoc-spec-val">{activeGame.engine}</span>
                  </div>
                </div>
              </div>
              <div className="adhoc-chip-row">
                <span className="adhoc-stat-chip">{activeGame.badge}</span>
              </div>
            </div>

            <motion.div
              key={activeGame.id}
              initial={{ opacity: 0.4, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_DEFAULT}
              className="adhoc-spotlight-center adhoc-reg-frame"
            >
              <span className="adhoc-reg-tick tl">-</span>
              <span className="adhoc-reg-tick tr">-</span>

              <div style={{ position: 'relative' }}>
                <span className="adhoc-char-corner-chip left">{activeGame.engine}</span>
                <span className="adhoc-char-corner-chip right">{activeGame.players}</span>
                <CharacterPortrait group={activeGame.group} color={activeGame.color} />
              </div>

              <div>
                <h3 className="adhoc-spotlight-title">{activeGame.title}</h3>
                <p className="adhoc-hero-pitch" style={{ marginTop: 10 }}>
                  {activeGame.desc}
                </p>
              </div>

              <div>
                <FlipCta
                  label="Open Game"
                  hoverLabel="PLAY NOW"
                  to={activeGame.path}
                  external={activeGame.external}
                />
              </div>
            </motion.div>

            <div className="adhoc-spec-panel">
              <div>
                <div className="adhoc-hero-card-label">Quick Switch</div>
                <div style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', fontWeight: 900, lineHeight: 1 }}>
                  {String(safeIndex + 1).padStart(2, '0')} / {String(visibleGames.length).padStart(2, '0')}
                </div>
                <div style={{ marginTop: 12, fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                  UP NEXT:{' '}
                  <strong style={{ color: 'var(--ink-light)' }}>
                    {visibleGames[(safeIndex + 1) % visibleGames.length]?.title}
                  </strong>
                </div>
              </div>

              <div className="adhoc-roster-controls" style={{ marginTop: 0 }}>
                <button type="button" className="btn-molded" onClick={() => stepSpotlight(-1)}>
                  <ChevronLeft size={14} /> Prev
                </button>
                <div className="adhoc-counter-bar">
                  <div
                    className="adhoc-counter-fill"
                    style={{ width: `${((safeIndex + 1) / visibleGames.length) * 100}%` }}
                  />
                </div>
                <button type="button" className="btn-molded" onClick={() => stepSpotlight(1)}>
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 03: Textured Mustard Yellow Game Directory */}
      <section id="directory" className="adhoc-amber-band adhoc-directory">
        <div className="adhoc-inner">
          <div className="adhoc-section-head">
            <div className="adhoc-section-title-wrap">
              <span className="adhoc-index-badge">03</span>
              <h2 className="adhoc-section-h2">The Arcade Index</h2>
            </div>
            <span className="adhoc-hand-note" style={{ color: '#252422' }}>
              pick any cabinet &amp; go
            </span>
          </div>

          <div className="adhoc-dir-table">
            {visibleGames.map((game, idx) => (
              <div key={game.id} className="adhoc-dir-row">
                <div className="adhoc-dir-num tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <div>
                  <h3 className="adhoc-dir-title">{game.title}</h3>
                  <span className="adhoc-dir-badge">{game.badge}</span>
                </div>
                <p className="adhoc-dir-desc">{game.desc}</p>
                <div className="adhoc-dir-action">
                  <FlipCta
                    label="Play"
                    hoverLabel="START"
                    to={game.path}
                    external={game.external}
                    variant="amber"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 04: Warm Paper Sprue Statement + Collectible Stat Deck */}
      <section id="specs" className="adhoc-paper-band adhoc-deck-section">
        <div className="adhoc-inner">
          <div className="adhoc-sprue-panel">
            <h2 className="adhoc-sprue-statement">
              WE MAKE HANDCRAFTED BROWSER GAMES FOR PLAYERS OF TASTE.
            </h2>
            <p className="adhoc-dir-desc" style={{ maxWidth: 520, margin: '0 auto' }}>
              Every cabinet in React Nexus runs natively in your browser with deterministic physics,
              zero-delay pointer input, and Web Audio synthesis.
            </p>
          </div>

          <div className="adhoc-deck-split">
            <div>
              <div className="adhoc-hero-meta">
                <span className="adhoc-index-badge">04</span>
                <span className="adhoc-hero-kicker" style={{ color: '#5f5d57' }}>
                  Drag Cards · Tactile Deck
                </span>
              </div>
              <h2 className="adhoc-section-h2" style={{ marginBottom: 16 }}>
                BUILT FOR PURE BROWSER SPEED.
              </h2>
              <p className="adhoc-dir-desc" style={{ maxWidth: 420 }}>
                From alpha-beta Chess and Minimax Tic-Tac-Toe to Formula 1 telemetry Wordles and
                60fps Snake—grab a card or jump straight into any cabinet.
              </p>
            </div>

            <div className="adhoc-card-fan">
              <motion.div
                drag
                dragConstraints={{ top: -24, bottom: 24, left: -24, right: 24 }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 25 }}
                initial={{ rotate: -7 }}
                style={{ zIndex: 1 }}
                className="adhoc-fan-card is-blue"
              >
                <div className="adhoc-stat-card-inner" style={{ height: '100%' }}>
                  <div className="adhoc-stat-lbl" style={{ marginTop: 0 }}>ARCADE SUITE</div>
                  <div className="adhoc-stat-val tabular-nums" style={{ marginTop: 22 }}>12</div>
                  <div className="adhoc-stat-lbl">PLAYABLE TITLES</div>
                </div>
              </motion.div>

              <motion.div
                drag
                dragConstraints={{ top: -24, bottom: 24, left: -24, right: 24 }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 25 }}
                initial={{ rotate: -1.5 }}
                style={{ zIndex: 3 }}
                className="adhoc-fan-card"
              >
                <MechaCabinetCard />
              </motion.div>

              <motion.div
                drag
                dragConstraints={{ top: -24, bottom: 24, left: -24, right: 24 }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 25 }}
                initial={{ rotate: 5.5 }}
                style={{ zIndex: 2 }}
                className="adhoc-fan-card is-blue"
              >
                <div className="adhoc-stat-card-inner" style={{ height: '100%' }}>
                  <div className="adhoc-stat-lbl" style={{ marginTop: 0 }}>INPUT LATENCY</div>
                  <div className="adhoc-stat-val tabular-nums" style={{ marginTop: 22 }}>0ms</div>
                  <div className="adhoc-stat-lbl">POINTER-DOWN</div>
                </div>
              </motion.div>

              <motion.div
                drag
                dragConstraints={{ top: -24, bottom: 24, left: -24, right: 24 }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 25 }}
                initial={{ rotate: 9 }}
                style={{ zIndex: 1 }}
                className="adhoc-fan-card"
              >
                <div className="adhoc-stat-card-inner" style={{ height: '100%' }}>
                  <div className="adhoc-stat-lbl" style={{ marginTop: 0 }}>ARCHITECTURE</div>
                  <div className="adhoc-stat-val tabular-nums" style={{ marginTop: 22 }}>100%</div>
                  <div className="adhoc-stat-lbl">CLIENT-SIDE</div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Showcase Band + Overlapping Scene & Scrolling Marquee */}
      <section className="adhoc-showcase-band">
        <ShowcaseLoungeArt />
        <div className="adhoc-inner" style={{ position: 'relative', zIndex: 2 }}>
          <div className="adhoc-hero-meta">
            <span className="adhoc-index-badge">05</span>
            <span className="adhoc-hand-note">we made an arcade!</span>
          </div>
          <p className="adhoc-hero-pitch" style={{ maxWidth: 520, marginBottom: 22 }}>
            Ready to set a new personal record? Launch Chess Arena, test your F1 lights-out reflex,
            or clear the daily PaddockDle grid.
          </p>
          <FlipCta label="Jump To Chess" hoverLabel="PLAY CHESS" to="/chess" />
        </div>

        <div className="adhoc-marquee-wrap" aria-hidden="true">
          <div className="adhoc-marquee-track">
            <span>- REACT NEXUS</span>
            <strong>12 PLAYABLE CABINETS</strong>
            <span>- ZERO LATENCY</span>
            <strong>AI &amp; 2P MODES</strong>
            <span>- F1 TELEMETRY</span>
            <span>- REACT NEXUS</span>
            <strong>12 PLAYABLE CABINETS</strong>
            <span>- ZERO LATENCY</span>
            <strong>AI &amp; 2P MODES</strong>
            <span>- F1 TELEMETRY</span>
          </div>
        </div>
      </section>

      {/* Footer: Textured Mustard with Embossed Sprue Watermark */}
      <footer className="adhoc-amber-band adhoc-footer">
        <div className="adhoc-inner">
          <div className="adhoc-footer-sprue">REACT NEXUS</div>
          <div className="adhoc-footer-bottom">
            <span>© 2026 React Nexus · Spring Physics &amp; Web Audio SFX</span>
            <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
              <span>Press M to Mute</span>
              <button
                type="button"
                className="btn-molded"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                Back to Top
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
