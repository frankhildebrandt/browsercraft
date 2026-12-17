import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { colony, pearlPocket } from '../../../parts/reef-bank'

export default definePrefab({
  lore: { stories: [
    'Der Mond schien so hell durch den Bogen, dass ein Steuermann ihn für die Hafeneinfahrt hielt. Eine Taucherin winkte ihn zurück. Seither lernte hier jeder Lotse auch die Unterwasserkarte.',
  ] },
  id: 'reef-4', name: 'Mondkorallenbogen', family: 'reef', site: 'reef',
  profile: { width: 6, length: 3, height: 6, groundProbeReach: 6, waterBody: 'ocean' }, trimOffset: 3,
}, p => {
  const crown = p.appearance('Scheitelhöhe', [3, 4, 5])
  const span = p.appearance('Öffnung', [2, 3, 4])
  for (let x = -span; x <= span; x++) {
    const edge = Math.abs(x) === span
    const top = crown - Number(Math.abs(x) >= 2 && crown > 3)
    for (const z of [-1, 0, 1]) {
      if (edge) p.post(x, top, z, Block.TideLimestone)
      else p.cell(x, top, z, Block.TideLimestone)
      if (Math.abs(x) === 2 && crown > 3) p.cell(x, crown, z, Block.TideLimestone)
    }
    if (x % 2 === 0) p.cell(x, (Math.abs(x) === 2 ? crown : top) + 1, 0, Block.FanCoral)
  }
  p.box(1 - span, 0, -1, span - 1, 2, 1, Block.Water)
  for (const x of [-span - 1, span + 1]) for (let z = -2; z <= 2; z++) {
    colony(p, x, z, 3 - Math.abs(z), Block.Coral, Block.TubeCoral)
  }
  pearlPocket(p, span, -2)
})
