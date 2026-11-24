import { expect, test } from 'vitest'
import { FireflyClusters } from '../src/render/firefly-clusters'
import { MistFloor } from '../src/render/mist-floor'

const size = 40

function habitat(floor: MistFloor, quality: number) {
  for (let i = 0; i < floor.data.length; i += 4) {
    floor.data[i] = 33
    floor.data[i + 1] = quality
  }
}

function patches(floor: MistFloor) {
  const { data } = floor
  return Array.from({ length: 8 ** 2 }, (_, i) => [data[i * 8 + 2], data[i * 8 + 3], data[i * 8 + 6], data[i * 8 + 7]])
    .filter(([, , , quality]) => quality > 0)
}

test('firefly patches are sparse in clearings and denser below trees', () => {
  const floor = new MistFloor(size)
  const clusters = new FireflyClusters(floor)
  const seed = 2171370356
  habitat(floor, .25)
  clusters.rebuild(-20, -20, seed)
  const clearing = patches(floor)
  expect(clearing.length).toBeGreaterThan(0)
  expect(clearing.every(([, y, , kind]) => Math.abs(y - 33.72) < .001 && kind === .25)).toBe(true)

  habitat(floor, 1)
  clusters.rebuild(-20, -20, seed)
  expect(patches(floor).length).toBeGreaterThan(clearing.length * 2)
  clusters.animate(10, .5)
  expect(clusters.uniforms.fireflyGlowStrength.value).toBe(.5)
  clusters.animate(12, 0)
  expect(clusters.uniforms.fireflyGlowStrength.value).toBe(0)

  habitat(floor, 0)
  clusters.rebuild(-20, -20, seed)
  clusters.animate(14, .5)
  expect(patches(floor)).toEqual([])
  expect(clusters.uniforms.fireflyGlowStrength.value).toBe(0)
})

test('patches shared by terrain and particles hold their positions when the camera moves', () => {
  const floor = new MistFloor(size)
  const clusters = new FireflyClusters(floor)
  habitat(floor, 1)
  const inside = ([x, , z]: number[]) => Math.abs(x) < 12 && Math.abs(z) < 12
  clusters.rebuild(-20, -20, 821)
  const before = patches(floor).filter(inside)
  expect(before.length).toBeGreaterThan(2)
  clusters.rebuild(-13, -15, 821)
  expect(patches(floor).filter(inside)).toEqual(before)
  clusters.rebuild(-13, -15, 822)
  expect(patches(floor).filter(inside)).not.toEqual(before)
})
