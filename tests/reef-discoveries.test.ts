import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import reefs from '../src/world/prefabs/island/definitions/reef/reef'
import reef from '../src/world/prefabs/island/definitions/reef/reef/perlenriff'
import wrecks from '../src/world/prefabs/island/definitions/shallows/wreck'
import wreck from '../src/world/prefabs/island/definitions/shallows/wreck/frachtsegler-auf-grund'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { floodedReefOrnament } from '../src/world/reef-water'

function sites(design: typeof reef) {
  return Array.from({ length: 36 }, (_, i) => new IslandPrefab(design, [41, 27, -29], seedHash(`Meeresfunde ${i}`),
    prefabPalette(i % 2 ? 'suedsee' : 'perlenlagune', design, i), () => 16, undefined, i % 4))
}

test('the pearl reef has several distinct plans and one supported interactive clam on each bank', () => {
  const variants = sites(reef)
  expect(new Set(variants.map(site => site.configuration.get('Riffform'))).size).toBe(3)
  expect(new Set(variants.map(site => site.configuration.get('Muschelbänke')))).toEqual(new Set([2, 3, 4]))
  for (const site of variants) {
    const clams = [...site.overview()].filter(([, id]) => id === Block.PearlClam).map(([at]) => at)
    expect(clams).toHaveLength(Number(site.configuration.get('Muschelbänke')))
    for (const [x, y, z] of clams) {
      expect(y).toBeLessThan(site.y)
      expect(site.writtenBlock([x, y - 1, z])).toBe(Block.TideLimestone)
      expect(site.writtenBlock([x, y + 1, z])).toBe(Block.Water)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        expect(site.writtenBlock([x + dx, y + 1, z + dz])).toBe(Block.Water)
      }
    }
  }
})

test('the cargo wreck varies its broken side, holds and cargo', () => {
  const variants = sites(wreck)
  expect(new Set(variants.map(site => site.configuration.get('Bordöffnung'))).size).toBe(2)
  expect(new Set(variants.map(site => site.configuration.get('Rumpfform'))).size).toBe(2)
  expect(new Set(variants.map(site => site.configuration.get('Länge'))).size).toBe(3)
  expect(new Set(variants.map(site => site.configuration.get('Laderäume')))).toEqual(new Set([1, 2]))
  for (const site of variants) {
    expect(site.chests).toHaveLength(Number(site.configuration.get('Laderäume')))
    expect(site.chests.every(chest => chest.loot.length >= 2)).toBe(true)
  }
})

test('submerged cargo furniture leaves the water visible right up to its boards', () => {
  const read = (_x: number, y: number, _z: number) => y < 30 ? Block.Water : Block.Air
  for (const block of [Block.Chest, Block.FreightCrate]) {
    expect(floodedReefOrnament(block, read, 0, 15, 0)).toBe(true)
    expect(floodedReefOrnament(block, read, 0, 31, 0)).toBe(false)
  }
})

test('every wreck has a navigable side opening, a keel on the seabed and salvage in the hold', () => {
  for (const design of wrecks) for (const site of sites(design)) {
    const side = site.configuration.get('Bordöffnung') === 'Steuerbord' ? 1 : -1
    const width = (Number(site.configuration.get('Breite')) - 1) / 2
    const deck = 17 - site.y
    const [x, y, z] = site.world(side * (width + 2), deck + 1.4, 0)
    const [ex, , ez] = site.world(0, 0, 0)
    const yaw = (side - site.rotation) * Math.PI / 2
    const player = new PlayerController({ position: [x + .5, y, z + .5], yaw, pitch: 0 },
      (x, y, z) => site.writtenBlock([x, y, z]) ?? (y <= 16 ? Block.Stone : Block.Water))
    expect(site.writtenBlock(site.world(side * width, deck + 1, 0))).toBe(Block.Water)
    const arrived = () => Math.hypot(player.pose.position[0] - ex - .5, player.pose.position[2] - ez - .5) < .25
    for (let tick = 0; tick < 260 && !arrived(); tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(arrived(), design.name).toBe(true)
    expect(site.chests.length, design.name).toBeGreaterThan(0)
    expect(site.writtenBlock(site.world(0, deck, 0)), design.name).not.toBeUndefined()
    for (let dx = 0; dx <= width; dx++) for (const h of [1, 2]) {
      expect(site.writtenBlock(site.world(side * dx, deck + h, 0)), design.name).toBe(Block.Water)
    }
    for (const { at: [x, y, z] } of site.chests) {
      expect(site.writtenBlock([x, y - 1, z]), design.name).toBeDefined()
      expect(site.writtenBlock([x, y + 1, z]), design.name).toBe(Block.Water)
    }
  }
})

test('every coral formation exposes a harvestable pearl clam with water above it', () => {
  for (const design of reefs) for (const site of sites(design)) {
    const clams = [...site.overview()].filter(([, id]) => id === Block.PearlClam)
    expect(clams.length, design.name).toBeGreaterThan(0)
    for (const [[x, y, z]] of clams) {
      expect(site.writtenBlock([x, y - 1, z]), design.name).toBe(Block.TideLimestone)
      expect(site.writtenBlock([x, y + 1, z]), design.name).toBe(Block.Water)
    }
  }
})

test('the moon arch leaves the full central channel open between two coral piers', () => {
  for (const site of sites(reefs[3])) {
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) for (const y of [0, 1, 2]) {
      expect(site.writtenBlock(site.world(x, y, z))).toBe(Block.Water)
    }
    expect([3, 4, 5].some(y => site.writtenBlock(site.world(0, y, 0)) === Block.TideLimestone)).toBe(true)
  }
})
