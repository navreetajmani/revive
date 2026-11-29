'use client'

import Image from 'next/image'
import { FormEvent, Fragment, ReactNode, createContext, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'

import {
  createCommunityPostAction,
  listCircleMessagesAction,
  loginAction,
  logoutAction,
  requestPasswordResetAction,
  resetPasswordAction,
  saveJourneyAction,
  sendCircleMessageAction,
  signUpAction,
  verifyResetCodeAction,
} from '@/app/(frontend)/actions'
import { loadFeedAction } from '@/app/(frontend)/feed-actions'
import { HOBBY_CATEGORIES, canonicalHobby, difficultyLabel, guideFor, hobbyState, projectMinutes, type Project } from '@/lib/hobby-paths'
import {
  DAYS,
  GARDEN_STAGES,
  REMINDER_OPTIONS,
  SESSION_LENGTHS,
  TIME_SLOTS,
  WEEKDAYS,
  WEEKEND,
  defaultPlan,
  describeDays,
  describeReminder,
  formatClock,
  formatMinutes,
  formatSessionTime,
  gardenStage,
  nextSessionDate,
  planProgress,
  weekStats,
} from '@/lib/revive-progress'
import {
  defaultReviveData,
  firstName,
  petName,
  type CircleMessage,
  type CommunityPostView,
  type FeedItem,
  type GardenReward,
  type PauseState,
  type ProjectPhoto,
  type ReviveData,
  type Schedule,
  type WeeklyPlan,
} from '@/lib/revive-types'

import { ReassureArt, WelcomeArt } from './revive/Brand'
import { Companion, companions } from './revive/Companion'
import { GardenScene, MiniGarden, PlantArt, PlantPortrait } from './revive/Garden'
import { Icon, type IconName } from './revive/Icon'
import { DifficultyBadge, HobbiesTab, PhotoPicker, RewardPop, TimerScreen, completeStep, type HobbyView } from './revive/Projects'
import { AppHeader, Button, HOBBY_OPTIONS, Logo, ProgressBar, hobbyIcon, hobbyImage } from './revive/ui'
import './revive/revive.css'
import './revive/theme.css'

type Data = ReviveData
type SetData = Dispatch<SetStateAction<ReviveData>>

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const feelingOptions = [
  'Excited to get back into it', 'Nervous about starting again', "I feel like I've lost my skills",
  "I don't know where to begin", "I worry I won't stay consistent",
  'I feel overwhelmed thinking about it', 'I miss how it used to make me feel',
]
const changeOptions = [
  'Lack of time', 'Academic or professional commitments', 'Lost motivation',
  'Financial constraints', 'Lack of access to resources', 'Physical or environmental circumstances',
  'Lost touch with people I used to do it with', 'Life circumstances changed',
  'I simply grew out of it', 'Other',
]
const barrierOptions = [
  'Finding time in my schedule', 'Getting back to my previous skill level',
  'Finding the motivation to begin', 'Not knowing how to restart',
  'Finding people to do it with', 'Finding the right equipment or resources',
  'Being afraid of giving up again',
]
const timeOptions = ['Within the last week', 'Within the last month', '1–6 months ago', '6–12 months ago', 'More than a year ago', "I can't remember"]
const companionColors = [
  ['Sunshine', '#F5DD69'], ['Tangerine', '#E99B65'], ['Meadow', '#8FCB78'],
  ['Sky', '#8DB9DE'], ['Lilac', '#C5A9DD'], ['Cocoa', '#B8886B'],
]
const companionPatterns = ['Plain', 'Spots', 'Patch']

/** Lets the progress dots jump back to an earlier question. */
const StepJump = createContext<(step: number) => void>(() => {})

/** The questions run from step 3 to step 11. */
const FIRST_QUESTION = 3
const LAST_QUESTION = 11

/**
 * Each question is its own screen, so the dots remount on every step. Remember
 * the last step shown so the new dots start there and glide to the new step.
 */
const lastProgressStep = { current: 0 }

function Progress({ step: target }: { step: number }) {
  const jump = useContext(StepJump)
  const [step, setStep] = useState(() => lastProgressStep.current || target)
  useEffect(() => {
    lastProgressStep.current = target
    // Let the previous state paint first, then change it so the CSS transition runs.
    const timer = window.setTimeout(() => setStep(target), 60)
    return () => window.clearTimeout(timer)
  }, [target])
  const total = LAST_QUESTION - FIRST_QUESTION + 1
  const current = target - FIRST_QUESTION + 1
  return (
    <div className="progress-wrap">
      <div className="progress-label"><span>Your story</span><span>{current} of {total}</span></div>
      <div className="step-dots">
        {Array.from({ length: total }, (_, i) => {
          const dotStep = FIRST_QUESTION + i
          const done = dotStep < step
          return (
            <button
              key={dotStep}
              type="button"
              className={done ? 'done' : dotStep === step ? 'current' : ''}
              disabled={!done}
              onClick={() => jump(dotStep)}
              aria-label={done ? `Go back to question ${i + 1}` : `Question ${i + 1}`}
              aria-current={dotStep === step ? 'step' : undefined}
            />
          )
        })}
      </div>
    </div>
  )
}

/** Small grey square back button that sits to the left of the main action. */
function BackSquare({ onClick }: { onClick: () => void }) {
  return <button type="button" className="back-square" onClick={onClick} aria-label="Go back"><Icon name="back" size={18} /></button>
}

function OnboardingShell({ step, title, eyebrow, children, onBack, footer, compact = false }: { step: number; title: string; eyebrow?: string; children: ReactNode; onBack: () => void; footer?: ReactNode; compact?: boolean }) {
  return (
    <div className="screen onboarding-screen">
      <header className="topbar">
        <Logo small />
      </header>
      <Progress step={step} />
      <main className={`screen-content ${compact ? 'compact' : ''}`}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {children}
      </main>
      <footer className="sticky-footer"><div className="footer-row"><BackSquare onClick={onBack} />{footer}</div></footer>
    </div>
  )
}

function MultiOptions({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (option: string) => onChange(value.includes(option) ? value.filter(v => v !== option) : [...value, option])
  return <div className="option-list">{options.map(option => <button key={option} className={`option-row ${value.includes(option) ? 'selected' : ''}`} onClick={() => toggle(option)}><span>{option}</span><i>{value.includes(option) && <Icon name="check" size={16} />}</i></button>)}</div>
}

function Welcome({ onNext, onLogin }: { onNext: () => void; onLogin: () => void }) {
  return (
    <div className="screen welcome">
      <main>
        <WelcomeArt />
        <p className="eyebrow">Welcome to Revive</p>
        <h1>Find your way back to what you love.</h1>
        <p className="lead">Life gets busy. Interests change. Sometimes we lose touch with the things that once made us happy. Revive helps you rediscover them, one small step at a time.</p>
      </main>
      <footer>
        <Button onClick={onNext}>Let's begin</Button>
        <button className="text-button" onClick={onLogin}>I already have an account</button>
      </footer>
    </div>
  )
}

function Reassurance({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <div className="screen reassurance">
      <header className="topbar"><Logo small /></header>
      <main>
        <ReassureArt />
        <p className="eyebrow">A gentle reminder</p>
        <h1>It's okay if you haven't done it in a while.</h1>
        <p className="lead">Your hobbies don't have an expiry date. You haven't failed, and you don't need to pick up exactly where you left off. We're here to help you find your way back.</p>
        <blockquote>“You don't have to start where you left off. You just have to start again.”</blockquote>
      </main>
      <footer><div className="footer-row"><BackSquare onClick={onBack} /><Button onClick={onNext}>Get started</Button></div></footer>
    </div>
  )
}

function HobbiesStep({ data, setData, next, back }: StepProps) {
  const [custom, setCustom] = useState('')
  const toggle = (h: string) => setData({ ...data, hobbies: data.hobbies.includes(h) ? data.hobbies.filter(x => x !== h) : [...data.hobbies, h] })
  const addCustom = () => {
    if (custom.trim() && !data.hobbies.includes(custom.trim())) setData({ ...data, hobbies: [...data.hobbies.filter(h => h !== 'Other'), custom.trim()] })
    setCustom('')
  }
  return <OnboardingShell step={3} title="What hobbies are you naturally drawn towards?" eyebrow="Let's get to know you better" onBack={back} footer={<Button onClick={next} disabled={!data.hobbies.length}>Continue</Button>}>
    <p className="support">Choose as many as feel like you. There are no wrong answers.</p>
    <div className="hobby-grid">{HOBBY_OPTIONS.map(([h, icon]) => <button className={`hobby-choice ${data.hobbies.includes(h) ? 'selected' : ''}`} key={h} onClick={() => toggle(h)}><span className="hobby-icon"><Icon name={icon} /></span><span>{h}</span>{data.hobbies.includes(h) && <i><Icon name="check" size={13} /></i>}</button>)}</div>
    {data.hobbies.includes('Other') && <div className="inline-input"><input autoFocus value={custom} onChange={e => setCustom(e.target.value)} placeholder="Type your hobby" onKeyDown={e => e.key === 'Enter' && addCustom()} /><button onClick={addCustom}>Add</button></div>}
  </OnboardingShell>
}

type StepProps = { data: Data; setData: SetData; next: () => void; back: () => void }

function PreviousStep({ data, setData, next, back }: StepProps) {
  const [custom, setCustom] = useState('')
  const choices = data.hobbies.filter(h => h !== 'Other')
  return <OnboardingShell step={4} title="What hobbies have been part of your story?" eyebrow="Looking back, gently" onBack={back} footer={<Button onClick={next} disabled={!data.previous.length}>Continue</Button>}>
    <p className="support">Select things you've practised, tried briefly, or always wanted to explore.</p>
    <div className="tag-cloud">{choices.map(h => <button key={h} onClick={() => setData({ ...data, previous: data.previous.includes(h) ? data.previous.filter(x => x !== h) : [...data.previous, h] })} className={data.previous.includes(h) ? 'selected' : ''}><Icon name="check" size={15} />{h}</button>)}</div>
    <div className="section-label"><span>Anything else?</span></div>
    <div className="inline-input"><input value={custom} onChange={e => setCustom(e.target.value)} placeholder="Add another hobby" /><button onClick={() => { if (custom.trim()) setData({ ...data, previous: [...data.previous, custom.trim()] }); setCustom('') }}>Add</button></div>
  </OnboardingShell>
}

function LastTimeStep({ data, setData, next, back }: StepProps) {
  const mainHobby = data.previous[0] || data.hobbies[0]
  return <OnboardingShell step={5} title="When was the last time you did this?" eyebrow={mainHobby ? `Thinking about ${mainHobby}` : 'A little reflection'} onBack={back} footer={<Button onClick={next} disabled={!data.lastTime}>Continue</Button>}>
    <div className="conversation-card"><span><Icon name="clock" size={20} /></span><p>Take your best guess. This isn't a test, and “I can't remember” is a perfectly good answer.</p></div>
    <div className="radio-list">{timeOptions.map(t => <button key={t} className={data.lastTime === t ? 'selected' : ''} onClick={() => setData({ ...data, lastTime: t })}><i>{data.lastTime === t && <span />}</i><span>{t}</span></button>)}</div>
  </OnboardingShell>
}

function FeelingsStep({ data, setData, next, back }: StepProps) {
  return <OnboardingShell step={6} title="How do you feel when you think about restarting?" eyebrow="However you feel is welcome" onBack={back} footer={<Button onClick={next} disabled={!data.feelings.length}>Continue</Button>}>
    <p className="support">You can choose more than one. Mixed feelings are completely normal.</p>
    <MultiOptions options={feelingOptions} value={data.feelings} onChange={feelings => setData({ ...data, feelings })} />
    <label className="field-label">Want to tell us a little more?<textarea value={data.notes} onChange={e => setData({ ...data, notes: e.target.value })} placeholder="Optional — share only what feels comfortable" /></label>
  </OnboardingShell>
}

function GenericMultiStep({ data, setData, next, back, kind }: StepProps & { kind: 'changes' | 'barriers' }) {
  const changes = kind === 'changes'
  const value = changes ? data.changes : data.barriers
  return <OnboardingShell step={changes ? 7 : 8} title={changes ? 'What changed, and why did you stop?' : "What's the hardest part about starting again?"} eyebrow={changes ? 'Life changes — and that is okay' : 'Let’s make the first step lighter'} onBack={back} footer={<Button onClick={next} disabled={!value.length}>Continue</Button>}>
    <p className="support">{changes ? 'Stopping is not a failure. Help us understand what got in the way so we can support you better.' : 'Choose anything that feels true. We’ll shape your plan around what you need.'}</p>
    <MultiOptions options={changes ? changeOptions : barrierOptions} value={value} onChange={v => setData({ ...data, [kind]: v })} />
    {changes && <label className="field-label">Anything else you'd like us to know?<textarea value={data.changesNote} onChange={e => setData({ ...data, changesNote: e.target.value })} placeholder="Optional context" /></label>}
  </OnboardingShell>
}

type ScheduleValue = Pick<Schedule, 'days' | 'time' | 'minutes' | 'remindBefore'>

/** Specific days, a time slot, session length and a reminder — used in onboarding and plan editing. */
function SchedulePicker({ value, onChange }: { value: ScheduleValue; onChange: (next: ScheduleValue) => void }) {
  const set = (change: Partial<ScheduleValue>) => onChange({ ...value, ...change })
  const sameDays = (days: string[]) => days.length === value.days.length && days.every(d => value.days.includes(d))
  const toggleDay = (day: string) => set({ days: DAYS.filter(d => (d === day ? !value.days.includes(d) : value.days.includes(d))) })
  const isCustom = Boolean(value.time) && !TIME_SLOTS.some(slot => slot.time === value.time)
  const quick: [string, string[]][] = [['Weekdays', WEEKDAYS], ['Weekends', WEEKEND], ['Every day', DAYS]]
  return <div className="schedule-picker">
    <p className="question-label">Which days could work?</p>
    <div className="quick-days">{quick.map(([label, days]) => <button key={label} className={sameDays(days) ? 'selected' : ''} onClick={() => set({ days: sameDays(days) ? [] : days })}>{label}</button>)}</div>
    <div className="day-row">{DAYS.map(day => <button key={day} className={`${value.days.includes(day) ? 'selected' : ''} ${WEEKEND.includes(day) ? 'weekend' : ''}`} onClick={() => toggleDay(day)} aria-pressed={value.days.includes(day)}><span>{day}</span></button>)}</div>
    <p className="question-label second">Pick a time slot</p>
    <div className="slot-grid">
      {TIME_SLOTS.map(slot => <button key={slot.time} className={value.time === slot.time ? 'selected' : ''} onClick={() => set({ time: slot.time })}><strong>{formatClock(slot.time)}</strong><small>{slot.label}</small></button>)}
      <label className={`slot-custom ${isCustom ? 'selected' : ''}`}><small>Custom time</small><input type="time" value={value.time} onChange={e => set({ time: e.target.value })} /></label>
    </div>
    <p className="question-label second">How long feels doable?</p>
    <div className="pill-list">{SESSION_LENGTHS.map(m => <button key={m} className={value.minutes === m ? 'selected' : ''} onClick={() => set({ minutes: m })}>{m} min</button>)}</div>
    <p className="question-label second"><Icon name="bell" size={15} /> Remind me before it starts</p>
    <div className="pill-list">{REMINDER_OPTIONS.map(m => <button key={m} className={value.remindBefore === m ? 'selected' : ''} onClick={() => set({ remindBefore: m })}>{m === 0 ? 'No reminder' : m === 60 ? '1 hour' : `${m} min`}</button>)}</div>
  </div>
}

function ScheduleStep({ data, setData, next, back }: StepProps) {
  const schedule = data.schedule
  const ready = schedule.days.length > 0 && Boolean(schedule.time)
  const update = (value: ScheduleValue) => setData(d => ({
    ...d,
    schedule: value,
    availability: value.days,
    frequency: value.days.length ? `${value.days.length} ${value.days.length === 1 ? 'time' : 'times'} a week` : '',
    // Existing hobby plans start from the same rhythm.
    weeklyPlans: Object.fromEntries(d.hobbies.map((h, i) => [h, defaultPlan(i, value)])),
  }))
  return <OnboardingShell step={9} title="Let's find a little space for what you love." eyebrow="Your week, your pace" onBack={back} footer={<Button onClick={next} disabled={!ready}>Continue</Button>}>
    <p className="support">Choose the exact days and time that could really work — weekends count too. You can change it any time.</p>
    <SchedulePicker value={schedule} onChange={update} />
    <div className="encouragement"><Icon name="calendar" size={19} /><p>{ready ? <><strong>{describeDays(schedule.days)} at {formatClock(schedule.time)}</strong> · {schedule.minutes} min · {describeReminder(schedule.remindBefore).toLowerCase()}</> : <><strong>Small steps count.</strong> Even one session a week is a meaningful beginning.</>}</p></div>
  </OnboardingShell>
}

function CompanionStep({ data, setData, next, back }: StepProps) {
  const selected = companions.find(c => c.type === data.companion)!
  return <OnboardingShell step={10} title="Meet your new little companion." eyebrow="A friend for the journey" onBack={back} footer={<Button onClick={next}>Meet my companion</Button>}>
    <p className="support">Choose a companion who will grow alongside you — with encouragement, never pressure.</p>
    <div className="selected-pet-card"><Companion type={selected.type} size={126} color={data.companionColor} pattern={data.companionPattern} /><div><span>Your companion</span><strong>{data.companionName || selected.label}</strong><small>{selected.trait}</small></div></div>
    <p className="customize-label">Choose an animal</p>
    <div className="pet-picker">{companions.map(c => <button key={c.type} className={data.companion === c.type ? 'selected' : ''} onClick={() => setData({ ...data, companion: c.type })}><Companion type={c.type} size={58} /><span>{c.label}</span></button>)}</div>
    <p className="customize-label">Pick their color</p>
    <div className="color-picker">{companionColors.map(([name, value]) => <button key={value} aria-label={name} title={name} className={data.companionColor === value ? 'selected' : ''} style={{ background: value }} onClick={() => setData({ ...data, companionColor: value })}>{data.companionColor === value && <Icon name="check" size={15} />}</button>)}</div>
    <p className="customize-label">Add some markings</p>
    <div className="pattern-picker">{companionPatterns.map(pattern => <button key={pattern} className={data.companionPattern === pattern ? 'selected' : ''} onClick={() => setData({ ...data, companionPattern: pattern })}><i className={`pattern-swatch pattern-${pattern.toLowerCase()}`} />{pattern}</button>)}</div>
    <label className="field-label">What would you like to call them?<input value={data.companionName} onChange={e => setData({ ...data, companionName: e.target.value })} placeholder="Companion name" /></label>
  </OnboardingShell>
}

function NotificationsStep({ data, setData, next, back }: StepProps) {
  const settings = data.notificationSettings
  return <OnboardingShell step={11} title="Would you like a little reminder?" eyebrow="Gentle nudges, on your terms" onBack={back} footer={<Button onClick={next}>Finish setting up</Button>}>
    <p className="support">Reminders can help create a little space in busy weeks. Turn any of them off whenever you like.</p>
    <div className="notification-list">{Object.entries(settings).map(([key, on], i) => <div className="notification-row" key={key}><span className="notification-icon"><Icon name={i === 2 ? 'companion' : i === 3 ? 'spark' : 'clock'} size={21} /></span><div><strong>{key}</strong><small>{['Before a planned hobby moment', 'A gentle Sunday reflection', `A kind note from ${petName(data)}`, 'Celebrate participation, not streaks'][i]}</small></div><button aria-label={`Toggle ${key}`} className={`toggle ${on ? 'on' : ''}`} onClick={() => setData({ ...data, notificationSettings: { ...settings, [key]: !on } })}><i /></button></div>)}</div>
    <button className="not-now" onClick={next}>Maybe later</button>
  </OnboardingShell>
}

function BottomNav({ tab, setTab }: { tab: string; setTab: (tab: string) => void }) {
  const items: [string, string, IconName][] = [['Companion', 'Buddy', 'paw'], ['My Hobbies', 'Hobbies', 'sprout'], ['Home', 'Home', 'house'], ['Feed', 'Explore', 'compass'], ['Community', 'People', 'people']]
  return <nav className="bottom-nav">{items.map(([id, label, icon]) => <button className={tab === id ? 'active' : ''} key={id} onClick={() => setTab(id)} aria-label={id} aria-current={tab === id ? 'page' : undefined}><span className="nav-icon"><Icon name={icon} size={22} strokeWidth={tab === id ? 2.2 : 1.8} /></span><span>{label}</span></button>)}</nav>
}

function PauseJourney({ data, onClose, onComplete }: { data:Data; onClose:()=>void; onComplete:(p:PauseState)=>void }) {
  const [step,setStep]=useState(1)
  const [reason,setReason]=useState('')
  const [note,setNote]=useState('')
  const [duration,setDuration]=useState('1 week')
  const [custom,setCustom]=useState('')
  const hobby=data.hobbies[0]||'Painting & Drawing'
  const state=hobbyState(hobby,data)
  const projects=state.projects
  const [choice,setChoice]=useState(state.project.title)
  const dateAfter=(days:number)=>{const d=new Date();d.setDate(d.getDate()+days);return d.toISOString().slice(0,10)}
  const dates:Record<string,string>={'3 days':dateAfter(3),'1 week':dateAfter(7),'2 weeks':dateAfter(14),'1 month':dateAfter(30)}
  const returnDate=duration==='Custom date'?custom:dates[duration]
  return <div className="screen pause-flow"><header className="pause-top"><button className="icon-button" onClick={step===1?onClose:()=>setStep(step-1)}><Icon name="back"/></button><Logo small/><span>{step} of 4</span></header><div className="pause-progress"><i style={{width:`${step*25}%`}}/></div><main>
    {step===1&&<><p className="eyebrow">A GENTLE CHECK-IN</p><h1>Hey, is everything okay?</h1><p className="pause-lead">Sometimes life gets busy, and it's completely okay to take a step back. You don't have to explain, but you can tell us what feels true.</p><div className="pause-reasons">{["I've been busy lately","I need some time for myself","I'm feeling overwhelmed","I've lost motivation","I just need a little break","Something else"].map(r=><button className={reason===r?'selected':''} onClick={()=>setReason(r)} key={r}>{r}<i>{reason===r&&<Icon name="check" size={13}/>}</i></button>)}</div><label className="field-label">Anything else? Optional<textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Share only what feels comfortable"/></label><div className="care-note"><Icon name="community" size={19}/><p>Remember, you don't have to figure everything out alone. Spending time with people you care about can help, too.</p></div></>}
    {step===2&&<><p className="eyebrow">YOUR BREAK, YOUR TIMING</p><h1>How long would you like to take a break?</h1><p className="pause-lead">Your hobbies, skill levels, and completed projects will be right here when you're ready.</p><div className="duration-grid">{['3 days','1 week','2 weeks','1 month','Custom date'].map(d=><button className={duration===d?'selected':''} onClick={()=>setDuration(d)} key={d}>{d}<i>{duration===d&&<Icon name="check" size={14}/>}</i></button>)}</div>{duration==='Custom date'&&<label className="field-label">Choose your return date<input type="date" min={dateAfter(1)} value={custom} onChange={e=>setCustom(e.target.value)}/></label>}<div className="return-date-card"><Icon name="clock"/><div><small>EXPECTED RETURN</small><strong>{returnDate||'Choose a date'}</strong></div></div></>}
    {step===3&&<><p className="eyebrow">A NICE THING TO RETURN TO</p><h1>Let's make coming back a little easier.</h1><p className="pause-lead">Choose one project. It can be familiar, available now, or something you'd like to work toward.</p><div className="return-choices">{projects.slice(0,5).map(p=>{const rec=data.projectRecords[`${hobby}::${p.id}`];return <button className={choice===p.title?'selected':''} onClick={()=>setChoice(p.title)} key={p.id}><Image src={hobbyImage(hobby)} alt="" width={58} height={58}/><div><small>{rec?.completions?'REVISIT':p.id===state.project.id?'IN PROGRESS':'WORK TOWARD'}</small><strong>{p.title}</strong><span>{hobby} · {difficultyLabel(p.level)} · {projectMinutes(p)} min</span></div><i>{choice===p.title&&<Icon name="check" size={14}/>}</i></button>})}</div></>}
    {step===4&&<><div className="pause-confirm-art"><Companion type={data.companion} size={135} color={data.companionColor} pattern={data.companionPattern}/></div><p className="eyebrow">ALL SET</p><h1>Your break is officially yours.</h1><p className="pause-lead">Take the time you need. We'll be here when you're ready.</p><div className="pause-summary"><div><span>Pause starts</span><strong>{new Date().toISOString().slice(0,10)}</strong></div><div><span>Expected return</span><strong>{returnDate}</strong></div><div><span>Return project</span><strong>{choice}</strong><small>{hobby}</small></div><p><Icon name="check" size={15}/>A gentle return reminder is scheduled.</p></div></>}
  </main><footer><Button disabled={(step===2&&!returnDate)||!choice} onClick={()=>step<4?setStep(step+1):onComplete({active:true,returnDate,project:choice,hobby,reminder:true})}>{step===1?'Continue':step===2?'Continue':step===3?'Save my return plan':'Done'}</Button></footer></div>
}

type AuthMode = 'signup' | 'login' | 'forgot' | 'code' | 'reset'

function OtpInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="otp-input">
      <span className="sr-only">6-digit code</span>
      <input
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      />
      <span className="otp-boxes" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i === value.length ? 'active' : value[i] ? 'filled' : ''}>{value[i] ?? ''}</i>
        ))}
      </span>
    </label>
  )
}

function AuthScreen({ data, setData, finish, back, initialLogin = false }: StepProps & { finish: () => void; initialLogin?: boolean }) {
  const [mode, setMode] = useState<AuthMode>(initialLogin ? 'login' : 'signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [code, setCode] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 7000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setError('')
    setPassword('')
    setConfirmPassword('')
    if (next !== 'code' && next !== 'reset') setCode('')
  }

  const run = async (task: () => Promise<{ ok: boolean; message?: string; data?: ReviveData; demoCode?: string }>, onOk: (result: { data?: ReviveData; demoCode?: string }) => void) => {
    setPending(true)
    setError('')
    const result = await task()
    setPending(false)
    if (!result.ok) return setError(result.message || 'Something went wrong. Please try again.')
    onOk(result)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if ((mode === 'signup' || mode === 'reset') && password !== confirmPassword) return setError('Passwords do not match.')
    if (mode === 'signup') run(() => signUpAction(email, password, data.name, data), (r) => { if (r.data) setData(r.data); finish() })
    if (mode === 'login') run(() => loginAction(email, password), (r) => { if (r.data) setData(r.data); finish() })
    if (mode === 'forgot') run(() => requestPasswordResetAction(email), (r) => { setNotice(r.demoCode ?? null); switchMode('code') })
    if (mode === 'code') run(() => verifyResetCodeAction(code), () => switchMode('reset'))
    if (mode === 'reset') run(() => resetPasswordAction(email, code, password), (r) => { if (r.data) setData(r.data); finish() })
  }

  const copy: Record<AuthMode, { eyebrow: string; title: string; lead: string; cta: string; icon: IconName }> = {
    signup: { eyebrow: 'One last little step', title: 'Your journey starts here.', lead: 'Save your story and keep your companion close.', cta: 'Create my account', icon: 'spark' },
    login: { eyebrow: 'Welcome back', title: 'Good to see you again.', lead: 'Pick up gently, right where you are.', cta: 'Log in', icon: 'spark' },
    forgot: { eyebrow: 'It happens to everyone', title: 'Forgot your password?', lead: "Enter your email and we'll send you a 6-digit code.", cta: 'Send my code', icon: 'mail' },
    code: { eyebrow: 'Check your email', title: 'Enter your code.', lead: `We sent a 6-digit code to ${email || 'your email'}.`, cta: 'Verify code', icon: 'lock' },
    reset: { eyebrow: 'Almost there', title: 'Choose a new password.', lead: "You'll be logged straight back in.", cta: 'Save and log in', icon: 'lock' },
  }
  const c = copy[mode]
  const backAction = mode === 'forgot' ? () => switchMode('login') : mode === 'code' ? () => switchMode('forgot') : mode === 'reset' ? () => switchMode('code') : back

  return <div className="screen auth-screen">
    {notice && (
      <button type="button" className="otp-notice" onClick={() => setNotice(null)}>
        <span className="otp-notice-icon"><Icon name="leaf" size={16} /></span>
        <span><small>REVIVE · now</small><strong>Your reset code</strong><em>Use {notice} to reset your Revive password.</em></span>
      </button>
    )}
    <header className="topbar"><Logo small /></header>
    <main><div className="auth-heading"><span><Icon name={c.icon} size={24} /></span><p className="eyebrow">{c.eyebrow}</p><h1>{c.title}</h1><p>{c.lead}</p></div>
      <form onSubmit={submit}>
        {mode === 'signup' && <label>Full name<input required value={data.name} onChange={e => setData({ ...data, name: e.target.value })} placeholder="What should we call you?" autoComplete="name" /></label>}
        {(mode === 'signup' || mode === 'login' || mode === 'forgot') && <label>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></label>}
        {(mode === 'signup' || mode === 'login') && <label>Password<input required minLength={6} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>}
        {mode === 'reset' && <label>New password<input required minLength={6} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete="new-password" /></label>}
        {(mode === 'signup' || mode === 'reset') && <label>Confirm password<input required type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Type your password again" autoComplete="new-password" /></label>}
        {mode === 'code' && <OtpInput value={code} onChange={setCode} />}
        {mode === 'login' && <button type="button" className="forgot" onClick={() => switchMode('forgot')}>Forgot password?</button>}
        {mode === 'code' && <button type="button" className="forgot" onClick={() => run(() => requestPasswordResetAction(email), (r) => setNotice(r.demoCode ?? null))}>Didn&apos;t get it? Send a new code</button>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <div className="footer-row"><BackSquare onClick={backAction} /><Button type="submit" disabled={pending || (mode === 'code' && code.length < 6)}>{pending ? 'One moment…' : c.cta}</Button></div>
      </form>
      {(mode === 'signup' || mode === 'login') && (
        <p className="auth-switch">{mode === 'login' ? 'New to Revive?' : 'Already have an account?'} <button onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></p>
      )}
    </main>
  </div>
}

/* ------------------------------------------------------------------ home */

function Home({ data, setData, setTab, plans, setPlans, onPause, openHobby, onPreviewReminder }: { data: Data; setData: SetData; setTab: (t: string) => void; plans: Record<string, WeeklyPlan>; setPlans: (hobby: string, plan: WeeklyPlan) => void; onPause: () => void; openHobby: (hobby: string) => void; onPreviewReminder: (hobby: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [skipped, setSkipped] = useState(false)
  const pet = petName(data)
  const name = firstName(data)
  const pause = data.pauseState
  const stats = weekStats(data)
  const stage = gardenStage(data)
  const main = data.hobbies[0]
  const mainState = main ? hobbyState(main, data) : null

  const returnEarly = () => setData(d => {
    const id = `welcome-${Date.now()}`
    return { ...d, pauseState: { ...d.pauseState, active: false }, gardenRewards: [...d.gardenRewards, { id, type: 'welcome', label: 'Welcome-back flower', source: 'came back to Revive after a break', date: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) }] }
  })

  if (pause.active) return <div className="tab-screen paused-home"><AppHeader title={name ? `Take your time, ${name}.` : 'Take your time.'} subtitle="Your journey is paused. Nothing has been lost." /><div className="paused-hero"><Companion type={data.companion} size={118} color={data.companionColor} pattern={data.companionPattern} mood="sleep" /><span>PAUSED WITH CARE</span><h2>Your break is officially yours.</h2><p>We&apos;ll gently check in on <strong>{pause.returnDate}</strong>. Until then, your progress and {pet}&apos;s garden are safe.</p></div><section className="return-project"><Image src={hobbyImage(pause.hobby)} alt="" width={64} height={64} /><div><small>WAITING FOR YOUR RETURN</small><strong>{pause.project}</strong><span>{pause.hobby}</span></div></section><button className="resume-button" onClick={returnEarly}>I&apos;m ready to come back early</button><label className="change-date">Change my return date<input type="date" value={pause.returnDate} onChange={e => setData(d => ({ ...d, pauseState: { ...d.pauseState, returnDate: e.target.value } }))} /></label><p className="paused-note">Normal reminders and weekly targets are suspended. Garden growth is preserved.</p></div>

  // Next planned session across all hobbies.
  const upcoming = data.hobbies
    .map((hobby) => ({ hobby, plan: plans[hobby], date: nextSessionDate(plans[hobby]) }))
    .filter((item): item is { hobby: string; plan: WeeklyPlan; date: Date } => Boolean(item.date))
    .sort((a, b) => a.date.getTime() - b.date.getTime())[0]
  const upcomingState = upcoming ? hobbyState(upcoming.hobby, data) : null
  const companionLine = stats.sessions
    ? `You've made time for yourself ${stats.sessions} ${stats.sessions === 1 ? 'time' : 'times'} this week. How are you feeling about it?`
    : 'Ready for one tiny step today? Even ten minutes counts — I’ll be right here.'

  return <div className="tab-screen home-screen"><AppHeader title={name ? `Hey, ${name}!` : 'Hey there!'} subtitle="Ready to make a little time for what you love?" />
    <div className="home-feature-grid">
      <button className="pause-square" onClick={onPause}><span className="pause-symbol"><i /><i /></span><strong>Pause</strong><p>It&apos;s okay to take a break.</p><small>Pause my journey <Icon name="arrow" size={13} /></small></button>
      <button className="garden-square" onClick={() => setTab('Garden')}><MiniGarden data={data} /><strong>{pet}&apos;s Garden</strong><p>{data.gardenRewards.length} {data.gardenRewards.length === 1 ? 'plant' : 'plants'} · Stage {stage.number}: {stage.name}</p><small>Visit garden <Icon name="arrow" size={13} /></small></button>
    </div>
    <section className="companion-banner"><div className="speech"><span>{pet} says</span><p>“{companionLine}”</p><button onClick={() => setTab('Companion')}>Check in <Icon name="arrow" size={15} /></button></div><Companion type={data.companion} size={112} color={data.companionColor} pattern={data.companionPattern} /></section>

    {mainState ? (
      <section className="continue-card"><Image src={hobbyImage(main)} alt="" width={105} height={137} /><div>
        <small>{!mainState.assessed ? 'FIND YOUR STARTING POINT' : mainState.progress.started ? 'CONTINUE WHERE YOU LEFT OFF' : 'UP NEXT'}</small>
        <h3>{mainState.assessed ? mainState.project.title : main}</h3>
        <p>{mainState.assessed ? (mainState.allFinished ? 'Every project finished!' : `Step ${mainState.stepIndex + 1} of ${mainState.project.steps.length}: ${mainState.step.title}`) : '5 quick questions to shape your projects'}</p>
        <ProgressBar ratio={mainState.assessed ? mainState.progress.handled / mainState.project.steps.length : 0} label="Current project progress" />
        <button onClick={() => openHobby(main)}>{mainState.assessed ? (mainState.progress.started ? 'Continue' : 'Open') : 'Start'} <Icon name="arrow" size={14} /></button>
      </div></section>
    ) : (
      <button className="add-hobby-card" onClick={() => setTab('My Hobbies')}><span><Icon name="plus" /></span><div><strong>Add your first hobby</strong><small>We&apos;ll build a gentle path around it</small></div></button>
    )}

    {upcoming && upcomingState && !skipped && <section className="next-session"><div className="session-date"><strong>{upcoming.date.getDate()}</strong><span>{upcoming.date.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</span></div><div><span>UPCOMING · {upcoming.hobby.toUpperCase()}</span><h3>{upcomingState.assessed ? upcomingState.step.title : 'Starting-point check'}</h3><p><Icon name="clock" size={14} /> {formatSessionTime(upcoming.date)} · {upcoming.plan.minutes} min</p>{upcoming.plan.remindBefore > 0 && <p className="session-reminder"><Icon name="bell" size={13} /> {describeReminder(upcoming.plan.remindBefore)}</p>}</div><div className="session-actions"><button onClick={() => setEditing(upcoming.hobby)} aria-label="Reschedule session"><Icon name="edit" size={16} /></button><button onClick={() => setSkipped(true)} aria-label="Hide this session"><Icon name="close" size={16} /></button></div></section>}

    {data.hobbies.length > 0 && <>
      <div className="section-heading"><div><span>YOUR WEEK, YOUR WAY</span><h2>Flexible plans for real life</h2></div></div>
      <div className="weekly-plans">{data.hobbies.map((h, i) => {
        const plan = plans[h]
        const progress = planProgress(data, h, plan)
        return <button key={h} onClick={() => setEditing(h)} className={!plan.enabled ? 'disabled' : ''}><span className={`plan-icon hobby-color-${i % 3}`}><Icon name={hobbyIcon(h)} /></span><div><strong>{h}</strong><small>{plan.enabled ? `${describeDays(plan.days)} · ${formatClock(plan.time)} · ${plan.minutes} min` : 'Scheduling paused'}</small>{plan.enabled && <small className="plan-goal">{progress.done >= plan.count ? `${progress.done} this week · goal met!` : `${progress.done} of ${plan.count} this week`}{plan.remindBefore ? ` · 🔔 ${plan.remindBefore === 60 ? '1 hr' : `${plan.remindBefore} min`} before` : ''}</small>}<ProgressBar ratio={progress.ratio} label={`${h} sessions this week`} /></div><Icon name="edit" size={17} /></button>
      })}</div>
    </>}

    <div className="section-heading"><div><span>A WEEK WORTH NOTICING</span><h2>Your activity this week</h2></div></div>
    <div className="stat-grid"><div><strong>{stats.sessions}</strong><span>{stats.sessions === 1 ? 'session' : 'sessions'} enjoyed</span></div><div><strong>{formatMinutes(stats.minutes)}</strong><span>time for yourself</span></div><div><strong>{stats.projectsCompleted}</strong><span>{stats.projectsCompleted === 1 ? 'project' : 'projects'} completed</span></div><div><strong>{data.hobbies.length}</strong><span>active hobbies</span></div></div>
    {!stats.sessions && <p className="stat-hint">Finish a timed step in My Hobbies and it&apos;ll show up here.</p>}

    {editing && <div className="modal-backdrop" onClick={() => setEditing(null)}><div className="sheet plan-sheet" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><button className="sheet-close" onClick={() => setEditing(null)} aria-label="Close"><Icon name="close" /></button><p className="eyebrow">EDIT WEEKLY RHYTHM</p><h2>{editing}</h2>{(() => {
      const p = plans[editing]
      const update = (next: Partial<WeeklyPlan>) => setPlans(editing, { ...p, ...next, count: Math.max(1, (next.days ?? p.days).length) })
      return <>
        <SchedulePicker value={p} onChange={value => update(value)} />
        <div className="plan-summary"><Icon name="calendar" size={17} /><span>{p.days.length ? `${describeDays(p.days)} at ${formatClock(p.time)} · ${p.minutes} min · ${describeReminder(p.remindBefore).toLowerCase()}` : 'Pick at least one day'}</span></div>
        {p.remindBefore > 0 && <button className="preview-reminder" onClick={() => { setEditing(null); onPreviewReminder(editing) }}><Icon name="bell" size={15} /> Preview the reminder</button>}
        <button className={`schedule-toggle ${!p.enabled ? 'off' : ''}`} onClick={() => update({ enabled: !p.enabled })}>{p.enabled ? 'Temporarily pause this schedule' : 'Turn this schedule back on'}</button>
        <Button disabled={!p.days.length} onClick={() => { setSkipped(false); setEditing(null) }}>Save changes</Button>
      </>
    })()}</div></div>}
  </div>
}

/* ---------------------------------------------------------------- garden */

function GardenScreen({ data, onBack, highlightId }: { data: Data; onBack: () => void; highlightId?: string }) {
  const stage = gardenStage(data)
  const pet = petName(data)
  const [selected, setSelected] = useState<GardenReward | null>(null)
  const [showStages, setShowStages] = useState(false)
  const journal = [...data.gardenRewards].reverse()
  const plants = data.gardenRewards.length
  return <div className="tab-screen garden-screen">
    <button className="back-link" onClick={onBack}><Icon name="back" />Home</button>
    <div className="garden-heading"><p className="eyebrow">EVERY LITTLE MOMENT GROWS</p><h1>{pet}&apos;s Garden</h1><p>Every step you finish plants something new. Hover over a plant (or tap it) to see what helped it grow — and tap {pet} for a pep talk.</p></div>
    <GardenScene data={data} highlightId={highlightId} onOpen={setSelected} />
    <section className="garden-level">
      <div><span>STAGE {stage.number} OF 4</span><h2>{stage.name}</h2><p className="stage-meaning">{stage.meaning}</p><p>{stage.nextName ? <>{stage.remaining} more {stage.remaining === 1 ? 'plant' : 'plants'} until <strong>{stage.nextName}</strong> — {stage.nextUnlock?.toLowerCase()}.</> : 'Your garden is thriving — and can always keep growing.'}</p></div>
      <strong>{plants}<small>{plants === 1 ? 'plant' : 'plants'}</small></strong>
      <ProgressBar ratio={stage.ratio} label="Progress to the next garden stage" />
      <button className="stage-toggle" onClick={() => setShowStages(s => !s)}>{showStages ? 'Hide' : 'What do the stages mean?'} <Icon name="chevron" size={14} /></button>
    </section>
    {showStages && <ol className="stage-ladder">{GARDEN_STAGES.map((s, i) => {
      const state = i + 1 < stage.number ? 'done' : i + 1 === stage.number ? 'current' : 'next'
      return <li key={s.name} className={state}><span>{state === 'done' ? <Icon name="check" size={13} /> : i + 1}</span><div><strong>{s.name}</strong><small>{s.from === 0 ? 'From your first plant' : `At ${s.from} plants`} · {s.unlock}</small><p>{s.meaning}</p></div></li>
    })}<li className="stage-note"><Icon name="leaf" size={14} /><p>One plant grows for every step you finish, and a tree for every finished project. Plants are never taken away — even if you pause.</p></li></ol>}
    <div className="section-heading"><div><span>GARDEN JOURNAL</span><h2>What you&apos;ve grown</h2></div></div>
    {!journal.length && <div className="empty-state"><Icon name="leaf" /><p>Nothing planted yet. Finish a step in My Hobbies and watch the first flower appear.</p></div>}
    <div className="garden-rewards">{journal.map(r => <button onClick={() => setSelected(r)} key={r.id}><span className="journal-plant"><PlantArt reward={r} /></span><div><strong>{r.label}</strong><small>{capitalise(r.source)} · {r.date}</small></div><Icon name="chevron" size={16} /></button>)}</div>
    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="sheet garden-detail" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><button className="sheet-close" onClick={() => setSelected(null)} aria-label="Close"><Icon name="close" /></button><PlantPortrait reward={selected} /><p className="eyebrow">GARDEN MEMORY</p><h2>{selected.label}</h2><p>This grew on {selected.date} when you <strong>{selected.source}</strong>.</p><div className="garden-memory-note"><Companion type={data.companion} size={64} color={data.companionColor} pattern={data.companionPattern} mood="happy" /><span>“This one reminds me that small steps really do become something beautiful.” — {pet}</span></div></div></div>}
  </div>
}

/* ------------------------------------------------------------- companion */

function CompanionTab({ data, plans }: { data: Data; plans: Record<string, WeeklyPlan> }) {
  const pet = petName(data)
  const hobby = data.hobbies[0]
  const state = hobby ? hobbyState(hobby, data) : null
  const [input, setInput] = useState('')
  const [mood, setMood] = useState<'idle' | 'happy'>('idle')
  const intro = state?.assessed
    ? `Hi ${firstName(data) || 'friend'}! I remember you're on “${state.project.title}” in ${hobby}. Next up: ${state.step.title.toLowerCase()}. What would make it feel easier?`
    : hobby
      ? `Hi ${firstName(data) || 'friend'}! Shall we find your starting point in ${hobby}? It's five quick questions in My Hobbies.`
      : `Hi ${firstName(data) || 'friend'}! Add a hobby and I'll help you take the first small step.`
  const [messages, setMessages] = useState([{ from: 'pet', text: intro }])
  const respond = (text: string) => {
    if (!text.trim()) return
    const lower = text.toLowerCase()
    let answer = state?.assessed
      ? `For “${state.step.title}”, give it ${state.step.minutes} minutes and focus only on ${state.step.skill}. You don't need to finish everything today.`
      : 'Start tiny: open your materials for five minutes, with full permission to stop there.'
    if (lower.includes('motivat')) answer = `It makes sense that motivation comes and goes. ${hobby ? `Your ${hobby} progress is still here.` : ''} How about five minutes, with full permission to stop there?`
    else if (lower.includes('next') && state?.assessed) {
      const after = state.projects.find(p => p.id !== state.project.id && !data.projectRecords[`${hobby}::${p.id}`]?.completions)
      answer = `You're ${state.progress.handled} of ${state.project.steps.length} steps into “${state.project.title}”. ${after ? `After that, I'd try “${after.title}” (${difficultyLabel(after.level)}).` : 'After that, you’ll have tried every project — amazing!'}`
    }
    else if ((lower.includes('plan') || lower.includes('session')) && hobby) {
      const plan = plans[hobby] ?? defaultPlan(0)
      const when = nextSessionDate(plan)
      answer = when ? `Your next planned ${hobby} time is ${formatSessionTime(when)}. I'd start with five minutes of setup, then one focused step.` : 'Your schedule is paused — want to pick one day this week from the Home screen?'
    } else if ((lower.includes('teach') || lower.includes('help')) && state?.assessed) answer = `Here's a tiny lesson for “${state.step.title}”: ${state.step.tip}`
    setMessages(m => [...m, { from: 'user', text }, { from: 'pet', text: answer }])
    setInput('')
    setMood('happy')
    window.setTimeout(() => setMood('idle'), 900)
  }
  const prompts = ['Help me with my project', 'What should I try next?', 'Give me some motivation', 'Teach me something new', 'Plan my next session']
  return <div className="tab-screen companion-tab"><AppHeader title={pet} subtitle={`${companions.find(c => c.type === data.companion)?.trait || 'Calm & curious'} hobby assistant`} />
    <div className="companion-stage"><span className="stage-spark s1"><Icon name="spark" /></span><Companion type={data.companion} size={178} color={data.companionColor} pattern={data.companionPattern} mood={mood} /><span className="mood-badge"><i /> Here with you</span></div>
    {state?.assessed && <div className="context-chip"><Icon name={hobbyIcon(hobby)} size={15} /><span>{hobby} · {state.project.title} · Step {state.stepIndex + 1}</span></div>}
    <div className="message-history">{messages.map((m, i) => <div key={i} className={`message ${m.from}`}>{m.from === 'pet' && <span><Icon name="spark" size={13} /></span>}<p>{m.text}</p></div>)}</div>
    <div className="quick-prompts">{prompts.map(p => <button key={p} onClick={() => respond(p)}>{p}</button>)}</div>
    <form className="chat-input" onSubmit={e => { e.preventDefault(); respond(input) }}><input value={input} onChange={e => setInput(e.target.value)} placeholder={`Ask ${pet} about your hobbies...`} /><button type="submit" disabled={!input.trim()} aria-label="Send"><Icon name="arrow" size={18} /></button></form>
    <p className="simulation-note">Context-aware responses are simulated for this prototype.</p>
  </div>
}

/* ------------------------------------------------------------------ feed */

type FeedState = { items: FeedItem[]; page: number; loading: boolean; error?: string }
type FeedCell = { kind: 'photo'; item: FeedItem } | { kind: 'idea'; project: Project } | { kind: 'member'; post: CommunityPostView }

function ScopeTabs<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="scope-tabs" role="tablist">{options.map(([id, label]) => <button key={id} role="tab" aria-selected={value === id} className={value === id ? 'active' : ''} onClick={() => onChange(id)}>{label}</button>)}</div>
}

function FeedTab({ data, setData, openHobby, openProject, addHobby, communityPosts, onPostCreated }: { data: Data; setData: SetData; openHobby: (hobby: string) => void; openProject: (hobby: string, projectId: string) => void; addHobby: (hobby: string) => void; communityPosts: CommunityPostView[]; onPostCreated: (post: CommunityPostView) => void }) {
  const others = HOBBY_CATEGORIES.filter(h => !data.hobbies.includes(h))
  const [scope, setScope] = useState<'mine' | 'explore' | 'saved'>(data.hobbies.length ? 'mine' : 'explore')
  const chips = scope === 'mine' ? data.hobbies : scope === 'explore' ? others : []
  const [hobby, setHobby] = useState(chips[0] ?? HOBBY_CATEGORIES[0])
  const [feeds, setFeeds] = useState<Record<string, FeedState>>({})
  const [open, setOpen] = useState<FeedItem | null>(null)
  const [openPost, setOpenPost] = useState<CommunityPostView | null>(null)
  const [composing, setComposing] = useState(false)
  const [postedNote, setPostedNote] = useState(false)
  const saved = data.social.savedFeed
  const active = chips.includes(hobby) ? hobby : chips[0]

  const load = async (h: string, page: number) => {
    setFeeds(f => ({ ...f, [h]: { items: f[h]?.items ?? [], page: f[h]?.page ?? 0, loading: true } }))
    const result = await loadFeedAction(h, page)
    setFeeds(f => {
      const previous = page === 1 ? [] : f[h]?.items ?? []
      const fresh = result.items.filter(item => !previous.some(p => p.id === item.id))
      return { ...f, [h]: { items: [...previous, ...fresh], page, loading: false, error: result.ok ? undefined : result.message } }
    })
  }
  const loaded = active ? feeds[active] : undefined
  useEffect(() => {
    if (scope !== 'saved' && active && !loaded) void load(active, 1)
  }, [scope, active, loaded])

  const isSaved = (item: FeedItem) => saved.some(x => x.id === item.id)
  const toggleSave = (item: FeedItem) => setData(d => ({ ...d, social: { ...d.social, savedFeed: d.social.savedFeed.some(x => x.id === item.id) ? d.social.savedFeed.filter(x => x.id !== item.id) : [...d.social.savedFeed, item] } }))
  const mine = (h: string) => data.hobbies.includes(h)
  const tryIdea = (h: string, project: Project) => { if (!mine(h)) addHobby(h); openProject(h, project.id) }

  const items = scope === 'saved' ? saved : loaded?.items ?? []
  const ideas = scope === 'saved' || !active ? [] : guideFor(active).projects
  // Revive members' posts for this hobby, newest first, mixed in with the photos.
  const members = scope === 'saved' || !active ? [] : communityFeed(communityPosts).filter(p => p.hobby === active)
  const cells: FeedCell[] = []
  if (members[0]) cells.push({ kind: 'member', post: members[0] })
  items.forEach((item, i) => {
    cells.push({ kind: 'photo', item })
    const idea = ideas[Math.floor(i / 4)]
    if (i % 4 === 3 && idea) cells.push({ kind: 'idea', project: idea })
    const member = members[1 + Math.floor(i / 3)]
    if (i % 3 === 1 && member) cells.push({ kind: 'member', post: member })
  })
  if (!items.length && loaded && !loaded.loading) {
    members.slice(1).forEach(post => cells.push({ kind: 'member', post }))
    ideas.forEach(project => cells.push({ kind: 'idea', project }))
  }

  return <div className="tab-screen inspiration-tab"><AppHeader title="Explore" subtitle="Real work from real people, plus project ideas to try." action={<button className="feed-post-button" onClick={() => { setComposing(true); setPostedNote(false) }} aria-label="Post to Explore"><Icon name="plus" size={16} /> Post</button>} />
    <ScopeTabs value={scope} onChange={s => { setScope(s); const list = s === 'mine' ? data.hobbies : s === 'explore' ? others : []; if (list.length && !list.includes(hobby)) setHobby(list[0]) }} options={[['mine', 'My hobbies'], ['explore', 'Other hobbies'], ['saved', `Saved (${saved.length})`]]} />
    {scope === 'mine' && !data.hobbies.length && <div className="empty-state"><Icon name="sprout" /><p>Add a hobby to see inspiration for it here.</p></div>}
    {chips.length > 0 && <div className="interest-chips">{chips.map(h => <button className={active === h ? 'selected' : ''} onClick={() => setHobby(h)} key={h}><Icon name={hobbyIcon(h)} size={14} /> {h}</button>)}</div>}
    {postedNote && <div className="published-note"><Icon name="check" size={16} />Posted! It&apos;s in Explore and the Community.</div>}
    {scope !== 'saved' && active && <button className="composer-prompt feed-composer" onClick={() => { setComposing(true); setPostedNote(false) }}><span className="feed-avatar">{(data.name || 'Y')[0].toUpperCase()}</span><span>Share your {active.toLowerCase()} with everyone…</span><Icon name="camera" size={18} /></button>}
    {scope === 'explore' && active && <div className="explore-banner"><Icon name="compass" size={18} /><p>Curious about <strong>{active}</strong>? Browse what people make, then try an Easy project.</p><button onClick={() => addHobby(active)}>Add</button></div>}
    {loaded?.loading && !items.length && <div className="feed-grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className={`feed-skeleton ${i % 3 === 0 ? 'tall' : ''}`} />)}</div>}
    {loaded?.error && <p className="feed-error"><Icon name="spark" size={14} /> {loaded.error} Here are some project ideas instead.</p>}
    {scope === 'saved' && !saved.length && <div className="empty-state"><Icon name="bookmark" /><p>Nothing saved yet. Tap the bookmark on anything you love.</p></div>}
    <div className="feed-grid">{cells.map((cell, i) => cell.kind === 'member'
      ? <article key={`member-${cell.post.id}`} className="member-card" onClick={() => setOpenPost(cell.post)}>
          <img src={cell.post.image || hobbyImage(cell.post.hobby)} alt={`${cell.post.user}'s ${cell.post.hobby} post`} loading="lazy" />
          <span className="member-badge"><Icon name="people" size={11} /> Revive member</span>
          <div><span className="member-who"><i className="feed-avatar">{cell.post.initial}</i><strong>{cell.post.user}</strong><small>{timeAgo(cell.post.createdAt)}</small></span><p>{cell.post.caption}</p><em><Icon name="heart" size={12} /> {cell.post.likes}</em></div>
        </article>
      : cell.kind === 'photo'
      ? <article key={cell.item.id} className={`inspiration-card ${i % 5 === 0 ? 'tall' : ''}`} onClick={() => setOpen(cell.item)}>
          <img src={cell.item.image} alt={cell.item.title} loading="lazy" />
          <button className={`save-pin ${isSaved(cell.item) ? 'saved' : ''}`} onClick={e => { e.stopPropagation(); toggleSave(cell.item) }} aria-label={isSaved(cell.item) ? 'Remove from saved' : 'Save'}><Icon name={isSaved(cell.item) ? 'check' : 'bookmark'} size={14} /></button>
          <div><small>{cell.item.hobby}</small><h3>{cell.item.title}</h3>{cell.item.creator && <em>by {cell.item.creator}</em>}</div>
        </article>
      : <article key={`idea-${cell.project.id}`} className="idea-card">
          <span className="idea-icon"><Icon name={hobbyIcon(active)} size={18} /></span>
          <small>PROJECT IDEA</small>
          <h3>{cell.project.title}</h3>
          <p><DifficultyBadge level={cell.project.level} /> {projectMinutes(cell.project)} min</p>
          <button onClick={() => tryIdea(active, cell.project)}>{mine(active) ? 'Open project' : 'Add & try'} <Icon name="arrow" size={13} /></button>
        </article>)}</div>
    {scope !== 'saved' && loaded && !loaded.error && items.length > 0 && <button className="load-more" disabled={loaded.loading} onClick={() => active && load(active, loaded.page + 1)}>{loaded.loading ? 'Loading…' : 'Show more'}</button>}
    {composing && <PostComposer data={data} hobby={active || data.hobbies[0] || 'Painting & Drawing'} where="Explore" onClose={() => setComposing(false)} onPosted={post => { onPostCreated(post); setComposing(false); setPostedNote(true); if (scope === 'saved') setScope('mine') }} />}
    {openPost && <div className="modal-backdrop" onClick={() => setOpenPost(null)}><div className="sheet member-sheet" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><button className="sheet-close" onClick={() => setOpenPost(null)} aria-label="Close"><Icon name="close" /></button><SocialPost post={openPost} data={data} /></div></div>}
    <p className="feed-credit">Photos via <a href="https://openverse.org" target="_blank" rel="noopener noreferrer">Openverse</a> — openly licensed work shared by real people. Tap any photo for its creator and license.</p>
    {open && <div className="modal-backdrop" onClick={() => setOpen(null)}><div className="inspiration-sheet" onClick={e => e.stopPropagation()}><button className="sheet-close" onClick={() => setOpen(null)} aria-label="Close"><Icon name="close" /></button><img src={open.image} alt={open.title} /><div><p className="eyebrow">{open.hobby} inspiration</p><h2>{open.title}</h2><p className="credit-line">{open.creator ? <>By {open.creatorUrl ? <a href={open.creatorUrl} target="_blank" rel="noopener noreferrer">{open.creator}</a> : open.creator}</> : 'Shared'}{open.provider ? ` on ${open.provider}` : ''}{open.license ? ` · ${open.license}` : ''}</p><div className="post-actions"><button onClick={() => toggleSave(open)}><Icon name={isSaved(open) ? 'check' : 'bookmark'} size={17} />{isSaved(open) ? 'Saved' : 'Save'}</button>{open.sourceUrl && <a href={open.sourceUrl} target="_blank" rel="noopener noreferrer"><Icon name="external" size={17} />View original</a>}</div>{mine(open.hobby) ? <Button onClick={() => { setOpen(null); openHobby(open.hobby) }}>Find a project like this</Button> : <Button onClick={() => { setOpen(null); addHobby(open.hobby); openHobby(open.hobby) }}>Add {open.hobby} to my hobbies</Button>}</div></div></div>}
  </div>
}

/* ------------------------------------------------------------- community */

function timeAgo(iso?: string) {
  if (!iso) return 'Recently'
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`
  return `${Math.round(minutes / 1440)}d ago`
}

const seeded = (text: string, min: number, span: number) => min + ([...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 7) % span)

const EVENTS: Record<string, [string, string]> = {
  'Painting & Drawing': ['Sketch & slow coffee', 'In person · Local café'],
  Music: ['Open jam for returners', 'In person · Community hall'],
  Singing: ['Beginner choir drop-in', 'Online · Video call'],
  Reading: ['Silent book club', 'In person · Library'],
  Writing: ['Gentle writing sprint', 'Online · Video call'],
  Fitness: ['Gentle yoga in the park', 'In person · City park'],
  Sports: ['Friendly mixed-ability tennis', 'In person · Public courts'],
  Dance: ['Beginner salsa social', 'In person · Dance studio'],
  Photography: ['Golden-hour photo walk', 'In person · Riverside'],
  Cooking: ['Community supper club', 'In person · Shared kitchen'],
  Baking: ['Sourdough starter swap', 'In person · Bakery'],
  Gardening: ['Seed swap & cuttings table', 'In person · Allotment'],
  'Yarn Crafts': ['Stitch & chat circle', 'In person · Yarn shop'],
  Woodworking: ['Open workshop evening', 'In person · Makerspace'],
  Crafts: ['Make-and-take card night', 'In person · Craft studio'],
  Gaming: ['Cosy board game night', 'In person · Game café'],
  Hiking: ['Easy 5km nature walk', 'In person · Trailhead'],
}

const SAMPLE_POSTS = (): CommunityPostView[] => {
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()
  return [
    { id: 'sample-aanya', user: 'Aanya', initial: 'A', hobby: 'Painting & Drawing', caption: 'Finally got back to painting after almost a year. Started with soft clouds and honestly forgot how much I enjoyed this.', image: '/images/watercolor.jpg', likes: 84, createdAt: hoursAgo(2), tags: ['watercolor', 'startagain'] },
    { id: 'sample-kabir', user: 'Kabir', initial: 'K', hobby: 'Music', caption: 'Slowed this song right down and found the joy in it again. No rush, just four good chords.', image: '/images/guitar.jpg', likes: 51, createdAt: hoursAgo(9), tags: ['guitar'] },
    { id: 'sample-sofia', user: 'Sofia', initial: 'S', hobby: 'Baking', caption: 'First loaf in three years. Lopsided, a bit dense, completely delicious.', image: '/images/baking.jpg', likes: 63, createdAt: hoursAgo(20), tags: ['bread', 'revivechallenge'] },
    { id: 'sample-mei', user: 'Mei', initial: 'M', hobby: 'Gardening', caption: 'My windowsill herbs survived a whole month. Tiny win, big smile.', image: '/images/garden.jpg', likes: 37, createdAt: hoursAgo(30), tags: ['herbs'] },
    { id: 'sample-ama', user: 'Ama', initial: 'A', hobby: 'Dance', caption: 'Learned 16 counts in my living room. My cat was not impressed. I was.', image: '/images/dance.jpg', likes: 45, createdAt: hoursAgo(44), tags: ['hiphop'] },
    { id: 'sample-leo', user: 'Leo', initial: 'L', hobby: 'Crafts', caption: 'Pressed flowers from my walk turned into birthday cards. Slow, calm Sunday.', image: '/images/botanical.jpg', likes: 29, createdAt: hoursAgo(60), tags: ['handmade'] },
    { id: 'sample-jonah', user: 'Jonah', initial: 'J', hobby: 'Photography', caption: 'Golden hour from the bus stop. Took twenty shots; kept this one.', image: '/images/photography.jpg', likes: 58, createdAt: hoursAgo(75), tags: ['goldenhour'] },
    { id: 'sample-rosa', user: 'Rosa', initial: 'R', hobby: 'Painting & Drawing', caption: 'Ten cups in ten minutes. None of them are round. All of them are mine.', image: '/images/watercolor.jpg', likes: 22, createdAt: hoursAgo(98), tags: ['sketchbook'] },
  ]
}

/** Saved posts plus sample posts, newest first, with old hobby names updated. */
const communityFeed = (persisted: CommunityPostView[]) =>
  [...persisted.map(post => ({ ...post, hobby: canonicalHobby(post.hobby) })), ...SAMPLE_POSTS()]

/** One community post with its own like, comment and save state. */
function SocialPost({ post, data, onProfile }: { post: CommunityPostView; data: Data; onProfile?: () => void }) {
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)
  const [commenting, setCommenting] = useState(false)
  const [comment, setComment] = useState('')
  const [comments, setComments] = useState<string[]>([])
  const image = post.image || hobbyImage(post.hobby)
  return <article className="social-post">
    <header><button onClick={onProfile}><span className="feed-avatar">{post.initial}</span><div><strong>{post.user}</strong><small>{post.hobby} · {timeAgo(post.createdAt)}</small></div></button></header>
    <img className="post-image" src={image} alt={`${post.user}'s ${post.hobby} project`} loading="lazy" />
    <div className="social-actions">
      <button className={liked ? 'active' : ''} onClick={() => setLiked(!liked)} aria-label="Like"><Icon name="heart" size={18} />{post.likes + (liked ? 1 : 0)}</button>
      <button onClick={() => setCommenting(!commenting)} aria-label="Comment"><Icon name="message" size={18} />{comments.length}</button>
      <button className={saved ? 'active' : ''} onClick={() => setSaved(!saved)} aria-label="Save"><Icon name="bookmark" size={18} /></button>
    </div>
    <p><strong>{post.user}</strong> {post.caption}</p>
    <div className="post-tags">{(post.tags?.length ? post.tags : [post.hobby.toLowerCase().replace(/[^a-z]+/g, '')]).map(t => `#${t}`).join(' ')}</div>
    {comments.map((c, j) => <p className="comment" key={j}><strong>{data.name || 'You'}</strong> {c}</p>)}
    {commenting && <form className="comment-box" onSubmit={e => { e.preventDefault(); if (comment.trim()) { setComments([...comments, comment]); setComment('') } }}><input value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a kind comment..." /><button>Post</button></form>}
  </article>
}

/** Sheet for writing a post with an optional photo. Used by Explore, Community and circles. */
function PostComposer({ data, hobby: initialHobby, tags: initialTags = '#startagain', where = 'Community', onClose, onPosted }: { data: Data; hobby: string; tags?: string; where?: string; onClose: () => void; onPosted: (post: CommunityPostView) => void }) {
  const [hobby, setHobby] = useState(initialHobby)
  const [tags, setTags] = useState(initialTags)
  const [caption, setCaption] = useState('')
  const [photo, setPhoto] = useState<ProjectPhoto | null>(null)
  const [error, setError] = useState('')
  const [posting, setPosting] = useState(false)
  const allHobbies = [...new Set([...data.hobbies, ...HOBBY_CATEGORIES])]
  const myPhotos = Object.values(data.projectRecords).flatMap(record => record.photos.map(p => ({ ...p, hobby: record.hobby })))
  const publish = async () => {
    setPosting(true)
    setError('')
    const result = await createCommunityPostAction({ caption, hobby, tags: tags.split(/\s+/).filter(Boolean), image: photo?.url, mediaId: photo?.mediaId })
    setPosting(false)
    if (!result.ok || !result.post) return setError(result.message || 'Unable to publish right now.')
    onPosted(result.post)
  }
  return <div className="modal-backdrop" onClick={onClose}><div className="sheet create-post" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><button className="sheet-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
    <p className="eyebrow">SHARE YOUR MOMENT</p><h2>Post to {where}</h2>
    <p className="composer-note">Your post shows up in Explore and the {hobby} Circle.</p>
    {photo ? <div className="post-photo-preview"><img src={photo.url} alt="Your photo" /><button onClick={() => setPhoto(null)} aria-label="Remove photo"><Icon name="close" size={14} /></button></div> : <PhotoPicker label="Add a photo" alt={`${hobby} post by ${data.name || 'a Revive member'}`} onUploaded={setPhoto} />}
    {!photo && myPhotos.length > 0 && <><p className="sheet-label">Or pick from your finished work</p><div className="photo-choices">{myPhotos.slice(-8).reverse().map(p => <button key={p.url + p.date} onClick={() => { setPhoto(p); setHobby(p.hobby) }}><img src={p.url} alt="" /></button>)}</div></>}
    <label className="field-label">Caption<textarea value={caption} onChange={e => setCaption(e.target.value)} placeholder="What would you like to share?" /></label>
    <label className="field-label">Hobby<select value={hobby} onChange={e => setHobby(e.target.value)}>{allHobbies.map(h => <option key={h}>{h}</option>)}</select></label>
    <label className="field-label">Tags<input value={tags} onChange={e => setTags(e.target.value)} placeholder="#workinprogress #startagain" /></label>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <Button disabled={!caption.trim() || posting} onClick={publish}>{posting ? 'Publishing…' : 'Publish post'}</Button>
  </div></div>
}

const MEMBER_NAMES = ['Aanya', 'Kabir', 'Mei', 'Sofia', 'Jonah', 'Ama', 'Leo', 'Rosa', 'Theo', 'Priya', 'Noor', 'Sam', 'Iris', 'Dev', 'Lena', 'Omar']
const AVATAR_TINTS = ['#2148b6', '#f5dd69', '#9fb4ee', '#173586', '#e1e8fb']

function circleDetails(hobby: string) {
  const members = seeded(hobby, 120, 900)
  const start = seeded(hobby + 'm', 0, MEMBER_NAMES.length)
  return {
    members,
    postsThisWeek: seeded(hobby + 'new', 3, 20),
    online: seeded(hobby + 'on', 4, 26),
    founded: ['March', 'June', 'August', 'October'][seeded(hobby, 0, 4)],
    faces: Array.from({ length: 5 }, (_, i) => MEMBER_NAMES[(start + i * 3) % MEMBER_NAMES.length]),
    about: `A friendly corner for people finding their way back to ${hobby.toLowerCase()}. Share small wins, ask beginner questions, and cheer each other on — no experience or fancy gear needed.`,
  }
}

/** The inside of one circle: who's there, what's happening, and an invitation to join. */
function CircleView({ hobby, data, posts, joined, onJoin, onLeave, onBack, onPost, onRsvp, openProject, addHobby }: { hobby: string; data: Data; posts: CommunityPostView[]; joined: boolean; onJoin: () => void; onLeave: () => void; onBack: () => void; onPost: () => void; onRsvp: () => void; openProject: (hobby: string, projectId: string) => void; addHobby: (hobby: string) => void }) {
  const info = circleDetails(hobby)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [justJoined, setJustJoined] = useState(false)
  const circlePosts = posts.filter(p => p.hobby === hobby)
  const visiblePosts = joined ? circlePosts : circlePosts.slice(0, 1)
  const easy = guideFor(hobby).projects.filter(p => p.level === 1)
  const weekNumber = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / (7 * 86400_000))
  const project = easy[weekNumber % Math.max(1, easy.length)] ?? guideFor(hobby).projects[0]
  const step = project.steps[Math.min(1, project.steps.length - 1)]
  const [eventTitle, eventPlace] = EVENTS[hobby] ?? [`${hobby} meet-up`, 'Online · Video call']
  const eventDate = new Date()
  eventDate.setDate(eventDate.getDate() + 3 + seeded(hobby, 0, 6))
  eventDate.setHours(seeded(hobby, 0, 2) ? 18 : 10, 30, 0, 0)
  const going = data.social.events.includes(`event-${hobby}`)
  const join = () => { onJoin(); setJustJoined(true) }
  const [chatOpen, setChatOpen] = useState(false)
  const preview = sampleChat(hobby).at(-1)!

  if (chatOpen && joined) return <CircleChat hobby={hobby} data={data} members={info.members + 1} online={info.online} onBack={() => setChatOpen(false)} />

  return <div className="tab-screen circle-view">
    <button className="back-link" onClick={onBack}><Icon name="back" />Circles</button>
    <section className="circle-hero">
      <Image src={hobbyImage(hobby)} alt="" width={420} height={200} />
      <div className="circle-hero-body">
        <span className="circle-hero-icon"><Icon name={hobbyIcon(hobby)} size={22} /></span>
        <p className="eyebrow">REVIVE CIRCLE</p>
        <h1>{hobby} Circle</h1>
        <p>Started in {info.founded} · Public · Beginner-friendly</p>
      </div>
    </section>

    <div className="circle-stats">
      <div><strong>{(info.members + (joined ? 1 : 0)).toLocaleString()}</strong><span>members</span></div>
      <div><strong>{info.postsThisWeek + circlePosts.filter(p => !p.id.startsWith('sample')).length}</strong><span>posts this week</span></div>
      <div><strong><i className="online-dot" />{info.online}</strong><span>online now</span></div>
    </div>

    <div className="circle-faces">
      <div className="face-stack">{info.faces.map((name, i) => <span key={name} style={{ background: AVATAR_TINTS[i % AVATAR_TINTS.length], color: i % 5 === 1 || i % 5 === 4 ? '#173586' : 'white' }}>{name[0]}</span>)}{joined && <span className="me">{(data.name || 'Y')[0].toUpperCase()}</span>}</div>
      <p><strong>{info.faces.slice(0, 2).join(', ')}</strong> and {(info.members - 2).toLocaleString()} others{joined ? ', including you' : ''}</p>
    </div>

    {joined ? (
      <section className={`circle-member-card ${justJoined ? 'welcome' : ''}`}>
        <div><Icon name="check" size={16} /><p><strong>{justJoined ? `Welcome to the ${hobby} Circle!` : "You're a member"}</strong><small>{justJoined ? 'Say hi with a first post — people here love a small win.' : 'Your posts in this hobby appear here.'}</small></p></div>
        <div className="circle-member-actions">
          <button className="primary-pill" onClick={onPost}><Icon name="camera" size={15} /> Post in this circle</button>
          {confirmLeave ? <button className="ghost-pill" onClick={() => { onLeave(); setConfirmLeave(false); setJustJoined(false) }}>Tap again to leave</button> : <button className="ghost-pill" onClick={() => setConfirmLeave(true)}>Leave</button>}
        </div>
      </section>
    ) : (
      <section className="circle-join-card">
        <p className="eyebrow">YOU&apos;RE INVITED</p>
        <h2>Would you like to join?</h2>
        <ul>
          <li><Icon name="flag" size={15} /> A small weekly challenge to try</li>
          <li><Icon name="heart" size={15} /> Kind feedback on what you share</li>
          <li><Icon name="calendar" size={15} /> Beginner-welcome meet-ups</li>
        </ul>
        <button className="join-button" onClick={join}>Join the {hobby} Circle</button>
        <small>Free · Leave any time</small>
      </section>
    )}

    <button className={`chat-entry ${joined ? '' : 'locked'}`} onClick={() => (joined ? setChatOpen(true) : join())}>
      <span className="chat-entry-icon"><Icon name="message" size={20} /></span>
      <div>
        <strong>Group chat <i className="online-dot" /> {info.online} online</strong>
        <small>{joined ? <><b>{preview.user}:</b> {preview.body}</> : `Join to chat with ${(info.members).toLocaleString()} members`}</small>
      </div>
      <span className="chat-entry-cta">{joined ? 'Open' : 'Join'}</span>
    </button>

    <div className="section-heading"><div><span>ABOUT</span><h2>What this circle is for</h2></div></div>
    <p className="circle-about">{info.about}</p>
    <div className="circle-rules">
      <span><b>1</b>Be kind — everyone here is starting again.</span>
      <span><b>2</b>Progress over perfection. Share the wobbly ones too.</span>
      <span><b>3</b>Show your process, not just the finished piece.</span>
    </div>

    <div className="section-heading"><div><span>THIS WEEK</span><h2>Circle challenge</h2></div></div>
    <article className="challenge-card circle-challenge">
      <div className="challenge-top"><span><Icon name="flag" size={16} /> {hobby.toUpperCase()}</span><DifficultyBadge level={project.level} /></div>
      <h3>{step.title}</h3>
      <p>{step.minutes} minutes · from “{project.title}”</p>
      <div className="challenge-actions"><button onClick={() => { if (!data.hobbies.includes(hobby)) addHobby(hobby); openProject(hobby, project.id) }}><Icon name="play" size={13} /> Try it</button></div>
    </article>

    <div className="section-heading"><div><span>NEXT MEET-UP</span><h2>See people in person</h2></div></div>
    <section className="community-event"><span><strong>{eventDate.getDate()}</strong>{eventDate.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</span><div><small>{eventPlace}</small><h3>{eventTitle}</h3><p>{eventDate.toLocaleDateString(undefined, { weekday: 'short' })} {formatClock(`${String(eventDate.getHours()).padStart(2, '0')}:30`)} · {seeded(hobby, 8, 30) + (going ? 1 : 0)} going</p></div><button className={going ? 'going' : ''} onClick={onRsvp} aria-label={going ? 'Cancel RSVP' : 'RSVP'}>{going ? <Icon name="check" size={16} /> : <Icon name="plus" size={16} />}</button></section>

    <div className="section-heading"><div><span>FROM THE CIRCLE</span><h2>Recent posts</h2></div></div>
    {!circlePosts.length && <div className="empty-state"><Icon name="camera" /><p>No posts yet. {joined ? 'Be the first to share something!' : 'Join and be the first to share.'}</p></div>}
    <div className="social-feed">{visiblePosts.map(p => <SocialPost key={p.id} post={p} data={data} />)}</div>
    {!joined && circlePosts.length > 1 && <div className="circle-locked"><Icon name="lock" size={16} /><p>Join to see all {circlePosts.length} posts from this circle.</p><button onClick={join}>Join</button></div>}
  </div>
}

/* ------------------------------------------------------------ circle chat */

type ChatLine = CircleMessage & { sample?: boolean; reply?: boolean }

/** A few friendly opening messages so a circle's chat never feels empty. */
function sampleChat(hobby: string): ChatLine[] {
  const info = circleDetails(hobby)
  const project = guideFor(hobby).projects[0]
  const step = project.steps[Math.min(1, project.steps.length - 1)]
  const [a, b, c] = info.faces
  // Stamped a few hours before now, so they always come before anything new.
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()
  const lines: [string, string, number][] = [
    [a, `Morning everyone ☀️ who's doing this week's challenge?`, 290],
    [b, `Me! Trying "${step.title.toLowerCase()}" later`, 282],
    [b, `${step.tip}`, 281],
    [c, 'Saving that tip 🙌', 268],
    [a, `Welcome to everyone new this week 💛 no question is too small here`, 215],
  ]
  return lines.map(([user, body, minutes], i) => ({ id: `sample-${hobby}-${i}`, circle: hobby, user, initial: user[0], body, createdAt: ago(minutes), sample: true }))
}

const REPLIES = [
  'Love that! 🔥', 'You’ve got this 💛', 'Ooh share a pic when you’re done!', 'That’s such a good start 👏',
  'Same here honestly 😅 small steps!', 'Welcome!! so glad you’re here', 'This made my day 🥹',
]

const chatTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

function chatDay(iso: string) {
  const day = new Date(iso).toDateString()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (day === new Date().toDateString()) return 'Today'
  if (day === yesterday.toDateString()) return 'Yesterday'
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
}

function CircleChat({ hobby, data, members, online, onBack }: { hobby: string; data: Data; members: number; online: number; onBack: () => void }) {
  const [messages, setMessages] = useState<CircleMessage[]>([])
  const [replies, setReplies] = useState<ChatLine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [typing, setTyping] = useState<string | null>(null)
  const [hearts, setHearts] = useState<string[]>([])
  const endRef = useRef<HTMLDivElement>(null)
  const faces = circleDetails(hobby).faces

  // Load the chat, then check for new messages every few seconds.
  useEffect(() => {
    let alive = true
    const load = async () => {
      const result = await listCircleMessagesAction(hobby)
      if (!alive) return
      setLoading(false)
      if (result.ok) { setMessages(result.messages); setError('') } else setError(result.message || 'The chat could not load.')
    }
    void load()
    const timer = window.setInterval(load, 4000)
    return () => { alive = false; window.clearInterval(timer) }
  }, [hobby])

  const lines: ChatLine[] = [...sampleChat(hobby), ...messages, ...replies].sort((x, y) => x.createdAt.localeCompare(y.createdAt))
  const count = lines.length
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [count, typing])

  const send = async (text = draft) => {
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    setDraft('')
    const result = await sendCircleMessageAction(hobby, body)
    setSending(false)
    if (!result.ok || !result.sent) { setDraft(body); setError(result.message || 'Could not send.'); return }
    setMessages(m => [...m.filter(x => x.id !== result.sent!.id), result.sent!])
    // A circle member cheers you on (prototype: simulated, not saved).
    const who = faces[Math.floor(Math.random() * faces.length)]
    window.setTimeout(() => setTyping(who), 900)
    window.setTimeout(() => {
      setTyping(null)
      setReplies(r => [...r, { id: `reply-${Date.now()}`, circle: hobby, user: who, initial: who[0], body: REPLIES[Math.floor(Math.random() * REPLIES.length)], createdAt: new Date().toISOString(), reply: true }])
    }, 2800)
  }
  const toggleHeart = (id: string) => setHearts(h => (h.includes(id) ? h.filter(x => x !== id) : [...h, id]))

  return <div className="chat-view">
    <header className="chat-header">
      <button className="chat-back" onClick={onBack} aria-label="Back to circle"><Icon name="back" size={20} /></button>
      <span className="chat-group-avatar"><Icon name={hobbyIcon(hobby)} size={18} /></span>
      <div><strong>{hobby} Circle</strong><small><i className="online-dot" />{online} online · {members.toLocaleString()} members</small></div>
    </header>

    <div className="chat-body">
      <div className="chat-intro">
        <span className="chat-intro-avatar"><Icon name={hobbyIcon(hobby)} size={28} /></span>
        <strong>{hobby} Circle</strong>
        <small>Group chat · Be kind, share wins, ask anything</small>
      </div>
      {lines.map((m, i) => {
        const prev = lines[i - 1]
        const next = lines[i + 1]
        const mine = Boolean(m.mine)
        const firstOfRun = !prev || prev.user !== m.user || Boolean(prev.mine) !== mine
        const lastOfRun = !next || next.user !== m.user || Boolean(next.mine) !== mine
        const hearted = hearts.includes(m.id)
        const newDay = !prev || chatDay(prev.createdAt) !== chatDay(m.createdAt)
        return <Fragment key={m.id}>{newDay && <p className="chat-day">{chatDay(m.createdAt)}</p>}<div className={`chat-row ${mine ? 'mine' : ''} ${firstOfRun || newDay ? 'first' : ''} ${lastOfRun ? 'last' : ''}`}>
          {!mine && <span className="chat-avatar">{lastOfRun ? m.initial : ''}</span>}
          <div className="chat-stack">
            {!mine && firstOfRun && <small className="chat-name">{m.user}</small>}
            <button type="button" className="chat-bubble" onDoubleClick={() => toggleHeart(m.id)} title="Double-tap to heart">
              {m.body}
              {hearted && <span className="chat-heart">❤️</span>}
            </button>
            {lastOfRun && <small className="chat-time">{chatTime(m.createdAt)}</small>}
          </div>
        </div></Fragment>
      })}
      {typing && <div className="chat-row first last"><span className="chat-avatar">{typing[0]}</span><div className="chat-stack"><small className="chat-name">{typing}</small><span className="chat-bubble typing"><i /><i /><i /></span></div></div>}
      {loading && <p className="chat-status">Loading messages…</p>}
      {error && <p className="chat-status error">{error}</p>}
      <div ref={endRef} className="chat-end" />
    </div>

    <div className="chat-dock">
      <div className="chat-quick">{['👋 Hi all!', '🔥', '💛', '👏 Nice!', 'Just finished a step!'].map(q => <button key={q} onClick={() => send(q)} disabled={sending}>{q}</button>)}</div>
      <form className="chat-composer" onSubmit={e => { e.preventDefault(); void send() }}>
        <span className="chat-me">{(data.name || 'Y')[0].toUpperCase()}</span>
        <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Message…" maxLength={500} aria-label={`Message the ${hobby} Circle`} />
        <button type="submit" disabled={!draft.trim() || sending} aria-label="Send">Send</button>
      </form>
    </div>
  </div>
}

function CommunityTab({ data, setData, persistedPosts, onPostCreated, openProject, addHobby }: { data: Data; setData: SetData; persistedPosts: CommunityPostView[]; onPostCreated: (post: CommunityPostView) => void; openProject: (hobby: string, projectId: string) => void; addHobby: (hobby: string) => void }) {
  const [section, setSection] = useState<'posts' | 'circles' | 'challenges' | 'events'>('posts')
  const [scope, setScope] = useState<'mine' | 'all'>(data.hobbies.length ? 'mine' : 'all')
  const [hobbyFilter, setHobbyFilter] = useState('All')
  const [following, setFollowing] = useState(false)
  const [composer, setComposer] = useState<{ hobby: string; tags: string } | null>(null)
  const [posted, setPosted] = useState(false)
  const [profile, setProfile] = useState(false)
  const [circle, setCircle] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const social = data.social
  const toggleSocial = (key: 'circles' | 'challenges' | 'events', id: string, on?: boolean) => setData(d => {
    const has = d.social[key].includes(id)
    const want = on ?? !has
    return { ...d, social: { ...d.social, [key]: want ? (has ? d.social[key] : [...d.social[key], id]) : d.social[key].filter(x => x !== id) } }
  })
  const myHobbies = data.hobbies
  const allHobbies = [...new Set([...myHobbies, ...HOBBY_CATEGORIES])]

  const posts = communityFeed(persistedPosts)
  const scoped = posts.filter(p => scope === 'all' || myHobbies.includes(p.hobby))
  const visible = scoped
    .filter(p => hobbyFilter === 'All' || p.hobby === hobbyFilter)
    .filter(p => (p.user + p.hobby + p.caption).toLowerCase().includes(query.toLowerCase()))
  const filterChips = ['All', ...(scope === 'mine' ? myHobbies : allHobbies)]

  const startPost = (hobby = myHobbies[0] || 'Painting & Drawing', tags = '#startagain') => { setComposer({ hobby, tags }); setPosted(false) }

  const weekNumber = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / (7 * 86400_000))
  const challengeHobbies = [...myHobbies.filter(h => HOBBY_CATEGORIES.includes(h)), ...HOBBY_CATEGORIES.filter(h => !myHobbies.includes(h))].slice(0, Math.max(4, myHobbies.length + 2))
  const challenges = challengeHobbies.map(h => {
    const easy = guideFor(h).projects.filter(p => p.level === 1)
    const project = easy[weekNumber % easy.length] ?? guideFor(h).projects[0]
    return { id: `challenge-${h}-${weekNumber}`, hobby: h, project, step: project.steps[Math.min(1, project.steps.length - 1)], joined: seeded(h + weekNumber, 40, 260) }
  })
  const eventHobbies = [...myHobbies.filter(h => EVENTS[h]), ...HOBBY_CATEGORIES.filter(h => !myHobbies.includes(h))].slice(0, 6)
  const events = eventHobbies.map((h, i) => {
    const date = new Date()
    date.setDate(date.getDate() + 2 + ((i * 3) % 9))
    date.setHours([10, 18, 11, 19, 14, 10][i % 6], i % 2 ? 30 : 0, 0, 0)
    const [title, place] = EVENTS[h] ?? [`${h} meet-up`, 'Online · Video call']
    return { id: `event-${h}`, hobby: h, title, place, date, going: seeded(h, 8, 30) }
  })

  const composerSheet = composer && <PostComposer data={data} hobby={composer.hobby} tags={composer.tags} where={circle ? `the ${circle} Circle` : 'Community'} onClose={() => setComposer(null)} onPosted={post => { onPostCreated(post); setComposer(null); setPosted(true); if (!circle) { setSection('posts'); setScope('all'); setHobbyFilter('All') } }} />

  if (circle) return <>
    <CircleView hobby={circle} data={data} posts={posts} joined={social.circles.includes(circle)} onJoin={() => toggleSocial('circles', circle, true)} onLeave={() => toggleSocial('circles', circle, false)} onBack={() => setCircle(null)} onPost={() => startPost(circle, `#${circle.toLowerCase().replace(/[^a-z]+/g, '')}circle #startagain`)} onRsvp={() => toggleSocial('events', `event-${circle}`)} openProject={openProject} addHobby={addHobby} />
    {composerSheet}
  </>

  if (profile) return <div className="tab-screen community-profile"><button className="back-link" onClick={() => setProfile(false)}><Icon name="back" />Community</button><div className="public-profile"><span className="feed-avatar">A</span><h1>Aanya</h1><p>Watercolor learner, weekend gardener, and collector of small creative moments.</p><div><strong>24<small>posts</small></strong><strong>1.2k<small>followers</small></strong><strong>186<small>following</small></strong></div><button onClick={() => setFollowing(!following)}>{following ? 'Following' : 'Follow Aanya'}</button></div><div className="profile-gallery">{['/images/watercolor.jpg', '/images/botanical.jpg', '/images/garden.jpg'].map((x, i) => <Image src={x} key={i} alt="Shared project" width={120} height={120} />)}</div></div>

  return <div className="tab-screen community-tab"><AppHeader title="Community" subtitle="People coming back to what they love, together." action={<button className="round-add" onClick={() => startPost()} aria-label="Create a post"><Icon name="plus" /></button>} />
    <ScopeTabs value={section} onChange={setSection} options={[['posts', 'Posts'], ['circles', 'Circles'], ['challenges', 'Challenges'], ['events', 'Events']]} />

    {section === 'posts' && <>
      <div className="scope-row"><button className={scope === 'mine' ? 'active' : ''} onClick={() => { setScope('mine'); setHobbyFilter('All') }}>My hobbies</button><button className={scope === 'all' ? 'active' : ''} onClick={() => { setScope('all'); setHobbyFilter('All') }}>All hobbies</button><div className="feed-search compact"><Icon name="people" size={15} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search" /></div></div>
      <div className="interest-chips">{filterChips.map(f => <button className={hobbyFilter === f ? 'selected' : ''} onClick={() => setHobbyFilter(f)} key={f}>{f}</button>)}</div>
      <button className="composer-prompt" onClick={() => startPost()}><span className="feed-avatar">{(data.name || 'Y')[0].toUpperCase()}</span><span>Share a small win or a photo of your work…</span><Icon name="camera" size={18} /></button>
      {posted && <div className="published-note"><Icon name="check" size={16} />Your post is now part of the community.</div>}
      {!visible.length && <div className="empty-state"><Icon name="people" /><p>No posts here yet. {scope === 'mine' ? 'Try “All hobbies”, or be the first to share!' : 'Be the first to share!'}</p></div>}
      <div className="social-feed">{visible.map(p => <SocialPost key={p.id} post={p} data={data} onProfile={p.id === 'sample-aanya' ? () => setProfile(true) : undefined} />)}</div>
    </>}

    {section === 'circles' && <>
      <p className="section-intro">Circles are small groups for one hobby. Tap one to look inside before you join.</p>
      {[['Your hobbies', allHobbies.filter(h => myHobbies.includes(h))], ['Explore other circles', HOBBY_CATEGORIES.filter(h => !myHobbies.includes(h))]].map(([title, list]) => (list as string[]).length > 0 && <div key={title as string}><div className="section-heading"><div><span>{(title as string).toUpperCase()}</span></div></div><div className="circle-list">{(list as string[]).map(h => {
        const joined = social.circles.includes(h)
        const info = circleDetails(h)
        return <div role="button" tabIndex={0} className={`circle-card ${joined ? 'joined' : ''}`} key={h} onClick={() => setCircle(h)} onKeyDown={e => { if (e.key === 'Enter') setCircle(h) }}><span className="circle-icon"><Icon name={hobbyIcon(h)} size={20} /></span><div><strong>{h} Circle</strong><small>{(info.members + (joined ? 1 : 0)).toLocaleString()} members · {info.postsThisWeek} new posts this week</small></div>{joined ? <span className="circle-joined-tag"><Icon name="check" size={13} /> Joined</span> : <button onClick={e => { e.stopPropagation(); toggleSocial('circles', h, true) }}>Join</button>}<Icon name="chevron" size={16} /></div>
      })}</div></div>)}
    </>}

    {section === 'challenges' && <>
      <p className="section-intro">A small weekly challenge for each hobby. Do it whenever suits you, then share how it went.</p>
      <div className="challenge-list">{challenges.map(c => {
        const joined = social.challenges.includes(c.id)
        return <article key={c.id} className={`challenge-card ${joined ? 'joined' : ''}`}><div className="challenge-top"><span><Icon name="flag" size={16} /> THIS WEEK · {c.hobby.toUpperCase()}</span><DifficultyBadge level={c.project.level} /></div><h3>{c.step.title}</h3><p>{c.step.minutes} minutes · from “{c.project.title}”</p><small>{c.joined + (joined ? 1 : 0)} people joined{joined ? ' — including you!' : ''}</small><div className="challenge-actions">{joined ? <><button onClick={() => { if (!myHobbies.includes(c.hobby)) addHobby(c.hobby); openProject(c.hobby, c.project.id) }}><Icon name="play" size={13} /> Start it</button><button onClick={() => startPost(c.hobby, '#revivechallenge #startagain')}><Icon name="camera" size={13} /> Share result</button></> : <button onClick={() => toggleSocial('challenges', c.id)}>Join challenge</button>}</div></article>
      })}</div>
    </>}

    {section === 'events' && <>
      <p className="section-intro">Friendly, beginner-welcome meet-ups. RSVP to keep them on your radar.</p>
      <div className="event-list">{events.map(ev => {
        const going = social.events.includes(ev.id)
        return <section key={ev.id} className="community-event"><span><strong>{ev.date.getDate()}</strong>{ev.date.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</span><div><small>{ev.hobby.toUpperCase()} · {ev.place}</small><h3>{ev.title}</h3><p>{ev.date.toLocaleDateString(undefined, { weekday: 'short' })} {formatClock(`${String(ev.date.getHours()).padStart(2, '0')}:${String(ev.date.getMinutes()).padStart(2, '0')}`)} · {ev.going + (going ? 1 : 0)} going</p></div><button className={going ? 'going' : ''} onClick={() => toggleSocial('events', ev.id)} aria-label={going ? 'Cancel RSVP' : 'RSVP'}>{going ? <Icon name="check" size={16} /> : <Icon name="plus" size={16} />}</button></section>
      })}</div>
      <p className="simulation-note">Sample events for this prototype.</p>
    </>}

    {composerSheet}
  </div>
}

/* --------------------------------------------------------------- profile */

function ProfileTab({ data, setData, onLogout }: { data: Data; setData: SetData; onLogout: () => void }) {
  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState(data.name)
  const pet = petName(data)
  const toggleNames = ['Hobby session reminders', 'Weekly check-ins', 'Progress & milestone notes']
  const toggles = toggleNames.map(name => Boolean(data.notificationSettings[name]))
  return <div className="tab-screen profile-tab"><AppHeader title="Your space" subtitle="Shape Revive around what feels right." />
    <div className="profile-card"><div className="avatar large">{(data.name || 'You')[0].toUpperCase()}</div><div><h2>{data.name || 'Your profile'}</h2><p>Finding my way back, gently.</p></div><button onClick={() => { setDraftName(data.name); setEditingName(true) }} aria-label="Edit your name"><Icon name="edit" /></button></div>
    <p className="settings-label">YOUR JOURNEY</p>
    <div className="settings-group">{[['Selected hobbies', `${data.hobbies.length} ${data.hobbies.length === 1 ? 'hobby' : 'hobbies'}`, 'leaf'], ['Weekly rhythm', data.frequency || 'Not set yet', 'clock'], ['Companion', pet, 'companion']].map(([title, sub, icon]) => <div className="settings-row" key={title}><span><Icon name={icon as IconName} /></span><div><strong>{title}</strong><small>{sub}</small></div></div>)}</div>
    <p className="settings-label">GENTLE REMINDERS</p>
    <div className="settings-group">{['Session reminders', 'Weekly check-ins', 'Milestone notes'].map((x, i) => <div className="setting-toggle" key={x}><div><strong>{x}</strong><small>{i === 0 ? 'A nudge before planned time' : i === 1 ? 'Reflect at the end of your week' : 'Celebrate meaningful moments'}</small></div><button aria-label={`Toggle ${x}`} className={`toggle ${toggles[i] ? 'on' : ''}`} onClick={() => setData(d => ({ ...d, notificationSettings: { ...d.notificationSettings, [toggleNames[i]]: !toggles[i] } }))}><i /></button></div>)}</div>
    <p className="settings-label">ACCOUNT</p><div className="settings-group"><button onClick={onLogout}><div><strong>Log out</strong><small>Your progress is safely stored</small></div><Icon name="chevron" /></button></div>
    {editingName && <div className="modal-backdrop" onClick={() => setEditingName(false)}><div className="sheet" onClick={e => e.stopPropagation()}><div className="sheet-handle" /><button className="sheet-close" onClick={() => setEditingName(false)} aria-label="Close"><Icon name="close" /></button><p className="eyebrow">YOUR PROFILE</p><h2>What should we call you?</h2><label className="field-label">Name<input autoFocus value={draftName} onChange={e => setDraftName(e.target.value)} /></label><Button disabled={!draftName.trim()} onClick={() => { setData(d => ({ ...d, name: draftName.trim() })); setEditingName(false) }}>Save</Button></div></div>}
  </div>
}

/* ------------------------------------------------------------- dashboard */

type ReminderNote = { hobby: string; when: Date; minutes: number; preview?: boolean }

function ReminderBanner({ note, data, onStart, onClose }: { note: ReminderNote; data: Data; onStart: () => void; onClose: () => void }) {
  const pet = petName(data)
  const state = hobbyState(note.hobby, data)
  return <div className="reminder-banner" role="alert">
    <span className="otp-notice-icon"><Icon name="bell" size={16} /></span>
    <div><small>REVIVE · {note.preview ? 'preview' : 'now'}</small><strong>{note.hobby} in {note.minutes >= 60 ? '1 hour' : `${note.minutes} min`}</strong><em>{state.assessed ? `Next up: ${state.step.title}. ${pet} is getting everything ready!` : `${pet} can’t wait to find your starting point.`}</em><div><button onClick={onStart}>Open it</button><button onClick={onClose}>Later</button></div></div>
  </div>
}

function Dashboard({ data, setData, communityPosts, setCommunityPosts, onLogout }: { data: Data; setData: SetData; communityPosts: CommunityPostView[]; setCommunityPosts: Dispatch<SetStateAction<CommunityPostView[]>>; onLogout: () => void }) {
  const [tab, setTabState] = useState('Home')
  const [hobbyView, setHobbyView] = useState<HobbyView>({ hobby: null, screen: 'list' })
  const [pauseFlow, setPauseFlow] = useState(false)
  const [timer, setTimer] = useState<{ hobby: string; projectId: string } | null>(null)
  const [reward, setReward] = useState<{ reward: GardenReward; projectFinished: boolean } | null>(null)
  const [highlight, setHighlight] = useState<string>()
  const [reminder, setReminder] = useState<ReminderNote | null>(null)
  const shownReminders = useRef(new Set<string>())
  const scrollRef = useRef<HTMLElement>(null)

  // Every navigation starts at the top of the new screen.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [tab, hobbyView.hobby, hobbyView.screen, hobbyView.projectId, timer, pauseFlow])

  const plans = useMemo(() => Object.fromEntries(data.hobbies.map((h, i) => [h, data.weeklyPlans[h] ?? defaultPlan(i, data.schedule)])) as Record<string, WeeklyPlan>, [data.hobbies, data.weeklyPlans, data.schedule])
  const setPlan = (hobby: string, plan: WeeklyPlan) => setData(d => ({ ...d, weeklyPlans: { ...plans, ...d.weeklyPlans, [hobby]: plan } }))

  // Gentle in-app reminders a set number of minutes before each planned slot.
  const remindersOn = data.notificationSettings['Hobby session reminders'] !== false && !data.pauseState.active
  useEffect(() => {
    if (!remindersOn) return
    const check = () => {
      const now = Date.now()
      for (const [hobby, plan] of Object.entries(plans)) {
        if (!plan.enabled || !plan.remindBefore) continue
        const when = nextSessionDate(plan)
        if (!when) continue
        const lead = when.getTime() - now
        const key = `${hobby}-${when.toISOString()}`
        if (lead > 0 && lead <= plan.remindBefore * 60_000 && !shownReminders.current.has(key)) {
          shownReminders.current.add(key)
          setReminder({ hobby, when, minutes: Math.max(1, Math.round(lead / 60_000)) })
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification(`${hobby} in ${Math.round(lead / 60_000)} min`, { body: `${petName(data)} is ready when you are.` })
          }
        }
      }
    }
    check()
    const interval = window.setInterval(check, 30_000)
    return () => window.clearInterval(interval)
  }, [plans, remindersOn, data])

  const setTab = (next: string) => {
    if (next === 'My Hobbies') setHobbyView({ hobby: null, screen: 'list' })
    setTabState(next)
  }
  const addHobby = (hobby: string) => setData(d => (d.hobbies.includes(hobby) ? d : { ...d, hobbies: [...d.hobbies, hobby] }))
  const openHobby = (hobby: string) => {
    const state = hobbyState(hobby, data)
    setHobbyView(!state.assessed ? { hobby, screen: 'assess' } : state.allFinished ? { hobby, screen: 'path' } : { hobby, screen: 'project', projectId: state.project.id })
    setTabState('My Hobbies')
  }
  const openProject = (hobby: string, projectId: string) => {
    setHobbyView(data.hobbyAssessments[hobby] ? { hobby, screen: 'project', projectId } : { hobby, screen: 'assess' })
    setTabState('My Hobbies')
  }

  if (pauseFlow) return <PauseJourney data={data} onClose={() => setPauseFlow(false)} onComplete={(p: PauseState) => { setData(d => ({ ...d, pauseState: p })); setPauseFlow(false); setTabState('Home') }} />
  if (timer) return <TimerScreen data={data} hobby={timer.hobby} projectId={timer.projectId} onClose={() => setTimer(null)} onComplete={minutes => {
    const result = completeStep(data, timer.hobby, timer.projectId, minutes)
    setData(result.next)
    setReward({ reward: result.reward, projectFinished: result.projectFinished })
    setHighlight(result.reward.id)
    setHobbyView({ hobby: timer.hobby, screen: 'project', projectId: timer.projectId })
    setTabState('My Hobbies')
    setTimer(null)
  }} />

  return <div className="screen dashboard">
    <header className="dashboard-topbar"><Logo small /><button className={`top-profile ${tab === 'Profile' ? 'active' : ''}`} onClick={() => setTab('Profile')} aria-label="Open profile"><span><small>PROFILE</small><strong>{data.name || 'You'}</strong></span><i className="avatar">{(data.name || 'You')[0].toUpperCase()}</i></button></header>
    {reminder && <ReminderBanner note={reminder} data={data} onClose={() => setReminder(null)} onStart={() => { setReminder(null); openHobby(reminder.hobby) }} />}
    <main className="dashboard-scroll" ref={scrollRef}>{tab === 'Home' && <Home data={data} setData={setData} setTab={setTab} plans={plans} setPlans={setPlan} onPause={() => setPauseFlow(true)} openHobby={openHobby} onPreviewReminder={hobby => { const when = nextSessionDate(plans[hobby]) ?? new Date(); setReminder({ hobby, when, minutes: plans[hobby].remindBefore, preview: true }) }} />}
      {tab === 'Garden' && <GardenScreen data={data} onBack={() => setTab('Home')} highlightId={highlight} />}
      {tab === 'My Hobbies' && <HobbiesTab data={data} setData={setData} view={hobbyView} setView={setHobbyView} onStartTimer={(hobby, projectId) => setTimer({ hobby, projectId })} />}
      {tab === 'Companion' && <CompanionTab data={data} plans={plans} />}
      {tab === 'Feed' && <FeedTab data={data} setData={setData} openHobby={openHobby} openProject={openProject} addHobby={addHobby} communityPosts={communityPosts} onPostCreated={post => setCommunityPosts(posts => [post, ...posts])} />}
      {tab === 'Community' && <CommunityTab data={data} setData={setData} persistedPosts={communityPosts} onPostCreated={post => setCommunityPosts(posts => [post, ...posts])} openProject={openProject} addHobby={addHobby} />}
      {tab === 'Profile' && <ProfileTab data={data} setData={setData} onLogout={onLogout} />}</main>
    <BottomNav tab={tab === 'Garden' ? 'Home' : tab} setTab={setTab} />
    {reward && <RewardPop reward={reward.reward} projectFinished={reward.projectFinished} data={data} onClose={() => setReward(null)} onGarden={() => { setReward(null); setTabState('Garden') }} />}
  </div>
}

export default function App({ authenticated: initialAuthenticated, data: initialData, communityPosts: initialCommunityPosts }: { authenticated: boolean; data: ReviveData; communityPosts: CommunityPostView[] }) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated)
  const [step, setStep] = useState(initialAuthenticated ? 13 : 1)
  const [data, setData] = useState<ReviveData>({ ...defaultReviveData, ...initialData })
  const [communityPosts, setCommunityPosts] = useState(initialCommunityPosts)
  const [loginDirect, setLoginDirect] = useState(false)
  // The dashboard shows dates and times in the visitor's own locale and timezone,
  // so it renders after hydration instead of on the server.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const next = () => setStep(s => s + 1)
  const back = () => setStep(s => Math.max(1, s - 1))
  const props = { data, setData, next, back }
  useEffect(() => {
    if (!authenticated || step !== 13) return
    const timer = window.setTimeout(() => { void saveJourneyAction(data).then(result => { if (!result.ok) console.warn(`[Revive] ${result.message}`) }) }, 700)
    return () => window.clearTimeout(timer)
  }, [authenticated, data, step])
  const logout = async () => { await logoutAction(); setAuthenticated(false); setData(defaultReviveData); setCommunityPosts([]); setLoginDirect(false); setStep(1) }
  return <StepJump.Provider value={setStep}><div className="app-canvas"><div className="device-shell">
    <span className="device-button action" aria-hidden="true" />
    <span className="device-button volume-up" aria-hidden="true" />
    <span className="device-button volume-down" aria-hidden="true" />
    <span className="device-button power" aria-hidden="true" />
    <div className="mobile-frame">
      <div className="dynamic-island" aria-hidden="true"><i /></div>
      {step === 1 && <Welcome onNext={next} onLogin={() => { setLoginDirect(true); setStep(12) }} />}
      {step === 2 && <Reassurance onNext={next} onBack={back} />}
      {step === 3 && <HobbiesStep {...props} />}
      {step === 4 && <PreviousStep {...props} />}
      {step === 5 && <LastTimeStep {...props} />}
      {step === 6 && <FeelingsStep {...props} />}
      {step === 7 && <GenericMultiStep {...props} kind="changes" />}
      {step === 8 && <GenericMultiStep {...props} kind="barriers" />}
      {step === 9 && <ScheduleStep {...props} />}
      {step === 10 && <CompanionStep {...props} />}
      {step === 11 && <NotificationsStep {...props} />}
      {step === 12 && <AuthScreen {...props} back={() => (loginDirect ? (setLoginDirect(false), setStep(1)) : back())} initialLogin={loginDirect} finish={() => { setAuthenticated(true); setStep(13) }} />}
      {step === 13 && !hydrated && <div className="screen dashboard" />}
      {step === 13 && hydrated && <Dashboard data={data} setData={setData} communityPosts={communityPosts} setCommunityPosts={setCommunityPosts} onLogout={logout} />}
      <div className="home-indicator" aria-hidden="true" />
    </div>
  </div></div></StepJump.Provider>
}
