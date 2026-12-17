import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Im aufgegebenen Becken baute eine Bootsmacherin ihr erstes Modell. Es sank nicht und fand trotz der gebrochenen Mole den Ausgang. Ihr erstes großes Boot nahm denselben Weg.',
  ] },
  id: 'drowned-berth-8', name: 'Aufgegebenes Hafenbecken', family: 'drowned-berth', site: 'reef',
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 6, maxGroundRelief: 8 }, trimOffset: 7,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.ShipWheel)
  const w = p.appearance('Beckenbreite', [4, 5, 6])
  for (let z = -5; z <= 5; z++) for (const sign of [-1, 1]) {
    p.post(sign * w, z < 0 ? 2 : 1, z, Block.MossedAshlar)
    if (z % 3 === 0) p.post(sign * (w - 1), 3, z, beam)
  }
  for (let x = -w; x <= w; x++) p.post(x, 2, -5, Block.GraniteAshlar)
  p.box(2 * side, 0, -2, 2 * side, 0, 2, Block.Driftwood)
  p.post(2 * side, 0, 0, beam)
  p.cell(2 * side, 1, 1, Block.ShipWheel + p.rotation)
  p.cell(-2 * side, 3, -5, Block.MooringBollard + p.rotation)
})
