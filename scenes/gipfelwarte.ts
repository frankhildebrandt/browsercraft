import { architectureDirections } from '../src/blocks/geometry'
import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { skyExposure } from '../src/world/skylight'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('kuppel', 'offen', ['offen', 'geschlossen']) === 'offen'
  const biome = parameters.choice('biom', 'alpen', ['alpen', 'marmorkarst'])
  const index = parameters.integer('seed', biome === 'alpen' ? 34 : 5, 0, 64)
  const island = { seed: `${biome}:Himmelskuppel ${index}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'landmark-gipfelwarte')
  if (!p) throw new Error('Die Gipfelwarte fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const middle = 6 - p.length
  const radius = Number(p.configuration.get('Kuppelradius'))
  const opening = p.configuration.get('Kuppelspalt')
  const [dx, dz] = architectureDirections[opening === 'Westbogen' ? 1 : opening === 'Ostbogen' ? 3 : 0]
  const camera = at(-18, 21, p.length + 14)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { kuppelOffen: open, freierHimmel: open, fundkisten: 2 },
    build({ world, simulation }) {
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: at(0, 4, middle + 2), yaw: -p.rotation * Math.PI / 2, pitch: -.43 })
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        use.step({ mine: false, place: true, interact: true, force: false }, .25, p.world(0, 4, middle))
      }
      const [x, y, z] = p.world(0, 6 + radius, middle)
      return { kuppelOffen: world.baseAt(x, y, z) === Block.Air,
        freierHimmel: skyExposure(world.skyColumn(x, z), y - .1) === 1,
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'gipfelwarte', eye: camera, target: at(0, 4, -1), time: 157, weather: 'clear' },
      { name: 'kuppelschlitz', eye: at(dx * 11 - dz * 5, 15.2, middle + dz * 11 + dx * 5),
        target: at(0, 8.7, middle), time: 175, weather: 'clear' },
      { name: 'teleskop', eye: at(1.5, 5.85, middle + 2.45), target: at(-1.1, 6.55, middle - .55),
        time: 173, weather: 'clear' },
      { name: 'sternenausblick', eye: at(dx * .65, 5.3, middle + dz * .65),
        target: at(dx * 3, 12 + radius, middle + dz * 3), time: 361, weather: 'clear', sky: 'galaxy' },
    ],
  }
})
