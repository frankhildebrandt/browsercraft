import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { campCourtLevel } from '../src/world/prefabs/island/parts/wayside-camp'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'steppe', ['steppe', 'temperate'])
  const index = parameters.integer('seed', biome === 'steppe' ? 32 : 16, 0, 99)
  const lit = parameters.choice('feuer', 'an', ['an', 'aus']) === 'an'
  const island = { seed: `${biome}:Wanderlager ${index}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(candidate => candidate.design.id === 'landmark-zeltlager')
  if (!p) throw new Error('Das Zeltlager fehlt auf dieser Insel.')
  const floor = campCourtLevel(p)
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, floor + y, z)
    return [wx + .5, wy, wz + .5]
  }
  const eye = at(13, 18, 17)
  eye[1] = Math.max(eye[1], terrain.surface(eye[0], eye[2]) + 6)
  const hearth = p.world(0, floor + 1, 0)
  const tentCount = Number(p.configuration.get('Zelte'))
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, feuer: lit, fundkiste: true, schlafplaetze: tentCount },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const yaw = -p.rotation * Math.PI / 2
      const access = p.accessPoints[0]?.at
      if (!access) throw new Error('Der Lagerzugang fehlt.')
      player.teleport({ position: [access[0] + .5, access[1] + 1, access[2] + .5], yaw, pitch: 0 })
      const [x, y, z] = at(0, 1, 3)
      const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .24
      for (let i = 0; i < 300 && !arrived(); i++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      const reachable = arrived() && Math.abs(player.pose.position[1] - y) < .05
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {},
        useChest: cell => { session.chest = cell } })
      const chest = p.world(2, floor + 1, 4)
      player.teleport({ position: at(0, 1, 4), yaw: yaw - Math.PI / 2, pitch: 0 })
      player.teleport({ ...player.pose, pitch: Math.atan2(chest[1] + .45 - player.eye[1], 2) })
      const use = { mine: false, place: true, force: false, interact: true }
      action.step(use, .25, chest)
      const slot = session.chestView?.slots.findIndex(stack => stack?.id === Item.Firestarter) ?? -1
      if (lit && slot >= 0 && session.moveChest(INVENTORY_SIZE + slot, 0)) {
        session.closeChest()
        const position = at(0, 1, 2)
        player.teleport({ position, yaw, pitch: 0 })
        player.teleport({ ...player.pose, pitch: Math.atan2(hearth[1] + .15 - player.eye[1], 2) })
        action.step(use, .25, hearth)
      }
      scene.advance(45)
      return { zugang: reachable, feuer: session.fire.has(hearth), fundkiste: slot >= 0,
        schlafplaetze: [...p.overview()].filter(([at, id]) => id === Block.BlueCarpet && world.baseAt(...at) === id).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'lager', eye, target: at(0, 1.2, 0), time: 153, weather: 'clear' },
      { name: 'rastplatz', eye: at(1.2, 3.6, 6), target: at(-.8, 1, -2), time: lit ? 287 : 171, weather: 'clear' },
    ],
  }
})
