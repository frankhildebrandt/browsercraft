import { planNpcs } from '../src/game/npcs/npc-census'
import { findStand } from '../src/game/npcs/npc-ground'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { headingTo } from '../src/game/npcs/npc-walker'
import type { NpcFigure } from '../src/game/npcs/npc-roster'
import type { Vec3 } from '../src/world/grid'
import { defineScene } from '../tools/scenes/scene'

/** The harbormaster, the fisher and the general store at their home stands on the generated dock of an island, seen by an arriving player. */
export default defineScene(parameters => {
  const time = parameters.integer('zeit', 108, 0, 479)
  const eye: Vec3 = [85.5, 34.62, 378]
  return {
    island: { seed: 'Kiesel' },
    chunks: { x: [3, 7], z: [20, 23] },
    npcs: ({ world }) => {
      const figures = planNpcs(world.seed, world.terrain.biome, npcSettlements(world.terrain)).slice(0, 3).flatMap((npc): NpcFigure[] => {
        const home = findStand(world.read, npc.anchor)
        return home ? [{ ...npc, strike: 0, motion: 'Idle', pose: { position: home, yaw: headingTo(home, eye), pitch: 0 } }] : []
      })
      return { figures, speech: figures.length ? [{ npc: 0, text: 'Willkommen auf Kiesel! Wer hier anlegt, meldet sich bei mir.' }] : [] }
    },
    views: [
      { name: 'ankunft', eye, target: [85.5, 33.6, 368], time },
      { name: 'ueberblick', eye: [96, 42, 384], target: [85, 33, 368], time },
    ],
  }
})
