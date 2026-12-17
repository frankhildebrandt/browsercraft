import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { colony, pearlPocket } from '../../../parts/reef-bank'

export default definePrefab({
  lore: { stories: [
    'Ein Fischer nannte den roten Kamm nach dem Brand, bei dem er sein Haus verlor. Jahre später zeigte er seinen Enkeln dort die neuen Triebe. Der Name klang nun anders.',
  ] },
  id: 'reef-7', name: 'Feuerkorallenkamm', family: 'reef', site: 'reef',
  profile: { width: 8, length: 4, height: 6, groundProbeReach: 8, waterBody: 'ocean' }, trimOffset: 6,
}, p => {
  const span = p.appearance('Kammlänge', [5, 6, 7, 8])
  const peak = p.appearance('Zackenhöhe', [3, 4, 5])
  for (let x = -span; x <= span; x++) {
    const z = Math.round(Math.sin(x * .5) * 2)
    const h = x % 3 === 0 ? peak : Math.ceil(peak / 2)
    colony(p, x, z, h, Block.Coral, Block.TubeCoral)
    colony(p, x, z - 1, 1, Block.RedClay, Block.FanCoral)
    if (x % 2 === 0) colony(p, x, z + 1, 1, Block.CoralSand, Block.Lanternweed)
  }
  pearlPocket(p, 0, -2)
})
