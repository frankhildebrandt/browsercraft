import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { colony, pearlPocket } from '../../../parts/reef-bank'

export default definePrefab({
  lore: { stories: [
    'Ein Färber wollte dem Purpurgarten seine schönste Farbe abkaufen. Die Führerin brachte nur eine Zeichnung zurück. Er hing sie auf und ließ die Korallen leben.',
  ] },
  id: 'reef-2', name: 'Purpurgarten', family: 'reef', site: 'reef',
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 6, waterBody: 'ocean' }, trimOffset: 1,
}, p => {
  const patches = p.appearance('Farbinseln', [3, 4, 5])
  const spread = p.appearance('Wuchs', ['Dicht', 'Offen']) === 'Dicht' ? 3 : 4
  for (let i = 0; i < patches; i++) {
    const angle = 2 * Math.PI * i / patches
    const cx = Math.round(spread * Math.cos(angle)), cz = Math.round(spread * Math.sin(angle))
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
      const d = Math.hypot(x, z)
      if (d > 2 || d > 1 && p.roll(i + 8, x, z) < .3) continue
      colony(p, cx + x, cz + z, 3 - Math.ceil(d), Block.VioletTuff, d > 1 ? Block.TubeCoral : Block.Lanternweed)
    }
  }
  pearlPocket(p, 0, 0)
})
