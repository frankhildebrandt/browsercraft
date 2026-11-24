import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import chapel from '../src/world/prefabs/island/definitions/forest/woodland-ruin/waldkapelle'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('small chapels vary in size, shelter, and the way players retrieve the supplies', () => {
  const variants = Array.from({ length: 36 }, (_, i) => new IslandPrefab(chapel, [37, 49, -38], seedHash(`Waldkapelle ${i}`),
    prefabPalette(i % 2 ? 'nebelwald' : 'temperate', chapel, i), () => 47, undefined, i % 4))
  for (const key of ['Kapellenform', 'Dachzustand', 'Weggabe']) {
    expect(new Set(variants.map(site => site.configuration.get(key))).size).toBeGreaterThan(1)
  }
  for (const site of variants) {
    const cells = [...site.overview()]
    expect(cells.some(([, id]) => id >= Block.RootAmberGlass && id <= Block.RootVioletGlass + 1)).toBe(true)
    const sealed = site.configuration.get('Weggabe') === 'Nische hinter dem Dornsiegel'
    expect(cells.filter(([, id]) => id === Block.BrambleSeal)).toHaveLength(Number(sealed))
    expect(site.chests).toHaveLength(1)
    expect(site.chests[0].loot.length).toBeGreaterThan(1)
    const [{ at: [x, y, z] }] = site.accessPoints
    const player = new PlayerController({ position: [x + .5, y + 1, z + .5], yaw: -site.rotation * Math.PI / 2, pitch: 0 },
      (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 47 ? Block.Stone : Block.Air))
    const [tx, , tz] = site.world(0, 0, 1)
    const arrived = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) < .31
    for (let tick = 0; tick < 250 && !arrived(); tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(arrived()).toBe(true)
  }
})
