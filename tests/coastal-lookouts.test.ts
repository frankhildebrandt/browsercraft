import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import column from '../src/world/prefabs/island/definitions/shore/shore-tower/leuchtsaeule'
import patrol from '../src/world/prefabs/island/definitions/shore/shore-tower/strandwacht'
import fish from '../src/world/prefabs/island/definitions/shore/shore-tower/fischfeuer'
import rampart from '../src/world/prefabs/island/definitions/shore/shore-tower/zinnenleuchte'
import mast from '../src/world/prefabs/island/definitions/shore/shore-tower/signalstation'
import tower from '../src/world/prefabs/island/definitions/shore/shore-tower/feuerturm'
import lookout from '../src/world/prefabs/island/definitions/shore/shore-tower/kleine-lotsenwarte'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function coast(design: typeof tower) {
  return Array.from({ length: 36 }, (_, i) => new IslandPrefab(design, [51, 40, -30], seedHash(`Küstenwache ${i}`),
    prefabPalette(i % 2 ? 'klippen' : 'suedsee', design, i), () => 38, undefined, i % 4))
}

function climbFlights(site: IslandPrefab, floors: number, span: number, step: number, l: number) {
  const read = (x: number, y: number, z: number) => site.writtenBlock([x, y, z]) ?? (y <= 38 ? Block.Stone : Block.Air)
  for (let floor = 0; floor < floors; floor++) {
    const at = site.world(span - (floor % 2 ? 3 : 2), floor * step + 1, 1 - l)
    const position: Vec3 = [at[0] + .5, at[1], at[2] + .5]
    const player = new PlayerController({ position, yaw: Math.PI - site.rotation * Math.PI / 2, pitch: 0 }, read)
    expect(bodyClear(position, read)).toBe(true)
    const top = site.y + (floor + 1) * step + .96
    for (let frame = 0; frame < 190 && player.pose.position[1] < top; frame++)
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    expect(player.pose.position[1], `cannot climb flight ${floor + 1} in ${site.design.name}`).toBeGreaterThanOrEqual(top)
  }
}

test('coastal fire towers vary their profiles and floor count and each staircase reaches the signal', () => {
  const towers = coast(tower)
  expect(new Set(towers.map(site => site.configuration.get('Turmform'))).size).toBe(3)
  expect(new Set(towers.map(site => site.configuration.get('Geschosse')))).toEqual(new Set([2, 3]))
  expect(new Set(towers.map(site => site.configuration.get('Signal bei Entdeckung'))).size).toBe(2)
  for (const site of towers) {
    expect(site.accessPoints).toHaveLength(1)
    expect(site.chests[0].loot.length).toBeGreaterThan(1)
    const lens = [...site.overview()].find(([, id]) => id === Block.CoastLens || id === Block.LitCoastLens)?.[1]
    expect(lens).toBeDefined()
    expect(blocks[lens!].useReplacement).toBeDefined()
    climbFlights(site, Number(site.configuration.get('Geschosse')), Number(site.configuration.get('Schaftbreite')), 4, 4)
  }
})

test('short pilot lookouts have a walkable lookout and recognisable navigation furnishings', () => {
  const lookouts = coast(lookout)
  expect(new Set(lookouts.map(site => site.configuration.get('Wartendeck'))).size).toBe(3)
  expect(new Set(lookouts.map(site => site.configuration.get('Deckhöhe')))).toEqual(new Set([4, 5]))
  for (const site of lookouts) {
    const cells = [...site.overview()]
    expect(cells.some(([, id]) => id === Block.SurveyStone)).toBe(true)
    expect(cells.some(([, id]) => id === Block.CeramicJug)).toBe(true)
    expect(site.accessPoints).toHaveLength(1)
    expect(site.chests).toHaveLength(1)
    climbFlights(site, 1, 3, Number(site.configuration.get('Deckhöhe')), 4)
  }
})

test('each shore signal has an inland approach, a staffed gallery and a usable light', () => {
  for (const design of [column, patrol, fish, rampart, mast]) {
    expect(design.profile.faceWater).toBe('coast')
    for (const site of coast(design).slice(0, 12)) {
      expect(site.chests, design.name).toHaveLength(1)
      expect(site.accessPoints.length).toBeGreaterThan(0)
      const floors = Number(site.configuration.get('Geschosse'))
      const width = Number(site.configuration.get('Schaftbreite'))
      const watch = site.workspots.find(w => w.chore === 'watch')!
      expect(watch.at[1]).toBe(site.y + floors * 4 + 1)
      expect([...site.overview()].some(([, block]) => block === Block.CoastLens || block === Block.LitCoastLens)).toBe(true)
      climbFlights(site, floors, width, 4, 4)
    }
  }
})
