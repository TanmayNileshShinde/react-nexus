import React, { useState } from 'react';
import {
  Mail,
  TrendingUp,
  Cpu,
  Users,
  Calendar,
  Timer,
  Trophy,
  Flag,
  ChevronRight,
  Radio,
  ShieldCheck,
  Gauge,
  Wrench,
  Sparkles,
} from 'lucide-react';
import { TIRE_COMPOUNDS, UPGRADE_MODULES } from '../../utils/f1ManagerData';
import { formatLapTime } from '../../utils/f1ManagerEngine';
import { getEngineerName, speakRadioMessage } from '../../utils/f1RadioComms';
import F1CarShowroom3D from './F1CarShowroom3D';

function CircuitMiniMap({ points, color = '#ecc846' }) {
  const xs = points.map((p) => p[0]);
  const zs = points.map((p) => p[2]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxZ - minZ);
  const scale = Math.min(134 / w, 66 / h);
  const offsetX = (160 - w * scale) / 2;
  const offsetY = (84 - h * scale) / 2;

  const mapped = points.map((p) => [
    offsetX + (p[0] - minX) * scale,
    offsetY + (p[2] - minZ) * scale,
  ]);
  const d =
    mapped
      .map(([sx, sy], idx) => `${idx === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`)
      .join(' ') + ' Z';
  const [sfX, sfY] = mapped[0] || [80, 42];

  return (
    <svg width="100%" height="78" viewBox="0 0 160 84" fill="none" aria-hidden="true" style={{ display: 'block' }}>
      <path d={d} stroke="rgba(0,0,0,0.65)" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.95" />
      <circle cx={sfX} cy={sfY} r="3" fill="#e10600" stroke="#ffffff" strokeWidth="1" />
    </svg>
  );
}

export function OfficeScreen({
  activeTeam,
  selectedCircuit,
  career,
  onNavigateScreen,
  onStartQualifying,
  onLaunchRace,
}) {
  const [selectedMail, setSelectedMail] = useState(0);
  const inbox = [
    {
      from: 'FIA Race Control',
      subject: `2026 Technical Directive — ${selectedCircuit.name}`,
      body: `Active Aero X/Z-mode zones armed for ${selectedCircuit.name}. Expected rain probability: ${Math.round(selectedCircuit.rainChance * 100)}%. Pit lane delta estimated at ${selectedCircuit.pitLossSec}s.`,
    },
    {
      from: `${getEngineerName(activeTeam.drivers[0].id, 0)} (Lead Eng)`,
      subject: `${activeTeam.short} Simulator Correlation Complete`,
      body: `Telemetry looks promising for ${activeTeam.drivers[0].code} & ${activeTeam.drivers[1].code}. Recommend running Qualifying before locking starting tire compounds.`,
    },
    {
      from: 'Board of Directors',
      subject: `Cost Cap & Podium Target ($${career.budget}M Remaining)`,
      body: `Current team morale is high. Scoring points with both cars at ${selectedCircuit.name} unlocks additional R&D development funding.`,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero Next Race Briefing */}
      <div
        className="f1-panel f1-panel-team"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 16,
          padding: 22,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.14em', color: '#ecc846', fontFamily: 'ui-monospace, monospace' }}>
              NEXT GRAND PRIX WEEKEND
            </span>
            <h2 style={{ fontSize: 26, fontWeight: 900, margin: '4px 0 6px' }}>
              {selectedCircuit.flag} {selectedCircuit.name}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#a1a1aa' }}>
              {selectedCircuit.laps} Laps · {selectedCircuit.night ? 'Night Floodlit GP' : 'Daylight GP'} · Rain Risk {Math.round(selectedCircuit.rainChance * 100)}%
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onStartQualifying}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '11px 18px',
                borderRadius: 10,
                background: '#ecc846',
                color: '#111827',
                border: 'none',
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <Timer size={15} />
              <span>Run Qualifying (Q1-Q3)</span>
            </button>
            <button
              type="button"
              onClick={onLaunchRace}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '11px 18px',
                borderRadius: 10,
                background: activeTeam.primary,
                color: '#ffffff',
                border: 'none',
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <Flag size={15} />
              <span>Direct to 3D Race</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', background: '#111114', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
          <CircuitMiniMap points={selectedCircuit.points} color={activeTeam.primary} />
          <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div><span style={{ color: '#71717a' }}>CONSTRUCTOR:</span> <strong style={{ color: activeTeam.primary }}>{activeTeam.short}</strong></div>
            <div><span style={{ color: '#71717a' }}>POWER UNIT:</span> <strong>{activeTeam.puName}</strong></div>
            <div><span style={{ color: '#71717a' }}>CAR RATING:</span> <strong style={{ color: '#ecc846' }}>{Math.round((activeTeam.carRating.pu + activeTeam.carRating.aero + activeTeam.carRating.chassis) / 3)} OVR</strong></div>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        {[
          { label: 'Cost Cap Balance', val: `$${career.budget}M`, color: '#ecc846', action: () => onNavigateScreen('RND') },
          { label: 'Grand Prix Wins', val: career.wins, color: '#22c55e', action: () => onNavigateScreen('STANDINGS') },
          { label: 'Team Podiums', val: career.podiums, color: '#38bdf8', action: () => onNavigateScreen('STANDINGS') },
          { label: 'Races Completed', val: career.racesCompleted, color: '#c084fc', action: () => onNavigateScreen('CALENDAR') },
        ].map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={k.action}
            style={{
              textAlign: 'left',
              padding: '14px 16px',
              borderRadius: 12,
              background: '#18181c',
              border: '1px solid rgba(255,255,255,0.08)',
              cursor: 'pointer',
              color: '#f8fafc',
            }}
          >
            <div style={{ fontSize: 11, color: '#a1a1aa', marginBottom: 4 }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 900, fontFamily: 'ui-monospace, monospace', color: k.color }}>{k.val}</div>
          </button>
        ))}
      </div>

      {/* Team Principal Inbox */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 320px) 1fr', gap: 14, background: '#18181c', borderRadius: 14, padding: 16, border: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#94b5c4', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Mail size={14} /> <span>PRINCIPAL INBOX</span>
          </div>
          {inbox.map((m, idx) => (
            <button
              key={m.subject}
              type="button"
              onClick={() => setSelectedMail(idx)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 9,
                border: selectedMail === idx ? `1px solid ${activeTeam.primary}` : '1px solid transparent',
                background: selectedMail === idx ? '#232329' : '#111114',
                color: '#f8fafc',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 10, color: '#ecc846', fontWeight: 700 }}>{m.from}</div>
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>{m.subject}</div>
            </button>
          ))}
        </div>
        <div style={{ background: '#111114', borderRadius: 10, padding: 18, border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ fontSize: 11, color: '#94b5c4', fontFamily: 'ui-monospace, monospace' }}>FROM: {inbox[selectedMail].from}</div>
          <h3 style={{ margin: '6px 0 12px', fontSize: 17, fontWeight: 800 }}>{inbox[selectedMail].subject}</h3>
          <p style={{ margin: 0, fontSize: 13.5, color: '#d4d4d8', lineHeight: 1.65 }}>{inbox[selectedMail].body}</p>
        </div>
      </div>
    </div>
  );
}

export function CarsRnDScreen({ activeTeam, career, onBuyUpgrade }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="f1-panel f1-panel-team" style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 1fr) 1.2fr', gap: 16, padding: 18, alignItems: 'center' }}>
        <F1CarShowroom3D
          primary={activeTeam.primary}
          secondary={activeTeam.secondary}
          accent={activeTeam.accent}
          height={210}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="f1-mono" style={{ fontSize: 10, color: '#ecc846', fontWeight: 800 }}>2026 TECHNICAL DIRECTIVE</span>
          <h2 className="f1-display" style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Car Development & Aero Lab</h2>
          <p style={{ margin: 0, fontSize: 13, color: '#a1a1aa' }}>
            Upgrade Power Unit (50/50 Hybrid), Active Aero, Chassis, and Pit Crew for <strong style={{ color: activeTeam.primary }}>{activeTeam.name}</strong>.
          </p>
          <div className="f1-mono" style={{ fontSize: 20, fontWeight: 900, color: '#ecc846' }}>
            COST CAP BUDGET: ${career.budget}M
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
        {UPGRADE_MODULES.map((mod) => {
          const level = activeTeam.carRating[mod.id];
          const canAfford = career.budget >= mod.cost && level < mod.max;
          return (
            <div key={mod.id} style={{ background: '#18181c', borderRadius: 14, padding: 20, border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <Cpu size={20} color={activeTeam.primary} />
                  <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 900, fontSize: 18, color: '#ecc846' }}>{level} / {mod.max}</span>
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800 }}>{mod.name}</h3>
                <p style={{ margin: 0, fontSize: 12.5, color: '#a1a1aa', lineHeight: 1.5 }}>{mod.desc}</p>
                <div style={{ height: 8, borderRadius: 99, background: '#111114', marginTop: 14, overflow: 'hidden' }}>
                  <div style={{ width: `${level}%`, height: '100%', background: activeTeam.primary }} />
                </div>
              </div>
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onBuyUpgrade(mod)}
                style={{
                  padding: '11px 14px',
                  borderRadius: 10,
                  border: 'none',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: canAfford ? 'pointer' : 'not-allowed',
                  background: canAfford ? '#ecc846' : '#27272a',
                  color: canAfford ? '#111827' : '#71717a',
                }}
              >
                {level >= mod.max ? 'MAXED OUT' : `DEVELOP UPGRADE (+2) · $${mod.cost}M`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DriversStaffScreen({ activeTeam, soundEnabled }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
      {activeTeam.drivers.map((drv, idx) => {
        const engName = getEngineerName(drv.id, idx);
        const roleDriver = idx === 0 ? 'DRIVER_1' : 'DRIVER_2';
        const roleEng = idx === 0 ? 'ENG_1' : 'ENG_2';
        return (
          <div key={drv.id} style={{ background: '#18181c', borderRadius: 16, padding: 20, border: `1.5px solid ${activeTeam.primary}66`, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: activeTeam.primary, fontFamily: 'ui-monospace, monospace' }}>
                  CAR #{drv.number} · {drv.code}
                </div>
                <h3 style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 900 }}>{drv.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => speakRadioMessage({ text: `Radio check from ${drv.name}, car feels balanced.`, role: roleDriver, audioEnabled: soundEnabled })}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 11px', borderRadius: 8, background: '#27272a', color: '#ecc846', border: '1px solid rgba(255,255,255,0.1)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
              >
                <Radio size={12} /> Test Driver Voice
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                ['Pace', drv.pace],
                ['Consistency', drv.consistency],
                ['Tyre Mgmt', drv.tyreMgmt],
                ['Wet Skill', drv.wetSkill],
                ['Aggression', drv.aggression],
              ].map(([label, val]) => (
                <div key={label} style={{ background: '#111114', padding: '8px 10px', borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                    <span style={{ color: '#a1a1aa' }}>{label}</span>
                    <strong style={{ fontFamily: 'ui-monospace, monospace', color: '#ecc846' }}>{val}</strong>
                  </div>
                  <div style={{ height: 4, borderRadius: 99, background: '#27272a' }}>
                    <div style={{ width: `${val}%`, height: '100%', borderRadius: 99, background: activeTeam.primary }} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 10, background: '#111114', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div>
                <div style={{ fontSize: 10, color: '#94b5c4', fontFamily: 'ui-monospace, monospace' }}>RACE ENGINEER ({idx === 0 ? 'CH E1' : 'CH E2'})</div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>{engName}</div>
              </div>
              <button
                type="button"
                onClick={() => speakRadioMessage({ text: `${engName} on pit wall intercom, ready for your orders Boss.`, role: roleEng, audioEnabled: soundEnabled })}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 11px', borderRadius: 8, background: '#27272a', color: '#94b5c4', border: '1px solid rgba(255,255,255,0.1)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
              >
                <Radio size={12} /> Test Eng Voice
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function CalendarScreen({ effectiveTeams, activeTeam, circuits, selectedCircuitId, onSelectTeam, onSelectCircuit }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');

  const filteredCircuits = circuits.filter((c) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.location || '').toLowerCase().includes(q) ||
      (c.country || '').toLowerCase().includes(q);
    if (!matchesQuery) return false;
    if (filter === '2026') return Boolean(c.current2026);
    if (filter === 'REAL_GPS') return Boolean(c.realGps);
    if (filter === 'STREET') return (c.type || '').toLowerCase().includes('street');
    if (filter === 'HISTORIC') return !c.current2026;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Constructor Strip */}
      <div className="f1-panel" style={{ padding: '16px 18px', borderRadius: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 className="f1-mono" style={{ margin: 0, fontSize: 12, fontWeight: 800, color: '#94b5c4', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            2026 Constructor Roster ({effectiveTeams.length})
          </h3>
          <span className="f1-mono" style={{ fontSize: 11, color: activeTeam.primary, fontWeight: 800 }}>
            ACTIVE: {activeTeam.name.toUpperCase()}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8 }}>
          {effectiveTeams.map((team) => {
            const selected = team.id === activeTeam.id;
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => onSelectTeam(team.id)}
                style={{
                  textAlign: 'left',
                  padding: '9px 11px',
                  borderRadius: 9,
                  cursor: 'pointer',
                  background: selected ? 'rgba(255,255,255,0.06)' : '#101218',
                  border: selected ? `1.5px solid ${team.primary}` : '1px solid rgba(255,255,255,0.08)',
                  color: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: team.primary }} />
                  <span className="f1-mono" style={{ fontSize: 10.5, fontWeight: 800, color: team.primary }}>{team.short}</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, margin: '3px 0 1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {team.name}
                </div>
                <div className="f1-mono" style={{ fontSize: 9.5, color: '#9ca3af' }}>
                  {team.drivers.map((d) => d.code).join(' / ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Width All-Time Circuits Grid */}
      <div className="f1-panel" style={{ padding: '18px 20px', borderRadius: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div>
            <h3 className="f1-display" style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#f8fafc' }}>
              ALL-TIME F1 CIRCUITS <span style={{ color: '#ecc846' }}>({filteredCircuits.length} / {circuits.length})</span>
            </h3>
            <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>
              40 real GPS-accurate FIA layouts + 38 classic World Championship circuits (1950–2026)
            </div>
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Monza, Spa, Suzuka, Madring..."
            style={{
              background: '#0d0f14',
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 8,
              padding: '8px 12px',
              color: '#f8fafc',
              fontSize: 12.5,
              minWidth: 250,
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {[
            { id: 'ALL', label: `ALL (${circuits.length})` },
            { id: '2026', label: '2026 CALENDAR' },
            { id: 'REAL_GPS', label: 'REAL GPS TRACKS (40)' },
            { id: 'STREET', label: 'STREET CIRCUITS' },
            { id: 'HISTORIC', label: 'HISTORIC / CLASSIC' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className="f1-mono"
              style={{
                padding: '6px 11px',
                borderRadius: 6,
                border: filter === tab.id ? '1px solid #ecc846' : '1px solid rgba(255,255,255,0.08)',
                fontSize: 10.5,
                fontWeight: 800,
                cursor: 'pointer',
                background: filter === tab.id ? '#ecc846' : '#101218',
                color: filter === tab.id ? '#09090b' : '#a1a1aa',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 12 }}>
          {filteredCircuits.map((c) => {
            const selected = c.id === selectedCircuitId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCircuit(c.id)}
                style={{
                  textAlign: 'left',
                  padding: '12px 13px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: selected ? 'linear-gradient(160deg, rgba(236,200,70,0.12), rgba(20,22,29,0.98))' : '#101218',
                  border: selected ? '1.5px solid #ecc846' : '1px solid rgba(255,255,255,0.08)',
                  color: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span
                    className="f1-mono"
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'rgba(236,200,70,0.14)',
                      color: '#ecc846',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {c.country}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {c.realGps && (
                      <span
                        className="f1-mono"
                        style={{
                          fontSize: 8.5,
                          fontWeight: 800,
                          padding: '1px 5px',
                          borderRadius: 4,
                          background: 'rgba(56,189,248,0.16)',
                          color: '#38bdf8',
                        }}
                      >
                        GPS
                      </span>
                    )}
                    <span className="f1-mono" style={{ fontSize: 10, color: '#94b5c4' }}>
                      {c.lengthKm ? `${c.lengthKm.toFixed(2)}km · ` : ''}{c.laps}L
                    </span>
                  </div>
                </div>

                <div style={{ background: 'rgba(0,0,0,0.32)', borderRadius: 8, padding: '4px 6px', border: '1px solid rgba(255,255,255,0.04)' }}>
                  <CircuitMiniMap points={c.points} color={selected ? '#ecc846' : c.realGps ? '#94a3b8' : '#64748b'} />
                </div>

                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.25 }}>{c.name}</div>
                  <div style={{ fontSize: 10.5, color: '#9ca3af', marginTop: 2 }}>
                    {c.night ? 'Night GP' : 'Day GP'} · {c.type || 'Race'} · {c.racesHeld ? `${c.racesHeld} GPs` : `Rain ${Math.round(c.rainChance * 100)}%`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function QualifyingScreen({
  activeTeam,
  selectedCircuit,
  qualyResults,
  playerCompounds,
  onRunQualifying,
  onSelectCompound,
  onLaunchRace,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, background: '#18181c', padding: '16px 20px', borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>
            Qualifying & Race Strategy — {selectedCircuit.flag} {selectedCircuit.name}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#a1a1aa' }}>
            Run Q1/Q2/Q3 shootout to set your starting grid and lock opening Pirelli compounds.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onRunQualifying}
            style={{ padding: '10px 16px', borderRadius: 10, border: 'none', background: '#ecc846', color: '#111827', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}
          >
            {qualyResults ? 'RE-RUN QUALIFYING' : 'SIMULATE Q1 / Q2 / Q3'}
          </button>
          <button
            type="button"
            onClick={onLaunchRace}
            style={{ padding: '10px 18px', borderRadius: 10, border: 'none', background: activeTeam.primary, color: '#ffffff', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}
          >
            START GRAND PRIX →
          </button>
        </div>
      </div>

      {/* Starting Compound Strategy */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
        {activeTeam.drivers.map((drv) => {
          const chosen = playerCompounds[drv.id] || 'MEDIUM';
          return (
            <div key={drv.id} style={{ background: '#18181c', padding: 16, borderRadius: 12, border: `1px solid ${activeTeam.primary}55`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 11, color: activeTeam.primary, fontWeight: 800, fontFamily: 'ui-monospace, monospace' }}>#{drv.number} STARTING TIRE</div>
                <div style={{ fontSize: 15, fontWeight: 800 }}>{drv.name}</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {['SOFT', 'MEDIUM', 'HARD', 'INTER'].map((cid) => {
                  const t = TIRE_COMPOUNDS[cid];
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onSelectCompound(drv.id, cid)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: chosen === cid ? '2px solid #ffffff' : '1px solid transparent',
                        background: t.color,
                        color: t.textColor,
                        fontSize: 11,
                        fontWeight: 900,
                        cursor: 'pointer',
                      }}
                    >
                      {t.short}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Qualifying Classification */}
      {qualyResults && (
        <div style={{ background: '#18181c', borderRadius: 14, padding: 16, border: '1px solid rgba(255,255,255,0.08)', maxHeight: 360, overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '45px 1fr 80px 85px 85px 85px', gap: 8, padding: '6px 10px', fontSize: 10, color: '#94b5c4', fontFamily: 'ui-monospace, monospace', fontWeight: 800 }}>
            <span>POS</span><span>DRIVER</span><span>TEAM</span><span>Q1</span><span>Q2</span><span>Q3</span>
          </div>
          {qualyResults.map((row, idx) => {
            const isMine = row.teamId === activeTeam.id;
            return (
              <div
                key={row.driverId}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '45px 1fr 80px 85px 85px 85px',
                  gap: 8,
                  padding: '7px 10px',
                  borderRadius: 7,
                  background: isMine ? 'rgba(236,200,70,0.14)' : idx % 2 === 0 ? '#111114' : 'transparent',
                  borderLeft: `3px solid ${row.primary}`,
                  fontSize: 12,
                  fontFamily: 'ui-monospace, monospace',
                }}
              >
                <strong style={{ color: idx < 3 ? '#ecc846' : '#a1a1aa' }}>P{idx + 1}</strong>
                <span style={{ fontWeight: isMine ? 800 : 600 }}>{row.name}</span>
                <span style={{ color: row.primary }}>{row.teamShort}</span>
                <span>{formatLapTime(row.q1)}</span>
                <span>{row.q2 ? formatLapTime(row.q2) : '—'}</span>
                <span style={{ color: row.q3 ? '#22c55e' : '#71717a' }}>{row.q3 ? formatLapTime(row.q3) : '—'}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function StandingsScreen({ effectiveTeams, activeTeam, career }) {
  const sortedConstructors = [...effectiveTeams].sort(
    (a, b) => (career.constructorPoints[b.id] || 0) - (career.constructorPoints[a.id] || 0)
  );
  const allDrivers = effectiveTeams
    .flatMap((t) =>
      t.drivers.map((d) => ({ ...d, teamName: t.name, teamShort: t.short, color: t.primary, pts: career.driverPoints[d.id] || 0 }))
    )
    .sort((a, b) => b.pts - a.pts);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
      <div style={{ background: '#18181c', borderRadius: 14, padding: 18, border: '1px solid rgba(255,255,255,0.08)' }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 14, color: '#ecc846', textTransform: 'uppercase' }}>
          Constructors&apos; Championship
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {sortedConstructors.map((t, i) => (
            <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 8, background: t.id === activeTeam.id ? '#27272a' : '#111114', borderLeft: `3px solid ${t.primary}`, fontSize: 12 }}>
              <span><strong>P{i + 1}</strong> {t.name}</span>
              <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800 }}>{career.constructorPoints[t.id] || 0} PTS</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: '#18181c', borderRadius: 14, padding: 18, border: '1px solid rgba(255,255,255,0.08)' }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 14, color: '#94b5c4', textTransform: 'uppercase' }}>
          Drivers&apos; Championship
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 460, overflowY: 'auto' }}>
          {allDrivers.map((d, i) => (
            <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 8, background: '#111114', borderLeft: `3px solid ${d.color}`, fontSize: 12 }}>
              <span><strong>P{i + 1}</strong> {d.name} <span style={{ color: '#71717a' }}>({d.teamShort})</span></span>
              <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800 }}>{d.pts} PTS</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
