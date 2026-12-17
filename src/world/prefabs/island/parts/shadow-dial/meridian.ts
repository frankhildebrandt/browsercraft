import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stairFlight } from '../toolkit'

/** A pierced meridian blade carries a public stair up to the sighting ring. */
export function meridianStair(p: PrefabBuilder, rise: number) {
  const summit = 9 - rise
  p.place(stairFlight, [-1, 0, 9], { width: 3, rise, finish: 'desert' })
  for (const x of [-2, 2]) {
    for (let step = 1; step <= rise; step++) {
      const z = 9 - step
      p.box(x, 1, z, x, step, z, B.AmberClay)
      p.cell(x, step, z, B.SunstoneBrick)
      p.cell(x, step + 1, z, B.SandstoneAshlarHalf)
      if (step % 4 === 0) p.cell(x, step + 1, z, B.BrassPanel)
    }
  }
  p.box(-2, 1, summit - 3, 2, rise, summit - 1, B.AmberClay)
  p.box(-2, rise, summit - 3, 2, rise, summit - 1, B.CompassMosaic)
  for (const x of [-2, 2]) p.box(x, rise + 1, summit - 3, x, rise + 1, summit, B.CopperFence)
  for (let level = 5; level < rise - 2; level += 4) {
    p.box(-2, level, summit - 3, 2, level, summit - 3, B.SandstoneCarving)
    p.box(-2, level + 1, summit - 1, 2, level + 2, summit - 1, B.Air)
  }
  for (const z of [2, 3, 4]) {
    const crown = z === 3 ? 4 : 3
    p.box(-2, 1, z, 2, crown, z, B.Air)
    for (const x of [-2, 2]) p.cell(x, crown + 1, z, B.TravertineTile)
  }
  for (const x of [-2, 2]) {
    for (const z of [1, 5]) p.box(x, 1, z, x, 3, z, B.SandstoneAshlar)
    p.cell(x, 5, 3, B.CarvedKeystone)
    for (let z = summit - 2; z < 0; z++) {
      p.cell(x, 8, z, B.SandstoneCarving)
      if (z % 3 === 0) p.cell(x, 9, z, B.GreenCeramic)
    }
  }
  p.place(sightRing, [0, rise, summit - 3], undefined)
  p.cell(0, rise + 1, summit - 2, B.HourDial)
}

/** Hammered copper outlines a hollow sun. A brass spindle holds its glowing core in place. */
function sightRing(p: PrefabBuilder) {
  for (let y = -3; y <= 3; y++) {
    for (let x = -3; x <= 3; x++) {
      const radius = Math.hypot(x, y)
      if (radius < 2.45 || radius > 3.61) continue
      p.cell(x, 4 + y, 0, x === 0 || y === 0 ? B.GoldFiligree : B.OxidizedCopper)
    }
  }
  p.box(0, 1, 0, 0, 3, 0, B.CopperFence)
  p.cell(0, 4, 0, B.Sunlens)
  for (const side of [-1, 1]) {
    p.cell(side * 4, 4, 0, B.BrassPanel)
    p.cell(side * 5, 4, 0, B.SandstoneAshlarHalf)
    p.cell(side * 3, 6, 0, B.BrassPanel)
    p.cell(side * 3, 7, 0, B.GoldFiligree)
  }
  p.cell(0, 8, 0, B.GoldFiligree)
  p.cell(0, 9, 0, B.MemorialFinial)
}
