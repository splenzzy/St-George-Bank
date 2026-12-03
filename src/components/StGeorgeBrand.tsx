import React from 'react';

export function StGeorgeDragonMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Stylized St.George dragon head matching the uploaded logo */}
      <path
        d="M23 56C20 43 21 30 28 21C25 18 22 14 21 9C25 12 29 14 33 14C35 10 38 6 43 3C41 9 41 13 43 17C47 19 48 24 50 28C54 29 58 32 58 36C58 40 54 42 50 42C47 42 44 40 42 38C45 43 49 45 53 45C49 48 43 48 39 45C36 42 34 39 32 39C29 39 28 45 30 56H23Z"
        fill="#74B71B"
      />
      <path
        d="M22 55C19.5 42 21 29 27.5 21.5M21.5 28C16 27 12 24 9 19C14 21 18 21.5 23 20.5M20 36C15 36 11 34 8 31C12.5 32 16 32 20 31M22 44C17 45 13 44 10 42C14 42 17.5 41.5 21 40M28 21C25 17.5 23 13.5 22 9.5C26 12.5 29.5 14 33.5 14C35.5 9.5 38.5 5.5 43 3C40.5 9 40.5 14 42.5 18C46.5 20 48 25 50 28C54 29 57.5 32 57.5 35.5C57.5 39 54 41.5 50 41.5C47 41.5 44.5 39.5 42.5 37.5M40 44C44.5 47 49.5 47 53 44.5C47.5 44.5 44 42.5 41 38.5C38 35 33 34.5 30 37.5C27.5 40 27 46 30.5 55.5"
        stroke="#0A3B23"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="38.5" cy="23.5" r="2.3" fill="#0A3B23" />
      <circle cx="52.5" cy="34.5" r="1.4" fill="#0A3B23" />
    </svg>
  );
}

export function StGeorgeWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-1.5 select-none whitespace-nowrap shrink-0">
      <StGeorgeDragonMark className={compact ? 'w-7 h-7' : 'w-8 h-8'} />
      <div className="relative flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-[-0.03em] text-[#D71518] ${
            compact ? 'text-[19px]' : 'text-[21px]'
          }`}
        >
          st.george
        </span>
        {/* Signature golden yellow brushstroke under "st." */}
        <svg
          viewBox="0 0 60 8"
          className="w-8 h-1.5 -mt-0.5 ml-0.5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 5.5C15 2.5 36 2 58 3.5"
            stroke="#FDB913"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

export function StGeorgeAppLogo({ className = 'w-11 h-11 rounded-xl' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#74B71B] shrink-0 ${className}`}>
      <img
        src="/assets/aistudio/images__33__6eab66e1.jpeg"
        alt="St.George Bank logo"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function StGeorgePolygonalBackdrop({ showDragon = true }: { showDragon?: boolean }) {
  return (
    <div className="relative w-full h-full overflow-hidden sg-poly-bg select-none">
      {/* Faceted geometric SVG overlay matching St.George lime-green triangles */}
      <svg
        viewBox="0 0 400 400"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-55"
        aria-hidden="true"
      >
        <polygon points="0,0 140,0 70,120" fill="#89CF29" />
        <polygon points="140,0 280,0 210,110" fill="#6BB116" />
        <polygon points="280,0 400,0 400,130 210,110" fill="#7EC322" />
        <polygon points="0,0 70,120 0,210" fill="#63A811" />
        <polygon points="70,120 210,110 130,240" fill="#81C724" />
        <polygon points="210,110 400,130 300,260" fill="#5FA30F" />
        <polygon points="0,210 130,240 40,360" fill="#77BE1E" />
        <polygon points="130,240 300,260 220,400" fill="#6AAEE1" fillOpacity="0" />
        <polygon points="130,240 300,260 210,400" fill="#84CA26" />
        <polygon points="300,260 400,130 400,400 210,400" fill="#599A0D" />
        <polygon points="0,210 40,360 0,400" fill="#58970D" />
        <polygon points="40,360 130,240 210,400 0,400" fill="#6EB518" />
      </svg>

      {showDragon && (
        <div
          className="absolute inset-x-0 bottom-0 h-[310px] pointer-events-none flex justify-end items-end overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 18%, black 35%)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 18%, black 35%)',
          }}
        >
          <img
            src="/assets/aistudio/e84dd93f0ede6d8bd1848a67aa6f6c9e_screen_3ab33bba.png"
            alt="St.George Dragon mascot"
            referrerPolicy="no-referrer"
            className="w-full max-w-[430px] h-[520px] object-cover object-bottom opacity-95 mix-blend-normal"
          />
        </div>
      )}
    </div>
  );
}
