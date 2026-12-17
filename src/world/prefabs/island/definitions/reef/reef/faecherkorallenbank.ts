import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { colony, pearlPocket } from '../../../parts/reef-bank'

export default definePrefab({
  lore: { stories: [
    'Der Kartierer wollte die Fächer zählen, doch jeder schräge Blick ergab eine andere Zahl. Seine Tochter zeichnete ihre Schatten. Darauf ließ sich jede Koralle einzeln erkennen.',
  ] },
  id: 'reef-1', name: 'Fächerkorallenbank', family: 'reef', site: 'reef',
  profile: { width: 7, length: 5, height: 6, groundProbeReach: 7, waterBody: 'ocean' }, trimOffset: 0,
}, p => {
  const span = p.appearance('Spannweite', [5, 6, 7])
  const rows = p.appearance('Fächerreihen', [2, 3])
  for (let row = 0; row < rows; row++) for (let x = -span; x <= span; x++) {
    const z = 3 * row - 3 + Math.round(2 * Math.abs(x) / span)
    const h = Math.abs(x) % 4 === 2 ? 3 : 1 + Number(p.roll(13, x, z) < .7)
    colony(p, x, z, h, Block.Coral, Block.FanCoral)
    if (h === 3) colony(p, x, z - 1, 1, Block.CoralSand, Block.Eelgrass)
  }
  pearlPocket(p, 0, -1)
})
