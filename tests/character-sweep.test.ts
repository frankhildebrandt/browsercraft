import { sweep } from 'slop3.js/geometry/sweep'
import { expect, test } from 'vitest'
import { PixelMesh } from '../src/render/characters/pixel-mesh'

test('swept bands and end caps use the joint palette after mirroring', () => {
  const mesh = new PixelMesh()
  const strand = sweep([
    { center: [0, 0, 0], facing: [0, 0, 1], width: 1, thickness: .5, swatch: 1 },
    { center: [0, 1, 0], facing: [0, 0, 1], width: 1, thickness: .5 },
  ], 4)
  mesh.sculpt(strand, [2, 0, 0], [-1, 1, 1], [0xff0000, 0x00ff00], 'hair')
  const { geometry } = mesh.mesh()
  const color = geometry.getAttribute('color'), normal = geometry.getAttribute('normal')
  expect(color.count).toBe(36)
  expect(color.getY(0)).toBe(1)
  expect(color.getX(35)).toBe(1)
  expect(normal.getX(0)).toBeLessThan(0)
  expect(normal.getY(35)).toBe(1)
  geometry.dispose()
})

test('a plate keeps its flat normals and model-space UVs within a mixed joint', () => {
  const mesh = new PixelMesh()
  mesh.box(0, 0, 0, 1, 1, 1, 0xffffff, 'cloth')
  mesh.plate([
    [[0, 0, 0], [4, 0, 0], [0, 4, 0]],
    [[0, 0, 1], [3, 0, 1], [0, 3, 1]],
  ], 0xffffff)
  const { geometry } = mesh.mesh()
  expect(geometry.groups[1]).toMatchObject({ start: 36, count: 24, materialIndex: 1 })
  expect(geometry.getAttribute('normal').getZ(36)).toBe(1)
  expect(geometry.getAttribute('normal').getZ(39)).toBe(-1)
  expect(Array.from(geometry.getAttribute('uv').array.slice(72, 78))).toEqual([0, 0, 3, 0, 0, 3])
  geometry.dispose()
})
