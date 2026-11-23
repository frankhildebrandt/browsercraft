import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { approach, regionalRoof, type RegionalMaterials } from './fittings'

/** Retaining walls carry staggered beds and a covered store at the back. */
export function terrace(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { stone, beam, wood } } = p
  const layout = p.appearance('Terrassen', ['Mittelweg', 'Seitenweg links', 'Seitenweg rechts'])
  const path = layout === 'Mittelweg' ? 0 : layout === 'Seitenweg links' ? -w + 1 : w - 2
  for (const x of [-w, 0, w]) for (const z of [-l, -2, 0, l]) p.post(x, -1, z, stone)
  for (let z = -l; z <= l; z++) {
    const y = z <= -2 ? 2 : z <= 0 ? 1 : 0
    for (let x = -w; x <= w; x++) {
      const onPath = x === path || x === path + 1
      p.box(x, -1, z, x, y, z, stone)
      const step = (z === -2 || z === 0) && onPath
      p.cell(x, y, z, step ? Block.StoneStairs + (p.rotation + 2) % 4 : onPath ? accent : wood)
      if (!onPath && Math.abs(x) > 1 && z >= 0 && z % 2 === 0) p.cell(x, y + 1, z, furnishing)
    }
  }
  const eaves = h + 1
  const barnFront = l - 4
  for (const x of [-w, w]) for (const z of [-l, barnFront]) {
    const floor = z <= -2 ? 2 : z === -1 ? 1 : 0
    p.box(x, floor + 1, z, x, eaves - 1, z, beam)
  }
  for (let x = -w; x <= w; x++) {
    p.box(x, 3, -l, x, eaves - 1 + Math.floor((w - Math.abs(x)) * .5), -l, stone)
    p.cell(x, eaves - 1, barnFront, accent)
  }
  p.place(regionalRoof, [0, 0, -2], { width: w, length: l - 2, eaves, rise: .5, tile: roof ?? accent })
  p.lantern(-w + 1, 3, -l + 1)
  approach(p, l + 1, 0, path)
}
