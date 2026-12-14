import { Group, Mesh, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import { LandSections } from '../src/render/land-sections'
import { UNMIRRORED_LAYER, WATER_LAYER, WATER_PLANE } from '../src/render/reflection'
import { TerrainColumn } from '../src/render/terrain-column'
import { SIZE } from '../src/world/grid'
import { SurfaceBuffer } from '../src/world/mesh/surface-buffer'

function surface() {
  const data = new SurfaceBuffer()
  data.cuboid(0, 0, 0, [[0, 0, 0], [1, 1, 1]], () => 0)
  return data.pack()!
}

test('native streaming skips Three land meshes and restores old and new layers on fallback', () => {
  let shadows = false
  const style = vi.fn((mesh: Mesh) => { mesh.castShadow = shadows })
  const land = new LandSections(style)
  const column = new TerrainColumn(-2, 3)
  const y = Math.floor(WATER_PLANE / SIZE) * SIZE
  const shore = column.addLayer({ y })
  const source = surface()
  land.add(column, shore, source)
  const released = vi.spyOn((shore.children[0] as Mesh).geometry, 'dispose')
  const water = new Mesh()
  water.layers.set(WATER_LAYER)
  shore.add(water)
  column.updateMatrixWorld(true)
  land.setNative({ remove: vi.fn() })
  expect(released).toHaveBeenCalledOnce()
  expect(shore.children).toEqual([water])

  const cave = column.addLayer({ y: y - SIZE })
  land.add(column, cave, surface())
  column.updateMatrixWorld(true)
  shadows = true
  land.restyle()
  expect(style).toHaveBeenCalledOnce()
  expect(cave.children).toHaveLength(0)

  land.setNative()
  expect(style).toHaveBeenCalledTimes(3)
  const restored = shore.children.find(child => child !== water) as Mesh
  expect(restored.geometry.getAttribute('position').array).toBe(source.positions)
  expect(restored.castShadow).toBe(true)
  expect(restored.layers.mask).toBe(1)
  expect(water.layers.mask).toBe(1 << WATER_LAYER)
  const underground = cave.children[0] as Mesh
  expect(underground.layers.mask).toBe(1 << UNMIRRORED_LAYER)
  expect(underground.castShadow).toBe(true)
  expect(new Vector3().setFromMatrixPosition(underground.matrixWorld)).toEqual(new Vector3(-2 * SIZE, y - SIZE, 3 * SIZE))
  const dispose = vi.spyOn(underground.geometry, 'dispose')
  land.remove(cave)
  expect(dispose).toHaveBeenCalledOnce()
  expect(cave.children).toHaveLength(0)
})

test('native passes share visible sections in scene order and release the exact section on unload', () => {
  const terrain = new Group()
  const first = new TerrainColumn(-1, 3), second = new TerrainColumn(1, -3)
  terrain.add(first, second)
  const lower = first.addLayer({ y: -SIZE })
  first.addLayer({ y: 0 })
  const upper = first.addLayer({ y: SIZE })
  const land = new LandSections(vi.fn())
  const remove = vi.fn()
  land.setNative({ remove })
  const original = surface()
  land.add(second, second.addLayer({ y: 0 }), surface())
  land.add(first, upper, surface())
  land.add(first, lower, original)
  const { visible } = land
  land.refresh(terrain)
  const [base, peak, far] = visible
  expect(base).toEqual({ surface: original, x: -SIZE, y: -SIZE, z: 3 * SIZE })
  expect(peak.y).toBe(SIZE)
  expect(far.x).toBe(SIZE)
  lower.visible = second.visible = false
  land.refresh(terrain)
  expect(visible).toEqual([peak])
  terrain.visible = false
  land.refresh(terrain)
  expect(visible).toHaveLength(0)
  terrain.visible = lower.visible = second.visible = true
  terrain.remove(second)
  land.refresh(terrain)
  expect(visible).toHaveLength(2)
  expect(visible[0]).toBe(base)
  land.remove(lower)
  land.remove(lower)
  land.refresh(terrain)
  expect(remove).toHaveBeenCalledOnce()
  expect(remove.mock.calls[0][0]).toBe(base)
  expect(visible).toEqual([peak])
  land.setNative()
  expect(lower.children).toHaveLength(0)
  expect(upper.children).toHaveLength(1)
})
