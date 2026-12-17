import { Block, Item } from '../../../../../block-ids'
import { cultivatedBed, gardenSurface } from '../../../parts/cultivated-bed'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Ein Bäcker lieh sich hier ein Kraut für die Suppe und vergaß seinen Namen. Am Geschmack erkannte die Gärtnerin noch Jahre später, aus welchem Beet es stammte.',
  ] },
  id: 'garden-4', name: 'Kräuterterrasse', family: 'garden', residents: ['gardener'], site: 'field',
  profile: { width: 5, length: 4, height: 4, groundProbeReach: 7, maxGroundRelief: 5, faceUphill: 'back' }, trimOffset: 3,
}, p => {
  const w = (p.appearance('Breite', [9, 11]) - 1) / 2
  const levels = p.appearance('Ebenen', [2, 3])
  const entry = p.appearance('Aufgang', ['Links', 'Mittig', 'Rechts'])
  const worn = p.appearance('Pflegezustand', ['Gepflegt', 'Verwildert']) === 'Verwildert'
  const path = entry === 'Links' ? 1 - w : entry === 'Rechts' ? w - 2 : 0
  const front = levels + 1
  const { food, stone } = p.palette
  const edging = worn ? Block.MossedAshlar : stone
  p.describe('Ernte', food.name)
  for (let y = 0; y < levels; y++) {
    const edge = front - 3 * y
    p.place(gardenSurface, [0, y, edge - 2], { halfWidth: w, depth: 3, finish: Block.GardenPaving })
    p.place(cultivatedBed, [1 - w, y, edge - 2], { width: path + w - 1, depth: 2, worn })
    p.place(cultivatedBed, [path + 2, y, edge - 2], { width: w - path - 2, depth: 2, worn })
    for (const x of [-w, w]) p.box(x, y + 1, edge - 2, x, y + 1, edge, edging)
    if (y > 0) p.box(path, y, edge + 1, path + 1, y, edge + 1, Block.StoneStairs + (p.rotation + 2) % 4)
  }
  const storeSide = entry === 'Rechts' ? 1 - w : w - 1
  p.treasure(storeSide, 1, front, [{ id: food.item, count: levels + 1 }, { id: Item.Shovel, count: 1 }])
  p.cell(storeSide - Math.sign(storeSide), 1, front, Block.CeramicJug)
  p.cell(storeSide, levels, front - 3 * (levels - 1), Block.StonePlanter)
  approach(p, front + 1, 0, path)
  p.workspot('harvest', path, front - 1, [path === 1 - w ? path + 2 : path - 1, front - 1], 1)
})
