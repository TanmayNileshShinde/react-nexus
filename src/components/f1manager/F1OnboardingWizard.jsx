import React, { useState } from 'react';
import { Flag, Sparkles, UserCheck, ChevronRight, Palette, Cpu, Users } from 'lucide-react';
import { F1_2026_TEAMS } from '../../utils/f1ManagerData';
import F1CarShowroom3D from './F1CarShowroom3D';

const PU_SUPPLIERS = [
  { name: 'Mercedes-AMG 26', pu: 91, aero: 86, chassis: 86, pitCrew: 86 },
  { name: 'Ferrari 067/26', pu: 90, aero: 87, chassis: 86, pitCrew: 85 },
  { name: 'Red Bull Ford 26', pu: 89, aero: 88, chassis: 86, pitCrew: 88 },
  { name: 'Honda RA626H', pu: 89, aero: 86, chassis: 87, pitCrew: 86 },
  { name: 'Audi 26 Hybrid', pu: 87, aero: 86, chassis: 88, pitCrew: 86 },
];

const LIVERY_PRESETS = [
  { name: 'Apex Gold', primary: '#ecc846', secondary: '#121318', accent: '#ffffff' },
  { name: 'Crimson Carbon', primary: '#e10600', secondary: '#141418', accent: '#38bdf8' },
  { name: 'Cyber Mint', primary: '#27f4d2', secondary: '#0f172a', accent: '#f43f5e' },
  { name: 'Papaya Storm', primary: '#ff8000', secondary: '#141416', accent: '#47c7fc' },
];

export default function F1OnboardingWizard({ defaultPrincipalName, onComplete }) {
  const [mode, setMode] = useState('EXISTING'); // EXISTING | CUSTOM
  const [principalName, setPrincipalName] = useState(defaultPrincipalName || 'Team Principal');
  const [selectedExistingId, setSelectedExistingId] = useState('mclaren');

  // Custom 12th Team Builder State
  const [customName, setCustomName] = useState('Apex Motorsport');
  const [customShort, setCustomShort] = useState('APX');
  const [primary, setPrimary] = useState('#ecc846');
  const [secondary, setSecondary] = useState('#121318');
  const [accent, setAccent] = useState('#38bdf8');
  const [puIndex, setPuIndex] = useState(0);
  const [d1Name, setD1Name] = useState('Alex Mercer');
  const [d1Code, setD1Code] = useState('MER');
  const [d1Num, setD1Num] = useState(21);
  const [d2Name, setD2Name] = useState('Liam Vance');
  const [d2Code, setD2Code] = useState('VAN');
  const [d2Num, setD2Num] = useState(99);

  const selectedExisting = F1_2026_TEAMS.find((t) => t.id === selectedExistingId) || F1_2026_TEAMS[0];
  const previewColors = mode === 'EXISTING'
    ? { primary: selectedExisting.primary, secondary: selectedExisting.secondary, accent: selectedExisting.accent }
    : { primary, secondary, accent };

  const handleConfirm = () => {
    if (mode === 'EXISTING') {
      onComplete({
        principalName: principalName.trim() || 'Team Principal',
        teamId: selectedExisting.id,
        customTeam: null,
        budget: selectedExisting.budget,
      });
      return;
    }

    const sup = PU_SUPPLIERS[puIndex] || PU_SUPPLIERS[0];
    const customTeam = {
      id: 'custom_team',
      name: customName.trim() || 'Apex Motorsport',
      short: (customShort.trim() || 'APX').toUpperCase().slice(0, 4),
      primary,
      secondary,
      accent,
      puName: sup.name,
      budget: 140,
      carRating: { pu: sup.pu, aero: sup.aero, chassis: sup.chassis, pitCrew: sup.pitCrew },
      drivers: [
        {
          id: 'custom_d1',
          code: (d1Code.trim() || 'DR1').toUpperCase().slice(0, 3),
          number: Number(d1Num) || 21,
          name: d1Name.trim() || 'Driver One',
          pace: 89,
          consistency: 88,
          tyreMgmt: 87,
          wetSkill: 88,
          aggression: 89,
        },
        {
          id: 'custom_d2',
          code: (d2Code.trim() || 'DR2').toUpperCase().slice(0, 3),
          number: Number(d2Num) || 99,
          name: d2Name.trim() || 'Driver Two',
          pace: 87,
          consistency: 86,
          tyreMgmt: 88,
          wetSkill: 86,
          aggression: 87,
        },
      ],
    };

    onComplete({
      principalName: principalName.trim() || 'Team Principal',
      teamId: 'custom_team',
      customTeam,
      budget: 140,
    });
  };

  return (
    <div className="f1-app-root" style={{ minHeight: 'calc(100vh - 64px)', padding: '26px 20px 52px' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* Header Hero */}
        <div className="f1-panel f1-panel-red" style={{ padding: '22px 26px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span className="f1-skew" style={{ background: '#e10600', color: '#fff', padding: '3px 10px', fontSize: 10, fontWeight: 800 }}>
                <span>2026 FIA ENTRY PORTAL</span>
              </span>
              <span className="f1-mono" style={{ fontSize: 11, color: '#94b5c4' }}>
                GUEST CAREER ACTIVE · CLOUD SYNC COMING SOON
              </span>
            </div>
            <h1 className="f1-display" style={{ fontSize: 'clamp(1.5rem, 3vw, 2.3rem)', fontWeight: 900, margin: 0 }}>
              START YOUR <span style={{ color: '#ecc846' }}>F1 2026</span> CAREER
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#a1a1aa' }}>
              Take command of an official 2026 constructor or register your own 12th factory team on the grid.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <label className="f1-mono" style={{ fontSize: 9.5, color: '#94b5c4' }}>PRINCIPAL NAME</label>
              <input
                type="text"
                value={principalName}
                onChange={(e) => setPrincipalName(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 6, background: '#0b0d12', border: '1px solid rgba(255,255,255,0.16)', color: '#fff', fontSize: 13, fontWeight: 700, outline: 'none' }}
              />
            </div>

            <button type="button" onClick={handleConfirm} className="f1-btn-primary" style={{ marginTop: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <UserCheck size={15} />
              <span>SIGN CONTRACT & ENTER PADDOCK</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <button
            type="button"
            onClick={() => setMode('EXISTING')}
            className="f1-panel"
            style={{
              padding: '16px 20px',
              textAlign: 'left',
              cursor: 'pointer',
              borderTop: mode === 'EXISTING' ? '3px solid #ecc846' : '1px solid rgba(255,255,255,0.1)',
              background: mode === 'EXISTING' ? 'rgba(236,200,70,0.09)' : undefined,
            }}
          >
            <div className="f1-display" style={{ fontSize: 15, fontWeight: 800, color: mode === 'EXISTING' ? '#ecc846' : '#f4f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flag size={16} /> <span>EXISTING 2026 CONSTRUCTOR</span>
            </div>
            <div style={{ fontSize: 13, color: '#a1a1aa', marginTop: 4 }}>
              Manage McLaren, Ferrari, Red Bull, Mercedes, Audi, Cadillac & more with authentic 2026 rosters.
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('CUSTOM')}
            className="f1-panel"
            style={{
              padding: '16px 20px',
              textAlign: 'left',
              cursor: 'pointer',
              borderTop: mode === 'CUSTOM' ? '3px solid #38bdf8' : '1px solid rgba(255,255,255,0.1)',
              background: mode === 'CUSTOM' ? 'rgba(56,189,248,0.09)' : undefined,
            }}
          >
            <div className="f1-display" style={{ fontSize: 15, fontWeight: 800, color: mode === 'CUSTOM' ? '#38bdf8' : '#f4f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={16} /> <span>CREATE MY OWN F1 TEAM</span>
            </div>
            <div style={{ fontSize: 13, color: '#a1a1aa', marginTop: 4 }}>
              Design your custom 3D car livery, choose your 2026 Power Unit, and name your 2 drivers & engineers.
            </div>
          </button>
        </div>

        {/* Main Content Split: Selection/Builder + Live 3D Car Showroom */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 1fr)', gap: 18, alignItems: 'start' }}>
          {/* LEFT: TEAM GRID OR CUSTOM BUILDER */}
          {mode === 'EXISTING' ? (
            <div className="f1-panel" style={{ padding: 18 }}>
              <div className="f1-display" style={{ fontSize: 12, color: '#94b5c4', marginBottom: 12 }}>
                SELECT OFFICIAL 2026 ENTRY (11 TEAMS)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: 10 }}>
                {F1_2026_TEAMS.map((team) => {
                  const selected = team.id === selectedExistingId;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setSelectedExistingId(team.id)}
                      style={{
                        textAlign: 'left',
                        padding: '12px 14px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        background: selected ? 'rgba(255,255,255,0.07)' : '#0b0d12',
                        border: selected ? `2px solid ${team.primary}` : '1px solid rgba(255,255,255,0.08)',
                        color: '#f8fafc',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span className="f1-mono" style={{ fontSize: 11, fontWeight: 800, color: team.primary }}>{team.short}</span>
                        <span className="f1-mono" style={{ fontSize: 10, color: '#9ca3af' }}>PU {team.carRating.pu} · AERO {team.carRating.aero}</span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{team.name}</div>
                      <div style={{ fontSize: 12, color: '#a1a1aa', marginTop: 3 }}>
                        {team.drivers.map((d) => `${d.code} #${d.number}`).join(' / ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="f1-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="f1-display" style={{ fontSize: 12, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Palette size={15} /> <span>12TH CONSTRUCTOR IDENTITY & LIVERY</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
                <div>
                  <label className="f1-mono" style={{ fontSize: 10, color: '#94b5c4' }}>TEAM NAME</label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, background: '#0b0d12', border: '1px solid rgba(255,255,255,0.14)', color: '#fff', fontSize: 13 }}
                  />
                </div>
                <div>
                  <label className="f1-mono" style={{ fontSize: 10, color: '#94b5c4' }}>3-LETTER CODE</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={customShort}
                    onChange={(e) => setCustomShort(e.target.value.toUpperCase())}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, background: '#0b0d12', border: '1px solid rgba(255,255,255,0.14)', color: '#ecc846', fontSize: 13, fontWeight: 800 }}
                  />
                </div>
              </div>

              {/* Colors & Presets */}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="f1-mono" style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Primary <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} />
                </label>
                <label className="f1-mono" style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Carbon <input type="color" value={secondary} onChange={(e) => setSecondary(e.target.value)} />
                </label>
                <label className="f1-mono" style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Accent <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
                </label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {LIVERY_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => { setPrimary(p.primary); setSecondary(p.secondary); setAccent(p.accent); }}
                      style={{ padding: '4px 8px', borderRadius: 5, background: '#161922', border: `1px solid ${p.primary}`, color: '#e4e4e7', fontSize: 10, cursor: 'pointer' }}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Power Unit */}
              <div>
                <div className="f1-mono" style={{ fontSize: 10, color: '#94b5c4', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Cpu size={12} /> <span>2026 POWER UNIT SUPPLIER</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {PU_SUPPLIERS.map((s, idx) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setPuIndex(idx)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 6,
                        border: puIndex === idx ? '1px solid #ecc846' : '1px solid rgba(255,255,255,0.1)',
                        background: puIndex === idx ? '#ecc846' : '#0b0d12',
                        color: puIndex === idx ? '#111827' : '#d4d4d8',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Drivers */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ background: '#0b0d12', padding: 10, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div className="f1-mono" style={{ fontSize: 10, color: '#ecc846', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Users size={11} /> CAR 1 DRIVER
                  </div>
                  <input value={d1Name} onChange={(e) => setD1Name(e.target.value)} placeholder="Driver 1 Name" style={{ width: '100%', marginBottom: 6, padding: '6px 8px', borderRadius: 5, background: '#161922', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 12 }} />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input value={d1Code} maxLength={3} onChange={(e) => setD1Code(e.target.value.toUpperCase())} placeholder="ABC" style={{ width: '60%', padding: '5px 8px', borderRadius: 5, background: '#161922', border: '1px solid rgba(255,255,255,0.1)', color: '#ecc846', fontSize: 11, fontWeight: 800 }} />
                    <input type="number" value={d1Num} onChange={(e) => setD1Num(e.target.value)} style={{ width: '40%', padding: '5px 8px', borderRadius: 5, background: '#161922', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 11 }} />
                  </div>
                </div>

                <div style={{ background: '#0b0d12', padding: 10, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div className="f1-mono" style={{ fontSize: 10, color: '#94b5c4', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Users size={11} /> CAR 2 DRIVER
                  </div>
                  <input value={d2Name} onChange={(e) => setD2Name(e.target.value)} placeholder="Driver 2 Name" style={{ width: '100%', marginBottom: 6, padding: '6px 8px', borderRadius: 5, background: '#161922', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 12 }} />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input value={d2Code} maxLength={3} onChange={(e) => setD2Code(e.target.value.toUpperCase())} placeholder="XYZ" style={{ width: '60%', padding: '5px 8px', borderRadius: 5, background: '#161922', border: '1px solid rgba(255,255,255,0.1)', color: '#94b5c4', fontSize: 11, fontWeight: 800 }} />
                    <input type="number" value={d2Num} onChange={(e) => setD2Num(e.target.value)} style={{ width: '40%', padding: '5px 8px', borderRadius: 5, background: '#161922', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 11 }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* RIGHT: LIVE 3D SHOWROOM PREVIEW */}
          <div className="f1-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="f1-display" style={{ fontSize: 12, color: '#ecc846' }}>
                {mode === 'EXISTING' ? selectedExisting.name.toUpperCase() : (customName || 'CUSTOM TEAM').toUpperCase()}
              </span>
              <span className="f1-mono" style={{ fontSize: 10, color: previewColors.primary, fontWeight: 800 }}>
                {mode === 'EXISTING' ? selectedExisting.puName : PU_SUPPLIERS[puIndex].name}
              </span>
            </div>
            <F1CarShowroom3D
              primary={previewColors.primary}
              secondary={previewColors.secondary}
              accent={previewColors.accent}
              height={265}
            />
            <div className="f1-mono" style={{ fontSize: 11, color: '#a1a1aa', display: 'flex', justifyContent: 'space-between' }}>
              <span>BUDGET: ${mode === 'EXISTING' ? selectedExisting.budget : 140}M</span>
              <span>2026 ACTIVE AERO SPEC</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
