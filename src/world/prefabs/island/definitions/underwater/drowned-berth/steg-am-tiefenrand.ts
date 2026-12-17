import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Am Tiefenrand maß eine Schülerin mit ihrem Schürzenband. Es reichte nicht bis zum Grund. Die Erwachsenen verbanden ihre Leinen und machten aus dem Versuch die erste verlässliche Tiefenmessung.',
  ] },
  id: 'drowned-berth-5', name: 'Steg am Tiefenrand', family: 'drowned-berth', site: 'reef',
  profile: { width: 4, length: 6, height: 6, groundProbeReach: 6, maxGroundRelief: 8 }, trimOffset: 4,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.AnchorChain)
  const depth = p.appearance('Lotleine', [3, 4, 5])
  for (const z of [-5, -1, 3]) for (const x of [2, 4]) p.post(side * x, 2, z, beam)
  p.box(side * 2, 2, -5, side * 4, 2, 3, p.palette.wood)
  p.box(side * 2, 3, -5, side * 2, 3, 1, Block.RidgeRope)
  p.box(side * 2, 3, 3, side * 2, depth, 3, beam)
  p.box(side * 2, depth, 3, -side * 2, depth, 3, beam)
  p.box(-side * 2, 1, 3, -side * 2, depth - 1, 3, Block.AnchorChain)
  p.cell(-side * 2, 0, 3, Block.SurveyStone)
})
