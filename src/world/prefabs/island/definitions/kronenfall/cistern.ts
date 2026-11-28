import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Die Zisternenhüterin am Markt ließ in der Belagerung jeden einen Becher schöpfen. Als die Soldaten ihren Namen wissen wollten, antwortete der ganze Platz mit demselben Namen.',
  ] },
  id: 'kronenfall-zisterne', name: 'Zisterne am alten Markt', site: 'field',
  family: 'crown-cistern', landmark: true, profile: { width: 7, length: 7, height: 7, groundProbeReach: 13, minimumDryRise: 12 },
  trimOffset: 3 }, p => {
  const depth = p.appearance('Kellertiefe', [6, 7, 8])
  const water = p.appearance('Sammelbecken', ['Doppelbecken', 'Ein Becken'])
  const { width: w, length: l } = p
  p.box(-w, -depth - 1, -l, w, 0, l, Block.MossedAshlar)
  p.box(-w + 1, -depth, -l + 1, w - 1, -1, l - 1, Block.Air)
  p.box(-w, 0, -l, w, 0, l, Block.CrownPaving)
  p.box(-2, -depth - 1, -l + 1, 2, -depth - 1, l, Block.CrownAshlar)
  for (let index = 0; index <= depth; index++) {
    const z = l + 1 - index
    const y = -index
    p.box(-1, y + 1, z, 1, y + 4, z, Block.Air)
    p.box(-1, y, z, 1, y, z, Block.CrownStairs + p.rotation)
  }
  for (const x of [-1, 0, 1]) p.post(x, -1, l + 1, Block.CrownAshlar)
  p.post(-2, 0, l + 1, Block.CrownAshlar)
  p.post(2, 0, l + 1, Block.CrownAshlar)
  for (const x of [-2, 2]) {
    p.cell(x, 1, l + 1, Block.WardLantern)
    p.box(x, 1, l - depth + 1, x, 1, l, Block.IronFence)
  }
  for (const side of water === 'Doppelbecken' ? [-1, 1] : [1]) {
    const x = side * 4
    p.box(x - 1, -depth, -l + 1, x + 1, -depth, -1, Block.CrownAshlar)
    p.box(x, -depth, -l + 2, x, -depth, -2, Block.Water)
    p.cell(x, -depth + 1, -l + 1, Block.WardLantern)
  }
  p.cell(0, -depth, -l + 1, Block.FreightCrate)
})
