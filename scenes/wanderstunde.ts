import { InteractionSystem } from '../src/game/interaction'
import { planNpcs } from '../src/game/npcs/npc-census'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const index = parameters.integer('seed', 0, 0, 1000)
  const open = parameters.choice('fach', 'offen', ['offen', 'geschlossen']) === 'offen'
  const island = { seed: `sonnengeoden:Wanderstunde ${index}~reich`, width: 768, shape: 'oval', biome: 'sonnengeoden' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome).prefabs.find(site => site.design.id === 'shadow-dial')
  if (!p) throw new Error('Das Haus der wandernden Stunde fehlt auf dieser Insel.')
  const rise = Number(p.configuration.get('Meridiantreppe'))
  const span = Number(p.configuration.get('Quadrantenausladung'))
  const cabinet = p.configuration.get('Sonnenfach') === 'Linker Schrank' ? -2 : 2
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, lod: 'standard', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, stundentafel: true, fachOffen: open, sonnenprismen: 6 },
    build({ world, simulation }) {
      const door = p.world(cabinet, 1, -8)
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: point(cabinet, 1, -6), yaw: -p.rotation * Math.PI / 2, pitch: -.55 })
        new InteractionSystem(session).step({ mine: false, place: true, force: false }, .25, door)
      }
      return {
        anker: [p.x, p.y, p.z].join(' / '), stufen: rise, ausladung: span, fach: cabinet,
        zugang: p.configuration.has('Zugang'), stundentafel: world.baseAt(...p.world(0, rise + 1, 7 - rise)) === Block.HourDial,
        fachOffen: doorStates[world.baseAt(...door)]?.open === true, sonnenprismen: world.chests.read(p.chests[0].at).count(Item.Sunprism),
      }
    },
    npcs({ world }) {
      const census = planNpcs(world.seed, world.terrain.biome, npcSettlements(world.terrain))
      const resident = census.find(npc => npc.role === 'stargazer' && npc.placeLore === p.design.lore.stories)
      const desk = resident?.workspots.find(spot => spot.chore === 'study')
      if (!resident || !desk) throw new Error('Der Arbeitsplatz im Stundenarchiv ist unbesetzt.')
      return { figures: [{ ...resident, pose: { position: desk.at, yaw: headingTo(desk.at, desk.toward), pitch: 0 },
        chore: desk.chore, motion: 'Idle', strike: 0 }] }
    },
    views: [
      { name: 'quadranten', eye: point(9, 6, 24), target: point(0, rise * .55, -1), time: 150, weather: 'clear', effect: 'none' },
      { name: 'sonnentreppe', eye: point(-24, 12, 21), target: point(0, rise * .55, -1), time: 83, weather: 'clear', effect: 'none' },
      { name: 'archiv', eye: point(4.05, 2.5, -4.18), target: point(-1.25, 2.25, -7.8), time: 116, weather: 'clear', effect: 'none' },
      { name: 'schreibstube', eye: point(-4.3, 2.6, -6.5), target: point(1.6, 2.05, -3.2), time: 115, weather: 'clear', effect: 'none' },
      { name: 'stundentafel', eye: point(-.95, rise + 2.65, 8.3 - rise), target: point(0, rise + 1.62, 7 - rise), time: 140, weather: 'clear', effect: 'none' },
    ],
  }
})
