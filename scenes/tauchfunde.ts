import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { cargoDeckLevel } from '../src/world/prefabs/island/parts/cargo-wreck'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  riff: [['suedsee', 0], ['suedsee', 12], ['mediterran', 11]],
  wrack: [['mediterran', 18], ['mediterran', 11], ['perlenlagune', 13]],
} as const

function aim(session: Session, position: Vec3, cell: Vec3, height: number) {
  const [dx, dz] = [cell[0] + .5 - position[0], cell[2] + .5 - position[2]]
  const { player } = session
  player.teleport({ position, yaw: Math.atan2(-dx, -dz), pitch: 0 })
  player.teleport({ ...player.pose, pitch: Math.atan2(cell[1] + height - player.eye[1], Math.hypot(dx, dz)) })
}

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'riff', ['riff', 'wrack'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, examples[kind].length - 1)]
  const reef = kind === 'riff'
  const island = { seed: `${biome}:Tauchfund ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (reef ? 'reef-3' : 'wreck-8'))
  if (!p) throw new Error('Dieser Tauchfund fehlt auf der Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const clams = [...p.overview()].filter(([, id]) => id === Block.PearlClam).map(([cell]) => cell)
  const shore = reef ? -1 : p.configuration.get('Bordöffnung') === 'Steuerbord' ? 1 : -1
  const l = reef ? 0 : (Number(p.configuration.get('Länge')) - 1) / 2
  const w = reef ? 0 : (Number(p.configuration.get('Breite')) - 1) / 2
  const deck = reef ? 0 : cargoDeckLevel(p, l)
  const centerY = reef ? Math.max(...clams.map(([, y]) => y)) - p.y : deck + 1
  const eye = at(shore * 9, centerY + 5.5, 8)
  eye[1] = Math.min(eye[1], terrain.waterlineAt(eye[0], eye[2]) - .8)
  const chest = p.chests[0]?.at
  const [fx, fy, fz] = reef ? clams[0] : chest!
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { tauchblick: true, muschel: reef, perle: reef, durchbruch: !reef, fracht: !reef },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      const use = { mine: false, place: true, force: false, interact: true }
      let breach = false
      let freight = false
      if (reef) {
        for (const [i, cell] of clams.slice(0, 2).entries()) {
          const [x, y, z] = cell
          for (const [dx, dz] of [[1.35, 0], [-1.35, 0], [0, 1.35], [0, -1.35], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
            const position: Vec3 = [x + .5 + dx, y + .85, z + .5 + dz]
            if (!world.submerged(...position)) continue
            if (world.baseAt(...cell) === Block.PearlClam) {
              aim(session, position, cell, .2)
              action.step(use, .25, cell)
            }
            if (world.baseAt(...cell) !== Block.OpenPearlClam) continue
            if (i === 0) break
            aim(session, position, cell, .38)
            for (let t = 0; t < 45 && !session.inventory.count(Item.BrinePearl); t++) {
              action.step({ ...use, mine: true, place: false }, SIMULATION_STEP, cell)
            }
            if (session.inventory.count(Item.BrinePearl)) break
          }
        }
      } else if (chest) {
        const start = at(shore * (w + 2), deck + 1.4, 0)
        player.teleport({ position: start, yaw: (shore - p.rotation) * Math.PI / 2, pitch: 0 })
        const [x, , z] = at(0, deck + 1, 0)
        const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .24
        for (let t = 0; t < 260 && !arrived(); t++) {
          player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        }
        breach = arrived() && world.submerged(...player.pose.position)
        for (const position of [at(0, deck + 1.04, -2), at(0, deck + 1.08, 0), at(shore, deck + 1.12, -1)]) {
          aim(session, position, chest, .45)
          action.step(use, .25, chest)
          if (session.chestView) break
        }
        freight = Boolean(session.chestView?.slots.filter(Boolean).length && p.chests.every(({ at }) => world.chests.hasItems(at)))
      }
      scene.advance(40)
      return { tauchblick: world.submerged(...eye), muschel: reef && world.baseAt(...clams[0]) === Block.OpenPearlClam,
        perle: session.inventory.count(Item.BrinePearl) === 1, durchbruch: breach, fracht: freight,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye, target: at(0, centerY, 0), time: 155, weather: 'clear' },
      reef ? { name: 'leuchtmuschel', eye: [fx + 2.6, fy + 1.5, fz + 2.4], target: [fx + .5, fy + .32, fz + .5],
        time: 151, weather: 'clear' }
        : { name: 'laderaum', eye: at(-shore * (w - 2.25), deck + 2.35, 1.4), target: [fx + .5, fy + .42, fz + .5],
          time: 151, weather: 'clear' },
    ],
  }
})
