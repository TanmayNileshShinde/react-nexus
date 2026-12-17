import React from 'react';

/** Full-bleed cel-shaded Arcade Crew artwork for the Hero stage */
export function HeroCrewArt() {
  return (
    <svg
      className="adhoc-hero-crew-svg"
      viewBox="0 0 920 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="heroGlow" cx="55%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ecc846" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#94b5c4" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#252422" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="suitBlue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94b5c4" />
          <stop offset="100%" stopColor="#4f6d7c" />
        </linearGradient>
        <linearGradient id="visorGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ecc846" />
          <stop offset="100%" stopColor="#c48f1e" />
        </linearGradient>
      </defs>

      <rect width="920" height="520" fill="url(#heroGlow)" />

      {/* Left Character: Cyber Chess Grandmaster */}
      <g opacity="0.88">
        <path d="M90 520 C105 340, 175 290, 260 290 C345 290, 395 350, 410 520 Z" fill="#2d2c29" stroke="#181715" strokeWidth="4" />
        <path d="M180 300 L260 360 L330 300" fill="#1f1e1c" stroke="#ecc846" strokeWidth="3" />
        {/* Head & Crown */}
        <rect x="205" y="150" width="108" height="126" rx="46" fill="#d9a982" stroke="#181715" strokeWidth="4" />
        <path d="M196 168 L212 108 L242 138 L260 98 L278 138 L308 108 L322 168 Z" fill="#ecc846" stroke="#181715" strokeWidth="4" strokeLinejoin="round" />
        {/* Visor */}
        <rect x="218" y="192" width="84" height="26" rx="8" fill="#1d1c1a" stroke="#ecc846" strokeWidth="2.5" />
        <line x1="230" y1="205" x2="290" y2="205" stroke="#94b5c4" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Right Character: Neon Arcade Kid with Headphones */}
      <g opacity="0.9">
        <path d="M540 520 C560 345, 625 295, 705 295 C790 295, 845 355, 865 520 Z" fill="#3b4d3e" stroke="#181715" strokeWidth="4" />
        <path d="M645 310 L705 385 L765 310" fill="#94b5c4" stroke="#181715" strokeWidth="3" />
        {/* Head */}
        <rect x="652" y="158" width="106" height="122" rx="44" fill="#c98e6b" stroke="#181715" strokeWidth="4" />
        {/* Hair */}
        <path d="M644 195 C644 125, 764 120, 766 195 C740 165, 672 165, 644 195 Z" fill="#201e1c" stroke="#181715" strokeWidth="4" />
        {/* Retro Glasses */}
        <rect x="665" y="198" width="34" height="22" rx="4" fill="#ecc846" stroke="#181715" strokeWidth="3" />
        <rect x="709" y="198" width="34" height="22" rx="4" fill="#ecc846" stroke="#181715" strokeWidth="3" />
        <line x1="699" y1="208" x2="709" y2="208" stroke="#181715" strokeWidth="3" />
        {/* Headphones */}
        <path d="M642 206 C642 120, 768 120, 768 206" stroke="#ecc846" strokeWidth="9" strokeLinecap="round" />
        <rect x="630" y="192" width="18" height="44" rx="8" fill="#ef4444" stroke="#181715" strokeWidth="3" />
        <rect x="760" y="192" width="18" height="44" rx="8" fill="#ef4444" stroke="#181715" strokeWidth="3" />
      </g>

      {/* Center Lead Character: Apex F1 Pilot */}
      <g>
        {/* Shoulders / Racing Suit */}
        <path d="M275 520 C295 315, 375 268, 475 268 C575 268, 655 315, 675 520 Z" fill="url(#suitBlue)" stroke="#181715" strokeWidth="5" />
        {/* Suit Racing Stripes */}
        <path d="M395 274 L415 520" stroke="#ecc846" strokeWidth="10" />
        <path d="M555 274 L535 520" stroke="#ecc846" strokeWidth="10" />
        <rect x="435" y="345" width="80" height="32" rx="6" fill="#252422" stroke="#ecc846" strokeWidth="2.5" />
        <text x="475" y="366" textAnchor="middle" fill="#ecc846" fontSize="13" fontWeight="700" fontFamily="monospace">NEXUS-01</text>

        {/* Neck & Collar */}
        <rect x="444" y="232" width="62" height="52" rx="16" fill="#e0b28e" stroke="#181715" strokeWidth="4" />
        <path d="M405 272 Q475 305 545 272" stroke="#181715" strokeWidth="6" fill="none" />

        {/* Head */}
        <rect x="412" y="108" width="126" height="142" rx="54" fill="#e5ba96" stroke="#181715" strokeWidth="5" />
        {/* Hair */}
        <path d="M406 156 C400 84, 550 78, 544 156 C524 128, 495 124, 468 134 C445 118, 420 130, 406 156 Z" fill="#4e3022" stroke="#181715" strokeWidth="4.5" />
        {/* Brows & Eyes */}
        <path d="M436 164 L462 168" stroke="#181715" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M514 164 L488 168" stroke="#181715" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="449" cy="180" r="5" fill="#181715" />
        <circle cx="501" cy="180" r="5" fill="#181715" />
        {/* Confident Smirk */}
        <path d="M458 214 Q478 223 496 210" stroke="#181715" strokeWidth="4" strokeLinecap="round" fill="none" />
        {/* Helmet Held / Shoulder Pad Accent */}
        <circle cx="348" cy="430" r="54" fill="#252422" stroke="#181715" strokeWidth="5" />
        <path d="M306 420 Q348 394 390 420 L384 446 Q348 456 312 446 Z" fill="url(#visorGold)" stroke="#181715" strokeWidth="3.5" />
      </g>

      {/* Subtle Bottom Fade into #252422 */}
      <rect y="430" width="920" height="90" fill="url(#heroFade)" />
      <defs>
        <linearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#252422" stopOpacity="0" />
          <stop offset="100%" stopColor="#252422" stopOpacity="1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Character / Mascot Portrait for the Cabinet Roster spotlight */
export function CharacterPortrait({ group, color }) {
  const configs = {
    f1: {
      name: 'APEX PILOT',
      bg: '#1c242b',
      suit: '#ef4444',
      visor: '#ecc846',
      emblem: 'F1',
    },
    strategy: {
      name: 'GRANDMASTER',
      bg: '#23201c',
      suit: '#94b5c4',
      visor: '#ecc846',
      emblem: 'AI',
    },
    arcade: {
      name: 'NEON RUNNER',
      bg: '#1b241f',
      suit: '#34d399',
      visor: '#94b5c4',
      emblem: '60FPS',
    },
  };
  const cfg = configs[group] || configs.arcade;

  return (
    <div className="adhoc-char-stage" style={{ background: cfg.bg }}>
      <svg viewBox="0 0 260 220" className="adhoc-char-svg" aria-hidden="true">
        <circle cx="130" cy="110" r="88" fill={color} fillOpacity="0.14" />
        <circle cx="130" cy="110" r="66" stroke={color} strokeOpacity="0.35" strokeDasharray="5 5" fill="none" />
        {/* Shoulders */}
        <path d="M52 220 C62 152, 95 138, 130 138 C165 138, 198 152, 208 220 Z" fill={cfg.suit} stroke="#141312" strokeWidth="4" />
        {/* Head / Helmet */}
        <rect x="86" y="42" width="88" height="96" rx="40" fill="#2d2c29" stroke="#141312" strokeWidth="4" />
        {/* Visor */}
        <path d="M94 82 Q130 70 166 82 L162 108 Q130 116 98 108 Z" fill={cfg.visor} stroke="#141312" strokeWidth="3.5" />
        <line x1="106" y1="90" x2="138" y2="87" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
        {/* Chest Badge */}
        <rect x="106" y="164" width="48" height="22" rx="4" fill="#141312" />
        <text x="130" y="179" textAnchor="middle" fill="#e5e4de" fontSize="10" fontWeight="700" fontFamily="monospace">
          {cfg.emblem}
        </text>
      </svg>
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
        {/* Wireframe Arcade Cabinet */}
        <path d="M62 56 L158 56 L168 118 L152 140 L152 224 L68 224 L68 140 L52 118 Z" stroke="#7d7970" strokeWidth="1.5" />
        <rect x="74" y="68" width="72" height="50" rx="3" stroke="#7d7970" strokeWidth="1.4" />
        <path d="M80 112 L100 84 L118 102 L140 76" stroke="#94b5c4" strokeWidth="2" />
        <line x1="68" y1="140" x2="152" y2="140" stroke="#7d7970" strokeWidth="1.2" />
        <circle cx="90" cy="130" r="4" stroke="#9a8255" strokeWidth="1.5" />
        <circle cx="122" cy="130" r="3" fill="#9a8255" />
        <circle cx="134" cy="130" r="3" fill="#9a8255" />
        <rect x="82" y="156" width="56" height="52" stroke="#7d7970" strokeDasharray="3 3" strokeWidth="1.2" />
        {/* Callout Dots */}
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
    <svg
      className="adhoc-showcase-art"
      viewBox="0 0 640 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Window Light Shafts */}
      <polygon points="340,0 560,0 640,320 240,320" fill="#ecc846" fillOpacity="0.07" />
      <rect x="420" y="24" width="170" height="190" rx="6" fill="#2b2a27" stroke="#3c3a35" strokeWidth="3" />
      <line x1="505" y1="24" x2="505" y2="214" stroke="#3c3a35" strokeWidth="3" />
      {/* Arcade Cabinet Silhouette */}
      <path d="M270 110 L355 110 L362 175 L348 195 L348 310 L276 310 L276 195 L264 175 Z" fill="#171615" stroke="#3a3834" strokeWidth="3" />
      <rect x="282" y="122" width="60" height="44" rx="3" fill="#94b5c4" fillOpacity="0.28" stroke="#94b5c4" strokeWidth="2" />
      {/* Pilot Seated */}
      <path d="M170 310 L195 215 L255 215 L268 310 Z" fill="#252422" stroke="#121110" strokeWidth="3" />
      <circle cx="215" cy="176" r="24" fill="#d9a982" stroke="#121110" strokeWidth="3" />
      <path d="M192 174 C194 146, 238 144, 240 174 Z" fill="#3a2419" />
    </svg>
  );
}
