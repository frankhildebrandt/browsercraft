import { isSolid } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { chunkOf, METRO_COVERAGE_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import type { MetroLine, RailPoint } from '../src/world/metro/network'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { metroPassage } from '../tools/scenes/metro-passage'
import { defineScene } from '../tools/scenes/scene'

/** Follow the approach to Nordkap and choose a bridge pier near its far shore. */
function crossing(terrain: Terrain, line: MetroLine, approach: RailPoint[]) {
  for (const [i, to] of approach.entries()) {
    if (!i) continue
    const from = approach[i - 1], axis = from[0] === to[0] ? 1 : 0
    const dir = Math.sign(to[axis] - from[axis])
    const cell = (u: number, v = 0): RailPoint => axis === 0 ? [u, from[1] + v] : [from[0] + v, u]
    let span = 0
    for (let u = from[axis]; u !== to[axis]; u += dir) {
      const [x, z] = cell(u)
      if (terrain.surface(x, z) < WATERLINE) {
        span++
        continue
      }
      if (span > 128 && Math.abs(u - from[axis]) > span &&
        Array.from({ length: span }, (_, n) => cell(u - dir * (n + 1))).every(([x, z]) =>
          openAir(line, x, z) && railHeight(line, x, z) >= WATERLINE + 4)) {
        const pier = Math.round((u - 48 * dir) / 32) * 32
        return { cell, pier, dir, span }
      }
      span = 0
    }
  }
  throw new Error('Der Archipel-Express benötigt eine durchgehende Freistrecke über die Meerenge vor Nordkap.')
}

export default defineScene(() => {
  const island = { seed: 'Bergbogen~wild', width: 3072, shape: 'archipelago', biome: 'kreidebruch',
    generator: METRO_COVERAGE_GENERATOR_VERSION } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome)
  const { lines, stops } = terrain.metro!.network
  const line = lines.find(line => line.kind === 'islands')!
  const visits = line.stops.filter(visit => !visit.returning)
  const next = visits.findIndex(({ id }) => stops[id].name === 'Nordkap')
  const { cell, pier, dir, span } = crossing(terrain, line, line.track.slice(visits[next - 1].point, visits[next].point + 1))
  const [x, z] = cell(pier), [ex, ez] = cell(pier + 24 * dir, -22)
  const rail = Math.round(railHeight(line, x, z)), passage = metroPassage(line, [x, z])
  const eye: Vec3 = [ex + .5, Math.max(WATERLINE + 7.5, terrain.surface(ex, ez) + 2), ez + .5]
  return {
    island, lod: 'standard', detailDistance: 24,
    chunks: { x: [chunkOf(x) - 3, chunkOf(x) + 4], z: [chunkOf(z) - 7, chunkOf(z) + 24] },
    expected: { zugAufSeebruecke: true, gegruendeterPfeiler: true },
    build({ world }) {
      const bed = terrain.surface(x, z)
      let founded = world.read(x, bed + 1, z) === Block.BasaltBricks
      for (let y = bed + 1; y < rail; y++) if (!isSolid(world.read(x, y, z))) founded = false
      return { meerenge: span, zugAufSeebruecke: passage.distance < 2 && rail > WATERLINE + 3,
        gegruendeterPfeiler: founded && bed < WATERLINE - 4 }
    },
    views: [{ name: 'meerenge', eye, target: [x + .5, rail, z + .5], time: 115, metro: true, weatherTime: passage.time }],
  }
})
