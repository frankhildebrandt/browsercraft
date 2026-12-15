import { expect, test } from 'vitest'
import { TerrainGeometry } from 'slop3.js/three/terrain-geometry'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE } from '../src/world/atlas-layout'
import { SurfaceBuffer } from '../src/world/mesh/surface-buffer'

test('block geometry uses the game atlas gutter and directional face brightness', () => {
  const buffer = new SurfaceBuffer()
  buffer.cuboid(0, 0, 0, [[0, 0, 0], [1, 1, 1]], ([x]) => x < 0 ? ATLAS_TILES + 1 : undefined)
  const mesh = buffer.pack()!
  const start = TILE_STRIDE + TILE_GUTTER
  const low = start / ATLAS_SIZE, high = (start + TILE_RESOLUTION) / ATLAS_SIZE
  expect(mesh.uv).toEqual(new Float32Array([low, 1 - high, high, 1 - high, high, 1 - low, low, 1 - low]))
  expect(mesh.colors).toEqual(new Uint8Array(12).fill(Math.round(.81 * 255)))
  expect(mesh.normals.slice(0, 3)).toEqual(new Int8Array([-1, 0, 0]))
})

test('the packed surface bounds give a tight box and a sphere enclosing every vertex', () => {
  const buffer = new SurfaceBuffer()
  buffer.cuboid(2, 3, 4, [[0, 0, 0], [1, 1, 1]], () => 0)
  buffer.cuboid(14, 17, -1, [[.25, 0, .25], [.75, 1.5, .75]], () => 0)
  const surface = buffer.pack()!
  expect(surface.bounds).toEqual([[2, 3, -.75], [14.75, 18.5, 5]])
  const { center: { x, y, z }, radius } = new TerrainGeometry(surface).boundingSphere!
  for (let index = 0; index < surface.positions.length; index += 3) {
    const distance = Math.hypot(surface.positions[index] - x, surface.positions[index + 1] - y, surface.positions[index + 2] - z)
    expect(distance).toBeLessThanOrEqual(radius + 1e-5)
  }
  expect(radius).toBeLessThan(Math.hypot(13, 16, 6) / 2 + 1)
})
