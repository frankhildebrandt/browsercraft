import { validIslandName } from '../src/multiplayer/protocol'
import type { RoomRecord } from '../src/multiplayer/protocol'
import { seedHash } from '../src/world/noise'

const PREFIXES = ['Morgen', 'Bernstein', 'Wacholder', 'Farn', 'Sonnen', 'Kupfer', 'Silber', 'Wolken', 'Möwen', 'Kiefern']
const SUFFIXES = ['bucht', 'holm', 'klippen', 'ufer', 'riff', 'insel', 'kap', 'strand']

export function islandName({ island, seed, code }: Pick<RoomRecord, 'island' | 'seed' | 'code'>) {
  if (validIslandName(island)) return island.trim()
  if (seed !== code && validIslandName(seed)) return seed.trim()
  const hash = seedHash(code) >>> 0
  return PREFIXES[hash % PREFIXES.length] + SUFFIXES[Math.floor(hash / PREFIXES.length) % SUFFIXES.length]
}
