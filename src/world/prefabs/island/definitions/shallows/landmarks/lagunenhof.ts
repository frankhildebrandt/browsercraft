import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { portico } from '../../../parts/building/landmark'

export default definePrefab({
  lore: { stories: [
    'Die Familien rückten ihre Häuser auf Pfählen immer näher zusammen. In einer Regennacht gaben sie ein Neugeborenes von Veranda zu Veranda bis zur Hebamme weiter.',
  ] },
  id: 'landmark-lagoon-court', name: 'Lagunenhof auf Pfählen', site: 'shallows', family: 'lagoon-landmark', landmark: true,
  profile: { width: 7, length: 5, height: 5, groundProbeReach: 10 }, trimOffset: 2 }, p => {
  const { palette } = p
  const covers = p.appearance('Stegdach', ['Kreuzdach', 'Seitengalerien']) === 'Kreuzdach'
  for (const x of [-6, -2, 2, 6]) for (const z of [-5, 0, 5]) p.post(x, 0, z, palette.beam)
  p.box(-6, 0, -5, 6, 0, 5, palette.wood)
  for (const z of [-6, 6]) portico(p, 6, z, 4, palette.beam)
  for (const x of [-6, 6]) {
    p.box(x, 1, -5, x, 1, 5, Block.LarchFence)
    if (covers) p.box(x, 5, -6, x, 5, 6, palette.trim)
    for (const z of [-3, 2]) p.cell(x / 2, 1, z, Block.FreightCrate)
  }
  p.box(-1, 0, -9, 1, 0, -6, palette.wood)
  for (const x of [-1, 1]) p.post(x, 0, -9, palette.beam)
  p.lantern(-1, 1, -9)
})
