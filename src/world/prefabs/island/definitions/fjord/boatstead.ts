import { Block } from '../../../../block-ids'
import { larch, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { definePrefab } from '../../prefab-design'
import { boatHull } from '../../parts/boat-hull'
import { boatsteadRooms } from '../../parts/boatstead-rooms'
import { slateGable } from '../../parts/slate-gable'

function steps(p: PrefabBuilder, { length }: { length: number }) {
  const stair = Block.StoneStairs + (p.rotation + 2) % 4
  for (let step = 0; step < length; step++) {
    const z = step + 1, y = -step
    if ([-1, 0, 1].every(x => p.ground(x, z) >= y)) {
      if (p.ground(0, z) <= y + 1) p.access(0, z)
      return
    }
    for (const x of [-1, 0, 1]) {
      p.post(x, y - 1, z, Block.FjordStonework)
      p.cell(x, y, z, stair)
    }
  }
}

export default definePrefab({
  lore: { stories: [
    'Der erste Bootsbauer wärmte sein Pech mit dem Feuer einer Fischerküche. Bis heute riecht hier der erste Fang des Jahres nach Teer und der erste neue Kiel nach Suppe.',
    'Den Kiel des ersten Bootes zogen hier drei Familien gemeinsam an Land. Seither hat bei jedem Stapellauf jede Familie eine Hand am Tau.',
  ] },
  id: 'fjord-boatstead', residents: ['fisher'], name: 'Teerholzwerft', site: 'shore', family: 'fjord-yard', landmark: true,
  profile: { width: 7, length: 7, height: 8, groundProbeReach: 10, maxGroundRelief: 7, faceWater: true }, trimOffset: 0 }, p => {
  const state = p.appearance('Erhaltungszustand', ['In Betrieb', 'Salzverwittert', 'Ausgebessert'])
  const height = p.appearance('Hallenhöhe', [4, 5, 6])
  const bays = p.appearance('Hellingen', [1, 2])
  const roomCount = p.appearance('Nebenräume', [2, 3])
  const store = p.appearance('Taulager', ['Linkes Fach', 'Rechtes Fach']) === 'Linkes Fach' ? -1 : 1
  const roofType = p.appearance('Schuppendach', ['Schiefer', 'Lärche', 'Dunkles Holz'])
  const roof = roofType === 'Schiefer' ? Block.SlateRoof : roofType === 'Lärche' ? Block.LarchRoof : Block.CedarRoof
  const { width: w, length: l } = p
  p.foundation(w, l, Block.FjordStonework, -1)
  p.box(-w, 0, -l, w, 0, l, Block.TarredTimber)
  p.box(-1, 0, -l, 1, 0, l, Block.KnotworkStone)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, height - 1, l, Block.TarredTimber)
    if (state === 'Ausgebessert') p.box(x, 2, -l + 1, x, 2, l - 1, Block.LarchBoards)
    p.box(x, height, -l, x, height, l, Block.LarchLog)
    for (const z of [-l, -2, 2, l]) p.box(x, 1, z, x, height, z, Block.LarchLog)
    for (const z of [-1, 2]) p.cell(x, 2, z, Block.StoneWindow + (p.rotation + 1) % 2)
    p.cell(x - Math.sign(x), 1, l - 1, Block.FjordBeacon)
  }
  p.box(-w + 1, 1, -l, w - 1, height, -l, Block.TarredTimber)
  p.box(-1, 1, -l, 1, 3, -l, Block.Air)
  p.place(slateGable, [0, 0, 0], { width: w, length: l, eaves: height + 1, wall: Block.TarredTimber,
    underlay: Block.LarchLog, tile: roof, breach: state === 'Salzverwittert' })
  for (const z of [-2, 2]) p.box(-w + 1, height + 1, z, w - 1, height + 1, z, Block.LarchLog)

  const lengths = p.appearance('Kiellänge', [2, 3])
  const ramp = woodVariant(Block.OakStairs, larch) + p.rotation
  for (const x of bays === 2 ? [-4, 4] : [-store * 3]) {
    p.box(x - 2, 0, -l + 5, x + 2, 0, l, Block.FjordStonework)
    p.box(x - 1, 0, l, x + 1, 0, l, ramp)
    p.place(boatHull, [x, 0, 2], { length: lengths, wide: bays === 1 })
  }
  p.workspot('hammer', -store * 3, 2 - l, [-store * 3, 1 - l], 1)
  boatsteadRooms(p, { height, store, heated: roomCount === 3 })
  p.place(steps, [0, 0, -l], { length: 8 }, 2)
})
