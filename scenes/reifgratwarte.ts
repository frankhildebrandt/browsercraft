import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const weather = parameters.choice('wetter', 'clear', ['clear', 'blizzard'])
  const seed = parameters.integer('seed', 5, 0, 24)
  const island = { seed: `reifgrat:Expedition ${seed}~reich`, biome: 'reifgrat', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-rime-signal')
  if (!p) throw new Error('Die Reifgrat-Signalwacht fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const [x, z, floors] = ['Turmachse', 'Turmzeile', 'Messgeschosse'].map(key => Number(p.configuration.get(key)))
  const floor = floors * 4 + 1
  const camera = at(-19, 18, p.length + 20)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { messglas: true, vorhersage: true, fundkisten: 2, messgeschosse: floors },
    build(scene) {
      const { world, simulation } = scene
      simulation.applyAtmosphere({ weatherOverride: weather })
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const glass = p.world(x - 2, floor, z - 1)
      session.player.teleport({ position: at(x - 2, floor, z + 1), yaw: -p.rotation * Math.PI / 2, pitch: -.45 })
      let reading = ''
      const use = new InteractionSystem(session, { notice: message => { reading = message },
        useStation: () => {}, changed: () => {}, fireChanged: () => {} })
      use.step({ mine: false, place: true, force: false }, SIMULATION_STEP, glass)
      scene.advance(60)
      return {
        messglas: world.baseAt(...glass) === Block.WeatherGlass,
        vorhersage: reading.startsWith(simulation.weather.sample(0).label) && reading.includes('Nächster Wetterabschnitt'),
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        messgeschosse: Array.from({ length: floors }, (_, i) => (i + 1) * 4).filter(y =>
          world.baseAt(...p.world(x, y, z + 2)) === Block.GraniteAshlar).length,
        messwert: reading,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'reifgratwarte', eye: camera, target: at(x, floor * .66, 0), time: 140, weather },
      { name: 'wetterglas', eye: at(x - .7, floor + 1.6, z + 1.45), target: at(x - 2, floor + .55, z - 1.1), time: 154, weather },
      { name: 'messgalerie', eye: at(x - 4.55, floor + 2.5, z + 7.2), target: at(x, floor + 1.9, z), time: 216, weather },
    ],
  }
})
