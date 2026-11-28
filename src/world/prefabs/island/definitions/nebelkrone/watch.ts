import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { lancet } from '../../parts/lancet'

export default definePrefab({
  lore: { stories: [
    'An der Irrlichtwarte stellte die Wächterin ihr Licht immer neben ein zweites. Wanderer wussten so, welches Paar sie heimführte und welches einsame Licht sie stehen lassen mussten.',
  ] },
  id: 'nebelkrone-watch', name: 'Irrlichtwarte', site: 'field',
  family: 'necropolis-watch', landmark: true, profile: { width: 5, length: 5, height: 15, groundProbeReach: 6, maxGroundRelief: 10 }, trimOffset: 2 }, p => {
  const height = p.appearance('Höhe', [10, 13, 16])
  p.foundation(4, 4, Block.GraveShale, -1)
  p.box(-4, 0, -4, 4, 0, 4, Block.RunePavement)
  p.place(entranceSteps, [-1, 0, 4], { width: 2 })
  for (const x of [-3, 3]) for (const z of [-3, 3]) {
    p.box(x, 1, z, x, height - 4, z, Block.ArcadePier)
    p.cell(x, 5, z, Block.Witchglass)
  }
  for (const z of [-3, 3]) p.place(lancet, [0, 1, z], { halfSpan: 3, shoulder: 4 })
  p.box(-3, height - 4, -3, 3, height - 4, 3, Block.CryptMasonry)
  p.box(-2, height - 3, -2, 2, height - 3, 2, Block.OssuaryRelief)
  p.box(-1, height - 2, -1, 1, height - 2, 1, Block.CryptMasonry)
  p.box(0, height - 1, 0, 0, height, 0, Block.Witchglass)
  p.cell(0, 1, 0, Block.MourningBell)
})
