import { Block, Item } from '../../../../../block-ids'
import { abbeyLancets } from '../../../parts/abbey/glazing'
import { arch } from '../../../parts/arch'
import { masonryWall } from '../../../parts/masonry-wall'
import { approach } from '../../../parts/regional/fittings'
import { slateGable } from '../../../parts/slate-gable'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Das Dach der Waldkapelle brach über der letzten Bank ein. Der Küster rückte sie unter den freien Himmel. Von da an kam der erste Besucher stets zum Sonnenaufgang.',
  ] },
  id: 'woodland-ruin-5', name: 'Waldkapelle', family: 'woodland-ruin', site: 'forest',
  profile: { width: 3, length: 5, height: 7, groundProbeReach: 7, requiresAccess: true }, trimOffset: 4,
}, p => {
  const w = (p.appearance('Kapellenbreite', [5, 7]) - 1) / 2
  const l = (p.appearance('Kapellentiefe', [7, 9]) - 1) / 2
  const form = p.appearance('Kapellenform', ['Geschlossener Chor', 'Wegkapelle mit Vorhalle', 'Offene Waldapsis'])
  const roof = p.appearance('Dachzustand', ['Erhalten', 'Moosig', 'Dachrest'])
  const old = p.appearance('Baualter', ['Älterer Bruchstein', 'Später Quaderbau']) === 'Älterer Bruchstein'
  const hue = p.appearance('Fensterbild', ['Bernstein', 'Waldgrün', 'Violett'])
  const sealed = p.appearance('Weggabe', ['Offener Wandvorrat', 'Nische hinter dem Dornsiegel']) === 'Nische hinter dem Dornsiegel'
  const main = hue === 'Bernstein' ? Block.RootAmberGlass : hue === 'Waldgrün' ? Block.RootGreenGlass : Block.RootVioletGlass
  const glass = [main, Block.RootGreenGlass, Block.RootAmberGlass] as const
  const stone = old ? Block.MossCobble : Block.CrownAshlar
  const front = form === 'Wegkapelle mit Vorhalle' ? l + 2 : l
  const h = form === 'Offene Waldapsis' ? 4 : 5
  for (let x = -w; x <= w; x++) for (let z = -l; z <= front; z++) {
    p.post(x, 0, z, stone)
    p.box(x, 1, z, x, Math.max(h, p.ground(x, z)), z, Block.Air)
  }
  const wall = { height: h, stone, plinth: Block.MossedAshlar, cornice: Block.CrownAshlar }
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * w, 1, 0], { ...wall, halfSpan: l }, 1)
    p.box(side * w, 2, -1, side * w, 3, -1, main + (p.rotation + 1) % 2)
  }
  p.place(masonryWall, [0, 1, -l], { ...wall, halfSpan: w })
  p.place(abbeyLancets, [0, 2, -l], { panes: glass, height: h - 1, damaged: roof === 'Dachrest' })
  if (form !== 'Offene Waldapsis') {
    p.place(masonryWall, [0, 1, l], { ...wall, halfSpan: w })
    p.box(0, 1, l, 0, 2, l, Block.Air)
    p.cell(0, 3, l, Block.BrambleRelief)
  }
  if (form === 'Wegkapelle mit Vorhalle') {
    p.place(arch, [0, 0, front], { halfWidth: w, height: 3, material: stone })
    p.box(-1, 1, front, 1, 2, front, Block.Air)
    p.cell(0, 4, front, main + p.rotation % 2)
    for (const x of [-w, w]) p.box(x, 4, l, x, 4, front, Block.SlateAshlar)
  }
  if (roof === 'Dachrest') {
    p.place(slateGable, [0, 0, -l + 1], { width: w, length: 1, eaves: h + 1, wall: stone })
    const side = p.roll(285) > .5 ? 1 : -1
    p.box(side * w, 3, l - 2, side * w, h, l - 1, Block.Air)
    p.cell(side * w, 3, l - 2, Block.MossCarpet)
  } else {
    const extra = (front - l) / 2
    p.place(slateGable, [0, 0, extra], { width: w, length: l + extra, eaves: h + 1, wall: stone,
      tile: old ? Block.SlateRoof : Block.ClayRoof, flatCourse: old ? Block.BlueSlate : Block.ClayRoofTile })
    if (roof === 'Moosig') p.box(0, h + 1 + Math.ceil(w / 2), -1, 0, h + 1 + Math.ceil(w / 2), 1, Block.MossCarpet)
  }
  for (const side of [-1, 1]) {
    p.cell(side * (w - 1), 1, 1, Block.UpholsteredBench)
    p.cell(side * (w - 1), 1, -l + 1, Block.WardLantern)
  }
  if (sealed) {
    for (const x of [-1, 1]) p.box(x, 1, -l + 1, x, 2, -l + 2, stone)
    p.cell(0, 2, -l + 2, Block.BrambleRelief)
    p.cell(0, 1, -l + 2, Block.BrambleSeal)
  }
  p.treasure(0, 1, -l + 1, [{ id: Item.Firestarter, count: 1 }, { id: Block.CopperLantern, count: 1 },
    { id: Item.Dewcaps, count: 2 + Math.floor(p.roll(284) * 4) }])
  approach(p, front + 1)
})
