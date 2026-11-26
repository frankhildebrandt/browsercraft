import { Item } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import { sampleLot } from '../src/world/prefabs/island/definitions/field/landmarks/violetter-kranz'
import { defineScene } from '../tools/scenes/scene'
import { cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'
import { tolerantWalk } from './cache-tour/walk'

const examples = [
  ['steppe', 2],
  ['steppe', 24],
] as const

/** Walk the ring street into the citadel and stop at the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Violetter Kranz', design: 'violet-ring-city',
    missing: 'Der violette Kranz fehlt auf dieser Insel.',
  })
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = cellCentre(p)
  const [{ at: [ax, , az] }] = p.accessPoints
  let fromZ = doorZ + 1
  for (let z = doorZ; z <= doorZ + 20; z++) for (const x of [-1, 0, 1]) {
    const [wx, , wz] = p.world(x, 0, z)
    if (wx === ax && wz === az) fromZ = z
  }
  const eye = overlook(terrain, at(Math.round(doorZ * .45), standY + 70, Math.round(doorZ * .72)), 40)
  const half = Number(p.configuration.get('Grösse')) / 2
  const lot = sampleLot(half)
  return {
    island, detailDistance: 20,
    chunks: { x: [chunkOf(p.minX), chunkOf(p.maxX)], z: [chunkOf(p.minZ), chunkOf(p.maxZ)] },
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, tolerantWalk(4000))
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance)
      let opened = false
      const stepY = (z: number) => {
        if (z < doorZ + 2) return 1
        const stair = doorZ + 3 - z
        const ground = Math.min(p.ground(-1, z), p.ground(0, z), p.ground(1, z)) + 1
        return Math.max(stair, ground)
      }
      for (let step = fromZ; step >= standZ && arrived; step--) {
        if (sealed && step === doorZ) opened = tour.openGate(0, 1, doorZ)
        arrived = tour.go(at(0, stepY(step), step))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.Opal)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(1, 2, 4) })
    },
    views: [
      { name: 'kranz', eye, target: at(0, standY + 8, 0), time: 150, weather: 'clear' },
      { name: 'haeuser', eye: at(lot.x - 14, 20, lot.z + lot.size + 18),
        target: at(lot.x + 8, 11, lot.z + 5), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
