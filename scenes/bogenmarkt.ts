import { craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 24)
  const island = { seed: `kupferarkaden:Expedition ${seed}~reich`, biome: 'kupferarkaden', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-copper-bazaar')
  if (!p) throw new Error('Der Bogenmarkt fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const radius = Number(p.configuration.get('Kuppelweite'))
  const camera = at(-18, 22, 25)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { getauscht: true, fundkisten: 2, marktgasse: true, zugang: true },
    build(scene) {
      const { world } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, scene.simulation)
      const scale = p.world(2, 1, 0)
      session.player.teleport({ position: at(2, 1, 2), yaw: -p.rotation * Math.PI / 2, pitch: -.5 })
      const use = new InteractionSystem(session, { notice: () => {}, useStation: cell => { session.station = cell },
        changed: () => {}, fireChanged: () => {} })
      use.step({ mine: false, place: true, force: false }, SIMULATION_STEP, scale)
      const offer = recipes.find(recipe => recipe.station === 'market' && recipe.result.id === Block.CanvasOchre)!
      session.inventory.add(Item.CopperIngot, 2)
      const result = craftRecipe(session.inventory, offer, 1, session.activeStation)
      scene.advance(60)
      return {
        getauscht: !result && session.inventory.count(Block.CanvasOchre) === 6,
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        marktgasse: Array.from({ length: p.length * 2 + 1 }, (_, i) => i - p.length).every(z =>
          world.baseAt(...p.world(0, 0, z)) === Block.TideMosaic && world.baseAt(...p.world(0, 1, z)) === Block.Air),
        zugang: p.accessPoints.length > 0,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'bogenmarkt', eye: camera, target: at(0, 5.8, 0), time: 132, weather: 'clear' },
      { name: 'kuppelhalle', eye: at(-.75, 2.35, radius - 1.55), target: at(.4, 6, -radius + .7), time: 185, weather: 'clear' },
      { name: 'handelswaage', eye: at(3.1, 2.55, 1.95), target: at(2, 1.6, 0), time: 209, weather: 'clear' },
    ],
  }
})
