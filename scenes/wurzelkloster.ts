import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Item } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import type { PrefabBuilder } from '../src/world/prefabs/island/prefab-builder'
import { rootMonasteryPlan, type RoomUse } from '../src/world/prefabs/island/parts/root-monastery/plan'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [['nebelwald', 30], ['wurzelwildnis', 127], ['mammutwald', 63], ['nebelwald', 119], ['nebelwald', 146]] as const

function centered(p: PrefabBuilder, x: number, y: number, z: number): Vec3 {
  const [wx, wy, wz] = p.world(x, y, z)
  return [wx + .5, wy, wz + .5]
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, examples.length - 1)]
  const island = { seed: `${biome}:Wurzelkloster ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'woodland-ruin-4')
  if (!p) throw new Error('Das Wurzelkloster fehlt auf dieser Insel.')
  const plan = rootMonasteryPlan(p)
  const frames = new Map<RoomUse, PrefabBuilder>()
  for (const room of plan.rooms) p.place(frame => { frames.set(room.use, frame) }, room.at, undefined, room.turn)
  const archive = frames.get('Skriptorium')!
  const chapel = frames.get('Kapelle')!
  const chapelSize = plan.rooms[0]
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const [sx, sy, sz] = p.accessPoints[0].at
  const shelf = archive.world(0, 1, -1)
  const archiveChest = p.chests.find(chest => chest.loot.some(stack => stack.id === Item.SilverIngot))!.at
  return {
    island, detailDistance: 8, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { kreuzgang: true, raeume: plan.rooms.length, farbglas: true, regal: true, archivfund: true },
    build({ world, simulation }) {
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const action = new InteractionSystem(session, { notice: () => {}, changed: () => {}, fireChanged: () => {},
        useStation: () => {}, useChest: cell => { session.chest = cell } })
      function walkTo([x, y, z]: Vec3) {
        const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .3 &&
          Math.abs(player.pose.position[1] - y) < .16
        for (let i = 0; i < 280 && !arrived(); i++) {
          player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        }
        return arrived()
      }
      player.teleport({ position: [sx + .5, sy + 1, sz + .5], yaw: -p.rotation * Math.PI / 2, pitch: 0 })
      const entered = walkTo(centered(p, 0, 1, 2))
      const rooms = plan.rooms.filter(room => {
        const frame = frames.get(room.use)!
        const yaw = -frame.rotation * Math.PI / 2
        player.teleport({ position: centered(frame, 0, 1, room.depth + 1), yaw, pitch: 0 })
        return walkTo(centered(frame, 0, 1, room.depth - 1))
      }).length
      const colors = new Set([...p.overview()].filter(([cell, id]) =>
        plan.panes.some(pane => id === pane || id === pane + 1) && world.baseAt(...cell) === id).map(([, id]) => id))
      const facing = -archive.rotation * Math.PI / 2
      const use = { mine: false, place: true, force: false, interact: true }
      player.teleport({ position: centered(archive, 0, 1, .2), yaw: facing, pitch: 0 })
      player.teleport({ ...player.pose, pitch: Math.atan2(shelf[1] + .55 - player.eye[1], 1.2) })
      action.step(use, .25, shelf)
      const opened = doorStates[world.read(...shelf)]?.open === true
      player.teleport({ ...player.pose, pitch: 0 })
      const enteredArchive = walkTo(centered(archive, 0, 1, -2))
      player.teleport({ ...player.pose, pitch: Math.atan2(archiveChest[1] + .45 - player.eye[1], 1.2) })
      action.step(use, .25, archiveChest)
      const found = Boolean(session.chestView?.slots.some(stack => stack?.id === Item.SilverIngot))
      return { kreuzgang: entered, raeume: rooms, farbglas: plan.panes.every(pane => colors.has(pane) || colors.has(pane + 1)),
        regal: opened && enteredArchive, archivfund: found,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'wurzelkloster', eye: centered(p, -19, 24, plan.depth + 13), target: centered(p, 0, 3.4, -3), time: 151, weather: 'clear' },
      { name: 'hofblick', eye: centered(p, 0, 17.5, plan.depth - .2), target: centered(p, 0, 3.4, -3), time: 151, weather: 'clear' },
      { name: 'kreuzgang', eye: centered(p, 1.5, 4.2, plan.depth - 1.65), target: centered(p, chapelSize.at[0], 3.05, -plan.depth - 1), time: 162, weather: 'clear' },
      { name: 'kapelle', eye: centered(chapel, -.85, 2.65, chapelSize.depth - 1.1),
        target: centered(chapel, 0, 4.3, -chapelSize.depth), time: 154, weather: 'clear' },
      { name: 'archiv', eye: centered(archive, 0, 2.3, 1.6), target: centered(archive, 0, 1.7, -3.3), time: 182, weather: 'clear' },
    ],
  }
})
