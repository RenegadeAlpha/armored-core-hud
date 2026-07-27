export function FrameSchematic() {
  return (
    <div className="schematic" aria-hidden>
      <svg viewBox="0 0 200 280" className="schematic-svg">
        <defs>
          <linearGradient id="armorFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(232,93,42,0.25)" />
            <stop offset="100%" stopColor="rgba(61,154,143,0.12)" />
          </linearGradient>
        </defs>
        {/* Head */}
        <path
          d="M88 28 L112 28 L118 48 L100 56 L82 48 Z"
          fill="url(#armorFill)"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        {/* Core */}
        <path
          d="M70 58 L130 58 L142 110 L130 150 L70 150 L58 110 Z"
          fill="url(#armorFill)"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle cx="100" cy="100" r="14" fill="none" stroke="#E85D2A" strokeWidth="1.4" />
        <circle cx="100" cy="100" r="5" fill="#E85D2A" opacity="0.8" />
        {/* Arms */}
        <path d="M58 70 L28 95 L22 130 L40 125 L58 100 Z" fill="url(#armorFill)" stroke="currentColor" strokeWidth="1.2" />
        <path d="M142 70 L172 95 L178 130 L160 125 L142 100 Z" fill="url(#armorFill)" stroke="currentColor" strokeWidth="1.2" />
        {/* Legs */}
        <path d="M74 150 L62 210 L70 250 L88 248 L92 180 Z" fill="url(#armorFill)" stroke="currentColor" strokeWidth="1.2" />
        <path d="M126 150 L138 210 L130 250 L112 248 L108 180 Z" fill="url(#armorFill)" stroke="currentColor" strokeWidth="1.2" />
        {/* Thruster glow */}
        <ellipse cx="100" cy="155" rx="10" ry="6" fill="#3D9A8F" opacity="0.45" />
        {/* Joint markers */}
        <circle cx="58" cy="78" r="2.5" fill="#5A9E9A" />
        <circle cx="142" cy="78" r="2.5" fill="#5A9E9A" />
        <circle cx="82" cy="155" r="2.5" fill="#5A9E9A" />
        <circle cx="118" cy="155" r="2.5" fill="#5A9E9A" />
      </svg>
      <div className="schematic-label">ASSEMBLY VIEW // TETRAPOD-READY</div>
    </div>
  )
}
