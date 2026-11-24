import { Block } from '../../../block-ids'
import { ellipse } from '../ellipse'
import type { PrefabBuilder } from '../prefab-builder'

export type ClampCondition = 'Abgedeckt' | 'Ausgeräumt' | 'Aufgegeben'

/** Build a small earth clamp or the low remains left after charcoal is taken out. */
export function charcoalClamp(p: PrefabBuilder, { radius, condition }: { radius: 1 | 2; condition: ClampCondition }) {
  ellipse(radius, radius, (x, z, distance) => {
    p.post(x, 0, z, Block.Cinder)
    if (condition === 'Abgedeckt') {
      p.cell(x, 1, z, distance < .62 ? Block.DarkSoil : Block.Earth)
      if (distance < .3) p.cell(x, 2, z, Block.DarkSoil)
    } else if (distance > .55 && (condition === 'Ausgeräumt' || x + z >= 0)) p.cell(x, 1, z, Block.Cinder)
  })
  if (condition === 'Ausgeräumt') p.cell(0, 1, 0, Block.Coal)
  if (condition === 'Aufgegeben') p.cell(radius, 1, 0, Block.ShelfFungus)
}
