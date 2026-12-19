import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { BOULDER, LEAN, type forms } from './forms'
import type { RockFace } from './rock'

/** A line of painted signs from t = 0 to 1 across the face of the rock; its middle holds the light. */
type Trail = (t: number) => readonly [x: number, y: number]

const trails: Record<keyof typeof forms, Trail> = {
  Windbogen: t => [-6.4 * Math.cos(Math.PI * t), 1.5 + 7 * Math.sin(Math.PI * t)],
  Pilzfelsen: t => [1 + (t - .5) * 10, 9.4 - 1.6 * Math.abs(t - .5)],
  Wackelstein: t => [(t - .5) * 12 * LEAN[1], BOULDER + (t - .5) * 12 * LEAN[0]],
}

export const pigments = {
  Sterne: [B.PlasterSun, B.PlasterWing, B.PlasterComb],
  Flechtband: [B.SgraffitoBraid, B.PlasterWing],
  Sternlicht: [B.PlasterComb, B.FrostBeacon],
}

/** Paint every second step of the trail and set the light of the Stillen into its middle. */
export function signs(p: IslandPrefab, shape: keyof typeof forms, face: RockFace, pigment: readonly number[]) {
  const steps = 14
  for (let step = 1; step < steps; step += 2) {
    const [x, y] = trails[shape](step / steps).map(Math.round)
    const z = face(x, y)
    if (z !== undefined) p.cell(x, y, z, step * 2 === steps ? B.FrostBeacon : pigment[(step >> 1) % pigment.length])
  }
}
