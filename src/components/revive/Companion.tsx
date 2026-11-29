'use client'

import { useId, type CSSProperties } from 'react'

export type CompanionMood = 'idle' | 'happy' | 'run' | 'sleep'

export const companions = [
  { type: 'dog', label: 'Dog', trait: 'Bright & loyal', color: '#E7A968' },
  { type: 'cat', label: 'Cat', trait: 'Calm & curious', color: '#F5DD69' },
  { type: 'duck', label: 'Duck', trait: 'Sunny & brave', color: '#F4D95E' },
  { type: 'frog', label: 'Frog', trait: 'Easygoing & kind', color: '#8FCB78' },
]

const OUTLINE = '#3d3030'

/** Mixes a hex colour towards black (negative) or white (positive). */
function shade(hex: string, amount: number) {
  const value = parseInt(hex.replace('#', ''), 16)
  const target = amount < 0 ? 0 : 255
  const weight = Math.abs(amount)
  const channel = (shift: number) => Math.round(((value >> shift) & 255) + (target - ((value >> shift) & 255)) * weight)
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`
}

type Props = {
  type?: string
  size?: number
  color?: string
  pattern?: string
  mood?: CompanionMood
  className?: string
}

export function Companion({ type = 'cat', size = 120, color, pattern = 'Plain', mood = 'idle', className = '' }: Props) {
  const base = companions.find((item) => item.type === type) ?? companions[1]
  const fill = color || base.color
  const dark = shade(fill, -0.28)
  const light = shade(fill, 0.55)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const headClip = `milo-head-${uid}`
  const bodyClip = `milo-body-${uid}`
  const eyesClosed = mood === 'sleep'
  const eyesHappy = mood === 'happy'
  const stroke = { stroke: OUTLINE, strokeWidth: 2.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

  const eye = (cx: number, cy: number, r = 1) =>
    eyesClosed ? (
      <path d={`M${cx - 5} ${cy} Q${cx} ${cy + 4} ${cx + 5} ${cy}`} fill="none" {...stroke} />
    ) : eyesHappy ? (
      <path d={`M${cx - 5} ${cy + 1} Q${cx} ${cy - 5} ${cx + 5} ${cy + 1}`} fill="none" {...stroke} />
    ) : (
      <g className="milo-eye">
        <ellipse cx={cx} cy={cy} rx={4.6 * r} ry={6 * r} fill="#2b2222" />
        <circle cx={cx + 1.6 * r} cy={cy - 2.2 * r} r={1.8 * r} fill="#fff" />
        <circle cx={cx - 1.6 * r} cy={cy + 2.4 * r} r={0.9 * r} fill="#fff" opacity=".8" />
      </g>
    )

  return (
    <div
      className={`pet milo milo-${type} milo-${mood} ${className}`}
      style={{ width: size, height: size, '--milo': fill } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" width={size} height={size} overflow="visible">
        <defs>
          <clipPath id={headClip}><ellipse cx="60" cy="52" rx="34" ry="29" /></clipPath>
          <clipPath id={bodyClip}><ellipse cx="60" cy="90" rx="27" ry="20" /></clipPath>
        </defs>
        <ellipse className="milo-shadow" cx="60" cy="113" rx="28" ry="4.5" fill="#2a2a2a" opacity=".13" />
        <g className="milo-bob">
          {/* tail */}
          {type === 'cat' && (
            <g className="milo-tail">
              <path d="M84 98 Q106 100 101 79 Q98 69 91 73" fill="none" stroke={OUTLINE} strokeWidth="9" strokeLinecap="round" />
              <path d="M84 98 Q106 100 101 79 Q98 69 91 73" fill="none" stroke={fill} strokeWidth="4.4" strokeLinecap="round" />
            </g>
          )}
          {type === 'dog' && (
            <g className="milo-tail">
              <path d="M84 96 Q99 93 98 78" fill="none" stroke={OUTLINE} strokeWidth="9.5" strokeLinecap="round" />
              <path d="M84 96 Q99 93 98 78" fill="none" stroke={dark} strokeWidth="5" strokeLinecap="round" />
            </g>
          )}
          {type === 'duck' && <path className="milo-tail" d="M83 92 L100 83 L93 100 Z" fill={fill} {...stroke} />}

          {/* feet */}
          <g className="milo-feet">
            <ellipse className="milo-foot foot-l" cx="47" cy="107" rx="9" ry="5.5" fill={type === 'duck' ? '#f3a03c' : fill} {...stroke} />
            <ellipse className="milo-foot foot-r" cx="73" cy="107" rx="9" ry="5.5" fill={type === 'duck' ? '#f3a03c' : fill} {...stroke} />
          </g>

          {/* body */}
          <ellipse cx="60" cy="90" rx="27" ry="20" fill={fill} {...stroke} />
          <g clipPath={`url(#${bodyClip})`}>
            <ellipse cx="60" cy="95" rx="15" ry="12" fill={light} opacity=".75" />
            {pattern === 'Spots' && <circle cx="80" cy="84" r="5" fill={dark} opacity=".55" />}
            {pattern === 'Patch' && <ellipse cx="40" cy="92" rx="10" ry="12" fill={dark} opacity=".5" />}
          </g>
          <g className="milo-arm arm-l"><ellipse cx="35" cy="91" rx="6" ry="9" fill={fill} {...stroke} transform="rotate(22 35 91)" /></g>
          <g className="milo-arm arm-r"><ellipse cx="85" cy="91" rx="6" ry="9" fill={fill} {...stroke} transform="rotate(-22 85 91)" /></g>

          {/* head */}
          <g className="milo-head">
            {type === 'cat' && (
              <>
                <g className="milo-ear ear-l">
                  <path d="M33 41 L37 13 Q39 9 43 12 L58 28 Z" fill={fill} {...stroke} />
                  <path d="M38.5 32 L40.5 19 L50 28 Z" fill="#f6a5b2" />
                </g>
                <g className="milo-ear ear-r">
                  <path d="M87 41 L83 13 Q81 9 77 12 L62 28 Z" fill={fill} {...stroke} />
                  <path d="M81.5 32 L79.5 19 L70 28 Z" fill="#f6a5b2" />
                </g>
              </>
            )}
            <ellipse cx="60" cy="52" rx="34" ry="29" fill={fill} {...stroke} />
            <g clipPath={`url(#${headClip})`}>
              {pattern === 'Spots' && (
                <>
                  <circle cx="35" cy="40" r="6.5" fill={dark} opacity=".5" />
                  <circle cx="64" cy="27" r="4" fill={dark} opacity=".5" />
                  <circle cx="87" cy="66" r="5" fill={dark} opacity=".5" />
                </>
              )}
              {pattern === 'Patch' && <ellipse cx="74" cy="50" rx="12" ry="11" fill={dark} opacity=".55" />}
              <ellipse cx="60" cy="66" rx="16" ry="10" fill={light} opacity=".55" />
            </g>
            {type === 'dog' && (
              <>
                <path className="milo-ear ear-l" d="M31 33 Q17 37 19 61 Q21 72 31 68 Q35 52 41 35 Z" fill={dark} {...stroke} />
                <path className="milo-ear ear-r" d="M89 33 Q103 37 101 61 Q99 72 89 68 Q85 52 79 35 Z" fill={dark} {...stroke} />
              </>
            )}
            {type === 'duck' && <path d="M58 24 Q53 11 62 9 Q58 16 65 17 Q60 19 62 24" fill={fill} {...stroke} />}

            {/* eyes */}
            {type === 'frog' ? (
              <>
                <circle cx="42" cy="30" r="12.5" fill={fill} {...stroke} />
                <circle cx="78" cy="30" r="12.5" fill={fill} {...stroke} />
                <circle cx="42" cy="30" r="8" fill="#fff" />
                <circle cx="78" cy="30" r="8" fill="#fff" />
                <g className="milo-eyes">{eye(42, 30, 0.85)}{eye(78, 30, 0.85)}</g>
              </>
            ) : (
              <g className="milo-eyes">{eye(46, 51)}{eye(74, 51)}</g>
            )}
            <ellipse className="milo-blush" cx="36" cy="62" rx="6" ry="3.5" fill="#ff8f9c" opacity=".5" />
            <ellipse className="milo-blush" cx="84" cy="62" rx="6" ry="3.5" fill="#ff8f9c" opacity=".5" />

            {/* face */}
            {type === 'cat' && (
              <>
                <path d="M57 57 L63 57 L60 60.5 Z" fill="#f08a9b" stroke="#f08a9b" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="M54.5 61.5 Q57.3 65 60 61.5 Q62.7 65 65.5 61.5" fill="none" stroke={OUTLINE} strokeWidth="2" strokeLinecap="round" />
                <path d="M30 57 L19 55 M30 61 L20 63 M90 57 L101 55 M90 61 L100 63" stroke={OUTLINE} strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
              </>
            )}
            {type === 'dog' && (
              <>
                <ellipse cx="60" cy="58" rx="5" ry="3.6" fill={OUTLINE} />
                <ellipse cx="58.6" cy="57" rx="1.4" ry=".9" fill="#fff" opacity=".7" />
                {(mood === 'happy' || mood === 'run') && <path d="M56.5 64 Q60 73 63.5 64 Z" fill="#f2788a" stroke={OUTLINE} strokeWidth="1.6" />}
                <path d="M60 61.5 V63.5 M54 62.5 Q57 66.5 60 63.5 Q63 66.5 66 62.5" fill="none" stroke={OUTLINE} strokeWidth="2" strokeLinecap="round" />
              </>
            )}
            {type === 'duck' && (
              <>
                <path d="M47 60 Q60 52 73 60 Q60 71 47 60 Z" fill="#f3a03c" {...stroke} />
                <path d="M50 60.5 Q60 63.5 70 60.5" fill="none" stroke={OUTLINE} strokeWidth="1.6" strokeLinecap="round" />
              </>
            )}
            {type === 'frog' &&
              (mood === 'happy' ? (
                <path d="M43 58 Q60 76 77 58 Z" fill="#e86a7c" {...stroke} />
              ) : (
                <path d="M43 59 Q60 71 77 59" fill="none" {...stroke} />
              ))}
          </g>
        </g>
        {mood === 'happy' && (
          <g className="milo-sparkles" fill="#f6c945">
            <path d="M14 30 l2.5 -7 l2.5 7 l7 2.5 l-7 2.5 l-2.5 7 l-2.5 -7 l-7 -2.5 z" />
            <path d="M101 18 l1.8 -5 l1.8 5 l5 1.8 l-5 1.8 l-1.8 5 l-1.8 -5 l-5 -1.8 z" />
          </g>
        )}
        {mood === 'sleep' && (
          <g className="milo-zzz" fill={OUTLINE} fontFamily="Manrope, sans-serif" fontWeight="800">
            <text x="92" y="24" fontSize="13">z</text>
            <text x="102" y="12" fontSize="9">z</text>
          </g>
        )}
      </svg>
    </div>
  )
}
