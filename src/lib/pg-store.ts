import 'server-only'

import crypto from 'crypto'
import { getConnectionString, getDatabase } from '@netlify/database'
import pg from 'pg'

import type { CircleMessage, CommunityPostView, ReviveData } from './revive-types'

/**
 * Postgres database for hosting Revive outside Figma Make (e.g. on Netlify).
 *
 * - On Netlify with **Netlify Database**, the connection comes from Netlify's own
 *   `@netlify/database` package (it reads `NETLIFY_DB_URL` and refreshes
 *   short-lived credentials for you).
 * - Anywhere else, set `DATABASE_URL` (or `NETLIFY_DATABASE_URL`) to any
 *   Postgres connection string.
 *
 * Used only when the Figma-managed Payload backend is unavailable. Tables are
 * created on first use. Passwords are hashed with scrypt, sessions store only a
 * hash of the cookie token, and photos are stored in the database as base64.
 */

function netlifyDatabaseUrl() {
  try {
    return getConnectionString()
  } catch {
    return ''
  }
}

export const databaseUrl = () => netlifyDatabaseUrl() || process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL || ''

type Row = Record<string, any>
type Runner = (text: string, params?: unknown[]) => Promise<Row[]>

let runner: Runner | null = null

/** One small connection per server instance: serverless functions handle one request at a time. */
function getRunner(): Runner {
  if (runner) return runner
  if (netlifyDatabaseUrl()) {
    const db = getDatabase()
    runner =
      db.driver === 'serverless'
        ? async (text, params = []) => (await db.httpClient.query(text, params)) as Row[]
        : async (text, params = []) => (await db.pool.query(text, params)).rows
  } else {
    const pool = new pg.Pool({ connectionString: databaseUrl(), max: 1, idleTimeoutMillis: 20_000 })
    runner = async (text, params = []) => (await pool.query(text, params)).rows
  }
  return runner
}

let ready: Promise<void> | null = null

/** Creates Revive's tables the first time the database is used. */
async function db(): Promise<Runner> {
  const run = getRunner()
  ready ??= (async () => {
    await run(`create table if not exists revive_users (
      id uuid primary key,
      email text unique not null,
      name text not null default '',
      salt text not null,
      password_hash text not null,
      created_at timestamptz not null default now()
    )`)
    await run(`create table if not exists revive_sessions (
      token_hash text primary key,
      user_id uuid not null references revive_users(id) on delete cascade,
      expires_at timestamptz not null
    )`)
    await run(`create table if not exists revive_journeys (
      user_id uuid primary key references revive_users(id) on delete cascade,
      data jsonb not null,
      updated_at timestamptz not null default now()
    )`)
    await run(`create table if not exists revive_posts (
      id uuid primary key,
      owner_id uuid not null references revive_users(id) on delete cascade,
      author text not null,
      hobby text not null,
      caption text not null,
      tags jsonb not null default '[]',
      image text,
      likes integer not null default 0,
      created_at timestamptz not null default now()
    )`)
    await run(`create table if not exists revive_messages (
      id uuid primary key,
      circle text not null,
      owner_id uuid not null references revive_users(id) on delete cascade,
      author text not null,
      body text not null,
      created_at timestamptz not null default now()
    )`)
    await run(`create index if not exists revive_messages_circle_idx on revive_messages (circle, created_at)`)
    await run(`create table if not exists revive_photos (
      id text primary key,
      owner_id uuid references revive_users(id) on delete cascade,
      mime text not null,
      data_b64 text not null,
      created_at timestamptz not null default now()
    )`)
  })().catch((error) => {
    ready = null
    throw error
  })
  await ready
  return run
}

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex')

function hashPassword(password: string, salt: string) {
  return new Promise<string>((resolve, reject) =>
    crypto.scrypt(password, salt, 64, (error, key) => (error ? reject(error) : resolve(key.toString('hex')))),
  )
}

const publicUser = (user: Row) => ({ id: String(user.id), email: String(user.email), name: String(user.name ?? '') })

/** jsonb may come back already parsed or as text depending on the driver. */
const json = <T,>(value: unknown): T => (typeof value === 'string' ? JSON.parse(value) : value) as T

export async function createUser(email: string, password: string, name: string) {
  const run = await db()
  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = await hashPassword(password, salt)
  const rows = await run(
    `insert into revive_users (id, email, name, salt, password_hash) values ($1, $2, $3, $4, $5)
     on conflict (email) do nothing returning id, email, name`,
    [crypto.randomUUID(), email, name, salt, passwordHash],
  )
  if (!rows.length) throw new Error('duplicate-email')
  return publicUser(rows[0])
}

export async function verifyLogin(email: string, password: string) {
  const run = await db()
  const [user] = await run(`select * from revive_users where email = $1`, [email])
  if (!user) throw new Error('invalid-login')
  const candidate = Buffer.from(await hashPassword(password, user.salt), 'hex')
  const stored = Buffer.from(user.password_hash, 'hex')
  if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored)) throw new Error('invalid-login')
  return publicUser(user)
}

export async function findUserByEmail(email: string) {
  const run = await db()
  const [user] = await run(`select id, email, name from revive_users where email = $1`, [email])
  return user ? publicUser(user) : null
}

export async function setPassword(email: string, password: string) {
  const run = await db()
  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = await hashPassword(password, salt)
  const [user] = await run(
    `update revive_users set salt = $1, password_hash = $2 where email = $3 returning id, email, name`,
    [salt, passwordHash, email],
  )
  if (!user) throw new Error('no-account')
  // A password reset signs the account out everywhere else.
  await run(`delete from revive_sessions where user_id = $1`, [user.id])
  return publicUser(user)
}

const SESSION_TTL = 1000 * 60 * 60 * 24 * 7

export async function createSession(userId: string) {
  const run = await db()
  const token = crypto.randomBytes(32).toString('hex')
  await run(`delete from revive_sessions where expires_at < now()`)
  await run(`insert into revive_sessions (token_hash, user_id, expires_at) values ($1, $2, $3)`, [
    hashToken(token),
    userId,
    new Date(Date.now() + SESSION_TTL).toISOString(),
  ])
  return { token, maxAge: SESSION_TTL / 1000 }
}

export async function userForSession(token: string) {
  const run = await db()
  const [user] = await run(
    `select u.id, u.email, u.name from revive_sessions s join revive_users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  )
  return user ? publicUser(user) : null
}

export async function deleteSession(token: string) {
  const run = await db()
  await run(`delete from revive_sessions where token_hash = $1`, [hashToken(token)])
}

export async function loadJourney(userId: string) {
  const run = await db()
  const [row] = await run(`select data from revive_journeys where user_id = $1`, [userId])
  return row ? json<ReviveData>(row.data) : null
}

export async function saveJourney(userId: string, journey: ReviveData) {
  const run = await db()
  await run(
    `insert into revive_journeys (user_id, data, updated_at) values ($1, $2::jsonb, now())
     on conflict (user_id) do update set data = excluded.data, updated_at = now()`,
    [userId, JSON.stringify(journey)],
  )
}

export async function listPosts(): Promise<CommunityPostView[]> {
  const run = await db()
  const rows = await run(
    `select id, author, hobby, caption, tags, image, likes, created_at from revive_posts order by created_at desc limit 30`,
  )
  return rows.map((row) => ({
    id: String(row.id),
    user: String(row.author),
    initial: String(row.author).slice(0, 1).toUpperCase() || 'R',
    hobby: String(row.hobby),
    caption: String(row.caption),
    tags: json<string[]>(row.tags) ?? [],
    image: row.image ?? undefined,
    likes: Number(row.likes) || 0,
    createdAt: new Date(row.created_at).toISOString(),
  }))
}

export async function createPost(userId: string, authorName: string, post: { caption: string; hobby: string; tags: string[]; image?: string }) {
  const run = await db()
  await run(
    `insert into revive_posts (id, owner_id, author, hobby, caption, tags, image) values ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
    [crypto.randomUUID(), userId, authorName, post.hobby, post.caption, JSON.stringify(post.tags), post.image ?? null],
  )
}

const toMessage = (row: Row, viewerId?: string): CircleMessage => ({
  id: String(row.id),
  circle: String(row.circle),
  user: String(row.author),
  initial: String(row.author).slice(0, 1).toUpperCase() || 'R',
  body: String(row.body),
  createdAt: new Date(row.created_at).toISOString(),
  mine: String(row.owner_id) === viewerId,
})

export async function listMessages(circle: string, viewerId?: string): Promise<CircleMessage[]> {
  const run = await db()
  const rows = await run(
    `select * from (select id, circle, owner_id, author, body, created_at from revive_messages
     where circle = $1 order by created_at desc limit 100) recent order by created_at asc`,
    [circle],
  )
  return rows.map((row) => toMessage(row, viewerId))
}

export async function sendMessage(userId: string, authorName: string, circle: string, body: string): Promise<CircleMessage> {
  const run = await db()
  const [row] = await run(
    `insert into revive_messages (id, circle, owner_id, author, body) values ($1, $2, $3, $4, $5)
     returning id, circle, owner_id, author, body, created_at`,
    [crypto.randomUUID(), circle, userId, authorName, body],
  )
  return toMessage(row, userId)
}

const PHOTO_ID = /^[0-9a-f-]{36}\.(jpg|png|webp)$/
const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

export async function savePhoto(data: Buffer, extension: 'jpg' | 'png' | 'webp', ownerId?: string) {
  const run = await db()
  const id = `${crypto.randomUUID()}.${extension}`
  await run(`insert into revive_photos (id, owner_id, mime, data_b64) values ($1, $2, $3, $4)`, [
    id,
    ownerId ?? null,
    MIME[extension],
    data.toString('base64'),
  ])
  return id
}

export async function readPhoto(id: string) {
  if (!PHOTO_ID.test(id)) return null
  const run = await db()
  const [row] = await run(`select data_b64 from revive_photos where id = $1`, [id])
  return row ? Buffer.from(String(row.data_b64), 'base64') : null
}
