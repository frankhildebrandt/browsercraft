import { Block } from '../../../block-ids'
import { definePrefab } from '../prefab-design'
import { prefabProfiles } from '../prefab-profile'

export default definePrefab({ id: 'rift-bridge', lore: { stories: [
  'Beim Bau der Glutbrücke trafen sich die Maurer von beiden Seiten in der Mitte. Den letzten Stein setzten sie gemeinsam.',
] }, name: 'Glutbrücke', family: 'rift-crossing', site: 'mountain', landmark: true,
  profile: prefabProfiles.grand, trimOffset: 1 }, p => {
  const { halfLength: l, halfWidth: w } = p.fit!
  const rail = p.appearance('Geländer', ['Eisen', 'Schlacke']) === 'Eisen' ? Block.IronFence : Block.StoneFence
  p.describe('Spannweite', l * 2 + 1)
  p.box(-w, 0, -l, w, 0, l, Block.SlagBrick)
  p.box(0, 0, -l, 0, 0, l, Block.ScorchedKeystone)
  p.box(-w + 1, 1, -l, w - 1, 3, l, Block.Air)
  for (const x of [-w, w]) {
    p.box(x, -1, -l, x, -1, l, Block.GlassScree)
    p.box(x, 1, -l + 1, x, 1, l - 1, rail)
    for (const z of [-l + 1, -Math.round(l * .44), Math.round(l * .44), l - 1]) {
      p.post(x, 2, z, Block.SlagBrick)
      p.cell(x, 3, z, Block.ScorchedKeystone)
      p.cell(x, 4, z, Block.SulfurGlass)
    }
  }
  for (const z of [-l, l]) for (let x = -w; x <= w; x++) p.post(x, -1, z, Block.ScarRock)
})
