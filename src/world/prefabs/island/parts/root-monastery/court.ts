import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { arch } from '../arch'
import { approach } from '../regional/fittings'
import type { RootMonasteryPlan } from './plan'

/** Connect each wing to a cloister walk around the root beds and the entry arch. */
export function monasteryCourt(p: IslandPrefab, { width: w, depth: d, stone, condition, rooms }: RootMonasteryPlan) {
  for (let x = -w; x <= w; x++) for (let z = -d; z <= d; z++) {
    const alley = Math.abs(x) <= 1 || Math.abs(x) >= w - 1 || Math.abs(z) >= d - 2
    p.post(x, 0, z, alley ? stone : Block.RootLoam)
    p.box(x, 1, z, x, Math.max(3, p.ground(x, z)), z, Block.Air)
  }
  for (const side of [-1, 1]) {
    const passages = new Set(rooms.filter(room => room.turn !== 0 && Math.sign(room.at[0]) === side).map(room => room.at[2]))
    for (let z = -d + 1; z < d; z += 3) {
      if (passages.has(z)) continue
      p.box(side * w, 1, z, side * w, 3, z, Block.ArcadePier)
      if (condition === 'Von Wurzeln durchzogen' && p.roll(196, side, z) > .45) p.cell(side * (w - 1), 1, z, Block.GlowMoss)
    }
    for (let z = -d + 1; z < d; z++) {
      if (condition === 'Teilweise eingestürzt' && (z < -1 && side < 0 || z > 1 && side > 0)) continue
      p.box(side * (w - 1), 4, z, side * w, 4, z, Block.SlateAshlar)
      p.cell(side * w, 5, z, Block.SlateRoof + (p.rotation + (side < 0 ? 3 : 1)) % 4)
    }
    for (const z of [-2, 0, 2]) {
      const plant = condition === 'Von Wurzeln durchzogen' && z === 0 ? Block.VeilMushroom : Block.BogFern
      p.cell(side * 2, 1, z, plant)
    }
  }
  p.place(arch, [0, 0, d], { halfWidth: Math.min(3, w), height: 3, material: stone })
  for (const x of [-2, 2]) p.cell(x, 3, d, Block.WardLantern)
  approach(p, d + 1)
}
