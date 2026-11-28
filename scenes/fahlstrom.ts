import { PlayerController } from '../src/game/player'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Block } from '../src/world/block-ids'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Walk to a landing and wait for both feet to settle before turning. */
function walk(player: PlayerController, [x, y, z]: Vec3) {
  for (let tick = 0; tick < 500; tick++) {
    const [px, py, pz] = player.pose.position
    const distance = Math.hypot(px - x, pz - z)
    if (distance < .18 && player.grounded && Math.abs(py - y) < .1) {
      player.stopHorizontal()
      return true
    }
    player.pose.yaw = Math.atan2(px - x, pz - z)
    player.step({ forward: Math.min(.75, distance * 1.5), strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  return false
}

export default defineScene(parameters => {
  const seed = parameters.integer('variante', 1, 1, 4)
  const island = { seed: `nebelkrone:Fahlstrom ${seed}~reich`, biome: 'nebelkrone', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'ossuary-undercity')
  if (!p) throw new Error('Grabmal fehlt.')
  const bottom = Number(p.configuration.get('Sohlhöhe')) - p.y
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const district = parameters.integer('viertel', 0, 0, 1) === 1
  const north = 32 - Number(p.configuration.get('Halblänge')) + 16
  const center = district ? p.world(12, bottom, north) : p.world(4, 0, 20)
  const cx = chunkOf(center[0]), cz = chunkOf(center[2])
  const expected: Record<string, boolean> = district ? { fund: true } : { abstieg: true, rueckweg: true }
  return {
    island, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] }, detailDistance: 5,
    expected,
    build({ world }): Record<string, boolean | number | string> {
      if (district) {
        const fund = p.chests.some(({ at, loot }) => loot.length > 0 && world.read(...at) === Block.Chest)
        return { fund }
      }
      const route = [at(0, p.ground(0, 15) + 1, 15), at(0, 1, 13), at(0, 1, 6)]
      for (let level = 0; level > bottom; level -= 10) {
        const south = level % 20 === 0
        const x = south ? -3 : 3
        route.push(at(x, level + 1, south ? 6 : -6), at(x, level - 9, south ? -6 : 6))
      }
      route.push(at(0, bottom + 1, 6), at(0, bottom + 1, 14))
      const player = new PlayerController({ position: [...route[0]], yaw: 0, pitch: 0 }, world.read)
      const stopped = route.findIndex(target => !walk(player, target))
      const back = stopped === -1 && route.reverse().every(target => walk(player, target))
      return { abstieg: stopped === -1, rueckweg: back, halt: stopped, position: player.pose.position.join(','),
        breite: p.maxX - p.minX + 1, laenge: p.maxZ - p.minZ + 1, saele: Number(p.configuration.get('Saalzahl')) }
    },
    views: district ? [
      { name: 'viertel', eye: at(13, bottom + 3.4, north - 1), target: at(22, bottom + 3.8, north - 11), weather: 'clear', time: 155 },
    ] : [
      { name: 'grabmal', eye: at(15, 7, 30), target: at(0, 6, 0), weather: 'clear', time: 155 },
      { name: 'forum', eye: at(17, bottom + 6.3, 53), target: at(10, bottom + 6, 28), weather: 'clear', time: 155 },
      { name: 'kanal', eye: at(1, bottom + 3.5, 49), target: at(14, bottom + 6, 29), weather: 'clear', time: 155 },
    ],
  }
})
