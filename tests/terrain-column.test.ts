import { Group, Mesh, Scene, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import { DetailRange } from '../src/render/detail-range'
import { TerrainColumn } from '../src/render/terrain-column'
import { SIZE } from '../src/world/grid'

test('a distant column skips individual layers until the camera reaches its horizontal boundary', () => {
  const column = new TerrainColumn(-2, 0)
  const range = new DetailRange()
  const terrain = new Group()
  const base = column.addLayer({ y: 0 })
  range.update([1, 0, 0], SIZE, true)
  column.updateVisibility(range, terrain)
  const peak = column.addLayer({ y: 64 })
  const intersects = vi.spyOn(range, 'intersects')
  column.updateVisibility(range, terrain)
  expect(intersects).not.toHaveBeenCalled()
  expect(terrain.children).toHaveLength(0)
  expect([column.visible, base.visible, peak.visible]).toEqual([false, false, false])
  range.update([0, 0, 0], SIZE, true)
  column.updateVisibility(range, terrain)
  expect([column.visible, base.visible, peak.visible]).toEqual([true, true, false])
  expect(column.parent).toBe(terrain)
  range.update([1, 0, 0], SIZE, true)
  column.updateVisibility(range, terrain)
  expect(column.parent).toBeNull()
})

test('a hidden column returns when a late layer or a camera move brings it into range', () => {
  const range = new DetailRange()
  const terrain = new Group()
  range.update([1, 0, 2], SIZE, true)
  const column = new TerrainColumn(0, 0)
  const peak = column.addLayer({ y: 64 })
  column.updateVisibility(range, terrain)
  expect(column.visible).toBe(false)
  const valley = column.addLayer({ y: 0 })
  column.updateVisibility(range, terrain)
  expect([column.visible, peak.visible, valley.visible]).toEqual([true, false, true])
  range.update([1, 64, 2], SIZE, true)
  column.updateVisibility(range, terrain)
  expect([column.visible, peak.visible, valley.visible]).toEqual([true, true, false])
  range.update([1000, 64, 2], SIZE, false)
  column.updateVisibility(range, terrain)
  expect([column.visible, peak.visible, valley.visible]).toEqual([true, true, true])
})

test('fixed sections keep their world transforms through camera passes and accept late cave layers', () => {
  const scene = new Scene()
  const column = new TerrainColumn(-2, 3)
  scene.add(column)
  const surface = new Mesh()
  column.addLayer({ y: 32 }).add(surface)
  const update = vi.spyOn(surface, 'updateMatrixWorld')
  column.updateMatrixWorld(true)
  scene.updateMatrixWorld()
  scene.updateMatrixWorld(true)
  expect(update).toHaveBeenCalledOnce()
  expect(new Vector3().setFromMatrixPosition(surface.matrixWorld)).toEqual(new Vector3(-2 * SIZE, 32, 3 * SIZE))
  const cave = new Mesh()
  column.addLayer({ y: -64 }).add(cave)
  column.updateMatrixWorld(true)
  expect(new Vector3().setFromMatrixPosition(cave.matrixWorld)).toEqual(new Vector3(-2 * SIZE, -64, 3 * SIZE))
})

test.each(['linerWorks', 'millDrives'] as const)('columns with %s keep updating moving parts', key => {
  const column = new TerrainColumn(1, 0)
  const part = new Mesh()
  column.addLayer({ y: 16, [key]: new Uint8Array(4) }).add(part)
  column.updateMatrixWorld()
  part.position.y = 2
  column.updateMatrixWorld()
  expect(new Vector3().setFromMatrixPosition(part.matrixWorld)).toEqual(new Vector3(SIZE, 18, 0))
})
