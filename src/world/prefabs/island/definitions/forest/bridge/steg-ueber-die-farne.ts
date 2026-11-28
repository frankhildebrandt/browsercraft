import { Block } from '../../../../../block-ids'
import { woodlandBed } from '../../../parts/wet-woodland-bed'
import { woodlandPlanks } from '../../../parts/woodland-planks'
import { definePrefab } from '../../../prefab-design'

const bends = { 'Gerader Steg': 0, Westbogen: -1, Ostbogen: 1 } as const

export default definePrefab({
  lore: { stories: [
    'Unter den Farnen verschwand früher der ganze Bach. Erst als ein Kind mit nassen Schuhen zur Schule kam, sah die Lehrerin nach. Die Eltern bauten den Steg am selben Abend.',
  ] },
  id: 'bridge-2', name: 'Steg über die Farne', family: 'bridge', site: 'forest',
  profile: { width: 5, length: 5, height: 3, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2 }, trimOffset: 1,
}, p => {
  const bend = bends[p.appearance('Bohlenweg', ['Gerader Steg', 'Westbogen', 'Ostbogen'])]
  const l = (p.appearance('Steglänge', [7, 9, 11]) - 1) / 2
  const pools = p.appearance('Wasserstellen', [1, 2])
  const moist = p.appearance('Ufer', ['Moorboden', 'Waldboden']) === 'Moorboden'
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  const primary = bend === 1 ? 1 : -1

  for (const side of [primary, -primary].slice(0, pools)) {
    p.place(woodlandBed, [side * 3, 0, side], { halfWidth: 1, halfLength: 1, lining: moist ? Block.Peat : Block.Mud, wet: true })
  }
  for (const side of [-1, 1]) for (let z = 1 - l; z < l; z += 2) {
    const x = side * (3 + Number(p.roll(63, side, z) > .5))
    if (p.writtenBlock(p.world(x, -1, z)) === Block.Water) continue
    p.post(x, -1, z, moist ? Block.Peat : Block.RootLoam)
    p.cell(x, 0, z, Block.BogFern)
  }
  p.place(woodlandPlanks, [0, 0, 0], { halfWidth: 1, halfLength: l, center: z => z < 0 ? bend : 0,
    supported: z => z === -l || z === l || z % 3 === 0, rails: [bend || 1], weathered: worn })
})
