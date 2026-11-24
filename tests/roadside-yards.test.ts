import { expect, test } from 'vitest'
import { stationFor } from '../src/game/crafting'
import { bodyClear } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import yard from '../src/world/prefabs/island/definitions/field/court/alter-werkhof'
import inn from '../src/world/prefabs/island/definitions/field/court/ruine-einer-herberge'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

const cardinal = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const

function sites(design: typeof inn) {
  return Array.from({ length: 36 }, (_, i) => new IslandPrefab(design, [28, 48, -32], seedHash(`Am alten Weg ${i}`),
    prefabPalette(i % 2 ? 'hafermark' : 'temperate', design, i), () => 46, undefined, i % 4))
}

function reachedFromCourt(site: IslandPrefab) {
  const [x, , z] = site.world(0, 0, site.length - 1)
  const pending = [[x, z]]
  const visited = new Set([key(x, z)])
  const read = (x: number, y: number, z: number) => site.writtenBlock([x, y, z]) ?? (y <= 46 ? Block.Stone : Block.Air)
  for (const [x, z] of pending) for (const [dx, dz] of cardinal) {
    const nx = x + dx, nz = z + dz, address = key(nx, nz)
    if (visited.has(address) || read(nx, site.y, nz) === Block.Air || !bodyClear([nx + .5, site.y + 1, nz + .5], read)) continue
    visited.add(address)
    pending.push([nx, nz])
  }
  return ([x, , z]: Vec3) => cardinal.some(([dx, dz]) => visited.has(key(x + dx, z + dz)))
}

const key = (x: number, z: number) => `${x},${z}`

test('the inn has accessible furnished wings, varied room counts and supplies', () => {
  const ruins = sites(inn)
  expect(new Set(ruins.map(site => site.configuration.get('Grundriss'))).size).toBe(3)
  expect(new Set(ruins.map(site => site.configuration.get('Räume')))).toEqual(new Set([2, 3]))
  expect(new Set(ruins.map(site => site.configuration.get('Erhaltung'))).size).toBe(3)
  for (const site of ruins) {
    expect(site.accessPoints.length).toBeGreaterThan(0)
    const accessible = reachedFromCourt(site)
    const cells = [...site.overview()]
    for (const furniture of [Block.UpholsteredBench, Block.DiningTable, Block.Chest]) {
      expect(cells.some(([at, id]) => id === furniture && accessible(at))).toBe(true)
    }
    expect(cells.some(([at, id]) => id === Block.HayBale && accessible(at))).toBe(site.configuration.get('Räume') === 3)
    expect(site.chests[0].loot.some(stack => stack.id === Block.WindgrainLoaf)).toBe(true)
  }
})

test('each workshop yard leaves materials next to a usable station', () => {
  const workshops = sites(yard)
  expect(new Set(workshops.map(site => site.configuration.get('Gewerk'))).size).toBe(3)
  expect(new Set(workshops.map(site => site.configuration.get('Dachzustand'))).size).toBe(3)
  for (const site of workshops) {
    expect(site.accessPoints.length).toBeGreaterThan(0)
    const cells = [...site.overview()]
    const accessible = reachedFromCourt(site)
    const smithy = site.configuration.get('Gewerk') === 'Schmiede'
    expect(cells.some(([at, id]) => stationFor(id) === (smithy ? 'furnace' : 'bench') && accessible(at))).toBe(true)
    expect(site.chests).toHaveLength(1)
    expect(accessible(site.chests[0].at)).toBe(true)
    if (smithy) {
      expect(site.chests[0].loot.some(stack => stack.id === Block.CopperOre)).toBe(true)
      expect(site.chests[0].loot.some(stack => stack.id === Block.Coal)).toBe(true)
    } else {
      const stock = site.configuration.get('Gewerk') === 'Zimmerei' ? Block.Boards : Block.Stone
      expect(site.chests[0].loot.some(stack => stack.id === stock)).toBe(true)
      expect(site.chests[0].loot.some(stack => stack.id === Item.Rod)).toBe(true)
    }
  }
})
