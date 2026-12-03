import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
  durationMs?: number;
}

export function SplashScreen({ onComplete, durationMs = 3000 }: SplashScreenProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadingOut(true);
    }, Math.max(0, durationMs - 250));

    const doneTimer = setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [durationMs, onComplete]);

  return (
    <div
      aria-label="St.George Bank Splash Screen"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#89C732] transition-opacity duration-250 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <img
        src="/assets/aistudio/images__33__6eab66e1.jpeg"
        alt="St.George Bank"
        referrerPolicy="no-referrer"
        className="w-40 h-40 sm:w-48 sm:h-48 object-contain rounded-3xl select-none"
      />
    </div>
  );
}
