import { expect, test } from 'vitest'
import { recipes } from '../src/game/crafting'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { architectureDirections, architectureStates } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import steps from '../src/world/prefabs/island/definitions/forest/woodland-ruin/efeutreppe'
import gate from '../src/world/prefabs/island/definitions/forest/woodland-ruin/verschlucktes-stadttor'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function ruins(design: typeof gate) {
  return Array.from({ length: 36 }, (_, i) => new IslandPrefab(design, [37, 51, -61], seedHash(`Verwachsene Wege ${i}`),
    prefabPalette(i % 2 ? 'nebelwald' : 'wurzelwildnis', design, i), () => 49, undefined, i % 4))
}

test('craftable wall ivy is climbable on each of the four faces', () => {
  const recipe = recipes.find(entry => entry.result.id === Block.WallIvy)
  expect(recipe?.ingredients).toEqual([{ id: Block.Moss, count: 2 }])
  for (const [direction, [dx, dz]] of architectureDirections.entries()) {
    const ivy = Block.WallIvy + direction
    const state = architectureStates.get(ivy)
    expect(state?.block.form).toBe('ladder')
    const player = new PlayerController({
      position: [.5 + dx * .14, 2, .5 + dz * .14], yaw: Math.atan2(-dx, -dz), pitch: 0,
    }, (x, y, z) => (y <= 1 || (x === dx && z === dz && y <= 5)) ? Block.Stone
      : x === 0 && z === 0 && y <= 5 ? ivy : Block.Air)
    for (let t = 0; t < 60; t++) player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    expect(player.pose.position[1]).toBeGreaterThan(4)
  }
})

function traverse(site: IslandPrefab, start: Vec3, points: readonly Vec3[]) {
  const at = ([x, y, z]: Vec3): Vec3 => [x + .5, y + 1, z + .5]
  const player = new PlayerController({ position: at(site.world(...start)), yaw: 0, pitch: 0 },
    (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 49 ? Block.Stone : Block.Air))
  for (const point of points) {
    const [tx, ty, tz] = at(site.world(...point))
    const [x, , z] = player.pose.position
    player.pose.yaw = Math.atan2(x - tx, z - tz)
    const arrived = () => Math.hypot(player.pose.position[0] - tx, player.pose.position[2] - tz) < .22 &&
      Math.abs(player.pose.position[1] - ty) < .12
    for (let step = 0; step < 280 && !arrived(); step++)
      player.step({ forward: .8, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    expect(arrived(), `${site.configuration.get('Aufstieg') ?? site.configuration.get('Torform')} blocked at ${point}`).toBe(true)
    player.stopHorizontal()
  }
}

test('the ivy stairs vary in height and reach a furnished landing on all routes', () => {
  const variants = ruins(steps)
  expect(new Set(variants.map(site => site.configuration.get('Aufstieg'))).size).toBe(3)
  expect(new Set(variants.map(site => site.configuration.get('Stufenzahl')))).toEqual(new Set([3, 4, 5]))
  for (const site of variants) {
    const rise = Number(site.configuration.get('Stufenzahl'))
    const style = site.configuration.get('Aufstieg')
    const side = style === 'Absatz links' ? -2 : style === 'Absatz rechts' ? 2 : 0
    const middle = Math.ceil(rise / 2)
    const turn = 2 - middle, top = 1 - rise + Number(!side)
    expect([...site.overview()].some(([, id]) => id === Block.GlowMoss)).toBe(true)
    expect(site.accessPoints.length).toBeGreaterThan(0)
    traverse(site, [0, 0, 3], side ? [[0, middle, turn], [side, middle, turn], [side, rise, top]] : [[0, rise, top]])
  }
})

test('the overgrown city gate leaves a through-route and a stocked guardroom', () => {
  const variants = ruins(gate)
  expect(new Set(variants.map(site => site.configuration.get('Torform'))).size).toBe(3)
  expect(new Set(variants.map(site => site.configuration.get('Wachräume')))).toEqual(new Set([1, 2]))
  for (const site of variants) {
    const l = site.length
    expect(site.chests).toHaveLength(1)
    expect(site.chests[0].loot.length).toBeGreaterThan(1)
    expect(site.accessPoints.length).toBeGreaterThan(0)
    traverse(site, [0, 0, l], [[0, 0, -l]])
  }
})
