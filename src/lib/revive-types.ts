export type GardenReward = {
  id: string
  plantKey?: string
  type: 'seed' | 'sprout' | 'flower' | 'bush' | 'tree' | 'special' | 'welcome'
  label: string
  source: string
  date: string
}

export type WeeklyPlan = {
  count: number
  days: string[]
  /** 24-hour "HH:MM" start time of the session slot. */
  time: string
  /** Session length in minutes. */
  minutes: number
  /** Minutes before the slot to send a reminder (0 = no reminder). */
  remindBefore: number
  enabled: boolean
}

/** The specific days and time slot chosen during onboarding. */
export type Schedule = {
  days: string[]
  time: string
  minutes: number
  remindBefore: number
}

export type ProjectPhoto = {
  url: string
  /** Payload media id when the photo is stored in the Media collection. */
  mediaId?: string
  date: string
}

/** Progress on one project. Steps are tracked by index. */
export type ProjectRecord = {
  hobby: string
  projectId: string
  done: number[]
  skipped: number[]
  completions: number
  startedAt: string
  finishedAt?: string
  photos: ProjectPhoto[]
}

/** A saved inspiration item from the feed (kept as a snapshot so it survives reloads). */
export type FeedItem = {
  id: string
  title: string
  image: string
  hobby: string
  creator?: string
  creatorUrl?: string
  sourceUrl?: string
  license?: string
  provider?: string
}

export type SocialPrefs = {
  savedFeed: FeedItem[]
  circles: string[]
  challenges: string[]
  events: string[]
}

export type PauseState = {
  active: boolean
  returnDate: string
  project: string
  hobby: string
  reminder: boolean
}

/** Answers to the hobby-specific starting-point check. */
export type HobbyAssessment = {
  level: number
  mediums: string[]
  skills: string[]
  explored: string[]
  /** Mediums they'd like to try now (multi-select). */
  tryMediums: string[]
}

/** One finished timed step. Drives weekly stats and progress bars. */
export type SessionEntry = {
  id: string
  hobby: string
  projectId: string
  projectTitle: string
  stepTitle: string
  minutes: number
  date: string
}

export type ReviveData = {
  name: string
  hobbies: string[]
  previous: string[]
  lastTime: string
  feelings: string[]
  changes: string[]
  changesNote: string
  barriers: string[]
  availability: string[]
  frequency: string
  companion: string
  companionName: string
  companionColor: string
  companionPattern: string
  hobbyLevels: Record<string, number>
  hobbyAssessments: Record<string, HobbyAssessment>
  hobbyProgress: Record<string, number>
  projectCheckpoints: Record<string, number>
  projectRecords: Record<string, ProjectRecord>
  /** The project currently being worked on, per hobby. */
  activeProjects: Record<string, string>
  schedule: Schedule
  social: SocialPrefs
  gardenRewards: GardenReward[]
  sessionLog: SessionEntry[]
  notes: string
  weeklyPlans: Record<string, WeeklyPlan>
  pauseState: PauseState
  savedInspiration: string[]
  feedFilters: string[]
  notificationSettings: Record<string, boolean>
}

export const defaultReviveData: ReviveData = {
  name: '',
  hobbies: [],
  previous: [],
  lastTime: '',
  feelings: [],
  changes: [],
  changesNote: '',
  barriers: [],
  availability: [],
  frequency: '',
  companion: 'cat',
  companionName: 'Milo',
  companionColor: '#F5DD69',
  companionPattern: 'Plain',
  hobbyLevels: {},
  hobbyAssessments: {},
  hobbyProgress: {},
  projectCheckpoints: {},
  projectRecords: {},
  activeProjects: {},
  schedule: { days: [], time: '', minutes: 30, remindBefore: 15 },
  social: { savedFeed: [], circles: [], challenges: [], events: [] },
  gardenRewards: [],
  sessionLog: [],
  notes: '',
  weeklyPlans: {},
  pauseState: {
    active: false,
    returnDate: '',
    project: '',
    hobby: '',
    reminder: false,
  },
  savedInspiration: [],
  feedFilters: [],
  notificationSettings: {
    'Hobby session reminders': true,
    'Weekly check-ins': true,
    'Companion messages': true,
    'Progress & milestone notes': false,
  },
}

/** The companion's chosen name, falling back to Milo only when left blank. */
export const petName = (data: Pick<ReviveData, 'companionName'>) => data.companionName.trim() || 'Milo'

/** The user's first name for greetings, or a warm neutral fallback. */
export const firstName = (data: Pick<ReviveData, 'name'>) => data.name.trim().split(/\s+/)[0] || ''

export type CommunityPostView = {
  id: string
  user: string
  initial: string
  hobby: string
  caption: string
  image?: string
  likes: number
  createdAt?: string
  tags?: string[]
}

/** One message in a circle's group chat. */
export type CircleMessage = {
  id: string
  circle: string
  user: string
  initial: string
  body: string
  createdAt: string
  /** True when the signed-in person sent it. */
  mine?: boolean
}
