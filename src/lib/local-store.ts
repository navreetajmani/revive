import 'server-only'

import crypto from 'crypto'
import { promises as fs } from 'fs'
import path from 'path'

import type { CircleMessage, CommunityPostView, ReviveData } from './revive-types'

/**
 * Local demo database.
 *
 * Used only when the Figma-managed Payload backend is unavailable (for example
 * when running `next dev` on a laptop outside Figma Make). Records are stored in
 * `.data/revive-db.json`, passwords are hashed with scrypt, and sessions use an
 * httpOnly cookie that holds a random token (only its hash is stored).
 */

type LocalUser = {
  id: string
  email: string
  name: string
  salt: string
  passwordHash: string
  createdAt: string
}

type LocalSession = { tokenHash: string; userId: string; expires: number }

type LocalPost = CommunityPostView & { ownerId: string; tags: string[] }

type LocalMessage = Omit<CircleMessage, 'mine'> & { ownerId: string }

type LocalDB = {
  users: LocalUser[]
  sessions: LocalSession[]
  journeys: Record<string, ReviveData>
  posts: LocalPost[]
  messages: LocalMessage[]
}

const DB_FILE = path.join(process.cwd(), '.data', 'revive-db.json')
const SESSION_TTL = 1000 * 60 * 60 * 24 * 7

let queue: Promise<unknown> = Promise.resolve()

async function readDB(): Promise<LocalDB> {
  try {
    const parsed = JSON.parse(await fs.readFile(DB_FILE, 'utf8')) as Partial<LocalDB>
    return {
      users: parsed.users ?? [],
      sessions: parsed.sessions ?? [],
      journeys: parsed.journeys ?? {},
      posts: parsed.posts ?? [],
      messages: parsed.messages ?? [],
    }
  } catch {
    return { users: [], sessions: [], journeys: {}, posts: [], messages: [] }
  }
}

async function writeDB(db: LocalDB) {
  await fs.mkdir(path.dirname(DB_FILE), { recursive: true })
  const tmp = `${DB_FILE}.${process.pid}.tmp`
  await fs.writeFile(tmp, JSON.stringify(db, null, 2))
  await fs.rename(tmp, DB_FILE)
}

/** Serialises read-modify-write cycles so concurrent requests never clobber each other. */
function transaction<T>(fn: (db: LocalDB) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await readDB()
    const result = await fn(db)
    await writeDB(db)
    return result
  })
  queue = run.catch(() => undefined)
  return run
}

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex')

function hashPassword(password: string, salt: string) {
  return new Promise<string>((resolve, reject) =>
    crypto.scrypt(password, salt, 64, (error, key) => (error ? reject(error) : resolve(key.toString('hex')))),
  )
}

async function passwordMatches(user: LocalUser, password: string) {
  const candidate = Buffer.from(await hashPassword(password, user.salt), 'hex')
  const stored = Buffer.from(user.passwordHash, 'hex')
  return candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored)
}

const publicUser = (user: LocalUser) => ({ id: user.id, email: user.email, name: user.name })

export async function createUser(email: string, password: string, name: string) {
  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = await hashPassword(password, salt)
  return transaction((db) => {
    if (db.users.some((user) => user.email === email)) throw new Error('duplicate-email')
    const user: LocalUser = { id: crypto.randomUUID(), email, name, salt, passwordHash, createdAt: new Date().toISOString() }
    db.users.push(user)
    return publicUser(user)
  })
}

export async function verifyLogin(email: string, password: string) {
  const db = await readDB()
  const user = db.users.find((item) => item.email === email)
  if (!user || !(await passwordMatches(user, password))) throw new Error('invalid-login')
  return publicUser(user)
}

export async function findUserByEmail(email: string) {
  const db = await readDB()
  const user = db.users.find((item) => item.email === email)
  return user ? publicUser(user) : null
}

export async function setPassword(email: string, password: string) {
  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = await hashPassword(password, salt)
  return transaction((db) => {
    const user = db.users.find((item) => item.email === email)
    if (!user) throw new Error('no-account')
    user.salt = salt
    user.passwordHash = passwordHash
    // A password reset signs the account out everywhere else.
    db.sessions = db.sessions.filter((session) => session.userId !== user.id)
    return publicUser(user)
  })
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString('hex')
  await transaction((db) => {
    const now = Date.now()
    db.sessions = db.sessions.filter((session) => session.expires > now)
    db.sessions.push({ tokenHash: hashToken(token), userId, expires: now + SESSION_TTL })
  })
  return { token, maxAge: SESSION_TTL / 1000 }
}

export async function userForSession(token: string) {
  const db = await readDB()
  const session = db.sessions.find((item) => item.tokenHash === hashToken(token) && item.expires > Date.now())
  const user = session && db.users.find((item) => item.id === session.userId)
  return user ? publicUser(user) : null
}

export async function deleteSession(token: string) {
  await transaction((db) => {
    db.sessions = db.sessions.filter((session) => session.tokenHash !== hashToken(token))
  })
}

export async function loadJourney(userId: string): Promise<ReviveData | null> {
  const db = await readDB()
  return db.journeys[userId] ?? null
}

export async function saveJourney(userId: string, journey: ReviveData) {
  await transaction((db) => {
    db.journeys[userId] = journey
  })
}

export async function listPosts(): Promise<CommunityPostView[]> {
  const db = await readDB()
  return [...db.posts]
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 30)
    .map(({ ownerId: _ownerId, ...post }) => post)
}

export async function createPost(userId: string, authorName: string, post: { caption: string; hobby: string; tags: string[]; image?: string }) {
  await transaction((db) => {
    db.posts.push({
      id: crypto.randomUUID(),
      ownerId: userId,
      user: authorName,
      initial: authorName.slice(0, 1).toUpperCase() || 'R',
      hobby: post.hobby,
      caption: post.caption,
      tags: post.tags,
      image: post.image,
      likes: 0,
      createdAt: new Date().toISOString(),
    })
  })
}

/* ---------------------------------------------------------------- messages */

export async function listMessages(circle: string, viewerId?: string): Promise<CircleMessage[]> {
  const db = await readDB()
  return db.messages
    .filter((message) => message.circle === circle)
    .slice(-100)
    .map(({ ownerId, ...message }) => ({ ...message, mine: ownerId === viewerId }))
}

export async function sendMessage(userId: string, authorName: string, circle: string, body: string): Promise<CircleMessage> {
  return transaction((db) => {
    const message: LocalMessage = {
      id: crypto.randomUUID(),
      ownerId: userId,
      circle,
      user: authorName,
      initial: authorName.slice(0, 1).toUpperCase() || 'R',
      body,
      createdAt: new Date().toISOString(),
    }
    db.messages.push(message)
    // Keep the demo file small: the newest 500 messages per circle are plenty.
    const forCircle = db.messages.filter((m) => m.circle === circle)
    if (forCircle.length > 500) db.messages = db.messages.filter((m) => m.circle !== circle || forCircle.slice(-500).includes(m))
    const { ownerId: _ownerId, ...rest } = message
    return { ...rest, mine: true }
  })
}

/* ------------------------------------------------------------------ photos */

const PHOTO_DIR = path.join(process.cwd(), '.data', 'photos')
const PHOTO_ID = /^[0-9a-f-]{36}\.(jpg|png|webp)$/

/** Saves an uploaded photo to `.data/photos` and returns its id (file name). */
export async function savePhoto(data: Buffer, extension: 'jpg' | 'png' | 'webp', _ownerId?: string) {
  await fs.mkdir(PHOTO_DIR, { recursive: true })
  const id = `${crypto.randomUUID()}.${extension}`
  await fs.writeFile(path.join(PHOTO_DIR, id), data)
  return id
}

export async function readPhoto(id: string) {
  if (!PHOTO_ID.test(id)) return null
  try {
    return await fs.readFile(path.join(PHOTO_DIR, id))
  } catch {
    return null
  }
}
