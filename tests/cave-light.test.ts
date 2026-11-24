import { expect, test } from 'vitest'
import { UnderwaterView } from '../src/render/underwater'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, columnIndex } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { skyExposure, oceanSkylight, WATER_DAYLIGHT_LIMIT } from '../src/world/skylight'
import { World } from '../src/world/world'

test('daylight softens near cave openings and stops behind rock or far from the entrance', () => {
  const data = new Uint16Array(AREA * SIZE)
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    data[columnIndex(x, 2, z)] = Block.Stone
    if (x < 8) data[columnIndex(x, 8, z)] = Block.Stone
  }
  data[columnIndex(7, 3, 6)] = Block.Stone
  const mesh = meshColumn(data, [])[0].land!
  const top = (x: number, z: number) => {
    for (let offset = 0; offset < mesh.indices.length; offset += 3) {
      const [a, b, c] = mesh.indices.subarray(offset, offset + 3).map(i => i * 3)
      const coordinate = (axis: number) => Math.floor((mesh.positions[a + axis] +
        mesh.positions[b + axis] + mesh.positions[c + axis]) / 3)
      if (mesh.normals[a + 1] === 1 && mesh.positions[a + 1] === 3 && coordinate(0) === x && coordinate(2) === z) {
        return mesh.skylight![a / 3]
      }
    }
    throw new Error('Fixture floor face is missing')
  }
  expect(top(8, 5)).toBe(255)
  expect(top(7, 5)).toBeGreaterThan(top(6, 5))
  expect(top(6, 5)).toBeGreaterThan(0)
  expect(top(6, 6)).toBe(0)
  expect(top(2, 5)).toBe(0)
})

test('outdoor illumination and haze fall to zero at 100 blocks in open water', () => {
  const world = new World('sea', 'temperate:Kiesel', [], undefined, false, undefined, 256)
  const view = new UnderwaterView()
  const surface = oceanSkylight.water
  for (const depth of [0.2, 50, 99, 100, 145]) {
    const y = surface - depth
    const exposure = skyExposure(world.skyColumn(300, 0), y)
    view.update([300.5, y, .5], true, 1, 1, exposure, world)
    if (depth < WATER_DAYLIGHT_LIMIT) {
      expect(view.depth.value).toBeCloseTo(depth)
      expect(exposure).toBeGreaterThan(0)
      expect(view.haze.r).toBeGreaterThan(0)
    } else {
      expect(view.depth.value).toBeGreaterThanOrEqual(WATER_DAYLIGHT_LIMIT)
      expect(exposure).toBe(0)
      expect(view.haze.getHex()).toBe(0)
    }
  }
})

test('the camera reuses a sky profile until the roof or water in the column changes', () => {
  const world = new World('roof', 'temperate:Kiesel', [], undefined, false, undefined, 256)
  const column = world.request(0, 0)
  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(2, 7, 2)] = Block.Stone
  data[columnIndex(2, 3, 2)] = Block.Stone
  world.acceptData(0, 0, column.revision, data, null, new Map())
  const dark = world.skyColumn(2, 2)
  expect(dark.roof).toBe(8)
  expect(world.skyColumn(2, 2)).toBe(dark)
  expect(world.set(2, 7, 2, Block.Air)).toBe(true)
  expect(world.skyColumn(2, 2).roof).toBe(4)
  expect(world.set(2, 5, 2, Block.Water)).toBe(true)
  expect(world.skyColumn(2, 2).water).toBeGreaterThan(5)
})
