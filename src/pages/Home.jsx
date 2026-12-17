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
import { SPRING_DEFAULT, emitFeedback } from '../utils/fluidMotion';

const GAMES = [
  {
    id: 'tictactoe',
    title: 'Tic-Tac-Toe',
    group: 'strategy',
    badge: 'Strategy · AI & PvP',
    players: '1-2 Players',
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
    desc: 'Rapid mental arithmetic rounds tuned for quick keyboard entry.',
    path: '/math-game.html',
    external: true,
    icon: FileText,
    color: '#fb7185',
  },
];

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

      {/* Section 01: Featured Charcoal Hero */}
      <section className="adhoc-dark-band adhoc-hero adhoc-reg-frame">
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
              <div className="adhoc-hero-card-label">Featured Cabinet · 01</div>
              <h2 className="adhoc-hero-card-title">{activeGame.title}</h2>
              <p className="adhoc-hero-pitch" style={{ marginBottom: 20 }}>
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
                <div className="adhoc-chip-row">
                  <span className="adhoc-stat-chip">{activeGame.group}</span>
                  <span className="adhoc-stat-chip">{activeGame.players}</span>
                </div>
              </div>
              <p className="adhoc-hero-pitch" style={{ fontSize: '0.8rem' }}>
                {activeGame.badge}
              </p>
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

              <div className="adhoc-spotlight-icon" style={{ borderColor: `${activeGame.color}55` }}>
                <ActiveIcon size={26} strokeWidth={1.8} color={activeGame.color} />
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
                <div style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', fontWeight: 900 }}>
                  {String(safeIndex + 1).padStart(2, '0')} / {String(visibleGames.length).padStart(2, '0')}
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

      {/* Section 04: Warm Paper Draggable Stats Deck */}
      <section id="specs" className="adhoc-paper-band adhoc-deck-section">
        <div className="adhoc-inner">
          <div className="adhoc-section-head">
            <div className="adhoc-section-title-wrap">
              <span className="adhoc-index-badge">04</span>
              <h2 className="adhoc-section-h2">Built For Browser Speed</h2>
            </div>
            <span className="adhoc-hero-kicker" style={{ color: '#5f5d57' }}>
              Drag cards · Tactile Deck
            </span>
          </div>

          <div className="adhoc-deck-grid">
            {STUDIO_STATS.map((stat) => (
              <motion.div
                key={stat.label}
                drag
                dragConstraints={{ top: -18, bottom: 18, left: -18, right: 18 }}
                dragElastic={0.25}
                whileHover={{ scale: 1.03, rotate: 0 }}
                initial={{ rotate: stat.tilt }}
                className="adhoc-stat-card"
              >
                <div className="adhoc-stat-card-inner">
                  <div className="adhoc-stat-val tabular-nums">{stat.value}</div>
                  <div className="adhoc-stat-lbl">{stat.label}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer: Textured Mustard Watermark */}
      <footer className="adhoc-amber-band adhoc-footer">
        <div className="adhoc-inner">
          <div className="adhoc-footer-watermark">REACT NEXUS</div>
          <div className="adhoc-footer-bottom">
            <span>React Nexus · Spring Physics &amp; Web Audio SFX</span>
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
