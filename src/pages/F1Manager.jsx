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
  Calendar,
  Users,
  Timer,
  Building2,
  RotateCcw as ResetIcon,
} from 'lucide-react';
import '../styles/f1manager.css';
import F1OnboardingWizard from '../components/f1manager/F1OnboardingWizard';
import {
  OfficeScreen,
  CarsRnDScreen,
  DriversStaffScreen,
  CalendarScreen,
  QualifyingScreen,
  StandingsScreen,
} from '../components/f1manager/F1ManagerScreens';
import {
  RADIO_CHANNELS,
  getEngineerName,
  processPrincipalCommand,
  askNvidiaPitWall,
  generateInteractiveDriverCall,
  generateDriverEngineerBanter,
  speakRadioMessage,
  resolveVoiceRole,
  clearRadioQueue,
  unlockRadioAudio,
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
  simulateQualifyingSession,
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
      onboarded: false,
      principalName: '',
      teamId: 'mclaren',
      customTeam: null,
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

  const [activeScreen, setActiveScreen] = useState('OFFICE'); // OFFICE | RND | DRIVERS | CALENDAR | QUALIFYING | STANDINGS
  const [selectedCircuitId, setSelectedCircuitId] = useState(F1_CIRCUITS[0].id);
  const [qualyResults, setQualyResults] = useState(null);
  const [playerCompounds, setPlayerCompounds] = useState({});
  const [mode, setMode] = useState('HQ'); // HQ | RACE

  // Live Race State
  const [raceState, setRaceState] = useState(null);
  const [simSpeed, setSimSpeed] = useState(1); // 0, 1, 2, 4, 8, 20
  const [autoStrategy, setAutoStrategy] = useState(false);
  const lastInteractionRef = useRef(Date.now());
  const [cameraMode, setCameraMode] = useState('HELI'); // HELI | ONBOARD | TV | 2D
  const [focusedCarId, setFocusedCarId] = useState(null);
  const [resultsCommitted, setResultsCommitted] = useState(false);

  // 4-Channel Pit Wall Intercom State
  const [radioChannel, setRadioChannel] = useState('all');
  const [radioAudioOn, setRadioAudioOn] = useState(true);
  const [channelListen, setChannelListen] = useState({ d1: true, e1: true, d2: true, e2: true });
  const [interactivePrompt, setInteractivePrompt] = useState(null);
  const lastPromptLapRef = useRef(-3);
  const [radioInput, setRadioInput] = useState('');
  const [isMicListening, setIsMicListening] = useState(false);
  const recognitionRef = useRef(null);

  const prevRadioCountRef = useRef(0);

  // Merge career R&D upgrades & optional custom 12th team onto base 2026 teams
  const effectiveTeams = useMemo(() => {
    const baseList = career.customTeam ? [...F1_2026_TEAMS, career.customTeam] : F1_2026_TEAMS;
    return baseList.map((t) => {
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
  }, [career.upgrades, career.customTeam]);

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
    unlockRadioAudio();
    const initial = createInitialRaceState(selectedCircuit, effectiveTeams, activeTeam.id, {
      gridOrder: qualyResults?.map((r) => r.driverId),
      playerCompounds,
    });
    setRaceState(initial);
    const leadPlayerCar = initial.cars.find((c) => c.isPlayer);
    setFocusedCarId(leadPlayerCar?.id || initial.cars[0].id);
    setSimSpeed(1);
    setAutoStrategy(false);
    lastInteractionRef.current = Date.now();
    setResultsCommitted(false);
    setInteractivePrompt(null);
    lastPromptLapRef.current = -3;
    lastBanterLapRef.current = 0;
    prevRadioCountRef.current = initial.radioFeed.length;
    setMode('RACE');
  };

  const handleRunQualifying = () => {
    emitFeedback('tap');
    const res = simulateQualifyingSession(selectedCircuit, effectiveTeams);
    setQualyResults(res);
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
        const totalDt = elapsedSec * simSpeed;
        const subSteps = Math.max(1, Math.ceil(totalDt / 0.2));
        const subDt = totalDt / subSteps;
        let next = prev;
        for (let i = 0; i < subSteps; i++) {
          next = stepRaceSimulation(next, subDt, { autoStrategy });
          if (next.status === 'FINISHED') break;
        }
        return next;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [mode, simSpeed, autoStrategy, raceState?.status]);

  // 30-second AFK Auto-Pilot Switch
  useEffect(() => {
    if (mode !== 'RACE' || !raceState || raceState.status !== 'RACING') return;
    const markActive = () => {
      lastInteractionRef.current = Date.now();
    };
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });

    const timer = setInterval(() => {
      if (!autoStrategy && Date.now() - lastInteractionRef.current >= 30000) {
        setAutoStrategy(true);
        setRaceState((prev) =>
          prev
            ? {
                ...prev,
                events: [
                  {
                    id: `afk-${Date.now()}`,
                    lap: prev.currentLap,
                    type: 'DIRECTOR',
                    title: 'AUTO-PILOT ENGAGED (30s AFK)',
                    message: 'Pit Wall took over optimal tire, ERS, and pit strategy for both cars.',
                  },
                  ...prev.events,
                ].slice(0, 16),
              }
            : prev
        );
      }
    }, 1000);

    return () => {
      clearInterval(timer);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('keydown', markActive);
    };
  }, [mode, raceState?.status, autoStrategy]);

  // Radio SFX & TTS cue for all incoming Driver <-> Engineer transmissions
  useEffect(() => {
    if (!raceState) return;
    const newCount = raceState.radioFeed.length - prevRadioCountRef.current;
    if (newCount > 0) {
      // Only speak the latest live message (or latest 2-part exchange), never replay stale backlog
      const freshItems = raceState.radioFeed.slice(0, Math.min(2, newCount)).reverse();
      freshItems.forEach((item, idx) => {
        const role = resolveVoiceRole(item?.role, item?.driver);
        if (role === 'PRINCIPAL') return;
        const allowRole =
          (role === 'DRIVER_1' && channelListen.d1) ||
          (role === 'ENG_1' && channelListen.e1) ||
          (role === 'DRIVER_2' && channelListen.d2) ||
          (role === 'ENG_2' && channelListen.e2);
        if (!allowRole) return;
        if (radioAudioOn) {
          speakRadioMessage({
            text: item.message,
            role,
            speaker: item.driver || '',
            audioEnabled: true,
            queue: idx > 0,
          });
        } else {
          playRadioChirp(soundEnabled);
        }
      });
    }
    prevRadioCountRef.current = raceState.radioFeed.length;
  }, [raceState?.radioFeed?.length, soundEnabled, radioAudioOn, channelListen]);

  // Periodic Live Driver <-> Race Engineer Audio Banter (skip at 8x/20x fast-forward so comms stay live)
  const lastBanterLapRef = useRef(0);
  useEffect(() => {
    if (mode !== 'RACE' || !raceState || raceState.status !== 'RACING' || simSpeed >= 8) return;
    if (raceState.currentLap < 2 || raceState.currentLap - lastBanterLapRef.current < 3) return;
    const playerCars = raceState.cars.filter((c) => c.isPlayer && !c.retired && !c.inPit);
    if (!playerCars.length) return;
    const requestLap = raceState.currentLap;
    lastBanterLapRef.current = requestLap;
    const carIdx = requestLap % playerCars.length;
    const car = playerCars[carIdx];

    let cancelled = false;
    generateDriverEngineerBanter({ raceState, car, carIdx }).then((pair) => {
      if (cancelled || !pair) return;
      setRaceState((prev) => {
        // Discard stale banter if the race has already moved more than 1 lap ahead
        if (!prev || prev.status !== 'RACING' || prev.currentLap - requestLap > 1) return prev;
        return {
          ...prev,
          radioFeed: [pair[1], pair[0], ...prev.radioFeed].slice(0, 20),
        };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [mode, raceState?.currentLap, raceState?.status, simSpeed]);

  // Clear queued audio when leaving race or finishing
  useEffect(() => {
    if (mode !== 'RACE' || raceState?.status === 'FINISHED') {
      clearRadioQueue();
    }
  }, [mode, raceState?.status]);

  // Proactive Interactive Race Calls powered by NVIDIA Nemotron
  useEffect(() => {
    if (mode !== 'RACE' || !raceState || raceState.status !== 'RACING' || interactivePrompt) return;
    if (raceState.currentLap - lastPromptLapRef.current < 3) return;

    const playerCars = raceState.cars.filter((c) => c.isPlayer && !c.retired && !c.inPit && !c.boxThisLap);
    if (!playerCars.length) return;

    let chosenCar = null;
    let chosenIdx = 0;
    let situation = null;

    playerCars.forEach((c, idx) => {
      if (situation) return;
      const isSlick = c.compound === 'SOFT' || c.compound === 'MEDIUM' || c.compound === 'HARD';
      if (raceState.trackWetness > 0.28 && isSlick) {
        chosenCar = c;
        chosenIdx = idx;
        situation = 'WET_SLICKS';
      } else if (raceState.trackStatus === 'SC' && c.tireWear > 0.25) {
        chosenCar = c;
        chosenIdx = idx;
        situation = 'SAFETY_CAR';
      } else if (c.tireWear > 0.65 && raceState.currentLap < raceState.totalLaps - 1) {
        chosenCar = c;
        chosenIdx = idx;
        situation = 'TIRE_CLIFF';
      }
    });

    if (!situation && raceState.currentLap >= 2) {
      const car0 = playerCars[0];
      const ahead = raceState.cars.find((o) => o.position === car0.position - 1);
      if (ahead && (ahead.totalProgress - car0.totalProgress) < 0.01) {
        chosenCar = car0;
        chosenIdx = 0;
        situation = 'BATTLE';
      }
    }

    if (!situation || !chosenCar) return;
    lastPromptLapRef.current = raceState.currentLap;

    let cancelled = false;
    generateInteractiveDriverCall({
      raceState,
      situation,
      car: chosenCar,
      carIdx: chosenIdx,
    }).then((promptObj) => {
      if (cancelled || !promptObj) return;
      setInteractivePrompt(promptObj);
      setRaceState((prev) =>
        prev
          ? {
              ...prev,
              radioFeed: [
                {
                  id: promptObj.id,
                  lap: prev.currentLap,
                  driver: promptObj.speaker,
                  role: promptObj.role,
                  message: promptObj.message,
                },
                ...prev.radioFeed,
              ].slice(0, 20),
            }
          : prev
      );
    });
    return () => {
      cancelled = true;
    };
  }, [mode, raceState?.currentLap, raceState?.trackStatus, raceState?.trackWetness, interactivePrompt]);

  const handleResolvePrompt = (choice) => {
    if (!interactivePrompt || !raceState) return;
    emitFeedback('tap');
    const targetId = interactivePrompt.carId;
    const speaker = interactivePrompt.speaker;
    const role = interactivePrompt.role;
    setRaceState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cars: prev.cars.map((c) =>
          c.id === targetId
            ? {
                ...c,
                ...choice.patch,
                manualOverrideUntil: prev.raceTime + 25,
                manualPaceSet: choice.patch.paceMode !== undefined ? true : c.manualPaceSet,
                manualErsSet: choice.patch.ersMode !== undefined ? true : c.manualErsSet,
                manualBoxSet:
                  choice.patch.boxThisLap !== undefined || choice.patch.nextCompound !== undefined
                    ? true
                    : c.manualBoxSet,
              }
            : c
        ),
        radioFeed: [
          {
            id: `res-${Date.now()}`,
            lap: prev.currentLap,
            driver: speaker,
            role,
            message: choice.reply,
          },
          ...prev.radioFeed,
        ].slice(0, 20),
      };
    });
    setInteractivePrompt(null);
  };

  const handleSendPrincipalRadio = async (rawText) => {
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

    // Apply car strategy patches & show Principal's transmission immediately
    setRaceState((prev) => {
      if (!prev) return prev;
      const nextCars = prev.cars.map((c) =>
        carPatches[c.id]
          ? {
              ...c,
              ...carPatches[c.id],
              manualOverrideUntil: prev.raceTime + 25,
              manualPaceSet: carPatches[c.id].paceMode !== undefined ? true : c.manualPaceSet,
              manualErsSet: carPatches[c.id].ersMode !== undefined ? true : c.manualPaceSet,
              manualBoxSet: carPatches[c.id].boxThisLap !== undefined ? true : c.manualBoxSet,
            }
          : c
      );
      const outgoing = {
        id: `tp-${Date.now()}`,
        lap: prev.currentLap,
        driver: `PRINCIPAL -> ${channelLabel}`,
        role: 'PRINCIPAL',
        message: text,
      };
      return {
        ...prev,
        cars: nextCars,
        radioFeed: [outgoing, ...prev.radioFeed].slice(0, 20),
      };
    });

    // Generate live NVIDIA Nemotron AI response (with instant fallback)
    const aiReplies = await askNvidiaPitWall({
      text,
      channelId: radioChannel,
      raceState,
      fallbackReplies: replies,
    });

    setRaceState((prev) => {
      if (!prev) return prev;
      const incoming = aiReplies.map((r, i) => ({
        id: `rep-${Date.now()}-${i}`,
        lap: prev.currentLap,
        driver: r.speaker,
        role: r.role,
        message: r.message,
      }));
      return {
        ...prev,
        radioFeed: [...incoming.reverse(), ...prev.radioFeed].slice(0, 20),
      };
    });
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
      let playerPodiumCount = 0;

      raceState.cars.forEach((car) => {
        const pts = car.pointsEarned || 0;
        nextDriverPts[car.id] = (nextDriverPts[car.id] || 0) + pts;
        nextTeamPts[car.teamId] = (nextTeamPts[car.teamId] || 0) + pts;
        if (car.isPlayer) {
          playerBestPos = Math.min(playerBestPos, car.position);
          if (!car.retired && car.position <= 3) {
            playerPodiumCount += 1;
          }
          playerTotalPts += pts;
        }
      });

      const bonusBudget = 12 + Math.round(playerTotalPts * 0.45);
      setCareer((prev) => ({
        ...prev,
        budget: prev.budget + bonusBudget,
        racesCompleted: prev.racesCompleted + 1,
        wins: prev.wins + (playerBestPos === 1 ? 1 : 0),
        podiums: prev.podiums + playerPodiumCount,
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

      // Advance to a random next circuit from all 78 F1 tracks
      const otherCircuits = F1_CIRCUITS.filter((c) => c.id !== raceState.circuit.id);
      if (otherCircuits.length > 0) {
        const nextRandom = otherCircuits[Math.floor(Math.random() * otherCircuits.length)];
        setSelectedCircuitId(nextRandom.id);
        setQualyResults(null);
      }
    }
  }, [raceState?.status, resultsCommitted]);

  // Car Strategy Controls (respected by AUTO-PILOT so AI adjusts around your clicks)
  const updateCarStrategy = (carId, patch) => {
    emitFeedback('tap');
    lastInteractionRef.current = Date.now();
    setRaceState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cars: prev.cars.map((c) =>
          c.id === carId
            ? {
                ...c,
                ...patch,
                manualOverrideUntil: prev.raceTime + 25,
                manualPaceSet: patch.paceMode !== undefined ? true : c.manualPaceSet,
                manualErsSet: patch.ersMode !== undefined ? true : c.manualErsSet,
                manualBoxSet:
                  patch.boxThisLap !== undefined || patch.nextCompound !== undefined ? true : c.manualBoxSet,
              }
            : c
        ),
      };
    });
  };

  // Buy R&D Upgrade
  const handleBuyUpgrade = (mod) => {
    const currentBoost = career.upgrades[activeTeam.id]?.[mod.id] || 0;
    const baseTeam = (career.customTeam && career.customTeam.id === activeTeam.id)
      ? career.customTeam
      : F1_2026_TEAMS.find((t) => t.id === activeTeam.id);
    const baseVal = baseTeam?.carRating[mod.id] || 85;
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

  // Show Onboarding / Team Choice Wizard before first career start
  if (!career.onboarded) {
    return (
      <F1OnboardingWizard
        defaultPrincipalName={user?.displayName || 'Team Principal'}
        onComplete={({ principalName, teamId, customTeam, budget }) => {
          emitFeedback('tap');
          setCareer({
            onboarded: true,
            principalName,
            teamId,
            customTeam,
            budget,
            upgrades: {},
            racesCompleted: 0,
            wins: 0,
            podiums: 0,
            constructorPoints: {},
            driverPoints: {},
          });
          setQualyResults(null);
          setPlayerCompounds({});
          setActiveScreen('OFFICE');
          setMode('HQ');
        }}
      />
    );
  }

  // =========================================================================
  // RENDER: MULTI-SCREEN F1 MANAGER APPLICATION SHELL
  // =========================================================================
  if (mode === 'HQ') {
    const NAV_ITEMS = [
      { id: 'OFFICE', label: 'Principal Office', icon: Building2 },
      { id: 'RND', label: 'Cars & R&D', icon: Wrench },
      { id: 'DRIVERS', label: 'Drivers & Staff', icon: Users },
      { id: 'CALENDAR', label: '2026 Calendar', icon: Calendar },
      { id: 'QUALIFYING', label: 'Qualifying & Grid', icon: Timer },
      { id: 'STANDINGS', label: 'Championship', icon: Trophy },
    ];

    return (
      <div
        className="f1-app-root"
        style={{
          '--f1-team': activeTeam.primary,
          position: 'fixed',
          inset: 0,
          zIndex: 65,
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          display: 'flex',
          flexWrap: 'nowrap',
        }}
      >
        {/* Persistent Left App Sidebar */}
        <aside
          style={{
            width: 245,
            flexShrink: 0,
            background: 'rgba(12, 14, 20, 0.96)',
            borderRight: '1px solid rgba(255,255,255,0.08)',
            padding: '18px 14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="f1-panel f1-panel-team" style={{ padding: '12px 14px' }}>
              <div className="f1-mono" style={{ fontSize: 9.5, fontWeight: 800, color: '#ecc846' }}>
                {(career.principalName || 'TEAM PRINCIPAL').toUpperCase()}
              </div>
              <div className="f1-display" style={{ fontSize: 13.5, fontWeight: 900, marginTop: 3 }}>
                {activeTeam.name}
              </div>
              <div className="f1-mono" style={{ fontSize: 11, color: '#94b5c4', marginTop: 4 }}>
                BUDGET: <strong style={{ color: '#ecc846' }}>${career.budget}M</strong>
              </div>
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      emitFeedback('tap');
                      setActiveScreen(item.id);
                    }}
                    className={`f1-nav-item ${active ? 'active' : ''}`}
                  >
                    <Icon size={16} color={active ? '#e10600' : undefined} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              onClick={handleStartRace}
              className="f1-btn-primary"
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <Flag size={15} />
              <span>GO TO 3D RACE</span>
            </button>

            <button
              type="button"
              onClick={() => setCareer((prev) => ({ ...prev, onboarded: false }))}
              className="f1-mono"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '8px 10px',
                borderRadius: 6,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#9ca3af',
                fontSize: 10.5,
                cursor: 'pointer',
              }}
            >
              <ResetIcon size={12} />
              <span>NEW CAREER / TEAM</span>
            </button>
            <a
              href="/"
              className="f1-mono"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '7px 10px',
                borderRadius: 6,
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#71717a',
                fontSize: 10.5,
                textDecoration: 'none',
                fontWeight: 700,
              }}
            >
              ← EXIT TO ARCADE
            </a>
          </div>
        </aside>

        {/* Main Screen Viewport */}
        <main className="f1-scroll" style={{ flex: 1, minWidth: 300, padding: '20px 26px 44px', overflowY: 'auto' }}>
          <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Top Status Strip */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="f1-display" style={{ fontSize: 13, color: '#f4f4f6' }}>
                {NAV_ITEMS.find((n) => n.id === activeScreen)?.label.toUpperCase()} <span style={{ color: '#e10600' }}>/</span> {selectedCircuit.flag} {selectedCircuit.name}
              </div>
              <div className="f1-mono" style={{ fontSize: 11, color: '#ecc846' }}>
                {qualyResults ? 'QUALIFYING SET' : 'GRID: AUTO'} · {career.racesCompleted} GPs COMPLETED
              </div>
            </div>

            {activeScreen === 'OFFICE' && (
              <OfficeScreen
                activeTeam={activeTeam}
                selectedCircuit={selectedCircuit}
                career={career}
                onNavigateScreen={setActiveScreen}
                onStartQualifying={() => {
                  handleRunQualifying();
                  setActiveScreen('QUALIFYING');
                }}
                onLaunchRace={handleStartRace}
              />
            )}

            {activeScreen === 'RND' && (
              <CarsRnDScreen
                activeTeam={activeTeam}
                career={career}
                onBuyUpgrade={handleBuyUpgrade}
              />
            )}

            {activeScreen === 'DRIVERS' && (
              <DriversStaffScreen
                activeTeam={activeTeam}
                soundEnabled={soundEnabled}
              />
            )}

            {activeScreen === 'CALENDAR' && (
              <CalendarScreen
                effectiveTeams={effectiveTeams}
                activeTeam={activeTeam}
                circuits={F1_CIRCUITS}
                selectedCircuitId={selectedCircuitId}
                onSelectTeam={(id) => {
                  emitFeedback('tap');
                  setCareer((prev) => ({ ...prev, teamId: id }));
                }}
                onSelectCircuit={(id) => {
                  emitFeedback('tap');
                  setSelectedCircuitId(id);
                  setQualyResults(null);
                }}
              />
            )}

            {activeScreen === 'QUALIFYING' && (
              <QualifyingScreen
                activeTeam={activeTeam}
                selectedCircuit={selectedCircuit}
                qualyResults={qualyResults}
                playerCompounds={playerCompounds}
                onRunQualifying={handleRunQualifying}
                onSelectCompound={(driverId, compId) =>
                  setPlayerCompounds((prev) => ({ ...prev, [driverId]: compId }))
                }
                onLaunchRace={handleStartRace}
              />
            )}

            {activeScreen === 'STANDINGS' && (
              <StandingsScreen
                effectiveTeams={effectiveTeams}
                activeTeam={activeTeam}
                career={career}
              />
            )}
          </div>
        </main>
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
    <div style={{ position: 'fixed', inset: 0, zIndex: 70, width: '100vw', height: '100vh', overflow: 'hidden', background: '#0e0e11', color: '#f8fafc', padding: '10px 14px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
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
            {[0, 1, 2, 4, 8, 20].map((spd) => (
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

          <button
            type="button"
            onClick={() => {
              emitFeedback('tap');
              lastInteractionRef.current = Date.now();
              setAutoStrategy((v) => !v);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 11px',
              borderRadius: 8,
              border: autoStrategy ? '1px solid #4ade80' : '1px solid rgba(255,255,255,0.12)',
              fontSize: 10.5,
              fontWeight: 900,
              fontFamily: 'ui-monospace, monospace',
              cursor: 'pointer',
              background: autoStrategy ? 'rgba(22, 163, 74, 0.25)' : '#111113',
              color: autoStrategy ? '#4ade80' : '#a1a1aa',
            }}
            title="Auto-manage optimal tires, ERS, wing repairs, and pit stops for both cars (auto-engages after 30s AFK)"
          >
            <Cpu size={12} />
            <span>{autoStrategy ? 'AUTO ON' : 'AUTO'}</span>
          </button>
        </div>
      </div>

      {/* MAIN 3-COLUMN PIT WALL WORKSPACE (FULL TAB) */}
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '250px minmax(0, 1fr) 295px', gap: 12, alignItems: 'stretch' }}>
        {/* LEFT: F1 TIMING TOWER */}
        <div style={{ background: '#16161a', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 4, height: '100%', overflowY: 'auto' }}>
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
                  {car.frontWingDamage && (
                    <span style={{ fontSize: 8, padding: '1px 3px', borderRadius: 3, background: '#dc2626', color: '#fff', fontWeight: 800 }}>
                      WING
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
        <div style={{ height: '100%', minHeight: 360, position: 'relative', borderRadius: 14, border: '1px solid rgba(255,255,255,0.12)', overflow: 'hidden' }}>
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
        <div style={{ background: '#16161a', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', padding: 11, display: 'flex', flexDirection: 'column', gap: 8, height: '100%', overflowY: 'auto' }}>
          {/* Header + Master Audio Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.08em', color: '#ecc846', fontFamily: 'ui-monospace, monospace', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Radio size={13} />
              <span>PIT RADIO</span>
            </div>
            <button
              type="button"
              onClick={() => setRadioAudioOn((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 8px',
                borderRadius: 6,
                border: '1px solid rgba(255,255,255,0.12)',
                background: radioAudioOn ? '#16a34a' : '#27272a',
                color: '#ffffff',
                fontSize: 9.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
              title="Toggle Voice Radio Audio"
            >
              {radioAudioOn ? <Volume2 size={11} /> : <VolumeX size={11} />}
              <span>{radioAudioOn ? 'AUDIO ON' : 'MUTED'}</span>
            </button>
          </div>

          {/* Clean Target Channel Selector + Listen Mutes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <select
              value={radioChannel}
              onChange={(e) => setRadioChannel(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 9px',
                borderRadius: 8,
                background: '#111114',
                border: '1px solid rgba(255,255,255,0.14)',
                color: '#f8fafc',
                fontSize: 11.5,
                fontWeight: 700,
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="all">Broadcast: ALL 4 (Both Cars & Engineers)</option>
              <option value="pair1">Car 1 Pair ({playerCars[0]?.code || 'DRV 1'} + Eng 1)</option>
              <option value="pair2">Car 2 Pair ({playerCars[1]?.code || 'DRV 2'} + Eng 2)</option>
              <option value="d1">Direct: {playerCars[0]?.code || 'Driver 1'} (Driver 1)</option>
              <option value="e1">Direct: {getEngineerName(playerCars[0]?.id, 0)} (Eng 1)</option>
              <option value="d2">Direct: {playerCars[1]?.code || 'Driver 2'} (Driver 2)</option>
              <option value="e2">Direct: {getEngineerName(playerCars[1]?.id, 1)} (Eng 2)</option>
              <option value="drivers">Group: Both Drivers</option>
              <option value="engineers">Group: Both Engineers</option>
            </select>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              {[
                { id: 'd1', label: playerCars[0]?.code || 'D1' },
                { id: 'e1', label: 'ENG 1' },
                { id: 'd2', label: playerCars[1]?.code || 'D2' },
                { id: 'e2', label: 'ENG 2' },
              ].map((ch) => {
                const listening = channelListen[ch.id];
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannelListen((prev) => ({ ...prev, [ch.id]: !prev[ch.id] }))}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      padding: '4px 5px',
                      borderRadius: 6,
                      border: '1px solid rgba(255,255,255,0.08)',
                      background: listening ? 'rgba(34,197,94,0.14)' : '#111114',
                      color: listening ? '#4ade80' : '#71717a',
                      fontSize: 9.5,
                      fontWeight: 800,
                      fontFamily: 'ui-monospace, monospace',
                      cursor: 'pointer',
                    }}
                    title={listening ? `Listening to ${ch.label} (click to mute)` : `${ch.label} muted (click to listen)`}
                  >
                    <Headphones size={10} />
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Essential Quick Orders */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
            {[
              { label: 'PUSH', cmd: 'Push now' },
              { label: 'CONSERVE', cmd: 'Conserve tires' },
              { label: 'BOX', cmd: 'Box this lap' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSendPrincipalRadio(item.cmd)}
                style={{
                  padding: '5px 6px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: '#111114',
                  color: '#e4e4e7',
                  fontSize: 10,
                  fontWeight: 800,
                  fontFamily: 'ui-monospace, monospace',
                  cursor: 'pointer',
                }}
              >
                {item.label}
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

          {/* Interactive Driver / Engineer Tactical Call */}
          {interactivePrompt && (
            <div
              style={{
                padding: '9px 10px',
                borderRadius: 9,
                background: 'linear-gradient(135deg, rgba(236,200,70,0.16), rgba(225,6,0,0.12))',
                border: '1.5px solid #ecc846',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 9.5, fontWeight: 900, color: '#ecc846', fontFamily: 'ui-monospace, monospace' }}>
                  INCOMING CALL · {interactivePrompt.speaker}
                </span>
                <button
                  type="button"
                  onClick={() => setInteractivePrompt(null)}
                  style={{ background: 'none', border: 'none', color: '#a1a1aa', fontSize: 10, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>
              <div style={{ fontSize: 11, color: '#f8fafc', lineHeight: 1.35 }}>
                “{interactivePrompt.message}”
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                {interactivePrompt.choices.map((ch) => (
                  <button
                    key={ch.label}
                    type="button"
                    onClick={() => handleResolvePrompt(ch)}
                    style={{
                      padding: '6px 7px',
                      borderRadius: 6,
                      border: 'none',
                      background: '#ecc846',
                      color: '#111827',
                      fontSize: 9.5,
                      fontWeight: 900,
                      fontFamily: 'ui-monospace, monospace',
                      cursor: 'pointer',
                    }}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>
          )}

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
                <RotateCcw size={14} /> Next GP: {selectedCircuit.name}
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
