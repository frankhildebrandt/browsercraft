import { Block, Item } from '../../../../../block-ids'
import { cultivatedBed, gardenSurface } from '../../../parts/cultivated-bed'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Wer durchkam, durfte eine Handvoll ernten und sollte einen Samen dalassen. Als der Gründer wiederkehrte, erkannte er kaum eine Pflanze und aß besser denn je.',
  ] },
  id: 'garden-1', name: 'Wanderergärtchen', family: 'garden', residents: ['gardener'], site: 'field',
  profile: { width: 5, length: 4, height: 3, groundProbeReach: 7, maxGroundRelief: 4 }, trimOffset: 0,
}, p => {
  const w = (p.appearance('Beetbreite', [7, 9]) - 1) / 2
  const l = (p.appearance('Beetlänge', [7, 9]) - 1) / 2
  const plan = p.appearance('Beetplan', ['Längsbeete', 'Querbeete', 'Winkelbeete'])
  const worn = p.appearance('Pflegezustand', ['Gepflegt', 'Verwildert']) === 'Verwildert'
  const stoneEdge = p.appearance('Einfassung', ['Trockenmauer', 'Holzzaun']) === 'Trockenmauer'
  const edge = stoneEdge ? Block.StoneHalf : Block.OakFence
  const { food } = p.palette
  p.describe('Ernte', food.name)
  p.place(gardenSurface, [0, 0, -l], { halfWidth: w + 1, depth: 2 * l + 1, finish: Block.RootLoam })
  p.box(-1, 0, -l + 1, 1, 0, l, Block.GardenPaving)
  p.box(-w, 0, l, w, 0, l, Block.GardenPaving)
  p.box(-w - 1, 1, -l, w + 1, 1, -l, edge)
  for (const x of [-w - 1, w + 1]) p.box(x, 1, -l + 1, x, 1, l - 1, edge)
  if (worn) p.cell(w + 1, 1, 0, stoneEdge ? Block.MossCobble : Block.Air)

  for (const x of [-w, 2]) {
    const long = plan === 'Längsbeete' || (plan === 'Winkelbeete' && x < 0)
    if (long) {
      p.place(cultivatedBed, [x, 0, -l + 1], { width: w - 1, depth: 2 * l - 1, worn })
    } else {
      p.box(x, 0, 0, x + w - 2, 0, 0, Block.GardenPaving)
      for (const z of [-l + 1, 1]) p.place(cultivatedBed, [x, 0, z], { width: w - 1, depth: l - 1, worn })
    }
  }
  p.cell(-2, 1, l, Block.UpholsteredBench)
  p.cell(-3, 1, l, Block.CeramicJug)
  p.treasure(2, 1, l, [{ id: food.item, count: worn ? 2 : 4 }, { id: Item.Hoe, count: 1 }])
  approach(p, l + 1)
  p.workspot('harvest', -1, 1, [-2, 1], 1)
})
