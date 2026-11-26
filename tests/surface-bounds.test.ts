import { expect, test } from 'vitest'
import { SurfaceBuffer } from '../src/world/mesh/surface-buffer'

test('a packed surface carries a bounding sphere that encloses every vertex', () => {
  const buffer = new SurfaceBuffer()
  buffer.cuboid(2, 3, 4, [[0, 0, 0], [1, 1, 1]], () => 0)
  buffer.cuboid(14, 17, -1, [[.25, 0, .25], [.75, 1.5, .75]], () => 0)
  const surface = buffer.pack()!
  const [x, y, z, radius] = surface.sphere
  for (let index = 0; index < surface.positions.length; index += 3) {
    const distance = Math.hypot(surface.positions[index] - x, surface.positions[index + 1] - y, surface.positions[index + 2] - z)
    expect(distance).toBeLessThanOrEqual(radius + 1e-5)
  }
  expect(radius).toBeLessThan(Math.hypot(13, 16, 6) / 2 + 1)
})
