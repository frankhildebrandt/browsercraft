import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { recipes } from '../src/game/crafting'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { makeSurfaces } from '../src/render/materials'
import { Block, Item } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { GENERATOR_VERSION, NECROPOLIS_GENERATOR_VERSION, chunkOf } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { WATERLINE } from '../src/world/ocean'
import watchDesign from '../src/world/prefabs/island/definitions/grauweite/wind-watch'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { faceTile } from '../src/world/tiles'
import { Terrain } from '../src/world/terrain'
import { isWater } from '../src/world/water-level'
import { World } from '../src/world/world'

const seed = 'grauweite:Windbecken 0'
const dense = seed + '~reich'
const terrain = (worldSeed = dense) => new Terrain(worldSeed, undefined, 512, 'oval')

function populate(world: World, minX: number, maxX: number, minZ: number, maxZ: number) {
  for (let z = chunkOf(minZ); z <= chunkOf(maxZ); z++) {
    for (let x = chunkOf(minX); x <= chunkOf(maxX); x++) {
      world.acceptData(x, z, world.request(x, z).revision, world.terrain.generate(x, z))
    }
  }
}

function loadFeature(world: World, feature: IslandPrefab) {
  populate(world, feature.minX - 3, feature.maxX + 3, feature.minZ - 3, feature.maxZ + 3)
}

test('the steppe can be chosen by seed or discovered and leaves the starter resources accessible', () => {
  expect(islandBiome(seed, GENERATOR_VERSION)).toBe('grauweite')
  expect(islandBiome(seed, NECROPOLIS_GENERATOR_VERSION)).not.toBe('grauweite')
  expect(Array.from({ length: 470 }, (_, index) => islandBiome(`Kalkreise ${index}`, GENERATOR_VERSION))).toContain('grauweite')

  const island = terrain(seed + '~wild')
  expect(island.prefabs).toHaveLength(0)
  expect(island.surface(0, 0)).toBeGreaterThan(WATERLINE)
  const start = [island.generate(-1, -1), island.generate(0, -1), island.generate(-1, 0), island.generate(0, 0)]
  for (const id of [Block.SteppeDust, Block.WindLimestone, Block.Stone, Block.BrownCoal, Block.AcaciaLog, Block.ThornPearBush]) {
    expect(start.some(column => column.includes(id)), blocks[id].name).toBe(true)
  }
})

test('wet banks and denser tree cover grow around actual freshwater instead of the dry steppe', () => {
  const world = new World('springs', dense, [], undefined, true, undefined, 512, 'oval')
  const { terrain } = world
  const lake = terrain.lakes[0]
  expect(lake.level).toBeGreaterThan(WATERLINE + 6)
  expect(terrain.waterlineAt(lake.x, lake.z)).toBe(lake.level)
  expect(terrain.surface(lake.x, lake.z)).toBeLessThan(lake.level - 3)
  populate(world, lake.x - 27, lake.x + 27, lake.z - 27, lake.z + 27)
  expect(world.voxelAt(lake.x, lake.level, lake.z)).toBe(Block.Water)
  let grass = 0, dry = 0, highCover = 0
  for (let x = lake.x - 30; x <= lake.x + 30; x++) {
    for (let z = lake.z - 30; z <= lake.z + 30; z++) {
      const [height, block] = terrain.sampleSurface(x, z)
      if (block === Block.SpringLoam) {
        grass++
        if (terrain.forestCoverage(x, z, height, block) > .27) highCover++
      }
      if (lake.proximity(x, z, 2) > 2 && block === Block.SteppeDust) {
        dry++
        expect(terrain.forestCoverage(x, z, height, block)).toBeLessThan(.04)
      }
    }
  }
  expect(grass).toBeGreaterThan(200)
  expect(highCover).toBeGreaterThan(100)
  expect(dry).toBeGreaterThan(500)
  expect(terrain.prefabs.find(p => p.design.family === 'steppe-oasis')?.design.profile.waterBody).toBe('freshwater')
  for (const width of [256, 512, 1024] as const) {
    const sample = new Terrain('grauweite:Windbecken 7~reich', undefined, width, 'oval')
    expect(sample.lakes).toHaveLength(1)
    expect(sample.prefabs.some(p => p.design.family === 'steppe-oasis')).toBe(true)
  }
})

test('dense expeditions find original landmarks on land, above the sea and on the seabed', () => {
  const world = new World('finds', dense, [], undefined, true, undefined, 512, 'oval')
  const features = world.terrain.prefabs.filter(p => p.design.family.startsWith('steppe-'))
  expect(features.map(p => p.design.family).sort()).toEqual(['steppe-drowned', 'steppe-fossil', 'steppe-oasis', 'steppe-salt-hut', 'steppe-watch'])
  for (const feature of features) loadFeature(world, feature)
  const simulation = new IslandSimulation(world)
  for (let n = 0; n < 120; n++) simulation.advance(SIMULATION_STEP, () => false)
  const ribs = features.find(p => p.design.family === 'steppe-fossil')!
  const extent = (Number(ribs.configuration.get('Rippenbögen')) - 1) * 2
  for (let z = -extent; z <= extent; z++) {
    const [x, y, wz] = ribs.world(0, 0, z)
    expect(world.read(x, y, wz)).toBe(Block.ShellGravel)
    expect(bodyClear([x + .5, y + 1, wz + .5], world.read)).toBe(true)
  }
  const fossilVoxels = [...ribs.overview()].filter(([, id]) => id === Block.LimeRib)
  expect(fossilVoxels.length).toBeGreaterThan(100)
  expect(fossilVoxels.every(([voxel]) => world.voxelAt(...voxel) === Block.LimeRib)).toBe(true)
  const watch = features.find(p => p.design.family === 'steppe-watch')!
  const [wx, wy, wz] = watch.world(0, 1, 1 - watch.length)
  const [wallX, , wallZ] = watch.world(0, 1, -watch.length)
  const player = new PlayerController({ position: [wx + .5 + (wallX - wx) * .19, wy, wz + .5 + (wallZ - wz) * .19],
    yaw: Math.atan2(wx - wallX, wz - wallZ), pitch: 0 }, world.read)
  const roof = watch.y + Number(watch.configuration.get('Plattformhöhe')) + 1
  for (let frame = 0; frame < 270 && player.pose.position[1] < roof + .90; frame++) {
    player.step({ forward: 0, strafe: 0, jump: true, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(player.pose.position[1]).toBeGreaterThan(roof + .88)
  player.pose.yaw = Math.atan2(wallX - wx, wallZ - wz)
  for (let frame = 0; frame < 28; frame++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(player.pose.position[1]).toBeCloseTo(roof, 1)
  const hut = features.find(p => p.design.family === 'steppe-salt-hut')!
  expect(hut.y).toBe(WATERLINE + 1)
  expect(world.voxelAt(...hut.world(0, 0, 0))).toBe(Block.AcaciaBoards)
  expect(isWater(world.voxelAt(...hut.world(3, -1, 2)))).toBe(true)
  const court = features.find(p => p.design.family === 'steppe-drowned')!
  expect(court.topY).toBeLessThan(WATERLINE)
  expect(world.voxelAt(...court.world(0, 0, 0))).toBe(Block.BasinMosaic)
  expect(world.submerged(...court.world(.5, 1.3, .5))).toBe(true)
})

test('the watch tower varies its top shelter and has walkable stairs, stored supplies and weather instruments', () => {
  const decks = new Set<string | number | undefined>()
  const footprints = new Set<string | number | undefined>()
  const heights = new Set<number>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(watchDesign, [18, 76, -63], seedHash(`Kalkgrat ${seed}`),
      prefabPalette('grauweite', watchDesign, seed), () => 73, undefined, seed % 4)
    const h = Number(p.configuration.get('Plattformhöhe'))
    const { width: w, length: l } = p
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    decks.add(p.configuration.get('Messplatz'))
    footprints.add(p.configuration.get('Grundriss'))
    heights.add(h)
    expect(p.accessPoints).toHaveLength(1)
    expect(at(0, 1, l)).toBe(Block.Air)
    expect(at(w - 2, 1, 2 - l)).toBe(Block.LimestoneStairs + p.rotation)
    expect(at(w - 3, h / 2 + 1, 2 - l)).toBe(Block.LimestoneStairs + p.rotation)
    expect(at(0, h, 1 - l)).toBe(Block.IronLadder + (p.rotation + 2) % 4)
    expect(at(2 - w, h + 1, 0)).toBe(Block.WeatherGlass)
    expect(at(0, h + 2, l - 2)).toBe(Block.WindCollector)
    expect(p.chests[0]?.loot).toContainEqual({ id: Block.SaltLantern, count: 1 })
  }
  expect(decks.size).toBe(3)
  expect(footprints.size).toBe(2)
  expect(heights).toEqual(new Set([8, 10, 12]))
})

test('Grauweite blocks have local textures and usable recipes', () => {
  const surfaces = makeSurfaces()
  for (const block of [Block.WindAshlar, Block.BasinMosaic, Block.WindCloth, Block.SaltLantern, Block.WaveCarving]) {
    expect(surfaces[faceTile(block, 1)]).toBeDefined()
    expect(recipes.find(recipe => recipe.result.id === block)?.station).toBe('bench')
  }
  expect(surfaces[faceTile(Block.SaltLantern, 1)].emission.some(pixel => pixel > 100)).toBe(true)
  expect(blocks[Block.ThornPearBush].drop).toBe(Item.ThornPear)
})
