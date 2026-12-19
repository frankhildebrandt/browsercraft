import type { WorldBiome } from '../../world/biomes'
import { isMoonBiome } from '../../world/moon/biomes'
import { BlockLedger, readKinds } from './block-ledger'
import { isBlockKind, kindGroup } from './block-kinds'
import {
  achievementById, achievements, counters, isBlockMetric, type Achievement, type BlockMetric, type Counter, type Metric, type Scope,
} from './catalog'

export interface AchievementData {
  totals: Partial<Record<Counter, number>>
  seen: string[]
  earned: Record<string, number>
  /** Distinct block kinds the player has seen, ascending. */
  blocksSeen: number[]
  /** Distinct block kinds the player has mined in collect mode, ascending. */
  blocksMined: number[]
}
export interface MetroAchievements { stations: number; surface: boolean }
export interface AchievementView {
  global: AchievementData
  island?: AchievementData
  biome?: WorldBiome
  summitHeight?: number
  metro?: MetroAchievements
}
export interface Unlock { id: string; at: number }
const MAX_SEEN = 8192
const COUNTER_LIMIT = 1e9
const glideMetrics = new Set<Metric>(['longGlide', 'thermals', 'cloudGlide', 'ridgeGlide'])
const catalog = { global: achievements.filter(item => item.scope === 'global'), island: achievements.filter(item => item.scope === 'island') }
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

export function readAchievements(raw: unknown): AchievementData {
  if (!record(raw)) return { totals: {}, seen: [], earned: {}, blocksSeen: [], blocksMined: [] }
  const totals: AchievementData['totals'] = {}
  const earned: AchievementData['earned'] = {}
  if (record(raw.totals)) for (const key of counters) {
    const value = raw.totals[key]
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) totals[key] = Math.min(value, COUNTER_LIMIT)
  }
  if (record(raw.earned)) for (const [id, at] of Object.entries(raw.earned)) {
    if (achievementById.has(id) && typeof at === 'number' && Number.isSafeInteger(at) && at > 0 && at <= 8.64e15) earned[id] = at
  }
  const seen = Array.isArray(raw.seen) ? [...new Set(raw.seen.slice(0, MAX_SEEN)
    .filter((value): value is string => typeof value === 'string' && value.length > 0 && value.length <= 200))] : []
  return { totals, seen, earned, blocksSeen: readKinds(raw.blocksSeen), blocksMined: readKinds(raw.blocksMined) }
}

/** Count the recorded kinds of a block goal, restricted to its catalog section when it has one. */
function blockValue(kinds: readonly number[], group?: string) {
  return group === undefined ? kinds.length : kinds.filter(kind => kindGroup(kind) === group).length
}

export function achievementValue(data: AchievementData, entry: Achievement) {
  if (isBlockMetric(entry.metric)) return blockValue(data[entry.metric], entry.group)
  if (entry.site) return Number(data.seen.includes(`site:${entry.biome}:${entry.site}`))
  return entry.biome ? data.seen.filter(key => key.startsWith(`site:${entry.biome}:`)).length : data.totals[entry.metric] ?? 0
}

/** Tell whether a goal can be reached in this world; station goals need a metro, glides need air. */
export function achievementAvailable(entry: Achievement, biome?: WorldBiome, summitHeight = 0, metro?: MetroAchievements) {
  if (entry.scope === 'global') return true
  if (biome && isMoonBiome(biome) && glideMetrics.has(entry.metric)) return false
  if (entry.metric === 'metroStops') return entry.goal <= (metro?.stations ?? 0)
  if (entry.metric === 'metroSurface') return metro?.surface === true
  return (!entry.biome || entry.biome === biome) && (entry.metric !== 'summit' || entry.goal <= summitHeight)
}

export class AchievementProgress {
  private readonly data: AchievementData
  private readonly seen: Set<string>
  private readonly byBiome = new Map<string, number>()
  private readonly blocks: Record<BlockMetric, BlockLedger>
  private changed = false
  revision = 0

  constructor(raw?: unknown) {
    this.data = readAchievements(raw)
    this.seen = new Set(this.data.seen)
    for (const key of this.seen) this.index(key)
    this.blocks = { blocksSeen: new BlockLedger(this.data.blocksSeen), blocksMined: new BlockLedger(this.data.blocksMined) }
  }

  add(metric: Counter, amount: number) {
    if (amount <= 0 || !Number.isFinite(amount)) return
    this.max(metric, (this.data.totals[metric] ?? 0) + amount)
  }

  value(metric: Counter) { return this.data.totals[metric] ?? 0 }

  max(metric: Counter, amount: number) {
    if (!Number.isFinite(amount)) return
    const bounded = Math.min(amount, COUNTER_LIMIT)
    if (bounded <= (this.data.totals[metric] ?? 0)) return
    this.data.totals[metric] = bounded
    this.changed = true
    this.revision++
  }

  discover(key: string, metric: 'landmarks' | 'biomes' | 'caves' | 'metroStops') {
    if (this.seen.has(key) || this.seen.size >= MAX_SEEN) return
    this.seen.add(key)
    this.data.seen.push(key)
    this.index(key)
    this.add(metric, 1)
  }

  /** Record a seen or mined block kind and report whether it was new. */
  recordBlock(metric: BlockMetric, kind: number) {
    if (!isBlockKind(kind) || !this.blocks[metric].add(kind)) return false
    this.changed = true
    this.revision++
    return true
  }

  private index(key: string) {
    if (!key.startsWith('site:')) return
    const biome = key.split(':', 3)[1]
    this.byBiome.set(biome, (this.byBiome.get(biome) ?? 0) + 1)
  }

  check(scope: Scope, biome?: WorldBiome, now = Date.now(), summitHeight?: number, metro?: MetroAchievements): Unlock[] {
    if (!this.changed) return []
    this.changed = false
    const unlocked: Unlock[] = []
    for (const entry of catalog[scope]) {
      if (this.data.earned[entry.id] || !achievementAvailable(entry, biome, summitHeight, metro)) continue
      if (this.valueOf(entry) < entry.goal) continue
      this.data.earned[entry.id] = now
      unlocked.push({ id: entry.id, at: now })
    }
    return unlocked
  }

  private valueOf(entry: Achievement) {
    if (isBlockMetric(entry.metric)) return this.blocks[entry.metric].size(entry.group)
    if (entry.site) return Number(this.seen.has(`site:${entry.biome}:${entry.site}`))
    return (entry.biome ? this.byBiome.get(entry.biome) : this.data.totals[entry.metric]) ?? 0
  }

  snapshot(): AchievementData {
    const { totals, seen, earned, blocksSeen, blocksMined } = this.data
    return { totals: { ...totals }, seen: [...seen], earned: { ...earned }, blocksSeen: [...blocksSeen], blocksMined: [...blocksMined] }
  }
}
