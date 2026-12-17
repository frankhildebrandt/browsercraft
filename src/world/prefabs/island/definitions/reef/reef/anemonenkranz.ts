import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { colony, pearlPocket } from '../../../parts/reef-bank'

export default definePrefab({
  lore: { stories: [
    'Die Taucherin ließ den Ring ihrer Mutter in den Anemonen fallen. Als sie wiederkam, sah sie ein Gelege darin. Den Ring holte sie erst nach dem Schlüpfen zurück.',
  ] },
  id: 'reef-5', name: 'Anemonenkranz', family: 'reef', site: 'reef',
  profile: { width: 7, length: 7, height: 6, groundProbeReach: 7, waterBody: 'ocean' }, trimOffset: 4,
}, p => {
  const r = p.appearance('Ringweite', [4, 5, 6])
  const breakAt = p.appearance('Einlass', ['Norden', 'Süden']) === 'Norden' ? -1 : 1
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
    if (Math.abs(x) <= 1 && Math.sign(z) === breakAt) continue
    const d = Math.hypot(x, z)
    if (Math.abs(d - r) > .85) continue
    colony(p, x, z, d < r ? 1 : 2, Block.Coral, d < r ? Block.TideBlossom : Block.TubeCoral)
  }
  for (const x of [-1, 1]) colony(p, x, 0, 1, Block.CoralSand, Block.PearlShell)
  pearlPocket(p, 0, 0)
})
