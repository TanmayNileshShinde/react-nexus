import React from 'react';

/** Full-bleed cel-shaded Arcade Crew artwork for the Hero stage */
export function HeroCrewArt() {
  return (
    <div className="adhoc-hero-art-wrap" aria-hidden="true">
      <img
        src="/art/hero-crew.jpg"
        alt=""
        className="adhoc-hero-art-img"
      />
      <div className="adhoc-hero-art-vignette" />
    </div>
  );
}

/** Character / Mascot Portrait for the Cabinet Roster spotlight (cropped from hero crew art) */
export function CharacterPortrait({ group }) {
  const configs = {
    strategy: {
      name: 'GRANDMASTER · STRATEGY',
      pos: '43% 14%',
      scale: 2.35,
    },
    f1: {
      name: 'APEX PILOT · FORMULA 1',
      pos: '67% 11%',
      scale: 2.3,
    },
    arcade: {
      name: 'NEON RUNNER · ARCADE',
      pos: '91% 14%',
      scale: 2.35,
    },
  };
  const cfg = configs[group] || configs.arcade;

  return (
    <div className="adhoc-char-stage">
      <img
        src="/art/hero-crew.jpg"
        alt={cfg.name}
        className="adhoc-char-photo"
        style={{
          objectPosition: cfg.pos,
          transform: `scale(${cfg.scale})`,
          transformOrigin: cfg.pos,
        }}
      />
      <div className="adhoc-char-scrim" />
      <div className="adhoc-char-caption">{cfg.name}</div>
    </div>
  );
}

/** Detailed Wireframe Blueprint Card (inspired by AdHoc's MECHA SUIT card) */
export function MechaCabinetCard() {
  return (
    <div className="adhoc-blueprint-card-svg">
      <svg viewBox="0 0 220 260" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <text x="18" y="26" fill="#9a8255" fontSize="10" fontWeight="700" fontFamily="monospace">DIMENSIONS</text>
        <text x="18" y="38" fill="#9a8255" fontSize="8" fontFamily="monospace">60FPS · 0MS</text>
        <path d="M62 56 L158 56 L168 118 L152 140 L152 224 L68 224 L68 140 L52 118 Z" stroke="#7d7970" strokeWidth="1.5" />
        <rect x="74" y="68" width="72" height="50" rx="3" stroke="#7d7970" strokeWidth="1.4" />
        <path d="M80 112 L100 84 L118 102 L140 76" stroke="#94b5c4" strokeWidth="2" />
        <line x1="68" y1="140" x2="152" y2="140" stroke="#7d7970" strokeWidth="1.2" />
        <circle cx="90" cy="130" r="4" stroke="#9a8255" strokeWidth="1.5" />
        <circle cx="122" cy="130" r="3" fill="#9a8255" />
        <circle cx="134" cy="130" r="3" fill="#9a8255" />
        <rect x="82" y="156" width="56" height="52" stroke="#7d7970" strokeDasharray="3 3" strokeWidth="1.2" />
        <circle cx="48" cy="74" r="6" fill="#9a8255" />
        <text x="48" y="77" textAnchor="middle" fill="#fff" fontSize="7" fontFamily="monospace">01</text>
        <line x1="54" y1="74" x2="74" y2="82" stroke="#9a8255" strokeWidth="1" />
        <circle cx="176" cy="130" r="6" fill="#9a8255" />
        <text x="176" y="133" textAnchor="middle" fill="#fff" fontSize="7" fontFamily="monospace">02</text>
        <line x1="170" y1="130" x2="140" y2="130" stroke="#9a8255" strokeWidth="1" />
        <text
          x="22"
          y="234"
          transform="rotate(-90 22 234)"
          fill="#9a8255"
          fontSize="16"
          fontWeight="900"
          fontFamily="sans-serif"
          letterSpacing="1"
        >
          CABINET MK-I
        </text>
      </svg>
    </div>
  );
}

/** Atmospheric Scene for Section 05 Showcase CTA */
export function ShowcaseLoungeArt() {
  return (
    <div className="adhoc-showcase-art-wrap" aria-hidden="true">
      <img
        src="/art/arcade-lounge.jpg"
        alt=""
        className="adhoc-showcase-art-img"
      />
      <div className="adhoc-showcase-art-vignette" />
    </div>
  );
}
