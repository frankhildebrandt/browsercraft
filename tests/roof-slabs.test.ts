import { expect, test } from 'vitest'
import { bodyClear, PlayerController } from '../src/game/player'
import { architectureDirections, architecturePlacement, joinedSlab, Slab } from '../src/world/architecture-blocks'
import { Block, blocks, itemInfo } from '../src/world/blocks'
import { AREA, SIZE, cellIndex, columnIndex } from '../src/world/grid'
import type { BlockReader, Vec3 } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { raycast } from '../src/world/raycast'
import { packBlockDelta, unpackDelta, validPackedDelta } from '../src/world/voxel-delta'

test.each(architectureDirections)('roof rising toward %s, %s uses the same slope for selection, collision and mesh', (dx, dz) => {
  const direction = architectureDirections.findIndex(([x, z]) => x === dx && z === dz)
  const id = architecturePlacement(Block.ClayRoof, direction)
  const cell: Vec3 = [-2, 0, -4]
  const [x, y, z] = cell
  const read: BlockReader = (bx, by, bz) => bx === x && by === y && bz === z ? id : Block.Air
  const low: Vec3 = [x + .5 - dx * .25, 2, z + .5 - dz * .25]
  const high: Vec3 = [x + .5 + dx * .25, 2, z + .5 + dz * .25]
  expect(raycast(low, [0, -1, 0], read)).toMatchObject({ cell, face: [0, 1, 0], adjacent: [-2, 1, -4], height: .25 })
  expect(raycast(high, [0, -1, 0], read)?.height).toBeCloseTo(.75)
  expect(raycast([x + .5 - dx * 1.5, .75, z + .5 - dz * 1.5], [dx, 0, dz], read)?.distance).toBeCloseTo(1.75)
  expect(bodyClear([low[0], .6, low[2]], read)).toBe(true)
  expect(bodyClear([high[0], .6, high[2]], read)).toBe(false)

  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(4, 4, 4)] = id
  const { land } = meshColumn(data, [])[0]
  expect(land?.indices.length).toBe(24)
  const surface = land!
  for (let i = 0; i < surface.positions.length; i += 3) {
    const [nx, ny, nz] = surface.normals.slice(i, i + 3)
    if (ny !== 1) continue
    const [vx, vy, vz] = surface.positions.slice(i, i + 3)
    expect(Math.abs(nx + dx) + Math.abs(nz + dz)).toBe(0)
    expect(vy - 4).toBe(.5 + dx * (vx - 4.5) + dz * (vz - 4.5))
  }
})

test('a ray passes through the empty side of a roof and the player walks up the incline', () => {
  const roof = architecturePlacement(Block.SlateRoof, 2)
  const read: BlockReader = (_x, y, z) => y === -1 ? Block.Stone : y === 0 && z === 0 ? roof : Block.Air
  expect(raycast([1.5, .6, .9], [-1, 0, 0], (x, y, z) => x === 0 ? read(x, y, z) : Block.Air)).toBeNull()
  const player = new PlayerController({ position: [.5, 0, 1.4], yaw: 0, pitch: 0 }, read)
  const heights: number[] = []
  for (let i = 0; i < 28; i++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
    heights.push(player.pose.position[1])
  }
  expect(player.pose.position[2]).toBeLessThan(0)
  expect(heights.filter((height, i) => height > .01 && height < .99 && height > (heights[i - 1] ?? 0)).length)
    .toBeGreaterThan(10)
  expect(Math.max(...heights)).toBeCloseTo(1, 2)
})

test.each([Block.LarchHalf, Block.BrickHalf, Block.MarbleHalf])('half block %i has separate fill states and hides shared seam faces', id => {
  const lower = id + Slab.Lower, upper = id + Slab.Upper, full = id + Slab.Full
  expect(joinedSlab(id, lower, 1)).toBe(full)
  expect(joinedSlab(id, upper, -1)).toBe(full)
  expect(joinedSlab(id, lower, -1)).toBeUndefined()
  expect(joinedSlab(Block.QuartzHalf, upper, -1)).toBeUndefined()
  expect(blocks[full]).toMatchObject({ drop: id, dropCount: 2, occludes: true })
  const index = cellIndex(-16, 600, 15)
  for (const state of [upper, full]) {
    const packed = packBlockDelta(index, state)
    expect(validPackedDelta(packed)).toBe(true)
    expect(unpackDelta(packed)).toMatchObject({ index, id: state })
    expect(itemInfo(state)).toBeUndefined()
  }

  const west = new Uint16Array(AREA * SIZE), east = west.slice()
  west[columnIndex(15, 4, 4)] = lower
  east[columnIndex(0, 4, 4)] = Block.QuartzHalf
  expect(meshColumn(west, [undefined, east])[0].land?.indices.length).toBe(30)
  east[columnIndex(0, 4, 4)] = Block.QuartzHalf + Slab.Upper
  expect(meshColumn(west, [undefined, east])[0].land?.indices.length).toBe(36)
})
