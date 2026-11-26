import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Block, Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf } from './cache-tour/cache-site'
import { CacheTour, describeVariants } from './cache-tour/cache-tour'
import { exactWalk } from './cache-tour/walk'

const examples = [['klippen', 18], ['klippen', 14], ['klippen', 7]] as const

/** Follow the supported route without building, jumping or entering through another opening. */
export default defineScene(parameters => {
  const { island, site: p } = cacheSite(parameters, {
    examples, name: 'Kristallzeche', design: 'mine-8', width: 768,
    missing: 'Die Verlassene Kristallzeche fehlt auf dieser Insel.',
  })
  const mined = parameters.choice('erz', 'abbauen', ['abbauen', 'intakt']) === 'abbauen'
  const { width: w, length: l } = p
  const floor = -Number(p.configuration.get('Abstieg'))
  const first = 4 - l, heading = l - 4 + floor
  const side = p.configuration.get('Lagerseite') === 'Links' ? -1 : 1
  const gated = p.configuration.get('Lagerzugang') === 'Eisengitter'
  const at = cellCentre(p)
  const branches = [first, 0].flatMap(z => [-1, 1].filter(sign => p.writtenBlock(p.world(sign * 2, floor + 2, z)) === Block.Air)
    .map(sign => ({ sign, z })))
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: { zugang: true, kammern: Number(p.configuration.get('Kammern')), gitterGeoeffnet: gated, vorrat: true,
      erzGefunden: mined, leuchtmoos: true, rueckweg: true },
    build(scene) {
      const { world } = scene
      const tour = new CacheTour(scene, p, island.seed, exactWalk({ steps: 570, forward: .82, radius: .2 }))
      const { session, action } = tour
      const start = entranceOf(p)
      const route = tour.start(start) && tour.walk(at(0, floor + 1, heading - 1))
      let reached = 0, opened = false, stocked = false
      for (const { sign, z } of branches) {
        if (!tour.walk(at(0, floor + 1, z))) continue
        const stock = sign === side && z === first
        if (stock && gated) opened = tour.openGate(sign * 2, floor + 1, z)
        if (tour.walk(at(sign * (w - 2), floor + 1, z))) {
          reached++
          if (stock) {
            stocked = tour.takeChest(Item.Crystal)
            session.chest = null
          }
        }
        tour.walk(at(0, floor + 1, z))
      }
      const ore = p.world(0, floor + 2, -l)
      if (mined && tour.walk(at(0, floor + 1, 2 - l))) {
        session.inventory.add(Item.IronPick, 1)
        session.select(session.inventory.slots.findIndex(slot => slot?.id === Item.IronPick))
        tour.aim(ore, .48)
        for (let tick = 0; tick < 170 && world.read(...ore) === Block.Ore; tick++) {
          action.step({ mine: true, place: false, force: false }, SIMULATION_STEP, ore)
        }
      }
      const found = session.inventory.count(Item.Crystal) > 0 && world.read(...ore) === Block.Air
      const back = route && tour.walk(start)
      scene.advance(100)
      return { zugang: route, kammern: reached, gitterGeoeffnet: opened, vorrat: stocked,
        erzGefunden: found, leuchtmoos: tour.glows(p.world(1, floor + 1, 2 - l)), rueckweg: back,
        varianten: describeVariants(p) }
    },
    views: [
      { name: 'mundloch', eye: at(-10.6, 6.65, l + 11), target: at(0, 1.8, l - 2.3), time: 158, weather: 'clear' },
      { name: 'stollen', eye: at(-.22, floor + 2.2, heading - .1), target: at(0, floor + 1.65, first - 1.8),
        time: 189, weather: 'clear' },
      { name: 'kammer', eye: at(side * 3.05, floor + 2.65, first - .55), target: at(side * (w - 1), floor + 1.4, first),
        time: 189, weather: 'clear' },
      { name: 'ader', eye: at(.18, floor + 2.3, 2.75 - l), target: at(0, floor + 1.72, -l),
        time: 189, weather: 'clear' },
    ],
  }
})
