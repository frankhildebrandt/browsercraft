import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { sculpt } from '../../drawing/sculpt'
import { forms, grainOf } from './forms'

const REACH = 10
const TOP = 16
/** Layers of sand and iron from the bottom up. */
const strata = [B.ScarRock, B.Ruststone, B.AmberClay, B.Sandstone, B.RedClay, B.Sandstone, B.DuneSand, B.ScarRock]

/** The front face of the rock: the foremost row of every column and height, if any. */
export type RockFace = (x: number, y: number) => number | undefined

/** Stand the rock on the natural ground with wavy layers and remember its face for the painters. */
export function rock(p: IslandPrefab, shape: keyof typeof forms, seed: number): RockFace {
  const face = new Map<string, number>()
  sculpt(p, [-REACH, 0, -REACH + 2], [REACH, TOP, REACH - 2], (x, y, z) => {
    const grain = grainOf(x, y, z, seed)
    if (!forms[shape](x, y, z, grain)) return
    face.set(`${x},${y}`, z)
    return strata[Math.floor((y + x * .22 + grain) / 2 + strata.length) % strata.length]
  })
  return (x, y) => face.get(`${x},${y}`)
}
