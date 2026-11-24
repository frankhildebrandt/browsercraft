import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const steaming = parameters.choice('quellstein', 'an', ['an', 'aus']) === 'an'
  const seed = parameters.integer('seed', 0, 0, 24)
  const island = { seed: `nebelterrassen:Expedition ${seed}~reich`, biome: 'nebelterrassen', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-terrace-villa')
  if (!p) throw new Error('Die Terrassenherberge fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const levels = Number(p.configuration.get('Terrassen')), rise = Number(p.configuration.get('Stufen je Terrasse'))
  const top = (levels - 1) * rise, front = p.length - 5 * (levels - 1)
  const glassBank = -Number(p.configuration.get('Teesaal'))
  const greenhouse = glassBank * (p.width - 3)
  const camera = at(-18, 20 + top * .43, p.length + 15)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 11)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { quellsteinAktiv: steaming, dampf: steaming, beckenVoll: true, fundkisten: 2, weganschluss: true, terrassen: levels },
    build(scene) {
      const { world, simulation } = scene
      const stone = p.world(0, top + 1, front - 7)
      if (steaming) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: at(0, top + 1, front - 4), yaw: -p.rotation * Math.PI / 2, pitch: -.34 })
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        use.step({ mine: false, place: true, force: false }, SIMULATION_STEP, stone)
      }
      scene.advance(60)
      return {
        quellsteinAktiv: world.baseAt(...stone) === Block.SteamingBathStone,
        dampf: simulation.fire.sources().some(source => sameCell(source.cell, stone) && source.light.particles?.motion === 'mist'),
        beckenVoll: world.submerged(...at(0, top + .2, front - 6)),
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        weganschluss: p.accessPoints.length > 0,
        terrassen: Array.from({ length: levels }, (_, row) => row).filter(row =>
          world.baseAt(...p.world(0, row * rise, p.length - row * 5 - 3)) === Block.GardenPaving).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'terrassenherberge', eye: camera, target: at(0, top * .6 + 3.6, p.length - 8), time: 133, weather: 'clear', effect: 'none' },
      { name: 'nebelterrassen', eye: at(1.4, 5, p.length - .7), target: at(0, top + 1.8, front - 1.5), time: 224, weather: 'fog', effect: 'mist' },
      { name: 'teegarten', eye: at(greenhouse - glassBank * 1.4, top + 2.6, front - 2.3), target: at(greenhouse + glassBank * 1.2, top + 1.8, front - 2), time: 162, weather: 'clear' },
      { name: 'quellbad', eye: at(-1.9, top + 2.95, front - 4.2), target: at(0, top + 1.25, front - 6.5), time: 231, weather: 'clear', effect: 'none' },
    ],
  }
})
