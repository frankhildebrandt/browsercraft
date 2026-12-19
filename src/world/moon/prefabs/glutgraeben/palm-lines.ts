import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'
import { anatomy } from './hand'
import { inLimb } from './limb'

interface PalmLines { readonly thumb: 1 | -1; readonly scale: number; readonly glow: number }

/** The lines of a full-sized palm as local x and height, read from its inner face. */
const lines = [
  [[-7, 9], [-5, 10], [-3, 11], [0, 11], [3, 10], [6, 11], [7, 11]],
  [[-7, 7], [-5, 8], [-2, 8], [1, 7], [3, 6], [4, 6]],
  [[3, 5], [4, 7], [6, 8], [7, 9], [8, 9]],
] as const
/** A row of a full-sized hand that lies just in front of its palm. */
const BEFORE_PALM = 12

/** Let light fill the lines of a palm, pressed into the face that looks at the local axis. */
export function palmLines(p: PrefabBuilder, { thumb, scale, glow }: PalmLines) {
  const { palm } = anatomy(thumb, scale)
  const inPalm = (x: number, y: number, z: number) => palm.some(bone => inLimb(bone, x, y, z))
  for (const line of lines) for (const [i, [end]] of line.slice(1).entries()) {
    const y = Math.round(line[i][1] * scale)
    for (let at = Math.round(line[i][0] * scale); at < Math.round(end * scale); at++) {
      let z = Math.floor(BEFORE_PALM * scale)
      while (!inPalm(at * thumb, y, z)) z++
      p.cell(at * thumb, y, z, glow)
    }
  }
}
