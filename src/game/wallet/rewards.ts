import { achievementById, type Achievement } from '../achievements/catalog'

/** Taler paid for a global achievement of each tier: bronze, silver and gold. */
export const TIER_TALER = { 1: 10, 2: 35, 3: 120 } as const satisfies Record<Achievement['tier'], number>

/** Taler a server admin grants per click while testing the economy. */
export const ADMIN_TALER_GRANT = 100

/**
 * Taler paid for unlocking an achievement. Island achievements pay nothing because every new or reset island
 * offers them again, so paying them would let players farm Taler.
 */
export function achievementReward(entry: Achievement) {
  return entry.scope === 'global' ? TIER_TALER[entry.tier] : 0
}

/** Total reward for a set of achievement ids; unknown ids pay nothing. */
export function rewardFor(ids: Iterable<string>) {
  let total = 0
  for (const id of ids) {
    const entry = achievementById.get(id)
    if (entry) total += achievementReward(entry)
  }
  return total
}
