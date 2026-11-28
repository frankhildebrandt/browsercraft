import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const sizes = ['Klein', 'Gross'] as const
const roofs = ['Holz', 'Schiefer', 'Kupfer'] as const
const lights = ['Laterne', 'Feuer', 'Fenster'] as const

/** Half-width of the timber hut. The dock and the walk stay on the center line. */
export function hutHalf(size: typeof sizes[number]) {
  return size === 'Gross' ? 3 : 2
}

export function shingleHalf(name: typeof roofs[number]) {
  if (name === 'Schiefer') return Block.SlateShingleHalf
  if (name === 'Kupfer') return Block.CopperShingleHalf
  return Block.CedarShingleHalf
}

export function shingleQuarter(name: typeof roofs[number]) {
  if (name === 'Schiefer') return Block.SlateShingleQuarter
  if (name === 'Kupfer') return Block.CopperShingleQuarter
  return Block.CedarShingleQuarter
}

export default definePrefab({
  lore: { stories: [
    'Im Wind klangen die losen Bretter des Stegs wie geflüsterte Namen. Ein Mädchen lernte jede Stimme kennen und konnte bald im Dunkeln sagen, welche Planke repariert werden musste.',
  ] },
  id: 'shore-pavilion-9', name: 'Hütte am Flüstersteg', family: 'shore-pavilion', site: 'shore',
  profile: { width: 6, length: 7, height: 8, groundProbeReach: 8, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true },
  trimOffset: 0,
}, p => {
  const size = p.appearance('Größe', sizes)
  const roofName = p.appearance('Dach', roofs)
  const light = p.appearance('Licht', lights)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const w = hutHalf(size)
  const half = shingleHalf(roofName)
  const quarter = shingleQuarter(roofName)

  p.box(-w - 1, 0, 1, w + 1, 0, 4, Block.Stone)
  p.box(-1, 0, 4, 1, 0, 4, Block.TimberCourseHalf + 2)
  p.box(-1, 0, -4, 1, 0, 0, Block.DockCourseHalf + 2)
  p.box(-3, 0, -4, -2, 0, -1, Block.Water)
  p.box(2, 0, -4, 3, 0, -1, Block.Water)

  p.box(-w, 1, 1, -w, 3, 3, Block.Log)
  p.box(w, 1, 1, w, 3, 3, Block.Log)
  p.box(-w, 1, 1, w, 3, 1, Block.Log)
  p.box(-w, 1, 3, w, 3, 3, Block.Log)
  for (let x = -w; x <= w; x++) {
    const top = 4 + w - Math.abs(x)
    for (let y = 4; y < top; y++) p.box(x, y, 1, x, y, 3, half + 2)
    p.box(x, top, 1, x, top, 3, quarter)
  }
  p.box(-w - 1, 4, 1, -w - 1, 4, 3, quarter)
  p.box(w + 1, 4, 1, w + 1, 4, 3, quarter)
  p.cell(w, 2, 2, Block.AmberAbbeyWindow)
  p.cell(-w, 2, 2, Block.AmberAbbeyWindow)
  p.cell(w, 1, 2, Block.TimberCourseQuarter + 3)
  p.cell(-w, 1, 2, Block.TimberCourseQuarter + 3)
  p.cell(1, 2, 2, Block.CopperLantern)

  p.box(-w - 1, 1, 3, -w - 1, 1, 5, Block.OakFence)
  for (const z of [-3, -1]) {
    p.box(-2, 0, z, -2, 2, z, Block.Log)
    p.box(2, 0, z, 2, 2, z, Block.Log)
  }
  p.box(-2, 1, -4, -2, 1, -2, Block.OakFence)
  p.box(3, 1, -3, 4, 1, -2, Block.Boards)
  p.box(3, 2, -3, 4, 2, -2, quarter)
  p.box(w + 1, 1, 2, w + 2, 2, 3, Block.Boards)
  p.box(w + 1, 3, 2, w + 2, 3, 3, quarter)

  p.box(0, 1, -4, 0, 3, 4, Block.Air)
  p.box(1, 1, 4, 1, 3, 4, Block.Air)
  p.cell(-2, 3, -3, Block.GlowMoss)
  p.cell(3, 1, 4, Block.FreightCrate)
  p.cell(3, 1, 5, Block.CeramicJug)
  if (light === 'Laterne') p.cell(-1, 2, 4, Block.PaperLantern)
  if (light === 'Feuer') p.cell(-2, 1, 5, Block.Campfire)
  if (light === 'Fenster') p.cell(w, 2, 1, Block.AmberAbbeyWindow)
  if (sealed) p.cell(0, 1, -4, Block.OakGate + p.rotation % 2)
  approach(p, 5)
  p.treasure(2, 1, 4, [
    { id: Item.GreyBarley, count: w },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 1)
  p.describe('Hoflänge', 8)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 2)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', -4)
  p.describe('StandX', 1)
  p.describe('StandY', 1)
  p.describe('StandZ', 4)
  p.describe('KistenX', 2)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 4)
  p.describe('MoosX', -2)
  p.describe('MoosY', 3)
  p.describe('MoosZ', -3)
})
