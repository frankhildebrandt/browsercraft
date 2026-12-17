import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Der abgesackte Fischsteg verschwand zuerst an der Spitze. Die Fische kamen dennoch jeden Morgen dorthin. An ihrem Kreisen erkannten die Ruderer das verdeckte Holz.',
  ] },
  id: 'drowned-berth-6', name: 'Abgesackter Fischsteg', family: 'drowned-berth', site: 'reef',
  profile: { width: 5, length: 6, height: 6, groundProbeReach: 6, maxGroundRelief: 8 }, trimOffset: 5,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.Lanternweed)
  const drop = p.appearance('Bruchkante', [-2, 0, 2])
  for (let z = -5; z <= 5; z++) {
    const h = z > drop ? 0 : 2
    p.box(-side * 4, h, z, -side * 2, h, z, p.palette.wood)
    if (z % 2) for (const x of [2, 4]) p.post(-side * x, h + 1, z, beam)
    if (z % 2 === 0) p.cell(-side * 3, h + 1, z, z < drop ? Block.RopeCoil : Block.TubeCoral)
  }
  p.box(-side * 4, 3, -5, -side * 4, 3, -3, Block.DryingNet)
  p.cell(-side * 4, 4, -5, Block.Lanternweed)
})
