import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { sunkenQuay } from '../../../parts/sunken-quay'

export default definePrefab({
  lore: { stories: [
    'Am Lotsenpier fehlte die äußerste Sprosse. Ein pensionierter Lotse tauchte hinunter und ersetzte sie, obwohl längst kein Schiff mehr anlegte. Den nächsten Taucher wollte er nicht hängen lassen.',
  ] },
  id: 'drowned-berth-7', name: 'Reste eines Lotsenpiers', family: 'drowned-berth', site: 'reef',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 5, maxGroundRelief: 8 }, trimOffset: 6,
}, p => {
  const { side, beam } = sunkenQuay(p, Block.ChartPlinth)
  const height = p.appearance('Leitertiefe', [2, 3, 4])
  for (const x of [2, 4]) for (const z of [-3, 0, 3]) p.post(-side * x, height, z, beam)
  p.box(-4 * side, height, -3, -2 * side, height, 3, p.palette.wood)
  p.cell(-side * 3, height + 1, -2, Block.ChartPlinth)
  p.box(-side * 2, 1, 4, -side * 2, height, 4, Block.OakLadder + (p.rotation + 2) % 4)
  p.post(-side * 2, 0, 4, Block.TideLimestone)
  p.cell(-side * 4, height + 1, 2, Block.MooringBollard + p.rotation)
})
