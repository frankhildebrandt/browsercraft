import { definePrefab } from '../../../prefab-design'
import { caravanseraiCourt } from '../../../parts/caravanserai/court'
import { planCaravanserai } from '../../../parts/caravanserai/plan'
import { caravanseraiWing } from '../../../parts/caravanserai/wings'

export default definePrefab({
  lore: { stories: [
    'Hier teilten sich einst ein Salztreiber und ein Imker die letzte Kammer. Am Morgen waren ihre Säcke vertauscht. Die Rückreise war der Anfang ihres gemeinsamen Handels.',
  ] },
  id: 'landmark-karawanserei', name: 'Karawanserei am Handelsweg', site: 'field', family: 'field-landmark',
  landmark: true, profile: { width: 10, length: 10, height: 8, groundProbeReach: 14 }, trimOffset: 0 }, p => {
  const plan = planCaravanserai(p)
  caravanseraiCourt(p, plan)
  for (const side of [-1, 1] as const) caravanseraiWing(p, side, plan)
})
