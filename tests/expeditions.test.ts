import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { islandBiome } from '../src/world/biomes'
import { expeditionBiomes } from '../src/world/expedition-biomes'
import { expeditionDensities, expeditionDensity, splitExpeditionSeed } from '../src/world/expedition-density'
import { GENERATOR_VERSION, URBAN_REGION_VERSION, cellIndex, chunkOf, columnIndex, localOf, type Vec3 } from '../src/world/grid'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import northReservoir from '../src/world/prefabs/island/definitions/expeditions/north-reservoir'
import rootPerches from '../src/world/prefabs/island/definitions/expeditions/root-perches'
import sporeBoardwalk from '../src/world/prefabs/island/definitions/expeditions/spore-boardwalk'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { World } from '../src/world/world'

test('each expedition biome can be reached or selected by seed and has a buildable site of its own', () => {
  const biomes = Object.keys(expeditionBiomes) as (keyof typeof expeditionBiomes)[]
  const drawn = new Set(Array.from({ length: 512 }, (_, i) => islandBiome(`Überfahrt ${i}`, GENERATOR_VERSION)))
  for (const biome of biomes) {
    expect(drawn.has(biome), biome).toBe(true)
    expect(islandBiome(`${biome}:Expedition 1~reich`, GENERATOR_VERSION)).toBe(biome)
    expect(islandBiome(`${biome}:Expedition 1`, URBAN_REGION_VERSION)).not.toBe(biome)
    let location: { terrain: Terrain; prefab: Terrain['prefabs'][number] } | undefined
    for (let i = 0; i < 4 && !location; i++) {
      const terrain = new Terrain(`${biome}:Expedition ${i}~reich`, undefined, 1024, 'oval', biome)
      const prefab = terrain.prefabs.find(prefab => islandPrefabCatalog.regionalFor(biome).includes(prefab.design))
      if (prefab) location = { terrain, prefab }
    }
    expect(location, biome).toBeDefined()
    const { terrain, prefab } = location!
    const generated = new Map<string, Uint16Array>()
    for (const [[x, y, z], id] of prefab.overview()) {
      const cx = chunkOf(x), cz = chunkOf(z), key = `${cx},${cz}`
      if (!generated.has(key)) generated.set(key, terrain.generate(cx, cz))
      expect(generated.get(key)![columnIndex(localOf(x), y, localOf(z))], prefab.design.name).toBe(id)
    }
  }
})

test('seeded density ranges from a protected dock alone to several connected towns', () => {
  const choices = Object.keys(expeditionDensities) as (keyof typeof expeditionDensities)[]
  const automatic = new Set(Array.from({ length: 60 }, (_, index) => expeditionDensity(`Reise ${index}`)))
  expect(automatic).toEqual(new Set(choices))
  expect(splitExpeditionSeed('Messfahrt~ungültig')).toEqual({ base: 'Messfahrt~ungültig', linerPort: false })
  expect(splitExpeditionSeed('Messfahrt~reich~liner')).toEqual({ base: 'Messfahrt', density: 'reich', linerPort: true })
  expect(splitExpeditionSeed('Messfahrt~liner')).toEqual({ base: 'Messfahrt', linerPort: true })
  const [wild, sparse, normal, rich] = choices.map(d =>
    new World('expedition', `urban:Expedition 1~${d}`, [], GENERATOR_VERSION, true, undefined, 1024, 'oval', 'urban'))
  expect(wild.terrain.prefabs).toEqual([])
  expect(wild.terrain.urban).toBeUndefined()
  expect(sparse.terrain.prefabs).toHaveLength(1)
  expect(rich.terrain.prefabs.length).toBeGreaterThan(normal.terrain.prefabs.length)
  expect(rich.terrain.urban!.districts.length).toBeGreaterThan(normal.terrain.urban!.districts.length)
  expect(rich.terrain.urban!.roads.paths.length).toBeGreaterThan(0)
  for (const island of [wild, sparse, normal, rich]) expect(island.dock.position).toEqual(wild.dock.position)
  const [x, , z] = wild.dock.position
  const cx = chunkOf(x), cz = chunkOf(z), request = wild.request(cx, cz)
  wild.acceptData(cx, cz, request.revision, wild.terrain.generate(cx, cz))
  expect(wild.dock.atLanding(wild.dock.position)).toBe(true)
})

test('the pearl court, its find and the water share the same generated column', () => {
  const terrain = new Terrain('flutgarten:Expedition 0~vereinzelt', undefined, 1024, 'oval')
  const [court] = terrain.prefabs
  expect(court.design).toBe(islandPrefabCatalog.regionalFor('flutgarten')[0])
  const [[x, y, z]] = [...court.overview()].find(([, id]) => id === Block.DriftPearl)!
  const data = terrain.generate(chunkOf(x), chunkOf(z))
  const at = (height: number) => data[columnIndex(localOf(x), height, localOf(z))]
  expect(at(y)).toBe(Block.DriftPearl)
  expect(at(y + 1)).toBe(Block.Water)
  expect(court.topY).toBeLessThan(terrain.waterlineAt(x, z))
})

test('the Nordwerk sluice releases stored water into the drain and leaves the supply room dry', () => {
  const seed = 'nordwerk:Expedition 0~reich'
  const world = new World('reservoir', seed, [], GENERATOR_VERSION, true, undefined, 1024, 'oval', 'nordwerk')
  const site = world.terrain.prefabs.find(prefab => prefab.design.id === 'expedition-north-reservoir')!
  const depth = Number(site.configuration.get('Stollentiefe'))
  const sluiceX = Number(site.configuration.get('Schieberachse'))
  expect(depth).toBeGreaterThanOrEqual(5)
  for (let cz = chunkOf(site.minZ); cz <= chunkOf(site.maxZ); cz++) {
    for (let cx = chunkOf(site.minX); cx <= chunkOf(site.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const seal = site.world(sluiceX, -depth, -3)
  const outlet = site.world(sluiceX, -depth, -2)
  expect(world.read(...seal)).toBe(Block.SluiceSeal)
  expect(world.read(...site.world(sluiceX, -depth, -4))).toBe(Block.Water)
  for (let tick = 0; tick < 6; tick++) world.water.advance(1 / 15)
  expect(world.read(...outlet)).toBe(Block.Air)

  const session = new Session(world.id, 'Nordwerk-Speicher', seed, 'collect', undefined, new IslandSimulation(world))
  const stair = Number(site.configuration.get('Stollenabgang'))
  const [sx, sy, sz] = site.world(stair, 1, site.length - 1)
  const upstairs: Vec3 = [sx + .5, sy, sz + .5]
  expect(bodyClear(upstairs, world.read)).toBe(true)
  const yaw = -site.rotation * Math.PI / 2
  session.player.teleport({ position: upstairs, yaw, pitch: 0 })
  for (let tick = 0; tick < 240 && session.player.pose.position[1] > site.y - depth + .1; tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(session.player.pose.position[1]).toBeCloseTo(site.y - depth, 0)
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  const [x, y, z] = site.world(sluiceX, -depth, -1)
  const operatingPosition: Vec3 = [x + .5, y, z + .5]
  expect(bodyClear(operatingPosition, world.read)).toBe(true)
  session.player.teleport({ position: operatingPosition, yaw, pitch: -.55 })
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, seal)
  expect(world.baseAt(...seal)).toBe(Block.Air)
  for (let tick = 0; tick < 15; tick++) world.water.advance(1 / 15)
  expect(waterStrength(world.voxelAt(...outlet))).toBeGreaterThan(0)
  const [chest] = site.chests
  expect(world.chests.read(chest.at).count(Item.StormRivet)).toBeGreaterThan(0)
  expect(world.read(...site.world(-sluiceX, -depth, 0))).toBe(Block.Air)
})

test('Nordwerk seeds choose different cellar plans, reservoir sides and retained water levels', () => {
  const palette = prefabPalette('nordwerk', northReservoir, 0)
  const variants = Array.from({ length: 24 }, (_, i) => new IslandPrefab(northReservoir, [0, 72, 0],
    seedHash(`Nordwerk ${i}`), palette, () => 69, undefined, i % 4))
  const values = (key: string) => new Set(variants.map(site => site.configuration.get(key)))
  expect(values('Untergeschossräume')).toEqual(new Set([2, 3]))
  expect(values('Schieberachse')).toEqual(new Set([-3, 3]))
  expect(values('Wasserstand')).toEqual(new Set([1, 2]))
  for (const site of variants) {
    const depth = Number(site.configuration.get('Stollentiefe'))
    const valve = Number(site.configuration.get('Schieberachse'))
    expect(site.writtenBlock(site.world(valve, -depth, -3))).toBe(Block.SluiceSeal)
    expect(site.writtenBlock(site.world(valve, -depth, -2))).toBe(Block.Air)
    expect(site.writtenBlock(site.world(valve, -depth + 1, -4)) === Block.Water)
      .toBe(site.configuration.get('Wasserstand') === 2)
  }
})

test('the root walk rises from the ground on real stairs and varies its canopy landings', () => {
  const palette = prefabPalette('wurzelwildnis', rootPerches, 0)
  const variants = Array.from({ length: 20 }, (_, i) => new IslandPrefab(rootPerches, [0, 54, 0],
    seedHash(`Kronenpfad ${i}`), palette, () => 53, undefined, i % 4))
  expect(new Set(variants.map(site => site.configuration.get('Plattformen')))).toEqual(new Set([2, 3, 4]))
  expect(new Set(variants.map(site => site.configuration.get('Brückenlauf'))).size).toBe(3)
  for (const site of variants) {
    const deck = Number(site.configuration.get('Einstiegshöhe'))
    const z = site.length - 3
    const map = new Map([...site.overview()].map(([cell, block]) => [cellIndex(...cell), block]))
    const read = (x: number, y: number, z: number) => map.get(cellIndex(x, y, z)) ?? (y < site.y ? Block.Stone : Block.Air)
    const [x, y, front] = site.world(0, 0, z + deck + 3)
    const player = new PlayerController({ position: [x + .5, y, front + .5], yaw: -site.rotation * Math.PI / 2, pitch: 0 }, read)
    for (let tick = 0; tick < 180 && player.pose.position[1] < site.y + deck + .98; tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(player.pose.position[1]).toBeCloseTo(site.y + deck + 1, 0)
    expect(site.chests).toHaveLength(1)
    expect(site.accessPoints.length).toBeGreaterThan(0)

    function walkTo(x: number, y: number, z: number) {
      const [wx, wy, wz] = site.world(x, y, z)
      const distance = () => Math.hypot(player.pose.position[0] - wx - .5, player.pose.position[2] - wz - .5)
      player.pose.yaw = Math.atan2(player.pose.position[0] - wx - .5, player.pose.position[2] - wz - .5)
      for (let tick = 0; tick < 150 && distance() > .28; tick++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      expect(distance()).toBeLessThan(.4)
      expect(player.pose.position[1]).toBeCloseTo(wy, 0)
    }

    const route = site.configuration.get('Brückenlauf')
    const side = route === 'Gerade Folge' ? 0 : route === 'Zickzack links' ? -1 : 1
    const count = Number(site.configuration.get('Plattformen'))
    const rise = Number(site.configuration.get('Stufen je Brücke'))
    let previousX = 0
    for (let i = 1; i < count; i++) {
      const nextX = side * (i % 2 ? 3 : -3)
      const nextZ = z - i * 5, height = deck + 1 + rise * i
      walkTo(previousX, height, nextZ + 1)
      walkTo(nextX, height, nextZ + 1)
      previousX = nextX
    }
  }
})

test('Sporendelta seeds vary the garden wings around a clear raised boardwalk', () => {
  const palette = prefabPalette('sporendelta', sporeBoardwalk, 0)
  const variants = Array.from({ length: 20 }, (_, i) => new IslandPrefab(sporeBoardwalk, [0, 48, 0],
    seedHash(`Sporensteg ${i}`), palette, () => 46, undefined, i % 4))
  expect(new Set(variants.map(site => site.configuration.get('Gartenflügel')))).toEqual(new Set([2, 3, 4]))
  expect(new Set(variants.map(site => site.configuration.get('Stegverlauf'))).size).toBe(3)
  for (const site of variants) {
    const deck = Number(site.configuration.get('Steghöhe'))
    expect(Number.isInteger(deck)).toBe(true)
    for (let z = -site.length; z <= site.length; z++) {
      expect(site.writtenBlock(site.world(0, deck, z))).toBe(palette.wood)
      expect(site.writtenBlock(site.world(0, deck + 1, z))).toBeUndefined()
    }
    expect(site.chests).toHaveLength(1)
    expect(site.accessPoints.length).toBeGreaterThan(0)
  }
})
