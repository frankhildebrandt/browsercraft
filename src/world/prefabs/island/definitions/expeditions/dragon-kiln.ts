import { Item } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import type { PrefabBuilder } from '../../prefab-builder'
import { kilnBody, type KilnBrick } from '../../parts/dragon-kiln/chambers'
import { planBays, terraceLevel } from '../../parts/dragon-kiln/plan'
import { stokingShelter, type Covering } from '../../parts/dragon-kiln/shelter'
import { potteryTerrace } from '../../parts/dragon-kiln/terrace'
import { sherdHeap, stokeYard } from '../../parts/dragon-kiln/yard'

interface KilnSite {
  readonly brick: KilnBrick
  readonly covering: Covering
  readonly chambers: number
  readonly roll: (x: number, z: number) => number
}

/** The whole pottery, drawn from the level of its upper terrace and stepping down towards local -z. */
function pottery(p: PrefabBuilder, { brick, covering, chambers, roll }: KilnSite) {
  const bays = planBays(p, chambers)
  const head = bays[bays.length - 1]
  stokeYard(p, { head })
  sherdHeap(p, { head, roll })
  potteryTerrace(p, { covering })
  stokingShelter(p, { bays, covering })
  kilnBody(p, { bays, brick, loot: [
    { id: Item.Emerald, count: 1 }, { id: Item.IronIngot, count: 2 }, { id: Item.Glass, count: 2 },
    { id: p.palette.food.item, count: 4 },
  ] })
}

export default definePrefab({
  id: 'expedition-dragon-kiln', name: 'Stufenofen der grünen Schüsseln', family: 'dragon-kiln', site: 'mountain',
  landmark: true, residents: ['potter', 'villager'], trimOffset: 0,
  profile: { width: 12, length: 18, height: 14, groundProbeReach: 18, maxGroundRelief: 14, faceUphill: true, requiresAccess: true },
  lore: { stories: [
    'Einmal im Jahr brennt das Tal für jedes Kind eine grüne Schüssel. In den Boden ritzt die Töpferin keinen Namen, sondern ein Kartoffelauge. Wer seine Schüssel zerbricht, isst bis zum nächsten Brand aus dem Topfdeckel.',
    'Der Ofen liegt am Hang wie eine Treppe mit Dach. Unten wird geschürt, oben zieht der Rauch ab, dazwischen liegt Kammer über Kammer. Die Töpferin sagt, die Schüsseln aus der obersten seien die besten, weil das Feuer dort schon müde ankommt.',
    'Neben den unteren Kammern liegt die Scherbenhalde. Sie ist grüner als jede Wiese im Tal. Steinsucher von auswärts haben dort schon gegraben und sind mit vollen Taschen und langen Gesichtern abgezogen.',
  ] },
}, p => {
  const brick = p.appearance<KilnBrick>('Ofenstein', ['Ziegel', 'Honigklinker', 'Roter Verband'])
  const chambers = p.appearance('Kammern', [4, 5])
  const covering = p.appearance<Covering>('Schutzdach', ['Lärchenschindeln', 'Schiefer'])
  p.place(pottery, [0, terraceLevel(p), 0], { brick, covering, chambers, roll: (x, z) => p.roll(40, x, z) })
})
