import type { CustomAvatar } from '../../characters/appearance'
import { decodeAppearance } from '../../characters/appearance'
import type { IslandBiome } from '../../world/biomes'
import type { Vec3 } from '../../world/grid'
import { hashAt, seedHash } from '../../world/noise'
import type { PrefabWorkspot } from './npc-chores'
import { npcAvatar } from './npc-appearance'
import { npcName } from './npc-names'
import type { NpcRole } from './npc-roles'

/** A place one NPC lives at: its role, the rough spot its home stand is searched around and where it works. */
export interface NpcSite { readonly placeLore?: readonly string[]; readonly role: NpcRole; readonly at: Vec3; readonly workspots: readonly PrefabWorkspot[] }
/** A place with people: its sites share a budget of NPCs. */
export interface NpcSettlement { readonly placeLore?: readonly string[]; readonly name: string; readonly budget: number; readonly sites: readonly NpcSite[] }

/** Generated identity of one NPC; `anchor` is the rough spot its home stand is searched around. */
export interface NpcProfile {
  readonly placeLore?: readonly string[]
  readonly id: number
  readonly name: string
  readonly role: NpcRole
  readonly avatar: CustomAvatar
  readonly anchor: Vec3
  readonly workspots: readonly PrefabWorkspot[]
}

export const MAX_NPCS = 64

/** Roles in the order a settlement fills its budget; earlier roles make livelier places. */
const rolePriority: readonly NpcRole[] = ['harbormaster', 'fisher', 'merchant', 'grocer', 'builder', 'curio', 'innkeeper', 'baker',
  'farmer', 'potter', 'gardener', 'forester', 'miner', 'warden', 'stargazer', 'villager']

/** Sites with one of each role first, livelier roles before quieter ones, so a town fills its market and inn first. */
function varied(sites: readonly NpcSite[]): NpcSite[] {
  const seen = new Map<NpcRole, number>()
  const ranked = sites.map(site => {
    const rank = seen.get(site.role) ?? 0
    seen.set(site.role, rank + 1)
    return { site, rank, priority: rolePriority.indexOf(site.role) }
  })
  return ranked.sort((a, b) => a.rank - b.rank || a.priority - b.priority).map(({ site }) => site)
}

/** Deterministic random numbers in [0, 1) for the NPC with `id` on the island with `seed`. */
function sequence(seed: number, id: number) {
  let draw = 0
  return () => hashAt(draw++, id, 4111, seed)
}

/** Decide who lives on an island: the liveliest sites of each settlement within its budget, up to {@link MAX_NPCS}. */
export function planNpcs(seed: string, biome: IslandBiome, settlements: readonly NpcSettlement[]): NpcProfile[] {
  const islandSeed = seedHash(`${seed}:npcs`)
  const taken = new Set<string>()
  return settlements.flatMap(settlement => varied(settlement.sites).slice(0, settlement.budget)
    .map(site => ({ ...site, placeLore: site.placeLore ?? settlement.placeLore }))).slice(0, MAX_NPCS)
    .map(({ role, at, workspots, placeLore }, id) => {
      const random = sequence(islandSeed, id)
      const avatar = npcAvatar(role, biome, random)
      const name = npcName(random(), decodeAppearance(avatar)!.features.presentation, taken)
      taken.add(name)
      return { id, name, role, avatar, placeLore, anchor: at, workspots }
    })
}
