import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import station from '../src/world/prefabs/island/definitions/regional/gipsduenen/camp'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { skyExposure } from '../src/world/skylight'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

function court(p: IslandPrefab) {
  const plan = p.configuration.get('Hofzugang')
  return { archive: plan === 'Westgasse' ? -3 : plan === 'Ostgasse' ? 3 : 0,
    floor: -Number(p.configuration.get('Hofabsenkung')), face: 4 - p.length }
}

test('the canvas station changes court depth, access, shade width and the number of workrooms', () => {
  const sites = Array.from({ length: 36 }, (_, i) => new IslandPrefab(station, [-9, 62, 12],
    seedHash(`Segelhof ${i}`), prefabPalette('gipsduenen', station, i), () => 61, undefined, i % 4))
  const values = (feature: string) => new Set(sites.map(p => p.configuration.get(feature)))
  expect(values('Hofzugang').size).toBe(3)
  expect(values('Hofabsenkung')).toEqual(new Set([2, 3, 4]))
  expect(values('Werkstätten')).toEqual(new Set([2, 3, 4]))
  expect(values('Segelbreite')).toEqual(new Set([3, 5]))
  for (const p of sites) {
    const { archive, floor, face } = court(p)
    const canvas = p.configuration.get('Leinwand') === 'Kreideweiß' ? Block.LinenAwning : Block.OchreAwning
    const half = (Number(p.configuration.get('Segelbreite')) - 1) / 2
    expect(p.chests).toHaveLength(2)
    expect(p.writtenBlock(p.world(archive, floor + 1, face + 3))).toBeGreaterThanOrEqual(Block.ShadeReel)
    for (let x = -half; x <= half; x++) for (let z = face; z <= face + 2; z++) {
      expect(p.writtenBlock(p.world(archive + x, floor + 4, z))).toBe(canvas)
    }
    const doors = [-7, 7].flatMap(x => [-3, 5].map(z => p.writtenBlock(p.world(x - Math.sign(x) * 2, floor + 3, z))))
    expect(doors.filter(block => block === Block.CarvedKeystone)).toHaveLength(Number(p.configuration.get('Werkstätten')))
  }
})

test.each([10, 13])('the player descends to the court and enters the shaded archive on seed %i', index => {
  const seed = `gipsduenen:Segelhof ${index}~reich`
  const world = new World('dune-station', seed, [], undefined, true, undefined, 1024, 'oval', 'gipsduenen')
  const p = world.terrain.prefabs.find(site => site.design === station)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const { archive, floor, face } = court(p)
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const yaw = -p.rotation * Math.PI / 2
  const walk = () => session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  const reached = ([x, , z]: Vec3) => Math.hypot(x - session.player.pose.position[0], z - session.player.pose.position[2]) < .37
  session.player.teleport({ position: center(p.world(0, 1, p.length - 1)), yaw, pitch: 0 })
  const courtPath = center(p.world(0, floor + 1, p.length - 7))
  for (let tick = 0; tick < 200 && !reached(courtPath); tick++) walk()
  expect(reached(courtPath)).toBe(true)
  expect(session.player.pose.position[1]).toBeCloseTo(courtPath[1], 1)

  const reel = p.world(archive, floor + 1, face + 3)
  const canvas = p.world(archive, floor + 4, face + 1)
  const curtain = p.world(archive, floor + 1, face)
  const entry = center(curtain)
  const light = () => skyExposure(world.skyColumn(canvas[0], canvas[2]), canvas[1] - .3)
  const stored = world.baseAt(...canvas)
  const rolled = world.baseAt(...reel)
  const notice: string[] = []
  const system = new InteractionSystem(session, { notice: message => notice.push(message), useStation: () => {},
    changed: () => {}, fireChanged: () => {} })
  const use = () => system.step({ mine: false, place: true, interact: true, force: false }, .25, reel)
  const operator = center(p.world(archive, floor + 1, face + 5))
  session.player.teleport({ position: operator, yaw, pitch: -.43 })
  expect(bodyClear(entry, world.read)).toBe(false)
  expect(light()).toBe(0)
  use()
  expect(world.baseAt(...reel)).not.toBe(rolled)
  expect(world.baseAt(...canvas)).toBe(Block.Air)
  expect(bodyClear(entry, world.read)).toBe(true)
  expect(light()).toBe(1)
  session.player.teleport({ position: entry, yaw: yaw + Math.PI, pitch: -.3 })
  use()
  expect(notice.at(-1)).toContain('blockiert')
  expect(world.baseAt(...canvas)).toBe(Block.Air)

  session.player.teleport({ position: center(p.world(archive + 1, floor + 1, face + 2)), yaw, pitch: 0 })
  const room = center(p.world(archive + 1, floor + 1, face - 2))
  for (let tick = 0; tick < 160 && !reached(room); tick++) walk()
  expect(reached(room)).toBe(true)
  expect(p.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)
  session.player.teleport({ position: operator, yaw, pitch: -.43 })
  use()
  expect(world.baseAt(...reel)).toBe(rolled)
  expect(world.baseAt(...canvas)).toBe(stored)
  expect(bodyClear(entry, world.read)).toBe(false)
})
