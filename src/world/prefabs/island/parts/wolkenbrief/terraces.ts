import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { weatherStations } from './instruments'

/** Bolt a measuring deck into the facade, with open bracing under the overhang. */
export function terraces(p: PrefabBuilder) {
  for (const side of [-1, 1]) {
    const y = side < 0 ? 3 : 9, cz = side < 0 ? -2 : -4
    for (let d = 5; d <= 12; d++) {
      const x = side * d
      const breadth = d === 12 ? 2 : 3
      p.box(x, y, cz - breadth, x, y, cz + breadth, B.SlateAshlar)
      for (const z of [cz - breadth, cz + breadth]) {
        p.cell(x, y + 1, z, B.IronFence)
        p.cell(x, y - 1, z, B.StormCopper)
        if (d < 11) p.box(x, y - 1 - (11 - d), z, x, y - (11 - d), z, B.StormCopper)
      }
    }
    p.box(side * 12, y + 1, cz - 2, side * 12, y + 1, cz + 2, B.IronFence)
    const [x, h, z] = side < 0 ? weatherStations.wind : weatherStations.cloud
    p.cell(x, h - 1, z, B.QuartzPillar)
    p.cell(x, h, z, side < 0 ? B.WindRecorder : B.CloudMirror)
    p.cell(side * 11, y + 1, cz + 2, B.CopperLantern)
  }
  p.box(-8, 4, -5, -8, 8, -5, B.IronFence)
  p.cell(-8, 9, -5, B.BrassPanel)
  p.cell(-9, 9, -5, B.CanvasOchre)
  p.cell(-10, 9, -5, B.CanvasLinen)
  p.cell(-11, 9, -5, B.OchreCanvasRoof + (p.rotation + 3) % 4)
}
