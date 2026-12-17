import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { masonryWall } from '../../../parts/masonry-wall'
import { sluiceAndBasin } from '../../../parts/sluice-and-basin'
import { landwardSteps } from '../../../parts/signal-station/quarters'
import { slateGable } from '../../../parts/slate-gable'

export default definePrefab({
  lore: { stories: [
    'Im Pumpenhaus hörte ein Lehrling einen Schlag zwischen den Kolbenhüben. Ein Stein klemmte im Einlass. Nach der Reparatur konnte er die Maschine allein an ihrem Rhythmus warten.',
  ] },
  id: 'shore-tower-1', name: 'Pumpenhaus am Strand', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 3, length: 2, height: 4, groundProbeReach: 7, maxGroundRelief: 6,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 0,
}, p => {
  const { width: w, length: l, height: h, palette: { trim } } = p
  const course = p.appearance('Wasserlauf', ['Offene Rinne', 'Gedeckter Kanal', 'Doppelbecken'])
  const side = p.appearance('Ablassseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const worn = p.appearance('Erhaltung', ['Gepflegt', 'Salzgezeichnet']) === 'Salzgezeichnet'
  const slate = p.appearance('Dachdeckung', ['Schiefer', 'Tonziegel']) === 'Schiefer'
  const stone = worn ? Block.TideLimestone : Block.FlemishBrick
  const sill = worn ? Block.MossedAshlar : Block.SlateAshlar
  const rear = l - 2, front = -l - 2, drain = side * (w - 1)
  const wall = { height: h - 1, stone, plinth: sill, cornice: trim }

  for (let x = -w; x <= w; x++) {
    for (let z = front; z <= rear + 1; z++) p.post(x, 0, z, Block.SlateAshlar)
  }
  p.box(-w, 1, front, w, h - 1, rear + 1, Block.Air)
  for (const end of [-1, 1]) {
    p.place(masonryWall, [0, 1, end * l - 2], { ...wall, halfSpan: w })
    p.place(masonryWall, [end * w, 1, -2], { ...wall, halfSpan: l }, 1)
    p.cell(end * w, 2, -2, Block.CopperWindow + (p.rotation + 1) % 2)
    p.box(-1, 1, end * l - 2, 1, 2, end * l - 2, Block.Air)
  }
  p.place(slateGable, [0, 0, -2], { width: w, length: l, eaves: h, wall: stone,
    tile: slate ? Block.SlateRoof : Block.ClayRoof, underlay: slate ? Block.SlateAshlar : Block.FlemishBrick })
  p.box(-1, 0, front, 1, 0, rear + 1, Block.SlateMosaic)
  p.place(landwardSteps, [0, 0, 0], { run: -front + 1 }, 2)
  p.place(sluiceAndBasin, [drain, 0, rear], { covered: course === 'Gedeckter Kanal', double: course === 'Doppelbecken', sill })
  p.cell(drain, 2, rear, Block.Air)

  p.cell(-drain, 1, front + 1, Block.Bench)
  p.cell(-drain, 2, -2, Block.CopperLantern)
  p.treasure(-drain, 1, rear - 1, [{ id: Block.RopeCoil, count: 1 }, { id: Item.CopperIngot, count: 1 + Math.floor(p.roll(25) * 3) }])
  p.cell(drain, 1, rear - 2, Block.OxidizedCopper)
  p.cell(drain, 2, rear - 2, Block.CopperFence)
  p.workspot('watch', side, rear - 1, [drain, rear], 1)
})
