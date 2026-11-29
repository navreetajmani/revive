import { Icon } from './Icon'

/**
 * Opening illustrations for Revive, in the brand blue, yellow and ivory.
 * A sun rising over layered hills, with a path leading back to it.
 */
export function WelcomeArt() {
  return (
    <div className="welcome-art" aria-hidden="true">
      <svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="wa-sky" cx="50%" cy="72%" r="75%">
            <stop offset="0" stopColor="#3f68d6" />
            <stop offset=".55" stopColor="#2148b6" />
            <stop offset="1" stopColor="#173586" />
          </radialGradient>
          <linearGradient id="wa-path" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#faf8f4" stopOpacity=".35" />
            <stop offset="1" stopColor="#faf8f4" />
          </linearGradient>
          <clipPath id="wa-clip"><rect width="360" height="300" rx="30" /></clipPath>
        </defs>
        <g clipPath="url(#wa-clip)">
          <rect width="360" height="300" fill="url(#wa-sky)" />
          {/* slowly turning sun rays */}
          <g className="wa-rays" stroke="#f5dd69" strokeWidth="2" strokeLinecap="round" strokeOpacity=".22">
            {Array.from({ length: 16 }, (_, i) => {
              const a = (i / 16) * Math.PI * 2
              const [x1, y1, x2, y2] = [180 + Math.cos(a) * 92, 196 + Math.sin(a) * 92, 180 + Math.cos(a) * (i % 2 ? 118 : 132), 196 + Math.sin(a) * (i % 2 ? 118 : 132)]
              return <line key={i} x1={x1.toFixed(1)} y1={y1.toFixed(1)} x2={x2.toFixed(1)} y2={y2.toFixed(1)} />
            })}
          </g>
          {/* drifting clouds */}
          <g fill="#f4f6fb" className="wa-cloud c1" opacity=".22">
            <ellipse cx="70" cy="92" rx="34" ry="11" /><ellipse cx="86" cy="84" rx="18" ry="11" />
          </g>
          <g fill="#f4f6fb" className="wa-cloud c2" opacity=".16">
            <ellipse cx="290" cy="128" rx="28" ry="9" /><ellipse cx="278" cy="121" rx="14" ry="9" />
          </g>
          {/* birds */}
          <g className="wa-birds" fill="none" stroke="#f4f6fb" strokeWidth="1.8" strokeLinecap="round" opacity=".7">
            <path className="wa-bird b1" d="M118 128 q5 -5 10 0 q5 -5 10 0" />
            <path className="wa-bird b2" d="M142 116 q4 -4 8 0 q4 -4 8 0" />
          </g>
          {/* light rings around the sun */}
          <g className="wa-rings" fill="none" stroke="#f5dd69">
            <circle cx="180" cy="196" r="112" strokeOpacity=".16" strokeWidth="1.5" />
            <circle cx="180" cy="196" r="150" strokeOpacity=".1" strokeWidth="1.5" strokeDasharray="4 8" />
            <circle cx="180" cy="196" r="190" strokeOpacity=".07" strokeWidth="1.5" />
          </g>
          {/* rising sun */}
          <g className="wa-sun">
            <circle cx="180" cy="196" r="74" fill="#f5dd69" />
            <circle cx="180" cy="196" r="74" fill="none" stroke="#fff3b8" strokeWidth="6" strokeOpacity=".5" />
          </g>
          {/* hills */}
          <path className="wa-hill h1" d="M0 210 C 60 176 118 186 170 206 C 226 228 292 182 360 196 V300 H0Z" fill="#4a72dc" />
          <path className="wa-hill h2" d="M0 236 C 70 210 132 226 190 238 C 252 250 306 222 360 228 V300 H0Z" fill="#2f57c4" />
          <path className="wa-hill h3" d="M0 262 C 80 246 150 256 200 264 C 262 274 318 254 360 258 V300 H0Z" fill="#173586" />
          {/* winding path back to the sun */}
          <path d="M150 300 C 170 276 206 266 196 250 C 188 238 166 236 176 222 C 182 214 186 210 182 206 L 186 206 C 194 214 194 222 188 230 C 182 240 210 246 218 258 C 228 276 214 290 232 300 Z" fill="url(#wa-path)" />
          <path className="wa-dashes" d="M191 296 C 204 282 212 270 202 258 C 192 246 178 238 184 224" fill="none" stroke="#f5dd69" strokeWidth="2.4" strokeDasharray="5 7" strokeLinecap="round" opacity=".9" />
          {/* sprout in the foreground */}
          <g className="wa-sprout-grow"><g className="wa-sprout">
            <path d="M62 300 V 252" stroke="#faf8f4" strokeWidth="4" strokeLinecap="round" />
            <path d="M62 266 C 40 266 30 250 30 236 C 48 236 62 246 62 266 Z" fill="#f5dd69" />
            <path d="M62 256 C 82 256 96 240 96 222 C 74 222 62 236 62 256 Z" fill="#f5dd69" />
          </g></g>
          {/* twinkles */}
          <g fill="#fff3b8" className="wa-twinkle">
            <path d="M232 108 l3 -9 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 z" />
            <path d="M318 74 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 z" />
            <path d="M40 150 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 z" />
            <circle cx="268" cy="104" r="2.5" />
            <circle cx="96" cy="118" r="2" />
          </g>
        </g>
      </svg>
      <span className="wa-chip chip-1"><Icon name="palette" size={19} /></span>
      <span className="wa-chip chip-2"><Icon name="music" size={19} /></span>
      <span className="wa-chip chip-3"><Icon name="camera" size={19} /></span>
      <span className="wa-logo" aria-label="Revive"><span className="logo-mark"><b>R</b></span><span>REVIVE</span></span>
    </div>
  )
}

/** A seedling breaking through the soil, for the "it's okay" screen. */
export function ReassureArt() {
  return (
    <div className="reassure-art2" aria-hidden="true">
      <svg viewBox="0 0 220 200">
        <defs><clipPath id="ra-clip"><circle cx="110" cy="100" r="92" /></clipPath></defs>
        <circle cx="110" cy="100" r="92" fill="#2148b6" />
        <circle cx="110" cy="100" r="92" fill="none" stroke="#f5dd69" strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="4 7" transform="scale(1.08) translate(-8 -7.5)" />
        <g clipPath="url(#ra-clip)">
          <circle cx="62" cy="58" r="18" fill="#f5dd69" />
          <path d="M18 138 C 60 118 160 118 202 138 L 202 200 L 18 200 Z" fill="#173586" />
          <path d="M44 152 C 76 138 144 138 176 152" fill="none" stroke="#faf8f4" strokeOpacity=".18" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="ra-seedling">
          <path d="M110 140 V 92" stroke="#faf8f4" strokeWidth="5" strokeLinecap="round" />
          <path d="M110 112 C 82 112 70 92 70 76 C 94 76 110 90 110 112 Z" fill="#f5dd69" />
          <path d="M110 100 C 136 100 152 80 150 62 C 124 62 110 78 110 100 Z" fill="#fff3b8" />
        </g>
        <g fill="#fff3b8" className="wa-twinkle">
          <path d="M168 44 l2.5 -7 l2.5 7 l7 2.5 l-7 2.5 l-2.5 7 l-2.5 -7 l-7 -2.5 z" />
          <circle cx="178" cy="108" r="2.5" />
          <circle cx="44" cy="100" r="2" />
        </g>
      </svg>
    </div>
  )
}
