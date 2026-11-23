import { BufferAttribute, BufferGeometry, Matrix4 } from 'three'
import { expect, test } from 'vitest'
import { crackPixels, crackStage } from '../src/render/crack-pattern'
import { handReach } from '../src/render/held-item'
import { hideVoxelFaces } from '../src/render/hide-voxel'
import { Particles } from '../src/render/particles'
import { Block } from '../src/world/blocks'
import { AREA, SIZE, columnIndex } from '../src/world/grid'
import { meshColumn, miningSurfaces } from '../src/world/mesher'

test('the crack map gains pixels throughout the break and disappears at zero progress', () => {
  const levels = crackPixels().filter((_, index) => index % 4 === 0)
  expect(crackStage(0)).toBe(0)
  expect(crackStage(.001)).toBe(1)
  expect(crackStage(1)).toBe(8)
  const revealed = (stage: number) => levels.filter(value => value > 0 && value <= stage).length
  for (let stage = 1; stage <= 8; stage++) expect(revealed(stage)).toBeGreaterThan(revealed(stage - 1))
})

test('cracks follow roof geometry, slabs and the glass layer while ignoring hidden cube faces', () => {
  const cell: [number, number, number] = [-3, 80, 2]
  const empty = () => Block.Air
  const slab = miningSurfaces(Block.OakHalf + 1, cell, empty).land!
  expect(slab.positions.filter((_, index) => index % 3 === 1).every(y => y >= .5 && y <= 1)).toBe(true)
  const roof = miningSurfaces(Block.ClayRoof, cell, empty).land!
  expect(roof.indices.length).toBe(24)
  expect(roof.normals.some((value, i) => value === 1 && i % 3 === 1 && roof.normals[i + 1] === -1)).toBe(true)
  expect(miningSurfaces(Block.OakWindow, cell, empty).glass?.indices).toHaveLength(6)
  expect(miningSurfaces(Block.Stone, cell, x => x === -2 ? Block.Stone : Block.Air).land?.indices).toHaveLength(30)
})

test('the arm advances and returns to rest, and instanced debris expires within the fixed budget', () => {
  expect(handReach(0)).toBe(0)
  expect(handReach(.08)).toBeGreaterThan(.8)
  expect(handReach(.2)).toBeLessThan(.35)
  expect(handReach(.32)).toBe(0)
  const debris = new Particles()
  for (let burst = 0; burst < 10; burst++) debris.burst([0, 80, 0], [0, 1, 0], '#966e46', false)
  expect(debris.object.count).toBe(128)
  const matrix = new Matrix4()
  debris.object.getMatrixAt(0, matrix)
  const before = matrix.clone()
  debris.update(.13)
  debris.object.getMatrixAt(0, matrix)
  expect(matrix.equals(before)).toBe(false)
  debris.update(1)
  expect(debris.object.count).toBe(0)
})

test('broken voxels vanish from their section immediately without hiding their neighbors', () => {
  const voxels = new Uint16Array(AREA * SIZE)
  voxels[columnIndex(2, 4, 2)] = Block.Stone
  voxels[columnIndex(3, 4, 2)] = Block.Stone
  const { positions, normals, indices } = meshColumn(voxels, [])[0].land!
  const section = new BufferGeometry()
    .setAttribute('position', new BufferAttribute(positions, 3))
    .setAttribute('normal', new BufferAttribute(normals, 3))
    .setIndex(new BufferAttribute(indices, 1))
  hideVoxelFaces(section, [2, 4, 2])
  expect(section.drawRange.count).toBe(30)
  expect([...indices.subarray(0, 30)].every(index => positions[index * 3] >= 3)).toBe(true)
  hideVoxelFaces(section, [3, 4, 2])
  expect(section.drawRange.count).toBe(0)
})
