import type { IslandBiome } from '../../world/biomes'
import { hashAt, seedHash } from '../../world/noise'
import type { Terrain } from '../../world/terrain'
import type { NpcProfile } from '../npcs/npc-census'
import type { NpcRole } from '../npcs/npc-roles'
import type { QuestContext, QuestDraft, QuestPlace } from './quest-context'
import { deliveryQuest } from './quest-deliveries'
import { errandQuest, visitQuest } from './quest-journeys'
import type { QuestDefinition } from './quest-types'

/** Share of residents who have a task for players; the harbormaster always has one, so every island starts with one. */
const QUEST_SHARE = .7

type Template = (context: QuestContext) => QuestDraft | undefined

/** Roles that send players exploring rather than fetching goods; everyone else asks for goods first. */
const wanderers: Partial<Readonly<Record<NpcRole, readonly Template[]>>> = {
  harbormaster: [visitQuest, errandQuest],
  warden: [visitQuest, errandQuest],
  stargazer: [visitQuest, errandQuest],
  villager: [errandQuest, visitQuest],
}
const traders: readonly Template[] = [deliveryQuest, errandQuest]

/** Sights of the island a quest can lead to: its landmarks above ground. */
export function questPlaces(terrain: Terrain): QuestPlace[] {
  return terrain.prefabs.filter(({ design }) => design.landmark && !design.underground)
    .map(({ design, x, y, z }) => ({ name: design.name, at: [x + .5, y, z + .5] }))
}

/**
 * The quests of an island: at most one per resident, drawn from the island seed. A resident's role decides whether it
 * asks for goods, sends players to a sight or asks them to pass on a word; it falls back to the next kind when the
 * island offers nothing for the first.
 */
export function planQuests(seed: string, biome: IslandBiome, residents: readonly NpcProfile[], places: readonly QuestPlace[]): QuestDefinition[] {
  const islandSeed = seedHash(`${seed}:quests`)
  return residents.flatMap(giver => {
    let draws = 0
    const draw = () => hashAt(draws++, giver.id, 6151, islandSeed)
    if (giver.role !== 'harbormaster' && draw() >= QUEST_SHARE) return []
    const context: QuestContext = { giver, residents, places, biome, draw }
    for (const template of wanderers[giver.role] ?? traders) {
      const draft = template(context)
      if (draft) return [{ id: `q${giver.id}`, giver: giver.id, ...draft }]
    }
    return []
  })
}
