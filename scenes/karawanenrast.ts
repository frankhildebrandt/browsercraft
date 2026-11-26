import { Block, Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour, describeVariants } from './cache-tour/cache-tour'
import { exactWalk } from './cache-tour/walk'

const examples = [
  ['steppe', 19],
  ['steppe', 25],
  ['kronenfall', 3],
] as const

/** Follow the court paving without jumping or cutting through a chamber wall. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Karawanenrast', design: 'court-7',
    missing: 'Die Karawanenrast fehlt auf dieser Insel.',
  })
  const outerZ = Number(p.configuration.get('Hoflänge'))
  const outerX = Number(p.configuration.get('Hofbreite'))
  const doorX = Number(p.configuration.get('TürX'))
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Steintor'
  const rooms = Number(p.configuration.get('Räume'))
  const at = cellCentre(p)
  const sideDoors: { x: number; z: number }[] = []
  for (const x of [-3, 3]) {
    for (let z = -outerZ; z <= outerZ; z++) {
      if (p.writtenBlock(p.world(x, 2, z)) !== Block.Air) continue
      const lower = p.writtenBlock(p.world(x, 1, z))
      const gate = lower !== undefined && lower >= Block.StoneGate && lower < Block.StoneGate + 4
      const hay = p.writtenBlock(p.world(Math.sign(x) * (outerX - 1), 1, z)) === Block.HayBale
      const store = x === doorX && z === doorZ
      if ((lower === Block.Air || gate) && (hay || store)) sideDoors.push({ x, z })
    }
  }
  const eye = overlook(terrain, at(outerX + 6, 7, outerZ + 10), 5)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed, { kammern: rooms }),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, exactWalk({ steps: 800, forward: .83, radius: .21 }))
      const entrance = entranceOf(p)
      const portal = at(0, 1, outerZ)
      const center = at(0, 1, 0)
      const arrived = tour.start(entrance) && tour.walk(portal) && tour.walk(center)
      let visited = 0
      let opened = false
      let found = false
      for (const door of sideDoors) {
        const store = door.x === doorX && door.z === doorZ
        if (!tour.walk(at(0, 1, door.z)) || !tour.walk(at(Math.sign(door.x), 1, door.z))) continue
        if (store && sealed) opened = tour.openGate(door.x, 1, door.z)
        const inside = store
          ? tour.walk(at(standX, 1, standZ))
          : tour.walk(at(door.x + Math.sign(door.x), 1, door.z))
        if (!inside) continue
        visited++
        if (store) found = tour.takeChest(Item.CopperIngot)
        tour.walk(at(0, 1, door.z))
      }
      if (doorX === 0 && tour.walk(at(0, 1, doorZ + 1))) {
        if (sealed) opened = tour.openGate(0, 1, doorZ)
        if (tour.walk(at(standX, 1, standZ))) {
          visited++
          found = tour.takeChest(Item.CopperIngot)
        }
      }
      const back = arrived && tour.walk(portal) && tour.walk(entrance)
      return {
        zugang: arrived, kammern: visited, torGeoeffnet: opened, fund: found,
        leuchtmoos: tour.glows(p.world(2, 1, outerZ - 4)), rueckweg: back,
        varianten: describeVariants(p),
      }
    },
    views: [
      { name: 'hof', eye, target: at(0, 2, outerZ - 2), time: 156, weather: 'clear' },
      { name: 'vorrat', eye: at(doorX === 0 ? 0 : doorX - Math.sign(doorX), 2.4, doorX === 0 ? doorZ + 2 : doorZ),
        target: at(chestX, 1.6, chestZ), time: 172, weather: 'clear' },
    ],
  }
})
