import { dockLore } from './lore/dock'
import type { Vec3 } from '../../world/grid'
import type { IslandPrefab } from '../../world/prefabs/island/island-prefab'
import type { Terrain } from '../../world/terrain'
import type { PrefabWorkspot } from './npc-chores'
import type { NpcSettlement, NpcSite } from './npc-census'
import { npcRoles } from './npc-roles'
import type { NpcRole } from './npc-roles'

const CAPITAL = 'Hauptort'
const CAPITAL_BUDGET = 10
const DISTRICT_BUDGET = 6
const DOOR_DISTANCE = 2

interface Inhabited { readonly prefab: IslandPrefab; readonly sites: readonly NpcSite[] }

/** Where an NPC of a prefab waits: a little in front of its first door, or in the middle of an open place. */
function prefabAnchor(prefab: IslandPrefab): Vec3 {
  const door = prefab.accessPoints[0]
  if (!door) return [prefab.x + .5, prefab.y, prefab.z + .5]
  const [x, y, z] = door.at
  return [x + door.outward[0] * DOOR_DISTANCE + .5, y + 1, z + door.outward[1] * DOOR_DISTANCE + .5]
}

/** Work spots of the prefab the role works at; without one the NPC tends its first chore at its anchor facing the prefab. */
function roleSpots(prefab: IslandPrefab, role: NpcRole, anchor: Vec3): PrefabWorkspot[] {
  const { chores } = npcRoles[role]
  const spots = prefab.workspots.filter(spot => chores.includes(spot.chore))
  return spots.length ? spots : [{ chore: chores[0], at: anchor, toward: [prefab.x + .5, anchor[1] + 1, prefab.z + .5] }]
}

const rumors = [
  'Unter unserem Teppich zieht es im Winter. Seltsam, oder? Da drunter ist doch nur Erde.',
  'Falls es mal brenzlig wird: Nicht jeder Teppich hier liegt nur zum Schönsein da.',
  'Mein Großvater sagte immer, die hohle Wand sei die beste Tür im Haus.',
]

/** One site per resident of a prefab; housemates wait side by side. */
function residentSites(prefab: IslandPrefab, hiding: boolean): NpcSite[] {
  const [x, y, z] = prefabAnchor(prefab)
  const { stories } = prefab.design.lore
  const placeLore = hiding ? [...rumors, ...stories] : stories
  return (prefab.design.residents ?? []).map((role, index) => {
    const at: Vec3 = [x + index * 2, y, z + index]
    return { role, at, placeLore, workspots: roleSpots(prefab, role, at) }
  })
}

/**
 * The residents who keep a fixed place in a prefab, such as the company of a ship, as a settlement of its own: each
 * works at its post, and all of them are there whatever town lies around.
 */
function postedSettlements({ prefabs }: Terrain): NpcSettlement[] {
  return prefabs.filter(prefab => prefab.posts.length).map(prefab => ({
    name: prefab.design.name, budget: prefab.posts.length, placeLore: prefab.design.lore.stories,
    sites: prefab.posts.map(({ role, at, toward }) => ({ role, at, workspots: [{ chore: npcRoles[role].chores[0], at, toward }] })),
  }))
}

/**
 * The harbormaster's post on the landing looking out to sea, the fisher's spot further out at the rail and the general
 * store at the foot of the dock, all clear of arriving players.
 */
function dockSettlement({ dock }: Terrain): NpcSettlement {
  const [x, y, z] = dock.position
  const harbor: Vec3 = [x + 1.5, y, z - 7], pier: Vec3 = [x - 2, y, z - 6], stall: Vec3 = [x - 2.5, y, z - 11]
  return { name: 'Bootssteg', budget: 3, placeLore: dockLore, sites: [
    { role: 'harbormaster', at: harbor, workspots: [{ chore: 'watch', at: harbor, toward: [x + 1.5, y + 1, z + 12] }] },
    { role: 'fisher', at: pier, workspots: [{ chore: 'fish', at: pier, toward: [x - 8, y, z - 6] }] },
    { role: 'merchant', at: stall, workspots: [{ chore: 'stock', at: stall, toward: [x - 5, y + 1, z - 11] }] },
  ] }
}

/** Town districts with the residents of their prefabs; the capital is the busiest. */
function townSettlements(terrain: Terrain, inhabited: readonly Inhabited[]): NpcSettlement[] {
  return (terrain.urban?.districts ?? []).map(district => ({
    name: district.title, budget: district.title === CAPITAL ? CAPITAL_BUDGET : DISTRICT_BUDGET,
    sites: inhabited.filter(({ prefab }) => district.contains(prefab.x, prefab.z)).flatMap(({ sites }) => sites),
  })).filter(settlement => settlement.sites.length)
}

/** Inhabited prefabs outside towns, closest to the dock first; each is a settlement of its own. */
function outlyingSettlements(terrain: Terrain, inhabited: readonly Inhabited[]): NpcSettlement[] {
  const [dx, , dz] = terrain.dock.position
  return inhabited.filter(({ prefab }) => !terrain.urban?.districtAt(prefab.x, prefab.z))
    .sort(({ prefab: a }, { prefab: b }) => Math.hypot(a.x - dx, a.z - dz) - Math.hypot(b.x - dx, b.z - dz))
    .map(({ prefab, sites }) => ({ name: prefab.design.name, budget: sites.length, sites }))
}

/** Every settlement of a generated island, starting with the dock that every island has and the posted companies. */
export function npcSettlements(terrain: Terrain): NpcSettlement[] {
  if (terrain.moon) return []
  const hiding = new Set(terrain.secretPassages.flatMap(({ houses }) => houses))
  const inhabited = terrain.prefabs.flatMap(prefab => {
    const sites = residentSites(prefab, hiding.has(prefab))
    return sites.length ? [{ prefab, sites }] : []
  })
  return [dockSettlement(terrain), ...postedSettlements(terrain), ...townSettlements(terrain, inhabited),
    ...outlyingSettlements(terrain, inhabited)]
}
