import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  bad: [['perlenlagune', 26], ['suedsee', 102], ['perlenlagune', 37]],
  gang: [['suedsee', 4], ['suedsee', 3], ['mediterran', 34]],
} as const

/** Swim a straight segment at the current height, allowing the player to settle onto the floor. */
function swim(player: PlayerController, [x, , z]: Vec3, steps = 300) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const reached = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .24
  for (let t = 0; t < steps && !reached(); t++) {
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return reached() && player.swimming
}

function aim(player: PlayerController, position: Vec3, cell: Vec3, height: number) {
  const dx = cell[0] + .5 - position[0], dz = cell[2] + .5 - position[2]
  player.teleport({ position, yaw: Math.atan2(-dx, -dz), pitch: 0 })
  player.pose.pitch = Math.atan2(cell[1] + height - player.eye[1], Math.hypot(dx, dz))
}

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'bad', ['bad', 'gang'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, 2)]
  const open = parameters.choice('schieber', 'offen', ['offen', 'geschlossen']) === 'offen'
  const harvest = parameters.choice('muschel', 'geborgen', ['geborgen', 'offen']) === 'geborgen'
  const bath = kind === 'bad'
  const island = { seed: `${biome}:Versunkene Bauwerke ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (bath ? 'sunken-sanctuary-4' : 'submerged-ruin-1'))
  if (!p) throw new Error('Die Ruine fehlt auf dieser Insel.')
  const [w, l] = [p.width, p.length]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const camera = (x: number, y: number, z: number) => {
    const eye = at(x, y, z)
    eye[1] = Math.min(eye[1], terrain.waterlineAt(eye[0], eye[2]) - .75)
    return eye
  }
  const offset = Number(p.configuration.get('Versatz') ?? 0)
  const side = p.configuration.get('Fundkammer') === 'Rechts' ? 1 : -1
  const cells = [...p.overview()]
  const clam = cells.find(([, id]) => id === Block.PearlClam)?.[0]
  const gate = cells.find(([, id]) => id === Block.SluiceSeal)?.[0]
  const chest = p.chests[0]?.at
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const atGate = at(side * (w - 3), 1.56, -2)
  const intoChamber = at(side * (w - 1), 1, -2)
  const overview = camera(bath ? -side * (w + 4.1) : -5.5, bath ? 9.7 : 8.6, l + (bath ? 5.1 : 4.2))
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { tauchblick: true, zugang: true, torSperrt: bath, torOffen: bath && open,
      durchlass: bath && open, vorrat: bath && open, schieberFlutet: bath && open, muschelOffen: !bath, perle: !bath && harvest },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      const use = { mine: false, place: true, force: false, interact: true }
      let access = false, closed = false, opened = false, passed = false, stocked = false, shell = false
      if (gate && chest) {
        player.teleport({ position: at(0, 1.16, l + 1), yaw: 0, pitch: 0 })
        access = swim(player, at(0, 1.16, l - 1))
        aim(player, atGate, gate, .35)
        closed = !swim(player, intoChamber, 95)
        if (open) {
          aim(player, atGate, gate, .35)
          action.step(use, .25, gate)
          opened = world.baseAt(...gate) === Block.Air
          scene.advance(40)
          passed = swim(player, intoChamber)
          aim(player, player.pose.position, chest, .36)
          action.step(use, .25, chest)
          stocked = Boolean(session.chestView?.slots.some(stack => stack?.id === Block.CeramicJug))
        }
      } else if (clam) {
        player.teleport({ position: at(0, 1.16, l), yaw: 0, pitch: 0 })
        access = swim(player, at(0, 1, 0)) && swim(player, at(offset, 1, 0)) && swim(player, at(offset, 1, -l))
        const [x, y, z] = clam
        for (const [dx, dz] of [[0, 1.05], [1.05, 0], [0, -1.05], [-1.05, 0]]) {
          const position: Vec3 = [x + .5 + dx, y + .12, z + .5 + dz]
          if (!world.submerged(...position) || !bodyClear(position, world.read)) continue
          aim(player, position, clam, .2)
          action.step(use, .25, clam)
          if (world.read(...clam) !== Block.OpenPearlClam) continue
          shell = true
          if (!harvest) break
          aim(player, position, clam, .37)
          for (let t = 0; t < 80 && !session.inventory.count(Item.BrinePearl); t++)
            action.step({ ...use, mine: true, place: false }, SIMULATION_STEP, clam)
          break
        }
      }
      scene.advance(40)
      return { tauchblick: world.submerged(...overview), zugang: access, torSperrt: closed, torOffen: opened,
        durchlass: passed, vorrat: stocked, schieberFlutet: Boolean(gate && world.read(...gate) === Block.Water),
        muschelOffen: shell, perle: session.inventory.count(Item.BrinePearl) === 1,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: overview, target: at(offset * .3, 1, 0), time: 151, weather: 'clear' },
      bath
        ? { name: 'mosaik', eye: camera(1.7, 4.5, l - 1.6), target: at(0, -1.1, -.7), time: 145, weather: 'clear' }
        : { name: 'passage', eye: camera(.3, 2.35, l + 2), target: at(offset * .4, 2, -l + 1), time: 159, weather: 'clear' },
      bath && chest
        ? { name: 'fundkammer', eye: camera(side * (w - 4.5), 2.12, -2), target: at(side * (w - 1.2), 1.46, -2),
          time: 156, weather: 'clear' }
        : { name: 'nische', eye: camera(0, 2.8, 2.15), target: clam ? [clam[0] + .5, clam[1] + .24, clam[2] + .5] : at(0, 1, 0),
          time: 158, weather: 'clear' },
    ],
  }
})
