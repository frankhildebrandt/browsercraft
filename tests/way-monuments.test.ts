import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import sunGate from '../src/world/prefabs/island/definitions/field/monument/sonnentor'
import waymark from '../src/world/prefabs/island/definitions/field/monument/wanderermal'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function monuments(design: typeof sunGate) {
  return Array.from({ length: 40 }, (_, i) => new IslandPrefab(design, [-37, 48, 61], seedHash(`Wegzeichen ${i}`),
    prefabPalette(i % 2 ? 'hafermark' : 'steppe', design, i), () => 46, undefined, i % 4))
}

function canPass(site: IslandPrefab) {
  const [x, y, z] = site.world(0, 1, site.length)
  const [tx, ty, tz] = site.world(0, 1, -site.length)
  const player = new PlayerController({ position: [x + .5, y, z + .5], yaw: -site.rotation * Math.PI / 2, pitch: 0 },
    (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 46 ? Block.Stone : Block.Air))
  const arrived = () => Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) < .23 &&
    Math.abs(player.pose.position[1] - ty) < .13
  for (let t = 0; t < 280 && !arrived(); t++)
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  expect(arrived(), `${site.design.name} must leave its central lane clear`).toBe(true)
}

test('sun gates leave the road open and seed the lock separately from the portal', () => {
  const gates = monuments(sunGate)
  expect(new Set(gates.map(site => site.configuration.get('Torform'))).size).toBe(3)
  expect(new Set(gates.map(site => site.configuration.get('Fundzugang'))).size).toBe(2)
  for (const site of gates) {
    expect(site.accessPoints.length).toBeGreaterThan(0)
    expect(site.chests).toHaveLength(1)
    const lenses = [...site.overview()].filter(([, id]) => id === Block.SolarLock)
    expect(lenses).toHaveLength(site.configuration.get('Fundzugang') === 'Lichtschloss' ? 1 : 0)
    for (const [[x, y, z]] of lenses) expect(site.writtenBlock([x, y - 2, z])).toBe(Block.SunstoneBrick)
    canPass(site)
  }
})

test('waymarks are visible beside the path and offer an optional sheltered rest', () => {
  const markers = monuments(waymark)
  expect(new Set(markers.map(site => site.configuration.get('Wegzeichen'))).size).toBe(3)
  expect(new Set(markers.map(site => site.configuration.get('Rastplatz'))).size).toBe(3)
  for (const site of markers) {
    expect(site.accessPoints.length).toBeGreaterThan(0)
    const marker = site.configuration.get('Wegzeichen')
    const id = marker === 'Vermessungsstein' ? Block.SurveyStone : marker === 'Wegkreuz' ? Block.BronzeMedallion : Block.MemorialFinial
    expect([...site.overview()].some(([, block]) => block === id)).toBe(true)
    canPass(site)
  }
})
