import { Block, Item } from '../../../../../block-ids'
import { refugeShell } from '../../../parts/mountain-refuge'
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
  refugeShell(p, { halfWidth: w, halfLength: l, tile: timber ? Block.OakRoof : Block.SlateRoof,
    flatCourse: timber ? wood : Block.BlueSlate, timber, repaired })
  if (screen) p.box(1, 1, l, w - 1, 2, l, stone)
  p.cell(1 - w, 1, 1 - l, Block.WoodenSeat)
  p.cell(1 - w, 1, 0, Block.BlueCarpet)
  if (mats === 2) p.cell(w - 1, 1, 0, Block.BlueCarpet)
  p.cell(w - 1, 1, 1 - l, Block.CeramicJug)
  p.treasure(1, 1, 1, [{ id: Block.RopeCoil, count: 1 }, { id: Item.Rod, count: 3 }, { id: Block.CopperLantern, count: 1 }])
})
