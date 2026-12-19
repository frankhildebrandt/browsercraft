import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'
import { Room } from '../server/room'
import { RoomStore } from '../server/room-store'
import { canDiscover } from '../src/game/achievements/discovery'
import { achievementById } from '../src/game/achievements/catalog'
import { achievementAvailable, AchievementProgress } from '../src/game/achievements/journal'
import { surveyedSummit } from '../src/game/achievements/summits'
import { AchievementTracker } from '../src/game/achievements/tracker'
import { recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { LocalIslands, localArrival } from '../src/game/local-islands'
import { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { makeRecord } from '../src/save/save-record'
import { Block } from '../src/world/block-ids'
import { AREA, GENERATOR_VERSION, columnIndex } from '../src/world/grid'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { definePrefab } from '../src/world/prefabs/island/prefab-design'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

function flat() {
  const world = new World('test', 'temperate:Abzeichen~wild', [], GENERATOR_VERSION, false, undefined, 256, 'oval', 'temperate')
  const { revision } = world.request(0, 0)
  const data = new Uint16Array(AREA * 48)
  data.fill(Block.Stone, columnIndex(0, 31, 0), columnIndex(0, 32, 0))
  world.acceptData(0, 0, revision, data, null, new Map())
  return world
}

test('the cloud milestone is offered on high alpine terrain and absent on a small island', () => {
  const goal = achievementById.get('island-height-3')!
  const high = new Terrain('alpen:Hochgrat', GENERATOR_VERSION, 10000, 'oval', 'alpen', 6144)
  const low = new Terrain('alpen:Hochgrat', GENERATOR_VERSION, 256, 'oval', 'alpen')
  expect(achievementAvailable(goal, 'alpen', surveyedSummit(low))).toBe(false)
  expect(achievementAvailable(goal, 'alpen', surveyedSummit(high))).toBe(true)
  expect(achievementAvailable(goal, 'alpen', 649)).toBe(false)
  expect(achievementAvailable(goal, 'alpen', 650)).toBe(true)
})

test('neither a legacy height counter, a tower, nor flight proves a natural summit', () => {
  const world = flat()
  const player = new PlayerController({ position: [8.5, 650, 8.5], yaw: 0, pitch: 0 }, world.read, world.submerged)
  world.set(8, 649, 8, Block.Stone)
  const island = new AchievementProgress({ totals: { height: 900 } })
  const unlocked: string[] = []
  const tracker = new AchievementTracker(world, new AchievementProgress(), island, (_, awards) => {
    unlocked.push(...awards.map(award => award.id))
  })
  tracker.step(player, 1, false, true)
  tracker.publish()
  expect(island.snapshot().totals.summit).toBeUndefined()
  expect(tracker.view.summitHeight).toBeLessThan(650)
  expect(unlocked).toEqual([])

  // A narrow peak that the initial survey missed is confirmed by a real visit.
  vi.spyOn(world.terrain, 'surface').mockImplementation((x, z) => x === 8 && z === 8 ? 649 : 31)
  tracker.step(player, 1, true, true)
  tracker.publish()
  expect(unlocked).toEqual([])
  tracker.step(player, 1, false, true)
  tracker.publish()
  expect(tracker.view.summitHeight).toBe(650)
  expect(unlocked).toContain('island-height-3')
  const restored = new AchievementTracker(world, new AchievementProgress(), new AchievementProgress(island.snapshot()), () => {})
  expect(restored.view.summitHeight).toBe(650)
  expect(restored.view.island?.earned['island-height-3']).toBeDefined()
})

test('distance counts swept movement on foot and excludes flight and repositioning', () => {
  const world = flat()
  const player = new PlayerController({ position: [8.5, 32, 8.5], yaw: 0, pitch: 0 }, world.read, world.submerged)
  const global = new AchievementProgress(), island = new AchievementProgress()
  const earned: string[] = []
  const tracker = new AchievementTracker(world, global, island, (_, unlocked) => earned.push(...unlocked.map(item => item.id)))
  const movement = { forward: 1, strafe: 0, jump: false, descend: false, fast: true }
  for (let tick = 0; tick < 1000; tick++) {
    if (player.pose.position[2] < 2) player.pose.yaw = Math.PI
    if (player.pose.position[2] > 13) player.pose.yaw = 0
    player.step(movement, 1 / 60)
    tracker.step(player, 1 / 60, false)
  }
  tracker.publish()
  expect(earned).toContain('island-walk-1')
  expect(earned.filter(id => id === 'island-walk-1')).toHaveLength(1)
  const before = global.snapshot().totals.walk
  player.teleport({ position: [8.5, 38, 8.5], yaw: 0, pitch: 0 })
  player.flying = true
  player.step(movement, 1 / 60)
  tracker.step(player, 1 / 60, true)
  expect(global.snapshot().totals.walk).toBe(before)
  expect(global.snapshot().totals.climb).toBeUndefined()
})

test('glider progress measures real flight and lift while rejecting discontinuities', () => {
  const world = flat()
  const player = new PlayerController({ position: [2, 35, 7], yaw: 0, pitch: 0 }, world.read, world.submerged)
  const global = new AchievementProgress(), island = new AchievementProgress()
  const tracker = new AchievementTracker(world, global, island, () => {})
  const air = (source: 'thermal' | 'street' | 'ridge') => () => ({ east: 0, south: 0, up: 15, source })
  const observe = (x: number, y: number, source: 'thermal' | 'street' | 'ridge') => {
    player.pose.position = [x, y, 7]
    tracker.step(player, .05, true, true, air(source))
  }
  observe(2, 35, 'thermal')
  observe(3, 35.5, 'thermal')
  observe(3, 35.5, 'street')
  observe(5, 35.5, 'street')
  observe(6, 35.5, 'ridge')
  observe(14, 36, 'thermal')
  expect(global.snapshot().totals).toMatchObject({ glide: 4, thermals: .5, cloudGlide: 2, ridgeGlide: 1 })
  expect(island.value('longGlide')).toBe(4)
  tracker.step(player, .05, true, true)
  observe(14, 37, 'thermal')
  expect(global.value('thermals')).toBe(.5)
  observe(14, 32, 'street')
  expect(global.value('cloudGlide')).toBe(2)
})

test('the island journal hides station milestones that its metro network cannot serve', () => {
  const stations = achievementById.get('island-metroStops-2')!
  const surface = achievementById.get('island-metroSurface-1')!
  expect(achievementAvailable(stations, 'urban', 0, { stations: 3, surface: false })).toBe(false)
  expect(achievementAvailable(stations, 'urban', 0, { stations: 4, surface: false })).toBe(true)
  expect(achievementAvailable(surface, 'urban')).toBe(false)
  expect(achievementAvailable(surface, 'urban', 0, { stations: 4, surface: true })).toBe(true)
})

test('the journal of a moon hides glides, which need air', () => {
  const thermals = achievementById.get('island-thermals-1')!
  expect(achievementAvailable(thermals, 'alpen')).toBe(true)
  expect(achievementAvailable(thermals, 'kratermeer')).toBe(false)
  expect(achievementAvailable(achievementById.get('global-glide-1')!, 'kratermeer')).toBe(true)
  expect(achievementAvailable(achievementById.get('island-walk-1')!, 'kratermeer')).toBe(true)
})

test('landmarks count from nearby clear sight, including a biome-specific named landmark only once', () => {
  const world = flat()
  const design = definePrefab({ lore: { stories: ['Eine Geschichte vom Prüfstand.'] }, id: 'gipfelmal', name: 'Prüfmal', site: 'mountain', family: 'test',
    trimOffset: 0, profile: { width: 1, length: 1, height: 4, groundProbeReach: 1 } },
  p => p.box(0, 0, 0, 0, 3, 0, Block.Granite))
  const site = new IslandPrefab(design, [10, 31, 8], 1, prefabPalette('alpen', design, 1), () => 31, undefined, 0)
  for (let y = 31; y <= 34; y++) world.set(10, y, 8, Block.Granite)
  expect(canDiscover(world, [.2, 33, 8.5], site)).toBe(true)
  expect(canDiscover(world, [-.5, 33, 8.5], site)).toBe(false)
  expect(canDiscover(world, [4.5, 33, 8.5], site)).toBe(true)
  for (let y = 32; y < 37; y++) world.set(7, y, 8, Block.Stone)
  expect(canDiscover(world, [4.5, 33, 8.5], site)).toBe(false)

  const book = new AchievementProgress()
  book.discover('site:alpen:gipfelmal', 'landmarks')
  book.discover('site:alpen:gipfelmal', 'landmarks')
  const unlocked = book.check('global').map(item => item.id)
  expect(unlocked).toEqual(expect.arrayContaining(['global-landmarks-1', 'global-biome-alpen-1', 'global-site-gipfelmal']))
  expect(book.snapshot().totals.landmarks).toBe(1)
  expect(book.check('global')).toEqual([])
})

test('local travel restores the destination journal and regeneration clears only that island', () => {
  const source = new Session('root', 'Erste Insel', 'temperate:Erfolge', 'free')
  source.islandAchievements.add('walk', 60)
  source.islandAchievements.check('island')
  const local = LocalIslands.start(source)
  const record = makeRecord(source.snapshot(), 1, local.record)
  const another = { ...local.record.islands[0], name: 'Zweite Insel', code: 'other' }
  const away = localArrival(source, another, undefined, 'temperate:Zweite')
  expect(away.islandAchievements.snapshot().earned).toEqual({})
  const back = localArrival(away, local.record.islands[0], record)
  expect(back.islandAchievements.snapshot().earned['island-walk-1']).toBeDefined()
  const regenerated = local.regenerate(back, { seed: source.seed, biome: 'temperate', shape: 'oval', width: 256, environment: back.island.environment })
  expect(regenerated.next.islandAchievements.snapshot().earned).toEqual({})
  expect(back.islandAchievements.snapshot().earned['island-walk-1']).toBeDefined()
})

test('online crafting unlocks and persists private character progress across rooms and island resets', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-erfolge-'))
  try {
    const store = new RoomStore(directory)
    await store.open()
    const account = 'a'.repeat(64), profile = { name: 'Frank', avatar: 'runa' } as const
    const inventory = new Inventory()
    inventory.add(Block.Log, 10)
    const record: RoomRecord = { code: 'A234567', seed: 'temperate:Erfolge~wild', generator: GENERATOR_VERSION,
      width: 256, shape: 'oval', biome: 'temperate', mode: 'collect', owner: account, time: 78, deltas: [], fires: [],
      players: { [account]: { inventory: inventory.snapshot(), offshore: { health: 100, exposure: 0 } } } }
    const room = new Room(record)
    const events: ServerMessage[] = []
    room.join('owner', profile, event => events.push(event), account, { achievementGlobal: store.achievementProgress(account) })
    room.command('owner', { type: 'stop' })
    const recipe = recipes.findIndex(recipe => recipe.result.id === Block.Boards)
    room.command('owner', { type: 'craft', recipe, amount: 2 })
    const update = events.find(event => event.type === 'achievements' && event.unlocks.length)
    expect(update).toMatchObject({ unlocks: expect.arrayContaining([
      expect.objectContaining({ id: 'global-crafted-1' }), expect.objectContaining({ id: 'island-crafted-1' }),
    ]) })
    store.checkpointAchievements()
    store.write(room.snapshot())
    const restarted = new RoomStore(directory)
    await restarted.open()
    const saved = restarted.read(record.code)!
    expect(saved.achievements?.[account].earned['island-crafted-1']).toBeDefined()
    const next = new Room({ ...record, code: 'B234567' })
    const welcome = next.join('owner', profile, () => {}, account, { achievementGlobal: restarted.achievementProgress(account) })
    expect(welcome.achievements?.global.earned['global-crafted-1']).toBeDefined()
    expect(welcome.achievements?.island?.earned).toEqual({})

    room.administer('owner', { type: 'island-reset', seed: record.seed, biome: 'temperate',
      shape: 'oval', width: 256, environment: { time: 78, weatherOverride: null, skyOverride: null, effectOverride: null } }, record => store.write(record))
    const reset = events.filter(event => event.type === 'welcome').at(-1)
    expect(reset?.achievements?.global.earned['global-crafted-1']).toBeDefined()
    expect(reset?.achievements?.island?.earned).toEqual({})
    expect(store.read(record.code)?.achievements).toBeUndefined()
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
