import { expect, test } from 'vitest'
import { EYE } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { sameCell, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import arena from '../src/world/prefabs/island/definitions/expeditions/shar-musikarena'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { raycast } from '../src/world/raycast'
import { alpineVisit } from './support/alpine-visit'

const palette = prefabPalette('temperate', arena, 0)
const build = (seed: number, rotation = 0) => new IslandPrefab(arena, [0, 40, 0],
  seedHash('Festival ' + seed), palette, () => 39, undefined, rotation)

const lettering = [
  '#### #..# .##. ###.',
  '#... #..# #..# #..#',
  '#### #### #### ###.',
  '...# #..# #..# #.#.',
  '#### #..# #..# #..#',
].map(row => row.replaceAll(' ', '.'))

test.each([0, 1, 2, 3])('all of SHAR reads left to right from the audience at rotation %i', rotation => {
  const seen = new Set<string | number>()
  for (let seed = 0; seed < 24; seed++) {
    const site = build(seed, rotation)
    const roof = site.configuration.get('Bühnendach')!
    if (seen.has(roof)) continue
    seen.add(roof)
    const voxels = new Map(Array.from(site.overview(), ([at, block]) => [at.join(','), block]))
    const read = (x: number, y: number, z: number) => voxels.get([x, y, z].join(',')) ?? Block.Air
    const [ex, ey, ez] = site.world(0, 1, 8)
    const eye: Vec3 = [ex + .5, ey + EYE, ez + .5]
    const visible = lettering.map((row, i) => Array.from(row, (_, j) => {
      const cell = site.world(j - 9, 10 - i, -11)
      const direction = cell.map((coord, axis) => coord + .5 - eye[axis]) as Vec3
      const hit = raycast(eye, direction, read, 32)
      if (!hit || !sameCell(hit.cell, cell)) return '?'
      if (hit.block === Block.MoonIvory) return '#'
      return hit.block === Block.GraphiteClinker ? '.' : '?'
    }).join(''))
    expect(visible, String(roof)).toEqual(lettering)
  }
  expect(seen).toEqual(new Set(['Firstsegel', 'Doppelsegel']))
})

test('seeds change the shape of the stage roof and the seating and rebuild the same venue', () => {
  const roofProfiles = new Set<number>()
  const stands = new Set<string>()
  for (let seed = 0; seed < 24; seed++) {
    const site = build(seed)
    const at = (x: number, y: number, z: number) => site.writtenBlock(site.world(x, y, z))
    const top = (x: number) => {
      for (let y = site.topY - site.y; y > 0; y--) if (at(x, y, -8)) return y
      return 0
    }
    // The single sail peaks in the middle, the twin sail over the stage wings.
    roofProfiles.add(Math.sign(top(0) - top(6)))
    // The fan pulls the outer seat forward, the boxes leave a gap between groups.
    stands.add([at(8, 1, 1), at(10, 1, 1), at(10, 1, 0)].join(','))
  }
  expect(roofProfiles).toEqual(new Set([-1, 1]))
  expect(stands.size).toBe(3)
  expect(build(7).volumes).toEqual(build(7).volumes)
})

test.each(['steppe:Sommerbühne 1~reich', 'hafermark:Sommerbühne 4~reich'])(
  'walk from the trail to the grandstand and play the stage organ on %s', seed => {
    const { point, walk, read, use, leave } = alpineVisit(seed, arena.id)
    walk(point(0, 1, 2))
    walk(point(4, 1, 2))
    walk(point(4, 2, 6))
    walk(point(7, 2, 6))
    expect([Block.WoodenSeat, Block.UpholsteredBench]).toContain(read(7, 2, 5))
    walk(point(4, 2, 6))
    walk(point(4, 1, 2))
    walk(point(0, 1, 2))
    walk(point(0, 3, -7))
    walk(point(-6, 3, -7))
    for (const [i, key] of [Block.OrganBassKey, Block.OrganThirdKey, Block.OrganFifthKey].entries()) {
      use(-7 + i, 4, -9, .35)
      expect(read(-7 + i, 4, -9)).toBe(key + 1)
    }
    walk(point(0, 3, -7))
    walk(point(0, 1, 14))
    leave()
  }, 30_000)
