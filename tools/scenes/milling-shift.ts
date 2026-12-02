import { craftRecipe, recipes } from '../../src/game/crafting'
import { InteractionSystem } from '../../src/game/interaction'
import { INVENTORY_SIZE } from '../../src/game/inventory'
import { Block as B, Item } from '../../src/world/block-ids'
import { PrefabVisit } from './prefab-visit'

/** Run one batch at each powered station, bring the goods back and leave the chosen sluices open for the camera. */
export class MillingShift extends PrefabVisit {
  override readonly input = new InteractionSystem(this.session, {
    changed() {}, notice() {}, fireChanged() {},
    useStation: cell => { this.session.station = cell },
    useChest: cell => { this.session.chest = cell },
  })

  work(power: string) {
    const { session, site } = this
    const at = (x: number, y: number, z: number) => session.world.read(...site.world(x, y, z))
    const entry = this.point(0, 2, 2), store = this.point(0, 2, -5)
    for (const stop of [...this.approach.slice(1), entry, store]) this.walk(stop)
    this.use(0, 2, -8)
    for (let i = 0; i < 2; i++) {
      if (!session.moveChest(INVENTORY_SIZE + i, i)) throw new Error('Das Probekorn ist nicht erreichbar.')
    }
    session.closeChest()
    this.walk(entry)
    const separate: boolean[] = []
    for (const x of [-5, 5]) {
      const axle = B.StrauberAxle + (site.rotation + (x > 0 ? 2 : 0)) % 4
      const other = B.StrauberAxle + (site.rotation + (x < 0 ? 2 : 0)) % 4
      const drive = (x < 0 ? B.MillRunner : B.BarleyStamp) + site.rotation % 2
      this.walk(this.point(Math.sign(x) * 2, 2, 2))
      this.use(x, 3, 2, .88)
      for (let tick = 0; tick < 30; tick++) session.world.water.advance(1 / 15)
      separate.push(at(x, 2, 5) === axle + 4 && at(x, 2, -3) === drive + 2 && at(-x, 2, 5) === other)
      this.walk(entry)
      this.walk(store)
      this.walk(this.point(x, 2, -5.8))
      this.use(x, 2, -3, .50)
      const id = x < 0 ? Item.WindgrainFlour : B.BarleyMeasure
      const recipe = recipes.find(r => r.result.id === id)!
      const reason = craftRecipe(session.inventory, recipe, 1, session.activeStation)
      if (reason) throw new Error(`${recipe.station} bei ${x}: ${reason}`)
      session.station = null
      this.walk(store)
      this.walk(entry)
      this.walk(this.point(Math.sign(x) * 2, 2, 2))
      this.use(x, 3, 2, .88)
      separate.push(at(x, 2, 5) === axle && at(x, 2, -3) === drive)
      this.walk(entry)
    }
    for (const x of [-5, 5]) {
      if (power === 'beide' || power === (x < 0 ? 'mehl' : 'gerste')) {
        this.walk(this.point(Math.sign(x) * 2, 2, 2))
        this.use(x, 3, 2, .88)
        this.walk(entry)
      }
    }
    for (const stop of [...this.approach].reverse()) this.walk(stop)
    const grinding = B.StrauberAxle + 4 + site.rotation, stamping = B.StrauberAxle + 4 + (site.rotation + 2) % 4
    return { getrennt: separate.every(Boolean), mahlrad: at(-5, 2, 5) === grinding, stampfrad: at(5, 2, 5) === stamping,
      mehl: session.inventory.count(Item.WindgrainFlour), gerstenmasse: session.inventory.count(B.BarleyMeasure) }
  }
}
