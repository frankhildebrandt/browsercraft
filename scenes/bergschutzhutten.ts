import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { doorAt } from '../src/world/doors'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  biwak: [['frostfjord', 28], ['frostfjord', 37]],
  winterlager: [['frostfjord', 6], ['winterlande', 37], ['alpen', 17]],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'biwak', ['biwak', 'winterlager'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, examples[kind].length - 1)]
  const winter = kind === 'winterlager'
  const island = { seed: `${biome}:Bergschutzhütte ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(candidate => candidate.design.id === (winter ? 'refuge-6' : 'refuge-1'))
  if (!p) throw new Error('Die Berghütte fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const w = (Number(p.configuration.get('Breite')) - 1) / 2
  const l = (Number(p.configuration.get('Länge')) - 1) / 2
  const side = p.configuration.get('Kaminseite') === 'Rechts' ? 1 : -1
  const eye = at(-8.7, 8.7, l + 9)
  eye[1] = Math.max(eye[1], terrain.surface(eye[0], eye[2]) + 6)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, fundkiste: true, tuer: winter, feuer: winter },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const yaw = -p.rotation * Math.PI / 2
      const access = p.accessPoints[0]?.at
      if (!access) throw new Error('Der Hüttenzugang fehlt.')
      const input = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {},
        useChest: cell => { session.chest = cell } })
      function useFrom(position: Vec3, cell: Vec3, height: number) {
        const dx = cell[0] + .5 - position[0], dz = cell[2] + .5 - position[2]
        player.teleport({ position, yaw: Math.atan2(-dx, -dz), pitch: 0 })
        player.teleport({ ...player.pose, pitch: Math.atan2(cell[1] + height - player.eye[1], Math.hypot(dx, dz)) })
        input.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      function walkUntil([x, y, z]: Vec3) {
        const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .24
        for (let i = 0; i < 240 && !arrived(); i++) {
          player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        }
        return arrived() && Math.abs(player.pose.position[1] - y) < .05
      }
      player.teleport({ position: [access[0] + .5, access[1] + 1, access[2] + .5], yaw, pitch: 0 })
      const landing = walkUntil(at(0, 1, l + 1))
      const door = p.world(0, 1, l)
      if (winter && landing) useFrom(player.pose.position, door, .32)
      const opened = winter && Boolean(doorAt(door, world.read)?.state.open)
      const reachable = landing && walkUntil(at(0, 1, 0))
      const chest = p.chests[0]?.at
      if (!chest) throw new Error('Die Hüttenkiste fehlt.')
      const hearth = p.world(side * (w - 1), 1, 1 - l)
      if (reachable) useFrom(at(0, 1, winter ? l - 1 : 1), chest, .4)
      const item = winter ? Item.Firestarter : Block.RopeCoil
      const slot = session.chestView?.slots.findIndex(stack => stack?.id === item) ?? -1
      if (winter && slot >= 0 && session.moveChest(INVENTORY_SIZE + slot, 0)) {
        session.closeChest()
        useFrom(at(0, 1, 1 - l), hearth, .15)
      }
      scene.advance(35)
      return { zugang: reachable, fundkiste: slot >= 0, tuer: opened, feuer: winter && session.fire.has(hearth),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye, target: at(0, 1.9, 0), time: 152, weather: 'clear' },
      winter ? { name: 'stube', eye: at(-side * .7, 2.7, l - .65), target: at(0, 1.5, -l + .85), time: 281, weather: 'clear' }
        : { name: 'unterstand', eye: at(-2.35, 2.75, l + 2.4), target: at(0, 1.45, 0), time: 165, weather: 'clear' },
    ],
  }
})
