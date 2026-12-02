import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'
import { landwardSteps } from '../signal-station/quarters'

/** Enclose the long refectory in limewash above a plinth of grey ashlar. */
export function hospiceHouse(p: PrefabBuilder) {
  p.box(-13, 1, -5, 13, 16, 5, B.Air)
  p.box(-13, 0, -5, 13, 0, 5, B.LarchParquet)
  for (const z of [-5, 5]) {
    p.box(-13, 1, z, 13, 6, z, B.LimestoneAshlar)
    p.box(-13, 1, z, 13, 1, z, B.SlateAshlar)
    p.box(-13, 6, z, 13, 7, z, B.LimestoneAshlar)
    p.box(-13, 7, z + Math.sign(z), 13, 7, z + Math.sign(z), B.StuccoCornice)
    for (const x of [-11, -7, -3, 3, 7, 11]) {
      p.box(x, 2, z, x + 1, 4, z, B.BirchWindow + p.rotation % 2)
      p.box(x - 1, 2, z, x - 1, 4, z, B.RedwoodBoards)
      p.cell(x, 5, z, B.PlasterMolding)
      p.box(x, 1, z + Math.sign(z), x + 1, 1, z + Math.sign(z), B.StoneHalf)
    }
  }
  for (const x of [-13, 13]) {
    p.box(x, 1, -5, x, 6, 5, B.LimestoneAshlar)
    for (const z of [-5, 5]) {
      p.box(x, 1, z, x, 6, z, B.GraniteAshlar)
      p.box(x, 2, z - Math.sign(z) * 2, x, 4, z - Math.sign(z) * 2, B.PilgrimWindow + (p.rotation + 1) % 2)
    }
    p.box(x, 2, 0, x, 5, 0, B.AmberAbbeyWindow + (p.rotation + 1) % 2)
  }
  for (const x of [-10, -5, 0, 5, 10]) {
    p.box(x, 6, -4, x, 6, 4, B.LarchLog)
    for (const z of [-4, 4]) p.box(x, 5, z, x, 5, z - Math.sign(z), B.LarchBoards)
  }
  p.place(houseRoof, [0, 7, 0], { halfWidth: 5, halfLength: 13, covering: 'slate', form: 'gable', slope: .68 }, 1)
  for (const x of [-9, -6]) {
    p.box(x, 5, -2, x + 1, 12, -1, B.GraniteAshlar)
    p.box(x, 13, -2, x + 1, 13, -1, B.SlateAshlarHalf)
  }
  for (let z = 6; z <= 9; z++) {
    for (let x = -4; x <= 4; x++) p.post(x, 0, z, B.GraniteAshlar)
    p.box(-4, 1, z, 4, 5, z, B.Air)
    for (const x of [-4, 4]) p.box(x, 1, z, x, 4, z, B.SlateAshlar)
  }
  p.box(-4, 1, 9, 4, 4, 9, B.LimestoneAshlar)
  p.box(-1, 1, 9, 1, 3, 9, B.Air)
  p.box(-2, 1, 9, 2, 2, 9, B.Air)
  for (const x of [-3, 3]) {
    p.box(x, 1, 9, x, 3, 9, B.GraniteColumn)
    p.cell(x, 4, 9, B.MarbleFrieze)
    p.cell(x, 4, 10, B.CopperLantern)
  }
  p.box(-2, 4, 9, 2, 4, 9, B.SlateAshlar)
  p.cell(0, 4, 10, B.CarvedKeystone)
  p.box(1, 1, 5, 3, 3, 5, B.Air)
  p.cell(-3, 1, 7, B.UpholsteredBench)
  p.cell(-3, 3, 7, B.CopperLantern)
  p.cell(3, 3, 8, B.CopperLantern)
  p.place(houseRoof, [0, 5, 7], { halfWidth: 4, halfLength: 2, covering: 'tile', form: 'gable' })
  p.place(landwardSteps, [0, 0, 9], { run: 1 })
}
