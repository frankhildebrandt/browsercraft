import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block, Item } from '../src/world/block-ids'
import { doorAt } from '../src/world/doors'
import { doorId } from '../src/world/construction'
import { seedHash } from '../src/world/noise'
import bivouac from '../src/world/prefabs/island/definitions/mountain/refuge/biwak-am-hang'
import winter from '../src/world/prefabs/island/definitions/mountain/refuge/winterlager'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'

function refuges(design: typeof winter) {
  return Array.from({ length: 32 }, (_, index) => new IslandPrefab(design, [25, 90, -33], seedHash(`Bergschutzhütte ${index}`),
    prefabPalette(index % 2 ? 'alpen' : 'winterlande', design, index), () => 89, undefined, index % 4))
}

function enter(site: IslandPrefab, read: ConstructorParameters<typeof PlayerController>[1]) {
  expect(site.accessPoints.length).toBeGreaterThan(0)
  const [x, y, z] = site.accessPoints[0].at
  const [ex, ey, ez] = site.world(0, 1, 0)
  const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: -site.rotation * Math.PI / 2, pitch: 0 }, read)
  const arrived = () => Math.hypot(player.pose.position[0] - ex - .5, player.pose.position[2] - ez - .5) < .24
  for (let t = 0; t < 240 && !arrived(); t++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  return arrived() && Math.abs(player.pose.position[1] - ey) < .05
}

function naturalFallback(site: IslandPrefab, x: number, y: number, z: number) {
  return site.writtenBlock([x, y, z]) ?? (y < site.y ? Block.Stone : Block.Air)
}

test('the hillside bivouac varies its cover and has open access to supplies', () => {
  const sites = refuges(bivouac)
  expect(new Set(sites.map(site => site.configuration.get('Wetterschutz'))).size).toBe(2)
  expect(new Set(sites.map(site => site.configuration.get('Dachdeckung'))).size).toBe(2)
  for (const site of sites) {
    const l = (Number(site.configuration.get('Länge')) - 1) / 2
    const screen = site.configuration.get('Wetterschutz') === 'Steinerne Windblende'
    expect(site.writtenBlock(site.world(1, 1, l)) === site.palette.stone).toBe(screen)
    expect(site.chests[0]?.loot.some(({ id }) => id === Block.RopeCoil)).toBe(true)
    expect([...site.overview()].filter(([, block]) => block === Block.BlueCarpet)).toHaveLength(site.configuration.get('Liegeplätze') as number)
    expect(enter(site, (x, y, z) => naturalFallback(site, x, y, z))).toBe(true)
  }
})

test('the winter lodge has a paired exterior door, a protected hearth and variable sleeping space', () => {
  const sites = refuges(winter)
  expect(new Set(sites.map(site => site.configuration.get('Grundriss'))).size).toBe(2)
  expect(new Set(sites.map(site => site.configuration.get('Liegeplätze')))).toEqual(new Set([2, 3]))
  for (const site of sites) {
    const l = (Number(site.configuration.get('Länge')) - 1) / 2
    const [dx, dy, dz] = site.world(0, 1, l)
    const read = (x: number, y: number, z: number) => naturalFallback(site, x, y, z)
    const panel = doorAt([dx, dy, dz], read)
    expect(panel?.paired).toBe(true)
    expect(panel?.state.open).toBe(false)
    const state = panel!.state
    expect(enter(site, read)).toBe(false)
    expect(enter(site, (x, y, z) => x === dx && z === dz && (y === dy || y === dy + 1)
      ? doorId(state.kind, state.facing, true, y !== dy) : read(x, y, z))).toBe(true)
    const cells = [...site.overview()]
    const hearth = cells.find(([, block]) => block === Block.Campfire)
    expect(hearth).toBeDefined()
    const [x, y, z] = hearth![0]
    expect(read(x, y - 1, z)).toBe(site.palette.stone)
    expect(read(x, y + 2, z)).toBe(site.palette.stone)
    expect(cells.filter(([, block]) => block === Block.BlueCarpet)).toHaveLength(site.configuration.get('Liegeplätze') as number)
    expect(site.chests[0]?.loot.some(({ id }) => id === Item.Firestarter)).toBe(true)
  }
})

test('naturally placed refuges have an authored landing at the foot of the entrance', () => {
  const sites = [0, 4, 8].flatMap(index =>
    new Terrain(`frostfjord:Bergschutzhütte ${index}~reich`, undefined, 768, 'oval', 'frostfjord').prefabs)
    .filter(site => site.design === bivouac || site.design === winter)
  expect(sites.length).toBeGreaterThan(0)
  expect(sites.every(site => site.accessPoints.length > 0)).toBe(true)
})
