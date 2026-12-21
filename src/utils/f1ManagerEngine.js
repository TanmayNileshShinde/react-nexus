import {
  ERS_MODES,
  PACE_MODES,
  POINTS_TABLE,
  TIRE_COMPOUNDS,
} from './f1ManagerData';

export function formatLapTime(seconds) {
  if (!seconds || !Number.isFinite(seconds)) return '--:--.---';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(3)}`;
}

export function formatGap(seconds) {
  if (seconds <= 0.001) return 'INTERVAL';
  if (seconds < 60) return `+${seconds.toFixed(2)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = (seconds % 60).toFixed(1);
  return `+${mins}m${rem}s`;
}

export function simulateQualifyingSession(circuit, teams) {
  const entries = [];
  teams.forEach((team) => {
    const carPerf = (team.carRating.pu * 0.36 + team.carRating.aero * 0.34 + team.carRating.chassis * 0.30);
    team.drivers.forEach((driver) => {
      const rating = carPerf * 0.65 + driver.pace * 0.35;
      const q1 = circuit.baseLapSec * 0.962 - (rating - 88) * 0.22 + (Math.random() - 0.5) * 0.65;
      entries.push({
        driverId: driver.id,
        code: driver.code,
        number: driver.number,
        name: driver.name,
        teamId: team.id,
        teamShort: team.short,
        teamName: team.name,
        primary: team.primary,
        rating,
        q1,
        q2: null,
        q3: null,
        bestTime: q1,
      });
    });
  });

  // Q1 -> Top 15 advance
  entries.sort((a, b) => a.q1 - b.q1);
  entries.slice(0, 15).forEach((e) => {
    e.q2 = circuit.baseLapSec * 0.958 - (e.rating - 88) * 0.22 + (Math.random() - 0.5) * 0.48;
    e.bestTime = Math.min(e.bestTime, e.q2);
  });

  // Q2 -> Top 10 advance
  const q2Sorted = entries.slice(0, 15).sort((a, b) => a.q2 - b.q2);
  q2Sorted.slice(0, 10).forEach((e) => {
    e.q3 = circuit.baseLapSec * 0.953 - (e.rating - 88) * 0.24 + (Math.random() - 0.5) * 0.42;
    e.bestTime = Math.min(e.bestTime, e.q3);
  });

  // Final Grid Order: Q3 (1-10), Q2 (11-15), Q1 (16-22)
  const top10 = q2Sorted.slice(0, 10).sort((a, b) => a.q3 - b.q3);
  const mid5 = q2Sorted.slice(10, 15);
  const bot = entries.slice(15);
  return [...top10, ...mid5, ...bot];
}

export function createInitialRaceState(circuit, teams, playerTeamId, options = {}) {
  const startWet = Math.random() < circuit.rainChance * 0.45;
  const initialWeather = startWet ? 'LIGHT_RAIN' : 'DRY';
  const initialWetness = startWet ? 0.35 : 0.0;

  const rawCars = [];
  teams.forEach((team) => {
    const carPerf = (team.carRating.pu * 0.36 + team.carRating.aero * 0.34 + team.carRating.chassis * 0.30);
    team.drivers.forEach((driver, idx) => {
      const qualyScore = carPerf * 0.65 + driver.pace * 0.35 + (Math.random() - 0.5) * 2.8;
      rawCars.push({
        team,
        driver,
        carIndex: idx,
        qualyScore,
      });
    });
  });

  if (Array.isArray(options.gridOrder) && options.gridOrder.length > 0) {
    const orderMap = new Map(options.gridOrder.map((id, idx) => [id, idx]));
    rawCars.sort((a, b) => (orderMap.get(a.driver.id) ?? 99) - (orderMap.get(b.driver.id) ?? 99));
  } else {
    rawCars.sort((a, b) => b.qualyScore - a.qualyScore);
  }

  const cars = rawCars.map((entry, gridIdx) => {
    const isPlayer = entry.team.id === playerTeamId;
    const customCompound = isPlayer && options.playerCompounds?.[entry.driver.id];
    let compound = customCompound || 'MEDIUM';
    if (!customCompound) {
      if (startWet) {
        compound = 'INTER';
      } else if (gridIdx < 6) {
        compound = gridIdx % 2 === 0 ? 'SOFT' : 'MEDIUM';
      } else if (gridIdx > 14) {
        compound = 'HARD';
      }
    }

    // Stagger grid spacing neatly behind start/finish
    const gridOffset = -0.006 * (gridIdx + 1);

    return {
      id: entry.driver.id,
      code: entry.driver.code,
      number: entry.driver.number,
      name: entry.driver.name,
      teamId: entry.team.id,
      teamShort: entry.team.short,
      teamName: entry.team.name,
      primary: entry.team.primary,
      secondary: entry.team.secondary,
      accent: entry.team.accent,
      isPlayer,
      carRating: entry.team.carRating,
      driverStats: entry.driver,

      // Live race telemetry
      position: gridIdx + 1,
      gridPosition: gridIdx + 1,
      totalProgress: gridOffset, // 0.0 = start line, 1.0 = lap 1 complete
      lap: 1,
      lapStartTime: 0,
      lastLapTime: null,
      bestLapTime: null,
      speedKmh: 0,
      drsActive: false,

      // Strategy & tires
      compound,
      tireWear: 0, // 0..1 (1 = 100% worn)
      tireAge: 0,
      tireTemp: startWet ? 74 : 88,
      ers: 0.92, // 0..1
      fuel: 100, // %
      paceMode: 'STANDARD',
      ersMode: 'BALANCED',

      // Pit state
      boxThisLap: false,
      frontWingDamage: false,
      nextCompound: startWet ? 'INTER' : 'HARD',
      inPit: false,
      pitTimer: 0,
      pitTotalTime: 0,
      lastPitDuration: null,
      pitCount: 0,
      finished: false,
      finishTime: null,
      retired: false,
      laneOffset: gridIdx % 2 === 0 ? -0.9 : 0.9,
      targetLaneOffset: gridIdx % 2 === 0 ? -0.9 : 0.9,
    };
  });

  return {
    status: 'LIGHTS', // LIGHTS -> RACING -> FINISHED
    lightsCount: 1,
    lightsTimer: 0,
    raceTime: 0,
    circuit,
    totalLaps: circuit.laps,
    currentLap: 1,
    weather: initialWeather, // DRY | LIGHT_RAIN | HEAVY_RAIN
    forecast: Math.random() < circuit.rainChance ? 'RAIN_INCOMING' : 'CLEAR',
    trackWetness: initialWetness, // 0..1
    trackStatus: 'GREEN', // GREEN | VSC | SC | CHECKERED
    scTimer: 0,
    fastestLap: { driverCode: null, teamShort: null, time: Infinity, lap: null },
    events: [
      {
        id: 'init-1',
        lap: 1,
        type: 'DIRECTOR',
        title: `GRID SET — ${circuit.name.toUpperCase()}`,
        message: startWet
          ? 'Track is damp — teams starting on Intermediate tires.'
          : 'Dry conditions expected for race start. Five red lights ready.',
      },
    ],
    radioFeed: [
      {
        id: 'rad-1',
        lap: 1,
        driver: cars.find((c) => c.isPlayer)?.code || 'ENG',
        message: 'Checks complete. Clutch bite point looks good. Waiting for lights out.',
      },
    ],
    cars,
  };
}

function pushEvent(events, evt) {
  return [{ ...evt, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }, ...events].slice(0, 24);
}

function pushRadio(feed, item) {
  return [{ ...item, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }, ...feed].slice(0, 16);
}

export function stepRaceSimulation(prevState, rawDt, options = {}) {
  if (prevState.status === 'FINISHED') return prevState;

  const circuit = prevState.circuit;
  let events = prevState.events;
  let radioFeed = prevState.radioFeed;

  // 5 Red Lights Out Sequence
  if (prevState.status === 'LIGHTS') {
    const nextTimer = prevState.lightsTimer + rawDt;
    if (nextTimer >= 0.75) {
      if (prevState.lightsCount < 5) {
        return {
          ...prevState,
          lightsCount: prevState.lightsCount + 1,
          lightsTimer: 0,
        };
      }
      return {
        ...prevState,
        status: 'RACING',
        lightsCount: 0,
        lightsTimer: 0,
        events: pushEvent(events, {
          lap: 1,
          type: 'GREEN',
          title: 'LIGHTS OUT AND AWAY WE GO!',
          message: `22 cars launch into Turn 1 at ${circuit.name}!`,
        }),
      };
    }
    return { ...prevState, lightsTimer: nextTimer };
  }

  const dt = Math.min(rawDt, 0.25);
  const nextRaceTime = prevState.raceTime + dt;

  // Weather evolution
  let weather = prevState.weather;
  let trackWetness = prevState.trackWetness;
  let forecast = prevState.forecast;

  if (Math.random() < dt * 0.012) {
    const r = Math.random();
    if (weather === 'DRY' && r < circuit.rainChance * 0.85) {
      weather = 'LIGHT_RAIN';
      forecast = 'RAIN_INCOMING';
      events = pushEvent(events, {
        lap: prevState.currentLap,
        type: 'WEATHER',
        title: 'RAIN SPOTTED ON RADAR',
        message: 'Light drizzle falling in Sector 2. Monitor Intermediate window.',
      });
      radioFeed = pushRadio(radioFeed, {
        lap: prevState.currentLap,
        driver: 'PIT WALL',
        message: 'Heads up, rain spots on the visor reported. Track starting to get greasy.',
      });
    } else if (weather === 'LIGHT_RAIN') {
      if (r < 0.35) {
        weather = 'HEAVY_RAIN';
        events = pushEvent(events, {
          lap: prevState.currentLap,
          type: 'WEATHER',
          title: 'HEAVY RAIN INTENSIFYING',
          message: 'Standing water building! Full Wet or fresh Intermediates advised.',
        });
      } else if (r > 0.72) {
        weather = 'DRY';
        forecast = 'DRYING_LINE';
        events = pushEvent(events, {
          lap: prevState.currentLap,
          type: 'WEATHER',
          title: 'RAIN STOPPED — DRYING TRACK',
          message: 'Sun breaking through; slick crossover approaching.',
        });
      }
    } else if (weather === 'HEAVY_RAIN' && r < 0.55) {
      weather = 'LIGHT_RAIN';
    }
  }

  if (weather === 'HEAVY_RAIN') {
    trackWetness = Math.min(1, trackWetness + dt * 0.018);
  } else if (weather === 'LIGHT_RAIN') {
    trackWetness = Math.min(0.58, trackWetness + (trackWetness < 0.48 ? dt * 0.011 : -dt * 0.005));
  } else {
    trackWetness = Math.max(0, trackWetness - dt * 0.009);
  }

  // Safety Car / VSC logic
  let trackStatus = prevState.trackStatus;
  let scTimer = Math.max(0, prevState.scTimer - dt);

  if (trackStatus === 'GREEN' && nextRaceTime > 25 && prevState.currentLap < prevState.totalLaps - 2) {
    if (Math.random() < dt * (trackWetness > 0.4 ? 0.0045 : 0.0018)) {
      trackStatus = Math.random() < 0.55 ? 'SC' : 'VSC';
      scTimer = trackStatus === 'SC' ? 28 : 16;
      events = pushEvent(events, {
        lap: prevState.currentLap,
        type: 'SAFETY',
        title: trackStatus === 'SC' ? 'SAFETY CAR DEPLOYED' : 'VIRTUAL SAFETY CAR',
        message:
          trackStatus === 'SC'
            ? 'Debris on track — cheap pit stop window open! Pack bunching up.'
            : 'VSC active — hold delta and consider opportunistic pit stop.',
      });
      radioFeed = pushRadio(radioFeed, {
        lap: prevState.currentLap,
        driver: 'ENGINEER',
        message: `${trackStatus} deployed! Reduced pit loss window — check Box This Lap now!`,
      });
    }
  } else if ((trackStatus === 'SC' || trackStatus === 'VSC') && scTimer <= 0) {
    trackStatus = 'GREEN';
    events = pushEvent(events, {
      lap: prevState.currentLap,
      type: 'GREEN',
      title: 'TRACK CLEAR — GREEN FLAG',
      message: 'Racing resumes! Active Aero & DRS enabled.',
    });
  }

  let fastestLap = { ...prevState.fastestLap };

  // Sort previous order for proximity/DRS checks
  const sortedPrev = [...prevState.cars].sort((a, b) => b.totalProgress - a.totalProgress);
  const leaderProgress = sortedPrev[0]?.totalProgress || 0;

  // Update each car
  const updatedCars = prevState.cars.map((car) => {
    if (car.finished || car.retired) return car;

    // Pit Stop stationary & pit lane progression
    if (car.inPit) {
      const nextPitTimer = car.pitTimer - dt;
      if (nextPitTimer <= 0) {
        const chosenCompound = car.nextCompound || 'MEDIUM';
        const wingFixSec = car.frontWingDamage ? 1.8 : 0;
        const stopDuration = (2.15 + wingFixSec + (100 - car.carRating.pitCrew) * 0.045 + Math.random() * 0.45).toFixed(2);
        if (car.isPlayer) {
          events = pushEvent(events, {
            lap: car.lap,
            type: 'PIT',
            title: `${car.code} BOXED (${stopDuration}s${car.frontWingDamage ? ' · +WING' : ''})`,
            message: `Fitted fresh ${TIRE_COMPOUNDS[chosenCompound].label} tires${car.frontWingDamage ? ' and replaced damaged front wing' : ''}. Rejoining track.`,
          });
          radioFeed = pushRadio(radioFeed, {
            lap: car.lap,
            driver: car.code,
            message: `Out of the pits on ${TIRE_COMPOUNDS[chosenCompound].label}s (${stopDuration}s${car.frontWingDamage ? ', new nose fitted' : ''}). Push out-lap!`,
          });
        }
        return {
          ...car,
          inPit: false,
          pitTimer: 0,
          boxThisLap: false,
          frontWingDamage: false,
          manualOverrideUntil: 0,
          manualPaceSet: false,
          manualErsSet: false,
          manualBoxSet: false,
          compound: chosenCompound,
          tireWear: 0,
          tireAge: 0,
          ers: 1,
          tireTemp: chosenCompound === 'INTER' || chosenCompound === 'WET' ? 72 : 85,
          lastPitDuration: Number(stopDuration),
          pitCount: car.pitCount + 1,
        };
      }
      return { ...car, pitTimer: nextPitTimer, speedKmh: 80 };
    }

    // AI & Auto-Pilot Strategy decisions
    let paceMode = car.paceMode;
    let ersMode = car.ersMode;
    let boxThisLap = car.boxThisLap;
    let nextCompound = car.nextCompound;

    if (!car.isPlayer || options.autoStrategy) {
      const lapsLeft = prevState.totalLaps - car.lap;
      const optimalDry = lapsLeft <= 7 ? 'SOFT' : lapsLeft <= 14 ? 'MEDIUM' : 'HARD';
      const wearPitThreshold = trackStatus === 'SC' || trackStatus === 'VSC' ? 0.45 : 0.68;
      const hasManualOverride = car.isPlayer && car.manualOverrideUntil && nextRaceTime < car.manualOverrideUntil;

      // Respect user's manual pit/compound click in AUTO mode; otherwise AI picks optimal pit window
      if (!(hasManualOverride && car.manualBoxSet)) {
        if (trackWetness > 0.62 && car.compound !== 'WET') {
          boxThisLap = true;
          nextCompound = 'WET';
        } else if (trackWetness > 0.24 && trackWetness <= 0.62 && car.compound !== 'INTER') {
          boxThisLap = true;
          nextCompound = 'INTER';
        } else if (trackWetness < 0.14 && (car.compound === 'INTER' || car.compound === 'WET')) {
          boxThisLap = true;
          nextCompound = optimalDry;
        } else if ((car.frontWingDamage || car.tireWear > wearPitThreshold) && lapsLeft > 2) {
          boxThisLap = true;
          nextCompound = optimalDry;
        }
      }

      if (hasManualOverride && car.manualPaceSet) {
        // Keep user's chosen paceMode and let AI adjust ERS around it
        if (!(car.manualErsSet)) {
          if (paceMode === 'ATTACK' && car.ers > 0.25) ersMode = 'OVERTAKE';
          else if (paceMode === 'CONSERVE') ersMode = 'HARVEST';
          else if (car.ers < 0.22) ersMode = 'HARVEST';
          else ersMode = 'BALANCED';
        }
      } else if (trackStatus === 'SC' || trackStatus === 'VSC') {
        paceMode = 'CONSERVE';
        if (!(hasManualOverride && car.manualErsSet)) ersMode = 'HARVEST';
      } else if (car.frontWingDamage || car.tireWear > 0.65) {
        paceMode = 'CONSERVE';
        if (!(hasManualOverride && car.manualErsSet)) ersMode = car.ers < 0.3 ? 'HARVEST' : 'BALANCED';
      } else {
        if (!(hasManualOverride && car.manualErsSet)) {
          if (car.ers < 0.22) ersMode = 'HARVEST';
          else if (car.ers > 0.72) ersMode = 'DEPLOY';
          else ersMode = 'BALANCED';
        }

        if (car.isPlayer && options.autoStrategy) {
          const rankI = sortedPrev.findIndex((c) => c.id === car.id);
          const aheadC = rankI > 0 ? sortedPrev[rankI - 1] : null;
          const attacking = aheadC && (aheadC.totalProgress - car.totalProgress) < 0.014;
          if (attacking && car.ers > 0.35 && car.tireWear < 0.6) {
            paceMode = 'ATTACK';
            if (!(hasManualOverride && car.manualErsSet)) ersMode = 'OVERTAKE';
          } else {
            paceMode = car.tireWear < 0.45 ? 'PUSH' : 'STANDARD';
          }
        } else {
          paceMode = car.position <= 5 ? 'PUSH' : 'STANDARD';
        }
      }
    }

    // Car & Driver Pace Calculation
    const perfScore =
      car.carRating.pu * 0.34 +
      car.carRating.aero * 0.34 +
      car.carRating.chassis * 0.32;
    const driverPace = car.driverStats.pace;
    const combinedRating = perfScore * 0.66 + driverPace * 0.34; // ~82..96

    // Base speed in laps per second
    const baseLps = 1 / circuit.baseLapSec;
    const ratingFactor = 1 + (combinedRating - 90) * 0.0042;

    // Tire grip & cliff
    const compData = TIRE_COMPOUNDS[car.compound];
    const wearPenalty = car.tireWear > 0.72 ? (car.tireWear - 0.72) * 0.32 : car.tireWear * 0.055;
    const gripFactor = compData.grip - wearPenalty;

    // Wet track mismatch penalty
    let wetPenalty = 0;
    if (car.compound === 'SOFT' || car.compound === 'MEDIUM' || car.compound === 'HARD') {
      wetPenalty = trackWetness * compData.wetPenalty;
    } else if (car.compound === 'INTER') {
      wetPenalty = trackWetness < 0.12 ? (0.12 - trackWetness) * 0.35 : trackWetness > 0.7 ? (trackWetness - 0.7) * 0.22 : 0;
    } else if (car.compound === 'WET') {
      wetPenalty = trackWetness < 0.45 ? (0.45 - trackWetness) * 0.25 : 0;
    }

    const paceCfg = PACE_MODES[paceMode] || PACE_MODES.STANDARD;
    const ersCfg = ERS_MODES[ersMode] || ERS_MODES.BALANCED;
    const activeErsBoost = car.ers > 0.03 ? ersCfg.paceBoost : 0;

    // DRS / 2026 Active Aero check
    const frac = ((car.totalProgress % 1) + 1) % 1;
    const inDrsZone = circuit.drsZones.some(([start, end]) => frac >= start && frac <= end);
    const rankIdx = sortedPrev.findIndex((c) => c.id === car.id);
    const aheadCar = rankIdx > 0 ? sortedPrev[rankIdx - 1] : null;
    const closeToAhead = aheadCar && (aheadCar.totalProgress - car.totalProgress) < 0.014;
    const drsActive = trackStatus === 'GREEN' && trackWetness < 0.25 && car.lap >= 2 && inDrsZone && Boolean(closeToAhead);
    const drsBoost = drsActive ? 0.026 : 0;

    // Safety Car speed cap & bunching
    let scMult = 1.0;
    if (trackStatus === 'SC') {
      const gapToLeaderLaps = leaderProgress - car.totalProgress;
      scMult = gapToLeaderLaps > 0.06 ? 0.74 : 0.60;
    } else if (trackStatus === 'VSC') {
      scMult = 0.72;
    }

    // Clean Racecraft: Committed Overtaking Line + Physical Blocking + Crash Risk (never jump side-to-side)
    const behindCar = rankIdx < sortedPrev.length - 1 ? sortedPrev[rankIdx + 1] : null;
    const aheadOnTrack = aheadCar && !aheadCar.inPit && !aheadCar.retired;
    const behindOnTrack = behindCar && !behindCar.inPit && !behindCar.retired;
    const gapToAhead = aheadOnTrack ? aheadCar.totalProgress - car.totalProgress : 999;
    const gapToBehind = behindOnTrack ? car.totalProgress - behindCar.totalProgress : 999;
    const closeToAheadBlock = aheadOnTrack && gapToAhead < 0.015;
    const closeToBehind = behindOnTrack && gapToBehind < 0.012;

    let targetLane = 0;
    if (car.totalProgress < 0.25) {
      // Hold staggered grid launch line through Turn 1
      targetLane = car.gridPosition % 2 === 0 ? -1.1 : 1.1;
    } else if (closeToAheadBlock) {
      // Commit to one clear passing side and NEVER flip across the car ahead mid-battle
      if (Math.abs(car.laneOffset) >= 0.45) {
        targetLane = car.laneOffset > 0 ? 2.05 : -2.05;
      } else {
        targetLane = aheadCar.laneOffset >= 0 ? -2.05 : 2.05;
      }
    } else if (closeToBehind) {
      // Hold steady defensive line on current side without weaving
      targetLane = car.laneOffset >= 0 ? 1.05 : -1.05;
    }

    const steerRate = closeToAheadBlock || closeToBehind ? 1.35 : 0.85;
    const laneOffset = car.laneOffset + (targetLane - car.laneOffset) * Math.min(1, dt * steerRate);

    const wingPenalty = car.frontWingDamage ? 0.055 : 0;
    const microNoise = 1 + (Math.sin(nextRaceTime * 1.7 + car.gridPosition) * 0.004);
    const finalLps =
      baseLps *
      ratingFactor *
      (gripFactor - wetPenalty - wingPenalty) *
      paceCfg.paceMult *
      (1 + activeErsBoost + drsBoost) *
      scMult *
      microNoise;

    const prevProg = car.totalProgress;
    let nextProg = prevProg + Math.max(0.001, finalLps) * dt;

    // Physical blocking: cannot drive through or jump over the car ahead in the same lane
    let frontWingDamage = Boolean(car.frontWingDamage);
    const alreadyRetired = prevState.cars.some((c) => c.retired);
    if (aheadOnTrack && prevProg < aheadCar.totalProgress) {
      const nextGap = aheadCar.totalProgress - nextProg;
      const lateralSep = Math.abs(laneOffset - aheadCar.laneOffset);
      if (nextGap < 0.0040 && lateralSep < 1.55) {
        nextProg = Math.min(nextProg, aheadCar.totalProgress - 0.0040);

        // Realistic wheel-to-wheel contact: front wing damage (fixable in pits) or max 1 AI crash per race
        if (trackStatus === 'GREEN' && car.lap >= 1 && (paceMode === 'ATTACK' || paceMode === 'PUSH')) {
          const contactProb = (paceMode === 'ATTACK' ? 0.012 : 0.003) * dt;
          if (Math.random() < contactProb) {
            if (!car.isPlayer && !alreadyRetired && Math.random() < 0.25) {
              trackStatus = 'SC';
              scTimer = 18;
              events = pushEvent(events, {
                lap: car.lap,
                type: 'CRASH',
                title: `CRASH: ${car.code} & ${aheadCar.code}`,
                message: `${car.code} made heavy contact battling ${aheadCar.code} and is out! Safety Car deployed.`,
              });
              radioFeed = pushRadio(radioFeed, {
                lap: car.lap,
                driver: car.code,
                message: `Heavy contact! Suspension broken — I'm out!`,
              });
              return {
                ...car,
                retired: true,
                speedKmh: 0,
                laneOffset: laneOffset >= 0 ? 4.8 : -4.8,
              };
            } else if (!frontWingDamage) {
              frontWingDamage = true;
              if (car.isPlayer) {
                events = pushEvent(events, {
                  lap: car.lap,
                  type: 'DAMAGE',
                  title: `FRONT WING DAMAGE: ${car.code}`,
                  message: `${car.code} clipped ${aheadCar.code} — front wing endplate damaged. Box to replace nose (+1.8s).`,
                });
                radioFeed = pushRadio(radioFeed, {
                  lap: car.lap,
                  driver: car.code,
                  message: `Light contact with ${aheadCar.code}! Front wing is damaged — box to swap the nose (+1.8s)?`,
                });
              }
            }
          }
        }
      }
    }

    // Check Pit Entry (near end of lap ~0.94)
    const prevFrac = ((prevProg % 1) + 1) % 1;
    const nextFrac = ((nextProg % 1) + 1) % 1;
    if (boxThisLap && prevProg > 0.5 && prevFrac < 0.94 && nextFrac >= 0.94) {
      const basePit = (circuit.pitLossSec / 6.5) * (trackStatus === 'SC' ? 0.72 : 1.0);
      const pitDuration = basePit + (frontWingDamage ? 0.45 : 0);
      return {
        ...car,
        frontWingDamage,
        inPit: true,
        pitTimer: pitDuration,
        pitTotalTime: pitDuration,
        speedKmh: 80,
      };
    }

    // Tire wear, temp, ERS, fuel
    const degRate =
      (compData.degPerLap * circuit.tireWearMult * paceCfg.degMult * (1 - (car.driverStats.tyreMgmt - 85) * 0.012)) *
      (finalLps * dt);
    const nextWear = Math.min(1, car.tireWear + degRate);
    const nextErs = Math.max(0, Math.min(1, car.ers + ersCfg.deltaPerLap * finalLps * dt));
    const nextFuel = Math.max(0, car.fuel - (100 / circuit.laps) * paceCfg.fuelMult * finalLps * dt);

    const targetTemp = compData.idealTemp + paceCfg.tempDelta - trackWetness * 14;
    const nextTemp = car.tireTemp + (targetTemp - car.tireTemp) * dt * 0.35;

    // Lap completion check
    let lap = car.lap;
    let lapStartTime = car.lapStartTime;
    let lastLapTime = car.lastLapTime;
    let bestLapTime = car.bestLapTime;
    let tireAge = car.tireAge;
    let finished = car.finished;
    let finishTime = car.finishTime;

    const completedLaps = Math.floor(Math.max(0, nextProg));
    if (completedLaps >= lap) {
      const lapTime = nextRaceTime - lapStartTime;
      if (lap >= 1 && lapTime > 15) {
        lastLapTime = lapTime;
        if (!bestLapTime || lapTime < bestLapTime) {
          bestLapTime = lapTime;
        }
        if (lapTime < fastestLap.time) {
          fastestLap = {
            driverCode: car.code,
            teamShort: car.teamShort,
            time: lapTime,
            lap,
          };
        }
      }
      lapStartTime = nextRaceTime;
      tireAge += 1;
      if (completedLaps >= circuit.laps) {
        finished = true;
        finishTime = nextRaceTime;
      } else {
        lap = completedLaps + 1;
      }
    }

    const estKmh = Math.round(
      (finalLps / baseLps) * 238 + (drsActive ? 24 : 0) + (ersMode === 'OVERTAKE' && car.ers > 0.05 ? 14 : 0)
    );

    return {
      ...car,
      totalProgress: nextProg,
      lap,
      lapStartTime,
      lastLapTime,
      bestLapTime,
      speedKmh: Math.min(352, Math.max(85, estKmh)),
      drsActive,
      paceMode,
      ersMode,
      boxThisLap,
      frontWingDamage,
      nextCompound,
      tireWear: nextWear,
      tireAge,
      tireTemp: nextTemp,
      ers: nextErs,
      fuel: nextFuel,
      laneOffset,
      finished,
      finishTime,
    };
  });

  // Re-rank cars cleanly
  const ranked = [...updatedCars].sort((a, b) => {
    if (a.retired && !b.retired) return 1;
    if (!a.retired && b.retired) return -1;
    if (a.finished && b.finished) return (a.finishTime || 0) - (b.finishTime || 0);
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });

  const leaderProg = ranked[0]?.totalProgress || 0;
  const carsWithPositions = updatedCars.map((car) => {
    const newPos = ranked.findIndex((r) => r.id === car.id) + 1;
    const gapToLeaderSec = Math.max(0, (leaderProg - car.totalProgress) * circuit.baseLapSec);
    return {
      ...car,
      position: newPos,
      gapToLeaderSec,
    };
  });

  const currentLap = Math.min(circuit.laps, ranked[0]?.lap || 1);
  const allFinished = ranked[0]?.finished && nextRaceTime - (ranked[0]?.finishTime || nextRaceTime) > 1.5;

  if (allFinished) {
    // Award championship points
    const results = ranked.map((c, idx) => {
      const basePts = idx < POINTS_TABLE.length ? POINTS_TABLE[idx] : 0;
      const flBonus = fastestLap.driverCode === c.code && idx < 10 ? 1 : 0;
      return { ...c, position: idx + 1, pointsEarned: basePts + flBonus };
    });

    return {
      ...prevState,
      status: 'FINISHED',
      trackStatus: 'CHECKERED',
      raceTime: nextRaceTime,
      currentLap: circuit.laps,
      weather,
      forecast,
      trackWetness,
      fastestLap,
      cars: results,
      events: pushEvent(events, {
        lap: circuit.laps,
        type: 'CHECKERED',
        title: `CHECKERED FLAG — ${results[0].name.toUpperCase()} WINS!`,
        message: `${results[0].teamName} takes P1 at ${circuit.name}!`,
      }),
      radioFeed,
    };
  }

  return {
    ...prevState,
    raceTime: nextRaceTime,
    currentLap,
    weather,
    forecast,
    trackWetness,
    scTimer,
    trackStatus,
    fastestLap,
    cars: carsWithPositions,
    events,
    radioFeed,
  };
}
