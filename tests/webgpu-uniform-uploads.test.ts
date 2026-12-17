import NodeUniform from 'three/src/nodes/core/NodeUniform.js'
import { NumberNodeUniform } from 'three/src/renderers/common/nodes/NodeUniform.js'
import UniformsGroup from 'three/src/renderers/common/UniformsGroup.js'
import { expect, test, vi } from 'vitest'
import { renderFloat } from 'slop3.js/three/render-uniforms'
import { batchUniformUploads } from 'slop3.js/three/uniform-uploads'

function binding(bytes: number, ranges: number, isUniformsGroup = true) {
  return {
    isUniformsGroup,
    buffer: new Float32Array(bytes / 4),
    updateRanges: Array.from({ length: ranges }, (_, start) => ({ start, count: 1 })),
    clearUpdateRanges() { this.updateRanges.length = 0 },
  }
}

test('batching a live Three uniform group leaves the next partial update intact', () => {
  let time = 42
  const group = new UniformsGroup('render')
  const scalar = (name: string, read: () => number) =>
    new NumberNodeUniform(new NodeUniform(name, 'float', renderFloat(read))) as NumberNodeUniform<unknown>
  group.addUniform(scalar('time', () => time))
  group.addUniform(scalar('rain', () => .5))
  const upload = vi.fn((data: UniformsGroup) => data.updateRanges.length)
  const backend = { updateBinding: upload }
  batchUniformUploads(backend)
  expect(group.update()).toBe(true)
  expect(group.updateRanges).toHaveLength(2)
  backend.updateBinding(group)
  expect(upload).toHaveLastReturnedWith(0)
  expect(group.buffer.slice(0, 2)).toEqual(new Float32Array([42, .5]))
  time++
  expect(group.update()).toBe(true)
  backend.updateBinding(group)
  expect(upload).toHaveLastReturnedWith(1)
  expect(group.updateRanges).toEqual([{ start: 0, count: 1 }])
  expect(group.buffer[0]).toBe(43)
})

test('single writes, large groups and other buffers keep their original ranges', () => {
  const upload = vi.fn()
  const backend = { updateBinding: upload }
  batchUniformUploads(backend)
  for (const data of [binding(64, 1), binding(4096, 3), binding(256, 2, false)]) {
    const ranges = data.updateRanges.slice()
    backend.updateBinding(data)
    expect(data.updateRanges).toEqual(ranges)
    expect(upload).toHaveBeenLastCalledWith(data)
  }
  expect(upload).toHaveBeenCalledTimes(3)
})
