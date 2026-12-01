import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 7, 0, 1000)
  const freeze = parameters.choice('linse', 'aktiv', ['aktiv', 'bereit']) === 'aktiv'
  const island = { seed: `wueste:Vier Krüge ${seed}~reich`, width: 768, shape: 'oval', biome: 'wueste' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome).prefabs.find(p => p.design.id === 'dune-icehouse')
  if (!p) throw new Error('Das Eishaus fehlt auf dieser Insel. Prüfseeds sind 7 und 21.')
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const side = p.configuration.get('Schattenmauer') === 'Links vom Eingang' ? -1 : 1
  const basins = Number(p.configuration.get('Gefrierbecken'))
  const door = p.width - 5, front = door + 2 + basins * 3
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { eisriegel: freeze ? 4 : 0, linseAktiv: freeze, gefuellteTruhe: true, becken: basins, weganschluss: true },
    build({ world, simulation }) {
      if (freeze) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: point(0, -2, -3), yaw: -p.rotation * Math.PI / 2, pitch: -.06 })
        new InteractionSystem(session).step({ mine: false, place: true, force: false }, .25, p.world(0, -1, -6))
      }
      return {
        anker: [p.x, p.y, p.z].join(' / '), varianten: [...p.configuration.values()].join(' · '),
        linseAktiv: world.baseAt(...p.world(0, -1, -6)) === Block.LitRimeLens,
        eisriegel: [[-1, -6], [1, -6], [0, -7], [0, -5]].filter(([x, z]) => world.baseAt(...p.world(x, -2, z)) === Block.Ice).length,
        gefuellteTruhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        becken: Array.from({ length: basins }, (_, i) => world.baseAt(...p.world(side * 5, 0, door + 1 + i * 3))).filter(b => b === Block.Water).length,
        weganschluss: p.configuration.has('Zugang') && p.accessPoints.length > 0,
      }
    },
    views: [
      { name: 'eishaus', eye: point(side * 20, 16, front + 13), target: point(0, 7.3, 0), time: 144, weather: 'clear', effect: 'none' },
      { name: 'eiskammer', eye: point(1.6, 1, -.2), target: point(-.55, -.65, -6.9), time: 160, weather: 'clear', effect: 'none' },
      { name: 'schattenhof', eye: point(side * 3, 3.2, front + 2), target: point(0, 4.7, door - 1), time: 154, weather: 'clear', effect: 'none' },
    ],
  }
})
