import type { CustomAvatar } from '../../characters/appearance'
import { decodeAppearance } from '../../characters/appearance'
import type { IslandBiome } from '../../world/biomes'
import type { Vec3 } from '../../world/grid'
import { hashAt, seedHash } from '../../world/noise'
import { npcAvatar } from './npc-appearance'
import { npcName } from './npc-names'
import type { NpcRole } from './npc-roles'

/** Kind of place an NPC lives at; it decides the NPC's role. */
export type NpcSiteKind = 'harbor' | 'pier' | 'stall' | 'square' | 'market' | 'bazaar' | 'inn' | 'bakery' | 'street' | 'farm'
export interface NpcSite { readonly kind: NpcSiteKind; readonly at: Vec3 }
/** A place with people: its sites share a budget of NPCs. */
export interface NpcSettlement { readonly name: string; readonly budget: number; readonly sites: readonly NpcSite[] }

/** Generated identity of one NPC; `anchor` is the rough spot its home stand is searched around. */
export interface NpcProfile {
  readonly id: number
  readonly name: string
  readonly role: NpcRole
  readonly avatar: CustomAvatar
  readonly site: NpcSiteKind
  readonly anchor: Vec3
}

export const MAX_NPCS = 14

/** Site kinds in the order a settlement fills them; earlier kinds are livelier places. */
const sitePriority: readonly NpcSiteKind[] = ['harbor', 'pier', 'stall', 'square', 'market', 'bazaar', 'inn', 'bakery', 'farm', 'street']

/** The roles of NPCs living at a site of `kind`; sites with several take turns, starting at a seeded one. */
export const siteRoles: Readonly<Record<NpcSiteKind, readonly NpcRole[]>> = {
  harbor: ['harbormaster'], pier: ['fisher'], stall: ['merchant'], square: ['villager'], market: ['grocer', 'builder'],
  bazaar: ['curio'], inn: ['innkeeper'], bakery: ['baker'], street: ['villager'], farm: ['farmer'],
}

/** Sites with one of each kind first, livelier kinds before quieter ones, so a town fills its square, market and inn. */
function varied(sites: readonly NpcSite[]): NpcSite[] {
  const seen = new Map<NpcSiteKind, number>()
  const ranked = sites.map(site => {
    const rank = seen.get(site.kind) ?? 0
    seen.set(site.kind, rank + 1)
    return { site, rank, priority: sitePriority.indexOf(site.kind) }
  })
  return ranked.sort((a, b) => a.rank - b.rank || a.priority - b.priority).map(({ site }) => site)
}

/** Sites of a settlement in the order its budget fills them, cycling when there are fewer sites than NPCs. */
function seats({ budget, sites }: NpcSettlement): NpcSite[] {
  const ordered = varied(sites)
  return Array.from({ length: ordered.length ? budget : 0 }, (_, index) => {
    const site = ordered[index % ordered.length]
    const round = Math.floor(index / ordered.length)
    return round ? { ...site, at: [site.at[0] + round * 2, site.at[1], site.at[2] + round] } : site
  })
}

/** Deterministic random numbers in [0, 1) for the NPC with `id` on the island with `seed`. */
function sequence(seed: number, id: number) {
  let draw = 0
  return () => hashAt(draw++, id, 4111, seed)
}

/** Hands out the roles of each site kind in turn, so neighbouring market stalls sell different goods. */
function roleTurns(islandSeed: number) {
  const turns = new Map<NpcSiteKind, number>()
  return (kind: NpcSiteKind) => {
    const roles = siteRoles[kind]
    const turn = turns.get(kind) ?? Math.floor(hashAt(sitePriority.indexOf(kind), 7, 4111, islandSeed) * roles.length)
    turns.set(kind, turn + 1)
    return roles[turn % roles.length]
  }
}

/** Decide who lives on an island: one NPC per seat of each settlement, in order, up to {@link MAX_NPCS}. */
export function planNpcs(seed: string, biome: IslandBiome, settlements: readonly NpcSettlement[]): NpcProfile[] {
  const islandSeed = seedHash(`${seed}:npcs`)
  const taken = new Set<string>()
  const roleFor = roleTurns(islandSeed)
  return settlements.flatMap(seats).slice(0, MAX_NPCS).map((site, id) => {
    const random = sequence(islandSeed, id)
    const role = roleFor(site.kind)
    const avatar = npcAvatar(role, biome, random)
    const name = npcName(random(), decodeAppearance(avatar)!.features.presentation, taken)
    taken.add(name)
    return { id, name, role, avatar, site: site.kind, anchor: site.at }
  })
}
