import { formatGap } from './f1ManagerEngine';

const ENGINEER_NAMES = {
  nor: 'Will Joseph',
  pia: 'Tom Stallard',
  lec: 'Bryan Bozzi',
  ham: 'Riccardo Adami',
  ver: 'G. Lambiase',
  law: 'Hugh Bird',
  rus: 'Marcus Dudley',
  ant: 'Peter Bonnington',
  alo: 'Andrew Vizard',
  str: 'Ben Michell',
  sai: 'Gaetan Jego',
  alb: 'James Urwin',
};

export function getEngineerName(driverId, fallbackIdx) {
  return ENGINEER_NAMES[driverId] || `Race Eng ${fallbackIdx + 1}`;
}

export const RADIO_CHANNELS = [
  { id: 'd1', group: 'INDIVIDUAL', short: 'D1', role: 'DRIVER_1' },
  { id: 'e1', group: 'INDIVIDUAL', short: 'E1', role: 'ENG_1' },
  { id: 'd2', group: 'INDIVIDUAL', short: 'D2', role: 'DRIVER_2' },
  { id: 'e2', group: 'INDIVIDUAL', short: 'E2', role: 'ENG_2' },
  { id: 'pair1', group: 'PAIR', short: 'CAR 1 PAIR', label: 'Car 1 (Driver + Eng)' },
  { id: 'pair2', group: 'PAIR', short: 'CAR 2 PAIR', label: 'Car 2 (Driver + Eng)' },
  { id: 'drivers', group: 'PAIR', short: '2x DRIVERS', label: 'Both Drivers' },
  { id: 'engineers', group: 'PAIR', short: '2x ENG', label: 'Both Engineers' },
  { id: 'all', group: 'PAIR', short: 'ALL 4', label: 'Full Pit Wall (All 4)' },
];

export function playRadioSquelch(audioEnabled, freq = 1350) {
  if (!audioEnabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    setTimeout(() => ctx.close().catch(() => {}), 220);
  } catch {
    // ignore WebAudio errors
  }
}

const VOICE_PROFILES = {
  DRIVER_1: { pitch: 1.08, rate: 1.12, chirp: 1480 },
  ENG_1: { pitch: 0.9, rate: 1.04, chirp: 1120 },
  DRIVER_2: { pitch: 1.16, rate: 1.1, chirp: 1620 },
  ENG_2: { pitch: 0.84, rate: 1.02, chirp: 980 },
  PRINCIPAL: { pitch: 0.95, rate: 1.05, chirp: 1280 },
};

export function speakRadioMessage({ text, role = 'ENG_1', audioEnabled = true, queue = true }) {
  const profile = VOICE_PROFILES[role] || VOICE_PROFILES.ENG_1;
  playRadioSquelch(audioEnabled, profile.chirp);

  if (!audioEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    if (!queue) window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.pitch = profile.pitch;
    utter.rate = profile.rate;
    utter.volume = 0.88;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speechSynthesis errors
  }
}

export function getChannelTargets(channelId) {
  switch (channelId) {
    case 'd1': return { d1: true, e1: false, d2: false, e2: false };
    case 'e1': return { d1: false, e1: true, d2: false, e2: false };
    case 'd2': return { d1: false, e1: false, d2: true, e2: false };
    case 'e2': return { d1: false, e1: false, d2: false, e2: true };
    case 'pair1': return { d1: true, e1: true, d2: false, e2: false };
    case 'pair2': return { d1: false, e1: false, d2: true, e2: true };
    case 'drivers': return { d1: true, e1: false, d2: true, e2: false };
    case 'engineers': return { d1: false, e1: true, d2: false, e2: true };
    case 'all':
    default:
      return { d1: true, e1: true, d2: true, e2: true };
  }
}

export function processPrincipalCommand({ text, channelId, raceState }) {
  const playerCars = raceState.cars.filter((c) => c.isPlayer);
  const c1 = playerCars[0];
  const c2 = playerCars[1];
  const targets = getChannelTargets(channelId);
  const lower = text.toLowerCase();

  const carPatches = {};
  const replies = [];

  const applyToCar = (car, patch) => {
    if (!car) return;
    carPatches[car.id] = { ...(carPatches[car.id] || {}), ...patch };
  };

  const wantBox = /\bbox\b|pit now|pit this|come in/.test(lower);
  const wantPush = /\bpush\b|attack|hammer|full send|faster/.test(lower);
  const wantConserve = /\bconserve\b|save|manage|lift|cool/.test(lower);
  const wantOverride = /\bers\b|override|deploy|overtake/.test(lower);
  const wantHarvest = /\bharvest\b|charge|recharge/.test(lower);
  const wantStatus = /\bgap\b|weather|status|tire|tyre|report|check/.test(lower);
  const wantSwap = /\bswap\b|let .* pass|team order/.test(lower);

  const buildCarPatch = (car) => {
    if (!car) return;
    if (wantBox) applyToCar(car, { boxThisLap: true });
    if (wantPush) applyToCar(car, { paceMode: lower.includes('attack') ? 'ATTACK' : 'PUSH' });
    if (wantConserve) applyToCar(car, { paceMode: 'CONSERVE' });
    if (wantOverride) applyToCar(car, { ersMode: 'OVERTAKE' });
    if (wantHarvest) applyToCar(car, { ersMode: 'HARVEST' });
  };

  if (targets.d1 || targets.e1) buildCarPatch(c1);
  if (targets.d2 || targets.e2) buildCarPatch(c2);

  // Build authentic replies per targeted persona
  const makeReply = (role, speaker, car, isEngineer) => {
    const wearPct = car ? Math.round((1 - car.tireWear) * 100) : 100;
    const gapTxt = car?.position === 1 ? 'P1 leading' : `P${car?.position} (${formatGap(car?.gapToLeaderSec || 0)})`;

    if (wantBox && car) {
      return {
        role,
        speaker,
        message: isEngineer
          ? `Copy Boss, box ${car.code} confirmed for this lap! Pit crew is out with ${car.nextCompound}s.`
          : `Copy that, boxing this lap!`,
      };
    }
    if (wantPush && car) {
      return {
        role,
        speaker,
        message: isEngineer
          ? `Mode Push on ${car.code}. Battery at ${Math.round(car.ers * 100)}%, watch rear tire temps.`
          : `Understood, pushing flat out now!`,
      };
    }
    if (wantConserve && car) {
      return {
        role,
        speaker,
        message: isEngineer
          ? `Copy, switching ${car.code} to Conserve. Tires at ${wearPct}% life.`
          : `Copy, managing tires and lift-and-coast into Turn 1.`,
      };
    }
    if (wantOverride && car) {
      return {
        role,
        speaker,
        message: isEngineer
          ? `Override ERS armed for ${car.code} (${Math.round(car.ers * 100)}% SoC).`
          : `Deploying Override, let's get them!`,
      };
    }
    if (wantSwap && car) {
      return {
        role,
        speaker,
        message: isEngineer
          ? `Team orders acknowledged for ${car.code}. Coordinating gap now.`
          : `Copy team orders, I'll let them through on the straight.`,
      };
    }
    if (wantStatus && car) {
      return {
        role,
        speaker,
        message: isEngineer
          ? `${car.code} is ${gapTxt}. ${car.compound}s at ${wearPct}%, track ${Math.round(raceState.trackWetness * 100)}% wet (${raceState.weather.replace('_', ' ')}).`
          : `Grip feels ${wearPct > 55 ? 'solid' : 'a bit sketchy now'}, currently ${gapTxt}.`,
      };
    }
    return {
      role,
      speaker,
      message: isEngineer
        ? `Loud and clear, Boss. Telemetry nominal on ${car?.code || 'car'}.`
        : `Copy that, loud and clear!`,
    };
  };

  const targetedCount = [targets.d1 && c1, targets.e1 && c1, targets.d2 && c2, targets.e2 && c2].filter(Boolean).length;

  if (targetedCount <= 1) {
    if (targets.d1 && c1) replies.push(makeReply('DRIVER_1', `${c1.code} (D1)`, c1, false));
    if (targets.e1 && c1) replies.push(makeReply('ENG_1', `${getEngineerName(c1.id, 0)} (E1)`, c1, true));
    if (targets.d2 && c2) replies.push(makeReply('DRIVER_2', `${c2.code} (D2)`, c2, false));
    if (targets.e2 && c2) replies.push(makeReply('ENG_2', `${getEngineerName(c2.id, 1)} (E2)`, c2, true));
  } else if (channelId === 'pair1' && c1) {
    replies.push(makeReply('ENG_1', `CAR 1 (${c1.code} + ${getEngineerName(c1.id, 0)})`, c1, true));
  } else if (channelId === 'pair2' && c2) {
    replies.push(makeReply('ENG_2', `CAR 2 (${c2.code} + ${getEngineerName(c2.id, 1)})`, c2, true));
  } else {
    // Unified team/group confirmation (1 clean card instead of 2–4 duplicate cards)
    const r1 = c1 ? makeReply('ENG_1', c1.code, c1, channelId !== 'drivers') : null;
    const r2 = c2 ? makeReply('ENG_2', c2.code, c2, channelId !== 'drivers') : null;
    const speakerLabel =
      channelId === 'drivers'
        ? `DRIVERS (${c1?.code || 'D1'} & ${c2?.code || 'D2'})`
        : channelId === 'engineers'
        ? 'RACE ENGINEERS'
        : `PIT WALL (${c1?.code || 'D1'} & ${c2?.code || 'D2'})`;
    const combinedMsg =
      wantBox
        ? `Copy Boss — boxing ${c1?.code || 'Car 1'} & ${c2?.code || 'Car 2'} this lap.`
        : wantPush
        ? `Copy — both ${c1?.code || 'Car 1'} & ${c2?.code || 'Car 2'} pushing flat out now!`
        : wantConserve
        ? `Copy — both ${c1?.code || 'Car 1'} & ${c2?.code || 'Car 2'} switching to Conserve.`
        : wantStatus && r1 && r2
        ? `${r1.message} | ${r2.message}`
        : r1?.message || r2?.message || 'Loud and clear, Boss!';
    replies.push({
      role: 'ENG_1',
      speaker: speakerLabel,
      message: combinedMsg,
    });
  }

  return { carPatches, replies };
}

/**
 * Live NVIDIA Nemotron LLM Pit-Wall Radio Responder.
 * Calls /api/nvidia (dev proxy or Vercel serverless function) and falls back cleanly.
 */
export async function askNvidiaPitWall({ text, channelId, raceState, fallbackReplies = [] }) {
  const playerCars = raceState.cars.filter((c) => c.isPlayer);
  const c1 = playerCars[0];
  const c2 = playerCars[1];
  const fmtCar = (c, idx) =>
    c
      ? `${c.code} (P${c.position}, ${c.compound} ${Math.round((1 - c.tireWear) * 100)}% life, ERS ${Math.round(c.ers * 100)}%, mode ${c.paceMode}, Eng: ${getEngineerName(c.id, idx)})`
      : '';

  const speaker = fallbackReplies[0]?.speaker || 'PIT WALL';
  const role = fallbackReplies[0]?.role || 'ENG_1';
  const isDriverOnly = channelId === 'd1' || channelId === 'd2' || channelId === 'drivers';

  const systemPrompt = [
    `You are ${speaker} in an F1 2026 live race at ${raceState.circuit?.name || 'Grand Prix'} (Lap ${raceState.currentLap}/${raceState.totalLaps}, ${raceState.weather}, ${Math.round((raceState.trackWetness || 0) * 100)}% wet, flag: ${raceState.trackStatus}).`,
    `Live telemetry: ${fmtCar(c1, 0)}${c2 ? ' | ' + fmtCar(c2, 1) : ''}.`,
    isDriverOnly
      ? 'Respond in-character as an F1 driver over team radio in 1 punchy, realistic sentence (max 18 words). No markdown, no quotes.'
      : 'Respond in-character as an F1 race engineer / pit wall in 1 crisp, realistic sentence (max 20 words) referencing real numbers if helpful. No markdown, no quotes.',
  ].join(' ');

  try {
    const res = await fetch('/api/nvidia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text },
        ],
        max_tokens: 120,
        temperature: 0.65,
        chat_template_kwargs: { enable_thinking: false },
      }),
    });
    if (!res.ok) return fallbackReplies;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) return fallbackReplies;
    return [{ role, speaker, message: content.replace(/^["']|["']$/g, '') }];
  } catch {
    return fallbackReplies;
  }
}

/**
 * Proactive Interactive Driver/Engineer Callout powered by NVIDIA Nemotron.
 * Returns { id, carId, speaker, role, message, choices: [{ label, patch, reply }] } or null.
 */
export async function generateInteractiveDriverCall({ raceState, situation, car, carIdx }) {
  if (!car) return null;
  const engName = getEngineerName(car.id, carIdx);
  const wearPct = Math.round((1 - car.tireWear) * 100);
  const wetPct = Math.round((raceState.trackWetness || 0) * 100);

  let fallbackMsg = '';
  let speaker = `${car.code} (D${carIdx + 1})`;
  let role = carIdx === 0 ? 'DRIVER_1' : 'DRIVER_2';
  let choices = [];

  if (situation === 'WET_SLICKS') {
    speaker = `${car.code} (D${carIdx + 1})`;
    fallbackMsg = `Track is ${wetPct}% wet and slicks have zero grip — should I box for Intermediates now?`;
    choices = [
      { label: 'BOX FOR INTERS', patch: { boxThisLap: true, nextCompound: 'INTER' }, reply: `Copy, boxing ${car.code} for Inters this lap!` },
      { label: 'STAY OUT', patch: { paceMode: 'CONSERVE' }, reply: `Understood, staying out on ${car.compound}s and managing.` },
    ];
  } else if (situation === 'TIRE_CLIFF') {
    speaker = `${car.code} (D${carIdx + 1})`;
    fallbackMsg = `Rear ${car.compound}s are down to ${wearPct}% — losing pace fast. Box this lap?`;
    const nextComp = raceState.totalLaps - raceState.currentLap <= 7 ? 'SOFT' : 'HARD';
    choices = [
      { label: `BOX (${nextComp})`, patch: { boxThisLap: true, nextCompound: nextComp }, reply: `Copy, coming in for fresh ${nextComp}s!` },
      { label: 'HOLD & CONSERVE', patch: { paceMode: 'CONSERVE' }, reply: `Copy, lifting and coasting to extend this stint.` },
    ];
  } else if (situation === 'SAFETY_CAR') {
    speaker = `${engName} (E${carIdx + 1})`;
    role = carIdx === 0 ? 'ENG_1' : 'ENG_2';
    fallbackMsg = `Safety Car deployed! Cheap pit window open for ${car.code} (P${car.position}, ${wearPct}% tires).`;
    choices = [
      { label: 'PIT UNDER SC', patch: { boxThisLap: true, nextCompound: 'MEDIUM' }, reply: `Boxing ${car.code} under Safety Car — crew ready!` },
      { label: 'STAY OUT (TRACK POS)', patch: {}, reply: `Holding track position with ${car.code}.` },
    ];
  } else {
    speaker = `${car.code} (D${carIdx + 1})`;
    fallbackMsg = `Right on the gearbox ahead in P${car.position} with ${Math.round(car.ers * 100)}% ERS — green light to attack?`;
    choices = [
      { label: 'ATTACK + ERS', patch: { paceMode: 'ATTACK', ersMode: 'OVERTAKE' }, reply: `Full send! Deploying Override ERS now!` },
      { label: 'SAVE TIRES', patch: { paceMode: 'STANDARD', ersMode: 'BALANCED' }, reply: `Copy, settling into rhythm and saving battery.` },
    ];
  }

  let message = fallbackMsg;
  try {
    const prompt = `You are ${speaker} in an F1 race at ${raceState.circuit?.name} (Lap ${raceState.currentLap}/${raceState.totalLaps}, P${car.position}, ${car.compound} ${wearPct}% life, ${wetPct}% wet, situation: ${situation}). Ask your Team Principal ONE urgent, realistic 1-sentence radio question (max 18 words) to decide strategy.`;
    const res = await fetch('/api/nvidia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 90,
        temperature: 0.7,
        chat_template_kwargs: { enable_thinking: false },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const aiText = data?.choices?.[0]?.message?.content?.trim();
      if (aiText) message = aiText.replace(/^["']|["']$/g, '');
    }
  } catch {
    // Use crisp fallbackMsg
  }

  return {
    id: `prompt-${Date.now()}`,
    carId: car.id,
    speaker,
    role,
    message,
    choices,
  };
}
