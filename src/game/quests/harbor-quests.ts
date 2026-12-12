import type { IslandBiome } from '../../world/biomes'
import { Block, Item } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import { hashAt, seedHash } from '../../world/noise'
import { courseFrom, courseLabel } from '../../world/sea-chart'
import { species } from '../combat/bestiary'
import type { Wildlife } from '../combat/mob-camps'
import { islandDish } from '../food/provisions'
import type { NpcProfile } from '../npcs/npc-census'
import type { QuestPlace } from './quest-context'
import { deliveryReward, goodsLabel } from './quest-deliveries'
import type { QuestDefinition, QuestObjective } from './quest-types'

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Give bearings from a fixed point the player can return to, even when two landmarks share a name. */
function visit(place: QuestPlace, from: Vec3): QuestObjective {
  const at = place.entrance ?? place.at
  const bearing = courseLabel(courseFrom([at[0] - from[0], at[2] - from[2]]))
  const hint = `${Math.round(distance(at, from))} Blöcke vom Steg nach ${bearing}`
  return { kind: 'visit', place: `${place.name} (${hint})`, at, radius: 6 }
}

/** Follow-ups to the first harbor errand. The survey and the patrol unlock independently. */
export function harborQuests(seed: string, biome: IslandBiome, residents: readonly NpcProfile[], places: readonly QuestPlace[],
  giver: NpcProfile, wildlife?: Wildlife): QuestDefinition[] {
  const fisher = residents.find(npc => npc.role === 'fisher')
  const merchant = residents.find(npc => npc.role === 'merchant')
  if (!fisher || !merchant) return []
  const dish = islandDish(biome)
  const supplies = goodsLabel(dish.ingredient, dish.count)
  const random = seedHash(`${seed}:harbor-rounds`)
  const choose = <T>(pool: readonly T[], channel: number) => pool[Math.floor(hashAt(channel, 0, 0, random) * pool.length)]
  const departure = choose(['Die Frühfähre legt vor Sonnenaufgang ab.', 'Die Lotsen bleiben heute Nacht draußen.',
    'Die Netze sind voll. Die Boote fahren gleich noch einmal aus.'], 0)
  const quests: QuestDefinition[] = [{
    id: 'q400', after: `q${giver.id}`, giver: giver.id, title: 'Proviant für die Ausfahrt',
    offer: `${departure} Grüß ${fisher.name} von mir und bring mir eine Portion „${dish.name}“. Für das Rezept bekommst du ${supplies} bei ${merchant.name}.`,
    reminder: `Am Schmelzofen kannst du ${supplies} zu „${dish.name}“ verarbeiten. Hast du ${fisher.name} schon gegrüßt?`,
    message: 'Grüße vom Steg? Dann laufen wir also aus! Ich hole die anderen.',
    thanks: 'Die Körbe sind gepackt. Hier, für deinen eigenen Weg habe ich auch etwas zurückgelegt.',
    objectives: [{ kind: 'errand', npc: fisher.id, name: fisher.name }, { kind: 'deliver', item: dish.item, count: 1 }],
    reward: { taler: deliveryReward(dish.item, 1) + 8, items: [{ id: Block.Torch, count: 4 }], xp: 25 },
  }]

  const from = giver.anchor
  const near = places.map(place => ({ place, range: distance(place.entrance ?? place.at, from) }))
    .filter(({ range }) => range >= 24).sort((a, b) => a.range - b.range).slice(0, 5)
  if (near.length) {
    const first = choose(near, 1)
    const other = near.filter(({ place }) => place.name !== first.place.name &&
      distance(place.entrance ?? place.at, first.place.entrance ?? first.place.at) >= 24)
    const second = other.length ? choose(other, 2) : undefined
    const route = second ? `„${first.place.name}“ und „${second.place.name}“` : `„${first.place.name}“`
    quests.push({
      id: 'q401', after: 'q400', giver: giver.id, title: second ? 'Zwei Punkte auf der Seekarte' : 'Licht für den Rückweg',
      offer: second ? `Die alte Seekarte ist an der Falz gerissen. Schau bei ${route} nach, damit ich die beiden Hälften wieder ausrichten kann.`
        : `In der Dämmerung ist der Weg kaum zu sehen. Schau bei ${route} nach und bring mir vier Fackeln für die nächste Schicht.`,
      reminder: 'Die Entfernungen und Himmelsrichtungen gelten vom Bootssteg aus. Sieh dich am Eingang um.',
      thanks: 'Jetzt finden die Leute auch von Land aus zurück zum Boot. Nimm etwas Wegzehrung mit.',
      objectives: [visit(first.place, from), second ? visit(second.place, from) : { kind: 'deliver', item: Block.Torch, count: 4 }],
      reward: { taler: 20 + Math.round((first.range + (second?.range ?? 0)) / 9), items: [{ id: dish.item, count: 2 }], xp: 60 },
    })
  }

  const prey = wildlife?.common.filter(kind => species(kind).behaviour.temper !== 'passive')
  if (prey?.length) {
    const mob = choose(prey, 3)
    const { plural } = species(mob)
    const count = choose([2, 3, 4], 4)
    quests.push({
      id: 'q402', after: 'q400', giver: giver.id, title: 'Die vermisste Fracht',
      offer: `Der letzte Trupp hat die Ladung stehen lassen. Auf dem Weg waren ${plural}. Besiege ${count} und richte ${merchant.name} meine Grüße aus.`,
      reminder: `Halte im Hinterland nach ${plural} Ausschau. ${merchant.name} wartet am Steg auf Nachricht.`,
      message: 'Die Fracht? Ich leihe euch meinen Karren. Unter der Plane wird alles trocken bleiben.',
      thanks: 'Wir haben die Kisten geborgen. Dieser Kristall gehört dir.',
      objectives: [{ kind: 'slay', mob, name: `${count} ${plural}`, count }, { kind: 'errand', npc: merchant.id, name: merchant.name }],
      reward: { taler: 12 + 5 * count, items: [{ id: Item.Crystal, count: 1 }], xp: 25 * count },
    })
  }
  return quests
}
