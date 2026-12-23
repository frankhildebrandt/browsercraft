import { expect, test } from 'vitest'
import { voiceOrganPipe } from '../src/game/sound/organ-note'
import { Session } from '../src/game/session'
import { BlockEffects } from '../src/render/block-effects'
import { Particles } from '../src/render/particles'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { World } from '../src/world/world'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import type { PlayerController } from '../src/game/player'
import { headingTo } from '../src/game/npcs/npc-walker'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'

test('both strokes of each organ key sound the same pipe on the action channel', () => {
  const tones: [number, string | undefined][] = []
  const session = new Session('organ', 'Pfeifenprobe', 'Kiesel', 'free')
  const cell: Vec3 = [4, 20, 7]
  const effects = new BlockEffects({ particles: new Particles() }, {
    play: () => { throw new Error('an organ key played a block placement sound') },
    chip() {}, resonate: (frequency, _source, voice) => tones.push([frequency, voice]),
  })
  for (const key of [Block.OrganBassKey, Block.OrganThirdKey, Block.OrganFifthKey]) {
    effects.remote(session, { kind: 'edit', cell, block: key + 1 }, key, null, true)
    effects.remote(session, { kind: 'edit', cell, block: key }, key + 1, null, true)
  }
  expect(tones).toEqual([146.83, 146.83, 174.61, 174.61, 220, 220].map(hz => [hz, 'pipe']))
})

test('the fifth sustains concert A3 while the wind chest releases its air', () => {
  const sampleRate = 24000
  const note = new Float32Array(sampleRate * 1.65)
  voiceOrganPipe(note, sampleRate, 220)
  const sustained = note.slice(sampleRate * .3, sampleRate * .8)
  const crossings = sustained.filter((value, i) => value > 0 && sustained[i - 1] <= 0).length
  expect(crossings / .5).toBeCloseTo(220, -1)
  expect(Math.max(...sustained)).toBeGreaterThan(.6)
  expect(note[0]).toBe(0)
  expect(Math.abs(note.at(-1)!)).toBe(0)
})

test('the Sturmwerften keep the boatworks and the Rathaus alongside the wave organ', () => {
  const designs = islandPrefabCatalog.regionalFor('sturmwerften').map(design => design.id)
  expect(designs).toEqual(expect.arrayContaining(['expedition-storm-boatworks', 'hamburger-rathaus', 'wave-organ-house']))
})

const centered = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

function walk(player: PlayerController, destination: Vec3) {
  const pos = player.pose.position
  const distance = () => Math.hypot(pos[0] - destination[0], pos[2] - destination[2])
  player.pose.yaw = headingTo(pos, destination)
  for (let i = 0; i < 480 && distance() > .15; i++) {
    player.step({ forward: .85, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  }
  expect(distance(), `blocked at ${pos} walking to ${destination}`).toBeLessThan(.25)
  expect(pos[1]).toBeCloseTo(destination[1], 0)
  player.stopHorizontal()
}

test.each([
  { seed: 3, at: [-258, 31, 56], pipes: 7, lean: 6, side: -1 },
  { seed: 5, at: [-146, 31, -153], pipes: 5, lean: 3, side: 1 },
])('a visitor walks in from shore and plays the harbour call on natural island $seed', ({ seed, at, pipes, lean, side }) => {
  const world = new World('organ', `sturmwerften:Schiefer Atem ${seed}~reich`, [], undefined, true, undefined, 768, 'oval')
  if (seed === 3) {
    expect(world.terrain.prefabs.map(p => p.design.id)).toEqual(expect.arrayContaining([
      'expedition-storm-boatworks', 'hamburger-rathaus', 'regional-sturmwerften-lookout', 'regional-sturmwerften-waterfront',
    ]))
  }
  const site = world.terrain.prefabs.find(p => p.design.id === 'wave-organ-house')!
  expect([site.x, site.y, site.z]).toEqual(at)
  expect(site.configuration.has('Zugang')).toBe(true)
  for (let cz = chunkOf(site.minZ - 2); cz <= chunkOf(site.maxZ + 2); cz++) {
    for (let cx = chunkOf(site.minX - 2); cx <= chunkOf(site.maxX + 2); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const span = (pipes - 1) * 2 + 3
  const material = (x: number, y: number, z: number) => world.baseAt(...site.world(x, y, z))
  for (let i = 0; i < pipes; i++) {
    const mouthX = side * (4 * i - span + 3 + Math.max(1, Math.round(lean * (i + 1) / pipes)))
    const y = 13 + 2 * i
    expect(material(mouthX, y + 1, 7)).toBe(Block.OrganBell + site.rotation * 8 + 6)
    expect(material(mouthX, y, 7)).toBe(Block.Air)
    expect(material(mouthX, y, 5)).toBe(Block.PolishedObsidian)
  }
  const session = new Session(world.id, site.design.name, world.seed, 'collect', undefined, new IslandSimulation(world))
  const { player } = session
  const [x, y, z] = site.accessPoints[0].at
  const shore = centered([x, y + 1, z])
  player.teleport({ position: [...shore], yaw: 0, pitch: 0 })
  const floor = (x: number, z: number) => centered(site.world(x, 2, z))
  walk(player, floor(0, -site.length + 1))
  walk(player, floor(0, site.length - 4))
  const notes: number[] = []
  const use = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
    resonated: (_, hz) => notes.push(hz) })
  for (const localX of [-2, 0, 2]) {
    const cell = site.world(localX, 3, site.length - 2)
    const target = centered(cell)
    target[1] += .35
    const eye = player.eye
    player.pose.yaw = headingTo(eye, target)
    player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
    use.step({ mine: false, place: true, interact: true, force: false }, .25, cell)
  }
  expect(notes).toEqual([146.83, 174.61, 220])
  expect(world.chests.hasItems(site.chests[0].at)).toBe(true)
  walk(player, floor(0, -site.length + 1))
  walk(player, shore)
})
