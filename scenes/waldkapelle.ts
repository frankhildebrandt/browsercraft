import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [['wurzelwildnis', 14], ['temperate', 18], ['nebelwald', 20], ['temperate', 19]] as const

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, examples.length - 1)]
  const reveal = parameters.choice('siegel', 'offen', ['offen', 'versiegelt']) === 'offen'
  const island = { seed: `${biome}:Waldkapelle ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'woodland-ruin-5')
  if (!p) throw new Error('Die Waldkapelle fehlt auf dieser Insel.')
  const length = (Number(p.configuration.get('Kapellentiefe')) - 1) / 2
  const porch = p.configuration.get('Kapellenform') === 'Wegkapelle mit Vorhalle'
  const sealed = p.configuration.get('Weggabe') === 'Nische hinter dem Dornsiegel'
  const chest = p.chests[0].at
  const seal = p.world(0, 1, 2 - length)
  const yaw = -p.rotation * Math.PI / 2
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, siegelEntfernt: sealed && reveal, vorherVerborgen: sealed, weggabe: !sealed || reveal },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, y, z] }] = p.accessPoints
      player.teleport({ position: [x + .5, y + 1, z + .5], yaw, pitch: 0 })
      const [dx, , dz] = at(0, 1, 1)
      const arrived = () => Math.hypot(player.pose.position[0] - dx, player.pose.position[2] - dz) < .27 &&
        Math.abs(player.pose.position[1] - p.y - 1) < .15
      for (let i = 0; i < 260 && !arrived(); i++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      const entrance = arrived()
      const action = new InteractionSystem(session, { notice: () => {}, changed: () => {}, fireChanged: () => {},
        useStation: () => {}, useChest: cell => { session.chest = cell } })
      const use = { mine: false, place: true, force: false, interact: true }
      function inspect(cell: Vec3, z: number, height: number) {
        const position = at(0, 1, z)
        player.teleport({ position, yaw, pitch: 0 })
        const distance = Math.hypot(cell[0] + .5 - position[0], cell[2] + .5 - position[2])
        player.teleport({ ...player.pose, pitch: Math.atan2(cell[1] + height - player.eye[1], distance) })
        action.step(use, .25, cell)
      }
      const original = world.read(...seal) === Block.BrambleSeal
      if (sealed) inspect(chest, 4 - length, .2)
      const hidden = original && !session.chestView
      if (sealed && reveal) inspect(seal, 3.4 - length, .47)
      if (!sealed || reveal) inspect(chest, 4 - length, .2)
      scene.advance(35)
      return { zugang: entrance, siegelEntfernt: original && world.read(...seal) === Block.Air, vorherVerborgen: hidden,
        weggabe: Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Firestarter)),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'waldkapelle', eye: at(-8, 9, length + (porch ? 9 : 7)), target: at(0, 2.6, -.6), time: 153, weather: 'clear' },
      { name: 'zugang', eye: at(1.2, 4.7, length + (porch ? 6.6 : 5.2)), target: at(0, 3, length - .6), time: 150, weather: 'clear' },
      { name: 'chor', eye: at(.12, 2.58, length - 1.25), target: at(0, 2.9, -length), time: 164, weather: 'clear' },
      { name: 'nische', eye: at(0, 2.37, 4 - length), target: at(0, 1.47, sealed && !reveal ? 2 - length : 1 - length),
        time: 188, weather: 'clear' },
    ],
  }
})
