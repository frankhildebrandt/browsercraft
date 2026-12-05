import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { templePlaza } from '../../parts/rain-temple/plaza'
import { overgrowth, steppedPyramid, type TempleStone } from '../../parts/rain-temple/pyramid'
import { sanctum } from '../../parts/rain-temple/sanctum'

const masonry = {
  Kalkstein: { body: Block.LimestoneAshlar, band: Block.StuccoCornice, accent: Block.JadeInlay, stair: Block.LimestoneStairs },
  Rotputz: { body: Block.Terracotta, band: Block.LimestoneAshlar, accent: Block.JadeInlay, stair: Block.LimestoneStairs },
  Grünstein: { body: Block.Serpentine, band: Block.TuffBricks, accent: Block.SandstoneCarving, stair: Block.StoneStairs },
} as const satisfies Record<string, TempleStone>

const growth = { Freigelegt: .25, Überwuchert: 1 } as const

export default definePrefab({
  id: 'expedition-rain-temple', name: 'Stufentempel der Regenhüter', family: 'rain-temple', site: 'field',
  landmark: true, residents: ['stargazer'], trimOffset: 2,
  profile: { width: 13, length: 14, height: 30, groundProbeReach: 14, maxGroundRelief: 7, requiresAccess: true },
  lore: { stories: [
    'Die Regenhüter zählen keine Jahre, sondern Regenzeiten. Für jede zwanzigste stellen sie eine Stele auf den Hof. Wie viele Stelen schon im Wald versunken sind, weiß niemand mehr.',
    'Der Kamm über dem Tempel ist durchbrochen, damit der Wind hindurchgeht. Pfeift er, sagen die Hüter, dann kommt Regen. Schweigt er zu lange, steigt jemand mit einer Fackel hinauf und horcht.',
    'In der hintersten Kammer steht eine Truhe auf der Steinbank. Wer den Tempel vom Bewuchs befreit, darf hineinsehen. Die meisten kommen mit Feigen zurück und sind trotzdem zufrieden.',
  ] },
}, p => {
  const stone = masonry[p.appearance('Mauerwerk', ['Kalkstein', 'Rotputz', 'Grünstein'])]
  const density = growth[p.appearance('Zustand', ['Freigelegt', 'Überwuchert'])]
  steppedPyramid(p, stone)
  sanctum(p, stone, { comb: 7 })
  overgrowth(p, (tag, x, z) => p.roll(tag, x, z), density)
  templePlaza(p, stone, density > .5 ? Block.MossCobble : stone.band)
})
