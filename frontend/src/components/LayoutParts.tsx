import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`flex items-center gap-3 ${className}`}
      style={{ textDecoration: "none" }}
    >
      <svg
        width="40"
        height="28"
        viewBox="0 0 44 30"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_0_10px_rgba(56,189,248,0.65)] flex-shrink-0"
      >
        <path
          d="M3 9C9 3 16 3 22 7C28 11 35 11 41 6"
          stroke="#7dd3fc"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M2 16.5C8 10.5 15.5 10.5 22 14.5C28.5 18.5 35.5 18.5 42 13.5"
          stroke="#38bdf8"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M3 24C9 18 16 18 22 22C28 26 35 26 41 21"
          stroke="#0284c7"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-bold tracking-[0.14em] text-lg sm:text-xl text-white">
        FLOOD<span className="text-[#38bdf8] text-glow">GUARD</span>
      </span>
    </Link>
  );
}

export function WaveFooter({ showDots = false }: { showDots?: boolean }) {
  return (
    <footer className="relative w-full h-[96px] flex-shrink-0 mt-auto overflow-hidden select-none">
      <svg
        width="100%"
        height="96"
        viewBox="0 0 1440 96"
        preserveAspectRatio="none"
        fill="none"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="fgWave1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="fgWave2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#0284c7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <path
          d="M0,48 C220,10 410,85 680,45 C950,5 1180,82 1440,38 L1440,96 L0,96 Z"
          fill="url(#fgWave1)"
        />
        <path
          d="M0,62 C260,22 480,92 760,54 C1040,18 1240,80 1440,52 L1440,96 L0,96 Z"
          fill="#0a2547"
          opacity="0.85"
        />
        <path
          d="M0,48 C220,10 410,85 680,45 C950,5 1180,82 1440,38"
          stroke="url(#fgWave2)"
          strokeWidth="2.5"
          fill="none"
        />
        <path
          d="M0,66 C280,28 500,88 790,56 C1060,26 1250,76 1440,54"
          stroke="#38bdf8"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          fill="none"
        />
      </svg>

      <div className="relative z-10 h-full max-w-[1440px] mx-auto flex items-end justify-between px-6 lg:px-10 pb-5">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#cbd5e1]">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          </svg>
          <span>Smarter Flood Management. A Safer Tomorrow.</span>
        </div>

        {showDots && (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
            <span className="w-2 h-2 rounded-full border border-[#64748b]" />
            <span className="w-2 h-2 rounded-full border border-[#64748b]" />
          </div>
        )}
      </div>
    </footer>
  );
}
