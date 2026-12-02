import { CanvasTexture } from 'three'
import { expect, test } from 'vitest'
import { MillDrives } from '../src/render/klopfstein/drives'
import { Block as B } from '../src/world/block-ids'
import { AREA, columnIndex, SIZE } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'

test('streamed running wheels turn with their inlet, idle wheels stop and the three pestles strike out of phase', () => {
  const data = new Uint16Array(AREA * SIZE)
  for (const [x, id] of [B.StrauberAxle, B.StrauberAxle + 4, B.StrauberAxle + 6, B.BarleyStamp + 2].entries()) {
    data[columnIndex(x, 8, 8)] = id
  }
  const [section] = meshColumn(data, [])
  const motion = new MillDrives({ color: new CanvasTexture(), normal: new CanvasTexture() })
  const [idle, left, right, , cams, ...hammers] = motion.create(section.millDrives!)
  motion.update(.2)
  expect(idle.rotation.z).toBe(0)
  expect(left.rotation.z).toBeGreaterThan(0)
  expect(right.rotation.z).toBe(-left.rotation.z)
  expect(cams.rotation.x).toBeGreaterThan(0)
  expect(new Set(hammers.map(h => h.position.y)).size).toBe(3)
  motion.remove(left)
  const last = left.rotation.z
  motion.update(.4)
  expect(left.rotation.z).toBe(last)
  expect(right.rotation.z).toBeLessThan(-last)
})
