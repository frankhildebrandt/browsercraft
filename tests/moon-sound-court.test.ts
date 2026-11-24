import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import court from '../src/world/prefabs/island/definitions/regional/mondseen/waterfront'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
const chords = ['Ohne Grundton', 'Ohne Mittelton', 'Ohne Oberton']
const pitches = [0, 1, 2] as const

test('the lake court writes each of its three seed clues into the floor where the player can see it', () => {
  const sites = Array.from({ length: 36 }, (_, i) => new IslandPrefab(court, [16, 67, -38],
    seedHash(`Klanghof ${i}`), prefabPalette('mondseen', court, i), () => 65, undefined, i % 4))
  const values = (k: string) => new Set(sites.map(p => p.configuration.get(k)))
  expect(values('Uferplan').size).toBe(3)
  expect(values('Klangbild')).toEqual(new Set(chords))
  expect(values('Pavillons')).toEqual(new Set([2, 3, 4]))
  for (const p of sites) {
    const face = 4 - p.length
    const silent = chords.indexOf(String(p.configuration.get('Klangbild')))
    expect(p.chests).toHaveLength(2)
    for (const i of pitches) {
      const x = (i - 1) * 3
      expect(p.writtenBlock(p.world(x, 1, face + 5))).toBe(Block.ResonanceBowl + i * 2)
      expect(p.writtenBlock(p.world(x, 0, face + 3))).toBe(i === silent ? Block.BlueSlate : Block.IvoryTile)
    }
  }
})

test.each([2, 3, 9])('only the indicated notes release the seal without replacing the tuned bowls on seed %i', index => {
  const seed = `mondseen:Klanghof ${index}~reich`
  const world = new World('moon-sound-court', seed, [], undefined, true, undefined, 1024, 'oval', 'mondseen')
  const p = world.terrain.prefabs.find(site => site.design === court)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const face = 4 - p.length
  const silent = chords.indexOf(String(p.configuration.get('Klangbild')))
  const session = new Session(world.id, court.name, seed, 'collect', undefined, new IslandSimulation(world))
  const yaw = -p.rotation * Math.PI / 2
  const changes: Vec3[] = [], sounds: number[] = []
  world.onBlockChange = ({ cell }) => changes.push(cell)
  const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {},
    resonated: (_at, frequency) => sounds.push(frequency) })
  const interact = (x: number, z: number) => {
    session.player.teleport({ position: center(p.world(x, 1, z + 2)), yaw, pitch: -.43 })
    use.step({ mine: false, place: true, interact: true, force: false }, .25, p.world(x, 1, z))
  }
  const door = p.world(0, 1, face), seal = p.world(0, 1, face + 2)
  const original = world.baseAt(...seal)
  interact(0, face + 2)
  expect(world.baseAt(...door)).toBe(Block.WindAshlar)
  expect(changes).toHaveLength(0)

  for (const i of pitches) interact((i - 1) * 3, face + 5)
  expect(new Set(sounds).size).toBe(3)
  interact(0, face + 2)
  expect(world.baseAt(...seal)).toBe(original)
  expect(world.baseAt(...door)).toBe(Block.WindAshlar)
  interact((silent - 1) * 3, face + 5)
  changes.length = 0
  interact(0, face + 2)
  expect(world.baseAt(...seal)).not.toBe(original)
  expect(changes).toHaveLength(7)
  for (const i of pitches) {
    expect(world.baseAt(...p.world((i - 1) * 3, 1, face + 5))).toBe(Block.ResonanceBowl + i * 2 + Number(i !== silent))
  }
  session.player.teleport({ position: center(p.world(1, 1, face + 3)), yaw, pitch: 0 })
  const target = center(p.world(1, 1, face - 2))
  const reached = () => Math.hypot(target[0] - session.player.pose.position[0], target[2] - session.player.pose.position[2]) < .33
  for (let tick = 0; tick < 160 && !reached(); tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(reached()).toBe(true)
  expect(p.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)
})
