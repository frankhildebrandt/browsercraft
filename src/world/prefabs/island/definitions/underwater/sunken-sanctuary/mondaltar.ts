import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Am Mondaltar lag eine flache Schale nach jeder Flut andersherum. Eine Taucherin drehte sie nie zurück. So konnte sie beim nächsten Besuch die Stärke der Strömung erkennen.',
  ] },
  id: 'sunken-sanctuary-2', name: 'Mondaltar', family: 'sunken-sanctuary', site: 'reef',
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 6, maxGroundRelief: 7 }, trimOffset: 1,
}, p => {
  const moon = p.appearance('Mondphase', ['Neumond', 'Halbmond', 'Vollmond'])
  const r = p.appearance('Hofradius', [4, 5, 6])
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
    const d = Math.hypot(x, z)
    if (d > r) continue
    const light = moon === 'Vollmond' || moon === 'Halbmond' && x >= 0
    p.post(x, 0, z, light ? Block.Travertine : Block.BasaltBricks)
    if (d > r - 1 && Math.abs(x) > 1) p.cell(x, 1, z, Block.MossedAshlar)
  }
  for (let x = -3; x <= 3; x++) {
    const h = Math.abs(x) === 3 ? 5 : Math.abs(x) === 2 ? 3 : 2
    p.post(x, h, -2, Block.TideLimestone)
    if (h === 5) p.cell(x, h + 1, -2, Block.DriftPearl)
  }
  p.cell(0, 1, 0, Block.SilverRelief)
  p.cell(0, 2, 0, Block.PearlShell)
  p.box(-1, 1, 1, 1, 3, r, Block.Water)
  p.treasure(-2, 1, 0, [{ id: Block.PearlShell, count: 1 }, { id: Item.SilverIngot, count: 2 }])
})
