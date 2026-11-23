import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-root-perches', name: 'Wurzelsteigen', site: 'forest', family: 'expedition-perches',
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 8 }, trimOffset: 3, landmark: true }, p => {
  const decks = p.appearance('Plattformen', [2, 3])
  for (let i = 0; i < decks; i++) {
    const z = 4 - i * 4, deck = 2 + i * 3
    p.box(-2, deck, z - 1, 2, deck, z + 1, p.palette.wood)
    for (const x of [-2, 2]) {
      p.post(x, deck, z, p.palette.beam)
      p.cell(x, deck + 1, z, Block.RootWicker)
      p.cell(x, deck + 2, z, Block.GroundSpore)
    }
    for (let step = 1; step <= (i === 0 ? 2 : 3); step++) {
      const y = deck - step, stairZ = z + step + 1
      for (let x = -1; x <= 1; x++) p.post(x, y, stairZ, p.palette.wood)
    }
    p.cell(1, deck + 1, z - 1, Block.GlowfigBough)
  }
})
