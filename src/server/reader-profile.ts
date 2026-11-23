// Reader profiles: short markdown descriptions of the reader's taste that an
// outside agent (for example Hermes, from Steam playtime) keeps up to date.
// Folder digests use them for a "For you" section.
import crypto from 'node:crypto'

export interface ReaderProfile {
  name: string
  text: string
  updatedAt: string
}

interface SyncStore {
  getSyncValue(key: string): string
  setSyncValue(key: string, value: string): void
}

export const MAX_PROFILE_CHARS = 20_000
const NAME = /^[a-z0-9][a-z0-9-]{0,40}$/

export function validProfileName(name: string): boolean {
  return NAME.test(name)
}

export function readProfile(store: SyncStore, name: string): ReaderProfile | null {
  if (!validProfileName(name)) return null
  try {
    const value = JSON.parse(store.getSyncValue(`reader_profile:${name}`) || 'null') as { text?: unknown; updatedAt?: unknown } | null
    if (!value || typeof value.text !== 'string' || !value.text.trim()) return null
    return { name, text: value.text, updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : '' }
  } catch {
    return null
  }
}

export function saveProfile(store: SyncStore, name: string, text: string, now = new Date()): ReaderProfile {
  if (!validProfileName(name)) throw new Error('Invalid profile name')
  const clean = text.replace(/\r\n/g, '\n').trim()
  if (!clean) throw new Error('Profile text is empty')
  if (clean.length > MAX_PROFILE_CHARS) throw new Error(`Profile is longer than ${MAX_PROFILE_CHARS} characters`)
  const profile = { name, text: clean, updatedAt: now.toISOString() }
  store.setSyncValue(`reader_profile:${name}`, JSON.stringify({ text: profile.text, updatedAt: profile.updatedAt }))
  return profile
}

/** Constant-time check of an "Authorization: Bearer <token>" header against the configured token. */
export function profileTokenMatches(header: string | undefined, token: string): boolean {
  if (!token) return false
  const supplied = /^Bearer\s+(.+)$/i.exec(header || '')?.[1]?.trim() || ''
  const a = crypto.createHash('sha256').update(supplied).digest()
  const b = crypto.createHash('sha256').update(token).digest()
  return supplied.length > 0 && crypto.timingSafeEqual(a, b)
}
