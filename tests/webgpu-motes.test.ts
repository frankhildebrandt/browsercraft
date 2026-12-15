import { AdditiveBlending, InstancedBufferAttribute, NormalBlending, Object3D, PerspectiveCamera, ShaderMaterial } from 'three'
import type { Mesh, PlaneGeometry } from 'three'
import { NodeFrame, ReferenceNode, type Node } from 'three/webgpu'
import { expect, test, vi } from 'vitest'
import { torchLight } from '../src/blocks/definitions/basic/torch'
import { DistantLights } from '../src/render/distant-lights'
import { FireEffects } from '../src/render/fire-effects'
import { FunnelSmoke } from '../src/render/liner/funnel-smoke'
import { torchFlame } from '../src/render/torch-flame'
import { WebGpuMotes } from '../src/render/webgpu/motes'

/** Run the object-bound uniform updates without needing a GPU. */
function inputs(root: Node, object: Object3D) {
  const frame = new NodeFrame()
  frame.object = object
  const values: Record<string, unknown> = {}
  root.traverse(node => {
    if (!(node instanceof ReferenceNode) || !node.property.startsWith('material.uniforms.')) return
    frame.updateNode(node)
    if (node.node && 'value' in node.node) values[node.properties[2]] = node.node.value
  })
  return values
}

test('hand and avatar torches share two additive layers while retaining their individual flicker seeds', () => {
  const effects = new WebGpuMotes(new FireEffects(), new DistantLights())
  const torch = (seed: number) => torchFlame(seed).children as Mesh<PlaneGeometry, ShaderMaterial>[]
  const first = torch(0), second = torch(1.7)
  const layers = first.map(mesh => effects.material(mesh.material)!)
  expect(layers[0]).not.toBe(layers[1])
  for (const [i, layer] of layers.entries()) {
    expect(layer).toBe(effects.material(second[i].material))
    expect(layer).toMatchObject({ blending: AdditiveBlending, transparent: true, depthWrite: false })
    expect(inputs(layer.fragmentNode!, first[i])).toEqual({ seed: 0, time: first[i].material.uniforms.time.value })
    expect(inputs(layer.fragmentNode!, second[i])).toEqual({ seed: 1.7, time: second[i].material.uniforms.time.value })
  }
  expect(effects.material(new ShaderMaterial())).toBeUndefined()
  effects.dispose()
})

test('each funnel puff keeps four corners with one staggered phase and one repeatable seed', () => {
  const smoke = new FunnelSmoke()
  const { geometry } = smoke.plume(0, 0, 0)
  const puff = geometry.getAttribute('puff')
  expect(geometry.index!.count).toBe(40 * 6)
  expect(Array.from(geometry.index!.array.slice(-6))).toEqual([156, 157, 158, 156, 158, 159])
  expect(Array.from(geometry.getAttribute('corner').array.slice(0, 8))).toEqual([-1, -1, 1, -1, 1, 1, -1, 1])
  expect(puff.count).toBe(40 * 4)
  expect(smoke.plume(8, 0, 0).geometry.getAttribute('puff').array).toEqual(puff.array)
  for (let i = 0; i < puff.count; i++) {
    const index = Math.floor(i / 4)
    expect(puff.getY(i)).toBe(puff.getY(index * 4))
    expect(puff.getX(i)).toBeCloseTo((index + puff.getY(i) * .7) / 40, 6)
  }
})

test('funnel quads follow the live ship clock, wind and daylight and release their shared material once', () => {
  const effects = new WebGpuMotes(new FireEffects(), new DistantLights())
  const smoke = new FunnelSmoke()
  const plume = smoke.plume(4, 30, 0)
  const material = effects.material(plume.material)!
  expect(material).toBe(effects.material(smoke.plume(10, 30, 0).material))
  expect(material).toMatchObject({ blending: NormalBlending, transparent: true, depthWrite: false })
  const release = vi.spyOn(material, 'dispose')
  smoke.update(21, 0, .3, -.4)
  expect(inputs(material.vertexNode!, plume)).toMatchObject({ smokeClock: 21, smokeWind: { x: .3, y: -.4 } })
  expect(inputs(material.fragmentNode!, plume)).toMatchObject({ smokeClock: 21, smokeLight: .1 })
  smoke.update(25, 1, -.6, .8)
  expect(inputs(material.vertexNode!, plume)).toMatchObject({ smokeClock: 25, smokeWind: { x: -.6, y: .8 } })
  expect(inputs(material.fragmentNode!, plume)).toMatchObject({ smokeClock: 25, smokeLight: 1 })
  effects.dispose()
  expect(release).toHaveBeenCalledOnce()
})

test('a torch uses one quad per live fire particle and keeps its instance buffer between frames', () => {
  const fire = new FireEffects()
  const effects = new WebGpuMotes(fire, new DistantLights())
  const camera = new PerspectiveCamera()
  const mesh = effects.mesh(fire.object)!
  expect(mesh.geometry.instanceCount).toBe(0)
  fire.update([{ cell: [1, 2, 3], kind: 'torch', light: torchLight }])
  fire.animate(0, 400, camera, 60, 8)
  expect(effects.mesh(fire.object)).toBe(mesh)
  expect(mesh.geometry.index?.count).toBe(6)
  expect(mesh.geometry.instanceCount).toBe(7)
  const center = mesh.geometry.getAttribute('center') as InstancedBufferAttribute
  expect(center).toBeInstanceOf(InstancedBufferAttribute)
  expect(center.array).toBe(fire.object.geometry.getAttribute('position').array)
  expect(center.updateRanges).toEqual([{ start: 0, count: 21 }])
  expect(mesh.geometry.getAttribute('shape').array).toBe(fire.object.geometry.getAttribute('shape').array)
  const version = center.version
  fire.animate(.2, 400, camera, 60, 8)
  effects.mesh(fire.object)
  expect(center.version).toBe(version)
  fire.update([])
  fire.animate(.4, 400, camera, 60, 8)
  expect(effects.mesh(fire.object)?.geometry.instanceCount).toBe(0)
  effects.dispose()
})

test('distant points keep their glow and release the billboard without disposing the shared source', () => {
  const distant = new DistantLights()
  const effects = new WebGpuMotes(new FireEffects(), distant)
  expect(effects.mesh(new Object3D())).toBeUndefined()
  const mesh = effects.mesh(distant.object)!
  expect(mesh.material.blending).toBe(AdditiveBlending)
  expect(mesh.material.depthWrite).toBe(false)
  for (const name of ['sparkle', 'glowColor', 'glowCore']) {
    expect(mesh.geometry.getAttribute(name).array).toBe(distant.object.geometry.getAttribute(name).array)
  }
  const disposeGeometry = vi.spyOn(mesh.geometry, 'dispose')
  const disposeMaterial = vi.spyOn(mesh.material, 'dispose')
  const disposeSource = vi.spyOn(distant.object.geometry, 'dispose')
  effects.dispose()
  expect(disposeGeometry).toHaveBeenCalledOnce()
  expect(disposeMaterial).toHaveBeenCalledOnce()
  expect(disposeSource).not.toHaveBeenCalled()
})
