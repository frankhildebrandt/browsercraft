import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'

export default definePrefab({
  lore: { stories: [
    'Auf der ersten Tafel standen nur die Kapitäne. Eine Wäscherin stellte wortlos ihre zerrissenen Hände daneben. Der Steinmetz drehte die Tafel um und begann von vorn.',
  ] },
  id: 'landmark-platzdenkmal', name: 'Denkmal der Inselpioniere', site: 'field', family: 'memorial-landmark', landmark: true,
  profile: { width: 7, length: 8, height: 10, groundProbeReach: 10 }, trimOffset: 3 }, p => {
  const figure = p.appearance('Denkmalform', ['Wächterfigur', 'Gedenkbogen', 'Säule'])
  const stone = p.appearance('Bildhauerstein', ['Kalkstein', 'Schiefer']) === 'Kalkstein' ? Block.LimestoneAshlar : Block.SlateAshlar
  p.foundation(6, 6, stone, -1)
  p.box(-6, 0, -6, 6, 0, 6, Block.GardenPaving)
  p.box(-4, 1, -4, 4, 1, 4, stone)
  p.box(-3, 2, -3, 3, 2, 3, stone)
  p.cell(0, 2, 3, Block.BronzeMedallion)
  for (const x of [-4, 4]) for (const z of [-4, 4]) p.cell(x, 2, z, Block.MemorialFinial)
  if (figure === 'Gedenkbogen') {
    p.place(arch, [0, 2, 0], { halfWidth: 3, height: 4, material: stone })
    p.cell(0, 8, 1, Block.CarvedKeystone)
  } else if (figure === 'Säule') {
    p.box(-1, 3, -1, 1, 8, 1, Block.GraniteColumn)
    p.box(-1, 9, -1, 1, 9, 1, Block.StuccoCornice)
    p.cell(0, 10, 0, Block.MemorialFinial)
  } else {
    for (const x of [-1, 1]) p.box(x, 3, 0, x, 5, 1, stone)
    p.box(-1, 6, -1, 1, 8, 1, stone)
    p.box(-2, 6, 0, 2, 7, 0, stone)
    p.box(0, 9, 0, 0, 10, 0, Block.Marble)
    p.cell(0, 7, 1, Block.BronzeMedallion)
  }
  for (const x of [-5, 5]) p.lantern(x, 1, 4)
})
