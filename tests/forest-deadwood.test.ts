import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import windfall from '../src/world/prefabs/island/definitions/forest/fallen-log/bemooster-windwurf'
import hollow from '../src/world/prefabs/island/definitions/forest/fallen-log/umgestuerzte-hohlbuche'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { faceTile, Tile } from '../src/world/tiles'

function sites(design: typeof hollow) {
  return Array.from({ length: 32 }, (_, i) => new IslandPrefab(design, [12, 46, -18], seedHash(`Totholz ${i}`),
    prefabPalette(i % 2 ? 'temperate' : 'nebelwald', design, i), () => 45, undefined, i % 4))
}

test('laid deadwood shows rings on the tips and yields the same reusable block in both axes', () => {
  expect(blocks[Block.Deadwood].placementState(1)).toBe(Block.Deadwood + 1)
  expect(blocks[Block.Deadwood + 1].drop).toBe(Block.Deadwood)
  expect(faceTile(Block.Deadwood, 0, 0, 1)).toBe(Tile.Rings)
  expect(faceTile(Block.Deadwood, 0, 1, 0)).toBe(Tile.Bark)
  expect(faceTile(Block.Deadwood + 1, 0, 1, 0)).toBe(Tile.Rings)
  expect(faceTile(Block.Deadwood + 1, 1, 0, 0)).toBe(Tile.Bark)
})

test('the uprooted windfall has a soil depression and a visibly different root plate and crown', () => {
  const variants = sites(windfall)
  expect(new Set(variants.map(site => site.configuration.get('Wurzelscheibe'))).size).toBe(3)
  expect(new Set(variants.map(site => site.configuration.get('Stammlänge'))).size).toBe(3)
  for (const site of variants) {
    const l = (Number(site.configuration.get('Stammlänge')) - 1) / 2
    const cells = [...site.overview()]
    expect(site.writtenBlock(site.world(0, -1, -l - 2))).toBe(Block.Air)
    expect(cells.some(([, id]) => id === Block.RootLoam)).toBe(true)
    expect(cells.some(([, id]) => id === Block.GlowMoss || id === Block.ShelfFungus)).toBe(true)
    expect(cells.some(([, id]) => id === Block.Deadwood + site.rotation % 2)).toBe(true)
  }
})

test('the hollow tree has an actual walkable entrance and varied contents', () => {
  const variants = sites(hollow)
  expect(new Set(variants.map(site => site.configuration.get('Innenraum'))).size).toBe(3)
  expect(new Set(variants.map(site => site.configuration.get('Stammlänge'))).size).toBe(3)
  for (const site of variants) {
    const [{ at: [x, y, z] }] = site.accessPoints
    const yaw = -site.rotation * Math.PI / 2
    const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw, pitch: 0 },
      (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 45 ? Block.Earth : Block.Air))
    const [tx, , tz] = site.world(0, 0, 1)
    const arrived = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) < .28
    for (let i = 0; i < 250 && !arrived(); i++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(arrived()).toBe(true)
    const stash = site.configuration.get('Innenraum') === 'Wandererversteck'
    expect(site.chests).toHaveLength(Number(stash))
    if (stash) expect(site.chests[0].loot.length).toBeGreaterThan(1)
  }
})
