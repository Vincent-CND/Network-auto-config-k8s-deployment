const range = (n: number) => Array.from({ length: n }, (_, i) => i)

export function HardwareDefs() {
  return (
    <defs>
      <linearGradient id="top" x1="0" x2=".95" y1=".1" y2=".8">
        <stop stopColor="#406582" />
        <stop offset=".35" stopColor="#1f4059" />
        <stop offset=".85" stopColor="#142940" />
        <stop offset="1" stopColor="#24465b" />
      </linearGradient>
      <linearGradient id="front">
        <stop stopColor="#152838" />
        <stop offset=".94" stopColor="#0c1a29" />
        <stop offset="1" stopColor="#284357" />
      </linearGradient>
      <linearGradient id="right">
        <stop stopColor="#0a1828" />
        <stop offset="1" stopColor="#122334" />
      </linearGradient>
      <linearGradient id="rim">
        <stop stopColor="#6696aa" />
        <stop offset=".52" stopColor="#b0e1e9" />
        <stop offset="1" stopColor="#345476" />
      </linearGradient>
      <radialGradient id="aura">
        <stop stopColor="#58c5ff" stopOpacity=".4" />
        <stop offset="1" stopColor="#3abfff" stopOpacity="0" />
      </radialGradient>
      <filter id="halo" x="-60%" y="-100%" width="220%" height="300%">
        <feGaussianBlur stdDeviation="3.5" />
      </filter>
      <pattern id="vents" width="5" height="4" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.25" fill="#030d16" />
      </pattern>
      <g id="unit" strokeLinejoin="round">
        <path d="M-126 0V30L0 93 126 30V0Z" fill="#020c18" stroke="#264257" />
        <path d="M-122 30 0 91 122 30" stroke="#008be6" fill="none" strokeWidth="8" filter="url(#halo)" />
        <path d="M-122 30 0 91 122 30" stroke="#42ffda" fill="none" strokeWidth="2" />
        <path
          d="M-130 0V25Q-130 28 -126 30L-4 91Q0 93 4 91L126 30Q130 28 130 25V0Z"
          fill="#102539"
          stroke="#3b6379"
        />
        <g transform="translate(-130 0) skewY(26.565)">
          <rect width="130" height="26" fill="url(#front)" />
          <rect x="7" y="6" width="85" height="15" rx="1" stroke="#314e61" fill="#050e16" />
          {range(8).map((i) => (
            <g key={i} transform={'translate(' + (10 + i * 10) + ' 8)'}>
              <path d="M0 0h8v8H6v2H2V8H0z" fill="#060d17" stroke="#628399" strokeWidth=".7" />
              <path d="M1 1h6" stroke={i % 3 ? '#52ffdb' : '#196978'} strokeWidth="1.5" />
            </g>
          ))}
          <path d="M99 10h7m3 0h7m-17 5h7" stroke="#40ffdf" strokeWidth="2" />
          <circle cx="120" cy="14" r="1" fill="#62879b" />
        </g>
        <g transform="translate(0 65) skewY(-26.565)">
          <rect width="130" height="26" fill="url(#right)" />
          <rect x="13" y="6" width="78" height="16" fill="url(#vents)" />
          {range(3).map((i) => (
            <circle key={i} cx={100 + i * 7} cy="13" r="1.8" fill={i === 2 ? '#1a4f5c' : '#43f8e4'} />
          ))}
        </g>
        <path
          d="M-127 -3 -5 -64Q0 -66 5 -64L127 -3Q133 0 127 3L5 64Q0 66 -5 64L-127 3Q-133 0 -127 -3Z"
          fill="url(#top)"
          stroke="url(#rim)"
          strokeWidth="1.4"
        />
        <path d="M-117 0 0 -58 117 0 0 58Z" stroke="#80cce3" strokeOpacity=".22" fill="none" />
        {[-1, 1].map((side) => (
          <g key={side} transform={'scale(' + side + ' 1)'}>
            {range(9).map((i) => (
              <path key={i} d={`M${51 + i * 4} ${-25 + i * 2}l-20 10`} stroke="#071827" strokeWidth="2.3" />
            ))}
            <circle cx="107" cy="0" r="1.6" fill="#aad0de" />
          </g>
        ))}
      </g>
    </defs>
  )
}

export function Hardware({ layers = 1, router = false }: { layers?: number; router?: boolean }) {
  const high = 49 + (layers - 1) * 39
  return (
    <g>
      <ellipse rx="186" ry="78" fill="url(#aura)" />
      <path d="M-141 0 0 71 141 0 0 -71Z" fill="#07101e" stroke="#1b6171" strokeWidth="2" />
      {range(layers).map((i) => (
        <use key={i} href="#unit" y={-49 - i * 39} />
      ))}
      <g
        transform={`translate(0 ${-high}) scale(1 .5) rotate(45)`}
        fill="none"
        stroke="#94fff4"
        strokeWidth="4"
        strokeLinejoin="round"
      >
        {router ? (
          [0, 90, 180, 270].map((deg) => (
            <path key={deg} transform={'rotate(' + deg + ')'} d="M7 0H35M24 -10 35 0 24 10" />
          ))
        ) : (
          <>
            <path d="M-29 -11H27L17 -22M29 11H-27L-17 22" />
          </>
        )}
      </g>
    </g>
  )
}
