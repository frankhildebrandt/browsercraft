import { BufferGeometry, MeshBasicMaterial, Texture } from 'three'
import { expect, test, vi } from 'vitest'
import { BlockCracks } from '../src/render/block-cracks'
import { WebGpuCracks } from '../src/render/webgpu/cracks'

test('both crack overlays share the original pattern and stage, only solid faces use the atlas mask', () => {
  const atlas = new Texture()
  const cracks = new BlockCracks(atlas, () => new BufferGeometry(), () => new BufferGeometry())
  const view = new WebGpuCracks(cracks)
  expect(view.material(new MeshBasicMaterial())).toBeUndefined()
  for (const { material: source } of cracks.meshes) {
    const material = view.material(source)!
    const inputs = new Set<unknown>()
    material.maskNode!.traverse(node => {
      if ('value' in node) inputs.add(node.value)
      if ('object' in node) inputs.add(node.object)
    })
    expect(inputs.has(source.uniforms.pattern.value)).toBe(true)
    expect(inputs.has(source.uniforms.stage)).toBe(true)
    expect(inputs.has(atlas)).toBe(source.uniforms.useMask.value)
    expect(material.side).toBe(source.side)
    expect(material.polygonOffsetUnits).toBe(source.polygonOffsetUnits)
  }
  const source = cracks.meshes[0].material
  const dispose = vi.spyOn(view.material(source)!, 'dispose')
  const disposeAtlas = vi.spyOn(atlas, 'dispose')
  view.dispose()
  expect(dispose).toHaveBeenCalledOnce()
  expect(disposeAtlas).not.toHaveBeenCalled()
})
