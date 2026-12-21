import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flag,
  Play,
  Pause,
  Radio,
  Wrench,
  Trophy,
  CloudRain,
  Sun,
  Gauge,
  BatteryCharging,
  Camera,
  RotateCcw,
  ChevronRight,
  Zap,
  ShieldAlert,
  CheckCircle2,
  Cpu,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Headphones,
} from 'lucide-react';
import {
  RADIO_CHANNELS,
  getEngineerName,
  processPrincipalCommand,
  speakRadioMessage,
} from '../utils/f1RadioComms';
import F1Manager3DViewport from '../components/F1Manager3DViewport';
import {
  ERS_MODES,
  F1_2026_TEAMS,
  F1_CIRCUITS,
  PACE_MODES,
  TIRE_COMPOUNDS,
  UPGRADE_MODULES,
} from '../utils/f1ManagerData';
import {
  createInitialRaceState,
  formatGap,
  formatLapTime,
  stepRaceSimulation,
} from '../utils/f1ManagerEngine';
import { useSound } from '../context/SoundContext';
import { useAuth } from '../context/AuthContext';
import { emitFeedback } from '../utils/fluidMotion';

const STORAGE_KEY = 'react_nexus_f1_manager_2026_v1';

function playRadioChirp(soundEnabled) {
  if (!soundEnabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => ctx.close().catch(() => {}), 250);
  } catch {
    // ignore audio errors
  }
}

export default function F1Manager() {
  const { soundEnabled } = useSound();
  const { user, saveScore } = useAuth();

  // Persistent Career State
  const [career, setCareer] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      teamId: 'mclaren',
      budget: 145,
      upgrades: {}, // teamId -> { pu, aero, chassis, pitCrew }
      racesCompleted: 0,
      wins: 0,
      podiums: 0,
      constructorPoints: {},
      driverPoints: {},
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(career));
    } catch {
      // ignore
    }
  }, [career]);

  const [hqTab, setHqTab] = useState('GARAGE'); // GARAGE | RND | STANDINGS
  const [selectedCircuitId, setSelectedCircuitId] = useState(F1_CIRCUITS[0].id);
  const [mode, setMode] = useState('HQ'); // HQ | RACE

  // Live Race State
  const [raceState, setRaceState] = useState(null);
  const [simSpeed, setSimSpeed] = useState(1); // 0, 1, 2, 4, 8
  const [cameraMode, setCameraMode] = useState('HELI'); // HELI | ONBOARD | TV | 2D
  const [focusedCarId, setFocusedCarId] = useState(null);
  const [resultsCommitted, setResultsCommitted] = useState(false);

  // 4-Channel Pit Wall Intercom State
  const [radioChannel, setRadioChannel] = useState('all');
  const [radioAudioOn, setRadioAudioOn] = useState(true);
  const [channelListen, setChannelListen] = useState({ d1: true, e1: true, d2: true, e2: true });
  const [radioInput, setRadioInput] = useState('');
  const [isMicListening, setIsMicListening] = useState(false);
  const recognitionRef = useRef(null);

  const prevRadioCountRef = useRef(0);

  // Merge career R&D upgrades onto base 2026 teams
  const effectiveTeams = useMemo(() => {
    return F1_2026_TEAMS.map((t) => {
      const teamUp = career.upgrades[t.id] || {};
      return {
        ...t,
        carRating: {
          pu: Math.min(100, t.carRating.pu + (teamUp.pu || 0)),
          aero: Math.min(100, t.carRating.aero + (teamUp.aero || 0)),
          chassis: Math.min(100, t.carRating.chassis + (teamUp.chassis || 0)),
          pitCrew: Math.min(100, t.carRating.pitCrew + (teamUp.pitCrew || 0)),
        },
      };
    });
  }, [career.upgrades]);

  const activeTeam = useMemo(
    () => effectiveTeams.find((t) => t.id === career.teamId) || effectiveTeams[0],
    [effectiveTeams, career.teamId]
  );

  const selectedCircuit = useMemo(
    () => F1_CIRCUITS.find((c) => c.id === selectedCircuitId) || F1_CIRCUITS[0],
    [selectedCircuitId]
  );

  // Start Race Weekend
  const handleStartRace = () => {
    emitFeedback('tap');
    const initial = createInitialRaceState(selectedCircuit, effectiveTeams, activeTeam.id);
    setRaceState(initial);
    const leadPlayerCar = initial.cars.find((c) => c.isPlayer);
    setFocusedCarId(leadPlayerCar?.id || initial.cars[0].id);
    setSimSpeed(1);
    setResultsCommitted(false);
    prevRadioCountRef.current = initial.radioFeed.length;
    setMode('RACE');
  };

  // Race Simulation Loop
  useEffect(() => {
    if (mode !== 'RACE' || !raceState || raceState.status === 'FINISHED' || simSpeed === 0) return;

    let last = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const elapsedSec = Math.min(0.1, (now - last) / 1000);
      last = now;
      setRaceState((prev) => {
        if (!prev || prev.status === 'FINISHED') return prev;
        return stepRaceSimulation(prev, elapsedSec * simSpeed);
      });
    }, 50);

    return () => clearInterval(interval);
  }, [mode, simSpeed, raceState?.status]);

  // Radio SFX & TTS cue for incoming pit-wall transmissions
  useEffect(() => {
    if (!raceState) return;
    if (raceState.radioFeed.length > prevRadioCountRef.current) {
      const latest = raceState.radioFeed[0];
      const role = latest?.role || 'ENG_1';
      const allowRole =
        (role === 'DRIVER_1' && channelListen.d1) ||
        (role === 'ENG_1' && channelListen.e1) ||
        (role === 'DRIVER_2' && channelListen.d2) ||
        (role === 'ENG_2' && channelListen.e2) ||
        role === 'PRINCIPAL';
      if (allowRole) {
        if (radioAudioOn && soundEnabled) {
          speakRadioMessage({ text: latest.message, role, audioEnabled: true, queue: true });
        } else {
          playRadioChirp(soundEnabled);
        }
      }
    }
    prevRadioCountRef.current = raceState.radioFeed.length;
  }, [raceState?.radioFeed?.length, soundEnabled, radioAudioOn, channelListen]);

  const handleSendPrincipalRadio = (rawText) => {
    const text = (rawText ?? radioInput).trim();
    if (!text || !raceState) return;
    emitFeedback('tap');
    setRadioInput('');

    const { carPatches, replies } = processPrincipalCommand({
      text,
      channelId: radioChannel,
      raceState,
    });

    const channelLabel = RADIO_CHANNELS.find((c) => c.id === radioChannel)?.short || 'ALL 4';

    setRaceState((prev) => {
      if (!prev) return prev;
      const nextCars = prev.cars.map((c) => (carPatches[c.id] ? { ...c, ...carPatches[c.id] } : c));
      const newEntries = [
        ...replies.map((r, i) => ({
          id: `rep-${Date.now()}-${i}`,
          lap: prev.currentLap,
          driver: r.speaker,
          role: r.role,
          message: r.message,
        })).reverse(),
        {
          id: `tp-${Date.now()}`,
          lap: prev.currentLap,
          driver: `PRINCIPAL -> ${channelLabel}`,
          role: 'PRINCIPAL',
          message: text,
        },
      ];
      return {
        ...prev,
        cars: nextCars,
        radioFeed: [...newEntries, ...prev.radioFeed].slice(0, 20),
      };
    });

    if (radioAudioOn && soundEnabled) {
      replies.forEach((r, idx) => {
        setTimeout(() => {
          speakRadioMessage({ text: r.message, role: r.role, audioEnabled: true, queue: true });
        }, idx * 140);
      });
    }
  };

  const toggleVoiceMic = () => {
    if (isMicListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsMicListening(false);
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setRadioInput('Push now');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript;
      if (spoken) handleSendPrincipalRadio(spoken);
      setIsMicListening(false);
    };
    rec.onerror = () => setIsMicListening(false);
    rec.onend = () => setIsMicListening(false);
    recognitionRef.current = rec;
    setIsMicListening(true);
    rec.start();
  };

  // Commit Championship Points on Finish
  useEffect(() => {
    if (raceState?.status === 'FINISHED' && !resultsCommitted) {
      setResultsCommitted(true);
      const nextDriverPts = { ...career.driverPoints };
      const nextTeamPts = { ...career.constructorPoints };
      let playerBestPos = 99;
      let playerTotalPts = 0;

      raceState.cars.forEach((car) => {
        const pts = car.pointsEarned || 0;
        nextDriverPts[car.id] = (nextDriverPts[car.id] || 0) + pts;
        nextTeamPts[car.teamId] = (nextTeamPts[car.teamId] || 0) + pts;
        if (car.isPlayer) {
          playerBestPos = Math.min(playerBestPos, car.position);
          playerTotalPts += pts;
        }
      });

      const bonusBudget = 12 + Math.round(playerTotalPts * 0.45);
      setCareer((prev) => ({
        ...prev,
        budget: prev.budget + bonusBudget,
        racesCompleted: prev.racesCompleted + 1,
        wins: prev.wins + (playerBestPos === 1 ? 1 : 0),
        podiums: prev.podiums + (playerBestPos <= 3 ? 1 : 0),
        driverPoints: nextDriverPts,
        constructorPoints: nextTeamPts,
      }));

      if (user && typeof saveScore === 'function' && playerTotalPts > 0) {
        saveScore('f1-manager', playerTotalPts, {
          team: activeTeam.short,
          circuit: raceState.circuit.country,
          bestPos: playerBestPos,
        }).catch(() => {});
      }
    }
  }, [raceState?.status, resultsCommitted]);

  // Car Strategy Controls
  const updateCarStrategy = (carId, patch) => {
    emitFeedback('tap');
    setRaceState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cars: prev.cars.map((c) => (c.id === carId ? { ...c, ...patch } : c)),
      };
    });
  };

  // Buy R&D Upgrade
  const handleBuyUpgrade = (mod) => {
    const currentBoost = career.upgrades[activeTeam.id]?.[mod.id] || 0;
    const baseVal = F1_2026_TEAMS.find((t) => t.id === activeTeam.id)?.carRating[mod.id] || 85;
    if (baseVal + currentBoost >= mod.max || career.budget < mod.cost) return;
    emitFeedback('tap');
    setCareer((prev) => ({
      ...prev,
      budget: prev.budget - mod.cost,
      upgrades: {
        ...prev.upgrades,
        [activeTeam.id]: {
          ...(prev.upgrades[activeTeam.id] || {}),
          [mod.id]: currentBoost + 2,
        },
      },
    }));
  };

  // Ranked cars for timing tower
  const rankedCars = useMemo(() => {
    if (!raceState) return [];
    return [...raceState.cars].sort((a, b) => a.position - b.position);
  }, [raceState]);

  const playerCars = useMemo(
    () => (raceState ? raceState.cars.filter((c) => c.isPlayer) : []),
    [raceState]
  );

  // =========================================================================
  // RENDER: TEAM PRINCIPAL HQ (PRE-RACE LOBBY)
  // =========================================================================
  if (mode === 'HQ') {
    const sortedConstructors = [...effectiveTeams].sort(
      (a, b) => (career.constructorPoints[b.id] || 0) - (career.constructorPoints[a.id] || 0)
    );
    const allDrivers = effectiveTeams.flatMap((t) =>
      t.drivers.map((d) => ({ ...d, teamName: t.name, teamShort: t.short, color: t.primary, pts: career.driverPoints[d.id] || 0 }))
    ).sort((a, b) => b.pts - a.pts);

    return (
      <div style={{ minHeight: 'calc(100vh - 64px)', background: '#141416', color: '#e5e4de', padding: '24px 20px 48px' }}>
        <div style={{ maxWidth: 1360, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* Top Principal Header */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              padding: '20px 24px',
              borderRadius: 16,
              background: 'linear-gradient(135deg, #1f1e1d 0%, #151517 100%)',
              border: `1.5px solid ${activeTeam.primary}55`,
              boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    letterSpacing: '0.14em',
                    padding: '3px 9px',
                    borderRadius: 99,
                    background: '#ecc846',
                    color: '#111827',
                    fontFamily: 'ui-monospace, monospace',
                  }}
                >
                  2026 FIA REGULATION ENGINE · WEBGL 3D
                </span>
                <span style={{ fontSize: 12, color: '#94b5c4', fontFamily: 'ui-monospace, monospace' }}>
                  {career.racesCompleted} GPs · {career.wins} Wins · {career.podiums} Podiums
                </span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 900, letterSpacing: '-0.03em', margin: 0 }}>
                APEX 26 — <span style={{ color: activeTeam.primary }}>{activeTeam.name}</span>
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#a1a1aa' }}>
                Manage your 2026 Active-Aero chassis, R&D budget, and live 3D pit-wall race strategy.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ padding: '10px 16px', borderRadius: 12, background: '#111113', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: 10, color: '#9ca3af', fontFamily: 'ui-monospace, monospace', textTransform: 'uppercase' }}>
                  Cost Cap Budget
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#ecc846', fontFamily: 'ui-monospace, monospace' }}>
                  ${career.budget}M
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartRace}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '14px 24px',
                  borderRadius: 12,
                  background: activeTeam.primary,
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 14,
                  letterSpacing: '0.04em',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: `0 8px 26px ${activeTeam.primary}55`,
                }}
              >
                <Flag size={17} />
                <span>GO TO RACE WEEKEND</span>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          {/* HQ Navigation Tabs */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { id: 'GARAGE', label: 'Team & Circuit Select', icon: Flag },
              { id: 'RND', label: 'Car R&D & Aero Lab', icon: Wrench },
              { id: 'STANDINGS', label: '2026 Championship', icon: Trophy },
            ].map((t) => {
              const Icon = t.icon;
              const active = hqTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    emitFeedback('tap');
                    setHqTab(t.id);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 16px',
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: active ? '#ecc846' : '#1f1e1d',
                    color: active ? '#111827' : '#e5e4de',
                    border: active ? '1px solid #ecc846' : '1px solid rgba(255,255,255,0.1)',
                  }}
                >
                  <Icon size={15} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: GARAGE & CIRCUIT SELECT */}
          {hqTab === 'GARAGE' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
              {/* Constructors Grid */}
              <div style={{ background: '#1b1b1e', borderRadius: 16, padding: 20, border: '1px solid rgba(255,255,255,0.08)' }}>
                <h2 style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#94b5c4', margin: '0 0 14px' }}>
                  1. Select 2026 Constructor
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
                  {effectiveTeams.map((team) => {
                    const selected = team.id === activeTeam.id;
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => {
                          emitFeedback('tap');
                          setCareer((prev) => ({ ...prev, teamId: team.id }));
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '12px 14px',
                          borderRadius: 12,
                          cursor: 'pointer',
                          background: selected ? '#252427' : '#141416',
                          border: selected ? `2px solid ${team.primary}` : '1px solid rgba(255,255,255,0.08)',
                          color: '#f8fafc',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 11, fontWeight: 800, color: team.primary, fontFamily: 'ui-monospace, monospace' }}>
                            {team.short}
                          </span>
                          <span style={{ fontSize: 10, color: '#9ca3af', fontFamily: 'ui-monospace, monospace' }}>
                            PU {team.carRating.pu} · AERO {team.carRating.aero}
                          </span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{team.name}</div>
                        <div style={{ fontSize: 11, color: '#a1a1aa' }}>
                          {team.drivers.map((d) => `${d.code} #${d.number}`).join('  /  ')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Circuits Grid */}
              <div style={{ background: '#1b1b1e', borderRadius: 16, padding: 20, border: '1px solid rgba(255,255,255,0.08)' }}>
                <h2 style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#94b5c4', margin: '0 0 14px' }}>
                  2. Select Grand Prix Circuit
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
                  {F1_CIRCUITS.map((c) => {
                    const selected = c.id === selectedCircuit.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          emitFeedback('tap');
                          setSelectedCircuitId(c.id);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '12px 14px',
                          borderRadius: 12,
                          cursor: 'pointer',
                          background: selected ? '#252427' : '#141416',
                          border: selected ? '2px solid #ecc846' : '1px solid rgba(255,255,255,0.08)',
                          color: '#f8fafc',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 12, fontWeight: 800, color: '#ecc846', fontFamily: 'ui-monospace, monospace' }}>
                            {c.flag} {c.country}
                          </span>
                          <span style={{ fontSize: 10, color: c.night ? '#818cf8' : '#38bdf8', fontFamily: 'ui-monospace, monospace' }}>
                            {c.night ? 'NIGHT GP' : 'DAY GP'} · {c.laps} LAPS
                          </span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{c.name}</div>
                        <div style={{ fontSize: 11, color: '#a1a1aa', fontFamily: 'ui-monospace, monospace' }}>
                          Rain Risk: {Math.round(c.rainChance * 100)}% · Pit Loss: {c.pitLossSec}s
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CAR R&D LAB */}
          {hqTab === 'RND' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
              {UPGRADE_MODULES.map((mod) => {
                const level = activeTeam.carRating[mod.id];
                const canAfford = career.budget >= mod.cost && level < mod.max;
                return (
                  <div
                    key={mod.id}
                    style={{
                      background: '#1b1b1e',
                      borderRadius: 14,
                      padding: 20,
                      border: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 14,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <Cpu size={18} color={activeTeam.primary} />
                        <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800, fontSize: 16, color: '#ecc846' }}>
                          {level} / {mod.max}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800 }}>{mod.name}</h3>
                      <p style={{ margin: 0, fontSize: 12, color: '#a1a1aa', lineHeight: 1.5 }}>{mod.desc}</p>
                      <div style={{ height: 6, borderRadius: 99, background: '#111113', marginTop: 12, overflow: 'hidden' }}>
                        <div style={{ width: `${level}%`, height: '100%', background: activeTeam.primary }} />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuyUpgrade(mod)}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        border: 'none',
                        fontWeight: 800,
                        fontSize: 12,
                        cursor: canAfford ? 'pointer' : 'not-allowed',
                        background: canAfford ? '#ecc846' : '#27272a',
                        color: canAfford ? '#111827' : '#71717a',
                      }}
                    >
                      {level >= mod.max ? 'MAXED OUT' : `DEVELOP (+2) · $${mod.cost}M`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: STANDINGS */}
          {hqTab === 'STANDINGS' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
              <div style={{ background: '#1b1b1e', borderRadius: 16, padding: 20, border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{ margin: '0 0 12px', fontSize: 14, color: '#ecc846', textTransform: 'uppercase' }}>
                  Constructors&apos; Championship
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {sortedConstructors.map((t, i) => (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: t.id === activeTeam.id ? '#27272a' : '#141416',
                        borderLeft: `3px solid ${t.primary}`,
                        fontSize: 12,
                      }}
                    >
                      <span><strong>P{i + 1}</strong> {t.name}</span>
                      <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800 }}>{career.constructorPoints[t.id] || 0} PTS</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: '#1b1b1e', borderRadius: 16, padding: 20, border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{ margin: '0 0 12px', fontSize: 14, color: '#94b5c4', textTransform: 'uppercase' }}>
                  Drivers&apos; Championship (Top 12)
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {allDrivers.slice(0, 12).map((d, i) => (
                    <div
                      key={d.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: '#141416',
                        borderLeft: `3px solid ${d.color}`,
                        fontSize: 12,
                      }}
                    >
                      <span><strong>P{i + 1}</strong> {d.name} <span style={{ color: '#71717a' }}>({d.teamShort})</span></span>
                      <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800 }}>{d.pts} PTS</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: LIVE PIT WALL BROADCAST & 3D VIEWPORT
  // =========================================================================
  const trackStatusColors = {
    GREEN: { bg: '#16a34a', text: '#ffffff', label: 'GREEN FLAG' },
    VSC: { bg: '#eab308', text: '#111827', label: 'VIRTUAL SAFETY CAR' },
    SC: { bg: '#f59e0b', text: '#111827', label: 'SAFETY CAR DEPLOYED' },
    CHECKERED: { bg: '#f8fafc', text: '#111827', label: 'CHECKERED FLAG' },
  };
  const flagUi = trackStatusColors[raceState?.trackStatus] || trackStatusColors.GREEN;

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', background: '#0e0e11', color: '#f8fafc', padding: '12px 14px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* TOP BROADCAST TELEMETRY BAR */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 14px',
          borderRadius: 12,
          background: '#18181b',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setSimSpeed(0);
              setMode('HQ');
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              background: '#27272a',
              color: '#e4e4e7',
              border: '1px solid rgba(255,255,255,0.12)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ← HQ
          </button>

          <div style={{ fontFamily: 'ui-monospace, monospace' }}>
            <div style={{ fontSize: 13, fontWeight: 900 }}>
              {raceState.circuit.flag} {raceState.circuit.name.toUpperCase()}
            </div>
            <div style={{ fontSize: 11, color: '#94b5c4' }}>
              LAP {raceState.currentLap} / {raceState.totalLaps} · {formatLapTime(raceState.raceTime)}
            </div>
          </div>

          <span
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 900,
              fontFamily: 'ui-monospace, monospace',
              background: raceState.status === 'LIGHTS' ? '#dc2626' : flagUi.bg,
              color: raceState.status === 'LIGHTS' ? '#ffffff' : flagUi.text,
            }}
          >
            {raceState.status === 'LIGHTS' ? `LIGHTS ${raceState.lightsCount}/5` : flagUi.label}
          </span>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontFamily: 'ui-monospace, monospace', color: '#bae6fd', padding: '4px 10px', borderRadius: 6, background: '#111113' }}>
            {raceState.weather === 'DRY' ? <Sun size={13} color="#ecc846" /> : <CloudRain size={13} color="#38bdf8" />}
            <span>{raceState.weather.replace('_', ' ')} ({Math.round(raceState.trackWetness * 100)}% WET)</span>
          </div>
        </div>

        {/* Camera & Speed Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', background: '#111113', borderRadius: 8, padding: 3, gap: 3 }}>
            {['HELI', 'ONBOARD', 'TV', '2D'].map((cam) => (
              <button
                key={cam}
                type="button"
                onClick={() => setCameraMode(cam)}
                style={{
                  padding: '5px 9px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 10,
                  fontWeight: 800,
                  fontFamily: 'ui-monospace, monospace',
                  cursor: 'pointer',
                  background: cameraMode === cam ? '#ecc846' : 'transparent',
                  color: cameraMode === cam ? '#111827' : '#a1a1aa',
                }}
              >
                <Camera size={10} style={{ display: 'inline', marginRight: 4 }} />
                {cam}
              </button>
            ))}
          </div>

          <div style={{ display: 'inline-flex', background: '#111113', borderRadius: 8, padding: 3, gap: 3 }}>
            {[0, 1, 2, 4, 8].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSimSpeed(spd)}
                style={{
                  padding: '5px 9px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 10,
                  fontWeight: 800,
                  fontFamily: 'ui-monospace, monospace',
                  cursor: 'pointer',
                  background: simSpeed === spd ? activeTeam.primary : 'transparent',
                  color: simSpeed === spd ? '#ffffff' : '#a1a1aa',
                }}
              >
                {spd === 0 ? <Pause size={11} /> : `${spd}x`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN 3-COLUMN PIT WALL WORKSPACE */}
      <div style={{ display: 'grid', gridTemplateColumns: '250px minmax(0, 1fr) 280px', gap: 12, alignItems: 'stretch' }}>
        {/* LEFT: F1 TIMING TOWER */}
        <div style={{ background: '#16161a', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 500, overflowY: 'auto' }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', color: '#94b5c4', padding: '0 6px 6px', borderBottom: '1px solid rgba(255,255,255,0.08)', fontFamily: 'ui-monospace, monospace' }}>
            LIVE TIMING TOWER
          </div>
          {rankedCars.map((car) => {
            const comp = TIRE_COMPOUNDS[car.compound];
            const focused = car.id === focusedCarId;
            return (
              <button
                key={car.id}
                type="button"
                onClick={() => setFocusedCarId(car.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 7px',
                  borderRadius: 6,
                  border: focused ? '1px solid #ecc846' : '1px solid transparent',
                  background: car.isPlayer ? 'rgba(236,200,70,0.12)' : focused ? '#27272a' : 'transparent',
                  color: '#f8fafc',
                  fontSize: 11,
                  fontFamily: 'ui-monospace, monospace',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 18, textAlign: 'right', fontWeight: 800, color: car.position <= 3 ? '#ecc846' : '#a1a1aa' }}>
                    {car.position}
                  </span>
                  <span style={{ width: 3, height: 14, borderRadius: 2, background: car.primary }} />
                  <span style={{ fontWeight: car.isPlayer ? 900 : 700, color: car.isPlayer ? '#ecc846' : '#f8fafc' }}>
                    {car.code}
                  </span>
                  {car.drsActive && (
                    <span style={{ fontSize: 8, padding: '1px 3px', borderRadius: 3, background: '#16a34a', color: '#fff', fontWeight: 800 }}>
                      DRS
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ color: car.inPit ? '#f59e0b' : '#a1a1aa', fontSize: 10 }}>
                    {car.inPit ? 'IN PIT' : car.position === 1 ? 'LEADER' : formatGap(car.gapToLeaderSec)}
                  </span>
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 99,
                      background: comp.color,
                      color: comp.textColor,
                      fontSize: 9,
                      fontWeight: 900,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {comp.short}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* CENTER: 3D WEBGL BROADCAST VIEWPORT */}
        <div style={{ height: 500, position: 'relative', borderRadius: 14, border: '1px solid rgba(255,255,255,0.12)', overflow: 'hidden' }}>
          <F1Manager3DViewport
            raceState={raceState}
            focusedCarId={focusedCarId}
            cameraMode={cameraMode}
            onSelectCar={(id) => setFocusedCarId(id)}
          />
          {raceState.fastestLap?.driverCode && (
            <div
              style={{
                position: 'absolute',
                top: 12,
                left: 12,
                padding: '5px 10px',
                borderRadius: 8,
                background: 'rgba(126,34,206,0.88)',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 800,
                fontFamily: 'ui-monospace, monospace',
              }}
            >
              FASTEST LAP: {raceState.fastestLap.driverCode} ({formatLapTime(raceState.fastestLap.time)})
            </div>
          )}
        </div>

        {/* RIGHT: 4-CHANNEL PIT WALL INTERCOM & RACE CONTROL */}
        <div style={{ background: '#16161a', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', padding: 11, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 500, overflowY: 'auto' }}>
          {/* Header + Master Audio Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', color: '#ecc846', fontFamily: 'ui-monospace, monospace', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Radio size={13} />
              <span>4-CH PIT INTERCOM</span>
            </div>
            <button
              type="button"
              onClick={() => setRadioAudioOn((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 7px',
                borderRadius: 6,
                border: '1px solid rgba(255,255,255,0.12)',
                background: radioAudioOn ? '#16a34a' : '#27272a',
                color: '#ffffff',
                fontSize: 9,
                fontWeight: 800,
                cursor: 'pointer',
              }}
              title="Toggle Voice Radio Audio"
            >
              {radioAudioOn ? <Volume2 size={11} /> : <VolumeX size={11} />}
              <span>{radioAudioOn ? 'HEAR ON' : 'MUTED'}</span>
            </button>
          </div>

          {/* 4 Individual Listen / Speak Channels */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
            {[
              { id: 'd1', label: playerCars[0]?.code || 'DRV 1', sub: 'Driver 1' },
              { id: 'e1', label: getEngineerName(playerCars[0]?.id, 0).split(' ').pop(), sub: 'Eng 1' },
              { id: 'd2', label: playerCars[1]?.code || 'DRV 2', sub: 'Driver 2' },
              { id: 'e2', label: getEngineerName(playerCars[1]?.id, 1).split(' ').pop(), sub: 'Eng 2' },
            ].map((ch) => {
              const selected = radioChannel === ch.id;
              const listening = channelListen[ch.id];
              return (
                <div
                  key={ch.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderRadius: 6,
                    padding: '4px 6px',
                    background: selected ? activeTeam.primary : '#1f1e1d',
                    border: selected ? '1px solid #ecc846' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setRadioChannel(ch.id)}
                    style={{ background: 'none', border: 'none', color: '#ffffff', textAlign: 'left', cursor: 'pointer', padding: 0, flex: 1 }}
                    title={`Speak directly to ${ch.label}`}
                  >
                    <div style={{ fontSize: 10, fontWeight: 900, fontFamily: 'ui-monospace, monospace' }}>{ch.label}</div>
                    <div style={{ fontSize: 8, opacity: 0.75 }}>{ch.sub}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannelListen((prev) => ({ ...prev, [ch.id]: !prev[ch.id] }))}
                    style={{
                      background: listening ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                      color: listening ? '#4ade80' : '#f87171',
                      border: 'none',
                      borderRadius: 4,
                      padding: 3,
                      cursor: 'pointer',
                    }}
                    title={listening ? `Listening to ${ch.label}` : `Muted ${ch.label}`}
                  >
                    <Headphones size={10} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Pair & Group Channels */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {RADIO_CHANNELS.filter((c) => c.group === 'PAIR').map((ch) => {
              const selected = radioChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setRadioChannel(ch.id)}
                  style={{
                    padding: '3px 6px',
                    borderRadius: 5,
                    border: 'none',
                    fontSize: 9,
                    fontWeight: 800,
                    fontFamily: 'ui-monospace, monospace',
                    cursor: 'pointer',
                    background: selected ? '#ecc846' : '#27272a',
                    color: selected ? '#111827' : '#d4d4d8',
                  }}
                  title={ch.label}
                >
                  {ch.short}
                </button>
              );
            })}
          </div>

          {/* Quick Principal Commands */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {['Push now', 'Conserve tires', 'Box this lap', 'Deploy ERS', 'Check gap & weather'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => handleSendPrincipalRadio(cmd)}
                style={{
                  padding: '3px 6px',
                  borderRadius: 5,
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: '#111114',
                  color: '#94b5c4',
                  fontSize: 9,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Push-to-Talk Mic + Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrincipalRadio();
            }}
            style={{ display: 'flex', gap: 4, alignItems: 'center' }}
          >
            <button
              type="button"
              onClick={toggleVoiceMic}
              style={{
                padding: 7,
                borderRadius: 7,
                border: 'none',
                cursor: 'pointer',
                background: isMicListening ? '#ef4444' : '#27272a',
                color: '#ffffff',
                flexShrink: 0,
              }}
              title={isMicListening ? 'Listening... Click to stop' : 'Speak with Microphone (Push-to-Talk)'}
            >
              {isMicListening ? <MicOff size={13} /> : <Mic size={13} />}
            </button>
            <input
              type="text"
              value={radioInput}
              onChange={(e) => setRadioInput(e.target.value)}
              placeholder={`Speak to ${RADIO_CHANNELS.find((c) => c.id === radioChannel)?.short || 'ALL 4'}...`}
              style={{
                flex: 1,
                minWidth: 0,
                padding: '6px 8px',
                borderRadius: 7,
                background: '#111114',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#f8fafc',
                fontSize: 11,
                outline: 'none',
              }}
            />
            <button
              type="submit"
              style={{
                padding: 7,
                borderRadius: 7,
                border: 'none',
                cursor: 'pointer',
                background: '#ecc846',
                color: '#111827',
                flexShrink: 0,
              }}
              title="Transmit Radio Order"
            >
              <Send size={13} />
            </button>
          </form>

          {/* Live Radio Feed */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {raceState.radioFeed.slice(0, 5).map((r) => (
              <div
                key={r.id}
                style={{
                  padding: '6px 8px',
                  borderRadius: 7,
                  background: r.role === 'PRINCIPAL' ? 'rgba(236,200,70,0.12)' : '#1f1e1d',
                  borderLeft: `3px solid ${r.role === 'PRINCIPAL' ? '#ecc846' : activeTeam.primary}`,
                  fontSize: 10.5,
                }}
              >
                <div style={{ fontWeight: 800, color: r.role === 'PRINCIPAL' ? '#ecc846' : '#94b5c4', fontFamily: 'ui-monospace, monospace', marginBottom: 1 }}>
                  {r.driver} · L{r.lap}
                </div>
                <div style={{ color: '#e4e4e7', lineHeight: 1.35 }}>{r.message}</div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 6, display: 'flex', flexDirection: 'column', gap: 5 }}>
            {raceState.events.slice(0, 4).map((evt) => (
              <div key={evt.id} style={{ padding: '5px 7px', borderRadius: 6, background: '#111114', fontSize: 10 }}>
                <div style={{ fontWeight: 800, color: '#94b5c4', fontFamily: 'ui-monospace, monospace' }}>
                  L{evt.lap} · {evt.title}
                </div>
                <div style={{ color: '#a1a1aa', fontSize: 9.5 }}>{evt.message}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BOTTOM: DUAL-CAR PIT WALL STRATEGY DOCK */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 12 }}>
        {playerCars.map((car) => {
          const wearRemaining = Math.max(0, Math.round((1 - car.tireWear) * 100));
          const comp = TIRE_COMPOUNDS[car.compound];
          return (
            <div
              key={car.id}
              style={{
                background: '#18181b',
                borderRadius: 14,
                padding: '14px 16px',
                border: `1.5px solid ${car.id === focusedCarId ? '#ecc846' : `${car.primary}55`}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {/* Driver Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 18, fontWeight: 900, color: '#ecc846', fontFamily: 'ui-monospace, monospace' }}>
                    P{car.position}
                  </span>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>
                      {car.name} <span style={{ color: car.primary }}>#{car.number}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#a1a1aa', fontFamily: 'ui-monospace, monospace' }}>
                      {car.speedKmh} KM/H · Last: {formatLapTime(car.lastLapTime)} · Pits: {car.pitCount}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ padding: '4px 9px', borderRadius: 6, background: comp.color, color: comp.textColor, fontWeight: 900, fontSize: 11, fontFamily: 'ui-monospace, monospace' }}>
                    {comp.label.toUpperCase()} · {wearRemaining}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setFocusedCarId(car.id)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 6,
                      background: '#27272a',
                      color: '#f8fafc',
                      border: '1px solid rgba(255,255,255,0.1)',
                      fontSize: 10,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    FOLLOW CAM
                  </button>
                </div>
              </div>

              {/* Tire / ERS / Fuel Gauges */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 11, fontFamily: 'ui-monospace, monospace' }}>
                <div style={{ background: '#111113', padding: '7px 10px', borderRadius: 8 }}>
                  <div style={{ color: '#a1a1aa', fontSize: 10 }}>TIRE LIFE ({Math.round(car.tireTemp)}°C)</div>
                  <div style={{ fontWeight: 800, color: wearRemaining < 30 ? '#ef4444' : '#22c55e' }}>{wearRemaining}%</div>
                </div>
                <div style={{ background: '#111113', padding: '7px 10px', borderRadius: 8 }}>
                  <div style={{ color: '#a1a1aa', fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <BatteryCharging size={11} /> ERS BATTERY
                  </div>
                  <div style={{ fontWeight: 800, color: '#ecc846' }}>{Math.round(car.ers * 100)}%</div>
                </div>
                <div style={{ background: '#111113', padding: '7px 10px', borderRadius: 8 }}>
                  <div style={{ color: '#a1a1aa', fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Gauge size={11} /> FUEL LOAD
                  </div>
                  <div style={{ fontWeight: 800, color: '#94b5c4' }}>{Math.round(car.fuel)}%</div>
                </div>
              </div>

              {/* Pace & ERS Controls */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {Object.values(PACE_MODES).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateCarStrategy(car.id, { paceMode: p.id })}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 6,
                        border: 'none',
                        fontSize: 10,
                        fontWeight: 800,
                        cursor: 'pointer',
                        background: car.paceMode === p.id ? '#ef4444' : '#27272a',
                        color: '#ffffff',
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {Object.values(ERS_MODES).map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => updateCarStrategy(car.id, { ersMode: e.id })}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 6,
                        border: 'none',
                        fontSize: 10,
                        fontWeight: 800,
                        cursor: 'pointer',
                        background: car.ersMode === e.id ? '#ecc846' : '#27272a',
                        color: car.ersMode === e.id ? '#111827' : '#ffffff',
                      }}
                    >
                      <Zap size={9} style={{ display: 'inline', marginRight: 2 }} />
                      {e.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pit Stop Box Controls */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ fontSize: 10, color: '#a1a1aa', fontFamily: 'ui-monospace, monospace' }}>NEXT TIRE:</span>
                  {Object.values(TIRE_COMPOUNDS).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateCarStrategy(car.id, { nextCompound: t.id })}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 99,
                        border: car.nextCompound === t.id ? '2px solid #ffffff' : '1px solid transparent',
                        background: t.color,
                        color: t.textColor,
                        fontSize: 10,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                      title={t.label}
                    >
                      {t.short}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={car.inPit || car.finished}
                  onClick={() => updateCarStrategy(car.id, { boxThisLap: !car.boxThisLap })}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 8,
                    border: 'none',
                    fontSize: 11,
                    fontWeight: 900,
                    fontFamily: 'ui-monospace, monospace',
                    cursor: car.inPit ? 'not-allowed' : 'pointer',
                    background: car.boxThisLap ? '#f59e0b' : '#22c55e',
                    color: '#111827',
                  }}
                >
                  {car.inPit ? 'SERVICING IN PIT...' : car.boxThisLap ? 'CANCEL BOX' : `BOX THIS LAP (${TIRE_COMPOUNDS[car.nextCompound]?.short})`}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* POST-RACE PODIUM & DEBRIEF MODAL */}
      {raceState.status === 'FINISHED' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(10,10,12,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div style={{ maxWidth: 560, width: '100%', background: '#18181b', borderRadius: 18, border: '2px solid #ecc846', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Trophy size={26} color="#ecc846" />
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>CHECKERED FLAG — {raceState.circuit.name}</h2>
                <p style={{ margin: 0, fontSize: 12, color: '#a1a1aa' }}>Championship points & prize money added to {activeTeam.name}</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
              {rankedCars.slice(0, 10).map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: c.isPlayer ? 'rgba(236,200,70,0.18)' : '#111114',
                    borderLeft: `3px solid ${c.primary}`,
                    fontSize: 12,
                    fontFamily: 'ui-monospace, monospace',
                  }}
                >
                  <span><strong>P{c.position}</strong> {c.name} ({c.teamShort})</span>
                  <span style={{ color: '#ecc846', fontWeight: 800 }}>+{c.pointsEarned || 0} PTS</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={handleStartRace}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 16px',
                  borderRadius: 10,
                  background: '#27272a',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={14} /> Race Again
              </button>
              <button
                type="button"
                onClick={() => setMode('HQ')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 18px',
                  borderRadius: 10,
                  background: '#ecc846',
                  color: '#111827',
                  border: 'none',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <CheckCircle2 size={14} /> Return to Team HQ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
