import { InteractionSystem } from '../src/game/interaction'
import { bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { skyExposure } from '../src/world/skylight'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('segel', 'offen', ['offen', 'gespannt']) === 'offen'
  const index = parameters.integer('seed', 10, 0, 32)
  const island = { seed: `gipsduenen:Segelhof ${index}~reich`, biome: 'gipsduenen', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'regional-gipsduenen-camp')
  if (!p) throw new Error('Die Leinwandstation fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const plan = p.configuration.get('Hofzugang')
  const archive = plan === 'Westgasse' ? -3 : plan === 'Ostgasse' ? 3 : 0
  const floor = -Number(p.configuration.get('Hofabsenkung')), face = 4 - p.length
  const camera = at(-16, 26, p.length + 11)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { durchgang: open, tageslicht: open, fundkisten: 2 },
    build({ world, simulation }) {
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: at(archive, floor + 1, face + 5), yaw: -p.rotation * Math.PI / 2, pitch: -.43 })
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        use.step({ mine: false, place: true, interact: true, force: false }, .25, p.world(archive, floor + 1, face + 3))
      }
      const [x, y, z] = p.world(archive, floor + 4, face + 1)
      return { durchgang: bodyClear(at(archive, floor + 1, face), world.read),
        tageslicht: skyExposure(world.skyColumn(x, z), y - .3) === 1,
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'leinwandstation', eye: camera, target: at(0, 1.8, 0), time: 160, weather: 'clear' },
      { name: 'segelwinde', eye: at(archive - .35, floor + 3.6, face + 6.6), target: at(archive, floor + 2, face + 1),
        time: 183, weather: 'clear' },
      { name: 'stoffarchiv', eye: at(archive + 1.35, floor + 2.5, face - .15), target: at(archive - .3, floor + 1.45, face - 2),
        time: 183, weather: 'clear' },
    ],
  }
})
