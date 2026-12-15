import { expect, test } from 'vitest'
import { routeFrames } from '../tools/bench/route'
import { parseProfile } from '../tools/bench/profile-spec'
import { compareRuns, PhaseTotals, summarize } from '../tools/bench/stats'
import type { SceneView } from '../tools/scenes/scene'

const views: SceneView[] = [
  { name: 'start', eye: [0, 10, 0], target: [0, 10, -10], weather: 'clear' },
  { name: 'mitte', eye: [10, 20, 0], target: [10, 20, -10], weather: 'rain' },
  { name: 'ende', eye: [10, 20, 30], target: [10, 20, 20] },
]

test('a route spreads frames over each leg and keeps the conditions of the leg it starts from', () => {
  const frames = routeFrames(views, 9)
  expect(frames).toHaveLength(9)
  expect(frames[0]).toMatchObject({ view: views[0], eye: [0, 10, 0], target: [0, 10, -10] })
  expect(frames[3].view).toBe(views[0])
  expect(frames[3].eye[0]).toBeCloseTo(7.5)
  expect(frames[4].view).toBe(views[1])
  expect(frames.at(-1)).toMatchObject({ view: views[1], eye: [10, 20, 30], target: [10, 20, 20] })
})

test('a single view is measured as a still camera', () => {
  const frames = routeFrames(views.slice(0, 1), 4)
  expect(frames.map(frame => frame.eye)).toEqual(Array(4).fill([0, 10, 0]))
})

test('a summary reports the slow tail of the frame times, not just their average', () => {
  const samples = [...Array(98).fill(10), 40, 80]
  expect(summarize(samples)).toEqual({ mean: 11, p50: 10, p95: 10, p99: 40, max: 80 })
  expect(() => summarize([])).toThrow()
})

test('a comparison lists the relative change of each profile measured in both runs', () => {
  const run = (p95: number) => ({ profiles: [
    { profile: 'normal', frame: { mean: 10, p50: 10, p95, p99: 20, max: 30 }, cpu: { mean: 2, p50: 2, p95: 3, p99: 4, max: 5 } },
  ] })
  expect(compareRuns(run(20), run(15))).toEqual([
    { profile: 'normal', metric: 'frame', mean: 0, p50: 0, p95: -25, p99: 0 },
    { profile: 'normal', metric: 'cpu', mean: 0, p50: 0, p95: 0, p99: 0 },
  ])
  expect(compareRuns(run(20), { profiles: [] })).toEqual([])
  expect(compareRuns(run(20), { ...run(15), batch: 1 })).toEqual(compareRuns(run(20), run(15)))
  expect(() => compareRuns(run(20), { ...run(15), batch: 16 })).toThrow(/--batch/)
})

test('phase totals report the mean CPU time per frame of each renderer phase', () => {
  const phases = new PhaseTotals()
  phases.add({ scene: 1, reflection: 3 })
  phases.add({ scene: 2, reflection: 0 })
  expect(phases.means()).toEqual({ scene: 1.5, reflection: 1.5 })
})

test('a benchmark profile may override single settings of a graphics profile', () => {
  expect(parseProfile('cinema')).toEqual({ name: 'cinema', graphics: { quality: 'cinema' } })
  expect(parseProfile('cinema+bloom=off+shadowResolution=2048')).toEqual({ name: 'cinema+bloom=off+shadowResolution=2048',
    graphics: { quality: 'cinema', bloom: 'off', shadowResolution: '2048' } })
  expect(() => parseProfile('kino')).toThrow(/erlaubt/)
  expect(() => parseProfile('cinema+bloom=riesig')).toThrow(/keine gültige/)
  expect(() => parseProfile('cinema+farbe=rot')).toThrow(/keine gültige/)
})
