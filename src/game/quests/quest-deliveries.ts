import { itemInfo } from '../../items/catalog'
import { biomes } from '../../world/biomes'
import type { IslandBiome } from '../../world/biomes'
import { Block, Item } from '../../world/block-ids'
import { foodForBiome } from '../../world/foods'
import type { NpcRole } from '../npcs/npc-roles'
import { itemValue } from '../trade/item-value'
import type { QuestContext, QuestDraft } from './quest-context'

/** How much more than the goods are worth a delivery pays, so running errands beats selling. */
const DELIVERY_BONUS = 1.6
const MIN_DELIVERY_REWARD = 8

interface Wish {
  readonly title: string
  /** Why the giver wants the goods; `{goods}` names them with their count. */
  readonly reason: string
  readonly thanks: string
  readonly goods: (biome: IslandBiome) => { readonly item: number; readonly count: number } | undefined
}

const localFood = (count: number) => (biome: IslandBiome) => {
  const food = foodForBiome.get(biome)
  return food && { item: food.item, count }
}
const fixed = (item: number, count: number) => () => ({ item, count })
const islandFill = (count: number) => (biome: IslandBiome) =>
  ({ item: biome === 'temperate' ? Block.Stone : biomes[biome].terrain[1], count })

/** What NPCs of a role ask a player to bring them. */
const wishes: Partial<Readonly<Record<NpcRole, Wish>>> = {
  innkeeper: { title: 'Vorrat für die Gaststube', reason: 'Die Gäste essen mir die Vorratskammer leer. Bringst du mir {goods}?',
    thanks: 'Gerettet! Heute Abend wird keiner hungrig ins Bett gehen.', goods: localFood(8) },
  baker: { title: 'Zutaten für den Ofen', reason: 'Für mein Inselgebäck fehlen mir noch {goods}. Hilfst du mir aus?',
    thanks: 'Wunderbar, das reicht für ein ganzes Blech!', goods: localFood(6) },
  farmer: { title: 'Saat für das nächste Jahr', reason: 'Der letzte Sturm hat mir die Ernte verhagelt. Mit {goods} kann ich neu anfangen.',
    thanks: 'Danke dir. Im nächsten Sommer stehen die Felder wieder voll.', goods: localFood(10) },
  gardener: { title: 'Ableger für die Beete', reason: 'Meine Beete brauchen frische Pflanzen. Bring mir {goods}, dann zeige ich dir meine Kniffe.',
    thanks: 'Die setze ich gleich in die Erde. Schau in ein paar Tagen wieder vorbei!', goods: localFood(6) },
  grocer: { title: 'Ware für den Markt', reason: 'Mein Stand ist fast leer. Wenn du mir {goods} bringst, zahle ich mehr als üblich.',
    thanks: 'Damit ist der Stand wieder voll. Hier, dein Lohn.', goods: localFood(10) },
  fisher: { title: 'Köder für den Fang', reason: 'Die Fische beißen nur, wenn der Köder stimmt. {goods} wären genau richtig.',
    thanks: 'Damit fange ich morgen den Fisch meines Lebens!', goods: localFood(5) },
  potter: { title: 'Brennstoff für den Ofen', reason: 'Mein Ofen braucht Glut, die ganze Nacht lang. Bringst du mir {goods}?',
    thanks: 'Jetzt kann ich endlich die große Fuhre Krüge brennen.', goods: fixed(Block.Coal, 4) },
  miner: { title: 'Licht für den Stollen', reason: 'Im neuen Stollen ist es stockfinster. Mit {goods} kann ich weitergraben.',
    thanks: 'Glück auf! Jetzt sehe ich wieder, wo ich hinschlage.', goods: fixed(Block.Torch, 8) },
  merchant: { title: 'Nachschub für den Laden', reason: 'Die Leute kaufen mir die Kohle aus den Regalen. Bring mir {goods}, ich zahle gut.',
    thanks: 'Ausgezeichnet. Mit dir mache ich gern Geschäfte.', goods: fixed(Block.Coal, 6) },
  builder: { title: 'Steine für die Baustelle', reason: 'Für die neue Mauer fehlt mir Material. Bringst du mir {goods}?',
    thanks: 'Damit steht die Mauer bis zum Abend.', goods: islandFill(16) },
  forester: { title: 'Stangen für den Wildzaun', reason: 'Das Wild frisst mir die Setzlinge ab. Für einen Zaun brauche ich {goods}.',
    thanks: 'Danke! Jetzt haben die jungen Bäume eine Chance.', goods: fixed(Item.Rod, 12) },
  curio: { title: 'Ein glitzernder Fund', reason: 'Ein Sammler fragt nach Kristallen. Findest du mir {goods}?',
    thanks: 'Wie das funkelt! Der Sammler wird begeistert sein.', goods: fixed(Item.Crystal, 1) },
}

/** German count and name of goods, as in „8 × Fackel“. */
export const goodsLabel = (item: number, count: number) => `${count} × ${itemInfo(item)?.name ?? 'Ware'}`

/** Taler a delivery of `count` of `item` pays. */
export const deliveryReward = (item: number, count: number) =>
  Math.max(MIN_DELIVERY_REWARD, Math.ceil((itemValue(item) ?? 1) * count * DELIVERY_BONUS))

/** A quest of the giver's role asking for goods, or undefined for roles without wishes or goods missing on the island. */
export function deliveryQuest({ giver, biome }: QuestContext): QuestDraft | undefined {
  const wish = wishes[giver.role]
  const goods = wish?.goods(biome)
  if (!wish || !goods || !itemInfo(goods.item)) return
  const label = goodsLabel(goods.item, goods.count)
  return {
    title: wish.title, offer: wish.reason.replace('{goods}', label), thanks: wish.thanks,
    reminder: `Hast du die ${label} schon beisammen? Ich warte hier.`,
    objectives: [{ kind: 'deliver', ...goods }],
    reward: { taler: deliveryReward(goods.item, goods.count), items: [] },
  }
}
