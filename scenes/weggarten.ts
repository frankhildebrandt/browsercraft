import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'gaertchen', ['gaertchen', 'terrasse'])
  const biome = parameters.choice('biom', 'temperate', ['temperate', 'birkenhain'])
  const garden = kind === 'gaertchen'
  const defaults = { temperate: [27, 22], birkenhain: [1, 35] }
  const seed = parameters.integer('seed', defaults[biome][garden ? 0 : 1], 0, 64)
  const island = { seed: `${biome}:Gartenecke ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (garden ? 'garden-1' : 'garden-4'))
  if (!p) throw new Error('Dieser Garten fehlt auf der Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const { block, item } = p.palette.food
  const levels = Number(p.configuration.get('Ebenen') ?? 1)
  const w = (Number(p.configuration.get('Breite') ?? 9) - 1) / 2
  const entry = p.configuration.get('Aufgang')
  const path = entry === 'Links' ? 1 - w : entry === 'Rechts' ? w - 2 : 0
  const end = garden ? 0 : 4 - 2 * levels
  const view = at(-8.5, 12, 10.5)
  view[1] = Math.max(view[1], terrain.surface(view[0], view[2]) + 6)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, ernte: true, fundkiste: true },
    build(scene) {
      const { world, simulation } = scene
      const access = p.accessPoints[0]?.at
      if (!access) throw new Error('Der Gartenzugang fehlt.')
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const yaw = -p.rotation * Math.PI / 2
      player.teleport({ position: [access[0] + .5, access[1] + 1, access[2] + .5], yaw, pitch: 0 })
      const [ex, ey, ez] = at(path, levels, end)
      const arrived = () => Math.abs(p.rotation % 2 ? player.pose.position[0] - ex : player.pose.position[2] - ez) < .24
      for (let i = 0; i < 240 && !arrived(); i++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      const reachable = arrived() && Math.abs(player.pose.position[1] - ey) < .05
      const x = garden ? -2 : entry === 'Links' ? path + 2 : path - 1
      const cropRow = [end - 1, end - 2, end + 1].find(z => world.voxelAt(...p.world(x, levels, z)) === block)
      if (cropRow === undefined) throw new Error('Hier ist keine Ernte vom Weg aus erreichbar.')
      const crop = p.world(x, levels, cropRow)
      const position = at(garden ? -1 : entry === 'Links' ? path + 1 : path, levels, cropRow)
      const dx = crop[0] + .5 - position[0], dz = crop[2] + .5 - position[2]
      player.teleport({ position, yaw: Math.atan2(-dx, -dz), pitch: 0 })
      player.teleport({ ...player.pose, pitch: Math.atan2(crop[1] + .4 - player.eye[1], Math.hypot(dx, dz)) })
      const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
      for (let i = 0; i < 60 && !session.inventory.count(item); i++) {
        interaction.step({ mine: true, place: false, force: false }, SIMULATION_STEP, crop)
      }
      const chest = p.chests[0] && world.chests.read(p.chests[0].at)
      return { zugang: reachable, ernte: session.inventory.count(item) === 1 && world.voxelAt(...crop) === Block.Air,
        fundkiste: Boolean(chest?.count(item) && chest.count(garden ? Item.Hoe : Item.Shovel)),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: view, target: at(0, 1, 0), time: 153, weather: 'clear' },
      { name: 'beete', eye: at(garden ? 4.5 : -6, 5.4, 6.2), target: at(0, .7, -.8), time: 177, weather: 'clear' },
    ],
  }
})
