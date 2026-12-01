import { expect, test, vi } from 'vitest'
import { GENERATOR_VERSION } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import type { MetroCrossing, MetroLine } from '../src/world/metro/network'
import { metroTimetable } from '../src/world/metro/timetable'
import { planTunnelRail } from '../src/world/metro/tunnel-rail'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'

test('the Alpine tunnel climbs directly between two high platforms in both directions', () => {
  const terrain = new Terrain('Tunnel61~reich', GENERATOR_VERSION, 1536, 'oval', 'alpen')
  const { lines, stops } = terrain.metro!.network
  const line = lines[0], table = metroTimetable(line)
  let legs = 0
  for (const [j, visit] of line.stops.entries()) {
    const next = line.stops[j + 1]
    if (!next || Math.min(visit.id, next.id) !== 0 || Math.max(visit.id, next.id) !== 1) continue
    legs++
    const platform = stops[visit.id], other = stops[next.id]
    const sign = Math.sign(other.rail[1] - platform.rail[1])
    let previous = platform.rail[1]
    for (let i = visit.point + 1; i <= next.point; i++) {
      const [x, z] = line.track[i - 1], [ex, ez] = line.track[i]
      const length = Math.abs(ex - x) + Math.abs(ez - z)
      for (let u = 0; u <= length; u++) {
        const px = x + Math.sign(ex - x) * u, pz = z + Math.sign(ez - z) * u
        const y = railHeight(line, px, pz)
        expect((y - previous) * sign).toBeGreaterThanOrEqual(-1e-8)
        expect(terrain.surface(px, pz) - y).toBeGreaterThanOrEqual(8)
        expect(openAir(line, px, pz)).toBe(false)
        previous = y
      }
    }
    expect(previous).toBe(other.rail[1])
    expect(table.frame(0, table.arrival(0, next.id, 0) + .1).position[1]).toBe(other.rail[1])
  }
  expect(legs).toBe(2)
})

test('a tunnel stays below a ravine and a sea channel and keeps the reserved crossing level', () => {
  const terrain = new Terrain('Tunneldeckung', GENERATOR_VERSION, 1536, 'oval')
  vi.spyOn(terrain, 'surface').mockImplementation((x, z) => {
    if (x >= 320 && x <= 360) return WATERLINE - 1
    return x === 193 && z === 4 ? 36 : 105
  })
  vi.spyOn(terrain, 'waterlineAt').mockReturnValue(WATERLINE)
  vi.spyOn(terrain, 'dockTrailAt').mockReturnValue(undefined)
  const platforms: MetroCrossing[] = [[-20, -8, 20, 8], [780, -8, 820, 8]]
  const line: MetroLine = { id: 1, height: 12, name: 'U2', style: 2, stops: [],
    mountain: platforms.map(area => ({ area, height: 48 })), crossings: [[560, -8, 570, 8]],
    track: [[0, 0], [800, 0], [800, 64], [0, 64], [0, 0]],
    reverse: { track: [[0, 160], [800, 160], [800, 224], [0, 224], [0, 160]], stops: [] } }
  const baseline = { ...line }
  line.profile = planTunnelRail(terrain, line, platforms, [], 0)
  expect(railHeight(line, 100, 0)).toBeGreaterThan(railHeight(baseline, 100, 0))
  expect(railHeight(line, 193, 0)).toBeLessThanOrEqual(28)
  for (let x = 320; x <= 360; x++) expect(railHeight(line, x, 0)).toBeLessThanOrEqual(WATERLINE - 13)
  for (let x = 560; x <= 570; x++) expect(railHeight(line, x, 0)).toBe(railHeight(baseline, x, 0))
  for (let x = 0; x <= 800; x++) expect(railHeight(line, x, 160)).toBe(railHeight(baseline, x, 160))
})
