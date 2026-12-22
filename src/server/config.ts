import path from 'node:path'

function value(name: string, fallback = ''): string {
  return process.env[name]?.trim() || fallback
}

function required(name: string): string {
  const result = value(name)
  if (!result) throw new Error(`Missing required environment variable ${name}`)
  return result
}

function optionalDate(name: string): Date | null {
  const raw = value(name)
  if (!raw) return null
  const result = new Date(raw)
  if (Number.isNaN(result.getTime())) throw new Error(`Invalid date in environment variable ${name}`)
  return result
}

function minuteList(name: string, fallback: number[]): number[] {
  const minutes = value(name)
    .split(',')
    .filter(part => part.trim())
    .map(part => Number(part.trim()))
    .filter(minute => Number.isInteger(minute) && minute >= 0 && minute <= 59)
  return minutes.length ? [...new Set(minutes)].sort((left, right) => left - right) : fallback
}

function optionalHour(name: string): number | null {
  const raw = value(name)
  if (!raw) return null
  const hour = Number(raw)
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new Error(`${name} must be an hour from 0 to 23`)
  return hour
}

function feedOrigins(): string[] {
  return value('PAPER_TRUSTED_FEED_ORIGINS').split(',').filter(part => part.trim()).map(part => {
    const url = new URL(part.trim())
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('PAPER_TRUSTED_FEED_ORIGINS must contain HTTP/HTTPS origins without credentials or paths')
    }
    return url.origin
  })
}

function timeZone(): string {
  const result = value('TZ', 'UTC')
  try { new Intl.DateTimeFormat('en', { timeZone: result }) }
  catch { throw new Error('TZ must be a supported IANA time zone') }
  return result
}

export type Config = ReturnType<typeof loadConfig>

export function loadConfig() {
  const stateDir = value('STATE_DIR', path.resolve('data'))
  return {
    port: Number(value('PORT', '8080')),
    host: value('HOST', '127.0.0.1'),
    readerFallbackEnabled: value('PAPER_READER_FALLBACK_ENABLED', 'false') === 'true',
    timeZone: timeZone(),
    trustedFeedOrigins: feedOrigins(),
    publicUrl: value('PUBLIC_URL', 'http://localhost:8080').replace(/\/$/, ''),
    stateDir,
    databasePath: path.join(stateDir, 'paper.sqlite'),
    freshRss: {
      baseUrl: required('FRESHRSS_BASE_URL').replace(/\/$/, ''),
      username: required('FRESHRSS_USERNAME'),
      apiPassword: required('FRESHRSS_API_PASSWORD'),
    },
    rssHub: {
      baseUrl: value('RSSHUB_BASE_URL').replace(/\/$/, ''),
    },
    readwise: {
      token: value('READWISE_TOKEN'),
      location: value('READWISE_LOCATION', 'later'),
    },
    kirby: {
      publishUrl: value('KIRBY_PUBLISH_URL'),
      token: value('KIRBY_PUBLISH_TOKEN'),
    },
    internalSecret: required('PAPER_INTERNAL_SECRET'),
    /** Bearer token that lets an outside agent update reader profiles. Empty disables writes. */
    profileToken: value('PAPER_PROFILE_TOKEN'),
    ai: { discussionEnabled: true, briefingsEnabled: true },
    collections: {
      enabled: value('PAPER_COLLECTIONS_ENABLED', 'true') === 'true',
      model: value('PAPER_COLLECTION_MODEL', value('CODEX_SHORTLIST_MODEL', 'gpt-5.6-luna')),
      dailyHour: optionalHour('PAPER_COLLECTION_HOUR'),
    },
    headlines: {
      enabled: value('PAPER_CLEAR_HEADLINES', 'true') === 'true',
      writerModel: value('PAPER_HEADLINE_WRITER_MODEL', 'gpt-5.6-terra'),
      reviewerModel: value('PAPER_HEADLINE_REVIEWER_MODEL', 'gpt-5.6-sol'),
    },
    signingSecret: required('PAPER_SIGNING_SECRET'),
    briefing: {
      includeReadUntil: optionalDate('PAPER_BRIEFING_INCLUDE_READ_UNTIL'),
    },
    sync: {
      enabled: value('PAPER_SYNC_ENABLED', 'true') === 'true',
      localReads: value('PAPER_LOCAL_READS', 'true') === 'true',
      minutes: minuteList('PAPER_SYNC_MINUTES', [28, 58]),
    },
    codex: {
      enabled: value('CODEX_ENABLED', 'false') === 'true',
      bin: value('CODEX_BIN', '/usr/local/bin/codex'),
      discussionModel: value('PAPER_DISCUSSION_MODEL', 'gpt-5.6-sol'),
      configDir: value('CODEX_BRIEFING_CONFIG_DIR', path.resolve('recap')),
      shortlistModel: value('CODEX_SHORTLIST_MODEL', 'gpt-5.6-luna'),
      editorModel: value('CODEX_EDITOR_MODEL', 'gpt-5.6-sol'),
    },
    openCode: {
      enabled: value('OPENCODE_ENABLED', 'false') === 'true',
      bin: value('OPENCODE_BIN', '/usr/local/bin/opencode'),
      configDir: value('OPENCODE_CONFIG_DIR', path.resolve('recap')),
      shortlistModel: value('OPENCODE_SHORTLIST_MODEL', 'openai/gpt-5.6-luna-fast'),
      editorModel: value('OPENCODE_EDITOR_MODEL', 'openai/gpt-5.6-terra'),
    },
  }
}
