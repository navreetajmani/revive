'use client'

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'

import { gardenStage } from '@/lib/revive-progress'
import { petName, type GardenReward, type ReviveData } from '@/lib/revive-types'

import { Companion } from './Companion'
import { Icon } from './Icon'

/* --------------------------------------------------------------- plants */

const PETALS = ['#ff8fab', '#ffb347', '#b99cf0', '#7fb8ff', '#ff7a6b', '#ffd23f', '#f7a1d8']
const FLOWER_KINDS = ['daisy', 'tulip', 'bell', 'rose', 'sunflower'] as const
type FlowerKind = (typeof FLOWER_KINDS)[number]

function hash(text: string) {
  let value = 2166136261
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619)
  return Math.abs(value)
}

const FLOWER_NAMES: Record<FlowerKind, string> = {
  daisy: 'Smiling daisy',
  tulip: 'Sunny tulip',
  bell: 'Little bluebell',
  rose: 'Rosy bloom',
  sunflower: 'Happy sunflower',
}

export function plantLook(reward: Pick<GardenReward, 'id' | 'type'>) {
  const seed = hash(reward.id)
  const kind = FLOWER_KINDS[seed % FLOWER_KINDS.length]
  const color = PETALS[(seed >> 3) % PETALS.length]
  const blossom = (seed >> 5) % 2 === 0
  return { kind, color, blossom, delay: (seed % 17) / 10 }
}

/** The name a newly grown plant gets, matching how it will be drawn. */
export function plantLabel(type: GardenReward['type'], id: string) {
  const look = plantLook({ id, type })
  switch (type) {
    case 'flower': return FLOWER_NAMES[look.kind]
    case 'bush': return 'Berry bush'
    case 'tree': return look.blossom ? 'Cherry blossom tree' : 'Little apple tree'
    case 'special': return 'Golden willow'
    case 'sprout': return 'Hopeful sprout'
    case 'seed': return 'Tiny seed'
    default: return 'Welcome-back flower'
  }
}

const OUT = '#3d3030'

const Face = ({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) => (
  <g className="plant-face" transform={`translate(${x} ${y}) scale(${scale})`}>
    <g className="plant-eyes">
      <circle cx="-1.9" cy="-0.6" r="0.95" fill={OUT} />
      <circle cx="1.9" cy="-0.6" r="0.95" fill={OUT} />
    </g>
    <path d="M-1.6 1.2 Q0 2.6 1.6 1.2" fill="none" stroke={OUT} strokeWidth=".8" strokeLinecap="round" />
    <circle cx="-3.4" cy="1" r="1" fill="#ff8f9c" opacity=".6" />
    <circle cx="3.4" cy="1" r="1" fill="#ff8f9c" opacity=".6" />
  </g>
)

const Stem = ({ top = 30 }: { top?: number }) => (
  <>
    <path d={`M20 60 Q18.5 ${top + 14} 20 ${top}`} fill="none" stroke="#4f9a55" strokeWidth="2.6" strokeLinecap="round" />
    <path className="plant-leaf leaf-l" d="M19.5 51 Q10 48 8 40 Q17 40.5 19.5 47" fill="#6dbb63" stroke="#3f7f45" strokeWidth=".9" />
    <path className="plant-leaf leaf-r" d="M20 45 Q29.5 42 31.5 34.5 Q23 35 20 41.5" fill="#7cc76f" stroke="#3f7f45" strokeWidth=".9" />
  </>
)

function FlowerHead({ kind, color }: { kind: FlowerKind; color: string }) {
  if (kind === 'tulip')
    return (
      <g className="plant-head">
        <path d="M11.5 15 Q11 32 20 32 Q29 32 28.5 15 L24.2 20 L20 12 L15.8 20 Z" fill={color} stroke={OUT} strokeWidth="1.2" strokeLinejoin="round" />
        <Face x={20} y={25} />
      </g>
    )
  if (kind === 'bell')
    return (
      <g className="plant-head">
        <path d="M12 21 Q13 9 20 9 Q27 9 28 21 L29.5 29 Q25.5 26 23 29.5 Q20 26.5 17 29.5 Q14.5 26 10.5 29 Z" fill={color} stroke={OUT} strokeWidth="1.2" strokeLinejoin="round" />
        <Face x={20} y={20} />
      </g>
    )
  if (kind === 'rose')
    return (
      <g className="plant-head">
        <circle cx="20" cy="22" r="10" fill={color} stroke={OUT} strokeWidth="1.2" />
        <path d="M14 21 Q15 14 21 15 Q26 16 25 22" fill="none" stroke={OUT} strokeWidth=".9" opacity=".45" />
        <Face x={20} y={23.5} />
      </g>
    )
  const sunflower = kind === 'sunflower'
  const petals = sunflower ? 12 : 8
  return (
    <g className="plant-head">
      <g className="plant-petals">
        {Array.from({ length: petals }, (_, i) => (
          <ellipse
            key={i}
            cx="20"
            cy={sunflower ? 13.5 : 14.5}
            rx={sunflower ? 2.8 : 3.4}
            ry={sunflower ? 6 : 6.4}
            fill={sunflower ? '#ffc93c' : color}
            stroke={OUT}
            strokeWidth=".8"
            transform={`rotate(${(360 / petals) * i} 20 22)`}
          />
        ))}
      </g>
      <circle cx="20" cy="22" r={sunflower ? 6.6 : 5.6} fill={sunflower ? '#9a6531' : '#ffd23f'} stroke={OUT} strokeWidth="1" />
      <Face x={20} y={22.3} scale={sunflower ? 1 : 0.9} />
    </g>
  )
}

export function PlantArt({ reward }: { reward: Pick<GardenReward, 'id' | 'type'> }) {
  const look = plantLook(reward)
  switch (reward.type) {
    case 'seed':
      return (
        <svg className="plant-svg" viewBox="0 0 40 60">
          <path d="M5 60 Q20 44 35 60 Z" fill="#a77a52" stroke={OUT} strokeWidth="1.1" />
          <ellipse className="plant-head" cx="20" cy="49" rx="4" ry="5.5" fill="#e8c27a" stroke={OUT} strokeWidth="1" />
          <path className="plant-twinkle" d="M29 40 l1.2 -3 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2 -3 l-3 -1.2 z" fill="#ffd23f" />
        </svg>
      )
    case 'sprout':
      return (
        <svg className="plant-svg" viewBox="0 0 40 60">
          <path d="M20 60 Q19 50 20 40" fill="none" stroke="#4f9a55" strokeWidth="2.6" strokeLinecap="round" />
          <g className="plant-head">
            <path d="M20 41 Q8 40 6 28 Q17 27 20 38" fill="#7cc76f" stroke="#3f7f45" strokeWidth="1" />
            <path d="M20 41 Q32 38 34 26 Q23 25 20 38" fill="#6dbb63" stroke="#3f7f45" strokeWidth="1" />
            <Face x={20} y={47} scale={0.8} />
          </g>
        </svg>
      )
    case 'bush':
      return (
        <svg className="plant-svg" viewBox="0 0 60 50">
          <g className="plant-head">
            <circle cx="18" cy="32" r="13" fill="#5fae5c" stroke="#3f7f45" strokeWidth="1.2" />
            <circle cx="42" cy="32" r="13" fill="#5fae5c" stroke="#3f7f45" strokeWidth="1.2" />
            <circle cx="30" cy="24" r="15" fill="#6fbe68" stroke="#3f7f45" strokeWidth="1.2" />
            <rect x="8" y="34" width="44" height="16" rx="8" fill="#5fae5c" />
            {[[16, 26], [44, 27], [24, 38], [38, 39], [30, 15]].map(([x, y], i) => (
              <circle key={i} className="bush-berry" cx={x} cy={y} r="2.4" fill={look.color} stroke={OUT} strokeWidth=".7" />
            ))}
            <Face x={30} y={30} scale={1.15} />
          </g>
        </svg>
      )
    case 'tree':
    case 'special': {
      const willow = reward.type === 'special'
      const canopy = willow ? '#c9d96a' : look.blossom ? '#ffc2d6' : '#79c26b'
      const dots = willow ? '#ffe27a' : look.blossom ? '#ff8fb1' : '#ff6f61'
      return (
        <svg className="plant-svg" viewBox="0 0 80 100">
          <path d="M35 100 L37.5 60 Q31 53 27 47 M39 68 Q47 58 54 53" fill="none" stroke="#8a5a3b" strokeWidth="7" strokeLinecap="round" />
          <path d="M35 100 L37.5 60 Q31 53 27 47 M39 68 Q47 58 54 53" fill="none" stroke="#a8714a" strokeWidth="3.5" strokeLinecap="round" />
          <g className="plant-head">
            <circle cx="24" cy="40" r="17" fill={canopy} stroke={OUT} strokeWidth="1.3" />
            <circle cx="56" cy="40" r="17" fill={canopy} stroke={OUT} strokeWidth="1.3" />
            <circle cx="40" cy="27" r="21" fill={canopy} stroke={OUT} strokeWidth="1.3" />
            <ellipse cx="40" cy="45" rx="26" ry="12" fill={canopy} />
            {willow &&
              [16, 26, 36, 46, 56, 64].map((x, i) => (
                <path key={x} className="willow-strand" style={{ '--d': `${i * 0.2}s` } as CSSProperties} d={`M${x} 44 Q${x - 2} 58 ${x + 1} 70`} fill="none" stroke="#a9c24f" strokeWidth="2.4" strokeLinecap="round" />
              ))}
            {[[22, 34], [55, 33], [34, 18], [47, 22], [30, 46], [52, 47], [40, 38]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={look.blossom || willow ? 2.4 : 3} fill={dots} stroke={look.blossom || willow ? 'none' : OUT} strokeWidth=".7" />
            ))}
            <Face x={40} y={34} scale={1.5} />
          </g>
          {look.blossom && !willow && (
            <g className="falling-petals" fill="#ff9fbf">
              <ellipse className="petal p1" cx="18" cy="60" rx="2" ry="1.2" />
              <ellipse className="petal p2" cx="60" cy="58" rx="2" ry="1.2" />
            </g>
          )}
          {willow && (
            <g className="plant-twinkle" fill="#fff3a6">
              <path d="M12 18 l1.5 -4 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 z" />
              <path d="M66 12 l1.2 -3 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2 -3 l-3 -1.2 z" />
            </g>
          )}
        </svg>
      )
    }
    case 'welcome':
      return (
        <svg className="plant-svg" viewBox="0 0 40 60">
          <Stem top={30} />
          <FlowerHead kind="sunflower" color="#ffc93c" />
          <path className="plant-twinkle" d="M33 8 q-2 -3 -4 0 q-2 3 4 6 q6 -3 4 -6 q-2 -3 -4 0z" fill="#ff7a8a" />
        </svg>
      )
    default:
      return (
        <svg className="plant-svg" viewBox="0 0 40 60">
          <Stem top={30} />
          <FlowerHead kind={look.kind} color={look.color} />
        </svg>
      )
  }
}

const PLANT_SIZE: Record<GardenReward['type'], [number, number]> = {
  seed: [32, 48],
  sprout: [36, 54],
  flower: [44, 66],
  welcome: [48, 72],
  bush: [62, 52],
  tree: [92, 115],
  special: [100, 125],
}

/* ---------------------------------------------------------------- scene */

// Anchor points (x%, y%) for the base of each plant, back rows first.
const TREE_SLOTS: [number, number][] = [[64, 57], [82, 59], [43, 59], [94, 64], [6, 70], [24, 66], [72, 64], [52, 62]]
const SMALL_SLOTS: [number, number][] = [
  [9, 72], [19, 69], [58, 66], [86, 66], [3, 80], [14, 79], [27, 75], [62, 74], [74, 72], [85, 75], [96, 79],
  [8, 87], [20, 85], [33, 83], [66, 82], [78, 82], [90, 86], [4, 94], [15, 93], [27, 91], [38, 92], [61, 90],
  [72, 91], [84, 94], [95, 95], [31, 98], [68, 98], [56, 82], [44, 74], [52, 96],
]

type Placed = { reward: GardenReward; x: number; y: number; order: number }

function placePlants(rewards: GardenReward[]): { placed: Placed[]; hidden: number } {
  const trees = rewards.filter((reward) => reward.type === 'tree' || reward.type === 'special')
  const small = rewards.filter((reward) => reward.type !== 'tree' && reward.type !== 'special')
  const keepTrees = trees.slice(-TREE_SLOTS.length)
  const keepSmall = small.slice(-SMALL_SLOTS.length)
  const placed = [
    ...keepTrees.map((reward, i) => ({ reward, x: TREE_SLOTS[i][0], y: TREE_SLOTS[i][1] })),
    ...keepSmall.map((reward, i) => ({ reward, x: SMALL_SLOTS[i][0], y: SMALL_SLOTS[i][1] })),
  ]
    .map((item) => ({ ...item, order: rewards.indexOf(item.reward) }))
    .sort((a, b) => a.y - b.y)
  return { placed, hidden: rewards.length - placed.length }
}

function GardenBackdrop({ stage }: { stage: number }) {
  return (
    <svg className="garden-backdrop" viewBox="0 0 400 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={stage >= 4 ? '#a9d8f5' : '#bfe3f2'} />
          <stop offset="1" stopColor="#f6f4dc" />
        </linearGradient>
        <linearGradient id="g-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a6d685" />
          <stop offset="1" stopColor="#7fbd63" />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill="url(#g-sky)" />
      {stage >= 4 && (
        <g className="g-rainbow" fill="none" strokeWidth="7" opacity=".55">
          <path d="M150 190 A110 110 0 0 1 370 190" stroke="#ff9a9a" />
          <path d="M157 190 A103 103 0 0 1 363 190" stroke="#ffd27a" />
          <path d="M164 190 A96 96 0 0 1 356 190" stroke="#a6e39a" />
          <path d="M171 190 A89 89 0 0 1 349 190" stroke="#9ccdf5" />
        </g>
      )}
      <g className="g-sun">
        <g className="g-sun-rays" stroke="#ffd95a" strokeWidth="4" strokeLinecap="round">
          {Array.from({ length: 10 }, (_, i) => (
            <line key={i} x1="338" y1="20" x2="338" y2="12" transform={`rotate(${i * 36} 338 54)`} />
          ))}
        </g>
        <circle cx="338" cy="54" r="24" fill="#ffd95a" />
        <circle cx="331" cy="51" r="2" fill={OUT} />
        <circle cx="345" cy="51" r="2" fill={OUT} />
        <path d="M332 59 Q338 64 344 59" fill="none" stroke={OUT} strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="g-cloud c1" fill="#fff" opacity=".92">
        <ellipse cx="70" cy="48" rx="26" ry="12" /><ellipse cx="88" cy="40" rx="16" ry="13" /><ellipse cx="54" cy="44" rx="13" ry="10" />
      </g>
      <g className="g-cloud c2" fill="#fff" opacity=".85">
        <ellipse cx="210" cy="78" rx="22" ry="9" /><ellipse cx="224" cy="71" rx="13" ry="10" />
      </g>
      <path d="M0 165 Q60 120 130 150 Q190 112 270 146 Q330 118 400 140 L400 200 L0 200 Z" fill="#c3e3a4" />
      <path d="M0 185 Q80 150 170 178 Q260 150 400 172 L400 210 L0 210 Z" fill="#acd98d" />
      <rect y="188" width="400" height="152" fill="url(#g-ground)" />
      {/* fence */}
      <g stroke="#c79a6b" strokeWidth="3" strokeLinecap="round">
        <line x1="250" y1="190" x2="400" y2="190" />
        <line x1="250" y1="199" x2="400" y2="199" />
        {[256, 276, 296, 316, 336, 356, 376, 396].map((x) => (
          <line key={x} x1={x} y1="182" x2={x} y2="206" />
        ))}
      </g>
      {/* path */}
      <path d="M176 340 Q186 290 166 256 Q148 226 98 206 L118 202 Q170 222 192 252 Q214 290 226 340 Z" fill="#ecd9ab" />
      {[[196, 318], [186, 284], [172, 254], [148, 232], [122, 214]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={12 - i} ry={5 - i * 0.5} fill="#dcc391" />
      ))}
      {/* mushroom house */}
      <g className="g-house">
        <rect x="60" y="150" width="62" height="54" rx="12" fill="#fff4dc" stroke={OUT} strokeWidth="2.2" />
        <path d="M88 186 Q88 172 99 172 Q110 172 110 186 L110 204 L88 204 Z" fill="#b97a4f" stroke={OUT} strokeWidth="2" />
        <circle cx="105" cy="190" r="1.6" fill={OUT} />
        <circle cx="72" cy="176" r="8" fill="#ffe08a" stroke={OUT} strokeWidth="2" className="g-window" />
        <path d="M45 156 Q46 112 91 108 Q136 112 137 156 Q91 166 45 156 Z" fill="#ec8a6c" stroke={OUT} strokeWidth="2.4" />
        <circle cx="72" cy="128" r="6" fill="#fff4dc" />
        <circle cx="104" cy="122" r="7.5" fill="#fff4dc" />
        <circle cx="122" cy="142" r="4.5" fill="#fff4dc" />
        <circle cx="62" cy="146" r="3.5" fill="#fff4dc" />
        <g className="g-smoke" fill="#fff">
          <circle cx="118" cy="98" r="5" /><circle cx="124" cy="86" r="6.5" /><circle cx="118" cy="72" r="8" />
        </g>
      </g>
      {stage >= 2 && (
        <g className="g-pond">
          <ellipse cx="318" cy="244" rx="46" ry="15" fill="#8fd0e6" stroke="#6fb4cc" strokeWidth="2" />
          <ellipse className="g-ripple" cx="305" cy="244" rx="10" ry="3" fill="none" stroke="#fff" strokeWidth="1.4" />
          <path d="M330 240 a7 4 0 1 0 8 4 l-5 -1 z" fill="#6dbb63" />
          <circle cx="331" cy="240" r="2.4" fill="#ff9fbf" />
        </g>
      )}
      {/* grass tufts */}
      <g stroke="#5f9f4f" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity=".7">
        {[[30, 230], [250, 222], [370, 260], [140, 300], [262, 300], [20, 320], [380, 320], [300, 330]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y} l-3 -7 M${x} ${y} l0 -9 M${x} ${y} l3 -7`} />
        ))}
      </g>
    </svg>
  )
}

function Butterflies() {
  return (
    <div className="g-butterflies" aria-hidden="true">
      {['#ffb3c7', '#b9a3f3'].map((color, i) => (
        <span key={color} className={`g-butterfly b${i + 1}`}>
          <svg viewBox="0 0 20 14" width="20" height="14">
            <g className="wing"><ellipse cx="6" cy="6" rx="5" ry="5.5" fill={color} /><ellipse cx="7" cy="11" rx="3" ry="2.6" fill={color} /></g>
            <g className="wing wing-r"><ellipse cx="14" cy="6" rx="5" ry="5.5" fill={color} /><ellipse cx="13" cy="11" rx="3" ry="2.6" fill={color} /></g>
            <rect x="9.3" y="3" width="1.4" height="9" rx=".7" fill={OUT} />
          </svg>
        </span>
      ))}
    </div>
  )
}

function PlantButton({ item, highlight, onOpen, index }: { item: Placed; highlight: boolean; onOpen: (reward: GardenReward) => void; index: number }) {
  const [w, h] = PLANT_SIZE[item.reward.type]
  const look = plantLook(item.reward)
  const align = item.x < 28 ? 'left' : item.x > 72 ? 'right' : 'center'
  return (
    <button
      type="button"
      className={`garden-plant plant-${item.reward.type} ${highlight ? 'is-new' : ''}`}
      style={{ left: `${item.x}%`, top: `${item.y}%`, width: w, height: h, marginLeft: -w / 2, marginTop: -h, zIndex: Math.round(item.y), '--delay': `${Math.min(index, 20) * 70}ms`, '--sway': `${look.delay}s` } as CSSProperties}
      onClick={() => onOpen(item.reward)}
      aria-label={`${item.reward.label}: ${item.reward.source}`}
    >
      <span className="plant-grow"><PlantArt reward={item.reward} /></span>
      <span className={`plant-tip tip-${align}`} role="tooltip">
        <strong>{item.reward.label}</strong>
        <small>Grew when you…</small>
        <span>{item.reward.source}</span>
        <em>{item.reward.date}</em>
      </span>
    </button>
  )
}

/** Kind, motivational things the companion says when tapped in the garden. */
export function petPepTalk(data: ReviveData) {
  const plants = data.gardenRewards.length
  const name = data.name.trim().split(/\s+/)[0]
  const you = name || 'you'
  const sessions = data.sessionLog.length
  const lines = [
    `Every plant here is a time ${you} showed up. That's not luck — that's you.`,
    'Small steps still move you forward. Ten minutes counts!',
    "You don't have to be good at it yet. You just have to enjoy getting better.",
    'Progress, not perfection. I love watching you grow.',
    "Rest is part of growing too. I'll keep the garden safe.",
    "Messy practice is still practice. Let's make something wonky today!",
    'The hardest part was starting again — and you already did that.',
    "I believe in you. Let's plant one more flower together?",
    `${plants ? `${plants} ${plants === 1 ? 'plant' : 'plants'} and counting!` : 'Our first flower is waiting for you.'} Every one is a little win.`,
    sessions ? `You've finished ${sessions} ${sessions === 1 ? 'step' : 'steps'} so far. Future you is so grateful.` : 'One tiny step today, and something new will grow right here.',
  ]
  return lines
}

export function GardenScene({ data, highlightId, onOpen }: { data: ReviveData; highlightId?: string; onOpen: (reward: GardenReward) => void }) {
  const stage = gardenStage(data).number
  const name = petName(data)
  const [line, setLine] = useState<number | null>(null)
  const rewards = data.gardenRewards
  const lines = petPepTalk(data)
  const { placed, hidden } = useMemo(() => placePlants(rewards), [rewards])
  useEffect(() => {
    if (line === null) return
    const timer = window.setTimeout(() => setLine(null), 4200)
    return () => window.clearTimeout(timer)
  }, [line])
  const talk = () => setLine((current) => {
    let next = Math.floor(Math.random() * lines.length)
    if (next === current) next = (next + 1) % lines.length
    return next
  })

  return (
    <div className={`garden-world2 stage-${stage}`}>
      <GardenBackdrop stage={stage} />
      {stage >= 3 && <Butterflies />}
      {!rewards.length && (
        <div className="garden-empty-note"><Icon name="leaf" size={15} /> Finish your first step and something will grow here.</div>
      )}
      {placed.map((item, i) => (
        <PlantButton key={item.reward.id} item={item} index={i} highlight={item.reward.id === highlightId} onOpen={onOpen} />
      ))}
      <button type="button" className={`garden-pet ${line !== null ? 'cheer' : ''}`} onClick={talk} aria-label={`Talk to ${name}`}>
        <span className="garden-pet-walk">
          <Companion type={data.companion} size={78} color={data.companionColor} pattern={data.companionPattern} mood={line !== null ? 'happy' : 'run'} className="milo-stroll" />
          {line === null && <small>Tap {name}</small>}
        </span>
      </button>
      {line !== null && (
        <button type="button" key={line} className="pet-speech" onClick={talk} role="status">
          <small>{name} says</small>
          {lines[line]}
          <em>Tap for more</em>
        </button>
      )}
      {hidden > 0 && <span className="garden-more">+{hidden} more in the meadow</span>}
    </div>
  )
}

/** Compact garden for the home card: last few plants and the companion. */
export function MiniGarden({ data }: { data: ReviveData }) {
  const recent = data.gardenRewards.filter((reward) => reward.type !== 'tree' && reward.type !== 'special').slice(-4)
  const tree = [...data.gardenRewards].reverse().find((reward) => reward.type === 'tree' || reward.type === 'special')
  return (
    <div className="mini-garden2" aria-hidden="true">
      {tree ? <span className="mini-tree2"><PlantArt reward={tree} /></span> : <span className="mini-tree2 placeholder" />}
      {recent.map((reward, i) => (
        <span key={reward.id} className="mini-plant2" style={{ left: `${8 + i * 13}%` }}><PlantArt reward={reward} /></span>
      ))}
      <span className="mini-pet2"><Companion type={data.companion} size={62} color={data.companionColor} pattern={data.companionPattern} /></span>
    </div>
  )
}

/** Large single plant used in reward pop-ups and the garden memory sheet. */
export function PlantPortrait({ reward, children }: { reward: Pick<GardenReward, 'id' | 'type'>; children?: ReactNode }) {
  const [w, h] = PLANT_SIZE[reward.type]
  const scale = 96 / h
  return (
    <div className="plant-portrait">
      <span className="plant-portrait-glow" />
      <span className="plant-portrait-art" style={{ width: w * scale, height: h * scale }}><PlantArt reward={reward} /></span>
      {children}
    </div>
  )
}
