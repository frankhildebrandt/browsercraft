import { cableState } from '../../../../../blocks/families/bridge-cable'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Inlay the watch circle in the bow deck and lead the rescue line through a fairlead to the float. */
export function signalDeck(p: PrefabBuilder, half: number) {
  for (let x = 1 - half; x < half; x++) for (let z = 4; z <= 9; z++) {
    const radius = Math.hypot(x, z - 6)
    if (radius > 2.45 && radius < 3.55 && (x !== 0 || z <= 6)) p.cell(x, 0, z, B.OxidizedCopper)
    if (Math.abs(x) > 3 && z % 3 === 0) p.cell(x, 0, z, B.RoofSkylight)
  }
  p.cell(0, 0, 6, B.CompassMosaic)
  for (const side of [-1, 1]) {
    const x = side * half
    p.box(x, 1, 6, x, 1, 10, B.RidgeRope)
    p.cell(x, 0, 10, B.TarredTimber)
    p.cell(x, 1, 10, B.CopperLantern)
    p.cell(x - side, 1, 8, B.RopeCoil)
  }
  p.box(-1, -3, 7, -1, 1, 7, B.HempBridgeHanger)
  p.cell(-1, 0, 7, B.BronzeMedallion)
  for (const z of [7, 15]) {
    p.cell(-1, 1, z, B.CopperFence)
  }
  p.cell(-1, 2, 15, B.BridgeSaddle)
  const ends = [10, 9, 8, 7, 7, 7, 8, 9, 10]
  const reversed = p.rotation === 1 || p.rotation === 2
  for (let i = 0; i < ends.length - 1; i++) {
    const first = ends[i], last = ends[i + 1]
    const { y, offset } = cableState(p.rotation % 2 ? 0 : 2, reversed ? last : first, reversed ? first : last)
    p.cell(-1, y, 7 + i, B.HempBridgeCable + offset)
  }
}
