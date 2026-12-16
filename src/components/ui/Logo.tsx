import { SITE_CONFIG } from '../../config/site';

export function Logo() {
  return (
    <div className="flex select-none items-center gap-2.5 shrink-0" aria-label={SITE_CONFIG.name}>
      {/* NetlistLab "N" Circuit Mark */}
      <svg
        viewBox="0 0 120 110"
        className="h-8 w-auto md:h-9"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={SITE_CONFIG.name}
      >
        <defs>
          <linearGradient id="netlistBlueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#18b4ff" />
            <stop offset="100%" stopColor="#0066ff" />
          </linearGradient>
        </defs>

        {/* Bottom-left PCB traces */}
        <path
          d="M 28 74 L 18 84 L 18 96"
          className="stroke-slate-300 dark:stroke-zinc-600"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="18"
          cy="99"
          r="4"
          className="stroke-slate-300 dark:stroke-zinc-600"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M 42 74 L 30 86 L 30 98"
          stroke="#0ea5e9"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="30" cy="102" r="4" stroke="#0ea5e9" strokeWidth="3" fill="none" />

        {/* Top-right PCB traces */}
        <path
          d="M 68 46 L 80 34 L 80 20"
          stroke="#0ea5e9"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="80" cy="16" r="4" stroke="#0ea5e9" strokeWidth="3" fill="none" />
        <path
          d="M 80 46 L 95 31 L 95 16"
          className="stroke-slate-300 dark:stroke-zinc-600"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="95"
          cy="12"
          r="4"
          className="stroke-slate-300 dark:stroke-zinc-600"
          strokeWidth="3"
          fill="none"
        />

        {/* Inner curved blue fold on left leg */}
        <path
          d="M 28 42 C 28 32, 38 30, 44 38 L 44 64 L 28 64 Z"
          fill="url(#netlistBlueGrad)"
        />

        {/* Right vertical blue bar */}
        <path
          d="M 74 44 L 90 30 L 90 88 C 90 93, 85 96, 80 93 L 74 88 Z"
          fill="url(#netlistBlueGrad)"
        />

        {/* Main N ribbon (left leg + diagonal) */}
        <path
          d="M 28 24 C 28 19, 34 17, 39 20 L 74 62 L 74 88 L 44 52 L 44 82 L 28 66 Z"
          className="fill-slate-900 dark:fill-white"
        />
      </svg>

      {/* Subtle vertical divider */}
      <div className="h-7 w-px bg-slate-200 dark:bg-zinc-800" aria-hidden="true" />

      {/* Wordmark + </> + Subtext */}
      <div className="flex flex-col leading-none">
        <div className="flex items-start gap-0.5">
          <span className="text-base font-extrabold tracking-tight text-[#09090b] dark:text-white md:text-lg">
            Netlist<span className="text-[#DC2626] dark:text-[#F43F5E]">Lab</span>
          </span>
          <svg
            viewBox="0 0 24 16"
            className="mt-0.5 h-3 w-4 text-[#DC2626] dark:text-[#F43F5E]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M 7 4 L 2 8 L 7 12 M 17 4 L 22 8 L 17 12 M 13.5 2.5 L 10.5 13.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="mt-0.5 text-[7px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-zinc-400">
          Projects <span className="text-[#0069FD]">•</span> Skills{' '}
          <span className="text-[#DC2626] dark:text-[#F43F5E]">•</span> Collaboration
        </span>
      </div>
    </div>
  );
}
