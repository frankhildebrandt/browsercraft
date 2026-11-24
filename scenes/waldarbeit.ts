import { stationFor } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'schuppen', ['schuppen', 'koehler'])
  const biome = parameters.choice('biom', 'temperate', ['temperate', 'nadelwald'])
  const shed = kind === 'schuppen'
  const seed = parameters.integer('seed', biome === 'temperate' ? shed ? 4 : 30 : shed ? 8 : 27, 0, 64)
  const light = !shed && parameters.choice('feuer', 'an', ['an', 'aus']) === 'an'
  const island = { seed: `${biome}:Waldarbeit ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (shed ? 'woodland-hut-1' : 'woodland-hut-4'))
  if (!p) throw new Error('Dieser Waldarbeitsplatz fehlt auf der Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const side = p.configuration.get(shed ? 'Holzseite' : 'Unterstandseite') === 'West' ? -1 : 1
  const bench = p.world(side * (shed ? 2 - p.width : 2), 1, shed ? 0 : -2)
  const campfire = p.world(side * 3, 1, 4)
  const camera = shed && biome === 'nadelwald' ? at(-5, 14, p.length + 6.5)
    : p.configuration.get('Meilerzustand') === 'Abgedeckt' ? at(-side * 9, 11.5, p.length + 7) : at(-9, 13, 13)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { werkbank: true, fundkiste: true, feuer: light, meiler: shed ? 0 : Number(p.configuration.get('Meiler')) },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, shed ? 'collect' : 'free', undefined, simulation)
      let usedBench = false
      const input = new InteractionSystem(session, { notice: () => {}, useStation: () => { usedBench = true },
        changed: () => {}, fireChanged: () => {} })
      const yaw = -p.rotation * Math.PI / 2
      if (shed) {
        session.player.teleport({ position: at(side * (2 - p.width), 1, 2), yaw, pitch: -.4 })
        input.step({ mine: false, place: true, interact: true, force: false }, .25, bench)
      } else if (light) {
        session.assign(0, Item.Firestarter)
        session.player.teleport({ position: at(side * 3, 1, 2), yaw: yaw + Math.PI, pitch: -.53 })
        input.step({ mine: false, place: true, interact: true, force: false }, .25, campfire)
      }
      scene.advance(30)
      return { werkbank: shed ? usedBench : stationFor(world.baseAt(...bench)) === 'bench',
        fundkiste: p.chests.some(({ at }) => world.chests.hasItems(at)), feuer: !shed && session.fire.has(campfire),
        meiler: shed ? 0 : [-2, 3].filter(z => world.baseAt(...p.world(-side * 3, 0, z)) === Block.Cinder).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: camera, target: at(0, 1.9, 0), time: 154, weather: 'clear' },
      shed ? { name: 'holzvorrat', eye: at(-side * .5, 2.65, p.length), target: at(side * .9, 1.85, -p.length + 2),
        time: 175, weather: 'clear' }
        : { name: 'meiler', eye: at(side * 1.8, 5.4, 7.4), target: at(-side * 1.7, 1.1, -.4),
          time: light ? 304 : 162, weather: 'clear' },
    ],
  }
})
