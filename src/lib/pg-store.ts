import 'server-only'

import crypto from 'crypto'
import postgres from 'postgres'

import type { CommunityPostView, ReviveData } from './revive-types'

/**
 * Postgres database for hosting Revive outside Figma Make (e.g. on Netlify).
 *
 * Used when `NETLIFY_DATABASE_URL` (set automatically by Netlify DB) or
 * `DATABASE_URL` is present and the Figma-managed Payload backend is not.
 * Tables are created on first use. Passwords are hashed with scrypt, and
 * sessions store only a hash of the cookie token. Photos are stored in the
 * database too, so no separate file storage is needed.
 */

export const databaseUrl = () => process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL || ''

const SESSION_TTL = 1000 * 60 * 60 * 24 * 7

// One connection per server instance: serverless functions handle one request at a time.
let client: postgres.Sql | null = null
let ready: Promise<void> | null = null

function sql() {
  client ??= postgres(databaseUrl(), { max: 1, idle_timeout: 20, prepare: false, onnotice: () => {} })
  return client
}

/** Creates Revive's tables the first time the database is used. */
async function db() {
  const q = sql()
  ready ??= (async () => {
    await q`create table if not exists revive_users (
      id uuid primary key,
      email text unique not null,
      name text not null default '',
      salt text not null,
      password_hash text not null,
      created_at timestamptz not null default now()
    )`
    await q`create table if not exists revive_sessions (
      token_hash text primary key,
      user_id uuid not null references revive_users(id) on delete cascade,
      expires_at timestamptz not null
    )`
    await q`create table if not exists revive_journeys (
      user_id uuid primary key references revive_users(id) on delete cascade,
      data jsonb not null,
      updated_at timestamptz not null default now()
    )`
    await q`create table if not exists revive_posts (
      id uuid primary key,
      owner_id uuid not null references revive_users(id) on delete cascade,
      author text not null,
      hobby text not null,
      caption text not null,
      tags jsonb not null default '[]',
      image text,
      likes integer not null default 0,
      created_at timestamptz not null default now()
    )`
    await q`create table if not exists revive_photos (
      id text primary key,
      owner_id uuid references revive_users(id) on delete cascade,
      mime text not null,
      data bytea not null,
      created_at timestamptz not null default now()
    )`
  })().catch((error) => {
    ready = null
    throw error
  })
  await ready
  return q
}

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex')

function hashPassword(password: string, salt: string) {
  return new Promise<string>((resolve, reject) =>
    crypto.scrypt(password, salt, 64, (error, key) => (error ? reject(error) : resolve(key.toString('hex')))),
  )
}

type UserRow = { id: string; email: string; name: string; salt: string; password_hash: string }
const publicUser = (user: Pick<UserRow, 'id' | 'email' | 'name'>) => ({ id: user.id, email: user.email, name: user.name })

export async function createUser(email: string, password: string, name: string) {
  const q = await db()
  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = await hashPassword(password, salt)
  const id = crypto.randomUUID()
  const rows = await q<UserRow[]>`
    insert into revive_users (id, email, name, salt, password_hash)
    values (${id}, ${email}, ${name}, ${salt}, ${passwordHash})
    on conflict (email) do nothing
    returning id, email, name`
  if (!rows.length) throw new Error('duplicate-email')
  return publicUser(rows[0])
}

export async function verifyLogin(email: string, password: string) {
  const q = await db()
  const [user] = await q<UserRow[]>`select * from revive_users where email = ${email}`
  if (!user) throw new Error('invalid-login')
  const candidate = Buffer.from(await hashPassword(password, user.salt), 'hex')
  const stored = Buffer.from(user.password_hash, 'hex')
  if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored)) throw new Error('invalid-login')
  return publicUser(user)
}

export async function findUserByEmail(email: string) {
  const q = await db()
  const [user] = await q<UserRow[]>`select id, email, name from revive_users where email = ${email}`
  return user ? publicUser(user) : null
}

export async function setPassword(email: string, password: string) {
  const q = await db()
  const salt = crypto.randomBytes(16).toString('hex')
  const passwordHash = await hashPassword(password, salt)
  const [user] = await q<UserRow[]>`
    update revive_users set salt = ${salt}, password_hash = ${passwordHash}
    where email = ${email} returning id, email, name`
  if (!user) throw new Error('no-account')
  // A password reset signs the account out everywhere else.
  await q`delete from revive_sessions where user_id = ${user.id}`
  return publicUser(user)
}

export async function createSession(userId: string) {
  const q = await db()
  const token = crypto.randomBytes(32).toString('hex')
  await q`delete from revive_sessions where expires_at < now()`
  await q`insert into revive_sessions (token_hash, user_id, expires_at)
    values (${hashToken(token)}, ${userId}, ${new Date(Date.now() + SESSION_TTL)})`
  return { token, maxAge: SESSION_TTL / 1000 }
}

export async function userForSession(token: string) {
  const q = await db()
  const [user] = await q<UserRow[]>`
    select u.id, u.email, u.name from revive_sessions s
    join revive_users u on u.id = s.user_id
    where s.token_hash = ${hashToken(token)} and s.expires_at > now()`
  return user ? publicUser(user) : null
}

export async function deleteSession(token: string) {
  const q = await db()
  await q`delete from revive_sessions where token_hash = ${hashToken(token)}`
}

export async function loadJourney(userId: string) {
  const q = await db()
  const [row] = await q<{ data: ReviveData }[]>`select data from revive_journeys where user_id = ${userId}`
  return row?.data ?? null
}

export async function saveJourney(userId: string, journey: ReviveData) {
  const q = await db()
  await q`insert into revive_journeys (user_id, data, updated_at)
    values (${userId}, ${q.json(journey as never)}, now())
    on conflict (user_id) do update set data = excluded.data, updated_at = now()`
}

type PostRow = { id: string; author: string; hobby: string; caption: string; tags: string[]; image: string | null; likes: number; created_at: Date }

export async function listPosts(): Promise<CommunityPostView[]> {
  const q = await db()
  const rows = await q<PostRow[]>`
    select id, author, hobby, caption, tags, image, likes, created_at
    from revive_posts order by created_at desc limit 30`
  return rows.map((row) => ({
    id: row.id,
    user: row.author,
    initial: row.author.slice(0, 1).toUpperCase() || 'R',
    hobby: row.hobby,
    caption: row.caption,
    tags: row.tags ?? [],
    image: row.image ?? undefined,
    likes: row.likes,
    createdAt: new Date(row.created_at).toISOString(),
  }))
}

export async function createPost(userId: string, authorName: string, post: { caption: string; hobby: string; tags: string[]; image?: string }) {
  const q = await db()
  await q`insert into revive_posts (id, owner_id, author, hobby, caption, tags, image)
    values (${crypto.randomUUID()}, ${userId}, ${authorName}, ${post.hobby}, ${post.caption}, ${q.json(post.tags)}, ${post.image ?? null})`
}

const PHOTO_ID = /^[0-9a-f-]{36}\.(jpg|png|webp)$/
const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

export async function savePhoto(data: Buffer, extension: 'jpg' | 'png' | 'webp', ownerId?: string) {
  const q = await db()
  const id = `${crypto.randomUUID()}.${extension}`
  await q`insert into revive_photos (id, owner_id, mime, data) values (${id}, ${ownerId ?? null}, ${MIME[extension]}, ${data})`
  return id
}

export async function readPhoto(id: string) {
  if (!PHOTO_ID.test(id)) return null
  const q = await db()
  const [row] = await q<{ data: Buffer }[]>`select data from revive_photos where id = ${id}`
  return row ? Buffer.from(row.data) : null
}
