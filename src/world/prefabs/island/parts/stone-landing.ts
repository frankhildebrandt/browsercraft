import { Block } from '../../../block-ids'
import { WATERLINE } from '../../../ocean'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder } from '../prefab-builder'

/** Find two open coastal columns past a landing instead of ending the stairs on dry rock. */
export function tidalFrontage(p: IslandPrefab, x: number) {
  const wet = (lane: number, z: number) => p.ground(lane, z) + p.y < WATERLINE
  for (let z = 0; z <= p.design.profile.groundProbeReach + 5; z++) {
    if (![x, x + 1].every(lane => wet(lane, z) && wet(lane, z + 1))) continue
    if ([2, 3, 4, 5, 6, 7].every(offset => wet(x, z + offset) || wet(x + 1, z + offset))) return z
  }
}

/** Grade a two-wide masonry step or apron, with clearance for a standing player. */
export function landingCourse(p: PrefabBuilder, x: number, z: number, y: number, block: number) {
  for (const lane of [x, x + 1]) {
    p.post(lane, y - 1, z, p.palette.stone)
    p.box(lane, y + 1, z, lane, Math.max(p.ground(lane, z), y + 2), z, Block.Air)
  }
  p.box(x, y, z, x + 1, y, z, block)
}

/** Find a dry approach both lanes can meet with at most one stair per column. */
export function landwardJoin(p: IslandPrefab, x: number, start: number, deck: number) {
  for (let run = 1; run <= 7; run++) {
    const z = start - run
    const y = p.ground(x, z)
    const other = p.ground(x + 1, z)
    if (y + p.y <= WATERLINE || other + p.y <= WATERLINE || Math.abs(other - y) > 1) continue
    if (Math.abs(deck - y) < run) return { z, y }
  }
}

/** Meet the selected inland ground and register access facing away from the water. */
export function joinLanding(p: IslandPrefab, x: number, start: number, deck: number, end: { z: number; y: number }, stair: number, coping: number) {
  let y = deck
  for (let z = start - 1; z > end.z; z--) {
    const step = Math.sign(end.y - y)
    const direction = (p.rotation + (step > 0 ? 2 : 0)) % 4
    landingCourse(p, x, z, y + Math.max(0, step), step ? stair + direction : coping)
    y += step
  }
  p.place(back => back.access(0, 0), [x, 0, end.z], undefined, 2)
}
