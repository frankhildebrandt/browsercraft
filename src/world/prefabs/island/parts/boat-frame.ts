import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import { cargoDeckLevel } from './cargo-wreck'

type Hull = 'cutter' | 'split' | 'keel' | 'ribs' | 'capsized' | 'stern'

/** Assemble ribs from the seabed up and leave the midship breach open for a diver. */
export function boatFrame(p: IslandPrefab, hull: Hull, width: number, length: number) {
  const { beam, wood } = p.palette
  const side = p.appearance('Bordöffnung', ['Backbord', 'Steuerbord']) === 'Steuerbord' ? 1 : -1
  const l = length + p.appearance('Verlängerung', [0, 1, 2])
  const y = cargoDeckLevel(p, l)
  p.describe('Breite', width * 2 + 1)
  p.describe('Länge', l * 2 + 1)
  for (let z = -l; z <= l; z++) {
    if (hull === 'split' && z === 2) continue
    const broken = hull === 'split' && z > 2
    const cx = broken ? side * 2 : 0
    const tapered = hull !== 'ribs' && (z < 0 || hull === 'keel' || hull === 'capsized')
    const half = tapered ? Math.min(width, l - Math.abs(z)) : width
    const rib = z % 2 === 0 || Math.abs(z) === l
    p.post(cx, y, z, beam)
    p.box(cx - half, y + 1, z, cx + half, y + 3, z, Block.Water)
    if (hull === 'ribs' && !rib) continue
    p.box(cx - half, y, z, cx + half, y, z, rib ? beam : wood)
    if (half === 0) continue
    for (const sign of [-1, 1]) {
      if (sign === side && Math.abs(z) <= 1) continue
      const x = cx + sign * half
      const rail = hull === 'stern' && z > 1 ? 3 : rib || hull === 'capsized' ? 2 : 1
      p.box(x, y + 1, z, x, y + rail, z, rib ? beam : wood)
    }
    if (hull === 'capsized') {
      p.box(-half, y + 3, z, half, y + 3, z, wood)
      p.cell(0, y + 4, z, Block.TarredTimber)
    }
  }
  p.box(side * width, y + 1, -1, side * (width + 1), y + 2, 1, Block.Water)
  return { y, side, l }
}
