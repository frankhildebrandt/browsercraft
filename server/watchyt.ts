import { createHash } from 'node:crypto'

export interface WatchYTIdentity { account: string; name: string }
export const watchytAccountKey = (id: string) => createHash('sha256').update('watchyt:' + id).digest('hex')
export class WatchYTUnavailable extends Error {
  constructor() { super('Die WatchYT-Anmeldung ist gerade nicht erreichbar.') }
}

/** Forward only the session cookie issued by WatchYT. */
export function watchytCookie(header: string | undefined): string | undefined {
  const cookies = header?.split(';').map(value => value.trim())
    .filter(value => value.startsWith('watchyt_session='))
  if (cookies?.length === 1 && /^watchyt_session=[A-Za-z0-9_.-]{1,4096}$/.test(cookies[0])) return cookies[0]
}

export function watchytIdentity(value: unknown): WatchYTIdentity | undefined {
  if (typeof value !== 'object' || !value) return
  const session = value as { authenticated?: unknown; authType?: unknown; user?: { id?: unknown; displayName?: unknown; username?: unknown } }
  if (session.authenticated !== true || session.authType !== 'discord' || typeof session.user?.id !== 'string' ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(session.user.id)) return
  const name = [session.user.displayName, session.user.username]
    .map(candidate => typeof candidate === 'string' ? candidate.replace(/[\u0000-\u001f\u007f]/gu, '').trim().slice(0, 24) : '')
    .find(Boolean) || 'WatchYT-Spieler'
  return { account: watchytAccountKey(session.user.id), name }
}

export class WatchYTAccounts {
  private readonly session?: URL

  constructor(origin?: string) {
    if (!origin) return
    const url = new URL(origin)
    if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
      throw new Error('WATCHYT_URL muss eine HTTP- oder HTTPS-Origin sein.')
    }
    this.session = new URL('/api/auth/session', url)
  }

  get enabled() { return Boolean(this.session) }

  async identify(header: string | undefined): Promise<WatchYTIdentity | undefined> {
    const cookie = watchytCookie(header)
    if (!this.session || !cookie) return
    try {
      const response = await fetch(this.session, {
        headers: { cookie }, redirect: 'error', signal: AbortSignal.timeout(2500),
      })
      if (response.status === 401 || response.status === 403) return
      if (response.ok) return watchytIdentity(await response.json())
    } catch { /* Keep authentication errors free of credentials and internal addresses. */ }
    throw new WatchYTUnavailable()
  }
}
