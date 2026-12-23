import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { followSavedIsland } from '../server/island-join'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Connect } from '../src/multiplayer/protocol'
import { parseRelease } from '../src/update/release'
import { Block } from '../src/world/blocks'
import { cellIndex, GENERATOR_VERSION } from '../src/world/grid'
import { flowingWater } from '../src/world/water-level'
import { World } from '../src/world/world'

test('server refresh restores baseline blocks, air and water from the latest snapshot while keeping meshes', () => {
  const world = new World('online', 'Kiesel', undefined, undefined, false)
  const column = world.request(-1, 0)
  world.acceptData(-1, 0, column.revision, world.terrain.generate(-1, 0))
  const neighbor = world.request(0, 0)
  world.acceptData(0, 0, neighbor.revision, world.terrain.generate(0, 0))
  const surface = world.terrain.surface(-1, 0)
  const block = world.voxelAt(-1, surface, 0)
  world.applyRemote(-1, surface, 0, Block.Air)
  world.applyFlow(-1, surface, 0, flowingWater(16))
  const wet = world.voxelAt(-1, surface, 0)
  const current = Uint32Array.of(
    cellIndex(-1, surface - 1, 0) * 16 + Block.Air,
    cellIndex(-17, 90, 0) * 16 + Block.Boards,
  )
  world.acceptMesh(-1, 0, column.revision)
  const drawn = column.meshed
  const neighborBefore = neighbor.revision
  world.refreshReplica(current)
  expect(wet).toBe(flowingWater(16))
  expect(world.voxelAt(-1, surface, 0)).toBe(block)
  expect(world.voxelAt(-1, surface - 1, 0)).toBe(Block.Air)
  expect(world.snapshot()).toEqual(current)
  expect(world.acceptMesh(-1, 0, drawn)).toBe(false)
  expect(column.meshed).toBe(drawn)
  expect(neighbor.revision).toBeGreaterThan(neighborBefore)
  const refreshed = column.revision
  world.refreshReplica(current)
  expect(column.revision).toBe(refreshed)
  const outside = world.request(-2, 0)
  world.acceptData(-2, 0, outside.revision, world.terrain.generate(-2, 0))
  expect(world.voxelAt(-17, 90, 0)).toBe(Block.Boards)
})

test('rooms reconnect players at a valid pose and use their spawn if new blocks occupy that pose', () => {
  const room = new Room({ code: 'A234567', seed: 'Kiesel', generator: GENERATOR_VERSION, time: 78,
    deltas: [cellIndex(-13, 75, 2) * 16 + Block.Stone], fires: [] })
  const profile = { name: 'Mira', avatar: 'mira' } as const
  const resume = { position: [-13.5, 75, 2.5] as [number, number, number], yaw: 2, pitch: -.3 }
  expect(room.join('valid', profile, () => {}, undefined, { resume }).pose).toEqual(resume)
  expect(room.join('blocked', profile, () => {}, undefined, { resume: { ...resume, position: [-12.5, 75, 2.5] } }).pose)
    .not.toEqual({ ...resume, position: [-12.5, 75, 2.5] })
  const join = { ...profile, type: 'join', code: 'A234567', protocol: 6, resume }
  expect(readClientMessage(JSON.stringify(join))).toEqual(join)
  expect(readClientMessage(JSON.stringify({ ...join, resume: { ...resume, yaw: 99 } }))).toBeNull()
})

test('the release manifest only accepts local immutable asset paths', () => {
  const release = { version: '4242a02f-8011-4995-9f3b-be9d0e880744', protocol: 6, files: ['assets/index-a.js'] }
  expect(parseRelease(release)).toEqual(release)
  expect(parseRelease({ ...release, files: ['assets/../../api/online'] })).toBeUndefined()
  expect(parseRelease({ ...release, files: ['https://invalid.example/index.js'] })).toBeUndefined()
  const media = Array.from({ length: 300 }, (_, index) => `assets/media/${index}.glb`)
  expect(parseRelease({ ...release, files: media })?.files).toHaveLength(300)
})

test('a retired island redirects automatic resumptions without reusing their pose or redirecting manual joins', () => {
  const join: Connect = { type: 'join', code: 'A234567', name: 'Mira', avatar: 'mira',
    resume: { position: [2, 70, 5], yaw: 0, pitch: 0 } }
  const hasIsland = (code: string) => code === 'NEULAND'
  expect(followSavedIsland(join, hasIsland, { code: 'NEULAND', avatar: 'taro' }, 'NEULAND'))
    .toEqual({ ...join, code: 'NEULAND', avatar: 'taro', resume: undefined })
  expect(followSavedIsland(join, hasIsland, undefined, 'NEULAND'))
    .toEqual({ ...join, code: 'NEULAND', resume: undefined })
  const invitation: Connect = { ...join, resume: undefined }
  expect(followSavedIsland(invitation, hasIsland, undefined, 'NEULAND')).toBe(invitation)
  expect(followSavedIsland(join, () => true, undefined, 'NEULAND')).toBe(join)
})
