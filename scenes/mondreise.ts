import { EYE } from '../src/game/player'
import { RocketFlight } from '../src/game/rocket-flight'
import { GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import { moonBiomes, type MoonBiome } from '../src/world/moon/biomes'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const regions = Object.keys(moonBiomes) as MoonBiome[]
  const biome = parameters.choice('biom', 'kratermeer', ['temperate', ...regions] as const)
  const lunar = biome !== 'temperate'
  const variant = parameters.integer('seed', 7, 0, 1000)
  const seed = lunar ? `Selene-${variant}` : 'Himmelsbrücke~rakete'
  const width = lunar ? 512 : 256
  const terrain = new Terrain(seed, GENERATOR_VERSION, width, 'oval', biome)
  const station = terrain.dock.station!
  const [x, y, z] = station.rocket
  const at = (dx: number, dy: number, dz: number): Vec3 => [x + dx, y + dy, z + dz]
  const distance = station.position[2] - z
  const pilot = station.arrival(EYE)
  const flight = (name: string, seconds: number): SceneView => {
    const journey = new RocketFlight({ rocket: true })
    if (lunar) {
      journey.advance(7, false)
      journey.accepted = true
      journey.advance(3, true)
    }
    journey.advance(seconds, true)
    const voyage = journey.view(pilot, station)
    const { eye, yaw, pitch } = voyage
    const target: Vec3 = [eye[0] - Math.sin(yaw), eye[1] + Math.tan(pitch), eye[2] - Math.cos(yaw)]
    return { name, eye, target, voyage, weatherTime: seconds }
  }
  return {
    island: { seed, width, shape: 'oval', biome }, lod: 'high', detailDistance: 5,
    chunks: { x: [Math.max(-width / 32, chunkOf(x) - 5), Math.min(width / 32 - 1, chunkOf(x) + 5)],
      z: [Math.max(-width / 32, chunkOf(z) - 5), Math.min(width / 32 - 1, chunkOf(z) + 4)] },
    expected: { biom: biome, startrampe: true, mond: lunar },
    build({ world }) {
      return { biom: world.terrain.worldBiome, startrampe: world.dock.station!.atLanding(station.position),
        mond: Boolean(world.terrain.moon) }
    },
    views: [
      { name: 'station', eye: at(8, 6, 21), target: at(0, 6.3, 0) },
      { name: 'basis', eye: at(-17, 26, 34), target: at(0, 2, -4) },
      { name: 'umgebung', eye: at(37, 32, 54), target: at(-20, 3, -18) },
      { name: 'ankunft', eye: pilot.position, target: at(0, EYE + distance * Math.tan(pilot.pitch), 0) },
      flight(lunar ? 'landung' : 'start', lunar ? 3.64 : 3.48),
      flight('orbit', lunar ? 0 : 7),
    ],
  }
})
