import type { ReviveData, Schedule, SessionEntry, WeeklyPlan } from './revive-types'

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const WEEKDAYS = DAYS.slice(0, 5)
export const WEEKEND = DAYS.slice(5)

/** Ready-made time slots offered when planning sessions. */
export const TIME_SLOTS = [
  { time: '07:00', label: 'Early morning' },
  { time: '09:00', label: 'Morning' },
  { time: '12:30', label: 'Lunch break' },
  { time: '15:00', label: 'Afternoon' },
  { time: '18:30', label: 'After work' },
  { time: '21:00', label: 'Wind-down' },
]
export const SESSION_LENGTHS = [15, 30, 45, 60]
export const REMINDER_OPTIONS = [0, 5, 10, 15, 30, 60]

/** Older plans stored a part of day; newer ones store "HH:MM". */
const LEGACY_TIMES: Record<string, string> = { Morning: '09:00', Afternoon: '14:00', Evening: '19:00' }

export function normaliseTime(value: string | undefined, fallback = '19:00') {
  if (!value) return fallback
  if (LEGACY_TIMES[value]) return LEGACY_TIMES[value]
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : fallback
}

/** "18:30" → "6:30 PM" in the visitor's locale. */
export function formatClock(time: string) {
  const [h, m] = normaliseTime(time).split(':').map(Number)
  const date = new Date(2000, 0, 1, h, m)
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/** "Sat & Sun", "Weekdays", "Every day" or "Mon, Wed, Fri". */
export function describeDays(days: string[]) {
  const sorted = DAYS.filter((day) => days.includes(day))
  if (sorted.length === 7) return 'Every day'
  if (sorted.length === 5 && WEEKDAYS.every((day) => sorted.includes(day))) return 'Weekdays'
  if (sorted.length === 2 && WEEKEND.every((day) => sorted.includes(day))) return 'Weekends'
  if (sorted.length === 2) return sorted.join(' & ')
  return sorted.join(', ') || 'No days yet'
}

export const describeReminder = (minutes: number) =>
  minutes ? `Reminder ${minutes >= 60 ? `${minutes / 60} hour` : `${minutes} min`} before` : 'No reminder'

/** Monday 00:00 of the current week. */
export function startOfWeek(now = new Date()) {
  const start = new Date(now)
  const offset = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - offset)
  start.setHours(0, 0, 0, 0)
  return start
}

export const sessionsThisWeek = (log: SessionEntry[], now = new Date()) => {
  const start = startOfWeek(now).getTime()
  return log.filter((entry) => Date.parse(entry.date) >= start)
}

export function formatMinutes(total: number) {
  if (total < 60) return `${total}m`
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`
}

export function weekStats(data: ReviveData) {
  const week = sessionsThisWeek(data.sessionLog)
  return {
    sessions: week.length,
    minutes: week.reduce((sum, entry) => sum + entry.minutes, 0),
    projectsCompleted: Object.values(data.projectRecords).reduce((sum, record) => sum + record.completions, 0),
  }
}

/** A hobby's starting plan, taken from the days and slot picked during onboarding. */
export function defaultPlan(index: number, schedule?: Schedule): WeeklyPlan {
  if (schedule?.days.length) {
    return {
      count: schedule.days.length,
      days: schedule.days,
      time: normaliseTime(schedule.time),
      minutes: schedule.minutes || 30,
      remindBefore: schedule.remindBefore,
      enabled: true,
    }
  }
  return index
    ? { count: 1, days: ['Sat'], time: '09:00', minutes: 30, remindBefore: 15, enabled: true }
    : { count: 2, days: ['Wed', 'Sat'], time: '18:30', minutes: 30, remindBefore: 15, enabled: true }
}

/** Sessions done for a hobby this week vs. its weekly plan. */
export function planProgress(data: ReviveData, hobby: string, plan: WeeklyPlan) {
  const done = sessionsThisWeek(data.sessionLog).filter((entry) => entry.hobby === hobby).length
  return { done, target: plan.count, ratio: plan.enabled ? Math.min(1, done / Math.max(1, plan.count)) : 0 }
}

/** The next calendar slot from a weekly plan, starting from now. */
export function nextSessionDate(plan: WeeklyPlan, now = new Date()) {
  if (!plan.enabled || !plan.days.length) return null
  const [hour, minute] = normaliseTime(plan.time).split(':').map(Number)
  for (let offset = 0; offset < 8; offset++) {
    const candidate = new Date(now)
    candidate.setDate(now.getDate() + offset)
    candidate.setHours(hour, minute, 0, 0)
    const day = DAYS[(candidate.getDay() + 6) % 7]
    if (plan.days.includes(day) && candidate > now) return candidate
  }
  return null
}

export function formatSessionTime(date: Date, now = new Date()) {
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === now.toDateString()) return `Today, ${time}`
  if (date.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`
  return `${date.toLocaleDateString(undefined, { weekday: 'long' })}, ${time}`
}

/**
 * Garden stages. Every finished step plants something, and the garden moves up a
 * stage at 5, 12 and 25 plants. Each stage adds something new to the scene.
 */
export const GARDEN_STAGES = [
  { name: 'A New Beginning', from: 0, to: 5, meaning: 'The first seeds of your comeback are in the ground.', unlock: 'Your garden, house and first flowers' },
  { name: 'Taking Root', from: 5, to: 12, meaning: 'Like roots under the soil, your new habit is settling in and getting stronger.', unlock: 'A little pond appears' },
  { name: 'Flourishing', from: 12, to: 25, meaning: 'Showing up has become part of your week, and it shows.', unlock: 'Butterflies visit the garden' },
  { name: 'Thriving', from: 25, to: Infinity, meaning: 'Your hobby is a real part of your life again.', unlock: 'A rainbow over everything' },
]
const STAGES = GARDEN_STAGES

/** Garden stage from the number of plants grown (one per finished step). */
export function gardenStage(data: Pick<ReviveData, 'gardenRewards'>) {
  const growth = data.gardenRewards.length
  const index = STAGES.findIndex((stage) => growth < stage.to)
  const stage = STAGES[index]
  const next = STAGES[index + 1]
  const span = stage.to - stage.from
  return {
    number: index + 1,
    name: stage.name,
    meaning: stage.meaning,
    nextName: next?.name,
    nextUnlock: next?.unlock,
    nextAt: stage.to,
    remaining: Number.isFinite(stage.to) ? stage.to - growth : 0,
    ratio: Number.isFinite(span) ? (growth - stage.from) / span : 1,
  }
}
