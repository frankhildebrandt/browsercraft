import { Block as B } from '../../../../block-ids'
import { resonanceBowlId, resonancePitches } from '../../../../../blocks/families/resonance-bowl'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { column, eachColumn } from '../../drawing/sculpt'
import { DAIS } from './plan'

const { radius, top } = DAIS

/** A round floor, one half step up at its rim and another inside, inlaid with rings like spreading sound. */
export function dais(p: PrefabBuilder, inlay: number) {
  eachColumn(radius, (x, z) => {
    const reach = Math.hypot(x, z)
    if (reach > radius + .4) return
    p.cell(x, 0, z, B.SlateAshlar)
    if (reach > radius - 1.2) p.cell(x, top, z, B.SlateAshlarHalf)
    else p.cell(x, top, z, Math.round(Math.hypot(x + 9, z)) % 4 === 0 ? inlay : B.SlateMosaic)
  })
  p.access(0, radius + 1)
}

/** Heights of the nine tone stones from left to right. */
export const melodies = {
  Tonleiter: [10, 9, 8, 7, 6, 5, 4, 3, 2], Welle: [3, 6, 8, 6, 3, 5, 7, 5, 2], Ruf: [2, 3, 2, 5, 11, 5, 3, 2, 2],
} as const

/** Tone stones round the back, graded like a melody, each with a lit notch at the height of its tone. */
export function toneStones(p: PrefabBuilder, heights: readonly number[], stone: number, light: number) {
  for (const [i, height] of heights.entries()) {
    const bearing = Math.PI * (1.32 - i * .08), reach = radius - 2.6
    const x = Math.round(Math.sin(bearing) * reach), z = Math.round(Math.cos(bearing) * reach)
    column(p, x, z, top + 1, top + height, y => y === top + height - 1 ? light : stone)
  }
}

/** Bowls in two arcs before the harp, the left ones still ringing. Struck in turn they answer in its three tones. */
export function bowls(p: PrefabBuilder) {
  for (let i = 0; i < 6; i++) {
    const bearing = (i < 3 ? -1 : 1) * (.42 + .3 * (i % 3)), reach = radius - 3
    const x = Math.round(Math.sin(bearing) * reach), z = Math.round(Math.cos(bearing) * reach)
    p.cell(x, top + 1, z, resonanceBowlId(resonancePitches[i % 3], i < 3))
  }
}
