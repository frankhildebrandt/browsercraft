import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { colony, pearlPocket } from '../../../parts/reef-bank'

export default definePrefab({
  lore: { stories: [
    'Die Taucher zählten im Sternkorallenfeld früher ihre Atemzüge. Einer blieb bei einem geknickten Arm des größten Sterns hängen. Seitdem führt der sichere Kurs außen herum.',
  ] },
  id: 'reef-6', name: 'Sternkorallenfeld', family: 'reef', site: 'reef',
  profile: { width: 7, length: 7, height: 6, groundProbeReach: 7, waterBody: 'ocean' }, trimOffset: 5,
}, p => {
  const arms = p.appearance('Sternarme', [5, 6, 7])
  const radius = p.appearance('Reichweite', [5, 6, 7])
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    const r = Math.hypot(x, z)
    if (r < 1 || r > radius) continue
    const d = Math.cos(arms * (Math.atan2(z, x) + .04 * r))
    if (d < (r / radius) ** 2 * 1.5 - .7) continue
    colony(p, x, z, Math.ceil(3 - 2 * r / radius), Block.TideLimestone, d > .6 ? Block.FanCoral : Block.Starwort)
  }
  pearlPocket(p, 0, 0)
})
