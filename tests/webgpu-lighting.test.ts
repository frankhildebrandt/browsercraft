import { CanvasTexture, DirectionalLight, DoubleSide, MeshStandardMaterial, PointLight } from 'three'
import { renderGroup } from 'three/tsl'
import { expect, test, vi } from 'vitest'
import { makeAtmosphere } from '../src/render/environment'
import { LIGHT_CAPACITY } from '../src/render/local-lights'
import { TerrainLighting } from '../src/render/terrain-lighting'
import { WebGpuLighting } from '../src/render/webgpu/lighting'

test('window panes keep the shared alpha texture and tint and receive the same lighting as terrain', () => {
  const lighting = new WebGpuLighting(new TerrainLighting())
  const land = vi.spyOn(lighting, 'land')
  const map = new CanvasTexture()
  const release = vi.spyOn(map, 'dispose')
  const source = new MeshStandardMaterial({ map, vertexColors: true, transparent: true, side: DoubleSide, opacity: .72,
    roughness: .25, depthWrite: false })
  const pane = lighting.glass(source, makeAtmosphere(), new DirectionalLight())
  const inputs = new Set<unknown>()
  pane.colorNode!.traverse(node => { if ('value' in node) inputs.add(node.value) })
  expect(inputs.has(map)).toBe(true)
  expect(land).toHaveBeenCalledOnce()
  expect(pane).toMatchObject({ vertexColors: true, side: DoubleSide, opacity: .72, transparent: true, depthWrite: false, lights: false })
  pane.dispose()
  expect(release).not.toHaveBeenCalled()
})

test('the light buffer skips dark slots and keeps the original fade weight of each active source', () => {
  const terrain = new TerrainLighting()
  const lighting = new WebGpuLighting(terrain)
  const hidden = new PointLight(0xffffff, 1, 5)
  hidden.visible = false
  const red = new PointLight(0xff0000, Math.PI, 12, 1.45)
  red.position.set(7, 12, -2)
  terrain.uniforms.terrainPointWeights.value[2] = .375
  lighting.update([hidden, new PointLight(0xffffff, 0, 2), red])
  expect(lighting).toMatchObject({ count: { value: 1 }, decay: { value: 1.45 } })
  expect(lighting['lamps'].value.slice(0, 8)).toEqual(new Float32Array([7, 12, -2, 12, 1, 0, 0, .375]))
})

test('unchanged packed lights skip uploads while daylight and light counts keep updating', () => {
  const terrain = new TerrainLighting()
  const lighting = new WebGpuLighting(terrain)
  const group = lighting['lamps'].getGroup()
  expect(group.shared).toBe(true)
  for (const name of ['daylight', 'count', 'torchCount', 'decay'] as const) {
    expect(lighting[name].getGroup()).toBe(renderGroup)
  }
  const dark = group.version
  lighting.update([])
  expect(group.version).toBe(dark)
  const light = new PointLight(0xff8811, 1, 5)
  light.position.set(.1, .2, .3)
  lighting.update([light])
  const lit = group.version
  expect(lit).toBeGreaterThan(dark)
  terrain.uniforms.terrainDaylight.value = .65
  lighting.update([light])
  expect(group.version).toBe(lit)
  expect(lighting).toMatchObject({ daylight: { value: .65 } })
  terrain.uniforms.terrainPointWeights.value[0] = .5
  lighting.update([light])
  expect(group.version).toBeGreaterThan(lit)
  const faded = group.version
  lighting.update([])
  expect(group.version).toBe(faded)
  expect(lighting).toMatchObject({ count: { value: 0 } })
})

test('terrain profile changes replace the field even when there are no lamps', () => {
  const terrain = new TerrainLighting()
  const lighting = new WebGpuLighting(terrain)
  const before = terrain.uniforms.terrainLightField.value
  terrain.configure(192, 64, true)
  lighting.update([])
  const field = terrain.uniforms.terrainLightField.value
  expect(field).not.toBe(before)
  expect(lighting).toMatchObject({
    field: { value: { uuid: field.uuid } }, outdoors: { value: true }, active: { value: false },
    size: { value: { x: 192, y: 64, z: 192 } },
  })
  terrain.configure(64, 64, false)
  lighting.update([])
  expect(lighting).toMatchObject({ outdoors: { value: false } })
})

test('carried torches update after the last active lamp even at the full light budget', () => {
  const terrain = new TerrainLighting()
  const lighting = new WebGpuLighting(terrain)
  terrain.carried.set([[1, 2, 3], [5, 7, 8], [12, 0, 1], [-3, 4, 2]], 0)
  const lamps = Array.from({ length: LIGHT_CAPACITY }, () => new PointLight(0xffffff, 1, 5))
  lighting.update(lamps)
  expect(lighting).toMatchObject({ count: { value: LIGHT_CAPACITY }, torchCount: { value: 4 } })
  const buffer = lighting['lamps']
  const torches = terrain.carried.uniforms.carriedTorches.value
  expect(buffer.value.slice(LIGHT_CAPACITY * 8)).toEqual(new Float32Array(torches.flatMap(torch => torch.toArray())))
  const version = buffer.getGroup().version
  terrain.carried.set([[8, 6, 2]], 1)
  lighting.update(lamps)
  expect(buffer.getGroup().version).toBeGreaterThan(version)
  expect(buffer.value.slice(LIGHT_CAPACITY * 8, LIGHT_CAPACITY * 8 + 4)).toEqual(new Float32Array(torches[0].toArray()))
  lighting.update([])
  expect(buffer.value.slice(0, 4)).toEqual(new Float32Array(torches[0].toArray()))
  terrain.carried.set([], 2)
  lighting.update([])
  expect(lighting).toMatchObject({ torchCount: { value: 0 } })
})
