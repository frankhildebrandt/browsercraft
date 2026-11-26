import { Item } from '../src/world/block-ids'
import { aditHalf } from '../src/world/prefabs/island/definitions/mountain/mine/verlassener-stolleneingang'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['klippen', 17],
  ['klippen', 89],
  ['klippen', 95],
] as const

/** Walk into the abandoned adit and stop at the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Stolleneingang', design: 'mine-1',
    missing: 'Der verlassene Stolleneingang fehlt auf dieser Insel.',
  })
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Brettertor'
  const vein = p.configuration.get('Ader')
  const find = vein === 'Kupfer' ? Item.CopperIngot : vein === 'Zinn' ? Item.TinIngot : Item.IronIngot
  const half = aditHalf(String(p.configuration.get('Breite')) as 'Schmal' | 'Breit')
  const at = cellCentre(p)
  const [{ at: [ax, , az] }] = p.accessPoints
  let fromZ = doorZ + 1
  for (let z = doorZ; z <= doorZ + 8; z++) for (const x of [0, 1]) {
    const [wx, , wz] = p.world(x, 0, z)
    if (wx === ax && wz === az) fromZ = z
  }
  const eye = overlook(terrain, at(1, standY + 4, doorZ + 8), 6)
  return {
    island, detailDistance: 6, chunks: around(p, 4),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance)
      let opened = false
      const stepY = (z: number) => z >= doorZ + 2 ? doorZ + 3 - z : 1
      for (let step = fromZ; step >= standZ && arrived; step--) {
        if (sealed && step === doorZ) opened = tour.openGate(0, 1, doorZ)
        arrived = tour.go(at(0, stepY(step), step))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(find)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(half - 1, 2, 1) })
    },
    views: [
      { name: 'mundloch', eye, target: at(0, standY, doorZ), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
