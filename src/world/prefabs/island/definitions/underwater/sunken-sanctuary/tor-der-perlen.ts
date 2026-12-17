import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { drownedPortico } from '../../../parts/drowned-portico'

export default definePrefab({
  lore: { stories: [
    'Der Wächter des Perlentors verlangte von jedem Gast eine Perle. Seine Tochter ließ Bedürftige für eine Muschelschale durch. Im alten Kassenkrug liegen beide noch durcheinander.',
  ] },
  id: 'sunken-sanctuary-5', name: 'Tor der Perlen', family: 'sunken-sanctuary', site: 'reef',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 5, maxGroundRelief: 7 }, trimOffset: 4,
}, p => {
  const width = p.appearance('Torweite', [2, 3, 4])
  const broken = p.appearance('Seitentor', ['Gebrochen', 'Intakt']) === 'Gebrochen'
  p.foundation(width + 1, 5, Block.TideLimestone)
  p.box(-1, 1, -5, 1, 2, 5, Block.Water)
  for (const z of [-4, 0, 4]) {
    p.place(drownedPortico, [0, 0, z], { width, broken: broken && z === -4 })
    if (!broken || z !== -4) p.cell(0, 4, z, Block.DriftPearl)
    p.cell(0, 0, z, Block.ShellRelief)
  }
  for (const x of [-width, width]) {
    p.cell(x, 1, 2, Block.TideLimestone)
    p.cell(x, 2, 2, Block.PearlClam)
  }
  p.treasure(width, 1, -2, [{ id: Item.BrinePearl, count: 2 }, { id: Block.ShellRelief, count: 1 }])
})
