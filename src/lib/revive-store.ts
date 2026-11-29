import 'server-only'

import { cookies } from 'next/headers'
import type { Payload } from 'payload'

import * as local from './local-store'
import * as pg from './pg-store'
import { defaultReviveData, type CircleMessage, type CommunityPostView, type ReviveData } from './revive-types'

/**
 * Revive's data layer.
 *
 * In Figma Make (and on the published site) everything is stored in Payload:
 * `users` for accounts and `journeys` for each person's saved progress.
 * When Payload's platform environment is missing — e.g. `next dev` on a laptop —
 * the same operations run against the local demo database in `local-store.ts`.
 */

export type AppUser = { id: string; email: string; name: string; raw?: any }

export type ReviveStore = {
  mode: 'payload' | 'postgres' | 'local'
  currentUser(): Promise<AppUser | null>
  signUp(email: string, password: string, name: string): Promise<AppUser>
  login(email: string, password: string): Promise<AppUser>
  logout(): Promise<void>
  hasAccount(email: string): Promise<boolean>
  resetPassword(email: string, password: string): Promise<void>
  loadJourney(user: AppUser): Promise<ReviveData | null>
  saveJourney(user: AppUser, data: ReviveData): Promise<void>
  listPosts(user: AppUser | null): Promise<CommunityPostView[]>
  createPost(user: AppUser, post: NewPost): Promise<void>
  listMessages(user: AppUser, circle: string): Promise<CircleMessage[]>
  sendMessage(user: AppUser, circle: string, body: string): Promise<CircleMessage>
  /** Stores a photo (as a JPEG data URL) and returns where it can be viewed. */
  savePhoto(user: AppUser, photo: { dataUrl: string; alt: string }): Promise<{ url: string; mediaId?: string }>
}

export type NewPost = { caption: string; hobby: string; tags: string[]; image?: string; mediaId?: string }

function dataUrlToFile(dataUrl: string, name: string) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl)
  if (!match) throw new Error('Unsupported image.')
  const data = Buffer.from(match[2], 'base64')
  return { data, mimetype: match[1], name: `${name}.${match[1].split('/')[1].replace('jpeg', 'jpg')}`, size: data.length }
}

const PAYLOAD_COOKIE = 'app-session'
const LOCAL_COOKIE = 'revive-local-session'

let payloadPromise: Promise<Payload | null> | null = null

/** Resolves Payload, or null only when the Figma platform environment is absent. */
function getPayloadOrNull() {
  payloadPromise ??= (async () => {
    try {
      const [{ getPayload }, { default: config }] = await Promise.all([import('payload'), import('@payload-config')])
      return await getPayload({ config })
    } catch (error) {
      const message = error instanceof Error ? `${error.name} ${error.message}` : String(error)
      if (/FigmaEnvironment|Environment ID|FIGMA_/i.test(message)) {
        console.info(
          pg.databaseUrl()
            ? '[Revive] Figma backend not available here; using the Postgres database.'
            : '[Revive] Figma backend not available here; using the local demo database (.data/revive-db.json).',
        )
        return null
      }
      payloadPromise = null
      throw error
    }
  })()
  return payloadPromise
}

export async function getStore(): Promise<ReviveStore> {
  const payload = await getPayloadOrNull()
  if (payload) return payloadStore(payload)
  return pg.databaseUrl() ? simpleStore(pg, 'postgres') : simpleStore(local, 'local')
}

/** Reads a photo saved by the Postgres or local database (not used for Payload media). */
export function readStoredPhoto(id: string) {
  return pg.databaseUrl() ? pg.readPhoto(id) : local.readPhoto(id)
}

/* ---------------------------------------------------------------- Payload */

const rows = (items: string[]) => items.map((value) => ({ value }))
const values = (items: Array<{ value?: string }> | null | undefined) =>
  (items ?? []).flatMap((item) => (item?.value ? [item.value] : []))

function toPayloadData(data: ReviveData) {
  return {
    displayName: data.name,
    hobbies: rows(data.hobbies),
    previousHobbies: rows(data.previous),
    lastTime: data.lastTime,
    feelings: rows(data.feelings),
    changes: rows(data.changes),
    changesNote: data.changesNote,
    barriers: rows(data.barriers),
    availability: rows(data.availability),
    frequency: data.frequency,
    companion: {
      type: data.companion as 'dog' | 'cat' | 'duck' | 'frog',
      name: data.companionName,
      color: data.companionColor,
      pattern: data.companionPattern as 'Plain' | 'Spots' | 'Patch',
    },
    hobbyLevels: data.hobbyLevels,
    hobbyAssessments: data.hobbyAssessments,
    hobbyProgress: data.hobbyProgress,
    projectCheckpoints: data.projectCheckpoints,
    projectRecords: data.projectRecords,
    activeProjects: data.activeProjects,
    schedule: data.schedule,
    social: data.social,
    gardenRewards: data.gardenRewards.map((reward) => ({
      rewardId: reward.id,
      plantKey: reward.plantKey,
      type: reward.type,
      label: reward.label,
      source: reward.source,
      date: reward.date,
    })),
    sessionLog: data.sessionLog,
    notes: data.notes,
    weeklyPlans: data.weeklyPlans,
    pauseState: data.pauseState,
    savedInspiration: rows(data.savedInspiration),
    feedFilters: rows(data.feedFilters),
    notificationSettings: data.notificationSettings,
  }
}

function journeyDocumentToData(doc: Record<string, any>): ReviveData {
  return {
    ...defaultReviveData,
    name: doc.displayName || '',
    hobbies: values(doc.hobbies),
    previous: values(doc.previousHobbies),
    lastTime: doc.lastTime || '',
    feelings: values(doc.feelings),
    changes: values(doc.changes),
    changesNote: doc.changesNote || '',
    barriers: values(doc.barriers),
    availability: values(doc.availability),
    frequency: doc.frequency || '',
    companion: doc.companion?.type || 'cat',
    companionName: doc.companion?.name || 'Milo',
    companionColor: doc.companion?.color || '#F5DD69',
    companionPattern: doc.companion?.pattern || 'Plain',
    hobbyLevels: doc.hobbyLevels || {},
    hobbyAssessments: doc.hobbyAssessments || {},
    hobbyProgress: doc.hobbyProgress || {},
    projectCheckpoints: doc.projectCheckpoints || {},
    projectRecords: doc.projectRecords || {},
    activeProjects: doc.activeProjects || {},
    schedule: { ...defaultReviveData.schedule, ...(doc.schedule || {}) },
    social: { ...defaultReviveData.social, ...(doc.social || {}) },
    gardenRewards: (doc.gardenRewards ?? []).map((reward: Record<string, string>) => ({
      id: reward.rewardId,
      plantKey: reward.plantKey || undefined,
      type: reward.type,
      label: reward.label,
      source: reward.source,
      date: reward.date,
    })),
    sessionLog: Array.isArray(doc.sessionLog) ? doc.sessionLog : [],
    notes: doc.notes || '',
    weeklyPlans: doc.weeklyPlans || {},
    pauseState: { ...defaultReviveData.pauseState, ...(doc.pauseState || {}) },
    savedInspiration: values(doc.savedInspiration),
    feedFilters: values(doc.feedFilters),
    notificationSettings: doc.notificationSettings || defaultReviveData.notificationSettings,
  }
}

const toAppUser = (user: any): AppUser => ({ id: String(user.id), email: user.email, name: user.name || '', raw: user })

function payloadStore(payload: Payload): ReviveStore {
  const findJourney = (user: AppUser) =>
    payload.find({
      collection: 'journeys',
      where: { owner: { equals: user.raw.id } },
      limit: 1,
      depth: 0,
      user: user.raw,
      overrideAccess: false,
    })

  const store: ReviveStore = {
    mode: 'payload',

    async currentUser() {
      const token = (await cookies()).get(PAYLOAD_COOKIE)?.value
      if (!token) return null
      const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
      if (!user || user.collection !== 'users') return null
      return toAppUser(user)
    },

    async signUp(email, password, name) {
      await payload.create({ collection: 'users', data: { email, password, name }, overrideAccess: false })
      return store.login(email, password)
    },

    async login(email, password) {
      const result = await payload.login({ collection: 'users', data: { email, password } })
      if (!result.token || !result.user) throw new Error('Unable to start your session.')
      ;(await cookies()).set(PAYLOAD_COOKIE, result.token, {
        httpOnly: true,
        sameSite: 'none',
        secure: true,
        partitioned: true,
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      })
      return toAppUser(result.user)
    },

    async logout() {
      ;(await cookies()).delete(PAYLOAD_COOKIE)
    },

    async hasAccount(email) {
      // Server-owned lookup: the reset flow has no signed-in user yet.
      const result = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true })
      return result.docs.length > 0
    },

    async resetPassword(email, password) {
      // Only called after the reset code has been verified server-side.
      const result = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true })
      const user = result.docs[0]
      if (!user) throw new Error('no-account')
      await payload.update({ collection: 'users', id: user.id, data: { password } as any, overrideAccess: true })
    },

    async loadJourney(user) {
      const result = await findJourney(user)
      return result.docs[0] ? journeyDocumentToData(result.docs[0] as unknown as Record<string, any>) : null
    },

    async saveJourney(user, data) {
      const existing = await findJourney(user)
      if (existing.docs[0]) {
        await payload.update({
          collection: 'journeys',
          id: existing.docs[0].id,
          data: toPayloadData(data) as any,
          user: user.raw,
          overrideAccess: false,
        })
      } else {
        await payload.create({
          collection: 'journeys',
          // owner is required by the generated type but is injected by the protected field hook.
          data: toPayloadData(data) as any,
          user: user.raw,
          overrideAccess: false,
        })
      }
    },

    async listPosts(user) {
      const posts = await payload.find({
        collection: 'community-posts',
        limit: 30,
        sort: '-createdAt',
        depth: 1,
        user: user?.raw ?? undefined,
        overrideAccess: false,
      })
      return posts.docs.map((post) => ({
        id: String(post.id),
        user: post.authorName || 'Revive member',
        initial: (post.authorName || 'R').slice(0, 1).toUpperCase(),
        hobby: post.hobby,
        caption: post.caption,
        likes: post.likes || 0,
        createdAt: post.createdAt,
        image: typeof post.image === 'object' && post.image?.url ? post.image.url : undefined,
        tags: values(post.tags as Array<{ value?: string }>),
      }))
    },

    async createPost(user, post) {
      await payload.create({
        collection: 'community-posts',
        // owner and authorName are injected by protected field hooks.
        data: {
          caption: post.caption,
          hobby: post.hobby,
          tags: post.tags.map((value) => ({ value })),
          image: post.mediaId ?? (post.image?.startsWith('data:') ? (await store.savePhoto(user, { dataUrl: post.image, alt: post.caption.slice(0, 80) })).mediaId : undefined),
        } as any,
        user: user.raw,
        overrideAccess: false,
      })
    },

    async listMessages(user, circle) {
      const result = await payload.find({
        collection: 'circle-messages' as any,
        where: { circle: { equals: circle } },
        sort: '-createdAt',
        limit: 100,
        depth: 0,
        user: user.raw,
        overrideAccess: false,
      })
      return (result.docs as any[]).reverse().map((doc) => ({
        id: String(doc.id),
        circle: doc.circle,
        user: doc.authorName || 'Revive member',
        initial: (doc.authorName || 'R').slice(0, 1).toUpperCase(),
        body: doc.body,
        createdAt: doc.createdAt,
        mine: String(typeof doc.owner === 'object' ? doc.owner?.id : doc.owner) === user.id,
      }))
    },

    async sendMessage(user, circle, body) {
      const doc = (await payload.create({
        collection: 'circle-messages' as any,
        // owner and authorName are injected by protected field hooks.
        data: { circle, body } as any,
        user: user.raw,
        overrideAccess: false,
      })) as any
      return { id: String(doc.id), circle, user: doc.authorName || user.name || 'You', initial: (doc.authorName || user.name || 'Y').slice(0, 1).toUpperCase(), body, createdAt: doc.createdAt, mine: true }
    },

    async savePhoto(user, photo) {
      const doc = await payload.create({
        collection: 'media',
        data: { alt: photo.alt || 'A Revive project photo' },
        file: dataUrlToFile(photo.dataUrl, `revive-${Date.now()}`),
        user: user.raw,
        overrideAccess: false,
      })
      return { url: doc.url || '', mediaId: String(doc.id) }
    },
  }
  return store
}

/* ------------------------------------------- Postgres (hosted) or local file */

type SimpleBackend = typeof local

function simpleStore(local: SimpleBackend, mode: 'postgres' | 'local'): ReviveStore {
  const startSession = async (userId: string) => {
    const { token, maxAge } = await local.createSession(userId)
    ;(await cookies()).set(LOCAL_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge })
  }

  return {
    mode,
    async currentUser() {
      const token = (await cookies()).get(LOCAL_COOKIE)?.value
      return token ? local.userForSession(token) : null
    },
    async signUp(email, password, name) {
      const user = await local.createUser(email, password, name)
      await startSession(user.id)
      return user
    },
    async login(email, password) {
      const user = await local.verifyLogin(email, password)
      await startSession(user.id)
      return user
    },
    async logout() {
      const jar = await cookies()
      const token = jar.get(LOCAL_COOKIE)?.value
      if (token) await local.deleteSession(token)
      jar.delete(LOCAL_COOKIE)
    },
    async hasAccount(email) {
      return Boolean(await local.findUserByEmail(email))
    },
    async resetPassword(email, password) {
      await local.setPassword(email, password)
    },
    async loadJourney(user) {
      const journey = await local.loadJourney(user.id)
      return journey ? { ...defaultReviveData, ...journey } : null
    },
    async saveJourney(user, data) {
      await local.saveJourney(user.id, data)
    },
    async listPosts() {
      return local.listPosts()
    },
    async createPost(user, post) {
      await local.createPost(user.id, user.name || 'Revive member', post)
    },
    async listMessages(user, circle) {
      return local.listMessages(circle, user.id)
    },
    async sendMessage(user, circle, body) {
      return local.sendMessage(user.id, user.name || 'Revive member', circle, body)
    },
    async savePhoto(user, photo) {
      const file = dataUrlToFile(photo.dataUrl, 'photo')
      const id = await local.savePhoto(file.data, file.name.split('.').pop() as 'jpg' | 'png' | 'webp', user.id)
      return { url: `/local-photos/${id}` }
    },
  }
}
