import { Block } from '../../../block-ids'
import { WATERLINE } from '../../../ocean'
import type { IslandPrefab } from '../island-prefab'
import { joinLanding, landwardJoin, tidalFrontage } from './stone-landing'

interface Seawall {
  span: number
  length: number
  stone: number
  bend?: number
  breach?: number
}

/** Lay a two-wide approach to a curved crest, following the actual shoreline and local water level. */
export function breakwater(p: IslandPrefab, { span, length, stone, bend = 0, breach }: Seawall) {
  const shore = tidalFrontage(p, 0)
  if (shore === undefined) return
  const y = WATERLINE + 1 - p.y
  const join = landwardJoin(p, 0, shore, y)
  if (!join) return
  const end = shore + length
  const line = (x: number) => end + Math.round(bend * (x / span) ** 2)
  p.describe('Wasserzugang', shore)
  for (let z = shore; z < end; z++) for (const x of [0, 1]) p.post(x, y, z, stone)
  for (let x = -span; x <= span; x++) {
    const z = line(x)
    const gap = breach !== undefined && Math.abs(x - breach) <= 1
    for (let step = -1; step <= 3; step++) {
      const lower = step === -1 || step >= 2
      const top = y - (lower ? Math.abs(step - 1) : 0) - (gap ? 2 : 0)
      if (p.ground(x, z + step) > top) continue
      p.post(x, top, z + step, lower || gap ? Block.FjordShingle : stone)
    }
  }
  joinLanding(p, 0, shore, y, join, Block.StoneStairs, stone)
  return { y, end, line }
}
