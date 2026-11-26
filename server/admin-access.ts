import { watchytAccountKey } from './watchyt'

type AdminEnvironment = Partial<Record<'WUERFELWILD_ADMIN_DISCORD_IDS' | 'WUERFELWILD_EVERYONE_ADMIN' | 'WUERFELWILD_WATCHYT_ONLY', string>>

/** Read an optional 0/1 switch from the environment. */
function enabled(name: string, value: string | undefined) {
  const setting = value ?? '0'
  if (setting !== '0' && setting !== '1') throw new Error(`${name} erwartet 0 oder 1.`)
  return setting === '1'
}

/**
 * Decide who holds fixed admin rights on every island: the Discord accounts listed in
 * `WUERFELWILD_ADMIN_DISCORD_IDS` once verified, or every player when a local installation sets
 * `WUERFELWILD_EVERYONE_ADMIN=1`. The latter is refused in the WatchYT-only production mode.
 */
export function islandAdmins(env: AdminEnvironment) {
  const everyone = enabled('WUERFELWILD_EVERYONE_ADMIN', env.WUERFELWILD_EVERYONE_ADMIN)
  if (everyone && env.WUERFELWILD_WATCHYT_ONLY === '1') {
    throw new Error('WUERFELWILD_EVERYONE_ADMIN=1 ist nur ohne WatchYT-only-Betrieb erlaubt.')
  }
  const listed = new Set((env.WUERFELWILD_ADMIN_DISCORD_IDS ?? '').split(',')
    .map(id => id.trim()).filter(Boolean).map(watchytAccountKey))
  return (account: string, verified = true) => everyone || verified && listed.has(account)
}
