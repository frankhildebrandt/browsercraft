import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Zwischen den nackten Pfählen zählte der letzte Hafenwart noch einmal die Liegeplätze ab. Seine Enkelin zeichnete mit. So blieb vom verschwundenen Hafen wenigstens ein Plan.',
  ] },
  id: 'drowned-berth-1', name: 'Pfahlfeld', family: 'drowned-berth', site: 'reef',
  profile: { width: 5, length: 6, height: 6, groundProbeReach: 6, maxGroundRelief: 8 }, trimOffset: 0,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.SurveyStone)
  const spacing = p.appearance('Pfahlabstand', [2, 3, 4])
  for (let z = -6; z <= 6; z += spacing) for (const x of [-5, -2, 2, 5]) {
    const top = 1 + Math.floor(4 * p.roll(12, x, z))
    p.post(x, top, z, beam)
    if (top < 3) p.cell(x, top + 1, z, Block.TubeCoral)
  }
  p.box(2 * side, 1, -6, 5 * side, 1, -6, p.palette.wood)
  p.cell(side * 3, 2, -6, Block.SurveyStone)
})
