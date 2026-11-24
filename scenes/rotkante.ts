import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('steg', 'offen', ['offen', 'geschlossen']) === 'offen'
  const index = parameters.integer('seed', 0, 0, 24)
  const island = { seed: `tafelkrone:Rotkante ${index}~reich`, biome: 'tafelkrone', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'regional-tafelkrone-terrace')
  if (!p) throw new Error('Das Terrassenlager fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const span = Number(p.configuration.get('Brückenweite'))
  const camera = at(-15, 15, 21)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const face = 4 - p.length
  const samples = Array.from({ length: 17 }, (_, i) => i - 8).find(x =>
    [face - 3, face - 4].some(z => p.writtenBlock(p.world(x, 1, z)) === Block.Chest))
  if (samples === undefined) throw new Error('Die Fundkiste in der Felskammer fehlt.')
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { steg: open, freieSchlucht: !open, fundkisten: 2 },
    build({ world, simulation }) {
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: at(0, 1, 4), yaw: -p.rotation * Math.PI / 2, pitch: -.43 })
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        use.step({ mine: false, place: true, interact: true, force: false }, .25, p.world(0, 1, 2))
      }
      const rows = Array.from({ length: span }, (_, i) => 1 - i)
      return {
        steg: rows.every(z => world.baseAt(...p.world(0, 0, z)) === Block.LarchBoards),
        freieSchlucht: rows.every(z => world.baseAt(...p.world(0, 0, z)) === Block.Air),
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'rotkante', eye: camera, target: at(0, 2, -1), time: 150, weather: 'clear' },
      { name: 'klappsteg', eye: at(-.1, 4.8, 7.5), target: at(.2, .15, -3), time: 178, weather: 'clear' },
      { name: 'felskammer', eye: at(samples + .32, 1.72, face + .43), target: at(samples - .18, 1.43, face - 3), time: 199, weather: 'clear' },
    ],
  }
})
