import { validIslandName } from '../src/world/sea-chart'
import type { RoomRecord } from '../src/multiplayer/protocol'
import { seedHash } from '../src/world/noise'

export { allocateIslandName, islandNameKey } from '../src/world/island-names'

const LEGACY_PREFIXES = ['Morgen', 'Bernstein', 'Wacholder', 'Farn', 'Sonnen', 'Kupfer', 'Silber', 'Wolken', 'Möwen', 'Kiefern']
const LEGACY_SUFFIXES = ['bucht', 'holm', 'klippen', 'ufer', 'riff', 'insel', 'kap', 'strand']

export function islandName({ island, seed, code }: Pick<RoomRecord, 'island' | 'seed' | 'code'>) {
  if (validIslandName(island)) return island.trim()
  if (seed !== code && validIslandName(seed)) return seed.trim()
  const hash = seedHash(code) >>> 0
  return LEGACY_PREFIXES[hash % LEGACY_PREFIXES.length] +
    LEGACY_SUFFIXES[Math.floor(hash / LEGACY_PREFIXES.length) % LEGACY_SUFFIXES.length]
}
