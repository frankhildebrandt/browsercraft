import { expect, test } from 'vitest'
import { stationFor } from '../src/game/crafting'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import market from '../src/world/prefabs/island/definitions/field/court/kleiner-saeulenmarkt'
import abandoned from '../src/world/prefabs/island/definitions/field/court/verlassener-marktstand'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function markets(design: typeof market) {
  return Array.from({ length: 40 }, (_, i) => new IslandPrefab(design, [63, 48, -18], seedHash(`Landmarkt ${i}`),
    prefabPalette(i % 2 ? 'hafermark' : 'mediterran', design, i), () => 46, undefined, i % 4))
}

test('the small market keeps a walkable aisle and one trading scale among the seeded stalls', () => {
  const sites = markets(market)
  expect(new Set(sites.map(site => site.configuration.get('Anordnung'))).size).toBe(3)
  expect(new Set(sites.map(site => site.configuration.get('Marktstände')))).toEqual(new Set([2, 3, 4]))
  for (const site of sites) {
    const cells = [...site.overview()]
    expect(cells.filter(([, id]) => id === Block.FreightCrate)).toHaveLength(Number(site.configuration.get('Marktstände')))
    expect(cells.filter(([, id]) => stationFor(id) === 'market')).toHaveLength(1)
    expect(site.chests.some(chest => chest.loot.some(stack => stack.id === Item.CopperIngot && stack.count >= 2))).toBe(true)
    const [{ at: [x, y, z] }] = site.accessPoints
    const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: -site.rotation * Math.PI / 2, pitch: 0 },
      (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 46 ? Block.Stone : Block.Air))
    const [tx, , tz] = site.world(0, 0, 0)
    const arrived = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) < .3
    for (let i = 0; i < 260 && !arrived(); i++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(arrived()).toBe(true)
  }
})

test('the abandoned booth has remnants and seeded goods to salvage', () => {
  const sites = markets(abandoned)
  expect(new Set(sites.map(site => site.configuration.get('Standware'))).size).toBe(3)
  expect(new Set(sites.map(site => site.configuration.get('Plane'))).size).toBe(3)
  expect(new Set(sites.map(site => site.chests[0].loot[0].id)).size).toBe(3)
  for (const site of sites) {
    const cells = [...site.overview()]
    expect(cells.some(([, id]) => id === Block.FreightCrate)).toBe(true)
    expect(cells.some(([, id]) => stationFor(id) === 'market')).toBe(false)
    expect(site.chests).toHaveLength(1)
    expect(site.chests[0].loot.length).toBeGreaterThan(1)
    expect(site.accessPoints.length).toBeGreaterThan(0)
  }
})
