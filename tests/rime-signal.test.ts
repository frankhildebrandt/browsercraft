import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { cellIndex, chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { advanceDaylight } from '../src/world/night-sky'
import signal from '../src/world/prefabs/island/definitions/expeditions/rime-signal'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { WEATHER_BLEND, WEATHER_PHASE } from '../src/world/weather'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
const forward = { forward: 1, strafe: 0, jump: false, descend: false, fast: false }

function walk(player: PlayerController, target: Vec3) {
  const distance = () => Math.hypot(target[0] - player.pose.position[0], target[2] - player.pose.position[2])
  player.pose.yaw = Math.atan2(player.pose.position[0] - target[0], player.pose.position[2] - target[2])
  for (let tick = 0; tick < 160 && distance() > .24; tick++) player.step(forward, SIMULATION_STEP)
  expect(distance()).toBeLessThan(.4)
  expect(player.pose.position[1]).toBeCloseTo(target[1], 0)
}

test('the signal station has walkable instrument floors in all seeded plans', () => {
  const variants = Array.from({ length: 36 }, (_, i) => new IslandPrefab(signal, [20, 86, -60],
    seedHash(`Wetterwarte ${i}`), prefabPalette('reifgrat', signal, i), () => 85, undefined, i % 4))
  const values = (key: string) => new Set(variants.map(p => p.configuration.get(key)))
  expect(values('Messgeschosse')).toEqual(new Set([2, 3, 4]))
  expect(values('Schutzräume')).toEqual(new Set([2, 3, 4]))
  expect(values('Wartenplan').size).toBe(3)
  for (const p of variants) {
    const [x, z] = ['Turmachse', 'Turmzeile'].map(key => Number(p.configuration.get(key)))
    const floors = Number(p.configuration.get('Messgeschosse'))
    const cells = new Map([...p.overview()].map(([at, id]) => [cellIndex(...at), id]))
    const read = (wx: number, wy: number, wz: number) => cells.get(cellIndex(wx, wy, wz)) ?? (wy < p.y ? Block.Stone : Block.Air)
    const at = (dx: number, y: number, dz: number) => center(p.world(x + dx, y, z + dz))
    const player = new PlayerController({ position: at(0, 1, 5), yaw: 0, pitch: 0 }, read)
    walk(player, at(0, 1, 2))
    for (let floor = 0; floor < floors; floor++) {
      const lane = floor % 2 ? 1 : 2, base = floor * 4 + 1
      walk(player, at(0, base, -3))
      walk(player, at(lane, base, -3))
      walk(player, at(lane, base + 4, 2))
      walk(player, at(0, base + 4, 2))
    }
    expect(p.chests).toHaveLength(2)
  }
})

test('using the generated weather glass reads live conditions and the next settled phase', () => {
  const seed = 'reifgrat:Expedition 5~reich'
  const world = new World('rime-station', seed, [], undefined, true, undefined, 1024, 'oval', 'reifgrat')
  const p = world.terrain.prefabs.find(prefab => prefab.design === signal)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const [x, z, floors] = ['Turmachse', 'Turmzeile', 'Messgeschosse'].map(key => Number(p.configuration.get(key)))
  const floor = floors * 4 + 1
  const glass = p.world(x - 2, floor, z - 1)
  expect(world.baseAt(...glass)).toBe(Block.WeatherGlass)
  const simulation = new IslandSimulation(world)
  simulation.applyAtmosphere({ weatherOverride: 'blizzard' })
  const session = new Session(world.id, signal.name, seed, 'collect', undefined, simulation)
  session.player.teleport({ position: center(p.world(x - 2, floor, z + 1)), yaw: -p.rotation * Math.PI / 2, pitch: -.45 })
  const notices: string[] = []
  const interaction = new InteractionSystem(session, { notice: message => notices.push(message),
    useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, glass)
  expect(notices).toHaveLength(1)
  expect(notices[0]).toContain('Schnee · Starker Wind')
  expect(notices[0]).toContain('Nächster Wetterabschnitt')
  expect(notices[0]).toContain('Wind 86 %')
  expect(world.baseAt(...glass)).toBe(Block.WeatherGlass)

  simulation.applyAtmosphere({ weatherOverride: null })
  session.weatherTime = WEATHER_PHASE * 3 + 22
  const next = WEATHER_PHASE * 4 + WEATHER_BLEND
  const expected = simulation.weather.sample(next, advanceDaylight(session.time, next - session.weatherTime))
  interaction.step({ mine: false, place: true, interact: true, force: false }, .25, glass)
  expect(notices[1]).toContain(`Nächster Wetterabschnitt ${expected.label}`)
})
