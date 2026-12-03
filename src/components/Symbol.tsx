export function Symbol({ name, className = '' }: { name: string; className?: string }) {
  return (
    <svg
      className={`symbol ${className}`}
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      {name === 'pillars' ? (
        <>
          <path d="M19 20h42M14 60h52M22 20v40m12-40v40m12-40v40m12-40v40M16 16l24-8 24 8" />
          <path d="M19 29h42M19 50h42" opacity=".35" />
          <circle cx="40" cy="39" r="7" fill="var(--surface)" />
          <path d="M40 35v8m-4-4h8" />
        </>
      ) : name === 'iching' ? (
        <>
          {[20, 28, 36, 44, 52, 60].map((y, i) => (
            <g key={y}>
              {i === 1 || i === 4 ? (
                <>
                  <path d={`M20 ${y}h16M44 ${y}h16`} />
                </>
              ) : (
                <path d={`M20 ${y}h40`} />
              )}
            </g>
          ))}
          <circle cx="40" cy="40" r="32" opacity=".25" />
        </>
      ) : name === 'tarot' ? (
        <>
          <rect x="20" y="10" width="40" height="60" rx="4" />
          <rect x="24" y="14" width="32" height="52" rx="2" opacity=".4" />
          <path d="m40 23 4 12 12 5-12 5-4 12-4-12-12-5 12-5Z" />
          <circle cx="40" cy="40" r="7" />
          <path d="M29 19h3m16 42h3" />
        </>
      ) : name === 'numbers' ? (
        <>
          <circle cx="40" cy="40" r="28" />
          <path d="M28 23h24L35 58M27 43h26" />
          <circle cx="40" cy="40" r="35" strokeDasharray="1 7" opacity=".4" />
        </>
      ) : name === 'calendar' ? (
        <>
          <circle cx="40" cy="40" r="29" />
          <circle cx="40" cy="40" r="20" opacity=".35" />
          <path d="M40 11v7m0 44v7M11 40h7m44 0h7M40 40V24m0 16 12 8" />
          <circle cx="40" cy="40" r="3" fill="currentColor" />
        </>
      ) : name === 'runes' ? (
        <>
          <path d="m40 9 23 24-23 38-23-38Zm0 0v62M17 33h46M40 9 31 33l9 38 9-38Z" />
          <path d="m17 33 23 13 23-13" opacity=".5" />
        </>
      ) : name === 'stars' ? (
        <>
          <circle cx="40" cy="40" r="29" opacity=".3" />
          <path d="m24 25 28-5 10 29-24 12-20-18Z" />
          <path d="m24 25 14 36 14-41-34 23 44 6Z" opacity=".4" />
          {[
            [24, 25],
            [52, 20],
            [62, 49],
            [38, 61],
            [18, 43],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.4" fill="currentColor" />
          ))}
        </>
      ) : (
        <>
          <circle cx="40" cy="40" r="29" />
          <circle cx="40" cy="40" r="21" opacity=".4" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M40 11v8" transform={`rotate(${i * 30} 40 40)`} />
          ))}
          <path d="m40 19 6 15 15 6-15 6-6 15-6-15-15-6 15-6Z" />
          <circle cx="40" cy="40" r="4" />
        </>
      )}
    </svg>
  );
}

export function Astrolabe() {
  const zodiacs = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map(
    (symbol) => `${symbol}\uFE0E`,
  );
  return (
    <svg className="astrolabe" viewBox="0 0 480 480" aria-hidden="true" fill="none">
      <defs>
        <radialGradient id="halo">
          <stop stopColor="#c2a66c" stopOpacity=".11" />
          <stop offset="1" stopColor="#c2a66c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ring">
          <stop stopColor="#e2c78d" />
          <stop offset=".5" stopColor="#7a6949" />
          <stop offset="1" stopColor="#d9bf86" />
        </linearGradient>
      </defs>
      <circle cx="240" cy="240" r="238" fill="url(#halo)" />
      <g stroke="url(#ring)">
        <circle cx="240" cy="240" r="204" strokeOpacity=".18" />
        <circle cx="240" cy="240" r="192" strokeOpacity=".45" />
        <circle cx="240" cy="240" r="182" strokeOpacity=".3" />
        <circle cx="240" cy="240" r="145" strokeOpacity=".65" />
        <circle cx="240" cy="240" r="138" strokeOpacity=".2" />
        {Array.from({ length: 120 }, (_, i) => (
          <path
            key={i}
            d={`M240 48v${i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 4}`}
            transform={`rotate(${i * 3} 240 240)`}
            strokeOpacity={i % 10 === 0 ? 0.65 : 0.3}
          />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M240 58v37" transform={`rotate(${i * 30} 240 240)`} strokeOpacity=".22" />
        ))}
        <g strokeOpacity=".3">
          <path d="m240 102 119 207H121Z" />
          <path d="m240 378-119-207h238Z" />
          <path d="M102 240h276M240 102v276" strokeDasharray="2 5" />
          <circle cx="240" cy="240" r="98" />
          <circle cx="240" cy="240" r="61" />
        </g>
        <path d="m240 172 9 59 59 9-59 9-9 59-9-59-59-9 59-9Z" strokeOpacity=".85" />
        <circle cx="240" cy="240" r="14" strokeOpacity=".6" />
        <circle cx="240" cy="240" r="3" fill="#d2b67a" stroke="none" />
      </g>
      <g
        fill="#c9b385"
        fontSize="21"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="Georgia,serif"
      >
        {zodiacs.map((z, i) => {
          const a = ((i * 30 - 75) * Math.PI) / 180;
          return (
            <text key={z} x={240 + 164 * Math.cos(a)} y={240 + 164 * Math.sin(a)} opacity=".75">
              {z}
            </text>
          );
        })}
      </g>
      <g fill="#cbb582">
        {[
          [92, 95],
          [388, 135],
          [342, 363],
          [161, 320],
          [307, 175],
          [105, 298],
          [380, 330],
        ].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="2" />
            <path d={`M${x - 5} ${y}h10M${x} ${y - 5}v10`} stroke="#cbb582" strokeWidth=".5" opacity=".6" />
          </g>
        ))}
      </g>
      <text x="240" y="465" fill="#b4a080" opacity=".5" textAnchor="middle" fontSize="8" letterSpacing="4">
        AS ABOVE · SO BELOW
      </text>
    </svg>
  );
}
