import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { floorPanel, houseRoof, wallPanel } from '../toolkit'

export type FarmRoom = 'granary' | 'bakehouse' | 'tools' | 'rest'
interface Annex {
  use: FarmRoom
  covering: 'tile' | 'slate'
  worn: boolean
  grain: number
}

/** Place a furnished farm room with an open entrance toward the courtyard. */
export function farmAnnex(p: PrefabBuilder, { use, covering, worn, grain }: Annex) {
  const { beam } = p.palette
  const wall = { halfSpan: 2, height: 3, finish: 'fachwerk', pattern: 'braced',
    condition: worn ? 'patched' : 'kept' } as const
  p.place(floorPanel, [-2, 0, -2], { width: 5, length: 5, finish: use === 'rest' ? 'farmhouse' : 'workshop' })
  p.box(-2, 1, -2, 2, 3, 2, Block.Air)
  for (const side of [-1, 1]) {
    p.place(wallPanel, [0, 1, side * 2], wall)
    p.place(wallPanel, [side * 2, 1, 0], wall, 1)
    for (const z of [-2, 2]) p.box(side * 2, 1, z, side * 2, 3, z, beam)
    p.cell(side * 2, 2, 0, Block.OakWindow + (p.rotation + 1) % 2)
  }
  if (worn) p.cell(1, 1, -2, Block.MossedAshlar)
  p.box(0, 1, 2, 0, 2, 2, Block.Air)
  p.place(houseRoof, [0, 4, 0], { halfWidth: 2, halfLength: 2, slope: use === 'granary' ? .85 : .65,
    covering: use === 'granary' ? 'thatch' : covering, form: 'gable' })
  p.cell(-1, 1, -1, Block.WoodPaneling)
  p.cell(-1, 2, -1, Block.CopperLantern)
  switch (use) {
    case 'granary':
      p.treasure(0, 1, -1, [{ id: Item.Windgrain, count: grain }, { id: Block.HayBale, count: 2 }])
      p.cell(1, 1, -1, Block.HayBale)
      break
    case 'bakehouse':
      p.cell(0, 1, -1, Block.WoodPaneling)
      p.cell(0, 2, -1, Block.WindgrainLoaf)
      p.cell(1, 1, -1, Block.Furnace)
      p.box(1, 4, -1, 1, 6, -1, Block.FlemishBrick)
      break
    case 'tools':
      p.cell(0, 1, -1, Block.Bench)
      p.cell(1, 1, -1, Block.FreightCrate)
      break
    case 'rest':
      p.cell(0, 1, -1, Block.UpholsteredBench)
      p.cell(1, 1, -1, Block.CeramicJug)
      break
  }
}

/** Draw rows of forage between the main paths and the field's fence. */
export function farmRows(p: PrefabBuilder, { length, rows, primary, mixed }: {
  length: number; rows: number; primary: number; mixed: boolean
}) {
  for (let x = 0; x < rows; x++) {
    p.box(x, 0, 0, x, 0, length - 1, Block.TilledEarth)
    for (let z = 0; z < length; z++) {
      const crop = (x + z) % 3 === 0 && mixed ? Block.SaltbeanBramble : primary
      p.cell(x, 1, z, crop)
    }
  }
  p.box(-1, 1, -1, rows, 1, -1, Block.OakFence)
  p.box(rows, 1, 0, rows, 1, length - 1, Block.OakFence)
}
