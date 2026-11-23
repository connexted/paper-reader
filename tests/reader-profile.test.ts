import { describe, expect, it } from 'vitest'
import { MAX_PROFILE_CHARS, profileTokenMatches, readProfile, saveProfile } from '../src/server/reader-profile.js'

function store() {
  const values = new Map<string, string>()
  return { getSyncValue: (key: string) => values.get(key) || '', setSyncValue: (key: string, value: string) => { values.set(key, value) } }
}

describe('reader profiles', () => {
  it('stores and reads a profile by name', () => {
    const s = store()
    saveProfile(s, 'games', '  # Profiel\r\nTekst  ', new Date('2026-11-23T10:00:00Z'))
    expect(readProfile(s, 'games')).toEqual({ name: 'games', text: '# Profiel\nTekst', updatedAt: '2026-11-23T10:00:00.000Z' })
    expect(readProfile(s, 'other')).toBeNull()
  })

  it('rejects bad names, empty and oversized text', () => {
    const s = store()
    expect(() => saveProfile(s, '../x', 'tekst')).toThrow(/name/)
    expect(() => saveProfile(s, 'games', '   ')).toThrow(/empty/)
    expect(() => saveProfile(s, 'games', 'x'.repeat(MAX_PROFILE_CHARS + 1))).toThrow(/longer/)
    expect(readProfile(s, 'Games')).toBeNull()
  })

  it('accepts only the configured bearer token', () => {
    expect(profileTokenMatches('Bearer secret-token', 'secret-token')).toBe(true)
    expect(profileTokenMatches('bearer secret-token', 'secret-token')).toBe(true)
    expect(profileTokenMatches('Bearer wrong', 'secret-token')).toBe(false)
    expect(profileTokenMatches(undefined, 'secret-token')).toBe(false)
    expect(profileTokenMatches('Bearer ', '')).toBe(false)
    expect(profileTokenMatches('Bearer anything', '')).toBe(false)
  })
})
