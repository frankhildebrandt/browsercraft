import { Block, Item } from '../../../../../block-ids'
import { entranceSteps } from '../../../parts/entrance-steps'
import { woodlandWorkShelter } from '../../../parts/woodland-work-shelter'
import { definePrefab } from '../../../prefab-design'

const arrangements = { 'Offener Holzstand': 'open', Windfang: 'screened', Lagerschuppen: 'enclosed' } as const

export default definePrefab({
  lore: { stories: [
    'Im Waldschuppen hing eine stumpfe Axt für Gäste. Ein fremder Gast schliff sie, statt zu hacken. Als er im nächsten Sturm zurückkam, wartete schon ein trockener Stapel auf ihn.',
  ] },
  id: 'woodland-hut-1', name: 'Waldschuppen', family: 'woodland-hut', residents: ['forester'], site: 'forest',
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 6 }, trimOffset: 0,
}, p => {
  const walls = arrangements[p.appearance('Aufbau', ['Offener Holzstand', 'Windfang', 'Lagerschuppen'])]
  const gabled = p.appearance('Dachform', ['Pultdach', 'Giebeldach']) === 'Giebeldach'
  const side = p.appearance('Holzseite', ['West', 'Ost']) === 'West' ? -1 : 1
  const length = p.appearance('Holzvorrat', [2, 3, 4])
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Bemoost']) === 'Bemoost'
  const { beam, wood } = p.palette
  const w = p.width - 1, l = p.length - 1
  const stack = side * (w - 1)

  p.place(woodlandWorkShelter, [0, 0, 0], { width: w, length: l, roofTile: worn ? Block.WoodPaneling : wood, gabled, side, walls })
  p.box(stack, 1, 1 - l, stack, 1, length - l, beam)
  p.box(stack, 2, 1 - l, stack, 2, Math.min(0, length - l - 1), beam)
  p.cell(-stack, 1, 0, Block.Bench)
  p.treasure(-stack, 1, 1 - l, [{ id: Item.Rod, count: 4 }, { id: wood, count: length + 2 }, { id: Block.RopeCoil, count: 1 }])
  p.cell(-stack, 2, 1 - l, Block.PaperLantern)
  if (worn) p.cell(side * w, 1, l - 1, Block.ShelfFungus)
  p.place(entranceSteps, [-1, 0, l + 1], { width: 2 })
})
