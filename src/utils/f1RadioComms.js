import { formatGap } from './f1ManagerEngine';

const ENGINEER_NAMES = {
  tan: 'Gianpiero Lambiase',
  ant: 'Hannah Schmitz',
  nor: 'Will Joseph',
  pia: 'Tom Stallard',
  lec: 'Bryan Bozzi',
  ham: 'Riccardo Adami',
  ver: 'G. Lambiase',
  law: 'Hugh Bird',
  rus: 'Marcus Dudley',
  alo: 'Andrew Vizard',
  str: 'Ben Michell',
  sai: 'Gaetan Jego',
  alb: 'James Urwin',
};

export function getEngineerName(driverId, fallbackIdx) {
  if (ENGINEER_NAMES[driverId]) return ENGINEER_NAMES[driverId];
  return fallbackIdx === 0 ? 'Gianpiero Lambiase' : 'Hannah Schmitz';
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
  // Tanmay (Max Verstappen-style crisp, punchy MALE voice)
  DRIVER_1: {
    pitch: 0.96,
    rate: 1.14,
    chirp: 1480,
    preferNames: ['ryan', 'mark', 'guy', 'liam', 'christopher', 'daniel', 'david'],
    gender: 'male',
  },
  // Tanmay's Engineer (Gianpiero Lambiase - calm British/European MALE voice)
  ENG_1: {
    pitch: 0.82,
    rate: 1.00,
    chirp: 1120,
    preferNames: ['george', 'google uk english male', 'daniel', 'david', 'mark', 'arthur', 'oliver'],
    gender: 'male',
  },
  // Antara (Female driver)
  DRIVER_2: {
    pitch: 1.16,
    rate: 1.10,
    chirp: 1620,
    preferNames: ['sonia', 'aria', 'jenny', 'google uk english female', 'google us english', 'samantha', 'zira'],
    gender: 'female',
  },
  // Antara's Engineer (Hannah Schmitz - composed female race engineer)
  ENG_2: {
    pitch: 0.98,
    rate: 1.02,
    chirp: 980,
    preferNames: ['libby', 'hazel', 'zira', 'susan', 'victoria', 'google us english', 'jenny'],
    gender: 'female',
  },
  PRINCIPAL: {
    pitch: 0.92,
    rate: 1.05,
    chirp: 1280,
    preferNames: ['david', 'mark', 'daniel', 'george'],
    gender: 'male',
  },
};

const FEMALE_VOICE_HINTS = [
  'zira',
  'hazel',
  'sonia',
  'libby',
  'aria',
  'jenny',
  'samantha',
  'victoria',
  'susan',
  'female',
  'google us english',
  'natasha',
  'clara',
  'ava',
  'emma',
  'heera',
];

const MALE_VOICE_HINTS = [
  'david',
  'mark',
  'george',
  'ryan',
  'guy',
  'liam',
  'christopher',
  'daniel',
  'arthur',
  'oliver',
  'ravi',
  'prabhat',
  'male',
];

let cachedVoices = [];
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    cachedVoices = window.speechSynthesis.getVoices() || [];
  };
  loadVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

export function unlockRadioAudio() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    cachedVoices = window.speechSynthesis.getVoices() || cachedVoices;
    window.speechSynthesis.resume();
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    window.speechSynthesis.speak(silent);
  } catch {
    // ignore
  }
}

function isFemaleVoice(v) {
  const n = v.name.toLowerCase();
  if (n.includes('female')) return true;
  if (MALE_VOICE_HINTS.some((m) => n.includes(m)) && !n.includes('female')) return false;
  return FEMALE_VOICE_HINTS.some((h) => n.includes(h));
}

function pickVoiceForRole(role, usedVoiceNames = new Set()) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = (window.speechSynthesis.getVoices() || []).length
    ? window.speechSynthesis.getVoices()
    : cachedVoices;
  if (!voices.length) return null;

  const enVoices = voices.filter((v) => /^en/i.test(v.lang));
  const pool = enVoices.length ? enVoices : voices;
  const profile = VOICE_PROFILES[role] || VOICE_PROFILES.ENG_1;

  // Enforce strict gender separation BEFORE matching preferred names
  const genderPool = pool.filter((v) =>
    profile.gender === 'female' ? isFemaleVoice(v) : !isFemaleVoice(v)
  );
  const candidates = genderPool.length ? genderPool : pool;

  for (const kw of profile.preferNames) {
    const match = candidates.find(
      (v) => v.name.toLowerCase().includes(kw) && !usedVoiceNames.has(v.name)
    );
    if (match) return match;
  }

  for (const kw of profile.preferNames) {
    const match = candidates.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }

  return candidates.find((v) => !usedVoiceNames.has(v.name)) || candidates[0];
}

const speechQueue = [];
let isSpeakingQueue = false;

function processSpeechQueue() {
  if (isSpeakingQueue || !speechQueue.length) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    speechQueue.length = 0;
    return;
  }
  const next = speechQueue.shift();
  isSpeakingQueue = true;

  const profile = VOICE_PROFILES[next.role] || VOICE_PROFILES.ENG_1;
  playRadioSquelch(true, profile.chirp);

  try {
    window.speechSynthesis.resume();
    const utter = new SpeechSynthesisUtterance(next.text);
    const used = new Set();
    if (next.role === 'ENG_1') {
      const d1 = pickVoiceForRole('DRIVER_1');
      if (d1) used.add(d1.name);
    } else if (next.role === 'ENG_2') {
      const d2 = pickVoiceForRole('DRIVER_2');
      if (d2) used.add(d2.name);
    }
    const chosenVoice = pickVoiceForRole(next.role, used);
    if (chosenVoice) utter.voice = chosenVoice;
    utter.pitch = profile.pitch;
    utter.rate = profile.rate;
    utter.volume = 0.94;

    const done = () => {
      isSpeakingQueue = false;
      processSpeechQueue();
    };
    utter.onend = done;
    utter.onerror = done;
    // Safety timeout in case Chrome drops onend
    setTimeout(() => {
      if (isSpeakingQueue) done();
    }, 4500);

    window.speechSynthesis.speak(utter);
  } catch {
    isSpeakingQueue = false;
    processSpeechQueue();
  }
}

export function clearRadioQueue() {
  speechQueue.length = 0;
  isSpeakingQueue = false;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function resolveVoiceRole(role, speaker = '') {
  const s = (speaker || '').toUpperCase();
  if (s.includes('HANNAH') || s.includes('(E2)') || s.includes('ENG 2')) return 'ENG_2';
  if (s.includes('ANT') || s.includes('ANTARA') || s.includes('(D2)')) return 'DRIVER_2';
  if (s.includes('LAMBIASE') || s.includes('(E1)') || s.includes('ENG 1') || s.includes('ENGINEER')) return 'ENG_1';
  if (s.includes('TAN') || s.includes('TANMAY') || s.includes('(D1)')) return 'DRIVER_1';
  return role || 'ENG_1';
}

export function speakRadioMessage({ text, role = 'ENG_1', speaker = '', audioEnabled = true, queue = true }) {
  if (!audioEnabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const resolvedRole = resolveVoiceRole(role, speaker);
  if (!queue) {
    clearRadioQueue();
  } else if (speechQueue.length >= 1) {
    // Drop stale older queued comms so audio never lags behind the live lap
    speechQueue.splice(0, speechQueue.length);
  }
  speechQueue.push({ text, role: resolvedRole });
  processSpeechQueue();
}

/**
 * Generates a realistic 2-way Driver <-> Race Engineer radio exchange during live racing.
 */
export async function generateDriverEngineerBanter({ raceState, car, carIdx }) {
  if (!car) return null;
  const driverRole = carIdx === 0 ? 'DRIVER_1' : 'DRIVER_2';
  const engRole = carIdx === 0 ? 'ENG_1' : 'ENG_2';
  const engName = getEngineerName(car.id, carIdx);
  const wearPct = Math.round((1 - car.tireWear) * 100);
  const gapTxt = car.position === 1 ? 'leading the race' : `P${car.position} (${formatGap(car.gapToLeaderSec)})`;

  let driverLine = `Grip on these ${car.compound}s feels ${wearPct > 60 ? 'strong' : 'starting to drop'} — how's our pace?`;
  let engLine = `Copy ${car.code}, you're ${gapTxt} with ${wearPct}% tire life. Keep hitting your apexes.`;

  try {
    const prompt = `Write a short 2-line F1 team radio exchange at ${raceState.circuit?.name} (Lap ${raceState.currentLap}/${raceState.totalLaps}). Driver ${car.code} (${gapTxt}, ${car.compound} ${wearPct}% life) speaks 1 short sentence (max 12 words), then Race Engineer ${engName} replies 1 short sentence (max 14 words). Format strictly as:\nDRIVER: ...\nENGINEER: ...`;
    const res = await fetch('/api/nvidia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 110,
        temperature: 0.72,
        chat_template_kwargs: { enable_thinking: false },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content?.trim() || '';
      const dMatch = raw.match(/DRIVER:\s*(.+)/i);
      const eMatch = raw.match(/ENGINEER:\s*(.+)/i);
      if (dMatch?.[1]) driverLine = dMatch[1].trim().replace(/^["']|["']$/g, '');
      if (eMatch?.[1]) engLine = eMatch[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch {
    // Use fallback lines
  }

  return [
    { id: `banter-d-${Date.now()}`, lap: raceState.currentLap, driver: `${car.code} (D${carIdx + 1})`, role: driverRole, message: driverLine },
    { id: `banter-e-${Date.now() + 1}`, lap: raceState.currentLap, driver: `${engName} (E${carIdx + 1})`, role: engRole, message: engLine },
  ];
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
