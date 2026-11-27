import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { BlockSight, SIGHT_RANGE } from '../src/game/achievements/block-sight'
import { AchievementProgress } from '../src/game/achievements/journal'
import { AchievementTracker } from '../src/game/achievements/tracker'
import { PlayerController } from '../src/game/player'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { AREA, GENERATOR_VERSION, cellIndex, columnIndex, type BlockReader, type Vec3 } from '../src/world/grid'
import { packBlockDelta } from '../src/world/voxel-delta'
import { World } from '../src/world/world'

const ahead = (z: number): BlockReader => (_x, y, cz) => y < 0 ? Block.Stone : cz === z && y === 1 ? Block.Granite
  : cz === z - 1 && y === 1 ? Block.Sand : Block.Air
const looking = (yaw = 0, pitch = 0) => ({ position: [.5, 0, .5] as Vec3, yaw, pitch })

function watch(read: BlockReader) {
  const seen: number[] = []
  return { seen, sight: new BlockSight(read, id => seen.push(id)) }
}

test('the first visible block along the view and the block underfoot count as seen', () => {
  const { seen, sight } = watch(ahead(-20))
  sight.step(looking(), .05)
  expect(seen).toEqual([Block.Stone, Block.Granite])
})

test('blocks beyond the sight range stay unseen', () => {
  const { seen, sight } = watch(ahead(-SIGHT_RANGE - 2))
  sight.step(looking(), .05)
  expect(seen).toEqual([Block.Stone])
})

test('sight samples only a few times per second', () => {
  const { seen, sight } = watch(ahead(-10))
  sight.step(looking(), .05)
  sight.step(looking(), .1)
  sight.step(looking(), .1)
  expect(seen).toHaveLength(2)
  sight.step(looking(), .1)
  expect(seen).toHaveLength(4)
})

test('the achievement tracker records seen kinds in the global journal only', () => {
  const world = new World('test', 'temperate:Blickwinkel~wild', [], GENERATOR_VERSION, false, undefined, 256, 'oval', 'temperate')
  const { revision } = world.request(0, 0)
  const data = new Uint16Array(AREA * 48)
  data.fill(Block.Stone, columnIndex(0, 31, 0), columnIndex(0, 32, 0))
  world.acceptData(0, 0, revision, data, null, new Map())
  world.set(8, 33, 2, Block.OakStairs + 2)
  const player = new PlayerController({ position: [8.5, 32, 14.5], yaw: 0, pitch: 0 }, world.read, world.submerged)
  const global = new AchievementProgress(), island = new AchievementProgress()
  new AchievementTracker(world, global, island, () => {}).step(player, .05, false, true)
  expect(global.snapshot().blocksSeen).toEqual([Block.Stone, Block.OakStairs])
  expect(island.snapshot().blocksSeen).toEqual([])
})

const account = 'a'.repeat(64)
const profile = { name: 'Frank', avatar: 'runa' } as const
const target: Vec3 = [0, 81, -3]
const input: Input = { type: 'input', pose: { position: [.5, 80, .5], yaw: 0, pitch: 0 }, target, item: Block.Air, slot: 0,
  motion: 'Idle', mine: false, place: false, force: false }

function mineLog(mode: 'collect' | 'free') {
  const floor = [-2, -3].flatMap(z => Array.from({ length: 80 }, (_, index) => cellIndex(0, index + 1, z) * 16 + Block.Stone))
  const room = new Room({ code: 'A234567', seed: 'Kiesel', mode, generator: GENERATOR_VERSION, time: 78,
    deltas: [...floor, packBlockDelta(cellIndex(...target), Block.Log)], fires: [] })
  const global = new AchievementProgress()
  const events: ServerMessage[] = []
  room.join('a', profile, message => events.push(message), account, { achievementGlobal: global })
  for (let tick = 0; tick < 30; tick++) {
    room.input('a', { ...input, item: mode === 'free' ? Block.Stone : Block.Air, mine: true, held: true })
    room.tick(.05)
  }
  expect(events.filter(event => event.type === 'block' && event.block === Block.Air && event.cell.join() === target.join()),
    mode).toHaveLength(1)
  return global.snapshot()
}

test('mined kinds count only in collect mode', () => {
  expect(mineLog('collect').blocksMined).toEqual([Block.Log])
  expect(mineLog('free').blocksMined).toEqual([])
})

test('a mined block counts as seen even when it was never in view', () => {
  const world = new World('test', 'temperate:Blickwinkel~wild', [], GENERATOR_VERSION, false, undefined, 256, 'oval', 'temperate')
  const global = new AchievementProgress()
  const tracker = new AchievementTracker(world, global, new AchievementProgress(), () => {})
  tracker.mined(Block.OakWindow + 1, false)
  tracker.mined(Block.Air, true)
  expect(global.snapshot()).toMatchObject({ blocksSeen: [Block.OakWindow], blocksMined: [] })
  tracker.mined(Block.Granite, true)
  expect(global.snapshot()).toMatchObject({ blocksSeen: [Block.Granite, Block.OakWindow], blocksMined: [Block.Granite] })
})
