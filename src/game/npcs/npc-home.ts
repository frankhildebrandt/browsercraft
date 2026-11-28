import type { BlockReader, Vec3 } from '../../world/grid'
import { hashAt, seedHash } from '../../world/noise'
import type { NpcProfile } from './npc-census'
import type { NpcWorkspot, PrefabWorkspot } from './npc-chores'
import { findStand } from './npc-ground'
import { npcRoles } from './npc-roles'
import { NpcWalker } from './npc-walker'

/** Columns around the walk area that must be loaded before a home stand is searched. */
const SEARCH_MARGIN = 6
/** How far from its planned spot a work stand may be found. */
const SPOT_REACH = 2
/** How many columns beyond its farthest work spot an NPC may step. */
const SPOT_MARGIN = 2

/** Loads the generated columns between two corners so NPC homes can be found and walked. */
export type ColumnLoader = (min: Vec3, max: Vec3) => void

const horizontal = (a: Vec3, b: Vec3) => Math.max(Math.abs(Math.floor(a[0]) - Math.floor(b[0])), Math.abs(Math.floor(a[2]) - Math.floor(b[2])))

/** Walk radius of an NPC: its role's stroll and enough room to reach every planned work spot from its anchor. */
export function walkRadius({ role, anchor, workspots }: NpcProfile) {
  return Math.max(npcRoles[role].radius, ...workspots.map(({ at }) => horizontal(anchor, at) + SPOT_MARGIN))
}

/** The stand of a planned work spot, if one is free near it. */
function resolveSpot(read: BlockReader, { chore, at, toward }: PrefabWorkspot): NpcWorkspot | undefined {
  const stand = findStand(read, at, SPOT_REACH, 2)
  return stand && { chore, stand, face: toward }
}

/**
 * The walker of an NPC at its home stand around the anchor, with the work spots it can stand on; undefined while no
 * home stand is free. Loads the columns of its walk area first. `islandSeed` makes the behaviour repeatable.
 */
export function settleNpc(profile: NpcProfile, islandSeed: string, read: BlockReader, load: ColumnLoader): NpcWalker | undefined {
  const radius = walkRadius(profile)
  const [x, y, z] = profile.anchor
  const reach = radius + SEARCH_MARGIN
  load([x - reach, y, z - reach], [x + reach, y, z + reach])
  const home = findStand(read, profile.anchor)
  if (!home) return
  const seed = seedHash(`${islandSeed}:npc:${profile.id}`)
  const workspots = profile.workspots.flatMap(spot => resolveSpot(read, spot) ?? [])
  return new NpcWalker(home, radius, seed, hashAt(profile.id, 1, 0, seed) * Math.PI * 2, workspots)
}
