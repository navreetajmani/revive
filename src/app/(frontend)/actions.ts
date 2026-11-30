'use server'

import { HOBBY_CATEGORIES, canonicalHobby, guideFor } from '@/lib/hobby-paths'
import { DAYS, REMINDER_OPTIONS, normaliseTime } from '@/lib/revive-progress'
import { DEMO_EMAIL, DEMO_NAME, DEMO_PASSWORD, isDemoLogin, meeraJourney } from '@/lib/demo-account'
import { getStore, type AppUser, type ReviveStore } from '@/lib/revive-store'
import {
  defaultReviveData,
  type CircleMessage,
  type CommunityPostView,
  type FeedItem,
  type HobbyAssessment,
  type ProjectRecord,
  type ReviveData,
  type Schedule,
  type SessionEntry,
  type SocialPrefs,
} from '@/lib/revive-types'

type ActionResult = {
  ok: boolean
  message?: string
  data?: ReviveData
  /** Prototype only: lets the UI show the "emailed" reset code as a notification. */
  demoCode?: string
}

/**
 * Prototype reset code. Every "emailed" code is this fixed value, so anyone who
 * knows it can reset any account's password — replace with a real emailed,
 * expiring one-time code before using Revive with real people.
 */
const DEMO_RESET_CODE = '381183'

const arrayOfText = (value: unknown, max = 20, maxLength = 120) =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string').slice(0, max).map((item) => item.trim().slice(0, maxLength))
    : []

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const numberMap = (value: unknown) => {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, item]) => typeof item === 'number' && Number.isFinite(item))
      .slice(0, 50),
  ) as Record<string, number>
}

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const validPassword = (password: unknown): password is string =>
  typeof password === 'string' && password.length >= 6 && password.length <= 72

function sanitizeAssessments(value: unknown): Record<string, HobbyAssessment> {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).slice(0, 30).flatMap(([hobby, raw]) => {
      if (!isRecord(raw)) return []
      const level = typeof raw.level === 'number' ? Math.min(4, Math.max(1, Math.round(raw.level))) : 1
      const legacyFocus = text(raw.focus, 60)
      const tryMediums = arrayOfText(raw.tryMediums, 20, 60)
      return [[canonicalHobby(text(hobby, 100)), {
        level,
        mediums: arrayOfText(raw.mediums, 20, 60),
        skills: arrayOfText(raw.skills, 20, 80),
        explored: arrayOfText(raw.explored, 20, 60),
        tryMediums: tryMediums.length ? tryMediums : legacyFocus ? [legacyFocus] : [],
      }]]
    }),
  )
}

function sanitizeSessions(value: unknown): SessionEntry[] {
  if (!Array.isArray(value)) return []
  return value.slice(-500).flatMap((raw) => {
    if (!isRecord(raw) || typeof raw.minutes !== 'number') return []
    const date = text(raw.date, 40)
    if (Number.isNaN(Date.parse(date))) return []
    return [{
      id: text(raw.id, 100),
      hobby: canonicalHobby(text(raw.hobby, 100)),
      projectId: text(raw.projectId, 100),
      projectTitle: text(raw.projectTitle, 160),
      stepTitle: text(raw.stepTitle, 160),
      minutes: Math.min(600, Math.max(0, Math.round(raw.minutes))),
      date,
    }]
  })
}

const minutesValue = (value: unknown, fallback: number, max = 240) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.round(value))) : fallback

const reminderValue = (value: unknown) => (REMINDER_OPTIONS.includes(value as number) ? (value as number) : 15)

function sanitizePlans(value: unknown) {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).slice(0, 30).flatMap(([hobby, raw]) => {
      if (!isRecord(raw)) return []
      const days = arrayOfText(raw.days, 7).filter((day) => DAYS.includes(day))
      return [[canonicalHobby(text(hobby, 100)), {
        count: Math.max(1, days.length || (typeof raw.count === 'number' ? Math.min(7, Math.round(raw.count)) : 1)),
        days,
        time: normaliseTime(raw.time as string),
        minutes: minutesValue(raw.minutes, 30) || 30,
        remindBefore: reminderValue(raw.remindBefore),
        enabled: raw.enabled !== false,
      }]]
    }),
  )
}

function sanitizeSchedule(value: unknown): Schedule {
  if (!isRecord(value)) return defaultReviveData.schedule
  return {
    days: arrayOfText(value.days, 7).filter((day) => DAYS.includes(day)),
    time: value.time ? normaliseTime(value.time as string) : '',
    minutes: minutesValue(value.minutes, 30) || 30,
    remindBefore: reminderValue(value.remindBefore),
  }
}

/** Photos are either our local photo route, a Payload media URL, or an https URL. */
const photoUrl = (value: unknown) => {
  const url = text(value, 600)
  return /^(\/|https:\/\/)[^\s"'<>]*$/.test(url) ? url : ''
}

const indexList = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < 20))] : []

function sanitizeRecords(value: unknown): Record<string, ProjectRecord> {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.values(value).slice(0, 300).flatMap((raw) => {
      if (!isRecord(raw)) return []
      const hobby = canonicalHobby(text(raw.hobby, 100))
      const projectId = text(raw.projectId, 80)
      if (!hobby || !projectId) return []
      const photos = Array.isArray(raw.photos)
        ? raw.photos.slice(-12).flatMap((photo) => {
            if (!isRecord(photo)) return []
            const url = photoUrl(photo.url)
            return url ? [{ url, mediaId: text(photo.mediaId, 60) || undefined, date: text(photo.date, 40) || new Date().toISOString() }] : []
          })
        : []
      const record: ProjectRecord = {
        hobby,
        projectId,
        done: indexList(raw.done),
        skipped: indexList(raw.skipped),
        completions: minutesValue(raw.completions, 0, 999),
        startedAt: text(raw.startedAt, 40) || new Date().toISOString(),
        finishedAt: text(raw.finishedAt, 40) || undefined,
        photos,
      }
      return [[`${hobby}::${projectId}`, record]]
    }),
  )
}

function sanitizeFeedItem(raw: unknown): FeedItem[] {
  if (!isRecord(raw)) return []
  const image = photoUrl(raw.image)
  const id = text(raw.id, 100)
  if (!image || !id) return []
  const link = (value: unknown) => (/^https:\/\//.test(text(value, 500)) ? text(value, 500) : undefined)
  return [{
    id,
    title: text(raw.title, 160),
    image,
    hobby: canonicalHobby(text(raw.hobby, 80)),
    creator: text(raw.creator, 100) || undefined,
    creatorUrl: link(raw.creatorUrl),
    sourceUrl: link(raw.sourceUrl),
    license: text(raw.license, 40) || undefined,
    provider: text(raw.provider, 40) || undefined,
  }]
}

function sanitizeSocial(value: unknown): SocialPrefs {
  if (!isRecord(value)) return defaultReviveData.social
  return {
    savedFeed: Array.isArray(value.savedFeed) ? value.savedFeed.slice(-60).flatMap(sanitizeFeedItem) : [],
    circles: arrayOfText(value.circles, 30, 80),
    challenges: arrayOfText(value.challenges, 50, 100),
    events: arrayOfText(value.events, 50, 100),
  }
}

/** Rebuilds per-project progress from the session log for journeys saved before projects were tracked individually. */
function recordsFromSessions(sessions: SessionEntry[]): Record<string, ProjectRecord> {
  const records: Record<string, ProjectRecord> = {}
  for (const entry of sessions) {
    const project = guideFor(entry.hobby).projects.find((item) => item.id === entry.projectId)
    const stepIndex = project?.steps.findIndex((step) => step.title === entry.stepTitle) ?? -1
    if (!project || stepIndex < 0) continue
    const key = `${entry.hobby}::${project.id}`
    const record = (records[key] ??= { hobby: entry.hobby, projectId: project.id, done: [], skipped: [], completions: 0, startedAt: entry.date, photos: [] })
    if (!record.done.includes(stepIndex)) record.done.push(stepIndex)
    if (record.done.length === project.steps.length) {
      record.completions += 1
      record.finishedAt = entry.date
    }
  }
  return records
}

const hobbyKeyed = <T,>(map: Record<string, T>) =>
  Object.fromEntries(Object.entries(map).map(([key, item]) => [canonicalHobby(key), item])) as Record<string, T>

function sanitizeJourney(input: ReviveData): ReviveData {
  const companionTypes = ['dog', 'cat', 'duck', 'frog']
  const patterns = ['Plain', 'Spots', 'Patch']
  const rewardTypes = ['seed', 'sprout', 'flower', 'bush', 'tree', 'special', 'welcome']

  return {
    ...defaultReviveData,
    name: text(input.name, 80),
    hobbies: [...new Set(arrayOfText(input.hobbies).map(canonicalHobby))],
    previous: arrayOfText(input.previous),
    lastTime: text(input.lastTime, 80),
    feelings: arrayOfText(input.feelings),
    changes: arrayOfText(input.changes),
    changesNote: text(input.changesNote, 2000),
    barriers: arrayOfText(input.barriers),
    availability: arrayOfText(input.availability),
    frequency: text(input.frequency, 80),
    companion: companionTypes.includes(input.companion) ? input.companion : 'cat',
    companionName: text(input.companionName, 50) || 'Milo',
    companionColor: /^#[0-9a-f]{6}$/i.test(input.companionColor) ? input.companionColor : '#F5DD69',
    companionPattern: patterns.includes(input.companionPattern) ? input.companionPattern : 'Plain',
    hobbyLevels: hobbyKeyed(numberMap(input.hobbyLevels)),
    hobbyAssessments: sanitizeAssessments(input.hobbyAssessments),
    hobbyProgress: numberMap(input.hobbyProgress),
    projectCheckpoints: numberMap(input.projectCheckpoints),
    projectRecords: isRecord(input.projectRecords) && Object.keys(input.projectRecords).length
      ? sanitizeRecords(input.projectRecords)
      : recordsFromSessions(sanitizeSessions(input.sessionLog)),
    activeProjects: isRecord(input.activeProjects)
      ? Object.fromEntries(
          Object.entries(input.activeProjects)
            .slice(0, 30)
            .flatMap(([hobby, id]) => (typeof id === 'string' ? [[canonicalHobby(text(hobby, 100)), text(id, 80)]] : [])),
        )
      : {},
    schedule: sanitizeSchedule(input.schedule),
    social: sanitizeSocial(input.social),
    gardenRewards: Array.isArray(input.gardenRewards)
      ? input.gardenRewards.slice(-300).flatMap((reward) =>
          reward && rewardTypes.includes(reward.type) && typeof reward.id === 'string'
            ? [{
                id: text(reward.id, 100),
                plantKey: text(reward.plantKey, 100) || undefined,
                type: reward.type,
                label: text(reward.label, 120),
                source: text(reward.source, 240),
                date: text(reward.date, 40),
              }]
            : [],
        )
      : [],
    sessionLog: sanitizeSessions(input.sessionLog),
    notes: text(input.notes, 2000),
    weeklyPlans: sanitizePlans(input.weeklyPlans),
    pauseState: {
      active: Boolean(input.pauseState?.active),
      returnDate: text(input.pauseState?.returnDate, 40),
      project: text(input.pauseState?.project, 160),
      hobby: text(input.pauseState?.hobby, 100),
      reminder: Boolean(input.pauseState?.reminder),
    },
    savedInspiration: arrayOfText(input.savedInspiration, 100),
    feedFilters: arrayOfText(input.feedFilters, 20),
    notificationSettings: isRecord(input.notificationSettings)
      ? Object.fromEntries(
          Object.entries(input.notificationSettings)
            .filter(([, value]) => typeof value === 'boolean')
            .slice(0, 20),
        ) as Record<string, boolean>
      : defaultReviveData.notificationSettings,
  }
}

async function journeyFor(store: ReviveStore, user: AppUser) {
  const existing = await store.loadJourney(user)
  if (existing) return sanitizeJourney({ ...defaultReviveData, ...existing, name: existing.name || user.name })
  const fresh = sanitizeJourney({ ...defaultReviveData, name: user.name })
  await store.saveJourney(user, fresh)
  return fresh
}

export async function signUpAction(
  email: string,
  password: string,
  name: string,
  journey: ReviveData,
): Promise<ActionResult> {
  const cleanEmail = text(email, 160).toLowerCase()
  const cleanName = text(name, 80)
  if (!validEmail(cleanEmail)) return { ok: false, message: 'Enter a valid email address.' }
  if (!validPassword(password)) return { ok: false, message: 'Use a password between 6 and 72 characters.' }
  if (!cleanName) return { ok: false, message: 'Tell us what you would like to be called.' }

  try {
    const store = await getStore()
    if (await store.hasAccount(cleanEmail)) return { ok: false, message: 'That email already has an account. Try logging in instead.' }
    const user = await store.signUp(cleanEmail, password, cleanName)
    const data = sanitizeJourney({ ...journey, name: cleanName })
    await store.saveJourney(user, data)
    return { ok: true, data }
  } catch (error) {
    console.error('[Revive] Sign up failed', error)
    return { ok: false, message: 'We could not create your account right now. Please try again.' }
  }
}

export async function loginAction(email: string, password: string): Promise<ActionResult> {
  const cleanEmail = text(email, 160).toLowerCase()
  if (!cleanEmail || typeof password !== 'string' || !password) return { ok: false, message: 'Enter your email and password.' }

  try {
    const store = await getStore()
    if (isDemoLogin(cleanEmail, password)) return await demoLogin(store)
    const user = await store.login(cleanEmail, password)
    return { ok: true, data: await journeyFor(store, user) }
  } catch {
    return { ok: false, message: 'Email or password was not recognized.' }
  }
}

/** Logs in as Meera, the presentation persona: creates or repairs the account, then resets her journey. */
async function demoLogin(store: ReviveStore): Promise<ActionResult> {
  if (!(await store.hasAccount(DEMO_EMAIL))) await store.signUp(DEMO_EMAIL, DEMO_PASSWORD, DEMO_NAME)
  let user: AppUser
  try {
    user = await store.login(DEMO_EMAIL, DEMO_PASSWORD)
  } catch {
    // Someone changed the demo password with the reset flow; put it back.
    await store.resetPassword(DEMO_EMAIL, DEMO_PASSWORD)
    user = await store.login(DEMO_EMAIL, DEMO_PASSWORD)
  }
  const data = sanitizeJourney(meeraJourney())
  await store.saveJourney(user, data)
  return { ok: true, data }
}

export async function requestPasswordResetAction(email: string): Promise<ActionResult> {
  const cleanEmail = text(email, 160).toLowerCase()
  if (!validEmail(cleanEmail)) return { ok: false, message: 'Enter the email you signed up with.' }
  try {
    const store = await getStore()
    if (!(await store.hasAccount(cleanEmail))) return { ok: false, message: "We couldn't find an account with that email." }
    return { ok: true, demoCode: DEMO_RESET_CODE }
  } catch (error) {
    console.error('[Revive] Reset request failed', error)
    return { ok: false, message: 'We could not send a code right now. Please try again.' }
  }
}

export async function verifyResetCodeAction(code: string): Promise<ActionResult> {
  return text(code, 12) === DEMO_RESET_CODE
    ? { ok: true }
    : { ok: false, message: "That code doesn't match. Check it and try again." }
}

export async function resetPasswordAction(email: string, code: string, password: string): Promise<ActionResult> {
  const cleanEmail = text(email, 160).toLowerCase()
  if (text(code, 12) !== DEMO_RESET_CODE) return { ok: false, message: "That code doesn't match. Start again to get a new one." }
  if (!validPassword(password)) return { ok: false, message: 'Use a password between 6 and 72 characters.' }
  try {
    const store = await getStore()
    await store.resetPassword(cleanEmail, password)
    const user = await store.login(cleanEmail, password)
    return { ok: true, data: await journeyFor(store, user) }
  } catch (error) {
    console.error('[Revive] Password reset failed', error)
    return { ok: false, message: 'We could not update your password right now.' }
  }
}

export async function saveJourneyAction(input: ReviveData): Promise<ActionResult> {
  try {
    const store = await getStore()
    const user = await store.currentUser()
    if (!user) return { ok: false, message: 'Please sign in to save your journey.' }
    const clean = sanitizeJourney(input)
    await store.saveJourney(user, clean)
    return { ok: true }
  } catch (error) {
    console.error('[Revive] Journey save failed', error)
    return { ok: false, message: 'Your changes could not be saved right now.' }
  }
}

export async function logoutAction(): Promise<ActionResult> {
  const store = await getStore()
  await store.logout()
  return { ok: true }
}

export async function createCommunityPostAction(input: {
  caption: string
  hobby: string
  tags: string[]
  image?: string
  mediaId?: string
}): Promise<ActionResult & { post?: CommunityPostView }> {
  const store = await getStore()
  const user = await store.currentUser()
  if (!user) return { ok: false, message: 'Please sign in before sharing a post.' }
  const caption = text(input.caption, 1200)
  const hobby = canonicalHobby(text(input.hobby, 80))
  if (!caption || !hobby) return { ok: false, message: 'Add a caption and hobby before publishing.' }
  const image = photoUrl(input.image) || undefined
  const tags = arrayOfText(input.tags, 8).map((value) => text(value.replace(/^#/, ''), 40)).filter(Boolean)

  try {
    await store.createPost(user, { caption, hobby, tags, image, mediaId: text(input.mediaId, 60) || undefined })
    return {
      ok: true,
      post: {
        id: `new-${Date.now()}`,
        user: user.name || 'You',
        initial: (user.name || 'Y').slice(0, 1).toUpperCase(),
        hobby,
        caption,
        image,
        tags,
        likes: 0,
        createdAt: new Date().toISOString(),
      },
    }
  } catch (error) {
    console.error('[Revive] Post failed', error)
    return { ok: false, message: 'Your post could not be published right now.' }
  }
}

const MAX_PHOTO_CHARS = 950_000

/** Saves a photo of finished work (a browser-resized JPEG data URL). */
export async function uploadPhotoAction(dataUrl: string, alt: string): Promise<{ ok: boolean; message?: string; url?: string; mediaId?: string }> {
  if (typeof dataUrl !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl)) {
    return { ok: false, message: 'Please choose a JPEG, PNG or WebP photo.' }
  }
  if (dataUrl.length > MAX_PHOTO_CHARS) return { ok: false, message: 'That photo is too large. Try a smaller one.' }
  try {
    const store = await getStore()
    const user = await store.currentUser()
    if (!user) return { ok: false, message: 'Please sign in to add photos.' }
    const saved = await store.savePhoto(user, { dataUrl, alt: text(alt, 160) })
    return { ok: true, ...saved }
  } catch (error) {
    console.error('[Revive] Photo upload failed', error)
    return { ok: false, message: 'Your photo could not be saved right now.' }
  }
}

export async function getInitialReviveState(): Promise<{
  authenticated: boolean
  data: ReviveData
  communityPosts: CommunityPostView[]
}> {
  const store = await getStore()
  const user = await store.currentUser()
  const [data, communityPosts] = await Promise.all([
    user ? journeyFor(store, user) : Promise.resolve(defaultReviveData),
    store.listPosts(user),
  ])
  return { authenticated: Boolean(user), data, communityPosts }
}

/* --------------------------------------------------------- circle chat */

const validCircle = (circle: unknown) => {
  const name = canonicalHobby(text(circle, 80))
  return HOBBY_CATEGORIES.includes(name) ? name : ''
}

/** Latest messages in a circle's group chat (signed-in members only). */
export async function listCircleMessagesAction(circle: string): Promise<{ ok: boolean; messages: CircleMessage[]; message?: string }> {
  const name = validCircle(circle)
  if (!name) return { ok: false, messages: [], message: 'That circle does not exist.' }
  try {
    const store = await getStore()
    const user = await store.currentUser()
    if (!user) return { ok: false, messages: [], message: 'Please sign in to see the chat.' }
    return { ok: true, messages: await store.listMessages(user, name) }
  } catch (error) {
    console.error('[Revive] Loading chat failed', error)
    return { ok: false, messages: [], message: 'The chat could not load right now.' }
  }
}

/** Sends a message to a circle's group chat. */
export async function sendCircleMessageAction(circle: string, body: string): Promise<{ ok: boolean; sent?: CircleMessage; message?: string }> {
  const name = validCircle(circle)
  const clean = text(body, 500)
  if (!name) return { ok: false, message: 'That circle does not exist.' }
  if (!clean) return { ok: false, message: 'Write a message first.' }
  try {
    const store = await getStore()
    const user = await store.currentUser()
    if (!user) return { ok: false, message: 'Please sign in to chat.' }
    return { ok: true, sent: await store.sendMessage(user, name, clean) }
  } catch (error) {
    console.error('[Revive] Sending chat message failed', error)
    return { ok: false, message: 'Your message could not be sent. Try again.' }
  }
}
