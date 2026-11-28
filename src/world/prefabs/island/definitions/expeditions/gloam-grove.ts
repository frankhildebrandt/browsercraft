import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { arch } from '../../parts/arch'
import { entranceSteps } from '../../parts/entrance-steps'
import { grovePavilion, type GroveUse } from '../../parts/gloam-grove/pavilion'

export default definePrefab({
  lore: { stories: [
    'Eine Witwe trug Abend für Abend ein Licht zwischen die Stämme. Erst nach ihrem Tod merkten wir, wie viele Leute ihr heimlich ein Stück des Heimwegs gefolgt waren.',
    'Hier trafen sich früher die Waldläufer nach ihrer Runde. Wer zuerst ankam, stellte schon einmal Wasser für die anderen auf.',
  ] },
  id: 'expedition-gloam-grove', name: 'Lichterhain', site: 'forest', family: 'expedition-grove',
  profile: { width: 8, length: 8, height: 7, groundProbeReach: 11, maxGroundRelief: 9 }, trimOffset: 1, landmark: true }, p => {
  const { width: w, length: l } = p
  const rooms = p.appearance('Hainräume', [2, 3, 4])
  const layout = p.appearance('Wurzelplan', ['Flechtkreis', 'Gabelpfad', 'Versetzte Lichtungen'])
  const old = p.appearance('Baualter', ['Altwuchs', 'Jungwuchs']) === 'Altwuchs'
  const overgrown = p.appearance('Erhaltungszustand', ['Offene Flechtbögen', 'Überwuchert']) === 'Überwuchert'
  const bank = p.appearance('Sporenrichtung', [-1, 1])
  const glow = p.appearance('Unterwuchs', ['Mondkelche', 'Glutsporlinge']) === 'Mondkelche' ? Block.Moonbell : Block.GroundSpore
  const near = l - 3, far = -l + 3
  const direction = (p.rotation + (bank > 0 ? 3 : 1)) % 4
  p.foundation(w, l, Block.RootLoam, -1)
  p.box(-w, 0, -l, w, 0, l, Block.SporeLoam)
  p.box(-1, 0, -l, 1, 0, l, Block.Moss)
  p.box(-w + 1, 0, 0, w - 1, 0, 2, Block.Moss)
  p.box(-2, 1, -l + 1, 2, 3, l - 1, Block.Air)
  p.box(-w + 1, 1, 0, w - 1, 3, 2, Block.Air)
  p.place(arch, [0, 0, l - 1], { halfWidth: 3, height: old ? 4 : 3, material: Block.RootWicker })
  p.cell(0, 1, 1, Block.GroveGuide + direction)
  p.cell(0, 1, far, Block.ChartPlinth)
  p.cell(0, 2, far, Block.Moonbell)
  for (const side of [-1, 1]) {
    p.cell(side * 4, 1, 3, Block.RootWicker)
    p.cell(side * 4, 2, 3, glow)
    p.cell(side * 4, 1, -1, Block.VeilMushroom)
    p.cell(side * 3, 1, l - 2, Block.SporeLantern)
  }

  const slots = layout === 'Flechtkreis' ? [[bank, far], [-bank, far], [bank, near], [-bank, near]]
    : layout === 'Gabelpfad' ? [[bank, far], [-bank, near], [bank, near], [-bank, far]]
      : [[bank, near], [-bank, far], [bank, far], [-bank, near]]
  const roles: readonly GroveUse[] = ['seeds', 'fungi', 'maps', 'rest']
  const [, cacheZ] = slots[0]
  const turn = cacheZ > 0 ? 0 : 2
  p.describe('Saatkammerzeile', cacheZ)
  p.box(bank * (w - 6), 0, cacheZ, bank * (w - 5), 0, 1, Block.Moss)
  for (const [i, [side, z]] of slots.slice(0, rooms).entries()) {
    const x = side * (w - 3)
    p.box(side * 2, 0, z, x, 0, z, Block.Moss)
    p.box(side * 2, 0, z, side * (w - 6), 0, 1, Block.Moss)
    p.place(grovePavilion, [x, 0, z], { use: roles[i], old, overgrown, glow }, side < 0 ? 3 : 1)
  }
  p.cell(bank * (w - 5), 1, cacheZ > 0 ? 2 : 0, Block.GroveGuide + 4 + (p.rotation + turn) % 4)
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
