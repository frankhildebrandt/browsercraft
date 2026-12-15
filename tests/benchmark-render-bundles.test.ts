import { expect, test, vi } from 'vitest'
import type { WebGPURenderer } from 'three/webgpu'
import type { Draw } from 'slop3.js/three/static-draws'
import { RenderBundles } from '../tools/bench/render-bundles'

function fixture() {
  const events: string[] = []
  const pass = { executeBundles: (ids: string[]) => events.push(ids.join('+')) }
  const pipelines = new WeakMap<object, object>([[pass, {}]])
  const context = { currentPass: pass, currentSets: { index: {} }, occlusionQueryCount: 0 }
  const range = { vertexCount: 12, instanceCount: 3, firstVertex: 0, firstInstance: 0 }
  const pipeline = { pipeline: {} }, group = { group: {} }, index = { buffer: {} }, vertex = { buffer: {} }
  const section = (name: string, transparent = false) => ({
    context, pipeline, object: { name }, camera: {}, material: { transparent },
    getDrawParameters: () => range, getIndirect: () => null, getBindings: () => [group],
    getVertexBuffers: () => [vertex], getIndex: () => index,
  } as unknown as Draw)
  const info = { update: vi.fn() } as unknown as WebGPURenderer['info']
  let recording: string | undefined
  const backend = {
    get: (key: object) => key,
    pipelineUtils: { _activePipelines: pipelines },
    beginBundle() { recording = '' },
    finishBundle(_context: object, holder: object) {
      Object.assign(holder, { bundleGPU: recording })
      recording = undefined
    },
    draw(draw: Draw, info: WebGPURenderer['info']) {
      if (recording === undefined) events.push('direct ' + draw.object.name)
      else recording = draw.object.name
      info.update(draw.object, range.vertexCount, range.instanceCount)
    },
    finishRender() { events.push('end') },
  }
  const experiment = new RenderBundles()
  const submit = experiment.submit(backend)
  const draw = section('land')
  return { submit, backend, draw, section, events, experiment, info, pass, pipelines, context, range, pipeline, group, index, vertex }
}

test('only adjacent opaque terrain is replayed together, before regular draws and pass completion', () => {
  const { submit, backend, draw, section, events, info, pass, pipelines, context } = fixture()
  submit(draw, info)
  submit(section('grass'), info)
  expect(events).toEqual([])
  backend.draw(section('actor'), info)
  expect(pipelines.has(pass)).toBe(false)
  expect(context.currentSets).toEqual({ attributes: {}, bindingGroups: [], pipeline: null, index: null })
  submit(draw, info)
  submit(section('water', true), info)
  submit(draw, info)
  backend.finishRender()
  expect(events).toEqual(['land+grass', 'direct actor', 'land', 'direct water', 'land', 'end'])
  expect(info.update).toHaveBeenCalledTimes(6)
})

test('warm-up recordings survive counter resets and follow the new visibility order', () => {
  const { submit, backend, draw, section, events, info, experiment } = fixture()
  const grass = section('grass')
  submit(draw, info)
  submit(grass, info)
  backend.finishRender()
  experiment.reset()
  submit(grass, info)
  submit(draw, info)
  backend.finishRender()
  expect(events).toEqual(['land+grass', 'end', 'grass+land', 'end'])
  expect(experiment.stats).toEqual({ draws: 2, recorded: 0, calls: 1 })
  expect(info.update).toHaveBeenLastCalledWith(draw.object, 12, 3)
})

test('native replacements and in-place range changes invalidate each recording', () => {
  const { submit, backend, draw, info, range, pipeline, index, group, vertex, experiment } = fixture()
  const render = () => {
    submit(draw, info)
    backend.finishRender()
    return experiment.stats.recorded
  }
  expect(render()).toBe(1)
  expect(render()).toBe(1)
  group.group = {}
  expect(render()).toBe(2)
  pipeline.pipeline = {}
  expect(render()).toBe(3)
  index.buffer = {}
  expect(render()).toBe(4)
  vertex.buffer = {}
  expect(render()).toBe(5)
  range.instanceCount++
  expect(render()).toBe(6)
  range.firstVertex++
  expect(render()).toBe(7)
  range.vertexCount--
  expect(render()).toBe(8)
  expect(render()).toBe(8)
})
