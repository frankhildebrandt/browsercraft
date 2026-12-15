import { Matrix4 } from 'three'
import { expect, test } from 'vitest'
import { crackPixels, crackStage } from '../src/render/crack-pattern'
import { handReach } from '../src/render/held-item'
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

test('updrafts keep their velocity and reuse the same instance buffers after a reset', () => {
  const particles = new Particles()
  const { object } = particles
  const emit = () => particles.updraft([1, 2, 3], [0, 0, 1], { east: 4, up: 2, south: -2 }, 0)
  emit()
  emit()
  particles.update(0)
  expect(object.count).toBe(3)
  const { instanceMatrix, instanceColor } = object
  const initial = instanceMatrix.array.slice(12, 15)
  particles.update(.5)
  expect(instanceMatrix.array[12] - initial[0]).toBeCloseTo(.9)
  expect(instanceMatrix.array[13] - initial[1]).toBeCloseTo(.95)
  expect(instanceMatrix.array[14] - initial[2]).toBeCloseTo(-.45)
  particles.clear()
  expect(object.count).toBe(0)
  emit()
  particles.update(0)
  expect(object.count).toBe(3)
  expect(object.instanceMatrix).toBe(instanceMatrix)
  expect(object.instanceColor).toBe(instanceColor)
  particles.update(1.3)
  expect(object.count).toBe(0)
})

test('newly exposed faces are in the same mesh revision that removes the mined block', () => {
  const voxels = new Uint16Array(AREA * SIZE)
  voxels[columnIndex(2, 4, 2)] = Block.Stone
  voxels[columnIndex(3, 4, 2)] = Block.Stone
  const before = meshColumn(voxels, [])[0].land!
  voxels[columnIndex(2, 4, 2)] = Block.Air
  const after = meshColumn(voxels, [])[0].land!
  expect(before.indices).toHaveLength(60)
  expect(after.indices).toHaveLength(36)
  expect(after.positions.every((value, i) => i % 3 !== 0 || value >= 3)).toBe(true)
  expect(after.indices.filter(i => after.positions[i * 3] === 3 && after.normals[i * 3] === -1)).toHaveLength(6)
})
