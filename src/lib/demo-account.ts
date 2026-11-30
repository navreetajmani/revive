import 'server-only'

import { defaultReviveData, type GardenReward, type ReviveData, type SessionEntry } from './revive-types'

/**
 * "Meera" — the demo persona from the capstone presentation.
 *
 * Logging in with these details always works (the account is created, or its
 * password restored, on demand) and always starts from the same place: Meera has
 * set up Painting & Drawing for Sat & Sun at 9 AM, met Milo, and finished the
 * first two steps of "Paint soft clouds". Every login resets her journey, so a
 * rehearsal never spoils the real demo.
 *
 * This is a public demo account — never put anything private in it.
 */
export const DEMO_EMAIL = 'meera@revive.demo'
export const DEMO_PASSWORD = 'meera-paints'
export const DEMO_NAME = 'Meera'

const HOBBY = 'Painting & Drawing'
const PROJECT_ID = 'art-wc-clouds'
const PROJECT_TITLE = 'Paint soft clouds in watercolor'

export const isDemoLogin = (email: string, password: string) => email === DEMO_EMAIL && password === DEMO_PASSWORD

/** Meera's most recent Saturday and Sunday mornings at 9:00, before today. */
function lastWeekend(now = new Date()) {
  const sunday = new Date(now)
  sunday.setHours(9, 0, 0, 0)
  sunday.setDate(sunday.getDate() - ((sunday.getDay() + 7) % 7 || 7))
  const saturday = new Date(sunday)
  saturday.setDate(sunday.getDate() - 1)
  return { saturday, sunday }
}

const shortDate = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function meeraJourney(now = new Date()): ReviveData {
  const { saturday, sunday } = lastWeekend(now)
  const steps: [string, number, Date, GardenReward['type']][] = [
    ['Make a swatch strip of your blues and greys', 6, saturday, 'flower'],
    ['Wet the sky and drop in blue', 8, sunday, 'flower'],
  ]
  const sessionLog: SessionEntry[] = steps.map(([stepTitle, minutes, date], i) => ({
    id: `${HOBBY}-${PROJECT_ID}-${i}-meera`,
    hobby: HOBBY,
    projectId: PROJECT_ID,
    projectTitle: PROJECT_TITLE,
    stepTitle,
    minutes,
    date: date.toISOString(),
  }))
  const gardenRewards: GardenReward[] = steps.map(([stepTitle, , date, type], i) => ({
    id: sessionLog[i].id,
    plantKey: `${HOBBY}-${PROJECT_ID}`,
    type,
    label: i === 0 ? 'Little bluebell' : 'Sunny tulip', // matches how these ids are drawn
    source: `finished “${stepTitle}” in ${PROJECT_TITLE}`,
    date: shortDate(date),
  }))

  return {
    ...defaultReviveData,
    name: DEMO_NAME,
    hobbies: [HOBBY],
    previous: [HOBBY],
    lastTime: 'More than a year ago',
    feelings: ['Nervous about starting again', "I feel like I've lost my skills", 'I miss how it used to make me feel'],
    changes: ['Lack of time', 'Academic or professional commitments'],
    changesNote: 'Work took over after college and three years went by.',
    barriers: ['Not knowing how to restart', 'Getting back to my previous skill level'],
    availability: ['Sat', 'Sun'],
    frequency: '2 times a week',
    companion: 'cat',
    companionName: 'Milo',
    companionColor: '#F5DD69',
    companionPattern: 'Plain',
    hobbyLevels: { [HOBBY]: 1 },
    hobbyAssessments: {
      [HOBBY]: { level: 1, mediums: ['Watercolor', 'Pencil & graphite'], skills: ['Mixing colours', 'Wet-on-wet washes'], explored: ['Landscapes', 'Botanicals'], tryMediums: ['Watercolor'] },
    },
    projectRecords: {
      [`${HOBBY}::${PROJECT_ID}`]: { hobby: HOBBY, projectId: PROJECT_ID, done: [0, 1], skipped: [], completions: 0, startedAt: saturday.toISOString(), photos: [] },
    },
    activeProjects: { [HOBBY]: PROJECT_ID },
    schedule: { days: ['Sat', 'Sun'], time: '09:00', minutes: 30, remindBefore: 15 },
    weeklyPlans: { [HOBBY]: { count: 2, days: ['Sat', 'Sun'], time: '09:00', minutes: 30, remindBefore: 15, enabled: true } },
    gardenRewards,
    sessionLog,
  }
}
