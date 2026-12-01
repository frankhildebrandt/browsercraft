import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Block } from '../src/world/block-ids'
import { planNpcs } from '../src/game/npcs/npc-census'
import type { NpcFigure } from '../src/game/npcs/npc-roster'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { headingTo } from '../src/game/npcs/npc-walker'
import mangroveSeed from '../src/blocks/definitions/trees/mangrove'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const name = parameters.choice('fahrt', 'Wiegenfahrt', ['Wiegenfahrt', 'Wurzelpost'])
  const planted = parameters.choice('beet', 'frei', ['frei', 'bewachsen']) === 'bewachsen'
  const island = { seed: `mangroven:${name}~normal`, width: 512, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'expedition-seed-shipyard')
  if (!p) throw new Error(`Die Saatwerft fehlt auf ${island.seed}.`)
  const side = p.configuration.get('Liegeplatz') === 'Backbord' ? -1 : 1
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] }, detailDistance: 6,
    expected: { keime: 4, bewohnt: true, baumImKahn: planted },
    build(scene) {
      const { world } = scene
      const root = p.world(side * 12, 2, p.length + 1)
      if (planted) {
        scene.write(...root, mangroveSeed.id)
        scene.advance(Math.ceil(38 / SIMULATION_STEP))
      }
      return {
        keime: world.chests.read(p.chests[0].at).count(mangroveSeed.id),
        bewohnt: npcSettlements(world.terrain).some(s => s.name === p.design.name && s.sites.length === 2),
        baumImKahn: world.read(...root) === Block.MangroveLog,
        liegeplatz: String(p.configuration.get('Liegeplatz')), keimwiegen: Number(p.configuration.get('Keimwiegen')),
      }
    },
    npcs: ({ world }) => {
      const census = planNpcs(world.seed, world.terrain.biome, npcSettlements(world.terrain))
      const figures = census.filter(npc => p.contains(npc.anchor)).map((npc): NpcFigure => {
        const { chore, at: position, toward } = npc.workspots.find(s => s.chore === 'fish') ?? npc.workspots[0]
        return { ...npc, pose: { position, yaw: headingTo(position, toward), pitch: 0 }, motion: 'Idle', strike: 0, chore }
      })
      return { figures }
    },
    views: [
      { name: 'wasseranflug', eye: at(side * 17, 9.8, p.length + 15.5), target: at(side * 3.9, 6.5, 0), time: 140, weather: 'clear' },
      { name: 'saatstube', eye: at(-2.75, 4.9, p.length - 1), target: at(1, 4.8, -p.length + 1), time: 140, weather: 'clear' },
    ],
  }
})
