// Hand-crafted luxury white rose, eucalyptus leaf, and champagne-gold filigree SVG motifs

export function WhiteRose({ size = 86, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="petalIvory" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#FAF5EB" />
          <stop offset="100%" stopColor="#EADBC2" />
        </radialGradient>
        <radialGradient id="roseCore" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5E6C8" />
          <stop offset="100%" stopColor="#FFFDF9" />
        </radialGradient>
        <linearGradient id="leafSage" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B8C0A8" />
          <stop offset="100%" stopColor="#8B967A" />
        </linearGradient>
      </defs>

      {/* Delicate leaves */}
      <path d="M26 76 C12 62, 14 44, 30 40 C36 52, 34 66, 26 76Z" fill="url(#leafSage)" opacity="0.55" />
      <path d="M94 76 C108 62, 106 44, 90 40 C84 52, 86 66, 94 76Z" fill="url(#leafSage)" opacity="0.55" />
      <path d="M60 98 C46 112, 32 104, 34 90 C44 86, 54 90, 60 98Z" fill="url(#leafSage)" opacity="0.45" />
      <path d="M60 98 C74 112, 88 104, 86 90 C76 86, 66 90, 60 98Z" fill="url(#leafSage)" opacity="0.45" />

      {/* Outer petals */}
      <path d="M60 16 C76 14, 90 26, 86 44 C76 48, 44 48, 34 44 C30 26, 44 14, 60 16Z" fill="url(#petalIvory)" stroke="#D4B87C" strokeWidth="0.6" />
      <path d="M22 50 C18 68, 28 84, 46 82 C52 70, 50 48, 38 40 C28 40, 24 44, 22 50Z" fill="url(#petalIvory)" stroke="#D4B87C" strokeWidth="0.6" />
      <path d="M98 50 C102 68, 92 84, 74 82 C68 70, 70 48, 82 40 C92 40, 96 44, 98 50Z" fill="url(#petalIvory)" stroke="#D4B87C" strokeWidth="0.6" />
      <path d="M36 86 C48 100, 72 100, 84 86 C78 72, 42 72, 36 86Z" fill="url(#petalIvory)" stroke="#D4B87C" strokeWidth="0.6" />

      {/* Mid petals */}
      <path d="M60 28 C73 28, 82 38, 78 52 C68 58, 52 58, 42 52 C38 38, 47 28, 60 28Z" fill="url(#petalIvory)" stroke="#C9A84C" strokeWidth="0.55" />
      <path d="M36 52 C36 68, 48 78, 62 74 C66 64, 58 46, 46 44 C40 44, 36 48, 36 52Z" fill="url(#petalIvory)" stroke="#C9A84C" strokeWidth="0.55" />
      <path d="M84 52 C84 68, 72 78, 58 74 C54 64, 62 46, 74 44 C80 44, 84 48, 84 52Z" fill="url(#petalIvory)" stroke="#C9A84C" strokeWidth="0.55" />

      {/* Inner rose heart */}
      <circle cx="60" cy="56" r="14" fill="url(#roseCore)" stroke="#C9A84C" strokeWidth="0.6" />
      <path d="M52 56 C52 49, 68 49, 68 56 C68 63, 55 64, 55 57 C55 53, 63 53, 63 57" stroke="#C9A84C" strokeWidth="0.7" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function FloralCorner({ position = 'top-left', className = '' }) {
  const transforms = {
    'top-left': '',
    'top-right': 'scale(-1, 1)',
    'bottom-left': 'scale(1, -1)',
    'bottom-right': 'scale(-1, -1)',
  };

  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ transform: transforms[position] || undefined }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="cornerPetal" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="75%" stopColor="#F9F3E7" />
          <stop offset="100%" stopColor="#E6D5B8" />
        </radialGradient>
      </defs>
      {/* Gold botanical vine */}
      <path d="M12 140 C16 86, 48 36, 138 14" stroke="#C9A84C" strokeWidth="1" opacity="0.55" />
      <path d="M22 108 C42 98, 54 84, 60 66" stroke="#C9A84C" strokeWidth="0.8" opacity="0.45" />
      <path d="M62 56 C86 58, 102 46, 114 32" stroke="#C9A84C" strokeWidth="0.8" opacity="0.45" />

      {/* Sage leaves */}
      <path d="M22 120 C6 112, 6 96, 22 92 C28 104, 28 112, 22 120Z" fill="#9DA78D" opacity="0.45" />
      <path d="M74 34 C72 16, 88 10, 98 24 C90 32, 82 36, 74 34Z" fill="#9DA78D" opacity="0.45" />
      <path d="M116 20 C122 8, 138 8, 142 20 C134 26, 124 26, 116 20Z" fill="#9DA78D" opacity="0.4" />

      {/* Main corner white rose */}
      <g transform="translate(14, 14)">
        <circle cx="30" cy="30" r="21" fill="url(#cornerPetal)" stroke="#D1B375" strokeWidth="0.7" />
        <circle cx="24" cy="24" r="14" fill="url(#cornerPetal)" stroke="#C9A84C" strokeWidth="0.6" />
        <circle cx="34" cy="34" r="12" fill="url(#cornerPetal)" stroke="#C9A84C" strokeWidth="0.6" />
        <circle cx="30" cy="30" r="7.5" fill="#FAF2E4" stroke="#C9A84C" strokeWidth="0.65" />
        <path d="M26 30 C26 26, 34 26, 34 30 C34 33, 28 34, 28 30" stroke="#C9A84C" strokeWidth="0.7" />
      </g>

      {/* Secondary small buds */}
      <circle cx="76" cy="40" r="10" fill="url(#cornerPetal)" stroke="#C9A84C" strokeWidth="0.6" />
      <circle cx="76" cy="40" r="4" fill="#F2E2C4" stroke="#C9A84C" strokeWidth="0.5" />
      <circle cx="34" cy="82" r="9" fill="url(#cornerPetal)" stroke="#C9A84C" strokeWidth="0.6" />
      <circle cx="34" cy="82" r="3.5" fill="#F2E2C4" stroke="#C9A84C" strokeWidth="0.5" />

      {/* Tiny gold pearl accents */}
      <circle cx="102" cy="24" r="2" fill="#C9A84C" opacity="0.65" />
      <circle cx="24" cy="108" r="2" fill="#C9A84C" opacity="0.65" />
    </svg>
  );
}

export function FloralTop({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 my-4 ${className}`} aria-hidden="true">
      <span className="h-px w-16 sm:w-28 bg-gradient-to-r from-transparent via-[#d4b673] to-[#c9a84c]" />
      <WhiteRose size={44} className="shrink-0 drop-shadow-sm" />
      <span className="h-px w-16 sm:w-28 bg-gradient-to-l from-transparent via-[#d4b673] to-[#c9a84c]" />
    </div>
  );
}

export function FloralBottom({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 my-4 ${className}`} aria-hidden="true">
      <span className="h-px w-14 sm:w-24 bg-gradient-to-r from-transparent to-[#c9a84c]/70" />
      <span className="w-1.5 h-1.5 rotate-45 bg-[#c9a84c]/70" />
      <span className="w-2 h-2 rounded-full border border-[#c9a84c]/80 bg-[#fffdf8]" />
      <span className="w-1.5 h-1.5 rotate-45 bg-[#c9a84c]/70" />
      <span className="h-px w-14 sm:w-24 bg-gradient-to-l from-transparent to-[#c9a84c]/70" />
    </div>
  );
}

export function GoldWaxSeal({ monogram = 'A & A', size = 88 }) {
  return (
    <div
      className="relative inline-flex items-center justify-center rounded-full shadow-lg select-none"
      style={{
        width: size,
        height: size,
        background:
          'radial-gradient(circle at 32% 30%, #f1d893 0%, #c9a84c 48%, #9b792a 85%, #7f601d 100%)',
        boxShadow:
          '0 10px 28px rgba(154,122,47,0.38), inset 0 2px 5px rgba(255,255,255,0.5), inset 0 -4px 8px rgba(70,50,12,0.35)',
      }}
    >
      <div
        className="flex items-center justify-center rounded-full border border-[#fff7dc]/55"
        style={{ width: size - 14, height: size - 14 }}
      >
        <span className="font-script text-2xl text-[#fffdf7] tracking-wider drop-shadow">
          {monogram}
        </span>
      </div>
    </div>
  );
}
