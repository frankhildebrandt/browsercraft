import { Group, Mesh, ShaderMaterial, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import { OceanRenderer } from '../src/render/ocean'
import { SIZE } from '../src/world/grid'

function sea() {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ drawImage() {} }) }) })
  try {
    return new OceanRenderer(new ShaderMaterial(), {} as HTMLCanvasElement)
  } finally {
    vi.unstubAllGlobals()
  }
}

const area = (meshes: Mesh[]) => meshes.reduce((sum, m) => sum + (m.visible ? m.scale.x * m.scale.z : 0), 0)

test('ocean coverage reuses fixed column bounds and refits after an equal-size replacement', () => {
  const ocean = sea(), eye = new Vector3()
  const tile = new Group()
  const columns = { [Symbol.iterator]: vi.fn(() => [tile].values()) }
  ocean.update(eye, columns, 64)
  const left = ocean.water[0]
  expect(area(ocean.water)).toBe(128 ** 2 - SIZE ** 2)
  expect(left.scale.x).toBe(64)
  ocean.update(eye.set(-4, 0, 0), columns, 64)
  expect(left.scale.x).toBe(68)
  expect(columns[Symbol.iterator]).toHaveBeenCalledOnce()
  tile.position.x = -SIZE
  ocean.invalidateColumns()
  ocean.update(eye, undefined, 64)
  expect(area(ocean.water)).toBe(128 ** 2)
  ocean.update(eye, columns, 64)
  expect(left.scale.x).toBe(68 - SIZE)
  expect(columns[Symbol.iterator]).toHaveBeenCalledTimes(2)
  ocean.invalidateColumns()
  ocean.update(eye, [], 64)
  expect(area(ocean.water)).toBe(128 ** 2)
})

test('masked waves span the whole view while the seabed keeps the loaded area open', () => {
  const ocean = sea(), eye = new Vector3()
  const columns = [new Group()]
  const bottom = ocean.object.children.filter((_, i) => i % 2 === 1) as Mesh[]
  ocean.update(eye, columns, 64, true, true)
  expect(area(ocean.water)).toBe(128 ** 2)
  expect(area(bottom)).toBe(128 ** 2 - SIZE ** 2)
  expect(ocean.water[0].geometry.attributes.position.count).toBeGreaterThan(4)
  ocean.update(eye, columns, 64)
  expect(area(ocean.water)).toBe(area(bottom))
  expect(ocean.water[0].geometry.attributes.position.count).toBe(4)
})
