import { SITE_CONFIG } from '../../config/site';

export function Logo() {
  return (
    <div className="flex select-none items-center gap-2.5 shrink-0" aria-label={SITE_CONFIG.name}>
      {/* NetlistLab "N" Brand Mark */}
      <img
        src="/netlistlab-logo.png"
        alt={SITE_CONFIG.name}
        className="h-9 w-9 shrink-0 object-contain md:h-10 md:w-10"
      />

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
