import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'

/** Where a pair of eyes sits: height, front row of the face, distance from the nose and width. */
interface Gaze { readonly y: number; readonly z: number; readonly gap: number; readonly width: number }

/** Two narrow eyes glow in deep sockets under a heavy brow. */
export function eyes(p: PrefabBuilder, skin: number, { y, z, gap, width }: Gaze) {
  for (const side of [-1, 1]) {
    const inner = side * gap, outer = side * (gap + width - 1)
    p.box(inner, y, z - 1, outer, y, z + 1, B.Air)
    p.box(inner, y, z - 2, outer, y, z - 1, B.Glow)
    p.box(inner, y + 1, z - 2, outer, y + 1, z + 1, skin)
  }
}
