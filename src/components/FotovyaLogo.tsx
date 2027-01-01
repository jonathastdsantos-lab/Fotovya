interface FotovyaLogoProps {
  className?: string;
  showText?: boolean;
  darkBackground?: boolean;
}

export function FotovyaLogo({
  className = 'h-9 w-9',
  showText = true,
  darkBackground = false,
}: FotovyaLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect width="48" height="48" rx="12" fill="#062044" />
        {/* Sol */}
        <circle cx="24" cy="18" r="8" fill="url(#fotovyaSunGrad)" />
        <path
          d="M24 6V8.5M14.5 10L16.3 11.8M33.5 10L31.7 11.8M11 18H13.5M34.5 18H37"
          stroke="#FFB703"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Painel fotovoltaico */}
        <path
          d="M11 27L15 39H33L37 27H11Z"
          fill="#0B4DA2"
          stroke="#FFA000"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 27L21 39M28.5 27L27 39M13.2 33H34.8"
          stroke="#EFF6FF"
          strokeOpacity="0.88"
          strokeWidth="1.4"
        />
        <defs>
          <linearGradient
            id="fotovyaSunGrad"
            x1="16"
            y1="10"
            x2="32"
            y2="26"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#FFB703" />
            <stop offset="1" stopColor="#FFA000" />
          </linearGradient>
        </defs>
      </svg>

      {showText && (
        <span className="text-left leading-tight">
          <span
            className={`block text-xl font-extrabold italic tracking-tight ${
              darkBackground ? 'text-white' : 'text-fotovya-navy'
            }`}
          >
            Foto<span className="text-fotovya-solar">vya</span>
          </span>
          <span
            className={`block text-[10px] font-medium tracking-wide ${
              darkBackground ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Seu projeto solar começa aqui.
          </span>
        </span>
      )}
    </span>
  );
}
