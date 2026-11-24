import shelf from '../../../../../blocks/definitions/doors/archive-shelf'
import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { abbeyLancets } from '../abbey/glazing'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'
import type { MonasteryRoom, RootMonasteryPlan } from './plan'

interface MonasteryChamber { room: MonasteryRoom; plan: RootMonasteryPlan; loot: number }

/** Fit the glazing and roof to each room's footprint, with a clear courtyard door. */
export function monasteryRoom(p: PrefabBuilder, { room: { width: w, depth: d, use }, plan, loot }: MonasteryChamber) {
  const chapel = use === 'Kapelle'
  const { stone, condition, panes } = plan
  const height = plan.height + Number(chapel) * 2
  const broken = condition === 'Teilweise eingestürzt' && use !== 'Skriptorium'
  for (let x = -w; x <= w; x++) for (let z = -d; z <= d; z++) p.post(x, 0, z, stone)
  p.box(-w + 1, 1, -d + 1, w - 1, height - 1, d - 1, Block.Air)
  const wall = { height, stone, plinth: Block.MossedAshlar, cornice: Block.CrownAshlar }
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * w, 1, 0], { ...wall, halfSpan: d }, 1)
    p.place(masonryWall, [0, 1, side * d], { ...wall, halfSpan: w })
  }
  p.place(slateGable, [0, 0, 0], { width: w, length: d, eaves: height + 1, wall: stone, breach: broken,
    tile: Block.SlateRoof, underlay: Block.SlateAshlar, flatCourse: Block.BlueSlate })
  p.box(0, 1, d, 0, chapel ? 3 : 2, d, Block.Air)
  p.cell(0, chapel ? 4 : 3, d, Block.BrambleRelief)
  if (chapel) {
    p.place(abbeyLancets, [0, 2, -d], { panes, height: 5, damaged: broken })
    p.place(abbeyLancets, [0, 5, d], { panes, height: 3 })
    for (const side of [-1, 1]) {
      p.place(abbeyLancets, [side * w, 2, -1], { panes, height: 4, damaged: broken && side > 0 }, 1)
      p.cell(side * (w - 1), 1, 1, Block.UpholsteredBench)
    }
    p.cell(0, 1, 1 - d, Block.ArcadePier)
    p.cell(0, 2, 1 - d, Block.QuartzLantern)
    return
  }
  p.cell(-w + 1, 2, d - 1, Block.CopperLantern)
  p.cell(-w + 1, 1, d - 1, Block.CrownAshlar)
  p.box(0, 2, -d, 0, 3, -d, panes[0] + p.rotation % 2)
  if (condition === 'Von Wurzeln durchzogen') {
    p.box(w, 1, -1, w, 3, 0, Block.RootWicker)
    p.cell(w - 1, 1, 0, Block.GlowMoss)
  }
  furnishMonasteryRoom(p, use, w, d, loot)
}

/** Leave each room's central aisle usable, including the scriptorium's hidden shelf. */
function furnishMonasteryRoom(p: PrefabBuilder, use: Exclude<MonasteryRoom['use'], 'Kapelle'>, w: number, d: number, loot: number) {
  switch (use) {
    case 'Skriptorium': {
      p.box(1 - w, 1, -1, w - 1, 3, -1, Block.Bookcase)
      const facing = (p.rotation + 2) % 4
      p.cell(0, 1, -1, shelf.stateId(facing, false, false))
      p.cell(0, 2, -1, shelf.stateId(facing, false, true))
      p.cell(0, 3, -1, Block.BronzeMedallion)
      p.cell(w - 1, 1, 1, Block.DiningTable)
      p.cell(1 - w, 1, 1 - d, Block.WardLantern)
      p.treasure(0, 1, 1 - d, [{ id: Item.SilverIngot, count: loot }, { id: Block.ArchiveShelf, count: 1 }])
      break
    }
    case 'Kräuterkammer':
      p.cell(w - 1, 1, 0, Block.Bench)
      p.cell(w - 1, 1, 1 - d, Block.ClayPlanter)
      p.cell(1 - w, 1, 1 - d, Block.VeilMushroom)
      p.treasure(0, 1, 1 - d, [{ id: Item.Dewcaps, count: loot }, { id: Block.RootLoam, count: 2 }])
      break
    case 'Wärmestube':
      p.cell(0, 1, 1 - d, Block.Furnace)
      p.cell(0, 2, 1 - d, Block.SlateAshlar)
      p.cell(w - 1, 1, 0, Block.DiningTable)
      p.cell(w - 1, 1, 1, Block.WoodenSeat)
      break
    case 'Zelle':
      p.cell(w - 1, 1, 1 - d, Block.WoodenSeat)
      p.cell(w - 1, 1, 2 - d, Block.CeramicJug)
      p.cell(1 - w, 1, 1 - d, Block.FreightCrate)
      break
  }
}
