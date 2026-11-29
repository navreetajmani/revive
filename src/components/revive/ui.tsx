'use client'

import type { ReactNode } from 'react'

import { canonicalHobby } from '@/lib/hobby-paths'

import { Icon, type IconName } from './Icon'

export const HOBBY_OPTIONS: [string, IconName][] = [
  ['Painting & Drawing', 'palette'], ['Music', 'music'], ['Singing', 'mic'],
  ['Reading', 'book'], ['Writing', 'pen'], ['Fitness', 'dumbbell'],
  ['Sports', 'ball'], ['Dance', 'dance'], ['Photography', 'camera'],
  ['Cooking', 'cook'], ['Baking', 'cake'], ['Gardening', 'garden'],
  ['Yarn Crafts', 'yarn'], ['Woodworking', 'hammer'], ['Crafts', 'scissors'],
  ['Gaming', 'game'], ['Hiking', 'mountain'], ['Other', 'plus'],
]

export const hobbyIcon = (hobby: string): IconName => HOBBY_OPTIONS.find(([name]) => name === canonicalHobby(hobby))?.[1] ?? 'leaf'

export function hobbyImage(hobby: string) {
  const h = canonicalHobby(hobby)
  if (/Music|Guitar|Singing/.test(h)) return '/images/guitar.jpg'
  if (/Garden|Hiking/.test(h)) return '/images/garden.jpg'
  if (/Craft|Yarn|Wood|Writing|Reading/.test(h)) return '/images/botanical.jpg'
  if (/Photo/.test(h)) return '/images/photography.jpg'
  if (/Cook|Bak/.test(h)) return '/images/baking.jpg'
  if (/Dance|Fitness|Sports/.test(h)) return '/images/dance.jpg'
  return '/images/watercolor.jpg'
}

export function Logo({ small = false }: { small?: boolean }) {
  return <div className={`logo ${small ? 'logo-small' : ''}`} aria-label="Revive"><span className="logo-mark" aria-hidden="true"><b>R</b></span><span className="logo-word" aria-hidden="true">REVIVE</span></div>
}

export function Button({ children, onClick, disabled, secondary = false, type = 'button' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; secondary?: boolean; type?: 'button' | 'submit' }) {
  return <button type={type} className={`primary-button ${secondary ? 'secondary-button' : ''}`} onClick={onClick} disabled={disabled}><span>{children}</span>{!secondary && <Icon name="arrow" size={19} />}</button>
}

export function AppHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return <header className="app-header"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</header>
}

export function ProgressBar({ ratio, label, className = '' }: { ratio: number; label?: string; className?: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, ratio)) * 100)
  return (
    <div className={`rv-progress ${className}`} role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <i style={{ width: `${percent}%` }} />
    </div>
  )
}
