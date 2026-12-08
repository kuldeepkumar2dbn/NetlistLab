export function Logo() {
  return (
    <div className="flex select-none items-center gap-2.5 shrink-0">
      <svg
        viewBox="0 0 160 120"
        className="h-8 w-auto md:h-9"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Blue swooshes / orbits */}
        <path
          d="M 52 108 C 22 108, 18 84, 38 64 C 43 59, 50 54, 57 51"
          stroke="#0084ff"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 102 24 C 132 24, 136 48, 116 68 C 111 73, 104 78, 97 81"
          stroke="#0084ff"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        {/* Main P Body */}
        <path
          d="M 55 106 
             L 75 42
             L 52 42 
             C 52 42, 60 18, 104 18 
             C 134 18, 142 42, 115 62 
             C 106 69, 90 73, 75 73 
             L 64 106 Z"
          className="fill-slate-900 dark:fill-white"
        />
        {/* Internal Play Triangle */}
        <path d="M 88 34 L 98 40 L 88 46 Z" fill="#0084ff" />
        {/* Code brackets </> inside bottom of P */}
        <path
          d="M 76 84 L 70 88 L 76 92 M 88 84 L 94 88 L 88 92 M 83 82 L 80 94"
          stroke="#0084ff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white md:text-base">
          Project <span className="text-[#3b82f6]">Showcase</span>
        </span>
        <span className="mt-0.5 text-[7.5px] font-medium uppercase tracking-widest text-slate-500 dark:text-zinc-400">
          Build • Showcase • Learn
        </span>
      </div>
    </div>
  );
}
