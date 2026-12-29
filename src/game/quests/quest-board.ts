import { biomeLore } from '../npcs/lore/biomes'
import { loreQuests } from './lore-quests'
import type { IslandBiome } from '../../world/biomes'
import { hashAt, seedHash } from '../../world/noise'
import type { Terrain } from '../../world/terrain'
import { isCrew } from '../npcs/crew-roles'
import type { NpcProfile } from '../npcs/npc-census'
import type { NpcRole } from '../npcs/npc-roles'
import type { QuestContext, QuestDraft, QuestPlace } from './quest-context'
import { deliveryQuest } from './quest-deliveries'
import { errandQuest, visitQuest } from './quest-journeys'
import { huntQuests } from './quest-hunts'
import { harborQuests } from './harbor-quests'
import type { Wildlife } from '../combat/mob-camps'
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
    .map(({ design, x, y, z, accessPoints }) => ({ name: design.name, at: [x + .5, y, z + .5], entrance: accessPoints[0]?.at }))
}

export function lorePlaces(terrain: Terrain): QuestPlace[] {
  const required = new Set(biomeLore[terrain.biome].quests.map(entry => entry.prefab))
  return terrain.prefabs.filter(({ design }) => required.has(design.id)).map(prefab => {
    const { design, x, y, z } = prefab
    return { name: design.name, prefab: design.id, stories: design.lore.stories,
      at: prefab.accessPoints[0]?.at ?? [x + .5, y, z + .5] }
  })
}

/**
 * Resident errands are drawn from the island seed, with additional lore quests at placed sites. A resident's role decides whether it
 * asks for goods, sends players to a sight or asks them to pass on a word; it falls back to the next kind when the
 * island offers nothing for the first. With the `wildlife` around each resident, they also hand out hunts and bounties.
 * A ship's company stays out of it: it neither hands out errands nor receives any.
 */
export function planQuests(seed: string, biome: IslandBiome, residents: readonly NpcProfile[], places: readonly QuestPlace[],
  storyPlaces: readonly QuestPlace[] = places, wildlife?: (resident: NpcProfile) => Wildlife): QuestDefinition[] {
  const islandSeed = seedHash(`${seed}:quests`)
  const islanders = residents.filter(resident => !isCrew(resident.role))
  const regular = islanders.flatMap<QuestDefinition>(giver => {
    let draws = 0
    const draw = () => hashAt(draws++, giver.id, 6151, islandSeed)
    if (giver.role !== 'harbormaster' && draw() >= QUEST_SHARE) return []
    const context: QuestContext = { giver, residents: islanders, places, biome, draw }
    for (const template of wanderers[giver.role] ?? traders) {
      const draft = template(context)
      if (draft) return [{ id: `q${giver.id}`, giver: giver.id, ...draft }]
    }
    return []
  })
  const chronicler = residents.find(resident => resident.role === 'harbormaster')
  const dockWildlife = chronicler && wildlife?.(chronicler)
  const hunts = wildlife ? huntQuests(seed, residents, npc => npc === chronicler && dockWildlife ? dockWildlife : wildlife(npc)) : []
  if (!chronicler) return [...regular, ...hunts]
  return [...regular, ...loreQuests(biomeLore[biome], storyPlaces, chronicler.id), ...hunts,
    ...harborQuests(seed, biome, residents, places, chronicler, dockWildlife)]
}
