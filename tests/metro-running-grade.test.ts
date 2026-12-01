import { expect, test } from 'vitest'
import { GENERATOR_VERSION } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import type { MetroLine, MetroStop } from '../src/world/metro/network'
import { planOpenRail } from '../src/world/metro/open-rail'
import { Terrain } from '../src/world/terrain'

class RollingTerrain extends Terrain {
  override get surfacePrefabs() { return [] }
  override dockTrailAt() { return undefined }
  override waterlineAt() { return 30 }
  override surface(x: number) { return Math.round(72 + 28 * Math.sin(x * Math.PI / 128)) }
}

function platform(id: number, x: number): MetroStop {
  return { id, line: 0, name: String(id), hub: false, surface: true, viaduct: true, style: 0, axis: 0, side: 1,
    rail: [x + .5, 80, .5], platform: [x + .5, 81, 3.5], shaft: [x + .5, 81, 6.5], entrance: [x + .5, 81, 8.5] }
}

test('a running line stays near platform level across a trough and through the following ridge', () => {
  const terrain = new RollingTerrain('Teststrecke', GENERATOR_VERSION, 512)
  const line: MetroLine = { id: 0, name: 'U1', height: 12, style: 0, stops: [{ id: 0, point: 0 }, { id: 1, point: 1 }],
    track: [[-128, 0], [128, 0], [128, 32], [-128, 32], [-128, 0]] }
  planOpenRail(terrain, [line], [platform(0, -128), platform(1, 128)], 1)

  const elevations = Array.from({ length: 257 }, (_, i) => railHeight(line, i - 128, 0))
  const changes = elevations.slice(1).map((y, i) => Math.abs(y - elevations[i]))
  expect(elevations[0]).toBe(80)
  expect(elevations.at(-1)).toBe(80)
  expect(changes.reduce((sum, change) => sum + change, 0)).toBeLessThan(12)
  expect(Math.max(...changes)).toBeLessThan(.045)
  expect(openAir(line, -64, 0)).toBe(true)
  expect(railHeight(line, -64, 0) - terrain.surface(-64)).toBeGreaterThan(20)
  expect(openAir(line, 64, 0)).toBe(false)
  expect(terrain.surface(64) - railHeight(line, 64, 0)).toBeGreaterThan(8)
})
