import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { colony, pearlPocket } from '../../../parts/reef-bank'

export default definePrefab({
  lore: { stories: [
    'Als das Boot keine Beute heimbrachte, beschrieb das jüngste Besatzungsmitglied die Tiefenblüte so genau, dass die Mannschaft wieder hinausfuhr. Diesmal nahmen sie Zeichentafeln mit.',
  ] },
  id: 'reef-8', name: 'Tiefenblüte', family: 'reef', site: 'reef',
  profile: { width: 7, length: 7, height: 6, groundProbeReach: 7, waterBody: 'ocean' }, trimOffset: 7,
}, p => {
  const petals = p.appearance('Blütenblätter', [4, 5, 6])
  const bloom = p.appearance('Blütenstand', ['Knospe', 'Offen']) === 'Knospe'
  const r = bloom ? 4 : 7
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
    const d = Math.hypot(x, z)
    const edge = r * (.72 + .28 * Math.cos(petals * Math.atan2(z, x)))
    if (d < 1 || d > edge) continue
    const h = 1 + Math.round((bloom ? 3 : 2) * (d / edge) ** 2)
    colony(p, x, z, h, Block.VioletTuff, d > edge - 1 ? Block.Lanternweed : Block.TideBlossom)
  }
  pearlPocket(p, 0, 0)
})
