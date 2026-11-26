import { expect, test } from 'vitest'
import { applyPreset, graphicsPresets, matchPreset } from '../src/render/graphics-presets'
import { readGraphics } from '../src/render/graphics-quality'
import { chooseStage, gpuTier, targetFrameTime } from '../src/render/optimal-graphics'

test('every stage is recognized after it was applied, and the stages climb in profile', () => {
  graphicsPresets.forEach((_, index) => expect(matchPreset(applyPreset(readGraphics({}), index))).toBe(index))
  expect(graphicsPresets.map(({ settings }) => settings.quality)).toEqual(
    ['reduced', 'reduced', 'normal', 'ultra', 'ultra', 'cinema', 'insane'])
})

test('a stage resets every performance setting but keeps the personal look', () => {
  const personal = readGraphics({ quality: 'normal', bloom: 'strong', exposure: .5, saturation: 1.2, filmLook: 'nordic', imageLook: 'natural' })
  const applied = applyPreset(personal, 3)
  expect(applied).toMatchObject({ quality: 'ultra', bloom: 'auto', exposure: .5, saturation: 1.2, imageLook: 'natural' })
  expect(matchPreset(applied)).toBe(3)
  expect(matchPreset({ ...applied, ambientOcclusion: 'high' })).toBe(-1)
})

test('the render resolution stays independent of the stage', () => {
  const scaled = applyPreset(readGraphics({ renderScale: '25' }), 5)
  expect(scaled.renderScale).toBe('25')
  expect(matchPreset(scaled)).toBe(5)
  expect(graphicsPresets.every(({ settings }) => !('renderScale' in settings))).toBe(true)
})

test('the default settings match the medium stage, the classic realistic profile', () => {
  expect(matchPreset(readGraphics({}))).toBe(2)
})

test('known graphics chips start the search at a fitting stage', () => {
  expect(gpuTier('ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Direct3D11 vs_5_0 ps_5_0)')).toBe(5)
  expect(gpuTier('ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)')).toBe(5)
  expect(gpuTier('ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)')).toBe(3)
  expect(gpuTier('ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 Direct3D11 vs_5_0 ps_5_0)')).toBe(3)
  expect(gpuTier('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0)')).toBe(1)
  expect(gpuTier('Apple GPU')).toBe(3)
  expect(gpuTier('SwiftShader')).toBe(0)
  expect(gpuTier('')).toBe(2)
})

test('the goal sets the frame budget: look 30 fps, balanced 60 fps, frame rate the display', () => {
  expect(targetFrameTime('look', 120)).toBeCloseTo(1000 / 30)
  expect(targetFrameTime('balanced', 144)).toBeCloseTo(1000 / 60)
  expect(targetFrameTime('framerate', 120)).toBeCloseTo(1000 / 120)
  expect(targetFrameTime('framerate', 50)).toBeCloseTo(1000 / 60)
})

test('the search climbs while stages fit the budget and steps down when the start is too heavy', async () => {
  const costs = [2, 3, 4, 8, 12, 20, 60]
  const measured: number[] = []
  const measure = async (stage: number) => {
    measured.push(stage)
    return costs[stage]
  }
  expect(await chooseStage(3, measure, 16.7)).toBe(4)
  expect(measured).toEqual([3, 4, 5])
  measured.length = 0
  expect(await chooseStage(5, measure, 10)).toBe(3)
  expect(measured).toEqual([5, 4, 3])
  expect(await chooseStage(2, measure, 1)).toBe(0)
  expect(await chooseStage(6, measure, 1000)).toBe(6)
})
