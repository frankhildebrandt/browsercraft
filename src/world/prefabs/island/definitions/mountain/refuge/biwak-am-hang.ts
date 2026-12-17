import { Block, Item } from '../../../../../block-ids'
import { refugeLanding } from '../../../parts/mountain-refuge'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Ein Wanderer verlor im Biwak seinen Schlafsack. Er bekam von jedem Gast eine Lage Kleidung geliehen. Am Morgen musste er fünf Leute wecken, um sie wieder richtig zu verteilen.',
    'Die erste Decke hier nähte man aus den Mänteln von sieben Wanderern. Mein Großvater erkannte seinen Ärmel noch Jahre später.',
  ] },
  id: 'refuge-1', name: 'Biwak am Hang', family: 'refuge', residents: ['warden'], site: 'mountain',
  profile: { width: 3, length: 3, height: 5, groundProbeReach: 6, maxGroundRelief: 9,
    faceUphill: 'back', requiresAccess: true }, trimOffset: 0,
}, p => {
  const w = (p.appearance('Breite', [5, 7]) - 1) / 2
  const l = (p.appearance('Länge', [5, 7]) - 1) / 2
  const screen = p.appearance('Wetterschutz', ['Offene Nische', 'Steinerne Windblende']) === 'Steinerne Windblende'
  const timber = p.appearance('Dachdeckung', ['Holzschindeln', 'Schieferplatten']) === 'Holzschindeln'
  const repaired = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  const mats = p.appearance('Liegeplätze', [1, 2])
  const { stone, wood } = p.palette
  refugeLanding(p, w, l)
  const pitch = timber ? Block.ShinglePitch : Block.SlateRoof
  const ridge = timber ? Block.ShingleRidge : Block.SlateRidge
  for (let x = -w - 1; x <= w + 1; x++) {
    const y = 2 + w + 1 - Math.abs(x)
    const type = x === 0 ? ridge + (p.rotation + 1) % 4 : pitch + (p.rotation + (x < 0 ? 3 : 1)) % 4
    p.box(x, y, -l - 1, x, y, l + 1, type)
    p.box(x, y - 1, -l - 1, x, y - 1, l + 1, p.palette.beam)
    if (Math.abs(x) > w) continue
    p.box(x, 1, -l, x, y - 2, -l, x % 2 ? wood : Block.WeatheredBarnBoards)
    if (Math.abs(x) === w) p.box(x, 1, -l, x, y - 1, l, stone)
  }
  p.cell(0, 2, -l, Block.BirchWindow + p.rotation % 2)
  if (repaired) p.cell(-w, 2, 1, Block.WeatheredBarnBoards)
  if (screen) p.box(1, 1, l, w - 1, 2, l, stone)
  p.cell(1 - w, 1, 1 - l, Block.WoodenSeat)
  p.cell(1 - w, 1, 0, Block.BlueCarpet)
  if (mats === 2) p.cell(w - 1, 1, 0, Block.BlueCarpet)
  p.cell(w - 1, 1, 1 - l, Block.CeramicJug)
  p.treasure(1, 1, 1, [{ id: Block.RopeCoil, count: 1 }, { id: Item.Rod, count: 3 }, { id: Block.CopperLantern, count: 1 }])
})
