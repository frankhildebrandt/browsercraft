import { PlayerController } from '../src/game/player'
import { isSolid } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { chunkOf, HEIGHT, METRO_COVERAGE_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { openAir, railHeight } from '../src/world/metro/grades'
import type { MetroLine, RailPoint } from '../src/world/metro/network'
import { Terrain } from '../src/world/terrain'
import { metroPassage } from '../tools/scenes/metro-passage'
import { defineScene } from '../tools/scenes/scene'

/** Find two adjoining dry pier sites on an open section away from stations and curves. */
function viaduct(terrain: Terrain, line: MetroLine) {
  for (const [i, to] of line.track.entries()) {
    if (!i) continue
    const from = line.track[i - 1], axis = from[0] === to[0] ? 1 : 0
    const at = (u: number, v = 0): RailPoint => axis === 0 ? [u, from[1] + v] : [from[0] + v, u]
    const start = Math.ceil((Math.min(from[axis], to[axis]) + 13) / 16) * 16
    for (let u = start; u + 16 <= Math.max(from[axis], to[axis]) - 13; u += 16) {
      const clear = [u, u + 8, u + 16].every(step => {
        const [x, z] = at(step), base = terrain.surface(x, z)
        return openAir(line, x, z) && base > terrain.waterlineAt(x, z) &&
          railHeight(line, x, z) - base >= 7 && terrain.dockTrailAt(x, z) === undefined
      })
      const [x, z] = at(u + 8)
      const pathHeights = [-3, -2, -1, 0, 1, 2, 3].map(v => terrain.surface(...at(u + 8, v)))
      if (clear && Math.max(...pathHeights) - Math.min(...pathHeights) <= 1 && terrain.metro!.network.stops.every(stop =>
        Math.hypot(stop.rail[0] - x, stop.rail[2] - z) > 40)) return { axis, at, u }
    }
  }
  throw new Error('Zwei benachbarte Pfeiler auf trockenem Gelände fehlen.')
}

export default defineScene(() => {
  const island = { seed: 'Auengleis10~wild', width: 512, shape: 'oval', biome: 'urban',
    generator: METRO_COVERAGE_GENERATOR_VERSION } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome)
  const [line] = terrain.metro!.network.lines
  const { axis, at, u } = viaduct(terrain, line)
  const [x, z] = at(u + 8)
  const { time, distance } = metroPassage(line, [x, z])
  const rail = Math.round(railHeight(line, x, z))
  const [cx, cz] = at(u - 6, -23)
  const eye: Vec3 = [cx + .5, terrain.surface(cx, cz) + 3.2, cz + .5]
  return {
    island, chunks: { x: [chunkOf(x) - 3, chunkOf(x) + 3], z: [chunkOf(z) - 3, chunkOf(z) + 3] },
    expected: { zugAufViadukt: true, zweiPfeiler: true, durchgang: true, freierHimmel: true },
    build({ world }) {
      const twoPiers = [u, u + 16].every(step => {
        const [px, pz] = at(step), top = Math.round(railHeight(line, px, pz))
        for (let y = terrain.surface(px, pz) + 1; y < top; y++) if (!isSolid(world.read(px, y, pz))) return false
        return true
      })
      const sky = Array.from({ length: 17 }, (_, i) => u + i).every(step => {
        const railY = Math.round(railHeight(line, ...at(step)))
        for (const v of [-1, 0, 1]) {
          const [px, pz] = at(step, v)
          for (let y = railY + 1; y < HEIGHT; y++) if (world.read(px, y, pz) !== Block.Air) return false
        }
        return true
      })
      const side = terrain.surface(...at(u + 8, -3)) >= terrain.surface(...at(u + 8, 3)) ? -3 : 3
      const [sx, sz] = at(u + 8, side), [ex, ez] = at(u + 8, -side)
      const player = new PlayerController({ position: [sx + .5, terrain.surface(sx, sz) + 1, sz + .5],
        yaw: Math.atan2(sx - ex, sz - ez), pitch: 0 }, world.read)
      const arrived = () => Math.hypot(player.pose.position[0] - ex - .5, player.pose.position[2] - ez - .5) < .15
      for (let tick = 0; tick < 180 && !arrived(); tick++) {
        player.step({ forward: 1, strafe: 0, fast: false, jump: false, descend: false }, 1 / 60)
      }
      return { zugAufViadukt: distance < 2 && world.read(x, rail, z) === (axis === 0 ? Block.MetroRailX : Block.MetroRailZ),
        zweiPfeiler: twoPiers, durchgang: arrived(), freierHimmel: sky }
    },
    views: [{ name: 'viaduktfahrt', eye, target: [x + .5, rail - 1, z + .5], time: 115, metro: true, weatherTime: time }],
  }
})
