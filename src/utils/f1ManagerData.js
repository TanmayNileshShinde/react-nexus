// 2026 Formula 1 Grid, Circuits, Compounds & R&D Upgrade Data

export const TIRE_COMPOUNDS = {
  SOFT: {
    id: 'SOFT',
    short: 'S',
    label: 'Soft',
    color: '#ef4444',
    textColor: '#ffffff',
    grip: 1.045,       // pace multiplier (higher = faster)
    degPerLap: 0.048,  // wear per lap baseline
    idealTemp: 102,
    wetPenalty: 0.45,
  },
  MEDIUM: {
    id: 'MEDIUM',
    short: 'M',
    label: 'Medium',
    color: '#eab308',
    textColor: '#111827',
    grip: 1.018,
    degPerLap: 0.029,
    idealTemp: 96,
    wetPenalty: 0.48,
  },
  HARD: {
    id: 'HARD',
    short: 'H',
    label: 'Hard',
    color: '#f1f5f9',
    textColor: '#0f172a',
    grip: 0.994,
    degPerLap: 0.017,
    idealTemp: 90,
    wetPenalty: 0.52,
  },
  INTER: {
    id: 'INTER',
    short: 'I',
    label: 'Inter',
    color: '#22c55e',
    textColor: '#052e16',
    grip: 0.955,
    degPerLap: 0.026,
    idealTemp: 82,
    wetPenalty: 0.06,
  },
  WET: {
    id: 'WET',
    short: 'W',
    label: 'Full Wet',
    color: '#3b82f6',
    textColor: '#ffffff',
    grip: 0.915,
    degPerLap: 0.022,
    idealTemp: 75,
    wetPenalty: 0.0,
  },
};

export const PACE_MODES = {
  CONSERVE: { id: 'CONSERVE', label: 'Conserve', paceMult: 0.968, degMult: 0.65, fuelMult: 0.78, tempDelta: -6 },
  STANDARD: { id: 'STANDARD', label: 'Standard', paceMult: 1.0, degMult: 1.0, fuelMult: 1.0, tempDelta: 0 },
  PUSH: { id: 'PUSH', label: 'Push', paceMult: 1.024, degMult: 1.38, fuelMult: 1.18, tempDelta: +7 },
  ATTACK: { id: 'ATTACK', label: 'Attack', paceMult: 1.042, degMult: 1.82, fuelMult: 1.36, tempDelta: +14 },
};

export const ERS_MODES = {
  HARVEST: { id: 'HARVEST', label: 'Harvest', deltaPerLap: +0.26, paceBoost: -0.012 },
  BALANCED: { id: 'BALANCED', label: 'Balanced', deltaPerLap: +0.02, paceBoost: 0.0 },
  DEPLOY: { id: 'DEPLOY', label: 'Deploy', deltaPerLap: -0.22, paceBoost: +0.018 },
  OVERTAKE: { id: 'OVERTAKE', label: 'Override', deltaPerLap: -0.44, paceBoost: +0.036 },
};

export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export const F1_2026_TEAMS = [
  {
    id: 'mclaren',
    name: 'McLaren Formula 1',
    short: 'MCL',
    primary: '#FF8000',
    secondary: '#141416',
    accent: '#47C7FC',
    puName: 'Mercedes-AMG 26',
    budget: 145,
    carRating: { pu: 93, aero: 95, chassis: 94, pitCrew: 92 },
    drivers: [
      { id: 'nor', code: 'NOR', number: 4, name: 'Lando Norris', pace: 94, consistency: 91, tyreMgmt: 91, wetSkill: 92, aggression: 87 },
      { id: 'pia', code: 'PIA', number: 81, name: 'Oscar Piastri', pace: 92, consistency: 93, tyreMgmt: 90, wetSkill: 88, aggression: 89 },
    ],
  },
  {
    id: 'ferrari',
    name: 'Scuderia Ferrari HP',
    short: 'FER',
    primary: '#E8002D',
    secondary: '#191314',
    accent: '#FFF200',
    puName: 'Ferrari 067/26',
    budget: 148,
    carRating: { pu: 94, aero: 93, chassis: 92, pitCrew: 90 },
    drivers: [
      { id: 'lec', code: 'LEC', number: 16, name: 'Charles Leclerc', pace: 95, consistency: 90, tyreMgmt: 89, wetSkill: 90, aggression: 92 },
      { id: 'ham', code: 'HAM', number: 44, name: 'Lewis Hamilton', pace: 93, consistency: 94, tyreMgmt: 95, wetSkill: 96, aggression: 88 },
    ],
  },
  {
    id: 'redbull',
    name: 'Oracle Red Bull Racing',
    short: 'RBR',
    primary: '#1E41FF',
    secondary: '#0B1228',
    accent: '#FCD700',
    puName: 'Red Bull Ford 26',
    budget: 142,
    carRating: { pu: 91, aero: 94, chassis: 93, pitCrew: 96 },
    drivers: [
      { id: 'ver', code: 'VER', number: 1, name: 'Max Verstappen', pace: 97, consistency: 96, tyreMgmt: 94, wetSkill: 97, aggression: 95 },
      { id: 'law', code: 'LAW', number: 30, name: 'Liam Lawson', pace: 86, consistency: 84, tyreMgmt: 83, wetSkill: 85, aggression: 88 },
    ],
  },
  {
    id: 'mercedes',
    name: 'Mercedes-AMG Petronas',
    short: 'MER',
    primary: '#27F4D2',
    secondary: '#111618',
    accent: '#E2E8F0',
    puName: 'Mercedes-AMG 26',
    budget: 144,
    carRating: { pu: 94, aero: 90, chassis: 91, pitCrew: 91 },
    drivers: [
      { id: 'rus', code: 'RUS', number: 63, name: 'George Russell', pace: 92, consistency: 91, tyreMgmt: 89, wetSkill: 90, aggression: 86 },
      { id: 'ant', code: 'ANT', number: 12, name: 'Kimi Antonelli', pace: 88, consistency: 82, tyreMgmt: 83, wetSkill: 87, aggression: 90 },
    ],
  },
  {
    id: 'aston',
    name: 'Aston Martin Aramco',
    short: 'AMR',
    primary: '#229971',
    secondary: '#0A221B',
    accent: '#CEDC00',
    puName: 'Honda RA626H',
    budget: 136,
    carRating: { pu: 90, aero: 89, chassis: 88, pitCrew: 87 },
    drivers: [
      { id: 'alo', code: 'ALO', number: 14, name: 'Fernando Alonso', pace: 90, consistency: 95, tyreMgmt: 95, wetSkill: 94, aggression: 92 },
      { id: 'str', code: 'STR', number: 18, name: 'Lance Stroll', pace: 82, consistency: 80, tyreMgmt: 82, wetSkill: 86, aggression: 83 },
    ],
  },
  {
    id: 'williams',
    name: 'Atlassian Williams',
    short: 'WIL',
    primary: '#1868DB',
    secondary: '#091B3A',
    accent: '#FF8000',
    puName: 'Mercedes-AMG 26',
    budget: 122,
    carRating: { pu: 92, aero: 85, chassis: 86, pitCrew: 86 },
    drivers: [
      { id: 'sai', code: 'SAI', number: 55, name: 'Carlos Sainz', pace: 90, consistency: 92, tyreMgmt: 91, wetSkill: 89, aggression: 86 },
      { id: 'alb', code: 'ALB', number: 23, name: 'Alex Albon', pace: 88, consistency: 88, tyreMgmt: 89, wetSkill: 87, aggression: 84 },
    ],
  },
  {
    id: 'alpine',
    name: 'BWT Alpine F1 Team',
    short: 'ALP',
    primary: '#FF66C4',
    secondary: '#121F3B',
    accent: '#0093CC',
    puName: 'Mercedes-AMG 26',
    budget: 120,
    carRating: { pu: 91, aero: 84, chassis: 84, pitCrew: 85 },
    drivers: [
      { id: 'gas', code: 'GAS', number: 10, name: 'Pierre Gasly', pace: 88, consistency: 88, tyreMgmt: 87, wetSkill: 88, aggression: 86 },
      { id: 'doo', code: 'DOO', number: 7, name: 'Jack Doohan', pace: 83, consistency: 81, tyreMgmt: 82, wetSkill: 82, aggression: 84 },
    ],
  },
  {
    id: 'haas',
    name: 'MoneyGram Haas F1',
    short: 'HAA',
    primary: '#E6002B',
    secondary: '#1D1D1F',
    accent: '#F8FAFC',
    puName: 'Ferrari 067/26',
    budget: 112,
    carRating: { pu: 91, aero: 83, chassis: 83, pitCrew: 83 },
    drivers: [
      { id: 'oco', code: 'OCO', number: 31, name: 'Esteban Ocon', pace: 86, consistency: 87, tyreMgmt: 87, wetSkill: 89, aggression: 88 },
      { id: 'bea', code: 'BEA', number: 87, name: 'Oliver Bearman', pace: 85, consistency: 83, tyreMgmt: 83, wetSkill: 85, aggression: 87 },
    ],
  },
  {
    id: 'rb',
    name: 'Visa Cash App RB',
    short: 'VCARB',
    primary: '#4E7CFF',
    secondary: '#121B3A',
    accent: '#FFFFFF',
    puName: 'Red Bull Ford 26',
    budget: 115,
    carRating: { pu: 89, aero: 84, chassis: 84, pitCrew: 85 },
    drivers: [
      { id: 'tsu', code: 'TSU', number: 22, name: 'Yuki Tsunoda', pace: 87, consistency: 85, tyreMgmt: 84, wetSkill: 86, aggression: 89 },
      { id: 'had', code: 'HAD', number: 6, name: 'Isack Hadjar', pace: 84, consistency: 82, tyreMgmt: 82, wetSkill: 84, aggression: 88 },
    ],
  },
  {
    id: 'audi',
    name: 'Audi F1 Factory Team',
    short: 'AUD',
    primary: '#F50537',
    secondary: '#19191B',
    accent: '#B4B4B8',
    puName: 'Audi 26 Hybrid',
    budget: 132,
    carRating: { pu: 85, aero: 84, chassis: 85, pitCrew: 84 },
    drivers: [
      { id: 'hul', code: 'HUL', number: 27, name: 'Nico Hulkenberg', pace: 87, consistency: 89, tyreMgmt: 88, wetSkill: 89, aggression: 84 },
      { id: 'bor', code: 'BOR', number: 5, name: 'Gabriel Bortoleto', pace: 85, consistency: 84, tyreMgmt: 84, wetSkill: 84, aggression: 85 },
    ],
  },
  {
    id: 'cadillac',
    name: 'Cadillac F1 Team',
    short: 'CAD',
    primary: '#D4AF37',
    secondary: '#121417',
    accent: '#E2E8F0',
    puName: 'Ferrari / GM 26',
    budget: 118,
    carRating: { pu: 86, aero: 81, chassis: 82, pitCrew: 82 },
    drivers: [
      { id: 'bot', code: 'BOT', number: 77, name: 'Valtteri Bottas', pace: 86, consistency: 90, tyreMgmt: 88, wetSkill: 86, aggression: 79 },
      { id: 'per', code: 'PER', number: 11, name: 'Sergio Perez', pace: 85, consistency: 85, tyreMgmt: 91, wetSkill: 86, aggression: 84 },
    ],
  },
];

import { F1_ALL_CIRCUITS } from './f1AllCircuits';

// Complete list of all 78 Formula One World Championship circuits (1950–2026)
export const F1_CIRCUITS = F1_ALL_CIRCUITS;

export const UPGRADE_MODULES = [
  { id: 'pu', name: '2026 Power Unit (50/50 Hybrid)', desc: '+Straight-line speed & faster ERS harvesting', cost: 18, max: 100 },
  { id: 'aero', name: 'Active Aero Package', desc: '+Cornering & DRS/Override efficiency', cost: 16, max: 100 },
  { id: 'chassis', name: 'Lightweight Chassis', desc: '-Tire degradation & +wet weather stability', cost: 15, max: 100 },
  { id: 'pitCrew', name: 'Pit Wall & Crew Ops', desc: '-0.12s average pit stop duration & fewer errors', cost: 10, max: 100 },
];
