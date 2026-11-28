import type { Vec3 } from '../../world/grid'
import type { IslandPrefab } from '../../world/prefabs/island/island-prefab'
import type { Terrain } from '../../world/terrain'
import type { NpcSettlement, NpcSite, NpcSiteKind } from './npc-census'

const CAPITAL = 'Hauptort'
const MAX_OUTLYING = 3
const DOOR_DISTANCE = 2

/** Prefabs people live or work at, by design id. */
const prefabSites: Readonly<Record<string, NpcSiteKind>> = {
  'urban-brunnenplatz': 'square', 'urban-gartenhof': 'square', 'urban-markthalle': 'market', 'urban-gasthaus': 'inn',
  'urban-giebelbaeckerei': 'bakery', 'expedition-copper-bazaar': 'bazaar', 'expedition-terrace-villa': 'inn',
  'expedition-wayfarer-farm': 'farm', 'landmark-bauernhof': 'farm', 'stilt-house-8': 'pier', 'fjord-boatstead': 'pier',
  'expedition-storm-boatworks': 'pier',
}

function siteKind({ design }: IslandPrefab): NpcSiteKind | undefined {
  return prefabSites[design.id] ?? (design.site === 'urban' && design.family === 'town-housing' ? 'street' : undefined)
}

/** Where an NPC of a prefab waits: a little in front of its first door, or in the middle of an open place. */
function prefabAnchor(prefab: IslandPrefab): Vec3 {
  const door = prefab.accessPoints[0]
  if (!door) return [prefab.x + .5, prefab.y, prefab.z + .5]
  const [x, y, z] = door.at
  return [x + door.outward[0] * DOOR_DISTANCE + .5, y + 1, z + door.outward[1] * DOOR_DISTANCE + .5]
}

/**
 * The harbormaster's post beside the landing, the fisher's spot further out and the general store at the foot of the
 * dock, all clear of arriving players.
 */
function dockSettlement({ dock }: Terrain): NpcSettlement {
  const [x, y, z] = dock.position
  return { name: 'Bootssteg', budget: 3, sites: [{ kind: 'harbor', at: [x + 1.5, y, z - 7] }, { kind: 'pier', at: [x - 2, y, z - 6] },
    { kind: 'stall', at: [x - 2.5, y, z - 11] }] }
}

/** Town districts with their sites; the capital is the busiest. */
function townSettlements(terrain: Terrain, sites: readonly [IslandPrefab, NpcSite][]): NpcSettlement[] {
  return (terrain.urban?.districts ?? []).map(district => ({
    name: district.title, budget: district.title === CAPITAL ? 3 : 2,
    sites: sites.filter(([prefab]) => district.contains(prefab.x, prefab.z)).map(([, site]) => site),
  })).filter(settlement => settlement.sites.length)
}

/** Farms, markets and inns outside towns, closest to the dock first; each is a settlement of its own. */
function outlyingSettlements(terrain: Terrain, sites: readonly [IslandPrefab, NpcSite][]): NpcSettlement[] {
  const [dx, , dz] = terrain.dock.position
  return sites.filter(([prefab]) => !terrain.urban?.districtAt(prefab.x, prefab.z))
    .sort(([a], [b]) => Math.hypot(a.x - dx, a.z - dz) - Math.hypot(b.x - dx, b.z - dz))
    .slice(0, MAX_OUTLYING)
    .map(([prefab, site]) => ({ name: prefab.design.name, budget: site.kind === 'market' || site.kind === 'bazaar' ? 2 : 1, sites: [site] }))
}

/** Every settlement of a generated island, starting with the dock that every island has. */
export function npcSettlements(terrain: Terrain): NpcSettlement[] {
  const sites = terrain.prefabs.flatMap(prefab => {
    const kind = siteKind(prefab)
    return kind ? [[prefab, { kind, at: prefabAnchor(prefab) }] as [IslandPrefab, NpcSite]] : []
  })
  return [dockSettlement(terrain), ...townSettlements(terrain, sites), ...outlyingSettlements(terrain, sites)]
}
