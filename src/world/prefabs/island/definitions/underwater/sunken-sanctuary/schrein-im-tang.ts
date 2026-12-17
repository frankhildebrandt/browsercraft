import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Der Tang hatte das Gesicht am Schrein völlig verdeckt. Als der Taucher ihn anhob, löste sich ein winziger Krebs aus der Nische. Er ließ das grüne Tuch für dessen Heimkehr wieder fallen.',
  ] },
  id: 'sunken-sanctuary-8', name: 'Schrein im Tang', family: 'sunken-sanctuary', site: 'reef',
  profile: { width: 4, length: 5, height: 6, groundProbeReach: 5, maxGroundRelief: 7 }, trimOffset: 7,
}, p => {
  const height = p.appearance('Nischenhöhe', [3, 4, 5])
  const plant = p.appearance('Tang', ['Bandtang', 'Leuchttang']) === 'Bandtang' ? Block.RibbonKelp : Block.Lanternweed
  p.foundation(3, 4, Block.MossedAshlar)
  p.box(-2, 1, -3, 2, height, -1, Block.TideLimestone)
  p.box(-1, 1, -2, 1, height - 1, 4, Block.Water)
  p.cell(0, 2, -3, Block.ShellRelief)
  p.cell(0, 1, -2, Block.OxidizedCopper)
  for (const x of [-3, 3]) for (let z = -3; z <= 3; z++) {
    const rise = 1 + Math.floor(p.roll(13, x, z) * height)
    p.box(x, 1, z, x, rise, z, plant)
    if (z % 2 === 0) p.cell(x, rise + 1, z, Block.TubeCoral)
  }
  p.cell(-2, 1, 1, Block.FanCoral)
  p.treasure(2, 1, 1, [{ id: plant, count: 3 }, { id: Item.BrinePearl, count: 1 }])
})
