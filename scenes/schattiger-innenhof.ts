import { Block, Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour, describeVariants } from './cache-tour/cache-tour'
import { exactWalk } from './cache-tour/walk'

const examples = [
  ['steppe', 7],
  ['steppe', 44],
  ['kronenfall', 6],
] as const

/** Follow the gallery paving without stepping into the pool. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Schattiger Innenhof', design: 'court-1',
    missing: 'Der schattige Innenhof fehlt auf dieser Insel.',
  })
  const outerZ = Number(p.configuration.get('Hoflänge'))
  const outerX = Number(p.configuration.get('Hofbreite'))
  const doorX = Number(p.configuration.get('TürX'))
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const salonZ = Number(p.configuration.get('SalonZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const rooms = Number(p.configuration.get('Räume'))
  const at = cellCentre(p)
  const sideDoors: { x: number; z: number }[] = []
  for (const x of [-3, 3]) {
    for (let z = -outerZ; z <= outerZ; z++) {
      if (p.writtenBlock(p.world(x, 2, z)) !== Block.Air) continue
      const lower = p.writtenBlock(p.world(x, 1, z))
      const gate = lower !== undefined && lower >= Block.OakGate && lower < Block.OakGate + 4
      const seat = p.writtenBlock(p.world(Math.sign(x) * (outerX - 1), 1, z)) === Block.WoodenSeat
      const store = x === doorX && z === doorZ
      if ((lower === Block.Air || gate) && (seat || store)) sideDoors.push({ x, z })
    }
  }
  const eye = overlook(terrain, at(0, 16, outerZ + 7), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed, { kammern: rooms }),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, exactWalk({ steps: 800, forward: .83, radius: .21 }))
      const entrance = entranceOf(p)
      const portal = at(0, 1, outerZ)
      const landing = at(0, 1, outerZ - 2)
      const arrived = tour.start(entrance) && tour.walk(portal) && tour.walk(landing) &&
        tour.walk(at(2, 1, outerZ - 2))
      let visited = 0
      let opened = false
      let found = false
      for (const sign of [1, -1] as const) {
        if (sign < 0 && (!tour.walk(at(2, 1, outerZ - 2)) || !tour.walk(landing) ||
          !tour.walk(at(-2, 1, outerZ - 2)))) continue
        for (const door of sideDoors.filter(entry => Math.sign(entry.x) === sign)) {
          const store = door.x === doorX && door.z === doorZ
          if (!tour.walk(at(sign * 2, 1, door.z))) continue
          if (store && sealed) opened = tour.openGate(door.x, 1, door.z)
          const inside = store
            ? tour.walk(at(standX, 1, standZ))
            : tour.walk(at(door.x + sign, 1, door.z))
          if (!inside) continue
          visited++
          if (store) found = tour.takeChest(Item.SilverIngot)
          tour.walk(at(sign * 2, 1, door.z))
        }
      }
      if (tour.walk(at(-2, 1, salonZ + 1)) && tour.walk(at(0, 1, salonZ + 1))) {
        if (doorX === 0 && sealed) opened = tour.openGate(0, 1, salonZ)
        const salon = doorX === 0 ? at(standX, 1, standZ) : at(0, 1, salonZ - 2)
        if (tour.walk(salon)) {
          visited++
          if (doorX === 0) found = tour.takeChest(Item.SilverIngot)
          tour.walk(at(0, 1, salonZ + 1))
        }
      }
      const back = arrived && tour.walk(at(-2, 1, salonZ + 1)) && tour.walk(at(-2, 1, outerZ - 2)) &&
        tour.walk(landing) && tour.walk(portal) && tour.walk(entrance)
      return {
        zugang: arrived, kammern: visited, torGeoeffnet: opened, fund: found,
        leuchtmoos: tour.glows(p.world(1, 1, 0)), rueckweg: back,
        varianten: describeVariants(p),
      }
    },
    views: [
      { name: 'hof', eye, target: at(0, 1, 0), time: 156, weather: 'clear' },
      { name: 'fund', eye: at(doorX === 0 ? 0 : doorX - Math.sign(doorX), doorX === 0 ? 2.2 : 2.4,
        doorX === 0 ? doorZ - 1 : doorZ),
        target: at(chestX, 1.6, chestZ), time: 172, weather: 'clear' },
    ],
  }
})
