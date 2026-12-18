import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { IslandNetwork as ServerNetwork } from '../server/island-network'
import { RoomStore } from '../server/room-store'
import { GENERATOR_VERSION } from '../src/world/grid'
import { IslandNetwork } from '../src/world/island-network'
import { moonBiomes, moonIdentity } from '../src/world/moon/biomes'
import type { ChartIsland } from '../src/world/sea-chart'

function island(code: string, east: number, moon?: string): ChartIsland {
  return { code, name: code, count: 0, mode: 'collect', biome: 'temperate', location: { cell: [east, 0], moon } }
}

const moon: ChartIsland = { ...island('M234567', 0), biome: 'kratermeer' }
const first = 'A234567', second = 'B234567', third = 'C234567'
const empty = () => 0

test('a server restart restores the flight board, rejects forged targets and keeps the original biome', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'browsercraft-orbit-'))
  try {
    const store = new RoomStore(directory)
    await store.open()
    for (const { code, name, biome, location } of [island(first, 0, moon.code), island(second, 1), moon]) {
      store.write({ code, island: name, biome, location, seed: code + '~rakete', generator: GENERATOR_VERSION,
        width: 256, shape: 'oval', mode: 'collect', time: 78, deltas: [], fires: [] })
    }
    const restored = new RoomStore(directory)
    await restored.open()
    const network = new ServerNetwork(restored)
    expect(network.flights(first, empty)).toMatchObject([{ code: moon.code, biome: 'kratermeer' }])
    expect(network.flights(moon.code, empty)).toMatchObject([{ code: first }])
    expect(() => network.flightTarget(second, moon.code)).toThrow()
    expect(() => network.flightTarget(moon.code, second)).toThrow()
    expect(() => network.flightTarget(moon.code)).toThrow()
    expect(() => network.flightTarget(first, second)).toThrow()
    expect(() => network.flightTarget(first, first)).toThrow()
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('a moon shares the longitude of its first island without entering the sea chart or becoming a starting island', () => {
  const network = new IslandNetwork([moon, island(first, 0, moon.code), island(second, 1)])
  expect(network.startCode).toBe(first)
  expect(network.has(moon.code)).toBe(true)
  expect(network.canSail(first, moon.code)).toBe(false)
  expect(network.chart(moon.code, empty)).toBeUndefined()
  expect(network.chart(first, empty)?.network.islands.map(stop => stop.code)).toEqual([first, second])
  expect(() => network.explore(moon.code, 45, empty)).toThrow()
})

test('a station discovers one moon, shares it on another first flight, and offers only those two return routes', () => {
  const network = new IslandNetwork([island(first, 0), island(second, 1), island(third, 2)])
  expect(network.flightTarget(first, undefined, { random: empty })).toEqual({ orbit: [0, 0] })
  network.add(moon)
  network.linkMoon(first, moon.code)
  expect(network.flightTarget(second, undefined, { random: empty })).toEqual({ code: moon.code })
  network.linkMoon(second, moon.code)
  expect(network.flightTarget(third, undefined, { random: () => .99 })).toEqual({ orbit: [2, 0] })
  expect(network.flightTarget(first, undefined, { random: () => .99 })).toEqual({ code: moon.code })
  expect(network.flights(first, empty)).toMatchObject([{ code: moon.code, biome: 'kratermeer' }])
  expect(network.flights(moon.code, code => Number(code === second))).toMatchObject([
    { code: first, count: 0 }, { code: second, count: 1 },
  ])
  expect(network.flightTarget(moon.code, second)).toEqual({ code: second })
})

test('discovery skips full moons without changing a route that is already known', () => {
  const network = new IslandNetwork([island(first, 0, moon.code), island(second, 1), moon])
  const discovery = { random: empty, available: (code: string) => code !== moon.code }
  expect(network.flightTarget(second, undefined, discovery)).toEqual({ orbit: [1, 0] })
  expect(network.flightTarget(first, undefined, discovery)).toEqual({ code: moon.code })
  network.add({ ...moon, name: 'Lyr', code: 'L234567' })
  expect(network.flightTarget(second, undefined, discovery)).toEqual({ code: 'L234567' })
})

test('each newly discovered moon receives one stable name and one of the five lunar regions', () => {
  const identities = Array.from({ length: 100 }, (_, i) => moonIdentity('Luna-' + i))
  expect(new Set(identities.map(site => site.biome))).toEqual(new Set(Object.keys(moonBiomes)))
  expect(identities[3]).toEqual(moonIdentity('Luna-3'))
  expect(new Set(identities.map(site => site.name)).size).toBeGreaterThan(70)
})
