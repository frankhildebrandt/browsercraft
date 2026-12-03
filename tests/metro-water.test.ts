import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import { Terrain } from '../src/world/terrain'
import { terrainReader } from './metro-walk'

test('the archipelago keeps the water column clear above a sea tunnel', () => {
  const terrain = new Terrain('Hochsee~reich', GENERATOR_VERSION, 2560, 'archipelago', 'suedsee')
  const x = 39, z = -496, bed = terrain.surface(x, z), sea = terrain.waterlineAt(x, z)
  const read = terrainReader(terrain)
  expect(bed).toBeLessThan(sea)
  for (let y = bed + 1; y <= sea; y++) expect(read(x, y, z)).toBe(Block.Water)
}, 30000)

test('open water along the Alpine metro has either rock over the tunnel or clearance below the viaduct', () => {
  const terrain = new Terrain('P7XMYG5~reich', GENERATOR_VERSION, 6144, 'diamond', 'alpen', 7680)
  let crossings = 0
  for (const line of terrain.metro!.network.lines) for (const track of [line.track, line.reverse?.track ?? []]) {
    for (let i = 1; i < track.length; i++) {
      const [x, z] = track[i - 1], [endX, endZ] = track[i]
      const steps = Math.abs(endX - x) + Math.abs(endZ - z)
      for (let step = 0; step < steps; step++) {
        const px = x + step * Math.sign(endX - x), pz = z + step * Math.sign(endZ - z)
        const bed = terrain.surface(px, pz), sea = terrain.waterlineAt(px, pz)
        if (bed >= sea) continue
        crossings++
        const rail = railHeight(line, px, pz)
        if (openAir(line, px, pz)) expect(rail, `viaduct at ${px}, ${pz}`).toBeGreaterThanOrEqual(sea + 7)
        else expect(rail, `tunnel at ${px}, ${pz}`).toBeLessThanOrEqual(bed - 8)
      }
    }
  }
  expect(crossings).toBeGreaterThan(0)
}, 30000)
