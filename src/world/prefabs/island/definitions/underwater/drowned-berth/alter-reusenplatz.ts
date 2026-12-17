import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Am alten Reusenplatz stellte ein Fischer die letzte Falle offen ab. Als er zurückkehrte, schwammen darin Jungfische im Schutz der Weidenruten. Er ließ sie offen.',
  ] },
  id: 'drowned-berth-2', name: 'Alter Reusenplatz', family: 'drowned-berth', site: 'reef',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 5, maxGroundRelief: 8 }, trimOffset: 1,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.DryingNet)
  const count = p.appearance('Reusen', [2, 3, 4])
  for (let i = 0; i < count; i++) {
    const sign = i % 2 ? side : -side
    const z = i < 2 ? -3 : 1
    for (const x of [2, 4]) {
      p.post(sign * x, 2, z, beam)
      p.post(sign * x, 2, z + 2, beam)
    }
    for (const end of [z, z + 2]) p.box(3 * sign, 1, end, 3 * sign, 2, end, Block.DryingNet)
    p.box(4 * sign, 1, z, 4 * sign, 2, z + 2, Block.RootWicker)
    p.cell(2 * sign, 3, z, Block.RopeCoil)
  }
})
